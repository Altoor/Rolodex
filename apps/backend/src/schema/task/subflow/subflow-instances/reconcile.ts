import { eq, inArray } from "drizzle-orm";
import { subflowInstances, subflows, tasks } from "@repo/db";
import {
  clearBoundaryReferences,
  retargetSubflowEntryLinks,
} from "./boundaries";
import {
  templateEntryTaskId,
  templateExitsWithSource,
  type ResolvedTemplateExit,
} from "./definition";
import {
  failQueuedStepsForTasks,
  failRemovedTemplateSteps,
} from "./queued-steps";
import type { Executor, InstanceRow, SubflowInstanceExit } from "./types";

function previousExitsOf(
  instance: InstanceRow,
): Array<Record<string, unknown>> {
  return Array.isArray(instance.exits)
    ? (instance.exits as Array<Record<string, unknown>>)
    : [];
}

async function createExitTask(
  executor: Executor,
  instanceId: number,
  templateName: string,
  exit: ResolvedTemplateExit,
): Promise<number | null> {
  const [created] = await executor
    .insert(tasks)
    .values({
      name: `${templateName}: ${exit.name}`,
      type: "tool",
      toolKey: null,
      subflowInstanceId: instanceId,
      subflowBoundaryRole: "exit",
      subflowBoundaryExitId: exit.id,
      canRunInParallel: true,
    })
    .returning();
  return created?.id ?? null;
}

/**
 * Aligns one placement's exit boundary rows with the template's current exits.
 * Existing exit tasks are reused by id so in-flight work keeps its row.
 */
async function reconcileInstance(
  executor: Executor,
  instance: InstanceRow,
  templateName: string,
  nextEntry: number | null,
  nextExits: ResolvedTemplateExit[],
): Promise<void> {
  const previousExits = previousExitsOf(instance);
  const mappedExits: SubflowInstanceExit[] = [];
  const keptExitIds = new Set<string>();

  for (const exit of nextExits) {
    const prior = previousExits.find((row) => row.id === exit.id);
    const priorTaskId =
      prior != null &&
      typeof prior.exitTaskId === "number" &&
      prior.exitTaskId > 0
        ? prior.exitTaskId
        : null;

    const exitTaskId =
      priorTaskId ??
      (await createExitTask(executor, instance.id, templateName, exit));
    if (exitTaskId == null) continue;

    mappedExits.push({
      id: exit.id,
      name: exit.name,
      sourceTaskId: exit.sourceTaskId,
      sourceHandle: exit.sourceHandle,
      exitTaskId,
    });
    keptExitIds.add(exit.id);
  }

  const removedExitTaskIds: number[] = [];
  for (const prior of previousExits) {
    if (typeof prior.id !== "string" || keptExitIds.has(prior.id)) continue;
    if (typeof prior.exitTaskId === "number" && prior.exitTaskId > 0) {
      removedExitTaskIds.push(prior.exitTaskId);
    }
  }

  await executor
    .update(subflowInstances)
    .set({
      ...(nextEntry != null ? { entryTemplateTaskId: nextEntry } : {}),
      exits: mappedExits,
      updatedAt: new Date(),
    })
    .where(eq(subflowInstances.id, instance.id));

  if (removedExitTaskIds.length > 0) {
    // Steps parked on a boundary that no longer exists must not resume.
    await failQueuedStepsForTasks(
      executor,
      removedExitTaskIds,
      "Subflow exit removed by a template update.",
    );
    await clearBoundaryReferences(executor, removedExitTaskIds);
    await executor.delete(tasks).where(inArray(tasks.id, removedExitTaskIds));
  }
}

/**
 * Keeps every placement aligned with the template's current entry and exits.
 * Standard sync, reset, and template edits all call this after they replace
 * `subflows.definition` (whose task ids are positional and can shift).
 */
export async function reconcileSubflowInstances(
  executor: Executor,
  subflowId: number,
  definition: unknown,
  previousDefinition?: unknown,
): Promise<void> {
  const instances = await executor
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.subflowId, subflowId));

  // Moving a subflow input changes which task the parent has to enter through.
  // Inline subflows have no placements, so this is the only path that rewires
  // their parent links. It must run before the empty-instance early return.
  await retargetSubflowEntryLinks(
    executor,
    previousDefinition,
    definition,
    instances,
  );

  if (instances.length === 0) {
    await failRemovedTemplateSteps(executor, previousDefinition, definition);
    return;
  }

  const [template] = await executor
    .select({ name: subflows.name })
    .from(subflows)
    .where(eq(subflows.id, subflowId))
    .limit(1);

  const nextEntry = templateEntryTaskId(definition);
  const nextExits = templateExitsWithSource(definition);
  const templateName = template?.name ?? "Subflow";

  for (const instance of instances) {
    await reconcileInstance(
      executor,
      instance,
      templateName,
      nextEntry,
      nextExits,
    );
  }

  await failRemovedTemplateSteps(executor, previousDefinition, definition);
}
