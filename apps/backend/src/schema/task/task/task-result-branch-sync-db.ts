/**
 * Re-exports pure branch-sync logic and adds database operations.
 *
 * The sync is idempotent: matching branches are left untouched, missing
 * branches are created with the decision's defaults, and branches that no
 * longer match the decision are deleted. It runs when a decision task is
 * created or its decision/type changes, and when a shared decision definition
 * is edited.
 */

export {
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_PROBABILITY_THRESHOLD,
  desiredResultBranches,
  planResultBranchSync,
  type DecisionBranchSource,
  type DesiredResultBranch,
  type ExistingResultBranch,
  type ResultBranchSyncPlan,
  type ResultBranchType,
} from "./task-result-branch-sync";

import { and, eq, inArray } from "drizzle-orm";
import { db, decisions, taskResults, tasks } from "@repo/db";
import type { TaskResultType } from "../task-result/task-result-service";
import { refreshTemplateDefinitionForTask } from "../subflow/template-tasks";
import {
  desiredResultBranches,
  planResultBranchSync,
  type DecisionBranchSource,
} from "./task-result-branch-sync";

export interface SyncResultBranchesResult {
  created: Array<typeof taskResults.$inferSelect>;
  deletedIds: number[];
}

/**
 * Mirrors a decision's outputs onto one task's result branches.
 *
 * `null` (or a missing decision) removes every branch, which is how a task
 * that stops being a decision task is cleaned up.
 */
export async function syncResultBranches(
  taskId: number,
  decision: DecisionBranchSource | null,
): Promise<SyncResultBranchesResult> {
  const desired = decision ? desiredResultBranches(decision) : [];

  const existing = await db
    .select({
      id: taskResults.id,
      type: taskResults.type,
      option: taskResults.option,
    })
    .from(taskResults)
    .where(eq(taskResults.taskId, taskId));

  const { toAdd, toDelete } = planResultBranchSync(desired, existing);

  if (toAdd.length === 0 && toDelete.length === 0) {
    return { created: [], deletedIds: [] };
  }

  const deletedIds = toDelete.map((branch) => branch.id);

  if (deletedIds.length > 0) {
    await db.delete(taskResults).where(inArray(taskResults.id, deletedIds));
  }

  const created: Array<typeof taskResults.$inferSelect> = [];

  for (const branch of toAdd) {
    const [row] = await db
      .insert(taskResults)
      .values({
        taskId,
        type: branch.type as TaskResultType,
        option: branch.option,
        scoreThreshold: branch.scoreThreshold,
        probabilityThreshold: branch.probabilityThreshold,
        confidenceThreshold: branch.confidenceThreshold,
        resultTaskId: null,
      })
      .returning();

    if (row) created.push(row);
  }

  await refreshTemplateDefinitionForTask(taskId);

  return { created, deletedIds };
}

/** Loads the decision (if any) and syncs one task's branches. */
export async function syncResultBranchesForTask(
  decisionId: number | null,
  taskId: number,
): Promise<SyncResultBranchesResult> {
  if (decisionId == null) return syncResultBranches(taskId, null);

  const decision = await db.query.decisions.findFirst({
    where: { id: decisionId },
  });

  return syncResultBranches(taskId, decision ?? null);
}

export interface DecisionBranchSyncSummary {
  taskIds: number[];
  created: number;
  deleted: number;
}

/**
 * Re-syncs every decision task that references a shared decision. Called after
 * the decision definition itself changes so its outputs stay in step without
 * requiring each task to be opened and saved.
 */
export async function syncResultBranchesForDecision(
  decisionId: number,
): Promise<DecisionBranchSyncSummary> {
  const [decision] = await db
    .select()
    .from(decisions)
    .where(eq(decisions.id, decisionId))
    .limit(1);

  if (!decision) return { taskIds: [], created: 0, deleted: 0 };

  const referencing = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.type, "decision"), eq(tasks.decisionId, decisionId)));

  const summary: DecisionBranchSyncSummary = {
    taskIds: [],
    created: 0,
    deleted: 0,
  };

  for (const task of referencing) {
    const result = await syncResultBranches(task.id, decision);
    if (result.created.length === 0 && result.deletedIds.length === 0) continue;
    summary.taskIds.push(task.id);
    summary.created += result.created.length;
    summary.deleted += result.deletedIds.length;
  }

  return summary;
}
