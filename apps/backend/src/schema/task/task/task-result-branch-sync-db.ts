/**
 * Re-exports pure branch-sync logic and adds database operations.
 *
 * This module is imported by task-service.ts during task updates.
 */

export { computeNewOptions } from "./task-result-branch-sync";

import { eq } from "drizzle-orm";
import { db, decisions, taskResults } from "@repo/db";
import { createTaskResult } from "../task-result/task-result-service";

/** Default thresholds applied to newly-created result branches. */
export const DEFAULT_PROBABILITY_THRESHOLD = 0.8;
export const DEFAULT_CONFIDENCE_THRESHOLD = 0.4;

/**
 * Ensure the given task has one result branch per option in its referenced
 * choice decision.  Existing branches are left untouched.
 *
 * Returns the newly created branches (empty array when no new options).
 */
export async function syncResultBranches(
  userId: number,
  taskId: number,
  decisionId: number,
): Promise<Array<Awaited<ReturnType<typeof createTaskResult>>>> {
  const decision = await db.query.decisions.findFirst({
    where: { id: decisionId },
  });

  if (!decision || decision.type !== "choice") return [];

  const existingOptions = decision.options ?? [];
  if (existingOptions.length === 0) return [];

  const existingBranches = await db
    .select({ option: taskResults.option })
    .from(taskResults)
    .where(eq(taskResults.taskId, taskId));

  const existingOptionSet = new Set(
    existingBranches.map((b) => b.option).filter((o): o is string => o != null),
  );

  const newOptions = existingOptions.filter(
    (opt): opt is string => opt != null && !existingOptionSet.has(opt),
  );

  if (newOptions.length === 0) return [];

  const results: Awaited<ReturnType<typeof createTaskResult>>[] = [];

  for (const option of newOptions) {
    const result = await createTaskResult(userId, {
      taskId,
      type: "choice",
      option,
      probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
      confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      resultTaskId: null,
    });
    results.push(result);
  }

  return results;
}
