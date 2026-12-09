import type {
  PickerDecisionLike,
  PickerGroup,
  PickerItem,
  PickerSubflowLike,
  PickerTaskLike,
} from "./picker-types";

export const TASK_TYPE_LABELS: Record<string, string> = {
  decision: "Decision",
  userDecision: "User decision",
  textPrompt: "Text prompt",
  tool: "Tool",
  input: "Input",
};

export const DECISION_TYPE_LABELS: Record<string, string> = {
  noul: "Noul",
  choice: "Choice",
  score: "Score",
};

export const taskTypeLabel = (type: string | null | undefined): string =>
  (type && TASK_TYPE_LABELS[type]) || "Task";

export const decisionTypeLabel = (type: string | null | undefined): string =>
  (type && DECISION_TYPE_LABELS[type]) || "Decision";

export const pickerItemKey = (item: { kind: string; value: string }): string =>
  `${item.kind}:${item.value}`;

const taskName = (task: PickerTaskLike): string =>
  task.name?.trim() || "Untitled task";

const parseDefinition = (definition: unknown): unknown => {
  if (typeof definition !== "string") return definition;

  try {
    return JSON.parse(definition);
  } catch {
    return null;
  }
};

/** Extracts the task ids embedded in a subflow definition. */
export function subflowTaskIds(definition: unknown): number[] {
  const parsed = parseDefinition(definition);
  if (parsed == null || typeof parsed !== "object") return [];

  const tasks = (parsed as { tasks?: unknown }).tasks;
  if (!Array.isArray(tasks)) return [];

  return tasks.flatMap((task) => {
    if (task == null || typeof task !== "object") return [];
    const id = (task as { id?: unknown }).id;
    return typeof id === "number" && Number.isFinite(id) ? [id] : [];
  });
}

const toTaskItem = (
  task: PickerTaskLike,
  groupId: string,
  groupLabel: string,
): PickerItem => ({
  value: String(task.id),
  kind: "task",
  type: task.type ?? "unknown",
  typeLabel: taskTypeLabel(task.type),
  name: taskName(task),
  groupId,
  groupLabel,
  emphasized: task.type === "input",
});

/**
 * Builds picker groups with input markers pinned first, subflows and their
 * tasks next, then tasks that are not part of any subflow. Input markers are
 * the only non-collapsible task group so they stay visible while the rest of
 * the picker is tucked away.
 */
export function buildTaskPickerGroups(
  tasks: PickerTaskLike[],
  subflows: PickerSubflowLike[],
): PickerGroup[] {
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const used = new Set<number>();
  const groups: PickerGroup[] = [];
  const subflowNameByTask = new Map<number, string>();

  for (const subflow of subflows) {
    const name = subflow.name?.trim() || "Untitled subflow";
    for (const id of subflowTaskIds(subflow.definition)) {
      if (!subflowNameByTask.has(id)) subflowNameByTask.set(id, name);
    }
  }

  const inputTasks = tasks.filter(
    (task) => task.type === "input" && !used.has(task.id),
  );
  if (inputTasks.length > 0) {
    const items = inputTasks.map((task) => {
      used.add(task.id);
      const item = toTaskItem(task, "inputs", "Inputs");
      const subflowName = subflowNameByTask.get(task.id);
      return subflowName == null
        ? item
        : { ...item, description: `Start point in ${subflowName}` };
    });

    groups.push({
      id: "inputs",
      label: "Inputs",
      description: "Start points for a run",
      items,
      pinned: true,
    });
  }

  for (const subflow of subflows) {
    const groupLabel = `Subflow: ${subflow.name?.trim() || "Untitled subflow"}`;
    const groupId = `subflow:${subflow.id}`;
    const items = subflowTaskIds(subflow.definition)
      .map((id) => tasksById.get(id))
      .filter((task): task is PickerTaskLike => task != null)
      .filter((task) => !used.has(task.id))
      .map((task) => {
        used.add(task.id);
        return toTaskItem(task, groupId, groupLabel);
      });

    if (items.length === 0) continue;

    const details = [
      subflow.key ? `key: ${subflow.key}` : null,
      subflow.version != null ? `v${subflow.version}` : null,
      `${items.length} ${items.length === 1 ? "task" : "tasks"}`,
    ].filter((detail): detail is string => detail != null);

    groups.push({
      id: groupId,
      label: groupLabel,
      description: details.join(" · "),
      items,
      collapsible: true,
    });
  }

  const topLevelTasks = tasks.filter((task) => !used.has(task.id));
  if (topLevelTasks.length > 0) {
    groups.push({
      id: "tasks",
      label: "Tasks",
      items: topLevelTasks.map((task) => toTaskItem(task, "tasks", "Tasks")),
      collapsible: true,
    });
  }

  return groups;
}

/** Builds the decision groups shown by the shared picker. */
export function buildDecisionPickerGroups(
  decisions: PickerDecisionLike[],
): PickerGroup[] {
  const items = decisions.flatMap((decision) => {
    if (decision.id == null) return [];

    return [
      {
        value: String(decision.id),
        kind: "decision" as const,
        type: decision.type ?? "unknown",
        typeLabel: decisionTypeLabel(decision.type),
        name: decision.name?.trim() || "Untitled decision",
        description:
          decision.instruction?.trim() ||
          decision.decisionPremise?.trim() ||
          undefined,
        groupId: "decisions",
        groupLabel: "Decisions",
      },
    ];
  });

  if (items.length === 0) return [];

  return [{ id: "decisions", label: "Decisions", items }];
}

/** True when an item matches the free-text picker search. */
export function pickerItemMatches(item: PickerItem, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return [item.name, item.description, item.typeLabel, item.groupLabel].some(
    (value) => value?.toLowerCase().includes(normalized),
  );
}

/** Applies the picker search and type filter to the grouped items. */
export function filterPickerGroups(
  groups: PickerGroup[],
  query: string,
  type: string,
): PickerGroup[] {
  const normalized = query.trim().toLowerCase();

  return groups.flatMap((group) => {
    const groupMatches =
      normalized.length > 0 &&
      [group.label, group.description].some((value) =>
        value?.toLowerCase().includes(normalized),
      );
    const items = group.items.filter(
      (item) =>
        (type === "all" || item.type === type) &&
        (groupMatches || pickerItemMatches(item, query)),
    );

    return items.length > 0 ? [{ ...group, items }] : [];
  });
}

/** Returns the type-filter options present in the groups. */
export function pickerTypeFilters(
  groups: PickerGroup[],
): { value: string; label: string }[] {
  const seen = new Map<string, string>();

  for (const group of groups) {
    for (const item of group.items) {
      if (!seen.has(item.type)) seen.set(item.type, item.typeLabel);
    }
  }

  if (seen.size <= 1) return [];

  return [
    { value: "all", label: "All types" },
    ...Array.from(seen, ([value, label]) => ({ value, label })),
  ];
}
