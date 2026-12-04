import { MarkerType, type Edge, type XYPosition } from "@xyflow/react";
import { FALLBACK_HANDLE_ID, type FlowTask } from "../taskFlowTypes";
import {
  SUBFLOW_ENTER_HANDLE_ID,
  SUBFLOW_INPUT_HANDLE_ID,
  SUBFLOW_OUTPUT_HANDLE_ID,
  subflowBoundaryNodeId,
  subflowExitHandleId,
  type SubflowBoundaryNode,
  type SubflowDefinition,
  type SubflowExit,
  type SubflowInstanceExit,
  type SubflowInstanceRow,
  type SubflowNestedTask,
  type SubflowNode,
  type SubflowRow,
} from "../subflowTypes";
import { buildEdges } from "./edges";
import { parseSwitchConfig } from "./switch-config";

const SUBFLOW_NODE_PREFIX = "subflow:";
const LEGACY_EXIT_ID = "legacy-exit";

export function subflowNodeId(subflowId: number): string {
  return `${SUBFLOW_NODE_PREFIX}${subflowId}`;
}

export function parseSubflowNodeId(nodeId: string): number | null {
  if (!nodeId.startsWith(SUBFLOW_NODE_PREFIX)) return null;
  const id = Number(nodeId.slice(SUBFLOW_NODE_PREFIX.length));
  return Number.isFinite(id) ? id : null;
}

const SUBFLOW_INSTANCE_NODE_PREFIX = "subflow-instance:";

/** Node id for one placement of a subflow template. */
export function subflowInstanceNodeId(instanceId: number): string {
  return `${SUBFLOW_INSTANCE_NODE_PREFIX}${instanceId}`;
}

export function parseSubflowInstanceNodeId(nodeId: string): number | null {
  if (!nodeId.startsWith(SUBFLOW_INSTANCE_NODE_PREFIX)) return null;
  const id = Number(nodeId.slice(SUBFLOW_INSTANCE_NODE_PREFIX.length));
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

/**
 * Edges for the parent canvas. Internal edges inside a subflow are hidden and
 * edges crossing a subflow boundary are re-pointed at the collapsed node, so
 * the parent flow keeps its shape without showing nested tasks.
 */
export function buildCollapsedEdges(
  tasks: FlowTask[],
  taskToSubflow: Map<number, number>,
  exitsBySubflow: Map<number, SubflowExit[]> = new Map(),
): Edge[] {
  const result: Edge[] = [];

  /** Picks the named output that matches a nested task's outgoing edge. */
  const exitHandleFor = (subflowId: number, sourceTaskId: number) => {
    const exits = exitsBySubflow.get(subflowId);
    // No exit list supplied (older callers/tests): keep the legacy handle.
    if (exits == null) return SUBFLOW_OUTPUT_HANDLE_ID;
    const exit =
      exits.find((candidate) => candidate.sourceTaskId === sourceTaskId) ??
      exits[0];
    return exit ? subflowExitHandleId(exit.id) : null;
  };

  for (const edge of buildEdges(tasks)) {
    const sourceSubflow = taskToSubflow.get(Number(edge.source));
    const targetSubflow = taskToSubflow.get(Number(edge.target));
    const sourceHandle =
      sourceSubflow != null
        ? exitHandleFor(sourceSubflow, Number(edge.source))
        : null;

    if (sourceSubflow != null && targetSubflow != null) {
      if (sourceSubflow === targetSubflow || sourceHandle == null) continue;
      result.push({
        ...edge,
        source: subflowNodeId(sourceSubflow),
        sourceHandle,
        target: subflowNodeId(targetSubflow),
        targetHandle: SUBFLOW_INPUT_HANDLE_ID,
        reconnectable: false,
      });
      continue;
    }

    if (sourceSubflow != null) {
      // A subflow with no exits cannot express an outgoing edge.
      if (sourceHandle == null) continue;
      result.push({
        ...edge,
        source: subflowNodeId(sourceSubflow),
        sourceHandle,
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
          (candidate) =>
            candidate.sourceTaskId === Number(edge.source),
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

export interface SubflowBoundaryCallbacks {
  onRenameEntry: (name: string) => void;
  onRenameExit: (exitId: string, name: string) => void;
  onDeleteExit: (exitId: string) => void;
}

const ENTER_OFFSET_X = 340;
const EXIT_OFFSET_X = 320;

/**
 * Boundary nodes shown while editing a subflow: one enter node and one node
 * per named exit. They are anchored beside their linked task so wiring reads
 * left-to-right.
 */
export function buildSubflowBoundaryNodes(
  subflowId: number,
  definition: SubflowDefinition | null | undefined,
  positions: Map<number, XYPosition>,
  callbacks: SubflowBoundaryCallbacks,
): SubflowBoundaryNode[] {
  const entryTaskId = getSubflowEntryTaskId(definition);
  const entryPosition =
    entryTaskId != null ? positions.get(entryTaskId) : undefined;

  const nodes: SubflowBoundaryNode[] = [
    {
      id: subflowBoundaryNodeId(subflowId, "enter"),
      type: "subflowBoundary",
      draggable: false,
      deletable: false,
      position: {
        x: entryPosition ? entryPosition.x - ENTER_OFFSET_X : 0,
        y: entryPosition?.y ?? 40,
      },
      data: {
        role: "enter",
        name: definition?.entryName ?? "Enter",
        subflowId,
        onRename: callbacks.onRenameEntry,
      },
    },
  ];

  const usedY = new Map<number, number>();
  getSubflowExits(definition).forEach((exit) => {
    const sourceTaskId = exit.sourceTaskId ?? null;
    const sourcePosition =
      sourceTaskId != null ? positions.get(sourceTaskId) : undefined;
    const baseY = sourcePosition?.y ?? 40;
    const slot = usedY.get(baseY) ?? 0;
    usedY.set(baseY, slot + 1);

    nodes.push({
      id: subflowBoundaryNodeId(subflowId, exit.id),
      type: "subflowBoundary",
      draggable: false,
      deletable: false,
      position: {
        x: sourcePosition ? sourcePosition.x + EXIT_OFFSET_X : 760,
        y: baseY + slot * 130,
      },
      data: {
        role: "exit",
        name: exit.name,
        subflowId,
        exitId: exit.id,
        onRename: (name) => callbacks.onRenameExit(exit.id, name),
        onDelete: () => callbacks.onDeleteExit(exit.id),
      },
    });
  });

  return nodes;
}

/**
 * Edges that visualise a subflow's boundary inside its own chart. They are
 * derived from the definition, not the task graph, and cannot be reconnected
 * by dragging (wiring happens through `onConnect`).
 */
export function buildBoundaryEdges(
  subflowId: number,
  definition: SubflowDefinition | null | undefined,
  entryTaskId: number | null,
  exits: SubflowExit[],
): Edge[] {
  const edges: Edge[] = [];

  if (entryTaskId != null) {
    edges.push({
      id: `boundary-enter-${subflowId}`,
      source: subflowBoundaryNodeId(subflowId, "enter"),
      sourceHandle: SUBFLOW_ENTER_HANDLE_ID,
      target: String(entryTaskId),
      targetHandle: "input",
      animated: true,
      deletable: false,
      reconnectable: false,
      markerEnd: MarkerType.ArrowClosed,
    });
  }

  for (const exit of exits) {
    if (exit.sourceTaskId == null) continue;
    edges.push({
      id: `boundary-exit-${subflowId}-${exit.id}`,
      source: String(exit.sourceTaskId),
      sourceHandle: exit.sourceHandle ?? FALLBACK_HANDLE_ID,
      target: subflowBoundaryNodeId(subflowId, exit.id),
      targetHandle: SUBFLOW_INPUT_HANDLE_ID,
      animated: true,
      deletable: false,
      reconnectable: false,
      markerEnd: MarkerType.ArrowClosed,
    });
  }

  return edges;
}
