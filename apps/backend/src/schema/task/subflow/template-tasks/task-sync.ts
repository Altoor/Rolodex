import { eq } from "drizzle-orm";
import {
  db,
  subflows,
  taskResults,
  tasks,
  userDecisionOptions,
} from "@repo/db";
import { flowContentHash } from "../../standardFlow/content";
import { asTaskList, idOf, nestedTaskFromRows } from "./definitions";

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
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);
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
