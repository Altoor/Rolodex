import type { FlowTask } from "../taskFlowTypes";
import type { SubflowDefinition, SubflowRow } from "../subflowTypes";

/** Maps every task that belongs to a subflow to that subflow's id. */
export function buildTaskToSubflowMap(
  subflows: (SubflowRow | null)[] | null,
): Map<number, number> {
  const map = new Map<number, number>();
  for (const subflow of subflows ?? []) {
    if (!subflow) continue;
    for (const task of subflow.definition?.tasks ?? []) {
      map.set(task.id, subflow.id);
    }
  }
  return map;
}

/** The subflow (if any) that owns a task. */
export function getTaskSubflowId(
  subflows: readonly (SubflowRow | null)[],
  taskId: number,
): number | null {
  for (const sf of subflows) {
    if (!sf) continue;
    const definition = sf.definition as SubflowDefinition | null;
    if (!definition?.tasks) continue;
    if (definition.tasks.some((task) => task.id === taskId)) {
      return sf.id;
    }
  }
  return null;
}

/** Tasks that are not members of any subflow. */
export function topLevelTasks(
  subflows: readonly (SubflowRow | null)[],
  tasks: FlowTask[],
): FlowTask[] {
  const memberIds = new Set<number>();
  for (const sf of subflows) {
    if (!sf) continue;
    const definition = sf.definition as SubflowDefinition | null;
    if (!definition?.tasks) continue;
    for (const task of definition.tasks) {
      memberIds.add(task.id);
    }
  }
  return tasks.filter((task) => !memberIds.has(task.id));
}

/** Splits selected task ids into subflow members and parent-flow tasks. */
export function partitionSelectedTasks(
  selectedTaskIds: Iterable<number>,
  findSubflowId: (taskId: number) => number | null,
): { inSubflow: Set<number>; notInSubflow: Set<number> } {
  const inSubflow = new Set<number>();
  const notInSubflow = new Set<number>();

  for (const id of selectedTaskIds) {
    if (findSubflowId(id) != null) {
      inSubflow.add(id);
    } else {
      notInSubflow.add(id);
    }
  }

  return { inSubflow, notInSubflow };
}
