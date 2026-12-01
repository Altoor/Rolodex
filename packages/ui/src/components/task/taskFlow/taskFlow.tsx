"use client";

import { useQuery } from "@apollo/client/react";
import {
  useNodesState,
  type Edge,
  type NodeChange,
  type NodeTypes,
  type OnNodesChange,
  type ReactFlowInstance,
  type XYPosition,
} from "@xyflow/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import type { GetTasksQuery } from "@repo/queries/__generated__/graphql";
import { Spinner } from "#components/ui/spinner";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TaskFlowNodeView from "./taskFlowNode";
import SubflowNodeView from "./components/SubflowNodeView";
import type {
  FlowTask,
  TaskFlowNode,
  TaskFlowProps,
} from "./taskFlowTypes";
import TaskFlowCanvas from "./components/taskFlowCanvas";
import TaskFlowHelpText from "./components/taskFlowHelpText";
import TaskFlowToolbar from "./components/taskFlowToolbar";
import { useTaskFlowActions } from "./hooks/useTaskFlowActions";
import { useTaskFlowContextMenu } from "./hooks/useTaskFlowContextMenu";
import { useTaskFlowGraph } from "./hooks/useTaskFlowGraph";
import { useTaskTransfer } from "./hooks/useTaskTransfer";
import { useSubflowState } from "./hooks/useSubflowState";
import { buildSubflowNodes } from "./hooks/useSubflowState";
import { buildEdges } from "./services/edges";
import { computePositions } from "./services/layout";
import {
  buildCollapsedEdges,
  buildTaskToSubflowMap,
  getSubflowEntryTaskId,
  getSubflowExitTaskId,
  parseSubflowNodeId,
} from "./services/subflowGraph";
import {
  isSubflowNode,
  isTopLevelNode,
  type CanvasNode,
  type SubflowNode,
} from "./subflowTypes";

const nodeTypes: NodeTypes = {
  taskFlow: TaskFlowNodeView,
  subflow: SubflowNodeView,
};

// Stable empty selection so hook arguments keep their identity across renders.
const EMPTY_SELECTED_TASK_IDS: Set<number> = new Set();

type QueryTask = NonNullable<GetTasksQuery["tasks"]>[number];
type IdTask = QueryTask & { id: number };

const TaskFlow = ({
  selectedTaskId,
  onSelectTaskId,
  defaultTaskId,
  onDefaultTaskChange,
}: TaskFlowProps) => {
  const { data: tasksData, loading: tasksLoading } = useQuery(TASKS);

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
  // The subflow chart currently shown. null means the main flow.
  const [activeSubflowId, setActiveSubflowId] = useState<number | null>(null);

  const subflowState = useSubflowState({
    tasks,
    selectedTaskIds: EMPTY_SELECTED_TASK_IDS,
  });
  const {
    subflows,
    handleCreateSubflow,
    handleDissolveSubflow,
  } = subflowState;

  // Every task owned by a subflow, mapped to the owning subflow.
  const taskToSubflow = useMemo(
    () => buildTaskToSubflowMap(subflows),
    [subflows],
  );

  const activeSubflow = useMemo(
    () =>
      activeSubflowId == null
        ? null
        : subflows.find((subflow) => subflow.id === activeSubflowId) ?? null,
    [subflows, activeSubflowId],
  );

  const subflowOptions = useMemo(
    () => subflows.map((subflow) => ({ id: subflow.id, name: subflow.name })),
    [subflows],
  );

  // A subflow can disappear (dissolved elsewhere); treat a stale id as the
  // main flow instead of resetting state from an effect.
  const currentSubflowId = activeSubflow?.id ?? null;

  const memberTaskIds = useMemo(() => {
    const ids = new Set<number>();
    for (const task of activeSubflow?.definition?.tasks ?? []) {
      ids.add(task.id);
    }
    return ids;
  }, [activeSubflow]);

  // In the main flow, member tasks are hidden behind their subflow node.
  // Inside a subflow, only its member tasks are shown.
  const graphTasks = useMemo(
    () =>
      activeSubflow
        ? tasks.filter((task) => memberTaskIds.has(task.id))
        : tasks.filter((task) => !taskToSubflow.has(task.id)),
    [activeSubflow, memberTaskIds, taskToSubflow, tasks],
  );

  const validRootTask =
    rootTask != null && graphTasks.some((task) => task.id === rootTask)
      ? rootTask
      : undefined;
  const validDefaultTaskId =
    defaultTaskId != null &&
    graphTasks.some((task) => task.id === defaultTaskId)
      ? defaultTaskId
      : undefined;
  const effectiveRootId =
    validRootTask ?? validDefaultTaskId ?? graphTasks[0]?.id;

  // Lay out over every task, including hidden subflow members, so the main
  // flow keeps its shape and collapsed nodes land where their group starts.
  const layoutPositions = useMemo(
    () =>
      computePositions(activeSubflow ? graphTasks : tasks, effectiveRootId),
    [activeSubflow, effectiveRootId, graphTasks, tasks],
  );

  const entryTaskBySubflow = useMemo(() => {
    const map = new Map<number, number>();
    for (const subflow of subflows) {
      if (!subflow) continue;
      const entryTaskId = getSubflowEntryTaskId(subflow.definition);
      if (entryTaskId != null) map.set(subflow.id, entryTaskId);
    }
    return map;
  }, [subflows]);

  const exitTaskBySubflow = useMemo(() => {
    const map = new Map<number, number>();
    for (const subflow of subflows) {
      if (!subflow) continue;
      const exitTaskId = getSubflowExitTaskId(subflow.definition);
      if (exitTaskId != null) map.set(subflow.id, exitTaskId);
    }
    return map;
  }, [subflows]);

  // A collapsed subflow sits at its entry task's position in the full layout.
  const subflowPositionBySubflow = useMemo(() => {
    const map = new Map<number, XYPosition>();
    for (const subflow of subflows) {
      const entryTaskId = entryTaskBySubflow.get(subflow.id);
      const position =
        entryTaskId != null ? layoutPositions.get(entryTaskId) : undefined;
      if (position) map.set(subflow.id, position);
    }
    return map;
  }, [entryTaskBySubflow, layoutPositions, subflows]);

  const resolveSubflowTargetTaskId = useCallback(
    (nodeId: string) => {
      const subflowId = parseSubflowNodeId(nodeId);
      return subflowId == null
        ? null
        : entryTaskBySubflow.get(subflowId) ?? null;
    },
    [entryTaskBySubflow],
  );

  const resolveSubflowSourceTaskId = useCallback(
    (nodeId: string) => {
      const subflowId = parseSubflowNodeId(nodeId);
      return subflowId == null
        ? null
        : exitTaskBySubflow.get(subflowId) ?? null;
    },
    [exitTaskBySubflow],
  );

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
    resolveSubflowTargetTaskId,
    resolveSubflowSourceTaskId,
  });

  const {
    contextMenu,
    closeContextMenu,
    onNodeContextMenu,
    onEdgeContextMenu,
    onPaneContextMenu,
  } = useTaskFlowContextMenu(flowInstance);

  // The hook returns stable callbacks (useCallback), so reuse them directly.
  const realCreateSubflow = handleCreateSubflow;

  // Graph tasks are memoized because useTaskFlowGraph rebuilds nodes in an
  // effect keyed on this array; a fresh array every render would loop forever.
  const { nodes: taskNodes, onNodesChange, setNodes } = useTaskFlowGraph({
    tasks: graphTasks,
    rootTask,
    effectiveRootId,
    selectedTaskId,
    pendingPositions,
    onTaskDelete: handleDeleteTask,
    positions: layoutPositions,
  });

  const handleOpenSubflow = useCallback((subflowId: number) => {
    setActiveSubflowId(subflowId);
  }, []);

  const subflowNodeSeeds = useMemo(
    () =>
      buildSubflowNodes(
        subflows,
        tasks,
        subflowPositionBySubflow,
        handleOpenSubflow,
        handleDissolveSubflow,
      ),
    [
      subflows,
      tasks,
      subflowPositionBySubflow,
      handleOpenSubflow,
      handleDissolveSubflow,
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

  const handleNodesChange = useCallback<OnNodesChange<CanvasNode>>(
    (changes) => {
      const taskChanges: NodeChange<TaskFlowNode>[] = [];
      const subflowChanges: NodeChange<SubflowNode>[] = [];

      for (const change of changes) {
        const nodeId = "id" in change ? change.id : null;
        if (nodeId != null && parseSubflowNodeId(nodeId) != null) {
          subflowChanges.push(change as NodeChange<SubflowNode>);
        } else {
          taskChanges.push(change as NodeChange<TaskFlowNode>);
        }
      }

      if (taskChanges.length > 0) onNodesChange(taskChanges);
      if (subflowChanges.length > 0) onSubflowNodesChange(subflowChanges);
    },
    [onNodesChange, onSubflowNodesChange],
  );

  const allNodes = useMemo<CanvasNode[]>(
    () =>
      activeSubflow ? taskNodes : [...taskNodes, ...subflowNodes],
    [activeSubflow, subflowNodes, taskNodes],
  );

  // Collapsed subflows re-point boundary edges at the subflow node; inside a
  // subflow we show the member tasks' own edges.
  const allEdges = useMemo(
    () =>
      activeSubflow
        ? buildEdges(graphTasks)
        : buildCollapsedEdges(tasks, taskToSubflow),
    [activeSubflow, graphTasks, taskToSubflow, tasks],
  );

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
      // A subflow's first task is local to its chart; do not overwrite the
      // parent flow's saved default task.
      if (currentSubflowId == null) onDefaultTaskChange?.(taskId);
    },
    [currentSubflowId, onDefaultTaskChange],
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
      if (isSubflowNode(node)) return; // Opened by double-click or its button.
      onSelectTaskId?.(Number(node.id));
    },
    [onSelectTaskId],
  );

  const handleNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: CanvasNode) => {
      const subflowId = parseSubflowNodeId(node.id);
      if (subflowId != null) setActiveSubflowId(subflowId);
    },
    [],
  );

  const handleNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: CanvasNode) => {
      if (isSubflowNode(node)) return;
      const nodeId = Number(node.id);
      const selectedNodes = allNodes.filter(
        (candidate) => candidate.selected && !isSubflowNode(candidate),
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

  // Keyboard/multi-delete can include subflow nodes; dissolving them keeps
  // their member tasks instead of deleting them.
  const handleDeleteCanvasNodes = useCallback(
    ({ nodes, edges }: { nodes: CanvasNode[]; edges: Edge[] }) => {
      const subflowIds = nodes
        .filter(isSubflowNode)
        .map((node) => parseSubflowNodeId(node.id))
        .filter((id): id is number => id != null);

      for (const subflowId of subflowIds) {
        if (currentSubflowId === subflowId) setActiveSubflowId(null);
        handleDissolveSubflow(subflowId);
      }

      const deletableTasks = nodes.filter(
        (node): node is TaskFlowNode => !isSubflowNode(node),
      );
      if (deletableTasks.length > 0) onDelete({ nodes: deletableTasks, edges });
    },
    [currentSubflowId, handleDissolveSubflow, onDelete],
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

  if (tasksLoading || subflowState.loading) {
    return <Spinner />;
  }

  const canEncapsulate =
    currentSubflowId == null &&
    contextMenu?.kind === "nodes" &&
    contextMenu.taskIds.length >= 2;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <TaskFlowToolbar
        tasks={graphTasks}
        effectiveRootId={effectiveRootId}
        onRootChange={handleRootChange}
        onCreateTask={currentSubflowId == null ? handleCreateTask : undefined}
        subflows={subflowOptions}
        activeSubflowId={currentSubflowId}
        onSubflowChange={setActiveSubflowId}
        onDissolveSubflow={
          currentSubflowId != null
            ? () => handleDissolveSubflow(currentSubflowId)
            : undefined
        }
      />
      <TaskFlowCanvas
        nodes={allNodes}
        edges={allEdges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onEdgesDelete={onEdgesDelete}
        onDelete={handleDeleteCanvasNodes}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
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
