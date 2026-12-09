import { useCallback, useMemo } from "react";
import type { FlowTask } from "../taskFlowTypes";
import {
  getTaskSubflowId as findTaskSubflowId,
  partitionSelectedTasks,
  topLevelTasks as selectTopLevelTasks,
} from "../services/subflowMembership";
import { useSubflowData } from "./useSubflowData";
import { useSubflowInstanceActions } from "./useSubflowInstanceActions";
import { useSubflowTemplateActions } from "./useSubflowTemplateActions";

interface UseSubflowStateArgs {
  tasks: FlowTask[];
  selectedTaskIds: Set<number>;
}

/**
 * Subflow state for the task-flow canvas. Composes the library/placement
 * queries, pure membership helpers, and the template/instance mutations.
 */
export function useSubflowState({
  tasks,
  selectedTaskIds,
}: UseSubflowStateArgs) {
  const { subflows, standards, instances, loading } = useSubflowData();
  const templateActions = useSubflowTemplateActions({ tasks });
  const instanceActions = useSubflowInstanceActions();

  const getTaskSubflowId = useCallback(
    (taskId: number) => findTaskSubflowId(subflows, taskId),
    [subflows],
  );

  const topLevelTasks = useMemo(
    () => selectTopLevelTasks(subflows, tasks),
    [subflows, tasks],
  );

  const selectedTasksInSubflows = useMemo(
    () => partitionSelectedTasks(selectedTaskIds, getTaskSubflowId),
    [selectedTaskIds, getTaskSubflowId],
  );

  return {
    subflows,
    standards,
    instances,
    loading,
    topLevelTasks,
    getTaskSubflowId,
    selectedTasksInSubflows,
    ...templateActions,
    ...instanceActions,
  };
}
