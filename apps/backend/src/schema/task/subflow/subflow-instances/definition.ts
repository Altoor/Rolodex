/**
 * Read-only introspection of a subflow's stored JSON definition.
 *
 * Task ids are positional, so every derived value (entry task, exits) is
 * computed from the definition snapshot rather than from task rows.
 */

interface DefinitionTask {
  id?: unknown;
  fallbackTaskId?: unknown;
  onTrueTaskId?: unknown;
  onFalseTaskId?: unknown;
  joinTaskId?: unknown;
  taskResults?: unknown;
  userDecisionOptions?: unknown;
  toolKey?: unknown;
  toolConfig?: unknown;
  type?: unknown;
  forceUserDecideIfNoMatch?: unknown;
  [key: string]: unknown;
}

export interface TemplateExit {
  id: string;
  name: string;
  sourceTaskId: number | null;
  sourceHandle: string | null;
}

export type ResolvedTemplateExit = TemplateExit & { sourceTaskId: number };

function definitionTasks(definition: unknown): DefinitionTask[] {
  if (definition == null || typeof definition !== "object") return [];
  const list = (definition as Record<string, unknown>).tasks;
  return Array.isArray(list)
    ? (list.filter(
        (task): task is DefinitionTask =>
          task != null && typeof task === "object" && !Array.isArray(task),
      ) as DefinitionTask[])
    : [];
}

function switchTargets(config: unknown): number[] {
  if (config == null || typeof config !== "object" || Array.isArray(config)) {
    return [];
  }
  const record = config as Record<string, unknown>;
  const ids: number[] = [];
  if (Array.isArray(record.cases)) {
    for (const entry of record.cases) {
      if (entry == null || typeof entry !== "object") continue;
      const next = (entry as Record<string, unknown>).nextTaskId;
      if (typeof next === "number") ids.push(next);
    }
  }
  if (typeof record.defaultTaskId === "number") {
    ids.push(record.defaultTaskId);
  }
  return ids;
}

function outgoingIds(task: DefinitionTask): number[] {
  const ids: number[] = [];
  for (const value of [
    task.fallbackTaskId,
    task.onTrueTaskId,
    task.onFalseTaskId,
    task.joinTaskId,
  ]) {
    if (typeof value === "number") ids.push(value);
  }
  for (const field of ["taskResults", "userDecisionOptions"] as const) {
    const rows = task[field];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (row == null || typeof row !== "object") continue;
      const target = (row as Record<string, unknown>).resultTaskId;
      if (typeof target === "number") ids.push(target);
    }
  }
  if (task.toolKey === "switch") {
    ids.push(...switchTargets(task.toolConfig));
  }
  return ids;
}

function canUseFallback(task: DefinitionTask): boolean {
  return (
    task.type !== "userDecision" &&
    task.toolKey !== "if" &&
    task.toolKey !== "switch" &&
    !(task.type === "decision" && task.forceUserDecideIfNoMatch)
  );
}

/** Mirrors the frontend's computed entry task for older definitions. */
export function templateEntryTaskId(definition: unknown): number | null {
  const list = definitionTasks(definition);
  if (list.length === 0) return null;

  // Input markers are entry-only and must never become the subflow's
  // canonical entry task themselves.
  const candidates = list.filter(
    (task) => task.type !== "input" && typeof task.id === "number",
  );
  if (candidates.length === 0) return null;

  const explicit =
    definition != null && typeof definition === "object"
      ? (definition as Record<string, unknown>).entryTaskId
      : null;
  if (
    typeof explicit === "number" &&
    candidates.some((task) => task.id === explicit)
  ) {
    return explicit;
  }

  const ids = new Set(candidates.map((task) => task.id as number));
  const hasIncoming = new Set<number>();
  for (const task of list) {
    // An input marker feeding a task does not make that task an internal
    // successor; the marker is a separate start point.
    if (task.type === "input") continue;
    for (const target of outgoingIds(task)) {
      if (target !== task.id && ids.has(target)) hasIncoming.add(target);
    }
  }

  const candidate =
    candidates.find((task) => !hasIncoming.has(task.id as number)) ??
    candidates[0];
  return typeof candidate?.id === "number" ? candidate.id : null;
}

/** Named exits for an instance, including the legacy single-output case. */
export function templateExits(definition: unknown): TemplateExit[] {
  if (definition != null && typeof definition === "object") {
    const raw = (definition as Record<string, unknown>).exits;
    if (Array.isArray(raw)) {
      return raw.flatMap((entry) => {
        if (entry == null || typeof entry !== "object") return [];
        const row = entry as Record<string, unknown>;
        if (typeof row.id !== "string") return [];
        return [
          {
            id: row.id,
            name: typeof row.name === "string" ? row.name : row.id,
            sourceTaskId:
              typeof row.sourceTaskId === "number" ? row.sourceTaskId : null,
            sourceHandle:
              typeof row.sourceHandle === "string" ? row.sourceHandle : null,
          },
        ];
      });
    }
  }

  const list = definitionTasks(definition);
  if (list.length === 0) return [];
  const ids = new Set(
    list
      .map((task) => task.id)
      .filter((id): id is number => typeof id === "number"),
  );
  const hasOutgoing = new Set<number>();
  for (const task of list) {
    if (
      outgoingIds(task).some((target) => target !== task.id && ids.has(target))
    ) {
      hasOutgoing.add(task.id as number);
    }
  }
  const exitTasks = list.filter(
    (task) =>
      task.type !== "input" &&
      typeof task.id === "number" &&
      !hasOutgoing.has(task.id),
  );
  const lastNonInput = [...list]
    .reverse()
    .find((task) => task.type !== "input" && typeof task.id === "number");
  const preferred =
    exitTasks.find(canUseFallback) ?? exitTasks[0] ?? lastNonInput;
  if (typeof preferred?.id !== "number") return [];
  return [
    {
      id: "legacy-exit",
      name: "Out",
      sourceTaskId: preferred.id,
      sourceHandle: null,
    },
  ];
}

/** Exits that already point at a template task and can own a boundary row. */
export function templateExitsWithSource(
  definition: unknown,
): ResolvedTemplateExit[] {
  return templateExits(definition).filter(
    (exit): exit is ResolvedTemplateExit => exit.sourceTaskId != null,
  );
}

export function definitionTaskIds(definition: unknown): number[] {
  return definitionTasks(definition)
    .map((task) => task.id)
    .filter((id): id is number => typeof id === "number");
}
