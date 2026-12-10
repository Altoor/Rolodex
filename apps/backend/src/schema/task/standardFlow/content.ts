import { createHash } from "node:crypto";
import { remapSwitchConfig } from "../task/task-transfer/remap";

/** The content that makes up a flow, independent of its database identity. */
export interface FlowContent {
  key: string;
  name: string;
  definition: unknown;
  inputMappings: unknown;
  outputMappings: unknown;
  maxDepth: number;
}

export interface SubflowContentRow {
  key: string;
  name: string;
  definition: unknown;
  inputMappings: unknown;
  outputMappings: unknown;
  maxDepth: number;
}

/** JSON.stringify with object keys sorted so hashes are stable across writers. */
export function stableStringify(value: unknown): string {
  const seen = new WeakSet<object>();

  const walk = (current: unknown): unknown => {
    if (current === null || current === undefined) return null;

    if (typeof current === "number") {
      return Number.isFinite(current) ? current : null;
    }

    if (typeof current !== "object") return current;

    if (current instanceof Date) return current.toISOString();

    if (seen.has(current)) {
      throw new Error("Cannot serialize a cyclic flow value");
    }
    seen.add(current);

    if (Array.isArray(current)) {
      const result = current.map(walk);
      seen.delete(current);
      return result;
    }

    const source = current as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      const nested = source[key];
      if (nested === undefined) continue;
      result[key] = walk(nested);
    }
    seen.delete(current);
    return result;
  };

  return JSON.stringify(walk(value));
}

/**
 * Portable `key`/`slot` metadata is not user-editable content. Ignoring it in
 * the hash means adding stable file keys does not make every seeded copy look
 * customized or force a spurious version bump.
 */
function stripPortableMetadata(definition: unknown): unknown {
  if (definition == null || typeof definition !== "object") return definition;
  const source = definition as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(source)) {
    if ((field === "tasks" || field === "decisions") && Array.isArray(value)) {
      result[field] = value.map((entry) => {
        if (entry == null || typeof entry !== "object") return entry;
        const { key: _key, slot: _slot, ...rest } = entry as Record<
          string,
          unknown
        >;
        return rest;
      });
    } else {
      result[field] = value;
    }
  }
  return result;
}

/**
 * A flow's identity (`key`) is tracked through `sourceKey`, not through the
 * content hash: resetting a copy must never change its local key. Everything
 * else that a user can edit is covered.
 */
export function hashableContent(
  content: FlowContent,
): Omit<FlowContent, "key"> {
  return {
    name: content.name,
    definition: stripPortableMetadata(content.definition),
    inputMappings: content.inputMappings,
    outputMappings: content.outputMappings,
    maxDepth: content.maxDepth,
  };
}

export function flowContentHash(content: FlowContent): string {
  return createHash("sha256")
    .update(stableStringify(hashableContent(content)))
    .digest("hex");
}

export function contentFromSubflow(row: SubflowContentRow): FlowContent {
  return {
    key: row.key,
    name: row.name,
    definition: row.definition,
    inputMappings: row.inputMappings,
    outputMappings: row.outputMappings,
    maxDepth: row.maxDepth,
  };
}

/** True when two flows have the same user-editable content. */
export function sameFlowContent(a: FlowContent, b: FlowContent): boolean {
  return flowContentHash(a) === flowContentHash(b);
}

export type FlowChangeField =
  "name" | "definition" | "inputMappings" | "outputMappings" | "maxDepth";

export type FlowChangeKind = "added" | "removed" | "changed";

export interface FlowChange {
  field: FlowChangeField;
  kind: FlowChangeKind;
  label: string;
  taskId?: number;
  before?: unknown;
  after?: unknown;
}

interface DefinitionTask {
  id?: unknown;
  name?: unknown;
  [key: string]: unknown;
}

function taskLabel(task: DefinitionTask): string {
  const name = typeof task.name === "string" ? task.name.trim() : "";
  if (name) return `Task "${name}"`;
  return typeof task.id === "number" ? `Task ${task.id}` : "Task";
}

function taskList(definition: unknown): DefinitionTask[] {
  if (definition == null || typeof definition !== "object") return [];
  const tasks = (definition as Record<string, unknown>).tasks;
  if (!Array.isArray(tasks)) return [];
  return tasks.filter(
    (task): task is DefinitionTask =>
      task != null && typeof task === "object" && !Array.isArray(task),
  );
}

/**
 * Builds a human-readable change list between the user's copy and the target
 * standard. Task-level entries make "review changes" useful even when the
 * graph is only slightly different.
 */
export function summariseFlowChanges(
  current: FlowContent,
  standard: FlowContent,
): FlowChange[] {
  const changes: FlowChange[] = [];

  if (current.name !== standard.name) {
    changes.push({
      field: "name",
      kind: "changed",
      label: "Name changed",
      before: current.name,
      after: standard.name,
    });
  }

  if (current.maxDepth !== standard.maxDepth) {
    changes.push({
      field: "maxDepth",
      kind: "changed",
      label: "Maximum nesting depth changed",
      before: current.maxDepth,
      after: standard.maxDepth,
    });
  }

  for (const field of ["inputMappings", "outputMappings"] as const) {
    if (stableStringify(current[field]) !== stableStringify(standard[field])) {
      changes.push({
        field,
        kind: "changed",
        label:
          field === "inputMappings"
            ? "Input mappings changed"
            : "Output mappings changed",
        before: current[field],
        after: standard[field],
      });
    }
  }

  const currentTasks = taskList(current.definition);
  const standardTasks = taskList(standard.definition);
  const standardById = new Map(standardTasks.map((task) => [task.id, task]));
  const currentById = new Map(currentTasks.map((task) => [task.id, task]));

  for (const task of currentTasks) {
    const target = standardById.get(task.id);
    if (!target) {
      changes.push({
        field: "definition",
        kind: "removed",
        label: `${taskLabel(task)} removed by the standard`,
        taskId: typeof task.id === "number" ? task.id : undefined,
        before: task,
      });
      continue;
    }

    if (stableStringify(task) !== stableStringify(target)) {
      changes.push({
        field: "definition",
        kind: "changed",
        label: `${taskLabel(task)} changed`,
        taskId: typeof task.id === "number" ? task.id : undefined,
        before: task,
        after: target,
      });
    }
  }

  for (const task of standardTasks) {
    if (currentById.has(task.id)) continue;
    changes.push({
      field: "definition",
      kind: "added",
      label: `${taskLabel(task)} added by the standard`,
      taskId: typeof task.id === "number" ? task.id : undefined,
      after: task,
    });
  }

  if (
    changes.length === 0 &&
    stableStringify(current.definition) !== stableStringify(standard.definition)
  ) {
    changes.push({
      field: "definition",
      kind: "changed",
      label: "Flow definition changed",
      before: current.definition,
      after: standard.definition,
    });
  }

  return changes;
}

export interface StandardSubflowRef {
  key: string;
  version?: number;
}

export interface ResolvedSubflowRef extends StandardSubflowRef {
  subflowId: number | null;
  resolvedVersion: number | null;
}

export type SubflowRefResolver = (
  key: string,
) => { id: number; version: number } | null;

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Seeded flows refer to encapsulated subflows by stable catalog key (and an
 * optional minimum version), never by a database id. Materialization rewrites
 * those references to the user's seeded copy so a parent keeps working when
 * the child is auto-updated or customized.
 */
export function resolveSubflowRefs(
  definition: unknown,
  resolve: SubflowRefResolver,
): {
  definition: unknown;
  refs: ResolvedSubflowRef[];
} {
  if (definition == null || typeof definition !== "object") {
    return { definition, refs: [] };
  }

  const cloned = cloneJson(definition) as Record<string, unknown>;
  const refs: ResolvedSubflowRef[] = [];

  const rawRefs = cloned.subflowRefs;
  if (Array.isArray(rawRefs)) {
    const resolved: ResolvedSubflowRef[] = [];
    for (const raw of rawRefs) {
      if (raw == null || typeof raw !== "object") continue;
      const entry = raw as Record<string, unknown>;
      const key = typeof entry.key === "string" ? entry.key : null;
      if (!key) continue;
      const target = resolve(key);
      resolved.push({
        key,
        ...(typeof entry.version === "number"
          ? { version: entry.version }
          : {}),
        subflowId: target?.id ?? null,
        resolvedVersion: target?.version ?? null,
      });
    }
    cloned.subflowRefs = resolved;
    refs.push(...resolved);
  }

  const tasks = cloned.tasks;
  if (Array.isArray(tasks)) {
    for (const raw of tasks) {
      if (raw == null || typeof raw !== "object") continue;
      const task = raw as Record<string, unknown>;
      const key = typeof task.subflowKey === "string" ? task.subflowKey : null;
      if (!key) continue;
      const target = resolve(key);
      task.subflowId = target?.id ?? null;
      if (target) task.subflowVersion = target.version;
    }
  }

  return { definition: cloned, refs };
}

/** Task ids in a seeded definition never collide with real positive task ids. */
export function seededTaskId(subflowId: number, index: number): number {
  return -(subflowId * 100_000 + index + 1);
}

/**
 * Catalog tasks already carry stable source ids. Deriving the seeded id from
 * that source id (instead of the array position) keeps a task's id stable when
 * a new standard version reorders or inserts tasks. Without this, an update
 * silently re-points existing instances and queued steps at different tasks.
 */
export function seededTaskIdForSource(
  subflowId: number,
  sourceId: number,
): number {
  return -(subflowId * 100_000 + sourceId);
}

export interface MaterializeOptions {
  /**
   * Use each task's source id as its seeded id. Only valid for catalog
   * definitions (positive source ids); local definitions use positional ids.
   */
  stableSourceIds?: boolean;
}

/** Task slots below this stay clear of the decision id block. */
const MAX_STABLE_TASK_SLOT = 50_000;

/** Embedded decision ids use a separate negative range from task ids. */
export function seededDecisionId(subflowId: number, index: number): number {
  return -(subflowId * 100_000 + 50_000 + index + 1);
}

/**
 * Decision slots are 1-based so a file that only changes order can still keep
 * ids stable when each decision records its slot.
 */
export function seededDecisionIdForSlot(
  subflowId: number,
  slot: number,
): number {
  return -(subflowId * 100_000 + 50_000 + slot);
}

function remapId(value: unknown, idMap: Map<number, number>): unknown {
  if (typeof value !== "number") return value;
  return idMap.get(value) ?? null;
}

/**
 * Rewrites the tasks in a standard definition to stable, collision-free ids
 * scoped to the seeded subflow, then resolves catalog subflow references.
 */
export function materializeStandardDefinition(
  definition: unknown,
  subflowId: number,
  resolve: SubflowRefResolver,
  options: MaterializeOptions = {},
): { definition: unknown; refs: ResolvedSubflowRef[] } {
  const { definition: withRefs } = resolveSubflowRefs(definition, resolve);
  if (withRefs == null || typeof withRefs !== "object") {
    return { definition: withRefs, refs: [] };
  }

  const cloned = cloneJson(withRefs) as Record<string, unknown>;
  const tasks = Array.isArray(cloned.tasks)
    ? (cloned.tasks as Array<Record<string, unknown>>)
    : [];

  const idMap = new Map<number, number>();
  const usedIds = new Set<number>();
  let collisionSlot = 0;
  tasks.forEach((task, index) => {
    if (typeof task.id !== "number") return;

    const sourceId = task.id;
    const stable =
      options.stableSourceIds === true &&
      Number.isInteger(sourceId) &&
      sourceId > 0 &&
      sourceId < MAX_STABLE_TASK_SLOT;
    let nextId = stable
      ? seededTaskIdForSource(subflowId, sourceId)
      : seededTaskId(subflowId, index);

    // Duplicate or unusable source ids fall back to the next free slot so two
    // tasks can never share one seeded id.
    while (usedIds.has(nextId)) {
      collisionSlot += 1;
      nextId =
        collisionSlot < MAX_STABLE_TASK_SLOT
          ? seededTaskIdForSource(subflowId, collisionSlot)
          : seededTaskId(subflowId, tasks.length + collisionSlot);
    }

    usedIds.add(nextId);
    idMap.set(sourceId, nextId);
  });

  // Embedded decisions are local to the catalog entry. Remap them too so a
  // task can never accidentally reference a real decision row in the user's
  // workspace.
  const decisionMap = new Map<number, number>();
  const decisions = Array.isArray(cloned.decisions)
    ? (cloned.decisions as Array<Record<string, unknown>>)
    : [];
  decisions.forEach((decision, index) => {
    if (typeof decision.id === "number") {
      const slot =
        typeof decision.slot === "number" && decision.slot > 0
          ? decision.slot
          : index + 1;
      const nextId = seededDecisionIdForSlot(subflowId, slot);
      decisionMap.set(decision.id, nextId);
      decision.id = nextId;
      decision.slot = slot;
    }
  });

  // Boundary wiring is expressed with the same local task ids, so it has to
  // move with the tasks when a definition is materialized for a new owner.
  if (typeof cloned.entryTaskId === "number") {
    cloned.entryTaskId = idMap.get(cloned.entryTaskId) ?? null;
  }
  const exits = cloned.exits;
  if (Array.isArray(exits)) {
    for (const exit of exits) {
      if (exit == null || typeof exit !== "object") continue;
      const row = exit as Record<string, unknown>;
      if (typeof row.sourceTaskId === "number") {
        row.sourceTaskId = idMap.get(row.sourceTaskId) ?? null;
      }
    }
  }

  for (const field of ["inputMappings", "outputMappings"] as const) {
    const mappings = cloned[field];
    if (!Array.isArray(mappings)) continue;
    for (const mapping of mappings) {
      if (mapping == null || typeof mapping !== "object") continue;
      const row = mapping as Record<string, unknown>;
      if (typeof row.subflowTaskId === "number") {
        row.subflowTaskId = idMap.get(row.subflowTaskId) ?? row.subflowTaskId;
      }
    }
  }

  for (const task of tasks) {
    if (typeof task.id === "number") {
      task.id = idMap.get(task.id) ?? task.id;
    }
    if ("decisionId" in task) {
      task.decisionId =
        typeof task.decisionId === "number"
          ? (decisionMap.get(task.decisionId) ?? null)
          : null;
    }
    for (const field of [
      "fallbackTaskId",
      "onTrueTaskId",
      "onFalseTaskId",
      "joinTaskId",
    ]) {
      if (field in task) task[field] = remapId(task[field], idMap);
    }

    const results = task.taskResults;
    if (Array.isArray(results)) {
      for (const result of results) {
        if (result != null && typeof result === "object") {
          const row = result as Record<string, unknown>;
          if ("resultTaskId" in row) {
            row.resultTaskId = remapId(row.resultTaskId, idMap);
          }
        }
      }
    }

    const options = task.userDecisionOptions;
    if (Array.isArray(options)) {
      for (const option of options) {
        if (option != null && typeof option === "object") {
          const row = option as Record<string, unknown>;
          if ("resultTaskId" in row) {
            row.resultTaskId = remapId(row.resultTaskId, idMap);
          }
        }
      }
    }

    // Switch targets live in JSON, so they need the same remap as the
    // relational fields. A target outside the definition becomes null rather
    // than leaking a source-file id into the shared task table.
    if (task.toolKey === "switch" && task.toolConfig != null) {
      task.toolConfig = remapSwitchConfig(
        task.toolConfig,
        (oldId) => idMap.get(oldId) ?? null,
      );
    }
  }

  const resolved = resolveSubflowRefs(cloned, resolve);
  return { definition: resolved.definition, refs: resolved.refs };
}
