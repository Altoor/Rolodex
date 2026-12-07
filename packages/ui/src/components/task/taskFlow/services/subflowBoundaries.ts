import type {
  SubflowDefinition,
  SubflowExit,
  SubflowNestedTask,
} from "../subflowTypes";
import { parseSwitchConfig } from "./switch-config";

const LEGACY_EXIT_ID = "legacy-exit";

/** Every task id referenced by one of a nested task's outgoing links. */
function nestedOutgoingIds(task: SubflowNestedTask): number[] {
  const ids: number[] = [
    task.fallbackTaskId,
    task.onTrueTaskId,
    task.onFalseTaskId,
    task.joinTaskId,
  ]
    .map((value) => value ?? null)
    .filter((value): value is number => value != null);

  for (const result of task.taskResults ?? []) {
    if (result.resultTaskId != null) ids.push(result.resultTaskId);
  }
  for (const option of task.userDecisionOptions ?? []) {
    if (option.resultTaskId != null) ids.push(option.resultTaskId);
  }

  const switchConfig = parseSwitchConfig(task.toolConfig);
  for (const entry of switchConfig.cases) {
    if (entry.nextTaskId != null) ids.push(entry.nextTaskId);
  }
  if (switchConfig.defaultTaskId != null) {
    ids.push(switchConfig.defaultTaskId);
  }

  return ids;
}

/** True when a task can carry a fallback ("normal next") link. */
function canUseFallback(task: SubflowNestedTask): boolean {
  return (
    task.type !== "userDecision" &&
    task.toolKey !== "if" &&
    task.toolKey !== "switch" &&
    !(task.type === "decision" && task.forceUserDecideIfNoMatch)
  );
}

/**
 * The task a connection into the subflow should target: the explicitly
 * configured entry task, or the first nested task that nothing inside the
 * subflow points at.
 */
export function getSubflowEntryTaskId(
  definition: SubflowDefinition | null | undefined,
): number | null {
  const tasks = definition?.tasks ?? [];
  if (tasks.length === 0) return null;

  // Input markers are entry-only start points, not the subflow's canonical
  // entry task.
  const candidates = tasks.filter((task) => task.type !== "input");
  if (candidates.length === 0) return null;

  const explicit = definition?.entryTaskId;
  if (explicit != null && candidates.some((task) => task.id === explicit)) {
    return explicit;
  }

  const ids = new Set(candidates.map((task) => task.id));
  const hasIncoming = new Set<number>();
  for (const task of tasks) {
    // A marker feeding a task does not make that task an internal successor.
    if (task.type === "input") continue;
    for (const target of nestedOutgoingIds(task)) {
      if (target !== task.id && ids.has(target)) hasIncoming.add(target);
    }
  }

  return (
    candidates.find((task) => !hasIncoming.has(task.id))?.id ??
    candidates[0]?.id ??
    null
  );
}

/**
 * The task a connection out of the subflow should start from: a nested task
 * that points at nothing else in the subflow. Prefer one that supports a
 * fallback link so the new connection can actually render.
 */
export function getSubflowExitTaskId(
  definition: SubflowDefinition | null | undefined,
): number | null {
  const tasks = definition?.tasks ?? [];
  if (tasks.length === 0) return null;

  const ids = new Set(tasks.map((task) => task.id));
  const hasOutgoing = new Set<number>();
  for (const task of tasks) {
    if (
      nestedOutgoingIds(task).some(
        (target) => target !== task.id && ids.has(target),
      )
    ) {
      hasOutgoing.add(task.id);
    }
  }

  const exits = tasks.filter(
    (task) => task.type !== "input" && !hasOutgoing.has(task.id),
  );
  const lastNonInput = [...tasks]
    .reverse()
    .find((task) => task.type !== "input");
  const preferred = exits.find(canUseFallback) ?? exits[0] ?? lastNonInput;
  return preferred?.id ?? null;
}

/**
 * The subflow's named outputs. Definitions created before exits existed get a
 * single synthetic output wired to the computed exit task, so older subflows
 * still render a usable output handle.
 */
export function getSubflowExits(
  definition: SubflowDefinition | null | undefined,
): SubflowExit[] {
  if (definition?.exits != null) return definition.exits;
  const exitTaskId = getSubflowExitTaskId(definition);
  if (exitTaskId == null) return [];
  return [
    {
      id: LEGACY_EXIT_ID,
      name: "Out",
      sourceTaskId: exitTaskId,
      sourceHandle: null,
    },
  ];
}

/** Resolves the named exit selected by a handle on the collapsed node. */
export function resolveSubflowExit(
  definition: SubflowDefinition | null | undefined,
  exitId: string | null | undefined,
): SubflowExit | null {
  if (exitId == null) return null;
  return getSubflowExits(definition).find((exit) => exit.id === exitId) ?? null;
}
