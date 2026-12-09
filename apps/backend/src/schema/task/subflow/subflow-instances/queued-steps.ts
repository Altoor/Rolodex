import { and, inArray } from "drizzle-orm";
import { queuedTasks } from "@repo/db";
import { definitionTaskIds } from "./definition";
import type { Executor } from "./types";

const ACTIVE_STEP_STATUSES = [
  "queued",
  "running",
  "waiting",
  "awaiting_input",
] as const;

/**
 * A standard update rematerializes task rows and can shift their negative ids.
 * Queued steps that referenced a removed id must not run against whatever task
 * now occupies that number.
 */
export async function failQueuedStepsForTasks(
  executor: Executor,
  taskIds: number[],
  note: string,
): Promise<void> {
  if (taskIds.length === 0) return;

  await executor
    .update(queuedTasks)
    .set({ status: "failed", result: { note } })
    .where(
      and(
        inArray(queuedTasks.taskId, taskIds),
        inArray(queuedTasks.status, ACTIVE_STEP_STATUSES),
      ),
    );
}

/** Fails queued steps parked on template tasks that no longer exist. */
export async function failRemovedTemplateSteps(
  executor: Executor,
  previousDefinition: unknown,
  nextDefinition: unknown,
): Promise<void> {
  if (previousDefinition == null) return;
  const nextIds = new Set(definitionTaskIds(nextDefinition));
  const removed = definitionTaskIds(previousDefinition).filter(
    (id) => !nextIds.has(id),
  );

  await failQueuedStepsForTasks(
    executor,
    removed,
    "Task removed by a template update.",
  );
}
