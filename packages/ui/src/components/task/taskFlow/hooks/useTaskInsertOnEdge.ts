import { useCallback } from "react";
import type { Edge } from "@xyflow/react";
import { TaskType } from "@repo/queries/__generated__/graphql";
import type { FlowTask } from "../taskFlowTypes";
import { parseSourceHandle } from "../services/connection";
import { setSwitchTarget as updateSwitchConfig } from "../services/switch-config";
import { toNestedTask } from "../services/taskSnapshot";
import type { TaskMutations } from "./useTaskMutations";

interface UseInsertTaskOnEdgeArgs {
  tasks: FlowTask[];
  mutations: TaskMutations;
  onSelectTaskId?: (id: number | undefined) => void;
}

/** Creates a task in the middle of an existing edge and rewires the source. */
export function useInsertTaskOnEdge({
  tasks,
  mutations,
  onSelectTaskId,
}: UseInsertTaskOnEdgeArgs) {
  const {
    createTask,
    deleteTask,
    updateTask,
    updateTaskResult,
    updateUserDecisionOption,
  } = mutations;

  // Insert a task into an existing edge: source -> new task -> target. The
  // new task chains to the original target through its fallback link.
  return useCallback(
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
}
