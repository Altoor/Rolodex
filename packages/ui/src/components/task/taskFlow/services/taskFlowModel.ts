import type { Edge, XYPosition } from "@xyflow/react";
import type { FlowTask, TaskFlowNode } from "../taskFlowTypes";
import {
  parseSubflowExitHandle,
  type CanvasNode,
  type SubflowBoundaryNode,
  type SubflowChoice,
  type SubflowExit,
  type SubflowInstanceRow,
  type SubflowNode,
  type SubflowRow,
} from "../subflowTypes";
import { buildEdges } from "./edges";
import {
  buildBoundaryEdges,
  buildInstanceEdges,
  getSubflowEntryTaskId,
  getSubflowExits,
  resolveSubflowExit as findSubflowExit,
} from "./subflowGraph";
import {
  parseSubflowInstanceNodeId,
  parseSubflowNodeId,
} from "./subflowNodeIds";

export interface StandardChoice {
  key: string;
  name: string;
}

/**
 * Options for "Add subflow": every library row plus catalog standards whose
 * library copy was deleted, so a standard can always be placed again.
 */
export function buildSubflowChoices(
  subflows: readonly SubflowRow[],
  standards: readonly StandardChoice[],
): SubflowChoice[] {
  const byKey = new Map<string, SubflowChoice>();
  for (const subflow of subflows) {
    const sourceKey = subflow.sourceKey ?? undefined;
    const key = sourceKey ?? subflow.key;
    byKey.set(key, {
      key,
      name: subflow.name,
      subflowId: subflow.id,
      ...(sourceKey != null ? { sourceKey } : {}),
    });
  }
  for (const standard of standards) {
    if (byKey.has(standard.key)) continue;
    byKey.set(standard.key, {
      key: standard.key,
      name: standard.name,
      sourceKey: standard.key,
    });
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Task ids that belong to the currently-open subflow. */
export function getMemberTaskIds(
  activeSubflow: SubflowRow | null,
): Set<number> {
  const ids = new Set<number>();
  for (const task of activeSubflow?.definition?.tasks ?? []) {
    ids.add(task.id);
  }
  return ids;
}

/** Subflows with placements are drawn per instance, not as one node. */
export function getPlacedSubflowIds(
  instances: readonly SubflowInstanceRow[],
): Set<number> {
  const ids = new Set<number>();
  for (const instance of instances) ids.add(instance.subflowId);
  return ids;
}

/**
 * In the main flow, member tasks are hidden behind their subflow node.
 * Inside a subflow, only its member tasks are shown.
 */
export function selectGraphTasks({
  tasks,
  activeSubflow,
  memberTaskIds,
  boundaryIds,
  taskToSubflow,
}: {
  tasks: FlowTask[];
  activeSubflow: SubflowRow | null;
  memberTaskIds: Set<number>;
  boundaryIds: Set<number>;
  taskToSubflow: Map<number, number>;
}): FlowTask[] {
  return activeSubflow
    ? tasks.filter(
        (task) => memberTaskIds.has(task.id) && !boundaryIds.has(task.id),
      )
    : tasks.filter(
        (task) => !taskToSubflow.has(task.id) && !boundaryIds.has(task.id),
      );
}

/** Validates the persisted/default root against the current graph. */
export function resolveRootSelection(
  rootTask: number | undefined,
  defaultTaskId: number | null | undefined,
  graphTasks: FlowTask[],
  preferredTaskId?: number | null,
): {
  validRootTask: number | undefined;
  validDefaultTaskId: number | undefined;
  effectiveRootId: number | undefined;
} {
  const validRootTask =
    rootTask != null && graphTasks.some((task) => task.id === rootTask)
      ? rootTask
      : undefined;
  const validDefaultTaskId =
    defaultTaskId != null &&
    graphTasks.some((task) => task.id === defaultTaskId)
      ? defaultTaskId
      : undefined;
  // While a subflow chart is open, its declared entry is the natural root.
  // An explicit "First task" pick still wins through validRootTask.
  const validPreferredTaskId =
    preferredTaskId != null &&
    graphTasks.some((task) => task.id === preferredTaskId)
      ? preferredTaskId
      : undefined;

  return {
    validRootTask,
    validDefaultTaskId,
    effectiveRootId:
      validRootTask ??
      validPreferredTaskId ??
      validDefaultTaskId ??
      graphTasks[0]?.id,
  };
}

/** Entry task per subflow, used to anchor collapsed nodes and edges. */
export function buildEntryTaskMap(
  subflows: readonly SubflowRow[],
): Map<number, number> {
  const map = new Map<number, number>();
  for (const subflow of subflows) {
    const entryTaskId = getSubflowEntryTaskId(subflow.definition);
    if (entryTaskId != null) map.set(subflow.id, entryTaskId);
  }
  return map;
}

/** Named exits per subflow, including synthetic legacy exits. */
export function buildExitsBySubflow(
  subflows: readonly SubflowRow[],
): Map<number, SubflowExit[]> {
  const map = new Map<number, SubflowExit[]>();
  for (const subflow of subflows) {
    map.set(subflow.id, getSubflowExits(subflow.definition));
  }
  return map;
}

/** A collapsed subflow sits at its entry task's position in the full layout. */
export function buildSubflowPositionMap(
  subflows: readonly SubflowRow[],
  entryTaskBySubflow: Map<number, number>,
  layoutPositions: Map<number, XYPosition>,
): Map<number, XYPosition> {
  const map = new Map<number, XYPosition>();
  for (const subflow of subflows) {
    const entryTaskId = entryTaskBySubflow.get(subflow.id);
    const position =
      entryTaskId != null ? layoutPositions.get(entryTaskId) : undefined;
    if (position) map.set(subflow.id, position);
  }
  return map;
}

/** The nested task that receives edges into a collapsed subflow node. */
export function resolveSubflowTargetTaskId(
  nodeId: string,
  instances: readonly SubflowInstanceRow[],
  entryTaskBySubflow: Map<number, number>,
): number | null {
  const instanceId = parseSubflowInstanceNodeId(nodeId);
  if (instanceId != null) {
    const instance = instances.find((candidate) => candidate.id === instanceId);
    return instance?.entryTaskId ?? null;
  }
  const subflowId = parseSubflowNodeId(nodeId);
  return subflowId == null ? null : (entryTaskBySubflow.get(subflowId) ?? null);
}

/**
 * The nested task and handle that emit edges out of a collapsed subflow node.
 * Instance exits use their per-placement boundary task.
 */
export function resolveSubflowExitTarget(
  nodeId: string,
  sourceHandle: string | null | undefined,
  instances: readonly SubflowInstanceRow[],
  subflows: readonly SubflowRow[],
): { taskId: number; sourceHandle: string | null } | null {
  const instanceId = parseSubflowInstanceNodeId(nodeId);
  if (instanceId != null) {
    const instance = instances.find((candidate) => candidate.id === instanceId);
    const exitId = parseSubflowExitHandle(sourceHandle);
    const exit = instance?.exits.find((candidate) => candidate.id === exitId);
    if (!exit) return null;
    // Wire the per-instance exit boundary, not the shared template task.
    return { taskId: exit.exitTaskId, sourceHandle: null };
  }

  const subflowId = parseSubflowNodeId(nodeId);
  if (subflowId == null) return null;
  const definition = subflows.find(
    (subflow) => subflow.id === subflowId,
  )?.definition;
  const exit = findSubflowExit(
    definition,
    parseSubflowExitHandle(sourceHandle),
  );
  if (!exit || exit.sourceTaskId == null) return null;
  return { taskId: exit.sourceTaskId, sourceHandle: exit.sourceHandle ?? null };
}

/** Flattens the three React Flow node stores into the canvas node list. */
export function combineCanvasNodes(
  activeSubflow: SubflowRow | null,
  taskNodes: TaskFlowNode[],
  boundaryNodes: SubflowBoundaryNode[],
  subflowNodes: SubflowNode[],
): CanvasNode[] {
  return activeSubflow
    ? [...taskNodes, ...boundaryNodes]
    : [...taskNodes, ...subflowNodes];
}

/**
 * Collapsed subflows re-point boundary edges at the subflow node; inside a
 * subflow we show member edges plus the enter/exit boundary edges.
 */
export function buildCanvasEdges({
  activeSubflow,
  entryTaskBySubflow,
  exitsBySubflow,
  graphTasks,
  taskToSubflow,
  tasks,
  instances,
}: {
  activeSubflow: SubflowRow | null;
  entryTaskBySubflow: Map<number, number>;
  exitsBySubflow: Map<number, SubflowExit[]>;
  graphTasks: FlowTask[];
  taskToSubflow: Map<number, number>;
  tasks: FlowTask[];
  instances: readonly SubflowInstanceRow[];
}): Edge[] {
  if (activeSubflow) {
    return [
      ...buildEdges(graphTasks),
      ...buildBoundaryEdges(
        activeSubflow.id,
        activeSubflow.definition,
        entryTaskBySubflow.get(activeSubflow.id) ?? null,
        getSubflowExits(activeSubflow.definition),
      ),
    ];
  }

  return buildInstanceEdges(tasks, taskToSubflow, exitsBySubflow, [
    ...instances,
  ]);
}
