import { desc, eq, and } from "drizzle-orm";
import {
  db,
  decisions as decisionsTable,
  evalRuns,
  evaluations,
  standardFlowVersions,
  standardFlows,
  tasks as tasksTable,
} from "@repo/db";
import { DEFAULT_DECISION_MODEL } from "@repo/ai";
import {
  createDecisionExecutor,
  createFlowExecutor,
  createHeuristicJudge,
  createLiveAgent,
  createNativeMetricProvider,
  createOllamaDecisionChooser,
  createOllamaJudge,
  createOllamaTextGenerator,
  createPromptExecutor,
  createScriptedCaseExecutor,
  judgeModelWarning,
  resolveGenerationModel,
  resolveJudgeModel,
  runEvaluation as runEvaluationHarness,
  saveEvalRun,
  type CaseExecutor,
  type DecisionDefinition,
  type EvalDataset,
  type EvalRunResult,
  type FlowDefinition,
} from "@repo/evaluation";
import type { EvaluationRow, EvalRunRow } from "./evaluation-service";
import { listEvaluationAttachments } from "./evaluation-service";
import {
  getFileEntryForApi,
  getFileTextForApi,
} from "../file/file-entry-service";
import { createEvaluationToolRunner } from "./evaluation-tool-runner";

export type EvaluationRunMode = "live" | "offline";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function loadFlowDefinition(
  key: string,
  version: number | null,
): Promise<FlowDefinition> {
  const [flow] = await db
    .select({ id: standardFlows.id })
    .from(standardFlows)
    .where(eq(standardFlows.key, key))
    .limit(1);
  if (!flow) throw new Error(`standard flow "${key}" does not exist`);

  const [row] =
    version != null
      ? await db
          .select()
          .from(standardFlowVersions)
          .where(
            and(
              eq(standardFlowVersions.standardFlowId, flow.id),
              eq(standardFlowVersions.version, version),
            ),
          )
          .limit(1)
      : await db
          .select()
          .from(standardFlowVersions)
          .where(eq(standardFlowVersions.standardFlowId, flow.id))
          .orderBy(desc(standardFlowVersions.version))
          .limit(1);

  if (!row) {
    throw new Error(
      `standard flow "${key}" version ${version ?? "(latest)"} does not exist`,
    );
  }
  return row.definition as FlowDefinition;
}

async function loadDecision(key: string): Promise<DecisionDefinition> {
  const numeric = Number(key);
  const [row] = Number.isInteger(numeric)
    ? await db
        .select()
        .from(decisionsTable)
        .where(eq(decisionsTable.id, numeric))
        .limit(1)
    : await db
        .select()
        .from(decisionsTable)
        .where(eq(decisionsTable.name, key))
        .limit(1);
  if (!row) throw new Error(`decision "${key}" does not exist`);
  return {
    type: row.type,
    decisionPremise: row.decisionPremise,
    instruction: row.instruction,
    options: row.options ?? undefined,
    optionDescriptions: row.optionDescriptions ?? undefined,
  };
}

interface PromptTarget {
  template: string;
  system?: string;
  model?: string;
}

async function loadPromptTarget(
  key: string,
  override: Record<string, unknown> | null,
): Promise<PromptTarget> {
  const numeric = Number(key);
  if (!Number.isInteger(numeric)) {
    throw new Error("prompt targets must reference an existing task id");
  }
  const [task] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, numeric))
    .limit(1);
  if (!task) throw new Error(`prompt task ${numeric} does not exist`);

  const config = { ...(asRecord(task.toolConfig) ?? {}), ...(override ?? {}) };
  const template =
    typeof config.prompt === "string" && config.prompt.trim()
      ? config.prompt
      : "{{input}}";

  return {
    template,
    system: typeof config.system === "string" ? config.system : undefined,
    model: typeof config.model === "string" ? config.model : undefined,
  };
}

/**
 * Materializes selected file entries into one tool-state record. A template can
 * read `{{files.0.text}}`, `{{files.0.name}}`, and so on.
 */
async function loadFileToolState(
  userId: number,
  fileIds: number[],
  evaluationId: number,
): Promise<Record<string, unknown>[]> {
  const files: Record<string, unknown>[] = [];
  for (const id of fileIds) {
    const row = await getFileEntryForApi(id, userId);
    if (!row || row.kind !== "file") {
      throw new Error(`file entry ${id} does not exist`);
    }
    const text = await getFileTextForApi(id, null, userId);
    files.push({
      id: row.id,
      name: row.name,
      path: row.relativePath,
      fileType: row.fileType,
      text,
    });
  }

  // Evaluation-owned uploads live in `evaluationAttachments`, not `files/`.
  const attachments = await listEvaluationAttachments(evaluationId);
  for (const attachment of attachments) {
    files.push({
      id: `evaluation-${evaluationId}-${attachment.id}`,
      name: attachment.name,
      path: `evaluations/${evaluationId}/${attachment.name}`,
      fileType: "plaintext",
      text: attachment.content,
    });
  }

  return files.length > 0 ? [{ files }] : [];
}

/** The todo override is exposed as `{ todos: [...] }` in the initial state. */
function todoToolState(
  evaluation: EvaluationRow,
): Record<string, unknown> | null {
  const todos = Array.isArray(evaluation.todos) ? evaluation.todos : [];
  return todos.length > 0 ? { todos } : null;
}

function applyToolConfigToFlow(
  definition: FlowDefinition,
  override: Record<string, unknown> | null,
): FlowDefinition {
  if (!override) return definition;
  const tasks = definition.tasks.map((task) => ({ ...task }));
  const start = tasks[0];
  if (!start) return { ...definition, tasks };
  start.toolConfig = {
    ...(asRecord(start.toolConfig) ?? {}),
    ...override,
  };
  return { ...definition, tasks };
}

function buildDataset(
  evaluation: EvaluationRow,
  prompt: PromptTarget | null,
): EvalDataset {
  return {
    name: `evaluation-${evaluation.id}`,
    description: evaluation.description,
    target: {
      kind: evaluation.targetKind,
      key: evaluation.targetKey,
      version: evaluation.targetVersion ?? undefined,
    },
    cases: [
      {
        id: `evaluation-${evaluation.id}`,
        name: evaluation.name,
        input: evaluation.state,
        prompt: prompt?.template,
        expected: (evaluation.expected ??
          {}) as EvalDataset["cases"][number]["expected"],
      },
    ],
  };
}

async function buildExecutor(input: {
  evaluation: EvaluationRow;
  prompt: PromptTarget | null;
  toolState: Record<string, unknown>[];
  mode: EvaluationRunMode;
  generationModel: string;
  decisionModel: string;
}): Promise<CaseExecutor> {
  const { evaluation, prompt, toolState, mode } = input;

  if (evaluation.targetKind === "flow") {
    const definition = applyToolConfigToFlow(
      await loadFlowDefinition(evaluation.targetKey, evaluation.targetVersion),
      asRecord(evaluation.toolConfig),
    );
    if (mode === "offline") {
      return createFlowExecutor({ definition, offline: true, toolState });
    }
    const generator = await createOllamaTextGenerator(input.generationModel);
    const chooser = await createOllamaDecisionChooser(input.decisionModel);
    return createFlowExecutor({
      definition,
      toolState,
      agentFor: () => createLiveAgent(generator, chooser),
      toolRunner: createEvaluationToolRunner({
        userId: evaluation.authorId,
        generationModel: input.generationModel,
        decisionModel: input.decisionModel,
      }),
    });
  }

  if (evaluation.targetKind === "decision") {
    if (mode === "offline") return createScriptedCaseExecutor();
    const chooser = await createOllamaDecisionChooser(input.decisionModel);
    return createDecisionExecutor(
      chooser,
      await loadDecision(evaluation.targetKey),
    );
  }

  if (mode === "offline") return createScriptedCaseExecutor();
  const generator = await createOllamaTextGenerator(input.generationModel);
  return createPromptExecutor(generator, {
    toolState,
    system: prompt?.system,
    model: prompt?.model,
  });
}

function failedRun(
  evaluation: EvaluationRow,
  generationModel: string,
  judgeModel: string,
): EvalRunResult {
  return {
    dataset: `evaluation-${evaluation.id}`,
    targetKind: evaluation.targetKind,
    targetKey: evaluation.targetKey,
    targetVersion: evaluation.targetVersion ?? null,
    generationModel,
    judgeModel,
    metricProvider: "native",
    results: [],
    summary: {
      overallScore: 0,
      metricAverages: [],
      passedCount: 0,
      caseCount: 0,
    },
  };
}

async function persistFailure(input: {
  evaluation: EvaluationRow;
  generationModel: string;
  judgeModel: string;
  error: string;
}): Promise<EvalRunRow> {
  const stored = await saveEvalRun({
    run: failedRun(input.evaluation, input.generationModel, input.judgeModel),
    evaluationId: input.evaluation.id,
    status: "failed",
    error: input.error,
  });
  await markEvaluationRun(input.evaluation.id, stored.id);
  const [row] = await db
    .select()
    .from(evalRuns)
    .where(eq(evalRuns.id, stored.id))
    .limit(1);
  if (!row) throw new Error("failed to load persisted evaluation run");
  return row;
}

async function markEvaluationRun(
  evaluationId: number,
  runId: number,
): Promise<void> {
  await db
    .update(evaluations)
    .set({ lastRunId: runId, lastRunAt: new Date(), updatedAt: new Date() })
    .where(eq(evaluations.id, evaluationId));
}

/**
 * Runs a saved evaluation in-process with the simulator. This deliberately
 * never touches the task queue: evaluations are an isolated verification path.
 * Flow getters (find_*, read_*) query the evaluation owner's real data, while
 * every mutating tool is simulated so the run cannot change or delete anything.
 */
export async function executeEvaluation(
  evaluation: EvaluationRow,
  mode: EvaluationRunMode = "live",
): Promise<EvalRunRow> {
  const generationModel = resolveGenerationModel(
    evaluation.generationModel || undefined,
  );
  const judgeModel =
    mode === "offline"
      ? "heuristic-judge"
      : resolveJudgeModel(evaluation.judgeModel || undefined);
  const decisionModel =
    evaluation.decisionModel.trim() ||
    process.env.EVAL_DECISION_MODEL?.trim() ||
    DEFAULT_DECISION_MODEL;

  try {
    const prompt =
      evaluation.targetKind === "prompt"
        ? await loadPromptTarget(
            evaluation.targetKey,
            asRecord(evaluation.toolConfig),
          )
        : null;
    const fileState = await loadFileToolState(
      evaluation.authorId,
      evaluation.fileIds ?? [],
      evaluation.id,
    );
    const todoState = todoToolState(evaluation);
    const toolState =
      fileState.length > 0 || todoState
        ? [{ ...(fileState[0] ?? {}), ...(todoState ?? {}) }]
        : [];
    const dataset = buildDataset(evaluation, prompt);
    const executor = await buildExecutor({
      evaluation,
      prompt,
      toolState,
      mode,
      generationModel,
      decisionModel,
    });

    const judge =
      mode === "offline"
        ? createHeuristicJudge()
        : await createOllamaJudge({ model: judgeModel });
    const warning = judgeModelWarning(judgeModel, generationModel);
    if (warning && mode !== "offline") console.warn(`warning: ${warning}`);

    const run = await runEvaluationHarness({
      dataset,
      executor,
      metricProvider: createNativeMetricProvider(judge),
      judgeModel,
      generationModel,
      passThreshold: evaluation.passThreshold,
    });

    const stored = await saveEvalRun({
      run,
      evaluationId: evaluation.id,
      status: "completed",
    });
    await markEvaluationRun(evaluation.id, stored.id);

    const [row] = await db
      .select()
      .from(evalRuns)
      .where(eq(evalRuns.id, stored.id))
      .limit(1);
    if (!row) throw new Error("failed to load persisted evaluation run");
    return row;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return persistFailure({
      evaluation,
      generationModel,
      judgeModel,
      error: message,
    });
  }
}
