import { useCallback } from "react";
import { useMutation } from "@apollo/client/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import {
  SUBFLOWS,
  SUBFLOW_INSTANCES,
} from "@repo/queries/tasks/subflow-queries";
import {
  CLONE_SUBFLOW,
  CREATE_SUBFLOW,
  DELETE_SUBFLOW,
  DISSOLVE_SUBFLOW,
  FORK_SUBFLOW,
  UPDATE_SUBFLOW,
} from "@repo/queries/tasks/subflow-mutations";
import type { FlowTask } from "../taskFlowTypes";
import type { SubflowDefinition } from "../subflowTypes";
import {
  buildSubflowDraft,
  subflowKeyFromName,
} from "../services/subflowDraft";

/** Template-level subflow mutations: create, rename, delete, clone, fork. */
export function useSubflowTemplateActions({ tasks }: { tasks: FlowTask[] }) {
  // Encapsulation hides the member tasks, so both the subflow list and the
  // task list change and need a refetch.
  const [createSubflowMutation] = useMutation(CREATE_SUBFLOW, {
    refetchQueries: [SUBFLOWS, TASKS],
  });

  const [updateSubflowMutation] = useMutation(UPDATE_SUBFLOW, {
    refetchQueries: [SUBFLOWS],
  });

  const [deleteSubflowMutation] = useMutation(DELETE_SUBFLOW, {
    refetchQueries: [SUBFLOWS, SUBFLOW_INSTANCES, TASKS],
  });

  const [dissolveSubflowMutation] = useMutation(DISSOLVE_SUBFLOW, {
    refetchQueries: [SUBFLOWS, SUBFLOW_INSTANCES, TASKS],
  });

  const [cloneSubflowMutation] = useMutation(CLONE_SUBFLOW, {
    refetchQueries: [SUBFLOWS],
  });

  const [forkSubflowMutation] = useMutation(FORK_SUBFLOW, {
    refetchQueries: [SUBFLOWS, TASKS],
  });

  const handleCreateSubflow = useCallback(
    (taskIds: number[], name: string) => {
      void createSubflowMutation({
        variables: {
          key: subflowKeyFromName(name),
          name,
          definition: buildSubflowDraft(tasks, taskIds),
          inputMappings: [],
          outputMappings: [],
          maxDepth: 5,
        },
      });
    },
    [createSubflowMutation, tasks],
  );

  /** Persists a new definition snapshot (boundary wiring, exits, entry name). */
  const handleUpdateSubflow = useCallback(
    (id: number, updates: { name?: string; definition?: SubflowDefinition }) => {
      void updateSubflowMutation({
        variables: {
          id,
          ...(updates.name != null ? { name: updates.name } : {}),
          ...(updates.definition != null
            ? { definition: updates.definition }
            : {}),
        },
      });
    },
    [updateSubflowMutation],
  );

  const handleRenameSubflow = useCallback(
    (id: number, name: string) => {
      const next = name.trim();
      if (next.length === 0) return;
      handleUpdateSubflow(id, { name: next });
    },
    [handleUpdateSubflow],
  );

  /**
   * Deletes a subflow for real: its instances, member tasks, and definition
   * are removed. Member tasks are never dissolved back onto the parent flow.
   */
  const handleDeleteSubflow = useCallback(
    (id: number, options: { confirm?: boolean } = {}): boolean => {
      if (options.confirm !== false && typeof window !== "undefined") {
        const confirmed = window.confirm(
          "Delete this subflow and its tasks? This cannot be undone.",
        );
        if (!confirmed) return false;
      }
      void deleteSubflowMutation({
        variables: { id },
      });
      return true;
    },
    [deleteSubflowMutation],
  );

  /**
   * Dissolves a subflow: the container and its placements disappear, while the
   * member tasks stay on the parent flow.
   */
  const handleDissolveSubflow = useCallback(
    (id: number, options: { confirm?: boolean } = {}): boolean => {
      if (options.confirm !== false && typeof window !== "undefined") {
        const confirmed = window.confirm(
          "Dissolve this subflow? Its tasks will return to the parent flow.",
        );
        if (!confirmed) return false;
      }
      void dissolveSubflowMutation({
        variables: { id },
      });
      return true;
    },
    [dissolveSubflowMutation],
  );

  const handleCloneSubflow = useCallback(
    (id: number) => {
      void cloneSubflowMutation({
        variables: { id },
      });
    },
    [cloneSubflowMutation],
  );

  /** Forks a template into an independent copy owned by the user. */
  const handleForkSubflow = useCallback(
    async (id: number, name?: string) => {
      const { data } = await forkSubflowMutation({
        variables: { id, ...(name != null ? { name } : {}) },
      });
      return data?.forkSubflow ?? null;
    },
    [forkSubflowMutation],
  );

  return {
    handleCreateSubflow,
    handleUpdateSubflow,
    handleRenameSubflow,
    handleDeleteSubflow,
    handleDissolveSubflow,
    handleCloneSubflow,
    handleForkSubflow,
  };
}
