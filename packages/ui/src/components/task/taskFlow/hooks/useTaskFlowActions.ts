import { useCallback, useMemo } from "react";
import { useMutation } from "@apollo/client/react";
import type { Connection, Edge, XYPosition } from "@xyflow/react";
import {
  CREATE_TASK,
  DELETE_TASK,
  UPDATE_TASK,
  UPDATE_TASKRESULT,
  UPDATE_USER_DECISION_OPTION,
} from "@repo/queries/tasks/task-mutations";
import { TASKS } from "@repo/queries/tasks/task-queries";
import {
  TaskType,
  type CreateTaskMutation,
} from "@repo/queries/__generated__/graphql";
import type { FlowTask, TaskFlowNode } from "../taskFlowTypes";
import type { SubflowNestedTask } from "../subflowTypes";
import {
  setResultTaskIdInCache,
  setTaskFieldInCache,
  setTaskToolConfigInCache,
} from "../services/cache";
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
import { setSwitchTarget as updateSwitchConfig } from "../services/switch-config";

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

/**
 * Converts a freshly-created task into the snapshot stored inside a subflow
 * definition, so a task created inside a subflow becomes a member immediately.
 */
function toNestedTask(
  created: NonNullable<CreateTaskMutation["createTask"]>,
  fallbackTaskId: number | null,
): SubflowNestedTask | null {
  if (created.id == null) return null;
  return {
    id: created.id,
    name: created.name ?? "Untitled task",
    type: created.type ?? "decision",
    decisionId: created.decision?.id ?? null,
    fallbackTaskId,
    toolKey: created.toolKey ?? null,
    toolConfig: created.toolConfig ?? null,
    toolOutputType: created.toolOutputType ?? "normal",
    onTrueTaskId: created.onTrueTaskId ?? null,
    onFalseTaskId: created.onFalseTaskId ?? null,
    joinTaskId: created.joinTaskId ?? null,
    model: created.model ?? null,
    decisionModel: created.decisionModel ?? null,
    decisionStateConfig: created.decisionStateConfig ?? null,
    forceUserDecideIfNoMatch: created.forceUserDecideIfNoMatch ?? false,
    canRunInParallel: created.canRunInParallel ?? false,
    prioritize: created.prioritize ?? false,
    userDecisionType: created.userDecisionType ?? "buttons",
    userDecisionConfig: created.userDecisionConfig ?? null,
    taskResults: [],
    userDecisionOptions: (created.userDecisionOptions ?? [])
      .filter(
        (
          option,
        ): option is typeof option & { id: number } => option.id != null,
      )
      .map((option) => ({
        id: option.id,
        label: option.label ?? null,
        resultTaskId: option.resultTaskId ?? null,
      })),
  };
}

/** Owns the flow's mutations and the callbacks that map gestures to them. */
export function useTaskFlowActions({
  tasks,
  pendingPositions,
  onSelectTaskId,
  resolveSubflowTargetTaskId,
  resolveSubflowExit,
}: UseTaskFlowActionsArgs) {
  const [createTask] = useMutation(CREATE_TASK, { refetchQueries: [TASKS] });
  const [deleteTask] = useMutation(DELETE_TASK, { refetchQueries: [TASKS] });
  const [updateTask] = useMutation(UPDATE_TASK, { refetchQueries: [TASKS] });
  const [updateTaskResult] = useMutation(UPDATE_TASKRESULT, {
    refetchQueries: [TASKS],
  });
  const [updateUserDecisionOption] = useMutation(UPDATE_USER_DECISION_OPTION, {
    refetchQueries: [TASKS],
  });

  const writer = useMemo<RelationshipWriter>(
    () => ({
      setTaskField: (taskId, field, targetTaskId) => {
        void updateTask({
          variables: { id: taskId, [field]: targetTaskId },
          update: (cache) =>
            setTaskFieldInCache(cache, taskId, field, targetTaskId),
        });
      },
      setTaskResult: (resultId, targetTaskId) => {
        void updateTaskResult({
          variables: { id: resultId, resultTaskId: targetTaskId },
          update: (cache) =>
            setResultTaskIdInCache(cache, resultId, targetTaskId),
        });
      },
      setUserDecisionOption: (optionId, resultTaskId) => {
        void updateUserDecisionOption({
          variables: { id: optionId, resultTaskId },
          refetchQueries: [TASKS],
        });
      },
      setSwitchTarget: (taskId, caseId, targetTaskId) => {
        const task = tasks.find((candidate) => candidate.id === taskId);
        if (!task) return;

        const toolConfig = updateSwitchConfig(
          task.toolConfig,
          caseId,
          targetTaskId,
        );
        void updateTask({
          variables: { id: taskId, toolConfig },
          update: (cache) =>
            setTaskToolConfigInCache(cache, taskId, toolConfig),
        });
      },
    }),
    [tasks, updateTask, updateTaskResult, updateUserDecisionOption],
  );

  // Deleting nodes deletes the underlying tasks (and, on the backend, all of
  // their TaskResults). A multi-selection only asks for confirmation once.
  const handleDeleteTasks = useCallback(
    (taskIds: number[]) => {
      const uniqueIds = [
        ...new Set(taskIds.filter((taskId) => Number.isFinite(taskId))),
      ];
      if (uniqueIds.length === 0) return;

      const message =
        uniqueIds.length === 1
          ? "Delete this task? This cannot be undone."
          : `Delete ${uniqueIds.length} tasks? This cannot be undone.`;

      if (typeof window !== "undefined" && !window.confirm(message)) {
        return;
      }

      // Delete one at a time so cross-references are cleared in a stable
      // order, then refresh the list once at the end.
      void (async () => {
        for (const [index, id] of uniqueIds.entries()) {
          await deleteTask({
            variables: { id },
            refetchQueries: index === uniqueIds.length - 1 ? [TASKS] : [],
          });
        }
      })();
    },
    [deleteTask],
  );

  const handleDeleteTask = useCallback(
    (taskId: number) => handleDeleteTasks([taskId]),
    [handleDeleteTasks],
  );

  const handleRenameTask = useCallback(
    (taskId: number, name: string) => {
      const next = name.trim();
      if (next.length === 0) return;
      void updateTask({ variables: { id: taskId, name: next } });
    },
    [updateTask],
  );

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
    [
      resolveSubflowExit,
      resolveSubflowTargetTaskId,
      writer,
    ],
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

  // Keyboard delete (Delete/Backspace on selected nodes) also removes the
  // underlying tasks.
  const onDelete = useCallback(
    ({ nodes }: { nodes: TaskFlowNode[]; edges: Edge[] }) => {
      handleDeleteTasks(nodes.map((node) => Number(node.id)));
    },
    [handleDeleteTasks],
  );

  // Creating a new task directly from the flow; it shows up as a new node.
  const handleCreateTask = useCallback(async () => {
    const { data } = await createTask({
      variables: {
        name: `New Task ${tasks.length + 1}`,
        type: "decision" as TaskType,
      },
    });
    return data?.createTask ? toNestedTask(data.createTask, null) : null;
  }, [createTask, tasks.length]);

  // Insert a task into an existing edge: source -> new task -> target. The
  // new task chains to the original target through its fallback link.
  const insertTaskOnEdge = useCallback(
    async (edge: Edge) => {
      const sourceTaskId = Number(edge.source);
      const targetTaskId = Number(edge.target);
      if (!Number.isFinite(sourceTaskId) || !Number.isFinite(targetTaskId)) {
        return null;
      }

      const { data } = await createTask({
        variables: {
          name: `New Task ${tasks.length + 1}`,
          type: "decision" as TaskType,
          fallbackTaskId: targetTaskId,
          // This placeholder continues through its fallback edge until it has
          // results; a no-match user choice would ignore that edge.
          forceUserDecideIfNoMatch: false,
        },
      });
      const createdTask = data?.createTask ?? null;
      const newTaskId = createdTask?.id;
      if (createdTask == null || newTaskId == null) return null;

      try {
        const sourceHandle = parseSourceHandle(edge.sourceHandle);
        if (!sourceHandle) {
          await deleteTask({ variables: { id: newTaskId } });
          return null;
        }

        if (sourceHandle.kind === "switchTarget") {
          await updateTask({
            variables: {
              id: sourceTaskId,
              toolConfig: updateSwitchConfig(
                tasks.find((task) => task.id === sourceTaskId)?.toolConfig,
                sourceHandle.caseId,
                newTaskId,
              ),
            },
          });
        } else if (sourceHandle.kind === "taskField") {
          await updateTask({
            variables: { id: sourceTaskId, [sourceHandle.field]: newTaskId },
          });
        } else if (sourceHandle.kind === "userDecisionOption") {
          await updateUserDecisionOption({
            variables: { id: sourceHandle.optionId, resultTaskId: newTaskId },
          });
        } else {
          await updateTaskResult({
            variables: { id: sourceHandle.resultId, resultTaskId: newTaskId },
          });
        }
      } catch {
        // Avoid leaving an orphaned task if rewiring the source fails.
        await deleteTask({ variables: { id: newTaskId } });
        return null;
      }

      onSelectTaskId?.(newTaskId);
      return toNestedTask(createdTask, targetTaskId);
    },
    [
      createTask,
      deleteTask,
      onSelectTaskId,
      tasks,
      updateTask,
      updateTaskResult,
      updateUserDecisionOption,
    ],
  );

  // Create a task at a specific canvas position (right-click empty space).
  const addTaskAtPosition = useCallback(
    async (
      position: XYPosition,
      options: { type?: TaskType; name?: string } = {},
    ) => {
      const { data } = await createTask({
        variables: {
          name: options.name ?? `New Task ${tasks.length + 1}`,
          type: (options.type ?? "decision") as TaskType,
        },
      });
      const createdTask = data?.createTask ?? null;
      if (createdTask?.id == null) return null;

      pendingPositions.current.set(createdTask.id, position);
      onSelectTaskId?.(createdTask.id);
      return toNestedTask(createdTask, null);
    },
    [createTask, onSelectTaskId, pendingPositions, tasks.length],
  );

  return {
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
  };
}
