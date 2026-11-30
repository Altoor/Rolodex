import { useCallback, useMemo } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import type { XYPosition } from "@xyflow/react";
import {
  SUBFLOWS,
} from "@repo/queries/tasks/subflow-queries";
import {
  CREATE_SUBFLOW,
  DELETE_SUBFLOW,
  CLONE_SUBFLOW,
} from "@repo/queries/tasks/subflow-mutations";
import type { FlowTask, TaskFlowNode } from "../taskFlowTypes";
import type { SubflowNode, SubflowRow, SubflowDefinition } from "../subflowTypes";
import {
  SUBFLOW_ENTRY_HANDLE_PREFIX,
  SUBFLOW_EXIT_HANDLE_PREFIX,
  getParentSubflowId,
  isSubflowNode,
  isSubflowChildNode,
  isTopLevelNode,
} from "../subflowTypes";

interface UseSubflowStateArgs {
  subflows: (SubflowRow | null)[] | null;
  tasks: FlowTask[];
  selectedTaskIds: Set<number>;
  expandedSubflowIds: Set<number>;
  onToggleSubflow: (id: number) => void;
  onDeleteSubflow: (id: number) => void;
  onCreateSubflow: (taskIds: number[], name: string) => void;
}

/**
 * Manages subflow state: querying subflows, detecting which subflow a task
 * belongs to, and providing mutation hooks for create/delete/clone.
 */
export function useSubflowState({
  tasks,
  selectedTaskIds,
  expandedSubflowIds,
  onToggleSubflow,
  onDeleteSubflow,
  onCreateSubflow,
}: UseSubflowStateArgs) {
  const { data, loading } = useQuery(SUBFLOWS);

  const subflows = useMemo<(SubflowRow | null)[]>(
    () => ((data as { subflows?: (SubflowRow | null)[] | null })?.subflows ?? [])
      .filter((sf): sf is SubflowRow => sf != null),
    [data],
  );

  const [createSubflowMutation] = useMutation(CREATE_SUBFLOW);

  const [deleteSubflowMutation] = useMutation(DELETE_SUBFLOW);

  const [cloneSubflowMutation] = useMutation(CLONE_SUBFLOW);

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
      void createSubflowMutation({
        variables: {
          key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
          name,
          definition: {
            format: "rolodex-tasks",
            version: 1,
            tasks: tasks
              .filter((t) => taskIds.includes(t.id))
              .map((t) => ({
                id: t.id,
                name: t.name,
                type: t.type,
                decisionId: t.decisionId,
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
              })),
            decisions: [],
          },
          inputMappings: [],
          outputMappings: [],
          maxDepth: 5,
        },
      });
    },
    [createSubflowMutation, tasks],
  );

  const handleDeleteSubflow = useCallback(
    (id: number) => {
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
    handleDeleteSubflow,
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
  expandedSubflowIds: Set<number>,
  onToggleSubflow: (id: number) => void,
  onDeleteSubflow: (id: number) => void,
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

    nodes.push({
      id: `subflow:${sf.id}`,
      type: "subflow" as const,
      position: { x: 40, y: 40 },
      data: {
        subflowId: sf.id,
        name: sf.name,
        key: sf.key,
        version: sf.version,
        expanded: expandedSubflowIds.has(sf.id),
        entryTaskIds: [],
        exitTaskIds: [],
        onToggle: () => onToggleSubflow(sf.id),
        onDelete: onDeleteSubflow,
      },
    });
  }

  return nodes;
}
