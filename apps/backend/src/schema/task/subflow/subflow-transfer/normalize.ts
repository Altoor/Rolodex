/**
 * Portable subflow files describe a graph with stable string keys. The
 * database, queued steps, and the task editor still use integer ids, so every
 * file is normalized into that internal shape at the boundary.
 *
 * Version 1 files use database ids directly. Version 2 files use `key` on
 * tasks/decisions and string references (for example `"fallbackTaskId":
 * "create-todo"`). Each task/decision may also carry a positive `slot`; the
 * slot is a local template id, never a database id. Keeping the slot stable is
 * what lets a standard update keep existing queued work pointing at the same
 * task.
 */

/** Mirrors `MAX_STABLE_TASK_SLOT` in `../../standardFlow/content`. */
export const MAX_PORTABLE_SLOT = 49_999;

type RecordValue = Record<string, unknown>;

export interface NormalizedFile {
  definition: Record<string, unknown>;
  /** Human-readable problems that did not stop normalization. */
  warnings: string[];
}

function asRecord(value: unknown): RecordValue | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as RecordValue;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function asKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const key = value.trim();
  return key ? key : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isSlot(value: number | null): value is number {
  return value != null && value >= 1 && value <= MAX_PORTABLE_SLOT;
}

/** FNV-1a over the key, mapped to a positive slot. */
export function slotFromKey(key: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash % MAX_PORTABLE_SLOT) + 1;
}

function allocateSlot(
  preferred: number | null,
  fallback: string,
  used: Set<number>,
): number {
  let slot = isSlot(preferred) ? preferred : slotFromKey(fallback);
  while (used.has(slot)) {
    slot = slot >= MAX_PORTABLE_SLOT ? 1 : slot + 1;
  }
  used.add(slot);
  return slot;
}

/** A task/decision reference can be a v2 key, a v1 id, or a v2 slot. */
function resolveRef(
  value: unknown,
  byKey: Map<string, number>,
  byId: Map<number, number>,
  bySlot: Set<number>,
): number | null {
  if (value == null) return null;
  if (typeof value === "string") {
    return byKey.get(value.trim()) ?? null;
  }
  const numeric = asNumber(value);
  if (numeric == null) return null;
  if (byId.has(numeric)) return byId.get(numeric) ?? null;
  if (bySlot.has(numeric)) return numeric;
  return numeric === 0 ? null : numeric;
}

function remapSwitchTargets(
  config: unknown,
  resolveTask: (value: unknown) => number | null,
): unknown {
  const record = asRecord(config);
  if (!record) return config;

  const cases = Array.isArray(record.cases)
    ? record.cases.map((entry) => {
        const caseRecord = asRecord(entry);
        if (!caseRecord) return entry;
        if (!("nextTaskId" in caseRecord)) return entry;
        return {
          ...caseRecord,
          nextTaskId: resolveTask(caseRecord.nextTaskId),
        };
      })
    : record.cases;

  return "defaultTaskId" in record
    ? { ...record, cases, defaultTaskId: resolveTask(record.defaultTaskId) }
    : { ...record, cases };
}

function referenceKeys(task: RecordValue): {
  key: string | null;
  slot: number | null;
  id: number | null;
} {
  return {
    key: asKey(task.key),
    slot: asNumber(task.slot),
    id: asNumber(task.id),
  };
}

/**
 * Normalizes a transfer file into the stored definition shape:
 * - tasks and decisions get integer `id`s (their portable slots)
 * - every reference becomes that integer id
 * - `key` and `slot` are preserved as metadata so exports round-trip
 *
 * Legacy version 1 files keep working: their numeric ids are used as slots and
 * their `*TaskId` references are translated to those slots.
 */
export function normalizeFileDefinition(file: unknown): NormalizedFile {
  const raw = asRecord(file) ?? {};
  const warnings: string[] = [];
  const legacy = (asNumber(raw.version) ?? 1) < 2;

  const taskRecords = asArray(raw.tasks)
    .map(asRecord)
    .filter((task): task is RecordValue => task != null);
  const decisionRecords = asArray(raw.decisions)
    .map(asRecord)
    .filter((decision): decision is RecordValue => decision != null);

  // --- tasks ---------------------------------------------------------------
  const usedTaskSlots = new Set<number>();
  const taskByKey = new Map<string, number>();
  const taskById = new Map<number, number>();
  const taskSlots: number[] = [];

  taskRecords.forEach((task, index) => {
    const { key, slot, id } = referenceKeys(task);
    const preferred = legacy ? id : (slot ?? id);
    const fallback = key ?? (typeof task.name === "string" ? task.name : `task-${index + 1}`);
    const assigned = allocateSlot(preferred, fallback, usedTaskSlots);
    taskSlots.push(assigned);

    if (key) {
      if (taskByKey.has(key)) {
        throw new Error(`Duplicate task key "${key}" in subflow file.`);
      }
      taskByKey.set(key, assigned);
    }
    if (id != null && !taskById.has(id)) taskById.set(id, assigned);
  });

  // --- decisions -----------------------------------------------------------
  const usedDecisionSlots = new Set<number>();
  const decisionByKey = new Map<string, number>();
  const decisionById = new Map<number, number>();
  const decisionSlots: number[] = [];

  decisionRecords.forEach((decision, index) => {
    const { key, slot, id } = referenceKeys(decision);
    // Decision slots are 1-based because seeded decision ids reserve the
    // 50_000..99_999 half of the template block.
    let assigned = isSlot(slot) ? slot : index + 1;
    if (assigned > 49_999) assigned = index + 1;
    while (usedDecisionSlots.has(assigned)) {
      assigned = assigned >= 49_999 ? 1 : assigned + 1;
    }
    usedDecisionSlots.add(assigned);
    decisionSlots.push(assigned);

    if (key) {
      if (decisionByKey.has(key)) {
        throw new Error(`Duplicate decision key "${key}" in subflow file.`);
      }
      decisionByKey.set(key, assigned);
    }
    if (id != null && !decisionById.has(id)) decisionById.set(id, assigned);
  });

  const resolveTask = (value: unknown): number | null =>
    resolveRef(value, taskByKey, taskById, usedTaskSlots);
  const resolveDecision = (value: unknown): number | null =>
    resolveRef(value, decisionByKey, decisionById, usedDecisionSlots);

  // --- rewrite tasks -------------------------------------------------------
  const tasks = taskRecords.map((task, index) => {
    const slot = taskSlots[index];
    const key = asKey(task.key) ?? `task-${slot}`;
    const next: RecordValue = {
      ...task,
      id: slot,
      key,
      slot,
    };

    const decisionRef = task.decisionId ?? task.decision;
    next.decisionId = resolveDecision(decisionRef);

    const resolveTaskField = (value: unknown, label: string): number | null => {
      const resolved = resolveTask(value);
      if (typeof value === "string" && resolved == null) {
        warnings.push(
          `Task "${String(task.name ?? key)}" references unknown ${label} "${value}".`,
        );
      }
      return resolved;
    };

    for (const field of [
      "fallbackTaskId",
      "onTrueTaskId",
      "onFalseTaskId",
      "joinTaskId",
    ] as const) {
      if (field in task) {
        next[field] = resolveTaskField(task[field], field);
      }
    }

    if (Array.isArray(task.taskResults)) {
      next.taskResults = task.taskResults.map((entry) => {
        const result = asRecord(entry);
        if (!result) return entry;
        return {
          ...result,
          resultTaskId: resolveTaskField(
            result.resultTaskId ?? result.resultTask,
            "result target",
          ),
        };
      });
    }

    if (Array.isArray(task.userDecisionOptions)) {
      next.userDecisionOptions = task.userDecisionOptions.map((entry) => {
        const option = asRecord(entry);
        if (!option) return entry;
        return {
          ...option,
          resultTaskId: resolveTaskField(
            option.resultTaskId ?? option.resultTask,
            "option target",
          ),
        };
      });
    }

    if (task.toolKey === "switch" && task.toolConfig != null) {
      next.toolConfig = remapSwitchTargets(task.toolConfig, resolveTask);
    }

    if (typeof decisionRef === "string" && next.decisionId == null) {
      warnings.push(
        `Task "${String(task.name ?? key)}" references unknown decision "${decisionRef}".`,
      );
    }

    return next;
  });

  const decisions = decisionRecords.map((decision, index) => {
    const slot = decisionSlots[index];
    return {
      ...decision,
      id: slot,
      key: asKey(decision.key) ?? `decision-${slot}`,
      slot,
    };
  });

  // --- boundaries and mappings --------------------------------------------
  const definition: Record<string, unknown> = {
    format: "rolodex-tasks",
    version: 1,
    tasks,
    decisions,
  };

  if (Array.isArray(raw.subflowRefs) && raw.subflowRefs.length > 0) {
    definition.subflowRefs = raw.subflowRefs;
  }

  const entry = resolveTask(raw.entryTask ?? raw.entryTaskId);
  if (entry != null) {
    definition.entryTaskId = entry;
  }
  if (typeof raw.entryName === "string" && raw.entryName.trim()) {
    definition.entryName = raw.entryName.trim();
  }

  if (Array.isArray(raw.exits) && raw.exits.length > 0) {
    definition.exits = raw.exits.flatMap((entryExit) => {
      const exit = asRecord(entryExit);
      if (!exit) return [];
      const source = resolveTask(exit.sourceTask ?? exit.sourceTaskId);
      if (source == null) {
        warnings.push(
          `Exit "${String(exit.name ?? exit.id ?? "unnamed")}" has no resolvable source task.`,
        );
        return [];
      }
      return [
        {
          id:
            typeof exit.id === "string" && exit.id.trim()
              ? exit.id
              : String(source),
          name:
            typeof exit.name === "string" && exit.name.trim()
              ? exit.name
              : String(exit.id ?? source),
          sourceTaskId: source,
          sourceHandle:
            typeof exit.sourceHandle === "string" ? exit.sourceHandle : null,
        },
      ];
    });
  }

  for (const field of ["inputMappings", "outputMappings"] as const) {
    const mappings = asArray(raw[field]);
    if (mappings.length === 0) continue;
    definition[field] = mappings.map((entry) => {
      const mapping = asRecord(entry);
      if (!mapping) return entry;
      if (!("subflowTaskId" in mapping) && !("subflowTask" in mapping)) {
        return mapping;
      }
      return {
        ...mapping,
        subflowTaskId: resolveTask(
          mapping.subflowTask ?? mapping.subflowTaskId,
        ),
      };
    });
  }

  validateGraph(tasks, decisions, warnings, legacy);

  return { definition, warnings };
}

/**
 * Reports references that normalisation could not resolve. This is deliberately
 * non-fatal for import (a user may import a partial flow) but the standard-flow
 * test suite asserts that the shipped files are clean.
 */
export function graphProblems(definition: unknown): string[] {
  const problems: string[] = [];
  const def = asRecord(definition);
  if (!def) return ["Definition is not an object."];

  const tasks = asArray(def.tasks)
    .map(asRecord)
    .filter((task): task is RecordValue => task != null);
  const decisions = asArray(def.decisions)
    .map(asRecord)
    .filter((decision): decision is RecordValue => decision != null);

  const ids = new Set(tasks.map((task) => asNumber(task.id)).filter((id) => id != null));
  const decisionIds = new Set(
    decisions.map((decision) => asNumber(decision.id)).filter((id) => id != null),
  );

  for (const task of tasks) {
    const label = String(task.name ?? task.id ?? "task");
    for (const field of [
      "fallbackTaskId",
      "onTrueTaskId",
      "onFalseTaskId",
      "joinTaskId",
    ]) {
      const value = task[field];
      if (value != null && (typeof value !== "number" || !ids.has(value))) {
        problems.push(`Task "${label}" has unknown ${field} ${String(value)}.`);
      }
    }
    for (const result of asArray(task.taskResults)) {
      const row = asRecord(result);
      const value = row?.resultTaskId;
      if (value != null && (typeof value !== "number" || !ids.has(value))) {
        problems.push(
          `Task "${label}" has unknown result target ${String(value)}.`,
        );
      }
    }
    for (const option of asArray(task.userDecisionOptions)) {
      const row = asRecord(option);
      const value = row?.resultTaskId;
      if (value != null && (typeof value !== "number" || !ids.has(value))) {
        problems.push(
          `Task "${label}" has unknown option target ${String(value)}.`,
        );
      }
    }
    if (
      task.decisionId != null &&
      (typeof task.decisionId !== "number" || !decisionIds.has(task.decisionId))
    ) {
      problems.push(
        `Task "${label}" has unknown decision ${String(task.decisionId)}.`,
      );
    }
  }

  const entry = asNumber(def.entryTaskId);
  if (entry != null && !ids.has(entry)) {
    problems.push(`Entry task ${entry} does not exist.`);
  }
  for (const exit of asArray(def.exits)) {
    const row = asRecord(exit);
    const value = row?.sourceTaskId;
    if (value != null && (typeof value !== "number" || !ids.has(value))) {
      problems.push(`Exit has unknown source task ${String(value)}.`);
    }
  }

  return problems;
}

function validateGraph(
  tasks: RecordValue[],
  decisions: RecordValue[],
  warnings: string[],
  legacy: boolean,
): void {
  const taskIds = new Set(
    tasks.map((task) => asNumber(task.id)).filter((id) => id != null),
  );
  const decisionIds = new Set(
    decisions.map((decision) => asNumber(decision.id)).filter((id) => id != null),
  );

  for (const task of tasks) {
    for (const field of [
      "fallbackTaskId",
      "onTrueTaskId",
      "onFalseTaskId",
      "joinTaskId",
    ]) {
      const value = task[field];
      if (value != null && (typeof value !== "number" || !taskIds.has(value))) {
        warnings.push(
          `Task "${String(task.name ?? task.id)}" has unknown ${field}.`,
        );
      }
    }
    if (
      task.decisionId != null &&
      (typeof task.decisionId !== "number" || !decisionIds.has(task.decisionId))
    ) {
      warnings.push(
        `Task "${String(task.name ?? task.id)}" has unknown decisionId.`,
      );
    }
  }

  if (legacy && tasks.length > 0) {
    // Nothing to add; legacy ids are normalized above. This branch documents
    // that version 1 files are intentionally supported.
  }
}

/** True when a file uses the portable (v2) key format. */
export function isPortableFile(file: unknown): boolean {
  const record = asRecord(file);
  if (!record) return false;
  if ((asNumber(record.version) ?? 1) >= 2) return true;
  return asArray(record.tasks).some((task) => asKey(asRecord(task)?.key) != null);
}
