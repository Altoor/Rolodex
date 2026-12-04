import { useCallback, useMemo } from "react";
import type { XYPosition } from "@xyflow/react";
import { useMutation, useQuery } from "@apollo/client/react";
import { TASKS } from "@repo/queries/tasks/task-queries";
import {
  SUBFLOWS,
  SUBFLOW_INSTANCES,
} from "@repo/queries/tasks/subflow-queries";
import { STANDARD_FLOWS } from "@repo/queries/tasks/standard-flow-queries";
import {
  CREATE_SUBFLOW,
  CREATE_SUBFLOW_INSTANCE,
  CREATE_STANDARD_SUBFLOW_INSTANCE,
  DELETE_SUBFLOW,
  DELETE_SUBFLOW_INSTANCE,
  DISSOLVE_SUBFLOW,
  UPDATE_SUBFLOW_INSTANCE,
  CLONE_SUBFLOW,
  FORK_SUBFLOW,
  UPDATE_SUBFLOW,
} from "@repo/queries/tasks/subflow-mutations";
import type { FlowTask } from "../taskFlowTypes";
import type {
  SubflowDefinition,
  SubflowExit,
  SubflowInstanceRow,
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
  const { data: instanceData, loading: instancesLoading } =
    useQuery(SUBFLOW_INSTANCES);
  const { data: catalogData } = useQuery(STANDARD_FLOWS);

  const subflows = useMemo<SubflowRow[]>(
    () =>
      ((data as { subflows?: (SubflowRow | null)[] | null })?.subflows ?? [])
        .filter((sf): sf is SubflowRow => sf != null),
    [data],
  );

  /** Published standards, including keys whose library copy was deleted. */
  const standards = useMemo<Array<{ key: string; name: string }>>(
    () =>
      (
        (catalogData as
          | {
              standardFlows?:
                | Array<{ key?: string | null; name?: string | null } | null>
                | null;
            }
          | undefined)?.standardFlows ?? []
      ).flatMap((flow) =>
        flow?.key != null
          ? [{ key: flow.key, name: flow.name ?? flow.key }]
          : [],
      ),
    [catalogData],
  );

  const instances = useMemo<SubflowInstanceRow[]>(
    () =>
      (
        (instanceData as
          | { subflowInstances?: (SubflowInstanceRow | null)[] | null }
          | undefined)?.subflowInstances ?? []
      ).filter((instance): instance is SubflowInstanceRow => instance != null),
    [instanceData],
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
    (id: number, input: { name?: string; positionX?: number; positionY?: number }) => {
      void updateInstanceMutation({ variables: { id, ...input } });
    },
    [updateInstanceMutation],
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
    subflows,
    standards,
    instances,
    loading: loading || instancesLoading,
    topLevelTasks,
    getTaskSubflowId,
    selectedTasksInSubflows,
    handleCreateSubflow,
    handleUpdateSubflow,
    handleRenameSubflow,
    handleDeleteSubflow,
    handleDissolveSubflow,
    handleCloneSubflow,
    handleAddSubflowInstance,
    handleAddStandardSubflow,
    handleRemoveSubflowInstance,
    handleUpdateSubflowInstance,
    handleForkSubflow,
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
  placedSubflowIds?: Set<number>,
): SubflowNode[] {
  const taskIds = new Set(allTasks.map((t) => t.id));
  const nodes: SubflowNode[] = [];

  if (!subflows) return nodes;

  for (const sf of subflows) {
    if (!sf) continue;
    // Subflows with placements are rendered per instance instead.
    if (placedSubflowIds?.has(sf.id)) continue;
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
