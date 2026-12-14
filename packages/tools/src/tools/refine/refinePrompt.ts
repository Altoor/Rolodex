import { getDecisionModelForUser, getModelForUser } from "@repo/ai";
import {
  readBoolean,
  readNumber,
  readString,
} from "../../utils";
import {
  ToolInputError,
  type Tool,
  type ToolAskOption,
  type ToolDefinition,
  type ToolExecution,
} from "../../model";
import { runPrompt } from "../prompt/prompt/runPrompt";
import { buildRefineContext } from "./context";
import {
  buildRefineQuestion,
  decideRefinement,
  type RefineDecision,
  type RefineThresholds,
} from "./decision";
import { parseRefineResponse } from "./parse";
import {
  buildRefineSystemPrompt,
  buildRefineUserPrompt,
  REFINE_RESPONSE_SCHEMA,
} from "./prompt";
import { scoreRewrite } from "./scoring";

const definition: ToolDefinition = {
  key: "refine_prompt",
  name: "Refine prompt",
  description:
    "Turn an ambiguous or under-specified state into an explicit instruction using the accumulated toolState. If the state is already clear it passes through unchanged. When the interpretation is uncertain it asks the user; when the state contains several independent tasks it can split them into one state per task (foreach). Run it after find_todos / find_files / find_folders / find_category.",
  category: "ai",
  usesModel: true,
  modelRoles: ["generation", "decision"],
  inputMode: "json",
  inputSchema: {
    type: "object",
    properties: {
      certaintyScore: {
        type: "number",
        default: 0.7,
        description:
          "Minimum 0..1 model confidence to accept a rewrite without asking.",
      },
      askThreshold: {
        type: "number",
        default: 0.4,
        description:
          "Below this 0..1 confidence the tool asks immediately instead of running the score test.",
      },
      minimumScore: {
        type: "number",
        default: 0.6,
        description:
          "Minimum 0..1 decision-model improvement score required for a medium-confidence rewrite.",
      },
      allowSplit: {
        type: "boolean",
        default: true,
        description:
          "Split a state that contains several independent tasks into one state per task. Requires foreach output.",
      },
      maxTasks: {
        type: "number",
        default: 4,
        description: "Maximum number of split tasks (1..10).",
      },
      maxContextChars: {
        type: "number",
        default: 8000,
        description: "Maximum toolState characters sent to the model.",
      },
      instructions: {
        type: "string",
        description: "Optional extra guidance for this task.",
      },
      system: {
        type: "string",
        description: "Optional extra system text appended to the refiner prompt.",
      },
      model: {
        type: "string",
        description:
          "Optional generation model. Defaults to the task/user model.",
      },
      decisionModel: {
        type: "string",
        description:
          "Optional decision model for the score test. Defaults to the task/user decision model.",
      },
    },
  },
  outputDescription:
    'The refined state, confidence, score, reason, and split tasks. Appended to toolState as `{ refine_prompt: {...} }`. When confirmation is needed the step parks with a choice block and resumes through the normal user-decision path.',
  outputTypes: ["normal", "foreach"],
  foreachOutputDescription:
    "Queue one child per split task. Each child receives only that task's state and a `{ refine_task: ... }` toolState entry.",
  exampleConfig: {
    certaintyScore: 0.7,
    askThreshold: 0.4,
    minimumScore: 0.6,
    allowSplit: true,
    maxTasks: 4,
  },
  trialSafe: true,
  llmExposed: false,
  risk: "read",
};

function readConfigNumber(
  config: Record<string, unknown> | null,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const value = readNumber(config ?? {}, key);
  if (value === undefined) return fallback;
  if (value < min || value > max) {
    throw new ToolInputError(`"${key}" must be between ${min} and ${max}`);
  }
  return value;
}

function readThresholds(config: Record<string, unknown> | null): RefineThresholds {
  const certaintyScore = readConfigNumber(config, "certaintyScore", 0.7, 0, 1);
  const askThreshold = readConfigNumber(config, "askThreshold", 0.4, 0, 1);
  const minimumScore = readConfigNumber(config, "minimumScore", 0.6, 0, 1);
  const maxTasks = Math.trunc(
    readConfigNumber(config, "maxTasks", 4, 1, 10),
  );

  if (askThreshold > certaintyScore) {
    throw new ToolInputError(
      '"askThreshold" must be less than or equal to "certaintyScore"',
    );
  }

  return {
    certaintyScore,
    askThreshold,
    minimumScore,
    allowSplit: readBoolean(config ?? {}, "allowSplit") ?? true,
    maxTasks,
  };
}

interface RefineTaskOutput {
  state: string;
  summary: string;
}

interface RefineOutput {
  ok: boolean;
  status: "success" | "requires_user_input";
  method: "passthrough" | "refined" | "scored" | "split" | "needs_input";
  block: "refine_prompt";
  original: string;
  refined: string;
  changed: boolean;
  confidence: number;
  clarityScore: number | null;
  reason: string;
  tasks: RefineTaskOutput[];
  question: {
    prompt: string;
    options: Array<{ id: string; label: string; description?: string }>;
    recommendedOptionId: string | null;
  } | null;
}

function toTaskOutputs(
  decision: RefineDecision,
): RefineTaskOutput[] {
  return decision.tasks.map((task) => ({
    state: task,
    summary: task.length > 100 ? `${task.slice(0, 99)}…` : task,
  }));
}

function methodFor(decision: RefineDecision, scoreUsed: boolean): RefineOutput["method"] {
  if (decision.mode === "split") return "split";
  if (decision.mode === "passthrough") return "passthrough";
  if (decision.mode === "ask") return "needs_input";
  return scoreUsed ? "scored" : "refined";
}

/** Each parked option carries the refinement record into the next step's state. */
function askOptions(
  decision: RefineDecision,
  output: RefineOutput,
): ToolAskOption[] {
  const question = buildRefineQuestion(decision, output.original);
  if (!question) return [];

  const record = { refine_prompt: output };
  return question.options.map((option) => ({
    id: option.id,
    label: option.label,
    ...(option.description ? { description: option.description } : {}),
    ...(option.nextState !== undefined ? { nextState: option.nextState } : {}),
    ...(option.nextStates !== undefined ? { nextStates: option.nextStates } : {}),
    toolStateAppend: record,
  }));
}

export const refinePromptTool: Tool = {
  definition,

  async execute(context): Promise<ToolExecution> {
    const config = context.config;
    const thresholds = readThresholds(config);
    const originalState = context.state.trim();

    if (!originalState) {
      throw new ToolInputError("refine_prompt requires a non-empty state");
    }

    const maxContextChars = Math.trunc(
      readConfigNumber(config, "maxContextChars", 8000, 100, 100_000),
    );
    const refineContext = buildRefineContext(
      context.toolState,
      maxContextChars,
    );

    const model =
      readString(config ?? {}, "model") ??
      context.model ??
      (await getModelForUser(context.userId));
    if (!model.trim()) {
      throw new ToolInputError("refine_prompt requires a generation model");
    }

    const userPrompt = buildRefineUserPrompt({
      state: originalState,
      context: refineContext.text,
      instructions: readString(config ?? {}, "instructions"),
      maxTasks: thresholds.maxTasks,
    });

    const generated = await runPrompt({
      prompt: userPrompt,
      system: buildRefineSystemPrompt(readString(config ?? {}, "system")),
      model,
      format: REFINE_RESPONSE_SCHEMA,
    });

    const response = parseRefineResponse(
      generated.text,
      originalState,
      thresholds.maxTasks,
    );

    let scoreUsed = false;
    let decision = decideRefinement({
      response,
      originalState,
      thresholds,
      score: null,
    });

    if (decision.mode === "ask" && decision.askReason === "medium-score") {
      const decisionModel =
        readString(config ?? {}, "decisionModel") ??
        context.decisionModel ??
        (await getDecisionModelForUser(context.userId));
      const score = await scoreRewrite({
        original: originalState,
        refined: decision.refined,
        context: refineContext.text,
        model: decisionModel,
        userId: context.userId,
      });
      scoreUsed = score != null;
      decision = decideRefinement({
        response,
        originalState,
        thresholds,
        score,
      });
    }

    const tasks = toTaskOutputs(decision);
    const question =
      decision.mode === "ask"
        ? buildRefineQuestion(decision, originalState)
        : null;

    const output: RefineOutput = {
      ok: true,
      status: decision.mode === "ask" ? "requires_user_input" : "success",
      method: methodFor(decision, scoreUsed),
      block: "refine_prompt",
      original: originalState,
      refined: decision.refined,
      changed: decision.refined.trim() !== originalState,
      confidence: decision.confidence,
      clarityScore: decision.clarityScore,
      reason: decision.reason,
      tasks,
      question: question
        ? {
            prompt: question.prompt,
            options: question.options.map((option) => ({
              id: option.id,
              label: option.label,
              ...(option.description
                ? { description: option.description }
                : {}),
            })),
            recommendedOptionId: question.recommendedOptionId,
          }
        : null,
    };

    const append = { refine_prompt: output };

    if (decision.mode === "ask") {
      const options = askOptions(decision, output);
      return {
        output,
        summary: question?.prompt ?? "Refine prompt needs confirmation",
        toolStateAppend: append,
        appendOutput: false,
        ask: {
          prompt: question?.prompt ?? "Refine prompt needs confirmation",
          choiceType: "list",
          acceptLabel: "Continue",
          recommendedOptionId: question?.recommendedOptionId ?? null,
          options,
        },
      };
    }

    if (decision.mode === "split") {
      if (context.outputType !== "foreach") {
        throw new ToolInputError(
          "refine_prompt found multiple tasks, but this task is not configured for foreach output. Set the task output type to foreach, or disable allowSplit.",
        );
      }

      return {
        output,
        summary: `Refined the state into ${decision.tasks.length} tasks`,
        toolStateAppend: append,
        appendOutput: false,
        nextState: originalState,
        foreach: {
          items: decision.tasks.map((task) => ({
            refine_task: { state: task },
          })),
          itemStates: decision.tasks,
        },
      };
    }

    return {
      output,
      summary:
        decision.mode === "passthrough"
          ? "The state is already clear; passing it through"
          : `Refined the state: ${decision.refined}`,
      toolStateAppend: append,
      appendOutput: false,
      nextState: decision.refined,
    };
  },
};
