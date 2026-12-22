"use client";

import { useQuery } from "@apollo/client/react";
import type {
  Edge,
  NodeTypes,
  ReactFlowInstance,
  XYPosition,
} from "@xyflow/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import type { GetTasksQuery } from "@repo/queries/__generated__/graphql";
import { Spinner } from "#components/ui/spinner";
import { useCallback, useMemo, useRef, useState } from "react";
import TaskFlowNodeView from "./taskFlowNode";
import SubflowNodeView from "./components/SubflowNodeView";
import SubflowBoundaryNodeView from "./components/SubflowBoundaryNodeView";
import type { FlowTask, TaskFlowProps } from "./taskFlowTypes";
import TaskFlowCanvas from "./components/taskFlowCanvas";
import TaskFlowHelpText from "./components/taskFlowHelpText";
import TaskFlowRunControls from "./components/taskFlowRunControls";
import { TaskFlowTransferStatus } from "./components/taskFlowTransferStatus";
import { useSubflowDefinitionActions } from "./hooks/useSubflowDefinitionActions";
import { useSubflowState } from "./hooks/useSubflowState";
import { useTaskFlowActions } from "./hooks/useTaskFlowActions";
import { useTaskFlowCanvasEvents } from "./hooks/useTaskFlowCanvasEvents";
import { useTaskFlowContextActions } from "./hooks/useTaskFlowContextActions";
import { useTaskFlowContextMenu } from "./hooks/useTaskFlowContextMenu";
import { useTaskFlowGraph } from "./hooks/useTaskFlowGraph";
import { useTaskFlowModel } from "./hooks/useTaskFlowModel";
import { useTaskFlowNodeSets } from "./hooks/useTaskFlowNodeSets";
import { useTaskTransfer } from "./hooks/useTaskTransfer";
import type { CanvasNode } from "./subflowTypes";

const nodeTypes: NodeTypes = {
  taskFlow: TaskFlowNodeView,
  subflow: SubflowNodeView,
  subflowBoundary: SubflowBoundaryNodeView,
};

// Stable empty selection so hook arguments keep their identity across renders.
const EMPTY_SELECTED_TASK_IDS: Set<number> = new Set();

type QueryTask = NonNullable<GetTasksQuery["tasks"]>[number];
type IdTask = QueryTask & { id: number };

/**
 * Task-flow container. Queries tasks and subflows, composes the model,
 * action, node-set, transfer, and interaction hooks, then renders the toolbar,
 * canvas, transfer status, and help text.
 */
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
  const flowInstance = useRef<ReactFlowInstance<CanvasNode, Edge> | null>(null);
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
    standards,
    instances,
    handleCreateSubflow,
    handleUpdateSubflow,
    handleRenameSubflow,
    handleDeleteSubflow,
    handleDissolveSubflow,
    handleAddSubflowInstance,
    handleAddStandardSubflow,
    handleRemoveSubflowInstance,
    handleUpdateSubflowInstance,
    handleForkSubflow,
  } = subflowState;

  const {
    taskToSubflow,
    activeSubflow,
    currentSubflowId,
    subflowOptions,
    subflowChoices,
    placedSubflowIds,
    graphTasks,
    effectiveRootId,
    layoutPositions,
    entryTaskBySubflow,
    exitsBySubflow,
    subflowPositionBySubflow,
    resolveSubflowTargetTaskId,
    resolveSubflowExit,
  } = useTaskFlowModel({
    tasks,
    subflows,
    standards,
    instances,
    activeSubflowId,
    rootTask,
    defaultTaskId,
  });

  const {
    handleDeleteTask,
    handleDeleteTasks,
    handleRenameTask,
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
    resolveSubflowExit,
  });

  const {
    contextMenu,
    closeContextMenu,
    onNodeContextMenu,
    onEdgeContextMenu,
    onPaneContextMenu,
  } = useTaskFlowContextMenu(flowInstance);

  // Graph tasks are memoized because useTaskFlowGraph rebuilds nodes in an
  // effect keyed on this array; a fresh array every render would loop forever.
  const {
    nodes: taskNodes,
    onNodesChange,
    setNodes,
  } = useTaskFlowGraph({
    tasks: graphTasks,
    rootTask,
    effectiveRootId,
    selectedTaskId,
    pendingPositions,
    onTaskDelete: handleDeleteTask,
    onTaskRename: handleRenameTask,
    positions: layoutPositions,
  });

  const handleOpenSubflow = useCallback((subflowId: number) => {
    setActiveSubflowId(subflowId);
  }, []);

  const {
    addCreatedTaskToSubflow,
    handleRenameEntry,
    handleRenameExit,
    handleDeleteExit,
    handleAddExit,
    handleForkActiveSubflow,
    handleRenameActiveSubflow,
    handleConnect,
  } = useSubflowDefinitionActions({
    activeSubflow,
    currentSubflowId,
    handleUpdateSubflow,
    handleRenameSubflow,
    handleForkSubflow,
    closeContextMenu,
    onConnect,
    setActiveSubflowId,
  });

  const {
    nodes: allNodes,
    edges: allEdges,
    handleNodesChange,
  } = useTaskFlowNodeSets({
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
  });

  // Place pasted tasks at the click position.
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
  } = useTaskTransfer({
    onTasksImported: handlePastedTasks,
    subflowId: currentSubflowId,
  });

  // The toolbar's "New Task" button has no click position. Create the node in
  // the middle of the visible canvas so it lands inside the chart instead of
  // the unreachable grid below it.
  const getDefaultTaskPosition = useCallback((): XYPosition | undefined => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const instance = flowInstance.current;
    if (!rect || !instance) return undefined;
    return instance.screenToFlowPosition({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  }, []);

  const {
    handleInsertOnEdge,
    handleDeleteEdge,
    handleAddAtPosition,
    handleAddInputAtPosition,
    handleCreateTaskInContext,
    handleCopyTasks,
    handleExportTasks,
    handleDeleteTasksFromMenu,
    handlePasteAtPosition,
    handleEncapsulateIntoSubflow,
    handleAddSubflowAtPosition,
    addingSubflow,
    addSubflowError,
  } = useTaskFlowContextActions({
    tasks,
    insertTaskOnEdge,
    addTaskAtPosition,
    handleCreateTask,
    handleDeleteTasks,
    createSubflow: handleCreateSubflow,
    copyTasks,
    exportTaskFile,
    pasteTasks,
    handleAddSubflowInstance,
    handleAddStandardSubflow,
    closeContextMenu,
    onEdgesDelete,
    addCreatedTaskToSubflow,
    getDefaultTaskPosition,
  });

  const {
    onNodeClick,
    handleNodeDoubleClick,
    handleNodeDragStop,
    handleNodeContextMenu,
    handleSelectionContextMenu,
    handleDeleteCanvasNodes,
    handleEdgesDelete,
  } = useTaskFlowCanvasEvents({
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
  });

  const handleRootChange = useCallback(
    (taskId: number) => {
      setRootTask(taskId);
      // A subflow's first task is local to its chart; do not overwrite the
      // parent flow's saved default task.
      if (currentSubflowId == null) onDefaultTaskChange?.(taskId);
    },
    [currentSubflowId, onDefaultTaskChange],
  );

  if (tasksLoading || subflowState.loading) {
    return <Spinner />;
  }

  const canEncapsulate =
    currentSubflowId == null &&
    contextMenu?.kind === "nodes" &&
    contextMenu.taskIds.length >= 2;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <TaskFlowRunControls
        tasks={graphTasks}
        effectiveRootId={effectiveRootId}
        onRootChange={handleRootChange}
        onCreateTask={handleCreateTaskInContext}
        subflows={subflowOptions}
        activeSubflowId={currentSubflowId}
        activeSubflowName={activeSubflow?.name}
        onSubflowChange={setActiveSubflowId}
        onRenameSubflow={
          currentSubflowId != null ? handleRenameActiveSubflow : undefined
        }
        onDissolveSubflow={
          currentSubflowId != null
            ? () => {
                if (handleDissolveSubflow(currentSubflowId)) {
                  setActiveSubflowId(null);
                }
              }
            : undefined
        }
        onForkSubflow={
          activeSubflow?.sourceKey != null ? handleForkActiveSubflow : undefined
        }
        onSubflowImported={setActiveSubflowId}
      />
      <TaskFlowCanvas
        nodes={allNodes}
        edges={allEdges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onReconnect={onReconnect}
        onEdgesDelete={handleEdgesDelete}
        onDelete={handleDeleteCanvasNodes}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onNodeContextMenu={handleNodeContextMenu}
        onSelectionContextMenu={handleSelectionContextMenu}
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
        onAddInput={handleAddInputAtPosition}
        onCopyTasks={handleCopyTasks}
        onExportTasks={handleExportTasks}
        onDeleteTasks={handleDeleteTasksFromMenu}
        onPasteTasks={handlePasteAtPosition}
        onEncapsulateIntoSubflow={
          canEncapsulate ? handleEncapsulateIntoSubflow : undefined
        }
        canEncapsulate={canEncapsulate}
        allowPaste={currentSubflowId == null}
        onAddExit={currentSubflowId != null ? handleAddExit : undefined}
        subflowChoices={currentSubflowId == null ? subflowChoices : undefined}
        onAddSubflow={
          currentSubflowId == null ? handleAddSubflowAtPosition : undefined
        }
      />
      <TaskFlowTransferStatus
        exporting={exporting}
        importing={importing}
        busy={addingSubflow}
        busyLabel="Adding subflow…"
        error={error ?? addSubflowError}
        notice={notice}
      />
      <TaskFlowHelpText />
    </div>
  );
};

export default TaskFlow;
