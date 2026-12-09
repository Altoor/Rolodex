import { useCallback } from "react";
import type { Edge, XYPosition } from "@xyflow/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { TaskType } from "@repo/queries/__generated__/graphql";
import type { FlowTask, TaskFlowNode } from "../taskFlowTypes";
import { toNestedTask } from "../services/taskSnapshot";
import type { TaskMutations } from "./useTaskMutations";

interface UseTaskCrudActionsArgs {
  tasks: FlowTask[];
  pendingPositions: { current: Map<number, XYPosition> };
  onSelectTaskId?: (id: number | undefined) => void;
  mutations: TaskMutations;
}

/** Task create/rename/delete callbacks for the flow canvas. */
export function useTaskCrudActions({
  tasks,
  pendingPositions,
  onSelectTaskId,
  mutations,
}: UseTaskCrudActionsArgs) {
  const { createTask, deleteTask, updateTask } = mutations;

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
    addTaskAtPosition,
    onDelete,
  };
}
