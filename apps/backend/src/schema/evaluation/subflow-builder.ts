import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflows } from "@repo/db";
import {
  DEFAULT_DECISION_MODEL,
  getDecisionModelForUser,
  getModelForUser,
  getOllamaClient,
  getOllamaKeepAlive,
} from "@repo/ai";
import {
  createLiveAgent,
  createNativeMetricProvider,
  createOllamaDecisionChooser,
  createOllamaJudge,
  createOllamaTextGenerator,
  resolveGenerationModel,
  runEvaluation,
  type CaseActual,
  type EvalDataset,
  type FlowDefinition,
} from "@repo/evaluation";
import {
  getToolDefinition,
  listToolDefinitions,
  validateToolConfig,
} from "@repo/tools";
import {
  graphProblems,
  normalizeFileDefinition,
} from "../task/subflow/subflow-transfer/normalize";
import { importSubflowFile } from "../task/subflow/subflow-transfer/export-import";
import {
  loadSubflow,
  normaliseKey,
} from "../task/subflow/subflow-service";

export interface BuildSubflowInput {
  description: string;
  exampleInput?: string | null;
  generationModel?: string | null;
  decisionModel?: string | null;
  judgeModel?: string | null;
  passThreshold?: number | null;
}

export interface SubflowBuildResult {
  name: string;
  key: string;
  description: string;
  definition: Record<string, unknown>;
  testInput: string;
  expected: Record<string, unknown>;
  passed: boolean;
  score: number;
  output: string;
  toolCalls: string[];
  steps: unknown[];
  metrics: unknown[];
  warnings: string[];
  error: string | null;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
}

export interface SaveGeneratedSubflowInput {
  name: string;
  key?: string | null;
  description?: string | null;
  definition: unknown;
}

const MAX_BUILD_ATTEMPTS = 3;
const BUILD_AGENT = "Subflow builder";

function badInput(message: string): never {
  throw new GraphQLError(message, {
    extensions: { code: "BAD_USER_INPUT" },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match?.[1] ?? trimmed;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];
}

function compactToolCatalog() {
  return listToolDefinitions().map((tool) => ({
    key: tool.key,
    name: tool.name,
    description: tool.description,
    inputs: Object.fromEntries(
      Object.entries(tool.inputSchema.properties).map(([key, property]) => [
        key,
        property.enum?.length
          ? `${property.type} (${property.enum.join(" | ")})`
          : property.type,
      ]),
    ),
    required: tool.inputSchema.required ?? [],
  }));
}

function buildPrompt(input: {
  description: string;
  exampleInput: string | null;
  feedback: string | null;
}): string {
  return [
    "You design a reusable Rolodex subflow from a user's description.",
    "Return ONLY a JSON object. No Markdown fences, no commentary.",
    "",
    "Required JSON shape:",
    `{
  "name": "Short human name",
  "key": "slug-like-key",
  "description": "One sentence describing the task",
  "test": {
    "input": "A concrete user request that exercises the flow",
    "expected": {
      "toolCalls": ["tool_key", "tool_key"],
      "goal": "What the finished run must achieve",
      "finalContains": ["optional exact substring"]
    }
  },
  "definition": {
    "format": "rolodex-subflow",
    "version": 2,
    "name": "Short human name",
    "key": "slug-like-key",
    "definitionVersion": 1,
    "tasks": [],
    "decisions": []
  }
}`,
    "",
    "Task object:",
    `{
  "key": "task-1",
  "name": "Human task name",
  "type": "tool" | "decision" | "userDecision",
  "toolKey": "tool_key or null",
  "toolConfig": {},
  "toolOutputType": "normal",
  "fallbackTaskId": "task-2 or null",
  "onTrueTaskId": "task-x or null",
  "onFalseTaskId": "task-y or null",
  "joinTaskId": null,
  "decisionId": "decision key or null",
  "decisionStateConfig": { "mode": "none", "paths": [] },
  "taskResults": [
    { "type": "choice", "option": "option label", "resultTaskId": "task-x", "appendState": false }
  ],
  "userDecisionOptions": []
}`,
    "",
    "Decision object (referenced by task.decisionId):",
    `{
  "key": "intent",
  "name": "Decision name",
  "type": "choice",
  "decisionPremise": "Task",
  "instruction": "What is the user asking?",
  "options": ["Option A", "Option B"],
  "optionDescriptions": ["...", "..."]
}`,
    "",
    "Rules:",
    "- Use only tools from the catalog below.",
    "- Every task reference must use the task's `key` (fallbackTaskId, onTrueTaskId, onFalseTaskId, taskResults[].resultTaskId, entryTaskId, exits[].sourceTaskId).",
    "- A decision task must map every option in its decision to a taskResults entry that has a resultTaskId.",
    "- Prefer a decision task for intent classification, then tool/prompt tasks for each branch.",
    "- Chain ordinary steps with fallbackTaskId.",
    "- Use `if` with `toolConfig.where` and onTrueTaskId/onFalseTaskId for boolean branches.",
    "- Include a final `prompt` tool task that writes a short human-readable answer, or an `end_flow` task with includeState true.",
    "- `toolConfig` must match the tool's declared inputs and types. Templates such as `{{todo.name}}` are allowed in string values.",
    "- The test input must be one concrete request, not a description of a class of requests.",
    "- The expected toolCalls must be the tool keys the flow should invoke, in order.",
    "- The goal must be a single sentence a judge can verify.",
    "",
    `User description:\n${input.description}`,
    input.exampleInput ? `Example request to use as the test input:\n${input.exampleInput}` : "",
    input.feedback ? `Your previous answer was rejected:\n${input.feedback}\nFix those problems and return the full JSON again.` : "",
    "",
    `Tool catalog:\n${JSON.stringify(compactToolCatalog())}`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function generateJson(
  input: BuildSubflowInput,
  model: string,
): Promise<{
  build: ReturnType<typeof parseBuild>;
  definition: Record<string, unknown>;
  warnings: string[];
}> {
  const exampleInput = asString(input.exampleInput);
  let feedback: string | null = null;
  let lastError = "the model did not return usable JSON";

  for (let attempt = 0; attempt < MAX_BUILD_ATTEMPTS; attempt += 1) {
    const prompt = buildPrompt({
      description: input.description.trim(),
      exampleInput,
      feedback,
    });

    let text: string;
    try {
      const client = await getOllamaClient();
      const keepAlive = await getOllamaKeepAlive();
      const response = await client.generate({
        model,
        prompt,
        format: "json",
        options: { temperature: 0.2 },
        ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
      });
      text = response.response ?? "";
    } catch (err) {
      throw new GraphQLError(
        `${BUILD_AGENT}: could not call "${model}": ${
          err instanceof Error ? err.message : String(err)
        }`,
        { extensions: { code: "BAD_MODEL_OUTPUT" } },
      );
    }

    try {
      const raw = JSON.parse(stripFences(text));
      const parsed = parseBuild(raw, input);
      const definitionFile = parsed.definition;
      const normalized = normalizeFileDefinition(definitionFile);
      const problems = graphProblems(normalized.definition);
      if (problems.length > 0) {
        throw new Error(problems.join(" "));
      }
      validateGeneratedDefinition(normalized.definition);
      return {
        build: parsed,
        definition: definitionFile,
        warnings: normalized.warnings,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      feedback = lastError;
    }
  }

  throw new GraphQLError(
    `${BUILD_AGENT}: the model could not produce a valid subflow after ${MAX_BUILD_ATTEMPTS} attempts: ${lastError}`,
    { extensions: { code: "BAD_MODEL_OUTPUT" } },
  );
}

export function parseBuild(
  raw: unknown,
  input: BuildSubflowInput,
): {
  name: string;
  key: string;
  description: string;
  test: {
    input: string;
    expected: Record<string, unknown>;
  };
  definition: Record<string, unknown>;
} {
  const root = asRecord(raw);
  if (!root) throw new Error("the response must be a JSON object");

  const name = asString(root.name) ?? input.description.trim().slice(0, 80);
  const key = normaliseKey(asString(root.key) ?? name) || "generated-subflow";
  const description =
    asString(root.description) ?? input.description.trim().slice(0, 240);
  const definition = asRecord(root.definition);
  if (!definition) throw new Error("definition must be an object");

  const tasks = Array.isArray(definition.tasks) ? definition.tasks : [];
  if (tasks.length === 0) throw new Error("definition.tasks must not be empty");

  // "textPrompt" is a legacy read-model type; runnable prompt steps are tool
  // tasks with toolKey "prompt". Models also sometimes use a bare tool key
  // such as "end_flow" as the task type; fold those into tool tasks.
  const taskTypes = new Set(["decision", "tool", "userDecision", "input"]);
  const normalizedTasks = tasks.map((value) => {
    const task = asRecord(value);
    if (!task) return value;
    if (task.type === "textPrompt") {
      return { ...task, type: "tool", toolKey: "prompt" };
    }
    if (typeof task.type === "string" && !taskTypes.has(task.type)) {
      if (getToolDefinition(task.type)) {
        return {
          ...task,
          type: "tool",
          toolKey:
            typeof task.toolKey === "string" && task.toolKey.trim()
              ? task.toolKey
              : task.type,
        };
      }
    }
    if (
      (task.type === "tool" || task.type == null) &&
      (task.toolKey == null || task.toolKey === "")
    ) {
      return { ...task, type: "tool", toolKey: "prompt" };
    }
    return value;
  });

  const file: Record<string, unknown> = {
    ...definition,
    format: "rolodex-subflow",
    version: 2,
    name,
    key,
    definitionVersion: 1,
    tasks: normalizedTasks,
  };

  const taskRecords = normalizedTasks
    .map(asRecord)
    .filter((task): task is Record<string, unknown> => task != null);
  const firstKey = asString(taskRecords[0]?.key);
  const lastKey = asString(taskRecords[taskRecords.length - 1]?.key);
  if (file.entryTaskId == null && firstKey) file.entryTaskId = firstKey;
  if (!Array.isArray(file.exits) || file.exits.length === 0) {
    if (lastKey) {
      file.exits = [
        { id: "out", name: "Out", sourceTaskId: lastKey, sourceHandle: null },
      ];
    }
  }

  const test = asRecord(root.test);
  const expected = asRecord(test?.expected) ?? {};
  const toolCalls = stringList(expected.toolCalls);
  const goal = asString(expected.goal);
  const finalContains = stringList(expected.finalContains);

  return {
    name,
    key,
    description,
    test: {
      input:
        asString(input.exampleInput) ??
        asString(test?.input) ??
        input.description.trim(),
      expected: {
        ...(toolCalls.length > 0 ? { toolCalls } : {}),
        ...(goal ? { goal } : {}),
        ...(finalContains.length > 0 ? { finalContains } : {}),
      },
    },
    definition: file,
  };
}

function validateGeneratedDefinition(definition: unknown): void {
  const record = asRecord(definition);
  if (!record) throw new Error("normalized definition must be an object");
  const tasks = Array.isArray(record.tasks) ? record.tasks : [];
  const decisions = Array.isArray(record.decisions) ? record.decisions : [];

  const allowedTypes = new Set(["decision", "tool", "userDecision", "input"]);
  const decisionById = new Map<number, Record<string, unknown>>();
  for (const value of decisions) {
    const decision = asRecord(value);
    if (!decision || typeof decision.id !== "number") continue;
    decisionById.set(decision.id, decision);
    if (
      decision.type != null &&
      !["choice", "score", "noul"].includes(String(decision.type))
    ) {
      throw new Error(
        `decision "${String(decision.name ?? decision.id)}" has an invalid type`,
      );
    }
  }

  for (const value of tasks) {
    const task = asRecord(value);
    if (!task) continue;
    const label = String(task.name ?? task.id ?? "task");

    if (!allowedTypes.has(String(task.type))) {
      throw new Error(
        `task "${label}" has unsupported type "${String(task.type)}"`,
      );
    }

    if (task.type === "tool" || task.type === "textPrompt") {
      const toolKey =
        typeof task.toolKey === "string" && task.toolKey.trim()
          ? task.toolKey.trim()
          : "prompt";
      const tool = getToolDefinition(toolKey);
      if (!tool) throw new Error(`task "${label}" uses unknown tool "${toolKey}"`);
      if (
        task.toolOutputType != null &&
        !(tool.outputTypes ?? ["normal"]).includes(task.toolOutputType as never)
      ) {
        throw new Error(
          `task "${label}" uses unsupported output type "${String(task.toolOutputType)}"`,
        );
      }
      validateToolConfig(tool, asRecord(task.toolConfig) ?? null);
    }

    if (task.type === "decision") {
      if (typeof task.decisionId !== "number") {
        throw new Error(`decision task "${label}" has no decision`);
      }
      const decision = decisionById.get(task.decisionId);
      if (!decision) {
        throw new Error(`decision task "${label}" references an unknown decision`);
      }
      const options = Array.isArray(decision.options)
        ? decision.options
            .map((option) => (typeof option === "string" ? option : ""))
            .filter(Boolean)
        : [];
      const results = Array.isArray(task.taskResults) ? task.taskResults : [];
      for (const option of options) {
        const hasTarget = results.some((value) => {
          const result = asRecord(value);
          return (
            result != null &&
            String(result.option ?? "").trim().toLowerCase() ===
              option.trim().toLowerCase() &&
            typeof result.resultTaskId === "number"
          );
        });
        if (!hasTarget) {
          throw new Error(
            `decision task "${label}" has no target for option "${option}"`,
          );
        }
      }
    }
  }
}

async function simulateAndScore(input: {
  definition: Record<string, unknown>;
  test: { input: string; expected: Record<string, unknown> };
  key: string;
  name: string;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: number;
}): Promise<{
  passed: boolean;
  score: number;
  output: string;
  toolCalls: string[];
  steps: unknown[];
  metrics: unknown[];
  error: string | null;
}> {
  try {
    const generator = await createOllamaTextGenerator(input.generationModel);
    const chooser = await createOllamaDecisionChooser(input.decisionModel);
    const agent = createLiveAgent(generator, chooser);
    const { simulateFlow } = await import("@repo/evaluation");
    const started = Date.now();
    const simulated = await simulateFlow({
      definition: input.definition as FlowDefinition,
      input: input.test.input,
      agent,
    });

    const output =
      simulated.output.trim() ||
      simulated.state.trim() ||
      (simulated.toolCalls.length > 0
        ? `Called ${simulated.toolCalls.join(" -> ")}`
        : "");
    const actual: CaseActual = {
      output,
      toolCalls: simulated.toolCalls,
      decisionAnswers: simulated.decisionAnswers,
      steps: simulated.steps,
      latencyMs: Date.now() - started,
    };

    const expected =
      input.test.expected.toolCalls == null &&
      input.test.expected.goal == null &&
      input.test.expected.finalContains == null
        ? { goal: input.test.input }
        : input.test.expected;

    const dataset: EvalDataset = {
      name: "subflow-build",
      target: { kind: "flow", key: input.key },
      cases: [
        {
          id: "build",
          name: input.name,
          input: input.test.input,
          expected: expected as EvalDataset["cases"][number]["expected"],
        },
      ],
    };

    const judge = await createOllamaJudge({ model: input.judgeModel });
    const run = await runEvaluation({
      dataset,
      executor: { run: async () => actual },
      metricProvider: createNativeMetricProvider(judge),
      judgeModel: input.judgeModel,
      generationModel: input.generationModel,
      passThreshold: input.passThreshold,
    });

    const result = run.results[0];
    return {
      passed: result?.passed === true,
      score: run.summary.overallScore,
      output,
      toolCalls: simulated.toolCalls,
      steps: simulated.steps,
      metrics: result?.metrics ?? [],
      error: result?.error ?? simulated.error ?? null,
    };
  } catch (err) {
    return {
      passed: false,
      score: 0,
      output: "",
      toolCalls: [],
      steps: [],
      metrics: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Builds, validates, simulates, and scores a subflow from a description. */
export async function buildSubflowFromDescription(
  userId: number,
  input: BuildSubflowInput,
): Promise<SubflowBuildResult> {
  const description = input.description?.trim() ?? "";
  if (!description) badInput("description is required");

  const generationModel = resolveGenerationModel(
    input.generationModel ?? (await getModelForUser(userId)),
  );
  const decisionModel =
    input.decisionModel?.trim() ||
    (await getDecisionModelForUser(userId)) ||
    DEFAULT_DECISION_MODEL;
  // Prefer an explicit judge. Falling back to the generation model keeps the
  // feature usable on a machine without the default judge installed.
  const judgeModel = input.judgeModel?.trim() || generationModel;
  const passThreshold = Math.min(
    1,
    Math.max(0, input.passThreshold ?? 0.5),
  );

  const generated = await generateJson(input, generationModel);
  const normalized = normalizeFileDefinition(generated.definition);
  const scored = await simulateAndScore({
    definition: normalized.definition,
    test: generated.build.test,
    key: generated.build.key,
    name: generated.build.name,
    generationModel,
    decisionModel,
    judgeModel,
    passThreshold,
  });

  return {
    name: generated.build.name,
    key: generated.build.key,
    description: generated.build.description,
    definition: generated.definition,
    testInput: generated.build.test.input,
    expected: generated.build.test.expected,
    passed: scored.passed,
    score: scored.score,
    output: scored.output,
    toolCalls: scored.toolCalls,
    steps: scored.steps,
    metrics: scored.metrics,
    warnings: generated.warnings,
    error: scored.error,
    generationModel,
    decisionModel,
    judgeModel,
  };
}

async function uniqueSubflowKey(base: string): Promise<string> {
  const clean = normaliseKey(base) || "generated-subflow";
  let candidate = clean;
  for (let suffix = 2; suffix < 10_000; suffix += 1) {
    const [row] = await db
      .select({ id: subflows.id })
      .from(subflows)
      .where(eq(subflows.key, candidate))
      .limit(1);
    if (!row) return candidate;
    candidate = `${clean}-${suffix}`;
  }
  throw new Error("could not allocate a unique subflow key");
}

/** Saves a previously built definition as a loose subflow in the library. */
export async function saveGeneratedSubflow(
  userId: number,
  input: SaveGeneratedSubflowInput,
) {
  const name = input.name?.trim() ?? "";
  if (!name) badInput("name is required");

  const record = asRecord(input.definition);
  if (!record) badInput("definition must be an object");
  if (record.format !== "rolodex-subflow") {
    badInput('definition.format must be "rolodex-subflow"');
  }
  const tasks = Array.isArray(record.tasks) ? record.tasks : [];
  if (tasks.length === 0) badInput("definition.tasks must not be empty");

  const normalized = normalizeFileDefinition({
    ...record,
    name,
    key: normaliseKey(input.key ?? name) || "generated-subflow",
  });
  const problems = graphProblems(normalized.definition);
  if (problems.length > 0) badInput(problems.join(" "));
  validateGeneratedDefinition(normalized.definition);

  const key = await uniqueSubflowKey(input.key || name);
  const saved = await importSubflowFile(userId, {
    ...record,
    name,
    key,
  });
  const subflow = await loadSubflow(saved.subflowId);
  if (!subflow) throw new Error("failed to load the saved subflow");
  return subflow;
}
