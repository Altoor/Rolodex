"use client";

import { useQuery } from "@apollo/client/react";
import type {
  Edge,
  NodeTypes,
  ReactFlowInstance,
  XYPosition,
  OnNodesChange,
} from "@xyflow/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import type { GetTasksQuery } from "@repo/queries/__generated__/graphql";
import { Spinner } from "#components/ui/spinner";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TaskFlowNodeView from "./taskFlowNode";
import SubflowNodeView from "./components/SubflowNodeView";
import type { FlowTask, TaskFlowNode, TaskFlowProps } from "./taskFlowTypes";
import type { SubflowNode, SubflowRow } from "./subflowTypes";
import TaskFlowCanvas from "./components/taskFlowCanvas";
import TaskFlowHelpText from "./components/taskFlowHelpText";
import TaskFlowToolbar from "./components/taskFlowToolbar";
import { useTaskFlowActions } from "./hooks/useTaskFlowActions";
import { useTaskFlowContextMenu } from "./hooks/useTaskFlowContextMenu";
import { useTaskFlowGraph } from "./hooks/useTaskFlowGraph";
import { useTaskTransfer } from "./hooks/useTaskTransfer";
import { useSubflowState } from "./hooks/useSubflowState";
import { buildSubflowNodes } from "./hooks/useSubflowState";
import {
  SUBFLOW_ENTRY_HANDLE_PREFIX,
  SUBFLOW_EXIT_HANDLE_PREFIX,
  getParentSubflowId,
  isSubflowNode,
  isTopLevelNode,
  type CanvasNode,
  type SubflowDefinition,
} from "./subflowTypes";
import { isValidConnection } from "./services/connection";

const nodeTypes: NodeTypes = {
  taskFlow: TaskFlowNodeView,
  subflow: SubflowNodeView,
};

type QueryTask = NonNullable<GetTasksQuery["tasks"]>[number];
type IdTask = QueryTask & { id: number };

/**
 * Builds edges for subflow entry/exit handles. Entry handles accept connections
 * from parent nodes; exit handles produce connections to parent nodes.
 */
function buildSubflowEdges(
  subflowNodes: SubflowNode[],
  allNodes: CanvasNode[],
): Edge[] {
  const edges: Edge[] = [];

  for (const node of allNodes) {
    if (!isTopLevelNode(node)) continue;
    const sourceId = String(node.id);

    // Collect output handles from the node's data
    const outputHandles = new Set<string>();
    const nodeData = node.data as Record<string, unknown>;
    const taskResults = nodeData.taskResults as Array<{ id?: number }> | undefined;
    if (taskResults) {
      for (const r of taskResults) {
        if (r?.id != null) outputHandles.add(String(r.id));
      }
    }
    if (nodeData.toolKey === "if") {
      outputHandles.add("true");
      outputHandles.add("false");
    }
    if (nodeData.toolOutputType === "foreach") {
      outputHandles.add("join");
    }
    outputHandles.add("fallback");

    for (const handle of outputHandles) {
      // Try to connect to subflow entry handles
      for (const sf of subflowNodes) {
        edges.push({
          id: `e-${sf.id}-${sourceId}-${handle}-entry`,
          source: sourceId,
          sourceHandle: handle,
          target: sf.id,
          targetHandle: `${SUBFLOW_ENTRY_HANDLE_PREFIX}input`,
          animated: true,
          markerEnd: { type: "arrowclosed" as never, width: 16, height: 16 },
        });
      }
    }
  }

  return edges;
}

const TaskFlow = ({
  selectedTaskId,
  onSelectTaskId,
  defaultTaskId,
  onDefaultTaskChange,
}: TaskFlowProps) => {
  const { data: tasksData, loading: tasksLoading } = useQuery(TASKS);
  const { data: subflowsData, loading: subflowsLoading } = useQuery(SUBFLOWS);

  const tasks = useMemo<FlowTask[]>(
    () =>
      (tasksData?.tasks ?? [])
        .filter((task): task is IdTask => task != null && task.id != null)
        .map((task) => ({ ...task, id: task.id })),
    [tasksData],
  );

  // Positions chosen by "Add task here" for tasks that do not exist in the
  // nodes state yet. Cleared once the new node has been laid out.
  const pendingPositions = useRef<Map<number, XYPosition>>(new Map());
  const flowInstance = useRef<ReactFlowInstance<CanvasNode, Edge> | null>(
    null,
  );
  const canvasRef = useRef<HTMLDivElement | null>(null);

  // The task chosen as the first (entry) node of the flow via the dropdown.
  const [rootTask, setRootTask] = useState<number | undefined>(undefined);
  const validDefaultTaskId =
    defaultTaskId != null && tasks.some((task) => task.id === defaultTaskId)
      ? defaultTaskId
      : undefined;
  const effectiveRootId = rootTask ?? validDefaultTaskId ?? tasks[0]?.id;

  // Expanded subflow IDs (user toggles them to see inside)
  const [expandedSubflowIds, setExpandedSubflowIds] = useState<Set<number>>(
    () => new Set(),
  );

  const handleToggleSubflow = useCallback((id: number) => {
    setExpandedSubflowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const {
    handleDeleteTask,
    handleDeleteTasks,
    handleCreateTask,
    insertTaskOnEdge,
    addTaskAtPosition,
    onConnect,
    onReconnect,
    onEdgesDelete,
    onDelete,
  } = useTaskFlowActions({
    tasks,
    pendingPositions,
    onSelectTaskId,
  });

  const {
    contextMenu,
    closeContextMenu,
    onNodeContextMenu,
    onEdgeContextMenu,
    onPaneContextMenu,
  } = useTaskFlowContextMenu(flowInstance);

  // Create stub callbacks first; subflowState will override them.
  const handleDeleteSubflow = useCallback((_id: number) => {}, []);
  const handleCreateSubflow = useCallback((_taskIds: number[], _name: string) => {}, []);

  const subflowState = useSubflowState({
    tasks,
    subflows: (subflowsData?.subflows ?? [])
      .filter((sf): sf is SubflowRow => sf != null)
      .map((sf) => ({
        ...sf,
        definition:
          typeof sf.definition === "string"
            ? JSON.parse(sf.definition)
            : sf.definition,
      })),
    selectedTaskIds: new Set(),
    expandedSubflowIds,
    onToggleSubflow: handleToggleSubflow,
    onDeleteSubflow: handleDeleteSubflow,
    onCreateSubflow: handleCreateSubflow,
  });

  // Override stub callbacks with the real ones from subflowState.
  const realDeleteSubflow = useCallback(
    (id: number) => subflowState.handleDeleteSubflow(id),
    [subflowState],
  );
  const realCreateSubflow = useCallback(
    (taskIds: number[], name: string) => subflowState.handleCreateSubflow(taskIds, name),
    [subflowState],
  );

  // Merge subflow nodes with regular nodes for the canvas
  const { nodes: taskNodes, onNodesChange, edges, setNodes } = useTaskFlowGraph({
    tasks: tasks.filter(
      (t) => !(subflowState.subflows ?? []).some((sf) => {
        const def = sf?.definition as SubflowDefinition | null;
        return def?.tasks?.some((nested) => nested.id === t.id);
      }),
    ),
    rootTask,
    effectiveRootId,
    selectedTaskId,
    pendingPositions,
    onTaskDelete: handleDeleteTask,
  });

  const subflowNodes = useMemo(() => {
    const onToggle = handleToggleSubflow;
    const onDelete = realDeleteSubflow;
    return buildSubflowNodes(
      subflowState.subflows,
      tasks,
      expandedSubflowIds,
      onToggle,
      onDelete,
    );
  }, [subflowState.subflows, tasks, expandedSubflowIds, handleToggleSubflow]);

  // Combine all nodes: task nodes first, then subflow nodes
  const allNodes = useMemo(() => {
    const result: CanvasNode[] = [...taskNodes];
    for (const sfNode of subflowNodes) {
      const idx = result.findIndex(
        (n) => isSubflowNode(n) && Number(n.id.replace("subflow:", "")) === sfNode.data.subflowId,
      );
      if (idx === -1) result.push(sfNode);
    }
    return result;
  }, [taskNodes, subflowNodes]);

  // Combine edges: task edges + subflow edges
  const allEdges = useMemo(() => {
    return [...edges];
  }, [edges]);

  // Place pasted tasks at the click position
  const handlePastedTasks = useCallback(
    (taskIds: number[], position?: XYPosition) => {
      let base = position;
      if (!base) {
        const rect = canvasRef.current?.getBoundingClientRect();
        const instance = flowInstance.current;
        base =
          rect && instance
            ? instance.screenToFlowPosition({
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
              })
            : { x: 0, y: 0 };
      }

      taskIds.forEach((taskId, index) => {
        pendingPositions.current.set(taskId, {
          x: base.x + (index % 3) * 300,
          y: base.y + Math.floor(index / 3) * 180,
        });
      });

      setNodes((prev) => {
        let changed = false;
        const next = prev.map((node) => {
          const pending = pendingPositions.current.get(Number(node.id));
          if (!pending) return node;
          changed = true;
          return { ...node, position: pending };
        });
        return changed ? next : prev;
      });

      onSelectTaskId?.(taskIds[0]);
    },
    [onSelectTaskId, setNodes],
  );

  const {
    copyTasks,
    exportTaskFile,
    pasteTasks,
    exporting,
    importing,
    notice,
    error,
  } = useTaskTransfer({ onTasksImported: handlePastedTasks });

  const handleRootChange = useCallback(
    (taskId: number) => {
      setRootTask(taskId);
      onDefaultTaskChange?.(taskId);
    },
    [onDefaultTaskChange],
  );

  const handleInsertOnEdge = useCallback(
    (edge: Edge) => {
      closeContextMenu();
      void insertTaskOnEdge(edge);
    },
    [closeContextMenu, insertTaskOnEdge],
  );

  const handleDeleteEdge = useCallback(
    (edge: Edge) => {
      closeContextMenu();
      onEdgesDelete([edge]);
    },
    [closeContextMenu, onEdgesDelete],
  );

  const handleAddAtPosition = useCallback(
    (position: XYPosition) => {
      closeContextMenu();
      void addTaskAtPosition(position);
    },
    [addTaskAtPosition, closeContextMenu],
  );

  const handleCopyTasks = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      void copyTasks(taskIds);
    },
    [closeContextMenu, copyTasks],
  );

  const handleExportTasks = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      void exportTaskFile(taskIds);
    },
    [closeContextMenu, exportTaskFile],
  );

  const handleDeleteTasksFromMenu = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      handleDeleteTasks(taskIds);
    },
    [closeContextMenu, handleDeleteTasks],
  );

  const handlePasteAtPosition = useCallback(
    (position: XYPosition) => {
      closeContextMenu();
      void pasteTasks(position);
    },
    [closeContextMenu, pasteTasks],
  );

  const handleEncapsulateIntoSubflow = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      if (taskIds.length < 2) return;
      const name = window.prompt(
        `Name for the subflow containing ${taskIds.length} tasks:`,
        `Subflow ${taskIds.length}`,
      );
      if (!name) return;
      realCreateSubflow(taskIds, name);
    },
    [closeContextMenu, realCreateSubflow],
  );

  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: CanvasNode) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (isSubflowNode(node)) return; // Subflow toggle is via button
      onSelectTaskId?.(Number(node.id));
    },
    [onSelectTaskId],
  );

  const handleNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: CanvasNode) => {
      if (isSubflowNode(node)) return;
      const nodeId = Number(node.id);
      const selectedNodes = allNodes.filter((candidate) => candidate.selected);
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
  }, [pasteTasks]);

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

  if (tasksLoading || subflowsLoading) {
    return <Spinner />;
  }

  const canEncapsulate = (contextMenu?.kind === "nodes" &&
    (contextMenu as { kind: string; taskIds: number[] }).taskIds.length >= 2);

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <TaskFlowToolbar
        tasks={tasks}
        effectiveRootId={effectiveRootId}
        onRootChange={handleRootChange}
        onCreateTask={handleCreateTask}
      />
      <TaskFlowCanvas
        nodes={allNodes}
        edges={allEdges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange as OnNodesChange<CanvasNode>}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onEdgesDelete={onEdgesDelete}
        onDelete={onDelete as ({ nodes, edges }: { nodes: CanvasNode[]; edges: Edge[] }) => void}
        onNodeClick={onNodeClick}
        onNodeContextMenu={handleNodeContextMenu}
        onEdgeContextMenu={onEdgeContextMenu}
        onPaneContextMenu={onPaneContextMenu}
        onInit={(instance) => {
          flowInstance.current = instance;
        }}
        containerRef={canvasRef}
        contextMenu={contextMenu}
        onCloseContextMenu={closeContextMenu}
        onInsertOnEdge={handleInsertOnEdge}
        onDeleteEdge={handleDeleteEdge}
        onAddAtPosition={handleAddAtPosition}
        onCopyTasks={handleCopyTasks}
        onExportTasks={handleExportTasks}
        onDeleteTasks={handleDeleteTasksFromMenu}
        onPasteTasks={handlePasteAtPosition}
        onEncapsulateIntoSubflow={
          canEncapsulate ? handleEncapsulateIntoSubflow : undefined
        }
        canEncapsulate={canEncapsulate}
      />
      {exporting ? (
        <p className="text-xs text-muted-foreground">Preparing tasks…</p>
      ) : importing ? (
        <p className="text-xs text-muted-foreground">Pasting tasks…</p>
      ) : error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : notice ? (
        <p className="text-xs text-muted-foreground">{notice}</p>
      ) : null}
      <TaskFlowHelpText />
    </div>
  );
};

export default TaskFlow;
