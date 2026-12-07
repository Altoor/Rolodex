import type { Edge } from "@xyflow/react";
import type { FlowTask } from "../taskFlowTypes";
import {
  SUBFLOW_INPUT_HANDLE_ID,
  SUBFLOW_OUTPUT_HANDLE_ID,
  subflowExitHandleId,
  type SubflowExit,
} from "../subflowTypes";
import { buildEdges } from "./edges";
import { subflowNodeId } from "./subflowNodeIds";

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
