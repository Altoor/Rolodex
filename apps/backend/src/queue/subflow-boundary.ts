import { eq } from "drizzle-orm";
import { db, subflowInstances, subflows } from "@repo/db";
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

  // Multiple exits share this source task, so the handle must disambiguate.
  // Falling back to the first one silently ignores the branch that fired.
  // A missing handle (for example a choice stored before handles existed) can
  // only use the legacy single-target behaviour.
  if (sourceHandle == null) return matches[0]!;
  const exact = matches.find(
    (exit) => (exit.sourceHandle ?? null) === sourceHandle,
  );
  return exact ?? null;
}

/** True when `taskId` is one of the shared template's canonical tasks. */
async function isTemplateTask(
  instanceId: number,
  taskId: number,
): Promise<boolean> {
  const [instance] = await db
    .select({ subflowId: subflowInstances.subflowId })
    .from(subflowInstances)
    .where(eq(subflowInstances.id, instanceId))
    .limit(1);
  if (!instance) return false;

  const [template] = await db
    .select({ definition: subflows.definition })
    .from(subflows)
    .where(eq(subflows.id, instance.subflowId))
    .limit(1);
  const definition = template?.definition;
  const tasks =
    definition != null && typeof definition === "object"
      ? (definition as Record<string, unknown>).tasks
      : null;
  if (!Array.isArray(tasks)) return false;

  return tasks.some(
    (task) =>
      task != null &&
      typeof task === "object" &&
      !Array.isArray(task) &&
      (task as Record<string, unknown>).id === taskId,
  );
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

  const instance = await loadSubflowInstance(row.subflowInstanceId);
  if (!instance) return null;

  // A successor only stays inside the instance when it is one of the shared
  // template's tasks. Anything else is a parent-flow target, so leave through
  // an exit instead of executing the parent task in instance scope.
  if (nextTaskId != null) {
    if (await isTemplateTask(row.subflowInstanceId, nextTaskId)) {
      return { taskId: nextTaskId, subflowInstanceId: row.subflowInstanceId };
    }
    const exit = exitTaskFor(instance, taskId, sourceHandle);
    if (exit?.exitTaskId != null) {
      return { taskId: exit.exitTaskId, subflowInstanceId: null };
    }
    return { taskId: nextTaskId, subflowInstanceId: null };
  }

  const exit = exitTaskFor(instance, taskId, sourceHandle);
  if (!exit || exit.exitTaskId == null) return null;
  return { taskId: exit.exitTaskId, subflowInstanceId: null };
}
