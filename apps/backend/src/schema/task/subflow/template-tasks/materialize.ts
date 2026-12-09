import { and, eq, inArray, notInArray } from "drizzle-orm";
import {
  decisions,
  taskResults,
  tasks,
  userDecisionOptions,
} from "@repo/db";
import {
  asDecisionList,
  asTaskList,
  decisionIdRange,
  decisionValues,
  idOf,
  optionValues,
  resultValues,
  taskIdRange,
  taskValues,
  type Executor,
  type TemplateTaskDefinition,
} from "./definitions";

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
        .set(decisionValues(decision))
        .where(eq(decisions.id, id));
      continue;
    }

    await executor
      .insert(decisions)
      .overridingSystemValue()
      .values({
        id,
        ...decisionValues(decision),
        authorId: options.authorId,
      })
      .onConflictDoUpdate({
        target: decisions.id,
        set: decisionValues(decision),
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
