import { useCallback } from "react";
import type { Connection, Edge } from "@xyflow/react";
import {
  parseSourceHandle,
  type SourceHandle,
} from "../services/connection";
import {
  applyConnectionTarget,
  edgeSourceLink,
  isSameRelationship,
  setSourceLink,
  type RelationshipWriter,
} from "../services/flowRelationships";

interface UseTaskEdgeActionsArgs {
  writer: RelationshipWriter;
  /** Resolves a subflow node id to the nested task that receives incoming edges. */
  resolveSubflowTargetTaskId?: (nodeId: string) => number | null;
  /**
   * Resolves a collapsed subflow output handle to the nested task and source
   * handle that emit outgoing edges.
   */
  resolveSubflowExit?: (
    nodeId: string,
    sourceHandle: string | null | undefined,
  ) => { taskId: number; sourceHandle: string | null } | null;
}

/** Edge connect/reconnect/delete callbacks for the flow canvas. */
export function useTaskEdgeActions({
  writer,
  resolveSubflowTargetTaskId,
  resolveSubflowExit,
}: UseTaskEdgeActionsArgs) {
  // Connecting an output to another task's input updates the relationship.
  // Edges to/from a collapsed subflow are translated to the subflow's entry or
  // exit task so the relationship is real and survives collapse/expand.
  const onConnect = useCallback(
    (connection: Connection) => {
      const targetFromSubflow =
        resolveSubflowTargetTaskId?.(connection.target) ?? null;
      const sourceExit =
        resolveSubflowExit?.(connection.source, connection.sourceHandle) ?? null;

      if (targetFromSubflow == null && sourceExit == null) {
        applyConnectionTarget(connection, writer);
        return;
      }

      const targetTaskId = targetFromSubflow ?? Number(connection.target);
      if (!Number.isFinite(targetTaskId)) return;

      if (sourceExit != null) {
        // Subflow output: continue the flow from the nested exit task.
        const sourceHandle = parseSourceHandle(sourceExit.sourceHandle);
        if (sourceHandle) {
          setSourceLink(sourceExit.taskId, sourceHandle, targetTaskId, writer);
        } else {
          writer.setTaskField(
            sourceExit.taskId,
            "fallbackTaskId",
            targetTaskId,
          );
        }
        return;
      }

      const sourceTaskId = Number(connection.source);
      const sourceHandle = parseSourceHandle(connection.sourceHandle);
      if (!Number.isFinite(sourceTaskId) || !sourceHandle) return;
      setSourceLink(sourceTaskId, sourceHandle, targetTaskId, writer);
    },
    [resolveSubflowExit, resolveSubflowTargetTaskId, writer],
  );

  const clearSourceLink = useCallback(
    (sourceTaskId: number, sourceHandle: SourceHandle) => {
      if (!sourceHandle) return;
      setSourceLink(sourceTaskId, sourceHandle, null, writer);
    },
    [writer],
  );

  // Dragging an existing edge's endpoint rewires it instead of doing nothing.
  const onReconnect = useCallback(
    (oldEdge: Edge, connection: Connection) => {
      const oldSourceTaskId = Number(oldEdge.source);
      const oldSourceHandle = parseSourceHandle(oldEdge.sourceHandle);

      applyConnectionTarget(connection, writer);

      // If only the target moved, applying the new connection overwrites the
      // same field. If the source moved, the old relationship must be cleared.
      if (
        oldSourceHandle &&
        !isSameRelationship(oldSourceTaskId, oldSourceHandle, connection)
      ) {
        clearSourceLink(oldSourceTaskId, oldSourceHandle);
      }
    },
    [clearSourceLink, writer],
  );

  // Deleting an edge clears the matching relationship.
  const onEdgesDelete = useCallback(
    (edges: Edge[]) => {
      for (const edge of edges) {
        const link = edgeSourceLink(edge.id);
        if (link) clearSourceLink(link.sourceTaskId, link.handle);
      }
    },
    [clearSourceLink],
  );

  return { onConnect, onReconnect, onEdgesDelete };
}
