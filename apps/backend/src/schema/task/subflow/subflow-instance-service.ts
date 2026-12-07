import { and, eq, inArray, notInArray } from "drizzle-orm";
import { GraphQLError } from "graphql";
import {
  db,
  queuedTasks,
  subflowInstances,
  subflows,
  taskResults,
  tasks,
  userDecisionOptions,
} from "@repo/db";
import { materializeStandardDefinition } from "../standardFlow/content";
import { materializeTemplateTasks } from "./template-tasks";
import { clearSwitchTargets } from "./template-tasks/delete";

type SubflowRow = typeof subflows.$inferSelect;
type InstanceRow = typeof subflowInstances.$inferSelect;
type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface SubflowInstanceExit {
  id: string;
  name: string;
  /** Task in the shared template whose output feeds this exit. */
  sourceTaskId: number;
  sourceHandle: string | null;
  /** Real boundary task the parent flow can connect from. */
  exitTaskId: number;
}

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
export function templateExits(
  definition: unknown,
): Array<{
  id: string;
  name: string;
  sourceTaskId: number | null;
  sourceHandle: string | null;
}> {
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

async function loadTemplate(id: number): Promise<SubflowRow> {
  const [row] = await db
    .select()
    .from(subflows)
    .where(eq(subflows.id, id))
    .limit(1);
  if (!row) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }
  return row;
}

/**
 * Places a template on the main flow. The instance only owns its boundary
 * rows; its tasks are the template's shared canonical rows, so editing the
 * template updates every instance.
 */
export async function createSubflowInstance(
  subflowId: number,
  input: { name?: string | null; positionX?: number; positionY?: number } = {},
): Promise<InstanceRow> {
  const template = await loadTemplate(subflowId);
  const entryTemplateTaskId = templateEntryTaskId(template.definition);
  if (entryTemplateTaskId == null) {
    throw new GraphQLError(
      "This subflow has no tasks yet, so it cannot be placed on the flow.",
      { extensions: { code: "BAD_USER_INPUT" } },
    );
  }
  const exits = templateExits(template.definition).filter(
    (exit): exit is typeof exit & { sourceTaskId: number } =>
      exit.sourceTaskId != null,
  );

  return db.transaction(async (tx) => {
    const [placeholder] = await tx
      .insert(subflowInstances)
      .values({
        subflowId,
        name: input.name?.trim() || template.name,
        positionX: input.positionX ?? 40,
        positionY: input.positionY ?? 40,
        entryTaskId: 0,
        entryTemplateTaskId,
        exits: [],
      })
      .returning();
    if (!placeholder) {
      throw new GraphQLError("Could not create the subflow instance.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    const [entryTask] = await tx
      .insert(tasks)
      .values({
        name: `${template.name} (enter)`,
        type: "tool",
        toolKey: null,
        subflowInstanceId: placeholder.id,
        subflowBoundaryRole: "entry",
        canRunInParallel: true,
      })
      .returning();
    if (!entryTask) {
      throw new GraphQLError("Could not create the subflow entry.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    await retargetInboundLinksToEntry(
      tx,
      definitionTaskIds(template.definition),
      entryTask.id,
    );

    const mappedExits: SubflowInstanceExit[] = [];
    for (const exit of exits) {
      const [exitTask] = await tx
        .insert(tasks)
        .values({
          name: `${template.name}: ${exit.name}`,
          type: "tool",
          toolKey: null,
          subflowInstanceId: placeholder.id,
          subflowBoundaryRole: "exit",
          subflowBoundaryExitId: exit.id,
          canRunInParallel: true,
        })
        .returning();
      if (!exitTask) {
        throw new GraphQLError("Could not create the subflow exit.", {
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        });
      }
      mappedExits.push({
        id: exit.id,
        name: exit.name,
        sourceTaskId: exit.sourceTaskId,
        sourceHandle: exit.sourceHandle,
        exitTaskId: exitTask.id,
      });
    }

    const [instance] = await tx
      .update(subflowInstances)
      .set({
        entryTaskId: entryTask.id,
        exits: mappedExits,
        updatedAt: new Date(),
      })
      .where(eq(subflowInstances.id, placeholder.id))
      .returning();

    if (!instance) {
      throw new GraphQLError("Could not finish the subflow instance.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
    return instance;
  });
}

function boundaryIds(instance: InstanceRow): number[] {
  const exits = Array.isArray(instance.exits)
    ? (instance.exits as Array<Record<string, unknown>>)
    : [];
  const ids = [instance.entryTaskId];
  for (const exit of exits) {
    if (typeof exit.exitTaskId === "number") ids.push(exit.exitTaskId);
  }
  return ids.filter((id) => id > 0);
}

async function clearBoundaryReferences(
  executor: Executor,
  ids: number[],
): Promise<void> {
  if (ids.length === 0) return;
  await executor
    .update(tasks)
    .set({ fallbackTaskId: null })
    .where(inArray(tasks.fallbackTaskId, ids));
  await executor
    .update(tasks)
    .set({ onTrueTaskId: null })
    .where(inArray(tasks.onTrueTaskId, ids));
  await executor
    .update(tasks)
    .set({ onFalseTaskId: null })
    .where(inArray(tasks.onFalseTaskId, ids));
  await executor
    .update(tasks)
    .set({ joinTaskId: null })
    .where(inArray(tasks.joinTaskId, ids));
  await executor
    .update(taskResults)
    .set({ resultTaskId: null })
    .where(inArray(taskResults.resultTaskId, ids));
  await executor
    .update(userDecisionOptions)
    .set({ resultTaskId: null })
    .where(inArray(userDecisionOptions.resultTaskId, ids));
  await clearSwitchTargets(executor, ids);
}

/**
 * Parent tasks authored before a subflow was placed often link straight at a
 * template member task. Now that a real entry boundary exists, point those
 * links at it so placing the subflow does not silently delete the edge.
 */
async function retargetInboundLinksToEntry(
  executor: Executor,
  templateTaskIds: number[],
  entryTaskId: number,
): Promise<void> {
  if (templateTaskIds.length === 0) return;
  const notTemplate = notInArray(tasks.id, templateTaskIds);
  const links = [
    { column: tasks.fallbackTaskId, key: "fallbackTaskId" as const },
    { column: tasks.onTrueTaskId, key: "onTrueTaskId" as const },
    { column: tasks.onFalseTaskId, key: "onFalseTaskId" as const },
    { column: tasks.joinTaskId, key: "joinTaskId" as const },
  ];

  for (const { column, key } of links) {
    await executor
      .update(tasks)
      .set({ [key]: entryTaskId })
      .where(and(notTemplate, inArray(column, templateTaskIds)));
  }
}

function definitionTaskIds(definition: unknown): number[] {
  return definitionTasks(definition)
    .map((task) => task.id)
    .filter((id): id is number => typeof id === "number");
}

/**
 * A standard update rematerializes task rows and can shift their negative ids.
 * Queued steps that referenced a removed id must not run against whatever task
 * now occupies that number.
 */
async function failQueuedStepsForTasks(
  executor: Executor,
  taskIds: number[],
  note: string,
): Promise<void> {
  if (taskIds.length === 0) return;

  await executor
    .update(queuedTasks)
    .set({ status: "failed", result: { note } })
    .where(
      and(
        inArray(queuedTasks.taskId, taskIds),
        inArray(queuedTasks.status, [
          "queued",
          "running",
          "waiting",
          "awaiting_input",
        ]),
      ),
    );
}

async function failRemovedTemplateSteps(
  executor: Executor,
  previousDefinition: unknown,
  nextDefinition: unknown,
): Promise<void> {
  if (previousDefinition == null) return;
  const nextIds = new Set(definitionTaskIds(nextDefinition));
  const removed = definitionTaskIds(previousDefinition).filter(
    (id) => !nextIds.has(id),
  );

  await failQueuedStepsForTasks(
    executor,
    removed,
    "Task removed by a template update.",
  );
}

/**
 * Keeps every placement aligned with the template's current entry and exits.
 * Standard sync, reset, and template edits all call this after they replace
 * `subflows.definition` (whose task ids are positional and can shift).
 */
export async function reconcileSubflowInstances(
  executor: Executor,
  subflowId: number,
  definition: unknown,
  previousDefinition?: unknown,
): Promise<void> {
  const instances = await executor
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.subflowId, subflowId));

  if (instances.length === 0) {
    await failRemovedTemplateSteps(executor, previousDefinition, definition);
    return;
  }

  const [template] = await executor
    .select({ name: subflows.name })
    .from(subflows)
    .where(eq(subflows.id, subflowId))
    .limit(1);

  const nextEntry = templateEntryTaskId(definition);
  const nextExits = templateExits(definition);

  for (const instance of instances) {
    const previousExits = Array.isArray(instance.exits)
      ? (instance.exits as Array<Record<string, unknown>>)
      : [];
    const mappedExits: SubflowInstanceExit[] = [];
    const keptExitIds = new Set<string>();

    for (const exit of nextExits) {
      if (exit.sourceTaskId == null) continue;
      const prior = previousExits.find((row) => row.id === exit.id);
      const priorTaskId =
        prior != null &&
        typeof prior.exitTaskId === "number" &&
        prior.exitTaskId > 0
          ? prior.exitTaskId
          : null;

      if (priorTaskId != null) {
        mappedExits.push({
          id: exit.id,
          name: exit.name,
          sourceTaskId: exit.sourceTaskId,
          sourceHandle: exit.sourceHandle,
          exitTaskId: priorTaskId,
        });
        keptExitIds.add(exit.id);
        continue;
      }

      const [created] = await executor
        .insert(tasks)
        .values({
          name: `${template?.name ?? "Subflow"}: ${exit.name}`,
          type: "tool",
          toolKey: null,
          subflowInstanceId: instance.id,
          subflowBoundaryRole: "exit",
          subflowBoundaryExitId: exit.id,
          canRunInParallel: true,
        })
        .returning();
      if (!created) continue;

      mappedExits.push({
        id: exit.id,
        name: exit.name,
        sourceTaskId: exit.sourceTaskId,
        sourceHandle: exit.sourceHandle,
        exitTaskId: created.id,
      });
      keptExitIds.add(exit.id);
    }

    const removedExitTaskIds: number[] = [];
    for (const prior of previousExits) {
      if (typeof prior.id !== "string" || keptExitIds.has(prior.id)) continue;
      if (typeof prior.exitTaskId === "number" && prior.exitTaskId > 0) {
        removedExitTaskIds.push(prior.exitTaskId);
      }
    }

    await executor
      .update(subflowInstances)
      .set({
        ...(nextEntry != null ? { entryTemplateTaskId: nextEntry } : {}),
        exits: mappedExits,
        updatedAt: new Date(),
      })
      .where(eq(subflowInstances.id, instance.id));

    if (removedExitTaskIds.length > 0) {
      // Steps parked on a boundary that no longer exists must not resume.
      await failQueuedStepsForTasks(
        executor,
        removedExitTaskIds,
        "Subflow exit removed by a template update.",
      );
      await clearBoundaryReferences(executor, removedExitTaskIds);
      await executor.delete(tasks).where(inArray(tasks.id, removedExitTaskIds));
    }
  }

  await failRemovedTemplateSteps(executor, previousDefinition, definition);
}

/** Re-positions or renames a placement without touching the template. */
export async function updateSubflowInstance(
  id: number,
  input: { name?: string | null; positionX?: number; positionY?: number },
): Promise<InstanceRow> {
  const [updated] = await db
    .update(subflowInstances)
    .set({
      ...(input.name != null && input.name.trim().length > 0
        ? { name: input.name.trim() }
        : {}),
      ...(input.positionX != null ? { positionX: input.positionX } : {}),
      ...(input.positionY != null ? { positionY: input.positionY } : {}),
      updatedAt: new Date(),
    })
    .where(eq(subflowInstances.id, id))
    .returning();
  if (!updated) {
    throw new GraphQLError("Subflow instance not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }
  return updated;
}

async function deleteSubflowInstanceWith(
  executor: Executor,
  id: number,
): Promise<string> {
  const [instance] = await executor
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.id, id))
    .limit(1);
  if (!instance) {
    throw new GraphQLError("Subflow instance not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const ids = boundaryIds(instance);
  await clearBoundaryReferences(executor, ids);
  if (ids.length > 0) {
    await executor.delete(tasks).where(inArray(tasks.id, ids));
  }
  await executor.delete(subflowInstances).where(eq(subflowInstances.id, id));

  return "successfully removed subflow instance";
}

/** Removes one placement; the shared template tasks are left untouched. */
export async function deleteSubflowInstance(id: number): Promise<string> {
  return db.transaction((tx) => deleteSubflowInstanceWith(tx, id));
}

/** Deletes every placement of a template (used when the template is deleted). */
export async function deleteInstancesForTemplate(
  subflowId: number,
  executor: Executor = db,
): Promise<void> {
  const rows = await executor
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.subflowId, subflowId));
  for (const row of rows) {
    await deleteSubflowInstanceWith(executor, row.id);
  }
}

export async function getSubflowInstances(): Promise<InstanceRow[]> {
  return db
    .select()
    .from(subflowInstances)
    .orderBy(subflowInstances.createdAt, subflowInstances.id);
}

function uniqueCopyKey(base: string, used: Set<string>): string {
  const normalised = base.trim() || "subflow-copy";
  if (!used.has(normalised)) return normalised;
  for (let suffix = 2; suffix < 10_000; suffix += 1) {
    const candidate = `${normalised}-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  throw new GraphQLError("Could not allocate a subflow key.", {
    extensions: { code: "INTERNAL_SERVER_ERROR" },
  });
}

/**
 * Creates an independent copy of a template. The copy gets its own negative
 * task id block and real task rows, so later edits never propagate back to the
 * original or to instances already placed from it.
 */
export async function forkSubflow(
  userId: number,
  sourceId: number,
  name?: string | null,
): Promise<SubflowRow> {
  const source = await loadTemplate(sourceId);

  const all = await db
    .select({ id: subflows.id, key: subflows.key })
    .from(subflows);
  const usedKeys = new Set(all.map((row) => row.key));
  const key = uniqueCopyKey(`${source.key}-copy`, usedKeys);

  const byKey = new Map<string, { id: number; version: number }>();
  const full = await db
    .select({
      id: subflows.id,
      key: subflows.key,
      version: subflows.version,
    })
    .from(subflows);
  for (const row of full)
    byKey.set(row.key, { id: row.id, version: row.version });

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(subflows)
      .values({
        ownerId: userId,
        key,
        name: name?.trim() || `${source.name} (copy)`,
        version: 1,
        definition: source.definition,
        inputMappings: source.inputMappings,
        outputMappings: source.outputMappings,
        maxDepth: source.maxDepth,
      })
      .returning();
    if (!created) {
      throw new GraphQLError("Could not create the copied subflow.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    const materialized = materializeStandardDefinition(
      source.definition,
      created.id,
      (refKey) => byKey.get(refKey) ?? null,
    );

    const [updated] = await tx
      .update(subflows)
      .set({
        definition: materialized.definition,
        updatedAt: new Date(),
      })
      .where(eq(subflows.id, created.id))
      .returning();

    await materializeTemplateTasks(tx, created.id, materialized.definition, {
      authorId: userId,
    });

    return updated ?? created;
  });
}

export type { InstanceRow as SubflowInstanceRow };
