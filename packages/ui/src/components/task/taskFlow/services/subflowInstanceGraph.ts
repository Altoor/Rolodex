import type { Edge } from "@xyflow/react";
import type { FlowTask } from "../taskFlowTypes";
import {
  SUBFLOW_INPUT_HANDLE_ID,
  subflowExitHandleId,
  type SubflowExit,
  type SubflowInstanceExit,
  type SubflowInstanceRow,
  type SubflowNode,
  type SubflowRow,
} from "../subflowTypes";
import { buildEdges } from "./edges";
import {
  subflowInstanceNodeId,
  subflowNodeId,
} from "./subflowNodeIds";

type BoundaryRef =
  | { instance: SubflowInstanceRow; kind: "entry" }
  | {
      instance: SubflowInstanceRow;
      kind: "exit";
      exit: SubflowInstanceExit;
    };

/** Maps each per-instance boundary task row to the placement that owns it. */
export function buildBoundaryTaskMap(
  instances: (SubflowInstanceRow | null)[] | null,
): Map<number, BoundaryRef> {
  const map = new Map<number, BoundaryRef>();
  for (const instance of instances ?? []) {
    if (!instance) continue;
    map.set(instance.entryTaskId, { instance, kind: "entry" });
    for (const exit of instance.exits ?? []) {
      map.set(exit.exitTaskId, { instance, kind: "exit", exit });
    }
  }
  return map;
}

/** Every boundary task id, so they can be hidden from the canvas. */
export function boundaryTaskIds(
  instances: (SubflowInstanceRow | null)[] | null,
): Set<number> {
  const ids = new Set<number>();
  for (const instance of instances ?? []) {
    if (!instance) continue;
    ids.add(instance.entryTaskId);
    for (const exit of instance.exits ?? []) ids.add(exit.exitTaskId);
  }
  return ids;
}

export interface SubflowInstanceCallbacks {
  onOpen: (subflowId: number) => void;
  onRename?: (instanceId: number, name: string) => void;
  onRemove?: (instanceId: number) => void;
}

/**
 * One collapsed node per placement. Template content is shared, so the node's
 * outputs come from the placement's own boundary rows.
 */
export function buildSubflowInstanceNodes(
  subflows: (SubflowRow | null)[] | null,
  instances: (SubflowInstanceRow | null)[] | null,
  callbacks: SubflowInstanceCallbacks,
): SubflowNode[] {
  const byId = new Map<number, SubflowRow>();
  for (const subflow of subflows ?? []) {
    if (subflow) byId.set(subflow.id, subflow);
  }

  const nodes: SubflowNode[] = [];
  for (const instance of instances ?? []) {
    if (!instance) continue;
    const template = byId.get(instance.subflowId);
    if (!template) continue;
    const exits: SubflowExit[] = (instance.exits ?? []).map((exit) => ({
      id: exit.id,
      name: exit.name,
      sourceTaskId: exit.sourceTaskId,
      sourceHandle: exit.sourceHandle,
    }));

    nodes.push({
      id: subflowInstanceNodeId(instance.id),
      type: "subflow" as const,
      position: { x: instance.positionX, y: instance.positionY },
      data: {
        subflowId: template.id,
        instanceId: instance.id,
        name: instance.name || template.name,
        key: template.key,
        version: template.version,
        exits,
        onOpen: () => callbacks.onOpen(template.id),
        onRename:
          callbacks.onRename != null
            ? (name: string) => callbacks.onRename!(instance.id, name)
            : undefined,
        onRemoveInstance:
          callbacks.onRemove != null
            ? (instanceId: number) => callbacks.onRemove!(instanceId)
            : undefined,
      },
    });
  }
  return nodes;
}

/**
 * Parent-flow edges for template placements. Edges into an instance's entry
 * boundary and out of an exit boundary are re-pointed at the collapsed node;
 * direct edges into hidden template tasks are dropped. Subflows without a
 * placement keep the legacy single-node behaviour.
 */
export function buildInstanceEdges(
  tasks: FlowTask[],
  taskToSubflow: Map<number, number>,
  exitsBySubflow: Map<number, SubflowExit[]> = new Map(),
  instances: (SubflowInstanceRow | null)[] | null = [],
): Edge[] {
  const boundaryMap = buildBoundaryTaskMap(instances);
  const placedSubflows = new Set<number>();
  for (const instance of instances ?? []) {
    if (instance) placedSubflows.add(instance.subflowId);
  }

  const result: Edge[] = [];
  for (const edge of buildEdges(tasks)) {
    const sourceBoundary = boundaryMap.get(Number(edge.source));
    const targetBoundary = boundaryMap.get(Number(edge.target));
    const sourceSubflow = taskToSubflow.get(Number(edge.source));
    const targetSubflow = taskToSubflow.get(Number(edge.target));

    let source = edge.source;
    let sourceHandle = edge.sourceHandle;
    let target = edge.target;
    let targetHandle = edge.targetHandle;

    if (sourceBoundary?.kind === "exit") {
      source = subflowInstanceNodeId(sourceBoundary.instance.id);
      sourceHandle = subflowExitHandleId(sourceBoundary.exit.id);
    } else if (sourceSubflow != null) {
      const placed = placedSubflows.has(sourceSubflow);
      if (placed) continue;
      // Legacy subflow without a placement: use its collapsed node.
      const exits = exitsBySubflow.get(sourceSubflow);
      const exit =
        exits?.find(
          (candidate) => candidate.sourceTaskId === Number(edge.source),
        ) ?? exits?.[0];
      if (!exit) continue;
      source = subflowNodeId(sourceSubflow);
      sourceHandle = subflowExitHandleId(exit.id);
    }

    if (targetBoundary?.kind === "entry") {
      target = subflowInstanceNodeId(targetBoundary.instance.id);
      targetHandle = SUBFLOW_INPUT_HANDLE_ID;
    } else if (targetSubflow != null) {
      if (placedSubflows.has(targetSubflow)) continue;
      target = subflowNodeId(targetSubflow);
      targetHandle = SUBFLOW_INPUT_HANDLE_ID;
    }

    result.push({
      ...edge,
      source,
      sourceHandle,
      target,
      targetHandle,
      reconnectable: false,
    });
  }

  return result;
}
