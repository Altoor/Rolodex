import { MarkerType, type Edge, type XYPosition } from "@xyflow/react";
import { FALLBACK_HANDLE_ID } from "../taskFlowTypes";
import {
  SUBFLOW_ENTER_HANDLE_ID,
  SUBFLOW_INPUT_HANDLE_ID,
  subflowBoundaryNodeId,
  type SubflowBoundaryNode,
  type SubflowDefinition,
  type SubflowExit,
} from "../subflowTypes";
import {
  getSubflowEntryTaskId,
  getSubflowExits,
} from "./subflowBoundaries";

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
