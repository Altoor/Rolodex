import type { Edge } from "@xyflow/react";
import type { FlowTask } from "../taskFlowTypes";
import {
  SUBFLOW_INPUT_HANDLE_ID,
  SUBFLOW_OUTPUT_HANDLE_ID,
  type SubflowDefinition,
  type SubflowNestedTask,
  type SubflowRow,
} from "../subflowTypes";
import { buildEdges } from "./edges";
import { parseSwitchConfig } from "./switch-config";

const SUBFLOW_NODE_PREFIX = "subflow:";

export function subflowNodeId(subflowId: number): string {
  return `${SUBFLOW_NODE_PREFIX}${subflowId}`;
}

export function parseSubflowNodeId(nodeId: string): number | null {
  if (!nodeId.startsWith(SUBFLOW_NODE_PREFIX)) return null;
  const id = Number(nodeId.slice(SUBFLOW_NODE_PREFIX.length));
  return Number.isFinite(id) ? id : null;
}

/** Maps every task that belongs to a subflow to that subflow's id. */
export function buildTaskToSubflowMap(
  subflows: (SubflowRow | null)[] | null,
): Map<number, number> {
  const map = new Map<number, number>();
  for (const subflow of subflows ?? []) {
    if (!subflow) continue;
    for (const task of subflow.definition?.tasks ?? []) {
      map.set(task.id, subflow.id);
    }
  }
  return map;
}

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
 * The task a connection into the subflow should target: the first nested task
 * that nothing inside the subflow points at.
 */
export function getSubflowEntryTaskId(
  definition: SubflowDefinition | null | undefined,
): number | null {
  const tasks = definition?.tasks ?? [];
  if (tasks.length === 0) return null;

  const ids = new Set(tasks.map((task) => task.id));
  const hasIncoming = new Set<number>();
  for (const task of tasks) {
    for (const target of nestedOutgoingIds(task)) {
      if (target !== task.id && ids.has(target)) hasIncoming.add(target);
    }
  }

  return (tasks.find((task) => !hasIncoming.has(task.id)) ?? tasks[0]!).id;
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

  const exits = tasks.filter((task) => !hasOutgoing.has(task.id));
  const preferred = exits.find(canUseFallback) ?? exits[0] ?? tasks[tasks.length - 1]!;
  return preferred.id;
}

/**
 * Edges for the parent canvas. Internal edges inside a subflow are hidden and
 * edges crossing a subflow boundary are re-pointed at the collapsed node, so
 * the parent flow keeps its shape without showing nested tasks.
 */
export function buildCollapsedEdges(
  tasks: FlowTask[],
  taskToSubflow: Map<number, number>,
): Edge[] {
  const result: Edge[] = [];

  for (const edge of buildEdges(tasks)) {
    const sourceSubflow = taskToSubflow.get(Number(edge.source));
    const targetSubflow = taskToSubflow.get(Number(edge.target));

    if (sourceSubflow != null && targetSubflow != null) {
      if (sourceSubflow === targetSubflow) continue;
      result.push({
        ...edge,
        source: subflowNodeId(sourceSubflow),
        sourceHandle: SUBFLOW_OUTPUT_HANDLE_ID,
        target: subflowNodeId(targetSubflow),
        targetHandle: SUBFLOW_INPUT_HANDLE_ID,
        reconnectable: false,
      });
      continue;
    }

    if (sourceSubflow != null) {
      result.push({
        ...edge,
        source: subflowNodeId(sourceSubflow),
        sourceHandle: SUBFLOW_OUTPUT_HANDLE_ID,
        reconnectable: false,
      });
      continue;
    }

    if (targetSubflow != null) {
      result.push({
        ...edge,
        target: subflowNodeId(targetSubflow),
        targetHandle: SUBFLOW_INPUT_HANDLE_ID,
        reconnectable: false,
      });
      continue;
    }

    result.push(edge);
  }

  return result;
}
