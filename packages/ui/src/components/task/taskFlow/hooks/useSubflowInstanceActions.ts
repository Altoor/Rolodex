import { useCallback } from "react";
import { useMutation } from "@apollo/client/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import {
  SUBFLOWS,
  SUBFLOW_INSTANCES,
} from "@repo/queries/tasks/subflow-queries";
import {
  CREATE_STANDARD_SUBFLOW_INSTANCE,
  CREATE_SUBFLOW_INSTANCE,
  DELETE_SUBFLOW_INSTANCE,
  UPDATE_SUBFLOW_INSTANCE,
} from "@repo/queries/tasks/subflow-mutations";

/** Placement-level mutations for reusable subflow instances. */
export function useSubflowInstanceActions() {
  const [createInstanceMutation] = useMutation(CREATE_SUBFLOW_INSTANCE, {
    refetchQueries: [SUBFLOW_INSTANCES, TASKS],
  });

  const [createStandardInstanceMutation] = useMutation(
    CREATE_STANDARD_SUBFLOW_INSTANCE,
    { refetchQueries: [SUBFLOWS, SUBFLOW_INSTANCES, TASKS] },
  );

  const [deleteInstanceMutation] = useMutation(DELETE_SUBFLOW_INSTANCE, {
    refetchQueries: [SUBFLOW_INSTANCES, TASKS],
  });

  const [updateInstanceMutation] = useMutation(UPDATE_SUBFLOW_INSTANCE, {
    refetchQueries: [SUBFLOW_INSTANCES],
  });

  /** Adds one placement of a template at the given canvas position. */
  const handleAddSubflowInstance = useCallback(
    async (subflowId: number, position: { x: number; y: number }) => {
      const { data } = await createInstanceMutation({
        variables: {
          subflowId,
          positionX: position.x,
          positionY: position.y,
        },
      });
      return data?.createSubflowInstance ?? null;
    },
    [createInstanceMutation],
  );

  const handleRemoveSubflowInstance = useCallback(
    (id: number) => {
      void deleteInstanceMutation({ variables: { id } });
    },
    [deleteInstanceMutation],
  );

  /** Places a catalog standard, restoring its library row if needed. */
  const handleAddStandardSubflow = useCallback(
    async (sourceKey: string, position: { x: number; y: number }) => {
      const { data } = await createStandardInstanceMutation({
        variables: {
          sourceKey,
          positionX: position.x,
          positionY: position.y,
        },
      });
      return data?.createStandardSubflowInstance ?? null;
    },
    [createStandardInstanceMutation],
  );

  const handleUpdateSubflowInstance = useCallback(
    (
      id: number,
      input: { name?: string; positionX?: number; positionY?: number },
    ) => {
      void updateInstanceMutation({ variables: { id, ...input } });
    },
    [updateInstanceMutation],
  );

  return {
    handleAddSubflowInstance,
    handleAddStandardSubflow,
    handleRemoveSubflowInstance,
    handleUpdateSubflowInstance,
  };
}
