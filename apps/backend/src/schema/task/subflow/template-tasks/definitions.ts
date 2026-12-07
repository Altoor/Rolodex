import { and, gt, lte, type SQL } from "drizzle-orm";
import {
  decisions,
  tasks,
  type AppDatabase,
  type taskResults,
  type userDecisionOptions,
} from "@repo/db";

export type TransactionExecutor = Parameters<
  Parameters<AppDatabase["transaction"]>[0]
>[0];
export type Executor = AppDatabase | TransactionExecutor;

type TaskRow = typeof tasks.$inferSelect;
type TaskResultRow = typeof taskResults.$inferSelect;
type UserDecisionOptionRow = typeof userDecisionOptions.$inferSelect;

/** A definition task as stored on a subflow row. */
export interface TemplateTaskDefinition {
  id?: unknown;
  name?: unknown;
  type?: unknown;
  decisionId?: unknown;
  fallbackTaskId?: unknown;
  toolKey?: unknown;
  toolConfig?: unknown;
  toolOutputType?: unknown;
  onTrueTaskId?: unknown;
  onFalseTaskId?: unknown;
  joinTaskId?: unknown;
  model?: unknown;
  decisionModel?: unknown;
  decisionStateConfig?: unknown;
  forceUserDecideIfNoMatch?: unknown;
  canRunInParallel?: unknown;
  prioritize?: unknown;
  userDecisionType?: unknown;
  userDecisionConfig?: unknown;
  subflowKey?: unknown;
  subflowVersion?: unknown;
  taskResults?: unknown;
  userDecisionOptions?: unknown;
  [key: string]: unknown;
}

export function asTaskList(definition: unknown): TemplateTaskDefinition[] {
  if (definition == null || typeof definition !== "object") return [];
  const list = (definition as Record<string, unknown>).tasks;
  return Array.isArray(list)
    ? (list.filter(
        (task): task is TemplateTaskDefinition =>
          task != null && typeof task === "object" && !Array.isArray(task),
      ) as TemplateTaskDefinition[])
    : [];
}

export function asDecisionList(
  definition: unknown,
): Array<Record<string, unknown>> {
  if (definition == null || typeof definition !== "object") return [];
  const list = (definition as Record<string, unknown>).decisions;
  return Array.isArray(list)
    ? (list.filter(
        (decision): decision is Record<string, unknown> =>
          decision != null &&
          typeof decision === "object" &&
          !Array.isArray(decision),
      ) as Array<Record<string, unknown>>)
    : [];
}

export function idOf(task: TemplateTaskDefinition): number | null {
  return typeof task.id === "number" ? task.id : null;
}

/** The negative id block reserved for one template's canonical tasks. */
export function taskIdRange(subflowId: number): SQL | undefined {
  const base = subflowId * 100_000;
  return and(gt(tasks.id, -(base + 100_000)), lte(tasks.id, -(base + 1)));
}

export function decisionIdRange(subflowId: number): SQL | undefined {
  const base = subflowId * 100_000;
  return and(
    gt(decisions.id, -(base + 100_000)),
    lte(decisions.id, -(base + 50_001)),
  );
}

export function decisionValues(decision: Record<string, unknown>) {
  return {
    name: typeof decision.name === "string" ? decision.name : "Decision",
    type: (typeof decision.type === "string" ? decision.type : "choice") as never,
    decisionPremise:
      typeof decision.decisionPremise === "string"
        ? decision.decisionPremise
        : "",
    instruction:
      typeof decision.instruction === "string" ? decision.instruction : "",
    options: Array.isArray(decision.options)
      ? (decision.options as string[])
      : null,
    optionDescriptions: Array.isArray(decision.optionDescriptions)
      ? (decision.optionDescriptions as string[])
      : null,
  };
}

export function taskValues(
  task: TemplateTaskDefinition,
  id: number,
): typeof tasks.$inferInsert & { id: number } {
  return {
    id,
    name: typeof task.name === "string" ? task.name : "Untitled",
    type: (typeof task.type === "string" ? task.type : "decision") as never,
    decisionId: typeof task.decisionId === "number" ? task.decisionId : null,
    fallbackTaskId:
      typeof task.fallbackTaskId === "number" ? task.fallbackTaskId : null,
    toolKey: typeof task.toolKey === "string" ? task.toolKey : null,
    toolConfig: task.toolConfig ?? null,
    toolOutputType: (typeof task.toolOutputType === "string"
      ? task.toolOutputType
      : "normal") as never,
    onTrueTaskId:
      typeof task.onTrueTaskId === "number" ? task.onTrueTaskId : null,
    onFalseTaskId:
      typeof task.onFalseTaskId === "number" ? task.onFalseTaskId : null,
    joinTaskId: typeof task.joinTaskId === "number" ? task.joinTaskId : null,
    model: typeof task.model === "string" ? task.model : null,
    decisionModel:
      typeof task.decisionModel === "string" ? task.decisionModel : null,
    decisionStateConfig: task.decisionStateConfig ?? null,
    forceUserDecideIfNoMatch:
      typeof task.forceUserDecideIfNoMatch === "boolean"
        ? task.forceUserDecideIfNoMatch
        : true,
    canRunInParallel:
      typeof task.canRunInParallel === "boolean"
        ? task.canRunInParallel
        : true,
    prioritize: typeof task.prioritize === "boolean" ? task.prioritize : false,
    userDecisionType: (typeof task.userDecisionType === "string"
      ? task.userDecisionType
      : "list") as never,
    userDecisionConfig: task.userDecisionConfig ?? null,
  };
}

export function resultValues(
  taskId: number,
  result: unknown,
): typeof taskResults.$inferInsert {
  const row = (result ?? {}) as Record<string, unknown>;
  return {
    taskId,
    type: (typeof row.type === "string" ? row.type : "choice") as never,
    option: typeof row.option === "string" ? row.option : null,
    scoreThreshold:
      typeof row.scoreThreshold === "number" ? row.scoreThreshold : null,
    probabilityThreshold:
      typeof row.probabilityThreshold === "number"
        ? row.probabilityThreshold
        : null,
    confidenceThreshold:
      typeof row.confidenceThreshold === "number"
        ? row.confidenceThreshold
        : null,
    resultTaskId:
      typeof row.resultTaskId === "number" ? row.resultTaskId : null,
    appendState: row.appendState === true,
  };
}

export function optionValues(
  taskId: number,
  option: unknown,
  index: number,
): typeof userDecisionOptions.$inferInsert {
  const row = (option ?? {}) as Record<string, unknown>;
  return {
    taskId,
    kind: (typeof row.kind === "string" ? row.kind : "static") as never,
    label: typeof row.label === "string" ? row.label : null,
    description:
      typeof row.description === "string" ? row.description : null,
    value: typeof row.value === "string" ? row.value : null,
    selector: row.selector ?? null,
    labelPath: typeof row.labelPath === "string" ? row.labelPath : null,
    descriptionPath:
      typeof row.descriptionPath === "string" ? row.descriptionPath : null,
    valuePath: typeof row.valuePath === "string" ? row.valuePath : null,
    resultTaskId:
      typeof row.resultTaskId === "number" ? row.resultTaskId : null,
    appendState: row.appendState === true,
    sortOrder:
      typeof row.sortOrder === "number" ? row.sortOrder : index,
  };
}

/** Converts live rows back into the definition shape used by the editor. */
export function nestedTaskFromRows(
  task: TaskRow,
  results: TaskResultRow[],
  options: UserDecisionOptionRow[],
): Record<string, unknown> {
  return {
    id: task.id,
    name: task.name,
    type: task.type,
    decisionId: task.decisionId,
    fallbackTaskId: task.fallbackTaskId,
    toolKey: task.toolKey,
    toolConfig: task.toolConfig,
    toolOutputType: task.toolOutputType,
    onTrueTaskId: task.onTrueTaskId,
    onFalseTaskId: task.onFalseTaskId,
    joinTaskId: task.joinTaskId,
    model: task.model,
    decisionModel: task.decisionModel,
    decisionStateConfig: task.decisionStateConfig,
    forceUserDecideIfNoMatch: task.forceUserDecideIfNoMatch,
    canRunInParallel: task.canRunInParallel,
    prioritize: task.prioritize,
    userDecisionType: task.userDecisionType,
    userDecisionConfig: task.userDecisionConfig,
    taskResults: results.map((result) => ({
      type: result.type,
      option: result.option,
      scoreThreshold: result.scoreThreshold,
      probabilityThreshold: result.probabilityThreshold,
      confidenceThreshold: result.confidenceThreshold,
      resultTaskId: result.resultTaskId,
      appendState: result.appendState,
    })),
    userDecisionOptions: options.map((option) => ({
      kind: option.kind,
      label: option.label,
      description: option.description,
      value: option.value,
      selector: option.selector,
      labelPath: option.labelPath,
      descriptionPath: option.descriptionPath,
      valuePath: option.valuePath,
      resultTaskId: option.resultTaskId,
      appendState: option.appendState,
      sortOrder: option.sortOrder,
    })),
  };
}
