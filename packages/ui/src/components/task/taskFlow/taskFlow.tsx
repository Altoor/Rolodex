"use client";

import { useQuery } from "@apollo/client/react";
import {
  useNodesState,
  type Connection,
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
import SubflowBoundaryNodeView from "./components/SubflowBoundaryNodeView";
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
import { buildSubflowNodes } from "./services/subflowNodes";
import { buildEdges } from "./services/edges";
import { computePositions } from "./services/layout";
import {
  buildBoundaryEdges,
  buildInstanceEdges,
  buildSubflowBoundaryNodes,
  buildSubflowInstanceNodes,
  buildTaskToSubflowMap,
  getSubflowEntryTaskId,
  getSubflowExits,
  parseSubflowInstanceNodeId,
  parseSubflowNodeId,
  resolveSubflowExit as findSubflowExit,
} from "./services/subflowGraph";
import {
  isBoundaryNode,
  isSubflowNode,
  isTopLevelNode,
  parseSubflowBoundaryNodeId,
  parseSubflowExitHandle,
  type CanvasNode,
  type SubflowBoundaryNode,
  type SubflowChoice,
  type SubflowDefinition,
  type SubflowExit,
  type SubflowNestedTask,
  type SubflowNode,
} from "./subflowTypes";

const nodeTypes: NodeTypes = {
  taskFlow: TaskFlowNodeView,
  subflow: SubflowNodeView,
  subflowBoundary: SubflowBoundaryNodeView,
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

  /**
   * Options for "Add subflow": every library row plus catalog standards whose
   * library copy was deleted, so a standard can always be placed again.
   */
  const subflowChoices = useMemo<SubflowChoice[]>(() => {
    const byKey = new Map<string, SubflowChoice>();
    for (const subflow of subflows) {
      const sourceKey = subflow.sourceKey ?? undefined;
      const key = sourceKey ?? subflow.key;
      byKey.set(key, {
        key,
        name: subflow.name,
        subflowId: subflow.id,
        ...(sourceKey != null ? { sourceKey } : {}),
      });
    }
    for (const standard of standards) {
      if (byKey.has(standard.key)) continue;
      byKey.set(standard.key, {
        key: standard.key,
        name: standard.name,
        sourceKey: standard.key,
      });
    }
    return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [standards, subflows]);

  // A subflow can disappear (deleted elsewhere); treat a stale id as the
  // main flow instead of resetting state from an effect.
  const currentSubflowId = activeSubflow?.id ?? null;

  const memberTaskIds = useMemo(() => {
    const ids = new Set<number>();
    for (const task of activeSubflow?.definition?.tasks ?? []) {
      ids.add(task.id);
    }
    return ids;
  }, [activeSubflow]);

  // Subflows with placements are drawn per instance, not as one node.
  const placedSubflowIds = useMemo(() => {
    const ids = new Set<number>();
    for (const instance of instances) ids.add(instance.subflowId);
    return ids;
  }, [instances]);

  // Boundary rows are routing placeholders and must never look like tasks.
  const boundaryIds = useMemo(() => {
    const ids = new Set<number>();
    for (const instance of instances) {
      ids.add(instance.entryTaskId);
      for (const exit of instance.exits ?? []) ids.add(exit.exitTaskId);
    }
    return ids;
  }, [instances]);

  // In the main flow, member tasks are hidden behind their subflow node.
  // Inside a subflow, only its member tasks are shown.
  const graphTasks = useMemo(
    () =>
      activeSubflow
        ? tasks.filter(
            (task) =>
              memberTaskIds.has(task.id) && !boundaryIds.has(task.id),
          )
        : tasks.filter(
            (task) =>
              !taskToSubflow.has(task.id) && !boundaryIds.has(task.id),
          ),
    [activeSubflow, boundaryIds, memberTaskIds, taskToSubflow, tasks],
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

  const exitsBySubflow = useMemo(() => {
    const map = new Map<number, SubflowExit[]>();
    for (const subflow of subflows) {
      map.set(subflow.id, getSubflowExits(subflow.definition));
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
      const instanceId = parseSubflowInstanceNodeId(nodeId);
      if (instanceId != null) {
        const instance = instances.find(
          (candidate) => candidate.id === instanceId,
        );
        return instance?.entryTaskId ?? null;
      }
      const subflowId = parseSubflowNodeId(nodeId);
      return subflowId == null
        ? null
        : entryTaskBySubflow.get(subflowId) ?? null;
    },
    [entryTaskBySubflow, instances],
  );

  const resolveSubflowExit = useCallback(
    (nodeId: string, sourceHandle: string | null | undefined) => {
      const instanceId = parseSubflowInstanceNodeId(nodeId);
      if (instanceId != null) {
        const instance = instances.find(
          (candidate) => candidate.id === instanceId,
        );
        const exitId = parseSubflowExitHandle(sourceHandle);
        const exit = instance?.exits.find((candidate) => candidate.id === exitId);
        if (!exit) return null;
        // Wire the per-instance exit boundary, not the shared template task.
        return { taskId: exit.exitTaskId, sourceHandle: null };
      }

      const subflowId = parseSubflowNodeId(nodeId);
      if (subflowId == null) return null;
      const definition = subflows.find(
        (subflow) => subflow.id === subflowId,
      )?.definition;
      const exit = findSubflowExit(definition, parseSubflowExitHandle(sourceHandle));
      if (!exit || exit.sourceTaskId == null) return null;
      return { taskId: exit.sourceTaskId, sourceHandle: exit.sourceHandle ?? null };
    },
    [instances, subflows],
  );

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
    onTaskRename: handleRenameTask,
    positions: layoutPositions,
  });

  const handleOpenSubflow = useCallback((subflowId: number) => {
    setActiveSubflowId(subflowId);
  }, []);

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

  /** Persists a change to the currently-open subflow's definition snapshot. */
  const updateActiveDefinition = useCallback(
    (updater: (definition: SubflowDefinition) => SubflowDefinition) => {
      if (!activeSubflow?.definition) return;
      handleUpdateSubflow(activeSubflow.id, {
        definition: updater(activeSubflow.definition),
      });
    },
    [activeSubflow, handleUpdateSubflow],
  );

  /**
   * A task created while viewing a subflow belongs to it: append its snapshot
   * to the definition so it stays visible instead of disappearing on refetch.
   */
  const addCreatedTaskToSubflow = useCallback(
    (created: SubflowNestedTask | null) => {
      if (!created || currentSubflowId == null) return;
      updateActiveDefinition((definition) => {
        if (definition.tasks.some((task) => task.id === created.id)) {
          return definition;
        }
        return { ...definition, tasks: [...definition.tasks, created] };
      });
    },
    [currentSubflowId, updateActiveDefinition],
  );

  const handleRenameEntry = useCallback(
    (name: string) => {
      const next = name.trim();
      if (next.length === 0) return;
      updateActiveDefinition((definition) => ({
        ...definition,
        entryName: next,
      }));
    },
    [updateActiveDefinition],
  );

  const handleRenameExit = useCallback(
    (exitId: string, name: string) => {
      const next = name.trim();
      if (next.length === 0) return;
      updateActiveDefinition((definition) => ({
        ...definition,
        exits: getSubflowExits(definition).map((exit) =>
          exit.id === exitId ? { ...exit, name: next } : exit,
        ),
      }));
    },
    [updateActiveDefinition],
  );

  const handleDeleteExit = useCallback(
    (exitId: string) => {
      updateActiveDefinition((definition) => ({
        ...definition,
        exits: getSubflowExits(definition).filter(
          (exit) => exit.id !== exitId,
        ),
      }));
    },
    [updateActiveDefinition],
  );

  const handleAddExit = useCallback(() => {
    closeContextMenu();
    updateActiveDefinition((definition) => {
      const exits = getSubflowExits(definition);
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? `exit-${crypto.randomUUID()}`
          : `exit-${Date.now().toString(36)}`;
      return {
        ...definition,
        exits: [
          ...exits,
          {
            id,
            name: `Exit ${exits.length + 1}`,
            sourceTaskId: null,
            sourceHandle: null,
          },
        ],
      };
    });
  }, [closeContextMenu, updateActiveDefinition]);

  /** Places one instance of a template at the right-clicked canvas point. */
  /** Places a selected library/catalog entry at the right-clicked point. */
  const handleAddSubflowAtPosition = useCallback(
    (choice: SubflowChoice, position: XYPosition) => {
      closeContextMenu();
      if (choice.subflowId != null) {
        void handleAddSubflowInstance(choice.subflowId, position);
        return;
      }
      if (choice.sourceKey != null) {
        void handleAddStandardSubflow(choice.sourceKey, position);
      }
    },
    [
      closeContextMenu,
      handleAddStandardSubflow,
      handleAddSubflowInstance,
    ],
  );

  /** Forks the active standard into an independent, editable copy. */
  const handleForkActiveSubflow = useCallback(async () => {
    if (!activeSubflow) return;
    const name =
      typeof window !== "undefined"
        ? window.prompt(
            "Name for the new independent subflow:",
            `${activeSubflow.name} (copy)`,
          )
        : null;
    if (name == null) return;
    const created = await handleForkSubflow(activeSubflow.id, name);
    if (created?.id != null) setActiveSubflowId(created.id);
  }, [activeSubflow, handleForkSubflow]);

  // Boundary wiring inside a subflow is stored on the definition rather than
  // on the parent tasks: enter -> task sets the entry, task -> exit sets the
  // exit's source.
  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!activeSubflow) {
        onConnect(connection);
        return;
      }

      const sourceBoundary = parseSubflowBoundaryNodeId(connection.source);
      const targetBoundary = parseSubflowBoundaryNodeId(connection.target);

      if (sourceBoundary == null && targetBoundary == null) {
        onConnect(connection);
        return;
      }

      if (sourceBoundary?.key === "enter" && targetBoundary == null) {
        const targetTaskId = Number(connection.target);
        if (!Number.isFinite(targetTaskId)) return;
        updateActiveDefinition((definition) => ({
          ...definition,
          entryTaskId: targetTaskId,
        }));
        return;
      }

      if (targetBoundary != null && sourceBoundary == null) {
        const sourceTaskId = Number(connection.source);
        if (!Number.isFinite(sourceTaskId)) return;
        const exitId = targetBoundary.key;
        updateActiveDefinition((definition) => ({
          ...definition,
          exits: getSubflowExits(definition).map((exit) =>
            exit.id === exitId
              ? {
                  ...exit,
                  sourceTaskId,
                  sourceHandle: connection.sourceHandle ?? null,
                }
              : exit,
          ),
        }));
      }
    },
    [activeSubflow, onConnect, updateActiveDefinition],
  );

  const handleRenameActiveSubflow = useCallback(() => {
    if (!activeSubflow || typeof window === "undefined") return;
    const next = window.prompt("Rename subflow:", activeSubflow.name);
    if (next != null) handleRenameSubflow(activeSubflow.id, next);
  }, [activeSubflow, handleRenameSubflow]);

  const handleEdgesDelete = useCallback(
    (edges: Edge[]) => {
      // Boundary edges are derived; deleting them would silently do nothing.
      onEdgesDelete(edges.filter((edge) => !edge.id.startsWith("boundary-")));
    },
    [onEdgesDelete],
  );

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

  const allNodes = useMemo<CanvasNode[]>(
    () =>
      activeSubflow
        ? [...taskNodes, ...boundaryNodes]
        : [...taskNodes, ...subflowNodes],
    [activeSubflow, boundaryNodes, subflowNodes, taskNodes],
  );

  // Collapsed subflows re-point boundary edges at the subflow node; inside a
  // subflow we show member edges plus the enter/exit boundary edges.
  const allEdges = useMemo(
    () =>
      activeSubflow
        ? [
            ...buildEdges(graphTasks),
            ...buildBoundaryEdges(
              activeSubflow.id,
              activeSubflow.definition,
              entryTaskBySubflow.get(activeSubflow.id) ?? null,
              getSubflowExits(activeSubflow.definition),
            ),
          ]
        : buildInstanceEdges(
            tasks,
            taskToSubflow,
            exitsBySubflow,
            instances,
          ),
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
  } = useTaskTransfer({
    onTasksImported: handlePastedTasks,
    subflowId: currentSubflowId,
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

  const handleInsertOnEdge = useCallback(
    async (edge: Edge) => {
      closeContextMenu();
      const created = await insertTaskOnEdge(edge);
      addCreatedTaskToSubflow(created);
    },
    [addCreatedTaskToSubflow, closeContextMenu, insertTaskOnEdge],
  );

  const handleDeleteEdge = useCallback(
    (edge: Edge) => {
      closeContextMenu();
      onEdgesDelete([edge]);
    },
    [closeContextMenu, onEdgesDelete],
  );

  const handleAddAtPosition = useCallback(
    async (position: XYPosition) => {
      closeContextMenu();
      const created = await addTaskAtPosition(position);
      addCreatedTaskToSubflow(created);
    },
    [addCreatedTaskToSubflow, addTaskAtPosition, closeContextMenu],
  );

  const handleAddInputAtPosition = useCallback(
    async (position: XYPosition) => {
      closeContextMenu();
      const created = await addTaskAtPosition(position, {
        type: "input",
        name: `Input ${tasks.length + 1}`,
      });
      addCreatedTaskToSubflow(created);
    },
    [
      addCreatedTaskToSubflow,
      addTaskAtPosition,
      closeContextMenu,
      tasks.length,
    ],
  );

  const handleCreateTaskInContext = useCallback(async () => {
    const created = await handleCreateTask();
    addCreatedTaskToSubflow(created);
  }, [addCreatedTaskToSubflow, handleCreateTask]);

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
    [instances],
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
          activeSubflow?.sourceKey != null
            ? handleForkActiveSubflow
            : undefined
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
