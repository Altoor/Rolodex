import type { XYPosition } from "@xyflow/react";
import type { FlowTask } from "../taskFlowTypes";
import { useTaskCrudActions } from "./useTaskCrudActions";
import { useTaskEdgeActions } from "./useTaskEdgeActions";
import { useInsertTaskOnEdge } from "./useTaskInsertOnEdge";
import { useTaskMutations } from "./useTaskMutations";
import { useTaskRelationshipWriter } from "./useTaskRelationshipWriter";

interface UseTaskFlowActionsArgs {
  tasks: FlowTask[];
  pendingPositions: { current: Map<number, XYPosition> };
  onSelectTaskId?: (id: number | undefined) => void;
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

/** Owns the flow's mutations and the callbacks that map gestures to them. */
export function useTaskFlowActions({
  tasks,
  pendingPositions,
  onSelectTaskId,
  resolveSubflowTargetTaskId,
  resolveSubflowExit,
}: UseTaskFlowActionsArgs) {
  const mutations = useTaskMutations();
  const writer = useTaskRelationshipWriter(tasks, mutations);

  const crudActions = useTaskCrudActions({
    tasks,
    pendingPositions,
    onSelectTaskId,
    mutations,
  });

  const edgeActions = useTaskEdgeActions({
    writer,
    resolveSubflowTargetTaskId,
    resolveSubflowExit,
  });

  const insertTaskOnEdge = useInsertTaskOnEdge({
    tasks,
    mutations,
    onSelectTaskId,
  });

  return {
    ...crudActions,
    ...edgeActions,
    insertTaskOnEdge,
  };
}
