import {
  and,
  eq,
  gt,
  inArray,
  lte,
  notInArray,
  type SQL,
} from "drizzle-orm";
import {
  db,
  decisions,
  subflows,
  taskResults,
  tasks,
  userDecisionOptions,
  type AppDatabase,
} from "@repo/db";
import { flowContentHash } from "../standardFlow/content";

type TransactionExecutor = Parameters<
  Parameters<AppDatabase["transaction"]>[0]
>[0];
type Executor = AppDatabase | TransactionExecutor;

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

function asTaskList(definition: unknown): TemplateTaskDefinition[] {
  if (definition == null || typeof definition !== "object") return [];
  const list = (definition as Record<string, unknown>).tasks;
  return Array.isArray(list)
    ? (list.filter(
        (task): task is TemplateTaskDefinition =>
          task != null && typeof task === "object" && !Array.isArray(task),
      ) as TemplateTaskDefinition[])
    : [];
}

function asDecisionList(definition: unknown): Array<Record<string, unknown>> {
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

function idOf(task: TemplateTaskDefinition): number | null {
  return typeof task.id === "number" ? task.id : null;
}

/** The negative id block reserved for one template's canonical tasks. */
function taskIdRange(subflowId: number): SQL | undefined {
  const base = subflowId * 100_000;
  return and(gt(tasks.id, -(base + 100_000)), lte(tasks.id, -(base + 1)));
}

function decisionIdRange(subflowId: number): SQL | undefined {
  const base = subflowId * 100_000;
  return and(
    gt(decisions.id, -(base + 100_000)),
    lte(decisions.id, -(base + 50_001)),
  );
}

function taskValues(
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

function resultValues(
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

function optionValues(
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

async function upsertTask(
  executor: Executor,
  task: TemplateTaskDefinition,
  id: number,
): Promise<void> {
  const values = taskValues(task, id);

  if (id >= 0) {
    // Existing user tasks are the source of truth for manual encapsulation.
    // Never create a new positive id here: those come from the identity
    // sequence, not from a definition.
    const [existing] = await executor
      .select({ id: tasks.id })
      .from(tasks)
      .where(eq(tasks.id, id))
      .limit(1);
    if (!existing) return;
    const { id: _id, ...updates } = values;
    await executor.update(tasks).set(updates).where(eq(tasks.id, id));
    return;
  }

  await executor
    .insert(tasks)
    .overridingSystemValue()
    .values(values)
    .onConflictDoUpdate({
      target: tasks.id,
      set: {
        name: values.name,
        type: values.type,
        decisionId: values.decisionId,
        fallbackTaskId: values.fallbackTaskId,
        toolKey: values.toolKey,
        toolConfig: values.toolConfig,
        toolOutputType: values.toolOutputType,
        onTrueTaskId: values.onTrueTaskId,
        onFalseTaskId: values.onFalseTaskId,
        joinTaskId: values.joinTaskId,
        model: values.model,
        decisionModel: values.decisionModel,
        decisionStateConfig: values.decisionStateConfig,
        forceUserDecideIfNoMatch: values.forceUserDecideIfNoMatch,
        canRunInParallel: values.canRunInParallel,
        prioritize: values.prioritize,
        userDecisionType: values.userDecisionType,
        userDecisionConfig: values.userDecisionConfig,
      },
    });
}

async function replaceResultsAndOptions(
  executor: Executor,
  task: TemplateTaskDefinition,
  id: number,
): Promise<void> {
  await executor.delete(taskResults).where(eq(taskResults.taskId, id));
  await executor
    .delete(userDecisionOptions)
    .where(eq(userDecisionOptions.taskId, id));

  const results = Array.isArray(task.taskResults) ? task.taskResults : [];
  if (results.length > 0) {
    await executor
      .insert(taskResults)
      .values(results.map((result) => resultValues(id, result)));
  }

  const options = Array.isArray(task.userDecisionOptions)
    ? task.userDecisionOptions
    : [];
  if (options.length > 0) {
    await executor
      .insert(userDecisionOptions)
      .values(options.map((option, index) => optionValues(id, option, index)));
  }
}

/**
 * Makes the real task rows behind a template match its definition. Seeded
 * standards use negative, template-scoped ids so the stored content hash stays
 * stable; manual templates keep their existing positive task rows.
 *
 * Results and options are replaced wholesale because they have no stable keys
 * in the file format. Existing rows for tasks that disappeared are removed.
 */
export async function materializeTemplateTasks(
  executor: Executor,
  subflowId: number,
  definition: unknown,
  options: { authorId: number },
): Promise<void> {
  const taskList = asTaskList(definition);
  const keepTaskIds: number[] = [];
  const keepDecisionIds: number[] = [];

  const decisionList = asDecisionList(definition);
  for (const decision of decisionList) {
    if (typeof decision.id !== "number") continue;
    const id = decision.id;
    keepDecisionIds.push(id);

    if (id >= 0) {
      await executor
        .update(decisions)
        .set({
          name: typeof decision.name === "string" ? decision.name : "Decision",
          type: (typeof decision.type === "string"
            ? decision.type
            : "choice") as never,
          decisionPremise:
            typeof decision.decisionPremise === "string"
              ? decision.decisionPremise
              : "",
          instruction:
            typeof decision.instruction === "string"
              ? decision.instruction
              : "",
          options: Array.isArray(decision.options)
            ? (decision.options as string[])
            : null,
          optionDescriptions: Array.isArray(decision.optionDescriptions)
            ? (decision.optionDescriptions as string[])
            : null,
        })
        .where(eq(decisions.id, id));
      continue;
    }

    await executor
      .insert(decisions)
      .overridingSystemValue()
      .values({
        id,
        name: typeof decision.name === "string" ? decision.name : "Decision",
        type: (typeof decision.type === "string"
          ? decision.type
          : "choice") as never,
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
        authorId: options.authorId,
      })
      .onConflictDoUpdate({
        target: decisions.id,
        set: {
          name: typeof decision.name === "string" ? decision.name : "Decision",
          type: (typeof decision.type === "string"
            ? decision.type
            : "choice") as never,
          decisionPremise:
            typeof decision.decisionPremise === "string"
              ? decision.decisionPremise
              : "",
          instruction:
            typeof decision.instruction === "string"
              ? decision.instruction
              : "",
          options: Array.isArray(decision.options)
            ? (decision.options as string[])
            : null,
          optionDescriptions: Array.isArray(decision.optionDescriptions)
            ? (decision.optionDescriptions as string[])
            : null,
        },
      });
  }

  for (const task of taskList) {
    const id = idOf(task);
    if (id == null) continue;
    keepTaskIds.push(id);
    await upsertTask(executor, task, id);
    await replaceResultsAndOptions(executor, task, id);
  }

  // Remove canonical tasks that the new definition no longer contains. Only
  // the template's reserved negative block is touched, so unrelated user tasks
  // are never deleted by a standard update.
  const taskRange = taskIdRange(subflowId);
  if (taskRange) {
    const staleConditions = [taskRange];
    if (keepTaskIds.length > 0) {
      staleConditions.push(notInArray(tasks.id, keepTaskIds));
    }
    const stale = await executor
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(...staleConditions));

    const staleIds = stale.map((row) => row.id);
    if (staleIds.length > 0) {
      await executor
        .delete(taskResults)
        .where(inArray(taskResults.taskId, staleIds));
      await executor
        .delete(userDecisionOptions)
        .where(inArray(userDecisionOptions.taskId, staleIds));
      await executor.delete(tasks).where(inArray(tasks.id, staleIds));
    }
  }

  const decisionRange = decisionIdRange(subflowId);
  if (decisionRange) {
    const staleConditions = [decisionRange];
    if (keepDecisionIds.length > 0) {
      staleConditions.push(notInArray(decisions.id, keepDecisionIds));
    }
    await executor.delete(decisions).where(and(...staleConditions));
  }
}

/** True when every canonical task in the definition already has a real row. */
export async function templateTasksExist(
  executor: Executor,
  definition: unknown,
): Promise<boolean> {
  const ids = asTaskList(definition)
    .map(idOf)
    .filter((id): id is number => id != null);
  if (ids.length === 0) return true;
  const rows = await executor
    .select({ id: tasks.id })
    .from(tasks)
    .where(inArray(tasks.id, ids));
  return rows.length === ids.length;
}

/**
 * Clears links in switch tool configs that point at deleted task ids. Switch
 * targets live in JSON, so they cannot be cleared with one UPDATE.
 */
async function clearSwitchTargets(
  executor: Executor,
  ids: number[],
): Promise<void> {
  if (ids.length === 0) return;
  const deleted = new Set(ids);
  const switchRows = await executor
    .select({ id: tasks.id, toolConfig: tasks.toolConfig })
    .from(tasks)
    .where(eq(tasks.toolKey, "switch"));

  for (const row of switchRows) {
    const config = row.toolConfig;
    if (config == null || typeof config !== "object" || Array.isArray(config)) {
      continue;
    }
    const record = config as Record<string, unknown>;
    let changed = false;
    const cases = Array.isArray(record.cases)
      ? record.cases.map((entry) => {
          if (entry == null || typeof entry !== "object") return entry;
          const next = (entry as Record<string, unknown>).nextTaskId;
          if (typeof next !== "number" || !deleted.has(next)) return entry;
          changed = true;
          return { ...(entry as Record<string, unknown>), nextTaskId: null };
        })
      : record.cases;
    const defaultTaskId =
      typeof record.defaultTaskId === "number" &&
      deleted.has(record.defaultTaskId)
        ? null
        : record.defaultTaskId;
    if (record.defaultTaskId !== defaultTaskId) changed = true;
    if (changed) {
      await executor
        .update(tasks)
        .set({ toolConfig: { ...record, cases, defaultTaskId } })
        .where(eq(tasks.id, row.id));
    }
  }
}

/** Removes every real task/decision owned by a template, plus their links. */
export async function deleteTemplateTasks(
  executor: Executor,
  subflowId: number,
  definition?: unknown,
): Promise<void> {
  const ids = new Set<number>();
  if (definition != null) {
    for (const task of asTaskList(definition)) {
      const id = idOf(task);
      if (id != null) ids.add(id);
    }
  }

  // Include any canonical rows reserved for this template that a stale
  // definition no longer mentions.
  const taskRange = taskIdRange(subflowId);
  if (taskRange) {
    const rows = await executor
      .select({ id: tasks.id })
      .from(tasks)
      .where(taskRange);
    for (const row of rows) ids.add(row.id);
  }

  const taskIds = [...ids];
  if (taskIds.length > 0) {
    await executor
      .delete(taskResults)
      .where(inArray(taskResults.taskId, taskIds));
    await executor
      .delete(userDecisionOptions)
      .where(inArray(userDecisionOptions.taskId, taskIds));

    // Clear links in other flows that pointed at the deleted tasks.
    await executor
      .update(tasks)
      .set({ fallbackTaskId: null })
      .where(inArray(tasks.fallbackTaskId, taskIds));
    await executor
      .update(tasks)
      .set({ onTrueTaskId: null })
      .where(inArray(tasks.onTrueTaskId, taskIds));
    await executor
      .update(tasks)
      .set({ onFalseTaskId: null })
      .where(inArray(tasks.onFalseTaskId, taskIds));
    await executor
      .update(tasks)
      .set({ joinTaskId: null })
      .where(inArray(tasks.joinTaskId, taskIds));
    await executor
      .update(taskResults)
      .set({ resultTaskId: null })
      .where(inArray(taskResults.resultTaskId, taskIds));
    await executor
      .update(userDecisionOptions)
      .set({ resultTaskId: null })
      .where(inArray(userDecisionOptions.resultTaskId, taskIds));

    await clearSwitchTargets(executor, taskIds);
    await executor.delete(tasks).where(inArray(tasks.id, taskIds));
  }

  const decisionIds = new Set<number>();
  if (definition != null) {
    for (const decision of asDecisionList(definition)) {
      if (typeof decision.id === "number") decisionIds.add(decision.id);
    }
  }
  const decisionRange = decisionIdRange(subflowId);
  if (decisionRange) {
    const rows = await executor
      .select({ id: decisions.id })
      .from(decisions)
      .where(decisionRange);
    for (const row of rows) decisionIds.add(row.id);
  }
  if (decisionIds.size > 0) {
    await executor
      .delete(decisions)
      .where(inArray(decisions.id, [...decisionIds]));
  }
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

/**
 * Marks every standard template that owns a task as customized. The standard
 * sync uses this to guarantee a user's edit is never overwritten, even when
 * the stored definition snapshot has not caught up yet.
 */
export async function markTemplateCustomizedForTask(
  taskId: number,
): Promise<void> {
  const rows = await db.select().from(subflows);
  for (const row of rows) {
    const definition = row.definition;
    if (!asTaskList(definition).some((task) => idOf(task) === taskId)) continue;
    if (!row.sourceKey || row.customized) continue;
    await db
      .update(subflows)
      .set({ customized: true, updatedAt: new Date() })
      .where(eq(subflows.id, row.id));
  }
}

/**
 * Replaces one task snapshot in each owning definition so standard review and
 * content hashes reflect direct task edits.
 */
export async function refreshTemplateDefinitionForTask(
  taskId: number,
): Promise<void> {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  const results = await db
    .select()
    .from(taskResults)
    .where(eq(taskResults.taskId, taskId));
  const options = await db
    .select()
    .from(userDecisionOptions)
    .where(eq(userDecisionOptions.taskId, taskId));
  const snapshot = task ? nestedTaskFromRows(task, results, options) : null;

  const rows = await db.select().from(subflows);
  for (const row of rows) {
    if (row.definition == null || typeof row.definition !== "object") continue;
    const definition = row.definition as Record<string, unknown>;
    const list = asTaskList(definition);
    const index = list.findIndex((entry) => idOf(entry) === taskId);
    if (index < 0) continue;

    const nextTasks = [...list];
    if (snapshot) {
      nextTasks[index] = {
        ...list[index],
        ...snapshot,
      };
    } else {
      nextTasks.splice(index, 1);
    }

    const nextDefinition = { ...definition, tasks: nextTasks };
    const currentHash = flowContentHash({
      key: row.key,
      name: row.name,
      definition: row.definition,
      inputMappings: row.inputMappings,
      outputMappings: row.outputMappings,
      maxDepth: row.maxDepth,
    });
    const nextHash = flowContentHash({
      key: row.key,
      name: row.name,
      definition: nextDefinition,
      inputMappings: row.inputMappings,
      outputMappings: row.outputMappings,
      maxDepth: row.maxDepth,
    });
    if (currentHash === nextHash) continue;

    const customized =
      row.sourceKey != null && row.sourceContentHash != null
        ? nextHash !== row.sourceContentHash
        : row.customized;

    await db
      .update(subflows)
      .set({
        definition: nextDefinition,
        version: row.version + 1,
        customized,
        updatedAt: new Date(),
      })
      .where(eq(subflows.id, row.id));
  }
}
