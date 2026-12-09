import {
  useCallback,
  useEffect,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import type { Edge, ReactFlowInstance, XYPosition } from "@xyflow/react";
import type { TaskFlowNode } from "../taskFlowTypes";
import type { CanvasNode, SubflowInstanceRow } from "../subflowTypes";
import {
  isBoundaryNode,
  isSubflowNode,
  isTopLevelNode,
} from "../subflowTypes";
import {
  parseSubflowInstanceNodeId,
  parseSubflowNodeId,
} from "../services/subflowNodeIds";

interface UseTaskFlowCanvasEventsArgs {
  instances: SubflowInstanceRow[];
  allNodes: CanvasNode[];
  currentSubflowId: number | null;
  setNodes: Dispatch<SetStateAction<TaskFlowNode[]>>;
  onSelectTaskId?: (id: number | undefined) => void;
  onNodeContextMenu: (event: React.MouseEvent, taskIds: number[]) => void;
  onDelete: (args: { nodes: TaskFlowNode[]; edges: Edge[] }) => void;
  onEdgesDelete: (edges: Edge[]) => void;
  handleRemoveSubflowInstance: (id: number) => void;
  handleDeleteSubflow: (
    id: number,
    options?: { confirm?: boolean },
  ) => boolean;
  handleUpdateSubflowInstance: (
    id: number,
    input: { name?: string; positionX?: number; positionY?: number },
  ) => void;
  setActiveSubflowId: (id: number | null) => void;
  copyTasks: (taskIds: number[]) => Promise<void>;
  pasteTasks: (position?: XYPosition) => Promise<void>;
  canvasRef: RefObject<HTMLDivElement | null>;
  flowInstance: RefObject<ReactFlowInstance<CanvasNode, Edge> | null>;
}

/**
 * Canvas-level interaction callbacks: selection, double-click drill-in,
 * context menus, deletion scoping, and clipboard shortcuts.
 */
export function useTaskFlowCanvasEvents({
  instances,
  allNodes,
  currentSubflowId,
  setNodes,
  onSelectTaskId,
  onNodeContextMenu,
  onDelete,
  onEdgesDelete,
  handleRemoveSubflowInstance,
  handleDeleteSubflow,
  handleUpdateSubflowInstance,
  setActiveSubflowId,
  copyTasks,
  pasteTasks,
  canvasRef,
  flowInstance,
}: UseTaskFlowCanvasEventsArgs) {
  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: CanvasNode) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (isSubflowNode(node) || isBoundaryNode(node)) return; // Subflow is opened separately.
      onSelectTaskId?.(Number(node.id));
    },
    [onSelectTaskId],
  );

  const handleNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: CanvasNode) => {
      const instanceId = parseSubflowInstanceNodeId(node.id);
      if (instanceId != null) {
        const instance = instances.find(
          (candidate) => candidate.id === instanceId,
        );
        if (instance) setActiveSubflowId(instance.subflowId);
        return;
      }
      const subflowId = parseSubflowNodeId(node.id);
      if (subflowId != null) setActiveSubflowId(subflowId);
    },
    [instances, setActiveSubflowId],
  );

  const handleNodeDragStop = useCallback(
    (_event: MouseEvent | TouchEvent, node: CanvasNode) => {
      const instanceId = parseSubflowInstanceNodeId(node.id);
      if (instanceId == null) return;
      handleUpdateSubflowInstance(instanceId, {
        positionX: node.position.x,
        positionY: node.position.y,
      });
    },
    [handleUpdateSubflowInstance],
  );

  const handleNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: CanvasNode) => {
      if (isSubflowNode(node) || isBoundaryNode(node)) return;
      const nodeId = Number(node.id);
      const selectedNodes = allNodes.filter(
        (candidate) =>
          candidate.selected &&
          !isSubflowNode(candidate) &&
          !isBoundaryNode(candidate),
      );
      const isSelected = selectedNodes.some(
        (candidate) => Number(candidate.id) === nodeId,
      );
      const taskIds = isSelected
        ? selectedNodes.map((candidate) => Number(candidate.id))
        : [nodeId];

      if (!isSelected) {
        setNodes((prev) =>
          prev.map((candidate) => ({
            ...candidate,
            selected: Number(candidate.id) === nodeId,
          })),
        );
        onSelectTaskId?.(nodeId);
      }

      onNodeContextMenu(event, taskIds);
    },
    [allNodes, onNodeContextMenu, onSelectTaskId, setNodes],
  );

  // React Flow draws a selection overlay over lasso-selected nodes, so node
  // right-clicks are swallowed. The overlay reports its selected nodes here;
  // treat them exactly like a shift-click multi-selection.
  const handleSelectionContextMenu = useCallback(
    (event: React.MouseEvent, nodes: CanvasNode[]) => {
      const taskIds = nodes
        .filter((node) => !isSubflowNode(node) && !isBoundaryNode(node))
        .map((node) => Number(node.id))
        .filter((id) => Number.isFinite(id));
      if (taskIds.length === 0) return;
      onNodeContextMenu(event, taskIds);
    },
    [onNodeContextMenu],
  );

  const handleEdgesDelete = useCallback(
    (edges: Edge[]) => {
      // Boundary edges are derived; deleting them would silently do nothing.
      onEdgesDelete(edges.filter((edge) => !edge.id.startsWith("boundary-")));
    },
    [onEdgesDelete],
  );

  // Canvas deletion is scoped to what was selected: deleting an instance only
  // removes that placement, while a legacy collapsed subflow node is removed
  // for real. The subflow view keeps its separate Dissolve action.
  const handleDeleteCanvasNodes = useCallback(
    ({ nodes, edges }: { nodes: CanvasNode[]; edges: Edge[] }) => {
      const instanceIds = new Set<number>();
      const subflowIds = new Set<number>();
      for (const node of nodes) {
        const instanceId = parseSubflowInstanceNodeId(node.id);
        if (instanceId != null) {
          instanceIds.add(instanceId);
          continue;
        }
        const subflowId = parseSubflowNodeId(node.id);
        if (subflowId != null) subflowIds.add(subflowId);
      }

      // A placement is a single node: removing it must never touch the shared
      // template or the other placements of the same subflow.
      for (const instanceId of instanceIds) {
        handleRemoveSubflowInstance(instanceId);
      }

      if (subflowIds.size > 0) {
        const label =
          subflowIds.size === 1
            ? "this subflow and its tasks"
            : `${subflowIds.size} subflows and their tasks`;
        if (
          typeof window === "undefined" ||
          window.confirm(`Delete ${label}? This cannot be undone.`)
        ) {
          for (const subflowId of subflowIds) {
            if (currentSubflowId === subflowId) setActiveSubflowId(null);
            handleDeleteSubflow(subflowId, { confirm: false });
          }
        }
      }

      const deletableTasks = nodes.filter(
        (node): node is TaskFlowNode =>
          !isSubflowNode(node) && !isBoundaryNode(node),
      );
      if (deletableTasks.length > 0) {
        onDelete({
          nodes: deletableTasks,
          edges: edges.filter((edge) => !edge.id.startsWith("boundary-")),
        });
      }
    },
    [
      currentSubflowId,
      handleDeleteSubflow,
      handleRemoveSubflowInstance,
      setActiveSubflowId,
      onDelete,
    ],
  );

  const pasteAtCanvasCenter = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const instance = flowInstance.current;

    if (!rect || !instance) {
      void pasteTasks();
      return;
    }

    void pasteTasks(
      instance.screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      }),
    );
  }, [canvasRef, flowInstance, pasteTasks]);

  // Ctrl/Cmd+C and Ctrl/Cmd+V for the current canvas selection.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;

      const target = event.target;
      if (target instanceof HTMLElement) {
        if (target.isContentEditable) return;
        if (target.closest("input, textarea, select")) return;
      }

      const key = event.key.toLowerCase();

      if (key === "c") {
        const taskIds = allNodes
          .filter((node) => isTopLevelNode(node) && node.selected)
          .map((node) => Number(node.id));
        if (taskIds.length === 0) return;

        event.preventDefault();
        void copyTasks(taskIds);
        return;
      }

      if (key === "v") {
        event.preventDefault();
        pasteAtCanvasCenter();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [copyTasks, allNodes, pasteAtCanvasCenter]);

  return {
    onNodeClick,
    handleNodeDoubleClick,
    handleNodeDragStop,
    handleNodeContextMenu,
    handleSelectionContextMenu,
    handleDeleteCanvasNodes,
    handleEdgesDelete,
    pasteAtCanvasCenter,
  };
}
