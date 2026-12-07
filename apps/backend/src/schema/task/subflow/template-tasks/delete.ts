import { eq, inArray } from "drizzle-orm";
import { decisions, taskResults, tasks, userDecisionOptions } from "@repo/db";
import {
  asDecisionList,
  asTaskList,
  decisionIdRange,
  idOf,
  taskIdRange,
  type Executor,
} from "./definitions";

/**
 * Clears links in switch tool configs that point at deleted task ids. Switch
 * targets live in JSON, so they cannot be cleared with one UPDATE.
 */
export async function clearSwitchTargets(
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

/** Removes task rows and every inbound link that pointed at them. */
export async function removeTasksAndLinks(
  executor: Executor,
  taskIds: number[],
): Promise<void> {
  if (taskIds.length === 0) return;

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

  await removeTasksAndLinks(executor, [...ids]);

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

/**
 * Removes positive member tasks that a customized definition added but the
 * standard does not contain. Reset replaces the definition outright, so those
 * rows would otherwise survive as unreferenced orphans.
 */
export async function deleteOrphanedPositiveTasks(
  executor: Executor,
  previousDefinition: unknown,
  nextDefinition: unknown,
): Promise<void> {
  if (previousDefinition == null) return;

  const nextIds = new Set(
    asTaskList(nextDefinition)
      .map(idOf)
      .filter((id): id is number => id != null),
  );
  const orphanIds = asTaskList(previousDefinition)
    .map(idOf)
    .filter((id): id is number => id != null && id > 0 && !nextIds.has(id));

  await removeTasksAndLinks(executor, [...new Set(orphanIds)]);
}
