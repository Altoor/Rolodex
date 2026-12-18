import { useCallback, useMemo } from "react";
import type { FlowTask } from "../taskFlowTypes";
import type {
  SubflowChoice,
  SubflowExit,
  SubflowInstanceRow,
  SubflowRow,
} from "../subflowTypes";
import { computePositions } from "../services/layout";
import { getSubflowEntryTaskId } from "../services/subflowGraph";
import { boundaryTaskIds } from "../services/subflowInstanceGraph";
import { buildTaskToSubflowMap } from "../services/subflowMembership";
import {
  buildEntryTaskMap,
  buildExitsBySubflow,
  buildSubflowChoices,
  buildSubflowPositionMap,
  getMemberTaskIds,
  getPlacedSubflowIds,
  resolveRootSelection,
  resolveSubflowExitTarget,
  resolveSubflowTargetTaskId as findSubflowTargetTaskId,
  selectGraphTasks,
  type StandardChoice,
} from "../services/taskFlowModel";

interface UseTaskFlowModelArgs {
  tasks: FlowTask[];
  subflows: SubflowRow[];
  standards: StandardChoice[];
  instances: SubflowInstanceRow[];
  activeSubflowId: number | null;
  rootTask: number | undefined;
  defaultTaskId?: number | null;
}

/**
 * Derives everything the canvas needs from the task/subflow queries: the
 * visible graph tasks, layout positions, format choices, and subflow edge
 * resolvers. All heavy filtering lives in `services/taskFlowModel`.
 */
export function useTaskFlowModel({
  tasks,
  subflows,
  standards,
  instances,
  activeSubflowId,
  rootTask,
  defaultTaskId,
}: UseTaskFlowModelArgs) {
  // Every task owned by a subflow, mapped to the owning subflow.
  const taskToSubflow = useMemo(
    () => buildTaskToSubflowMap(subflows),
    [subflows],
  );

  const activeSubflow = useMemo(
    () =>
      activeSubflowId == null
        ? null
        : (subflows.find((subflow) => subflow.id === activeSubflowId) ?? null),
    [subflows, activeSubflowId],
  );

  const currentSubflowId = activeSubflow?.id ?? null;

  // Inside a subflow, lay out the chart from its declared input. Falling back
  // to the first task in the definition can leave the real entry (and any
  // newly added, not-yet-connected task) below the flow.
  const subflowEntryTaskId = useMemo(
    () =>
      activeSubflow ? getSubflowEntryTaskId(activeSubflow.definition) : null,
    [activeSubflow],
  );

  const subflowOptions = useMemo(
    () => subflows.map((subflow) => ({ id: subflow.id, name: subflow.name })),
    [subflows],
  );

  const subflowChoices = useMemo<SubflowChoice[]>(
    () => buildSubflowChoices(subflows, standards),
    [standards, subflows],
  );

  const memberTaskIds = useMemo(
    () => getMemberTaskIds(activeSubflow),
    [activeSubflow],
  );

  const placedSubflowIds = useMemo(
    () => getPlacedSubflowIds(instances),
    [instances],
  );

  // Boundary rows are routing placeholders and must never look like tasks.
  const boundaryIds = useMemo(() => boundaryTaskIds(instances), [instances]);

  const graphTasks = useMemo(
    () =>
      selectGraphTasks({
        tasks,
        activeSubflow,
        memberTaskIds,
        boundaryIds,
        taskToSubflow,
      }),
    [activeSubflow, boundaryIds, memberTaskIds, taskToSubflow, tasks],
  );

  const { effectiveRootId } = useMemo(
    () =>
      resolveRootSelection(
        rootTask,
        defaultTaskId,
        graphTasks,
        subflowEntryTaskId,
      ),
    [defaultTaskId, graphTasks, rootTask, subflowEntryTaskId],
  );

  // Lay out over every task, including hidden subflow members, so the main
  // flow keeps its shape and collapsed nodes land where their group starts.
  const layoutPositions = useMemo(
    () => computePositions(activeSubflow ? graphTasks : tasks, effectiveRootId),
    [activeSubflow, effectiveRootId, graphTasks, tasks],
  );

  const entryTaskBySubflow = useMemo(
    () => buildEntryTaskMap(subflows),
    [subflows],
  );

  const exitsBySubflow = useMemo<Map<number, SubflowExit[]>>(
    () => buildExitsBySubflow(subflows),
    [subflows],
  );

  const subflowPositionBySubflow = useMemo(
    () =>
      buildSubflowPositionMap(subflows, entryTaskBySubflow, layoutPositions),
    [entryTaskBySubflow, layoutPositions, subflows],
  );

  const resolveSubflowTargetTaskId = useCallback(
    (nodeId: string) =>
      findSubflowTargetTaskId(nodeId, instances, entryTaskBySubflow),
    [entryTaskBySubflow, instances],
  );

  const resolveSubflowExit = useCallback(
    (nodeId: string, sourceHandle: string | null | undefined) =>
      resolveSubflowExitTarget(nodeId, sourceHandle, instances, subflows),
    [instances, subflows],
  );

  return {
    taskToSubflow,
    activeSubflow,
    currentSubflowId,
    subflowOptions,
    subflowChoices,
    memberTaskIds,
    placedSubflowIds,
    boundaryIds,
    graphTasks,
    effectiveRootId,
    layoutPositions,
    entryTaskBySubflow,
    exitsBySubflow,
    subflowPositionBySubflow,
    resolveSubflowTargetTaskId,
    resolveSubflowExit,
  };
}
