import { useMemo } from "react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import type { FlowTask } from "../taskFlowTypes";
import {
  setResultTaskIdInCache,
  setTaskFieldInCache,
  setTaskToolConfigInCache,
} from "../services/cache";
import type { RelationshipWriter } from "../services/flowRelationships";
import { setSwitchTarget as updateSwitchConfig } from "../services/switch-config";
import type { TaskMutations } from "./useTaskMutations";

/** Writes a flow relationship to the correct task/result/option field. */
export function useTaskRelationshipWriter(
  tasks: FlowTask[],
  {
    updateTask,
    updateTaskResult,
    updateUserDecisionOption,
  }: TaskMutations,
) {
  return useMemo<RelationshipWriter>(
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
}
