import { eq } from "drizzle-orm";
import { db, subflowInstances } from "@repo/db";
import type { QueuedRow } from "./types";

type InstanceRow = typeof subflowInstances.$inferSelect;

export interface BoundaryExit {
  id?: string;
  name?: string;
  sourceTaskId?: number;
  sourceHandle?: string | null;
  exitTaskId?: number;
}

export async function loadSubflowInstance(
  id: number,
): Promise<InstanceRow | null> {
  const [row] = await db
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.id, id))
    .limit(1);
  return row ?? null;
}

export function readBoundaryExits(instance: InstanceRow): BoundaryExit[] {
  if (!Array.isArray(instance.exits)) return [];
  return (instance.exits as BoundaryExit[]).filter(
    (exit) => exit != null && typeof exit === "object",
  );
}

/** Finds the boundary row that leaves an instance after `taskId`. */
export function exitTaskFor(
  instance: InstanceRow,
  taskId: number,
  sourceHandle?: string | null,
): BoundaryExit | null {
  const exits = readBoundaryExits(instance);
  const matches = exits.filter((exit) => exit.sourceTaskId === taskId);
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0]!;

  const exact = matches.find(
    (exit) => (exit.sourceHandle ?? null) === (sourceHandle ?? null),
  );
  return exact ?? matches[0]!;
}

/**
 * Resolves what a step should run next. Inside an instance, ordinary targets
 * stay in the same instance; a task with no internal successor leaves through
 * the instance's matching exit and continues in the parent scope.
 */
export async function resolveNextTarget(
  row: QueuedRow,
  taskId: number,
  nextTaskId: number | null,
  sourceHandle?: string | null,
): Promise<{ taskId: number; subflowInstanceId: number | null } | null> {
  if (row.subflowInstanceId == null) {
    return nextTaskId == null
      ? null
      : { taskId: nextTaskId, subflowInstanceId: null };
  }

  if (nextTaskId != null) {
    return { taskId: nextTaskId, subflowInstanceId: row.subflowInstanceId };
  }

  const instance = await loadSubflowInstance(row.subflowInstanceId);
  if (!instance) return null;
  const exit = exitTaskFor(instance, taskId, sourceHandle);
  if (!exit || exit.exitTaskId == null) return null;
  return { taskId: exit.exitTaskId, subflowInstanceId: null };
}
