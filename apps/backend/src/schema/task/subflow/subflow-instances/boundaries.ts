import { and, inArray, notInArray } from "drizzle-orm";
import { taskResults, tasks, userDecisionOptions } from "@repo/db";
import { clearSwitchTargets } from "../template-tasks/delete";
import type { Executor, InstanceRow } from "./types";

/** Boundary task ids owned by an instance: its entry plus every exit. */
export function boundaryIds(instance: InstanceRow): number[] {
  const exits = Array.isArray(instance.exits)
    ? (instance.exits as Array<Record<string, unknown>>)
    : [];
  const ids = [instance.entryTaskId];
  for (const exit of exits) {
    if (typeof exit.exitTaskId === "number") ids.push(exit.exitTaskId);
  }
  return ids.filter((id) => id > 0);
}

/**
 * Clears every reference that points at the given boundary tasks, including
 * switch targets stored in JSON. Must run before the boundary rows are deleted.
 */
export async function clearBoundaryReferences(
  executor: Executor,
  ids: number[],
): Promise<void> {
  if (ids.length === 0) return;
  await executor
    .update(tasks)
    .set({ fallbackTaskId: null })
    .where(inArray(tasks.fallbackTaskId, ids));
  await executor
    .update(tasks)
    .set({ onTrueTaskId: null })
    .where(inArray(tasks.onTrueTaskId, ids));
  await executor
    .update(tasks)
    .set({ onFalseTaskId: null })
    .where(inArray(tasks.onFalseTaskId, ids));
  await executor
    .update(tasks)
    .set({ joinTaskId: null })
    .where(inArray(tasks.joinTaskId, ids));
  await executor
    .update(taskResults)
    .set({ resultTaskId: null })
    .where(inArray(taskResults.resultTaskId, ids));
  await executor
    .update(userDecisionOptions)
    .set({ resultTaskId: null })
    .where(inArray(userDecisionOptions.resultTaskId, ids));
  await clearSwitchTargets(executor, ids);
}

/**
 * Parent tasks authored before a subflow was placed often link straight at a
 * template member task. Now that a real entry boundary exists, point those
 * links at it so placing the subflow does not silently delete the edge.
 */
export async function retargetInboundLinksToEntry(
  executor: Executor,
  templateTaskIds: number[],
  entryTaskId: number,
): Promise<void> {
  if (templateTaskIds.length === 0) return;
  const notTemplate = notInArray(tasks.id, templateTaskIds);
  const links = [
    { column: tasks.fallbackTaskId, key: "fallbackTaskId" as const },
    { column: tasks.onTrueTaskId, key: "onTrueTaskId" as const },
    { column: tasks.onFalseTaskId, key: "onFalseTaskId" as const },
    { column: tasks.joinTaskId, key: "joinTaskId" as const },
  ];

  for (const { column, key } of links) {
    await executor
      .update(tasks)
      .set({ [key]: entryTaskId })
      .where(and(notTemplate, inArray(column, templateTaskIds)));
  }
}
