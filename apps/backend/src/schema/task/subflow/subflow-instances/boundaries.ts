import { and, eq, inArray, notInArray } from "drizzle-orm";
import {
  appSettings,
  taskResults,
  tasks,
  userDecisionOptions,
  userSettings,
} from "@repo/db";
import { clearSwitchTargets } from "../template-tasks/delete";
import { definitionTaskIds, templateEntryTaskId } from "./definition";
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
 * Rewrites inbound references to `sourceTaskIds` so they point at
 * `entryTaskId`. References owned by `memberTaskIds` are left alone: links
 * inside a subflow are internal wiring, not parent wiring.
 *
 * Parent links can live in task columns, decision result branches, user
 * choice options, switch tool configs, or the default start-task setting, so
 * all of them have to be considered for an entry change to take effect.
 */
export async function retargetInboundLinksToEntry(
  executor: Executor,
  sourceTaskIds: number[],
  entryTaskId: number,
  memberTaskIds: number[] = sourceTaskIds,
): Promise<void> {
  if (sourceTaskIds.length === 0) return;
  const notMember = notInArray(tasks.id, memberTaskIds);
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
      .where(and(notMember, inArray(column, sourceTaskIds)));
  }

  // Decision branches and user-choice options are inbound links too. They are
  // stored in separate tables, so the task-column updates above miss them.
  await executor
    .update(taskResults)
    .set({ resultTaskId: entryTaskId })
    .where(
      and(
        notInArray(taskResults.taskId, memberTaskIds),
        inArray(taskResults.resultTaskId, sourceTaskIds),
      ),
    );
  await executor
    .update(userDecisionOptions)
    .set({ resultTaskId: entryTaskId })
    .where(
      and(
        notInArray(userDecisionOptions.taskId, memberTaskIds),
        inArray(userDecisionOptions.resultTaskId, sourceTaskIds),
      ),
    );

  await retargetSwitchTargets(
    executor,
    sourceTaskIds,
    entryTaskId,
    memberTaskIds,
  );

  // A run started at a member should also enter through the current entry.
  await executor
    .update(appSettings)
    .set({ defaultTaskId: entryTaskId })
    .where(inArray(appSettings.defaultTaskId, sourceTaskIds));
  await executor
    .update(userSettings)
    .set({ defaultTaskId: entryTaskId })
    .where(inArray(userSettings.defaultTaskId, sourceTaskIds));
}

/**
 * Keeps a parent flow wired to a subflow's entry.
 *
 * Parent links must never point at a subflow's internal task: doing so would
 * skip the entry and expose template internals to the parent. This runs on
 * every definition change so a moved entry (and any legacy link to a member)
 * is redirected to the current entry.
 *
 * Inline subflows have no per-placement boundary, so the target is the
 * template entry. A placed subflow routes through its instance entry, which
 * stays stable while `entryTemplateTaskId` changes. Multiple placements are
 * ambiguous, so those are left untouched.
 */
export async function retargetSubflowEntryLinks(
  executor: Executor,
  previousDefinition: unknown,
  nextDefinition: unknown,
  instances: ReadonlyArray<Pick<InstanceRow, "entryTaskId">>,
): Promise<void> {
  const plan = planEntryRetarget(previousDefinition, nextDefinition, instances);
  if (plan == null) return;

  await retargetInboundLinksToEntry(
    executor,
    plan.sourceTaskIds,
    plan.entryTaskId,
    plan.sourceTaskIds,
  );
}

export interface EntryRetargetPlan {
  /** Member tasks whose external inbound links must be rewritten. */
  sourceTaskIds: number[];
  /** Task the parent should enter through instead. */
  entryTaskId: number;
}

/**
 * Pure decision for `retargetSubflowEntryLinks`. Exposed so the todo-flow
 * regression (old entry 27 -> new entry 349) can be covered without a DB.
 */
export function planEntryRetarget(
  previousDefinition: unknown,
  nextDefinition: unknown,
  instances: ReadonlyArray<Pick<InstanceRow, "entryTaskId">>,
): EntryRetargetPlan | null {
  // No prior snapshot means this is the initial materialization, where there
  // is no parent wiring to repair yet.
  if (previousDefinition == null) return null;

  const sourceTaskIds = definitionTaskIds(nextDefinition);
  const nextEntry = templateEntryTaskId(nextDefinition);
  if (sourceTaskIds.length === 0 || nextEntry == null) return null;

  const entryTaskId = pickInboundEntryTarget(nextEntry, instances);
  if (entryTaskId == null) return null;

  return { sourceTaskIds, entryTaskId };
}

/**
 * Rewrites switch targets that point into a subflow to its entry. Targets on
 * the subflow's own switch tasks are internal and stay untouched.
 */
export async function retargetSwitchTargets(
  executor: Executor,
  sourceTaskIds: number[],
  entryTaskId: number,
  memberTaskIds: number[] = sourceTaskIds,
): Promise<void> {
  if (sourceTaskIds.length === 0) return;
  const switchRows = await executor
    .select({ id: tasks.id, toolConfig: tasks.toolConfig })
    .from(tasks)
    .where(
      and(eq(tasks.toolKey, "switch"), notInArray(tasks.id, memberTaskIds)),
    );

  for (const row of switchRows) {
    const next = retargetSwitchConfig(
      row.toolConfig,
      sourceTaskIds,
      entryTaskId,
    );
    if (next == null) continue;
    await executor
      .update(tasks)
      .set({ toolConfig: next })
      .where(eq(tasks.id, row.id));
  }
}

/**
 * Returns a switch config whose targets into `sourceTaskIds` point at
 * `entryTaskId`, or null when nothing changed. Pure so the transformation can
 * be unit-tested without a database.
 */
export function retargetSwitchConfig(
  config: unknown,
  sourceTaskIds: number[],
  entryTaskId: number,
): Record<string, unknown> | null {
  if (config == null || typeof config !== "object" || Array.isArray(config)) {
    return null;
  }
  const sourceIds = new Set(sourceTaskIds);
  const record = config as Record<string, unknown>;
  let changed = false;

  const cases = Array.isArray(record.cases)
    ? record.cases.map((entry) => {
        if (entry == null || typeof entry !== "object") return entry;
        const next = (entry as Record<string, unknown>).nextTaskId;
        if (typeof next !== "number" || !sourceIds.has(next)) return entry;
        changed = true;
        return {
          ...(entry as Record<string, unknown>),
          nextTaskId: entryTaskId,
        };
      })
    : record.cases;

  const defaultTaskId =
    typeof record.defaultTaskId === "number" &&
    sourceIds.has(record.defaultTaskId)
      ? entryTaskId
      : record.defaultTaskId;
  if (record.defaultTaskId !== defaultTaskId) changed = true;

  return changed ? { ...record, cases, defaultTaskId } : null;
}

/**
 * The task parent edges should target after a subflow's entry changes.
 * A placed subflow routes through its per-instance entry boundary; an inline
 * legacy subflow routes through its template entry. Multiple placements are
 * ambiguous, so leave their links alone.
 */
export function pickInboundEntryTarget(
  templateEntryTaskId: number | null,
  instances: ReadonlyArray<Pick<InstanceRow, "entryTaskId">>,
): number | null {
  if (templateEntryTaskId == null) return null;
  if (instances.length === 0) return templateEntryTaskId;
  if (instances.length === 1) {
    return instances[0]?.entryTaskId ?? templateEntryTaskId;
  }
  return null;
}
