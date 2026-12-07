import { useMutation } from "@apollo/client/react";
import {
  CREATE_TASK,
  DELETE_TASK,
  UPDATE_TASK,
  UPDATE_TASKRESULT,
  UPDATE_USER_DECISION_OPTION,
} from "@repo/queries/tasks/task-mutations";
import { TASKS } from "@repo/queries/tasks/task-queries";

/** Shared task mutations for the flow's relationship and CRUD actions. */
export function useTaskMutations() {
  const [createTask] = useMutation(CREATE_TASK, { refetchQueries: [TASKS] });
  const [deleteTask] = useMutation(DELETE_TASK, { refetchQueries: [TASKS] });
  const [updateTask] = useMutation(UPDATE_TASK, { refetchQueries: [TASKS] });
  const [updateTaskResult] = useMutation(UPDATE_TASKRESULT, {
    refetchQueries: [TASKS],
  });
  const [updateUserDecisionOption] = useMutation(UPDATE_USER_DECISION_OPTION, {
    refetchQueries: [TASKS],
  });

  return {
    createTask,
    deleteTask,
    updateTask,
    updateTaskResult,
    updateUserDecisionOption,
  };
}

export type TaskMutations = ReturnType<typeof useTaskMutations>;
