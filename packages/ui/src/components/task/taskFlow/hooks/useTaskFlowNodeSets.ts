import { useCallback, useEffect, useMemo } from "react";
import {
  useNodesState,
  type NodeChange,
  type OnNodesChange,
  type XYPosition,
} from "@xyflow/react";
import type { FlowTask, TaskFlowNode } from "../taskFlowTypes";
import {
  parseSubflowBoundaryNodeId,
  type CanvasNode,
  type SubflowBoundaryNode,
  type SubflowExit,
  type SubflowInstanceRow,
  type SubflowNode,
  type SubflowRow,
} from "../subflowTypes";
import {
  parseSubflowInstanceNodeId,
  parseSubflowNodeId,
} from "../services/subflowNodeIds";
import { buildSubflowNodes } from "../services/subflowNodes";
import {
  buildSubflowBoundaryNodes,
  buildSubflowInstanceNodes,
} from "../services/subflowGraph";
import {
  buildCanvasEdges,
  combineCanvasNodes,
} from "../services/taskFlowModel";

interface UseTaskFlowNodeSetsArgs {
  activeSubflow: SubflowRow | null;
  subflows: SubflowRow[];
  tasks: FlowTask[];
  instances: SubflowInstanceRow[];
  placedSubflowIds: Set<number>;
  subflowPositionBySubflow: Map<number, XYPosition>;
  layoutPositions: Map<number, XYPosition>;
  taskNodes: TaskFlowNode[];
  onNodesChange: OnNodesChange<TaskFlowNode>;
  graphTasks: FlowTask[];
  taskToSubflow: Map<number, number>;
  entryTaskBySubflow: Map<number, number>;
  exitsBySubflow: Map<number, SubflowExit[]>;
  handleOpenSubflow: (subflowId: number) => void;
  handleRenameSubflow: (id: number, name: string) => void;
  handleDissolveSubflow: (id: number) => void;
  handleUpdateSubflowInstance: (
    id: number,
    input: { name?: string; positionX?: number; positionY?: number },
  ) => void;
  handleRemoveSubflowInstance: (id: number) => void;
  handleRenameEntry: (name: string) => void;
  handleRenameExit: (exitId: string, name: string) => void;
  handleDeleteExit: (exitId: string) => void;
}

/**
 * Owns the subflow and boundary React Flow node stores, keeps their seeds in
 * sync, and routes change batches to the right store. Also produces the
 * flattened node/edge lists the canvas renders.
 */
export function useTaskFlowNodeSets({
  activeSubflow,
  subflows,
  tasks,
  instances,
  placedSubflowIds,
  subflowPositionBySubflow,
  layoutPositions,
  taskNodes,
  onNodesChange,
  graphTasks,
  taskToSubflow,
  entryTaskBySubflow,
  exitsBySubflow,
  handleOpenSubflow,
  handleRenameSubflow,
  handleDissolveSubflow,
  handleUpdateSubflowInstance,
  handleRemoveSubflowInstance,
  handleRenameEntry,
  handleRenameExit,
  handleDeleteExit,
}: UseTaskFlowNodeSetsArgs) {
  const subflowNodeSeeds = useMemo(
    () => [
      ...buildSubflowNodes(
        subflows,
        tasks,
        subflowPositionBySubflow,
        handleOpenSubflow,
        handleRenameSubflow,
        handleDissolveSubflow,
        placedSubflowIds,
      ),
      ...buildSubflowInstanceNodes(subflows, instances, {
        onOpen: handleOpenSubflow,
        onRename: (instanceId, name) =>
          handleUpdateSubflowInstance(instanceId, { name }),
        onRemove: handleRemoveSubflowInstance,
      }),
    ],
    [
      subflows,
      tasks,
      subflowPositionBySubflow,
      handleOpenSubflow,
      handleRenameSubflow,
      handleDissolveSubflow,
      placedSubflowIds,
      instances,
      handleUpdateSubflowInstance,
      handleRemoveSubflowInstance,
    ],
  );

  // Subflow nodes live in their own React Flow state so they can be dragged and
  // measured like task nodes. Seed data is refreshed when the subflow list
  // changes while the user's positions are kept.
  const [subflowNodes, setSubflowNodes, onSubflowNodesChange] =
    useNodesState<SubflowNode>([]);

  useEffect(() => {
    setSubflowNodes((previous) => {
      const previousById = new Map(
        previous.map((node) => [node.id, node] as const),
      );
      return subflowNodeSeeds.map((seed) => {
        const existing = previousById.get(seed.id);
        return existing
          ? { ...existing, type: seed.type, data: seed.data }
          : seed;
      });
    });
  }, [subflowNodeSeeds, setSubflowNodes]);

  // Boundary nodes follow the tasks as they are dragged on the canvas.
  const taskPositionById = useMemo(() => {
    const map = new Map(layoutPositions);
    for (const node of taskNodes) {
      map.set(Number(node.id), node.position);
    }
    return map;
  }, [layoutPositions, taskNodes]);

  const boundaryNodeSeeds = useMemo(
    () =>
      activeSubflow
        ? buildSubflowBoundaryNodes(
            activeSubflow.id,
            activeSubflow.definition,
            taskPositionById,
            {
              onRenameEntry: handleRenameEntry,
              onRenameExit: handleRenameExit,
              onDeleteExit: handleDeleteExit,
            },
          )
        : [],
    [
      activeSubflow,
      taskPositionById,
      handleRenameEntry,
      handleRenameExit,
      handleDeleteExit,
    ],
  );

  const [boundaryNodes, setBoundaryNodes, onBoundaryNodesChange] =
    useNodesState<SubflowBoundaryNode>([]);

  useEffect(() => {
    setBoundaryNodes((previous) => {
      const previousById = new Map(
        previous.map((node) => [node.id, node] as const),
      );
      return boundaryNodeSeeds.map((seed) => {
        const existing = previousById.get(seed.id);
        return existing ? { ...seed, measured: existing.measured } : seed;
      });
    });
  }, [boundaryNodeSeeds, setBoundaryNodes]);

  const handleNodesChange = useCallback<OnNodesChange<CanvasNode>>(
    (changes) => {
      const taskChanges: NodeChange<TaskFlowNode>[] = [];
      const subflowChanges: NodeChange<SubflowNode>[] = [];
      const boundaryChanges: NodeChange<SubflowBoundaryNode>[] = [];

      for (const change of changes) {
        const nodeId = "id" in change ? change.id : null;
        if (nodeId != null && parseSubflowBoundaryNodeId(nodeId) != null) {
          boundaryChanges.push(change as NodeChange<SubflowBoundaryNode>);
        } else if (
          nodeId != null &&
          (parseSubflowNodeId(nodeId) != null ||
            parseSubflowInstanceNodeId(nodeId) != null)
        ) {
          subflowChanges.push(change as NodeChange<SubflowNode>);
        } else {
          taskChanges.push(change as NodeChange<TaskFlowNode>);
        }
      }

      if (taskChanges.length > 0) onNodesChange(taskChanges);
      if (subflowChanges.length > 0) onSubflowNodesChange(subflowChanges);
      if (boundaryChanges.length > 0) onBoundaryNodesChange(boundaryChanges);
    },
    [onBoundaryNodesChange, onNodesChange, onSubflowNodesChange],
  );

  const nodes = useMemo<CanvasNode[]>(
    () =>
      combineCanvasNodes(
        activeSubflow,
        taskNodes,
        boundaryNodes,
        subflowNodes,
      ),
    [activeSubflow, boundaryNodes, subflowNodes, taskNodes],
  );

  const edges = useMemo(
    () =>
      buildCanvasEdges({
        activeSubflow,
        entryTaskBySubflow,
        exitsBySubflow,
        graphTasks,
        taskToSubflow,
        tasks,
        instances,
      }),
    [
      activeSubflow,
      entryTaskBySubflow,
      exitsBySubflow,
      graphTasks,
      taskToSubflow,
      tasks,
      instances,
    ],
  );

  return { nodes, edges, handleNodesChange, subflowNodes, boundaryNodes };
}
