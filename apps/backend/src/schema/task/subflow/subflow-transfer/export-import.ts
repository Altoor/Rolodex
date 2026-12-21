import { eq, inArray } from "drizzle-orm";
import {
  db,
  decisions,
  subflows,
  taskResults,
  tasks,
  userDecisionOptions,
} from "@repo/db";
import type {
  DecisionType,
  UserDecisionOptionKind,
} from "../../task/task-config";
import { remapSwitchConfig } from "../../task/task-transfer/remap";
import { assertKeyUnique, normaliseKey } from "../subflow-service";
import {
  MAX_PORTABLE_SLOT,
  normalizeFileDefinition,
} from "./normalize";
import {
  FORMAT,
  VERSION,
  subflowRefsFromDefinition,
} from "./types";

type TaskRecord = Record<string, unknown>;

function asRecord(value: unknown): TaskRecord | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as TaskRecord;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function uniqueKey(desired: string, used: Set<string>): string {
  const base = normaliseKey(desired) || "task";
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  for (let suffix = 2; suffix < 10_000; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  throw new Error(`Could not allocate a unique key for "${desired}"`);
}

function validSlot(value: unknown): number | null {
  const numeric = asNumber(value);
  return numeric != null && numeric >= 1 && numeric <= MAX_PORTABLE_SLOT
    ? numeric
    : null;
}

/**
 * Rewrites a `switch` config's numeric targets to portable task keys. Mirrors
 * `remapSwitchConfig`, which is used for the numeric internal definition.
 */
function remapSwitchKeys(
  config: unknown,
  mapTask: (taskId: number) => string | null,
): unknown {
  const record = asRecord(config);
  if (!record) return config;

  const cases = Array.isArray(record.cases)
    ? record.cases.map((entry) => {
        const row = asRecord(entry);
        const next = row ? asNumber(row.nextTaskId) : null;
        if (!row || next == null) return entry;
        return { ...row, nextTaskId: mapTask(next) };
      })
    : record.cases;

  const defaultId = asNumber(record.defaultTaskId);
  return defaultId == null
    ? { ...record, cases }
    : { ...record, cases, defaultTaskId: mapTask(defaultId) };
}

interface PortableIdentity {
  key: string;
  slot: number;
}

function assignIdentities(
  entries: TaskRecord[],
  usedKeys: Set<string>,
  usedSlots: Set<number>,
): Map<number, PortableIdentity> {
  const byId = new Map<number, PortableIdentity>();

  // Keys first so duplicate names get stable, readable suffixes.
  const keysById = new Map<number | null, string>();
  for (const entry of entries) {
    const id = asNumber(entry.id);
    const existing = typeof entry.key === "string" ? entry.key.trim() : "";
    let key: string;
    if (existing && !usedKeys.has(existing)) {
      usedKeys.add(existing);
      key = existing;
    } else {
      key = uniqueKey(
        existing || (typeof entry.name === "string" ? entry.name : "task"),
        usedKeys,
      );
    }
    keysById.set(id, key);
  }

  entries.forEach((entry, index) => {
    const id = asNumber(entry.id);
    if (id == null) return;
    let slot =
      validSlot(entry.slot) ?? (id > 0 ? validSlot(id) : null) ?? index + 1;
    if (slot > MAX_PORTABLE_SLOT) slot = ((slot - 1) % MAX_PORTABLE_SLOT) + 1;
    while (usedSlots.has(slot)) {
      slot = slot >= MAX_PORTABLE_SLOT ? 1 : slot + 1;
    }
    usedSlots.add(slot);
    byId.set(id, { key: keysById.get(id) ?? `task-${slot}`, slot });
  });

  return byId;
}

/** Exports a subflow (including its nested tasks) as a portable JSON file. */
export async function exportSubflowFile(
  id: number,
): Promise<Record<string, unknown>> {
  const [subflow] = await db
    .select()
    .from(subflows)
    .where(eq(subflows.id, id))
    .limit(1);

  if (!subflow) {
    throw new Error("Subflow not found");
  }

  const def = asRecord(subflow.definition);
  if (!def || !Array.isArray(def.tasks)) {
    throw new Error("Invalid subflow definition");
  }

  const taskList = asArray(def.tasks)
    .map(asRecord)
    .filter((task): task is TaskRecord => task != null);
  const embeddedDecisions = asArray(def.decisions)
    .map(asRecord)
    .filter((decision): decision is TaskRecord => decision != null);

  // Collect decision rows referenced by nested tasks.
  const decisionIds = [
    ...new Set(
      taskList
        .map((task) => asNumber(task.decisionId))
        .filter((value): value is number => value != null),
    ),
  ];

  const decisionRows =
    decisionIds.length > 0
      ? await db
          .select()
          .from(decisions)
          .where(inArray(decisions.id, decisionIds))
          .orderBy(decisions.id)
      : [];

  const usedTaskKeys = new Set<string>();
  const usedTaskSlots = new Set<number>();
  const taskIdentity = assignIdentities(
    taskList,
    usedTaskKeys,
    usedTaskSlots,
  );

  const usedDecisionKeys = new Set<string>();
  const usedDecisionSlots = new Set<number>();
  const decisionEntries: TaskRecord[] = [];
  for (const row of decisionRows) {
    const embedded = embeddedDecisions.find(
      (entry) => asNumber(entry.id) === row.id,
    );
    decisionEntries.push({ ...embedded, ...row, id: row.id });
  }
  for (const embedded of embeddedDecisions) {
    const id = asNumber(embedded.id);
    if (id == null || decisionRows.some((row) => row.id === id)) continue;
    decisionEntries.push(embedded);
  }
  const decisionIdentity = assignIdentities(
    decisionEntries,
    usedDecisionKeys,
    usedDecisionSlots,
  );

  const taskKey = (value: unknown): string | null => {
    const numeric = asNumber(value);
    if (numeric == null) return null;
    return taskIdentity.get(numeric)?.key ?? null;
  };
  const decisionKey = (value: unknown): string | null => {
    const numeric = asNumber(value);
    if (numeric == null) return null;
    return decisionIdentity.get(numeric)?.key ?? null;
  };

  const portableTasks = taskList.map((task) => {
    const id = asNumber(task.id);
    const identity = id == null ? null : taskIdentity.get(id);
    const { id: _id, ...rest } = task;
    const decisionId = decisionKey(task.decisionId);
    return {
      ...rest,
      key: identity?.key ?? uniqueKey(String(task.name ?? "task"), usedTaskKeys),
      slot: identity?.slot ?? 1,
      decisionId,
      fallbackTaskId: taskKey(task.fallbackTaskId),
      onTrueTaskId: taskKey(task.onTrueTaskId),
      onFalseTaskId: taskKey(task.onFalseTaskId),
      joinTaskId: taskKey(task.joinTaskId),
      ...(task.toolKey === "switch"
        ? {
            toolConfig: remapSwitchKeys(task.toolConfig, taskKey),
          }
        : {}),
      taskResults: asArray(task.taskResults).map((entry) => {
        const result = asRecord(entry);
        if (!result) return entry;
        return { ...result, resultTaskId: taskKey(result.resultTaskId) };
      }),
      userDecisionOptions: asArray(task.userDecisionOptions).map((entry) => {
        const option = asRecord(entry);
        if (!option) return entry;
        return { ...option, resultTaskId: taskKey(option.resultTaskId) };
      }),
    };
  });

  const portableDecisions = decisionEntries.map((decision) => {
    const id = asNumber(decision.id);
    const identity = id == null ? null : decisionIdentity.get(id);
    return {
      key: identity?.key ?? "decision",
      slot: identity?.slot ?? 1,
      name: typeof decision.name === "string" ? decision.name : "Decision",
      type: typeof decision.type === "string" ? decision.type : "choice",
      decisionPremise:
        typeof decision.decisionPremise === "string"
          ? decision.decisionPremise
          : "",
      instruction:
        typeof decision.instruction === "string" ? decision.instruction : "",
      options: Array.isArray(decision.options) ? decision.options : null,
      optionDescriptions: Array.isArray(decision.optionDescriptions)
        ? decision.optionDescriptions
        : null,
    };
  });

  const mapMappings = (value: unknown): unknown[] =>
    asArray(value).map((entry) => {
      const mapping = asRecord(entry);
      if (!mapping) return entry;
      return {
        ...mapping,
        subflowTaskId: taskKey(mapping.subflowTaskId),
      };
    });

  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    name: subflow.name,
    key: subflow.key,
    definitionVersion: subflow.version,
    tasks: portableTasks,
    decisions: portableDecisions,
    inputMappings: mapMappings(subflow.inputMappings),
    outputMappings: mapMappings(subflow.outputMappings),
    maxDepth: subflow.maxDepth,
    ...(def.entryTaskId != null
      ? { entryTaskId: taskKey(def.entryTaskId) }
      : {}),
    ...(typeof def.entryName === "string"
      ? { entryName: def.entryName }
      : {}),
    exits: asArray(def.exits).map((entry) => {
      const exit = asRecord(entry);
      if (!exit) return entry;
      return { ...exit, sourceTaskId: taskKey(exit.sourceTaskId) };
    }),
    subflowRefs: subflowRefsFromDefinition(def),
  };
}

/**
 * Imports a portable or legacy subflow file. Creates a new subflow row, the
 * nested tasks, and every embedded decision. Decision ids are always freshly
 * allocated: a file never binds to an unrelated decision that happens to share
 * its source id.
 */
export async function importSubflowFile(
  userId: number,
  data: unknown,
  _options: { reuseExisting?: boolean } = {},
): Promise<{ subflowId: number; taskIds: number[]; warnings: string[] }> {
  if (typeof data !== "object" || data == null || Array.isArray(data)) {
    throw new Error("Invalid subflow file format");
  }

  const file = data as Record<string, unknown>;
  if (file.format !== FORMAT) {
    throw new Error(`Unsupported subflow format: ${String(file.format)}`);
  }

  const normalized = normalizeFileDefinition(file);
  const definition = normalized.definition;
  const warnings = [...normalized.warnings];
  const taskList = asArray(definition.tasks)
    .map(asRecord)
    .filter((task): task is TaskRecord => task != null);
  const decisionList = asArray(definition.decisions)
    .map(asRecord)
    .filter((decision): decision is TaskRecord => decision != null);

  const key = normaliseKey(String(file.key ?? file.name ?? "imported-subflow"));
  // Keys are unique across the shared library; reject a conflicting import
  // before any tasks are created.
  await assertKeyUnique(key);

  return db.transaction(async (tx) => {
    // Decisions come first so tasks can point at their freshly allocated ids.
    const decisionIdMap = new Map<number, number>();
    for (const decision of decisionList) {
      const sourceId = asNumber(decision.id);
      if (sourceId == null) continue;
      const [created] = await tx
        .insert(decisions)
        .values({
          name:
            typeof decision.name === "string" ? decision.name : "Imported decision",
          type: (typeof decision.type === "string"
            ? decision.type
            : "choice") as DecisionType,
          decisionPremise:
            typeof decision.decisionPremise === "string"
              ? decision.decisionPremise
              : "",
          instruction:
            typeof decision.instruction === "string"
              ? decision.instruction
              : "",
          options: Array.isArray(decision.options)
            ? (decision.options as string[])
            : null,
          optionDescriptions: Array.isArray(decision.optionDescriptions)
            ? (decision.optionDescriptions as string[])
            : null,
          authorId: userId,
        })
        .returning({ id: decisions.id });
      if (!created) {
        throw new Error("Could not create a decision during subflow import");
      }
      decisionIdMap.set(sourceId, created.id);
    }

    const mapDecision = (value: unknown): number | null => {
      const source = asNumber(value);
      if (source == null) return null;
      return decisionIdMap.get(source) ?? null;
    };

    // First pass: create all nested tasks.
    const taskIdMap = new Map<number, number>();

    for (const task of taskList) {
      const taskValues = {
        name: (task.name as string) ?? "Untitled",
        type: (task.type as string) ?? "decision",
        decisionId: mapDecision(task.decisionId),
        fallbackTaskId: null,
        toolKey: (task.toolKey as string | null) ?? null,
        toolConfig: task.toolConfig,
        toolOutputType: (task.toolOutputType as string) ?? "normal",
        onTrueTaskId: null,
        onFalseTaskId: null,
        joinTaskId: null,
        model: (task.model as string | null) ?? null,
        decisionModel: (task.decisionModel as string | null) ?? null,
        decisionStateConfig: task.decisionStateConfig,
        forceUserDecideIfNoMatch:
          (task.forceUserDecideIfNoMatch as boolean) ?? true,
        canRunInParallel: (task.canRunInParallel as boolean) ?? true,
        prioritize: (task.prioritize as boolean) ?? false,
        userDecisionType: (task.userDecisionType as string) ?? "list",
        userDecisionConfig: task.userDecisionConfig,
      };

      const [created] = await tx
        .insert(tasks)
        .values(taskValues as never)
        .returning({ id: tasks.id });

      if (!created) {
        throw new Error("Could not create a task during subflow import");
      }
      taskIdMap.set(asNumber(task.id) as number, created.id);
    }

    const remapTaskId = (value: unknown): number | null => {
      const source = asNumber(value);
      if (source == null) return null;
      return taskIdMap.get(source) ?? null;
    };

    // Second pass: wire up internal references.
    for (const task of taskList) {
      const newId = taskIdMap.get(asNumber(task.id) as number);
      if (!newId) continue;

      const decisionId = mapDecision(task.decisionId);
      if (task.decisionId != null && decisionId == null) {
        warnings.push(
          `Task "${String(task.name ?? task.id)}" referenced a decision that is not in the file; it was cleared.`,
        );
      }

      await tx
        .update(tasks)
        .set({
          decisionId,
          fallbackTaskId: remapTaskId(task.fallbackTaskId),
          onTrueTaskId: remapTaskId(task.onTrueTaskId),
          onFalseTaskId: remapTaskId(task.onFalseTaskId),
          joinTaskId: remapTaskId(task.joinTaskId),
          ...(task.toolKey === "switch"
            ? {
                toolConfig: remapSwitchConfig(
                  task.toolConfig,
                  (oldId) => taskIdMap.get(oldId) ?? null,
                ),
              }
            : {}),
        })
        .where(eq(tasks.id, newId));

      // Task results
      const results = asArray(task.taskResults);
      if (results.length > 0) {
        await tx.insert(taskResults).values(
          results.map((entry) => {
            const result = asRecord(entry) ?? {};
            return {
              taskId: newId,
              type: (result.type as DecisionType) ?? "choice",
              option: (result.option as string | null) ?? null,
              scoreThreshold: (result.scoreThreshold as number | null) ?? null,
              probabilityThreshold:
                (result.probabilityThreshold as number | null) ?? null,
              confidenceThreshold:
                (result.confidenceThreshold as number | null) ?? null,
              resultTaskId: remapTaskId(result.resultTaskId),
              appendState: result.appendState === true,
            };
          }) as never,
        );
      }

      // User decision options
      const options = asArray(task.userDecisionOptions);
      if (options.length > 0) {
        await tx.insert(userDecisionOptions).values(
          options.map((entry, index) => {
            const option = asRecord(entry) ?? {};
            return {
              taskId: newId,
              kind: (option.kind as UserDecisionOptionKind) ?? "static",
              label: (option.label as string | null) ?? null,
              description: (option.description as string | null) ?? null,
              value: (option.value as string | null) ?? null,
              selector: option.selector ?? null,
              labelPath: (option.labelPath as string | null) ?? null,
              descriptionPath:
                (option.descriptionPath as string | null) ?? null,
              valuePath: (option.valuePath as string | null) ?? null,
              resultTaskId: remapTaskId(option.resultTaskId),
              appendState: option.appendState === true,
              sortOrder:
                typeof option.sortOrder === "number"
                  ? option.sortOrder
                  : index,
            };
          }) as never,
        );
      }
    }

    // Create the subflow row. The stored definition must use the new ids too,
    // otherwise exporting the imported flow again would emit stale links.
    const reimportedTasks = taskList.map((task) => ({
      ...task,
      id: taskIdMap.get(asNumber(task.id) as number) ?? task.id,
      decisionId: mapDecision(task.decisionId),
      fallbackTaskId: remapTaskId(task.fallbackTaskId),
      onTrueTaskId: remapTaskId(task.onTrueTaskId),
      onFalseTaskId: remapTaskId(task.onFalseTaskId),
      joinTaskId: remapTaskId(task.joinTaskId),
      toolConfig:
        task.toolKey === "switch"
          ? remapSwitchConfig(
              task.toolConfig,
              (oldId) => taskIdMap.get(oldId) ?? null,
            )
          : task.toolConfig,
      taskResults: asArray(task.taskResults).map((entry) => {
        const result = asRecord(entry);
        if (!result) return entry;
        return {
          ...result,
          resultTaskId: remapTaskId(result.resultTaskId),
        };
      }),
      userDecisionOptions: asArray(task.userDecisionOptions).map((entry) => {
        const option = asRecord(entry);
        if (!option) return entry;
        return {
          ...option,
          resultTaskId: remapTaskId(option.resultTaskId),
        };
      }),
    }));

    const reimportedDecisions = decisionList.map((decision) => ({
      ...decision,
      id:
        decisionIdMap.get(asNumber(decision.id) as number) ?? decision.id,
    }));

    const importedExits = asArray(definition.exits).flatMap((entry) => {
      const exit = asRecord(entry);
      if (!exit) return [];
      const sourceTaskId = remapTaskId(exit.sourceTaskId);
      if (sourceTaskId == null) return [];
      const id =
        typeof exit.id === "string" && exit.id.trim()
          ? exit.id
          : String(sourceTaskId);
      return [
        {
          id,
          name:
            typeof exit.name === "string" && exit.name.trim()
              ? exit.name
              : id,
          sourceTaskId,
          sourceHandle:
            typeof exit.sourceHandle === "string" ? exit.sourceHandle : null,
        },
      ];
    });

    const remapMappings = (value: unknown): unknown[] =>
      asArray(value).map((entry) => {
        const mapping = asRecord(entry);
        if (!mapping) return entry;
        return {
          ...mapping,
          subflowTaskId: remapTaskId(mapping.subflowTaskId),
        };
      });

    const importedDefinition: Record<string, unknown> = {
      format: "rolodex-tasks",
      version: 1,
      tasks: reimportedTasks,
      decisions: reimportedDecisions,
    };
    if (Array.isArray(definition.subflowRefs)) {
      importedDefinition.subflowRefs = definition.subflowRefs;
    }
    const entryTaskId = remapTaskId(definition.entryTaskId);
    if (entryTaskId != null) importedDefinition.entryTaskId = entryTaskId;
    if (typeof definition.entryName === "string") {
      importedDefinition.entryName = definition.entryName;
    }
    if (importedExits.length > 0) importedDefinition.exits = importedExits;
    if (Array.isArray(definition.inputMappings)) {
      importedDefinition.inputMappings = remapMappings(
        definition.inputMappings,
      );
    }
    if (Array.isArray(definition.outputMappings)) {
      importedDefinition.outputMappings = remapMappings(
        definition.outputMappings,
      );
    }

    const [subflow] = await tx
      .insert(subflows)
      .values({
        ownerId: userId,
        key,
        name: (file.name as string) ?? "Imported Subflow",
        definition: importedDefinition,
        inputMappings: importedDefinition.inputMappings ?? [],
        outputMappings: importedDefinition.outputMappings ?? [],
        maxDepth:
          typeof file.maxDepth === "number" && file.maxDepth > 0
            ? file.maxDepth
            : 5,
      })
      .returning({ id: subflows.id });

    if (!subflow) {
      throw new Error("Could not create subflow during import");
    }

    return {
      subflowId: subflow.id,
      taskIds: [...taskIdMap.values()],
      warnings,
    };
  });
}
