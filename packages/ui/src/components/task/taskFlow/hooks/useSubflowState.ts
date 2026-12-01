import { useCallback, useMemo } from "react";
import type { XYPosition } from "@xyflow/react";
import { useMutation, useQuery } from "@apollo/client/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import {
  CREATE_SUBFLOW,
  DELETE_SUBFLOW,
  CLONE_SUBFLOW,
  UPDATE_SUBFLOW,
} from "@repo/queries/tasks/subflow-mutations";
import type { FlowTask } from "../taskFlowTypes";
import type {
  SubflowDefinition,
  SubflowExit,
  SubflowNestedTask,
  SubflowNode,
  SubflowRow,
} from "../subflowTypes";
import {
  getSubflowEntryTaskId,
  getSubflowExitTaskId,
  getSubflowExits,
  subflowNodeId,
} from "../services/subflowGraph";

interface UseSubflowStateArgs {
  tasks: FlowTask[];
  selectedTaskIds: Set<number>;
}

/**
 * Manages subflow state: querying the shared library, detecting which subflow
 * a task belongs to, and providing mutation hooks for create/update/delete.
 */
export function useSubflowState({
  tasks,
  selectedTaskIds,
}: UseSubflowStateArgs) {
  const { data, loading } = useQuery(SUBFLOWS);

  const subflows = useMemo<SubflowRow[]>(
    () =>
      ((data as { subflows?: (SubflowRow | null)[] | null })?.subflows ?? [])
        .filter((sf): sf is SubflowRow => sf != null),
    [data],
  );

  // Encapsulation hides the member tasks, so both the subflow list and the
  // task list change and need a refetch.
  const [createSubflowMutation] = useMutation(CREATE_SUBFLOW, {
    refetchQueries: [SUBFLOWS, TASKS],
  });

  const [updateSubflowMutation] = useMutation(UPDATE_SUBFLOW, {
    refetchQueries: [SUBFLOWS],
  });

  const [deleteSubflowMutation] = useMutation(DELETE_SUBFLOW, {
    refetchQueries: [SUBFLOWS, TASKS],
  });

  const [cloneSubflowMutation] = useMutation(CLONE_SUBFLOW, {
    refetchQueries: [SUBFLOWS],
  });

  /**
   * Determines which subflow (if any) a task belongs to.
   */
  const getTaskSubflowId = useCallback(
    (taskId: number): number | null => {
      for (const sf of subflows) {
        if (!sf) continue;
        const definition = sf.definition as SubflowDefinition | null;
        if (!definition?.tasks) continue;
        if (definition.tasks.some((t) => t.id === taskId)) {
          return sf.id;
        }
      }
      return null;
    },
    [subflows],
  );

  /**
   * Returns tasks that are NOT part of any subflow.
   */
  const topLevelTasks = useMemo(() => {
    const subflowTaskIds = new Set<number>();
    for (const sf of subflows) {
      if (!sf) continue;
      const definition = sf.definition as SubflowDefinition | null;
      if (!definition?.tasks) continue;
      for (const t of definition.tasks) {
        subflowTaskIds.add(t.id);
      }
    }
    return tasks.filter((t) => !subflowTaskIds.has(t.id));
  }, [subflows, tasks]);

  /**
   * Check whether selected tasks belong to any subflow.
   */
  const selectedTasksInSubflows = useMemo(() => {
    const inSubflow = new Set<number>();
    const notInSubflow = new Set<number>();
    for (const id of selectedTaskIds) {
      const sfId = getTaskSubflowId(id);
      if (sfId != null) {
        inSubflow.add(id);
      } else {
        notInSubflow.add(id);
      }
    }
    return { inSubflow, notInSubflow };
  }, [selectedTaskIds, getTaskSubflowId]);

  const handleCreateSubflow = useCallback(
    (taskIds: number[], name: string) => {
      const nestedTasks: SubflowNestedTask[] = tasks
        .filter((t) => taskIds.includes(t.id))
        .map((t) => ({
          id: t.id,
          name: t.name,
          type: t.type,
          decisionId: t.decision?.id ?? null,
          fallbackTaskId: t.fallbackTaskId,
          toolKey: t.toolKey,
          toolConfig: t.toolConfig,
          toolOutputType: t.toolOutputType,
          onTrueTaskId: t.onTrueTaskId,
          onFalseTaskId: t.onFalseTaskId,
          joinTaskId: t.joinTaskId,
          model: t.model,
          decisionModel: t.decisionModel,
          decisionStateConfig: t.decisionStateConfig,
          forceUserDecideIfNoMatch: t.forceUserDecideIfNoMatch,
          canRunInParallel: t.canRunInParallel,
          prioritize: t.prioritize,
          userDecisionType: t.userDecisionType,
          userDecisionConfig: t.userDecisionConfig,
          taskResults: t.taskResults,
          userDecisionOptions: t.userDecisionOptions,
        }) as SubflowNestedTask);

      const draft: SubflowDefinition = {
        format: "rolodex-tasks",
        version: 1,
        tasks: nestedTasks,
        decisions: [],
        entryName: "Enter",
      };
      draft.entryTaskId = getSubflowEntryTaskId(draft);
      // Start with one output wired to the natural exit so the collapsed node
      // can be connected immediately; users can add more exits.
      const exitTaskId = getSubflowExitTaskId(draft);
      draft.exits =
        exitTaskId != null
          ? [
              {
                id: "out",
                name: "Out",
                sourceTaskId: exitTaskId,
                sourceHandle: null,
              },
            ]
          : [];

      void createSubflowMutation({
        variables: {
          key: name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, ""),
          name,
          definition: draft,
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
   * Dissolving removes the container only: the member tasks are real tasks and
   * return to the parent flow, so no task data is lost.
   */
  const handleDissolveSubflow = useCallback(
    (id: number) => {
      if (typeof window !== "undefined") {
        const confirmed = window.confirm(
          "Dissolve this subflow? Its tasks will return to the parent flow.",
        );
        if (!confirmed) return;
      }
      void deleteSubflowMutation({
        variables: { id },
      });
    },
    [deleteSubflowMutation],
  );

  const handleCloneSubflow = useCallback(
    (id: number) => {
      void cloneSubflowMutation({
        variables: { id },
      });
    },
    [cloneSubflowMutation],
  );

  return {
    subflows,
    loading: loading,
    topLevelTasks,
    getTaskSubflowId,
    selectedTasksInSubflows,
    handleCreateSubflow,
    handleUpdateSubflow,
    handleRenameSubflow,
    handleDissolveSubflow,
    handleCloneSubflow,
  };
}

/**
 * Builds the subflow nodes to display on the canvas: one collapsed subflow
 * node per subflow that has matching tasks on the current canvas.
 */
export function buildSubflowNodes(
  subflows: (SubflowRow | null)[] | null,
  allTasks: FlowTask[],
  positions: Map<number, XYPosition>,
  onOpenSubflow: (id: number) => void,
  onRenameSubflow: (id: number, name: string) => void,
  onDissolveSubflow: (id: number) => void,
): SubflowNode[] {
  const taskIds = new Set(allTasks.map((t) => t.id));
  const nodes: SubflowNode[] = [];

  if (!subflows) return nodes;

  for (const sf of subflows) {
    if (!sf) continue;
    const definition = sf.definition as SubflowDefinition | null;
    if (!definition?.tasks) continue;

    const nestedTaskIds = definition.tasks.filter((t) => taskIds.has(t.id));
    if (nestedTaskIds.length === 0) continue;

    const exits: SubflowExit[] = getSubflowExits(definition);

    nodes.push({
      id: subflowNodeId(sf.id),
      type: "subflow" as const,
      position: positions.get(sf.id) ?? { x: 40, y: 40 },
      data: {
        subflowId: sf.id,
        name: sf.name,
        key: sf.key,
        version: sf.version,
        exits,
        onRename: (name: string) => onRenameSubflow(sf.id, name),
        onOpen: () => onOpenSubflow(sf.id),
        onDissolve: onDissolveSubflow,
      },
    });
  }

  return nodes;
}
