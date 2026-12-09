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
  FORMAT,
  definitionFromFile,
  subflowRefsFromDefinition,
  type SubflowDefinitionFile,
  type SubflowTask,
  VERSION,
} from "./types";

/** Exports a subflow (including its nested tasks) as a JSON file blob. */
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

  const def = subflow.definition;
  if (
    def == null ||
    typeof def !== "object" ||
    Array.isArray(def) ||
    !Array.isArray((def as Record<string, unknown>).tasks)
  ) {
    throw new Error("Invalid subflow definition");
  }

  const definition = def as Record<string, unknown>;
  const taskList = definition.tasks as Array<Record<string, unknown>>;

  // Collect decision IDs referenced by nested tasks
  const decisionIds = [
    ...new Set(
      taskList
        .map((t) => t.decisionId)
        .filter((id): id is number => id != null),
    ),
  ];

  let decisionRows: Array<{
    id: number;
    name: string;
    type: string;
    decisionPremise: string;
    instruction: string;
    options: string[] | null;
    optionDescriptions: string[] | null;
  }> = [];

  if (decisionIds.length > 0) {
    decisionRows = await db
      .select()
      .from(decisions)
      .where(inArray(decisions.id, decisionIds))
      .orderBy(decisions.id);
  }

  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    name: subflow.name,
    key: subflow.key,
    definitionVersion: subflow.version,
    tasks: taskList.map((task) => ({
      id: task.id as number,
      name: task.name as string,
      type: task.type as string,
      decisionId: task.decisionId as number | null,
      fallbackTaskId: task.fallbackTaskId as number | null,
      toolKey: task.toolKey as string | null,
      toolConfig: task.toolConfig,
      toolOutputType: task.toolOutputType as string,
      onTrueTaskId: task.onTrueTaskId as number | null,
      onFalseTaskId: task.onFalseTaskId as number | null,
      joinTaskId: task.joinTaskId as number | null,
      model: task.model as string | null,
      decisionModel: task.decisionModel as string | null,
      decisionStateConfig: task.decisionStateConfig,
      forceUserDecideIfNoMatch: task.forceUserDecideIfNoMatch as boolean,
      canRunInParallel: task.canRunInParallel as boolean,
      prioritize: task.prioritize as boolean,
      userDecisionType: task.userDecisionType as string,
      userDecisionConfig: task.userDecisionConfig,
      ...(typeof task.subflowKey === "string" && task.subflowKey
        ? { subflowKey: task.subflowKey }
        : {}),
      ...(typeof task.subflowVersion === "number"
        ? { subflowVersion: task.subflowVersion }
        : {}),
      taskResults: (
        (task.taskResults as Array<Record<string, unknown>>) ?? []
      ).map((r) => ({
        type: r.type as string,
        option: r.option as string | null,
        scoreThreshold: r.scoreThreshold as number | null,
        probabilityThreshold: r.probabilityThreshold as number | null,
        confidenceThreshold: r.confidenceThreshold as number | null,
        resultTaskId: r.resultTaskId as number | null,
        appendState: r.appendState as boolean,
      })),
      userDecisionOptions: (
        (task.userDecisionOptions as Array<Record<string, unknown>>) ?? []
      ).map((o) => ({
        kind: o.kind as string,
        label: o.label as string | null,
        description: o.description as string | null,
        value: o.value as string | null,
        selector: o.selector,
        labelPath: o.labelPath as string | null,
        descriptionPath: o.descriptionPath as string | null,
        valuePath: o.valuePath as string | null,
        resultTaskId: o.resultTaskId as number | null,
        appendState: o.appendState as boolean,
        sortOrder: o.sortOrder as number,
      })),
    })),
    decisions: decisionRows.map((d) => ({
      id: d.id,
      name: d.name,
      type: d.type,
      decisionPremise: d.decisionPremise,
      instruction: d.instruction,
      options: d.options,
      optionDescriptions: d.optionDescriptions,
    })),
    inputMappings: subflow.inputMappings
      ? (subflow.inputMappings as Array<Record<string, unknown>>)
      : [],
    outputMappings: subflow.outputMappings
      ? (subflow.outputMappings as Array<Record<string, unknown>>)
      : [],
    maxDepth: subflow.maxDepth,
    ...(typeof definition.entryTaskId === "number"
      ? { entryTaskId: definition.entryTaskId }
      : {}),
    ...(typeof definition.entryName === "string"
      ? { entryName: definition.entryName }
      : {}),
    exits: Array.isArray(definition.exits) ? definition.exits : [],
    subflowRefs: subflowRefsFromDefinition(def),
  };
}

/**
 * Imports a subflow file. Creates a new subflow row and the nested tasks.
 * When `reuseExisting` is true, references to existing tasks outside the file
 * are kept.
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

  const warnings: string[] = [];
  const taskList = (file.tasks as Array<Record<string, unknown>>) ?? [];
  const key = normaliseKey(String(file.key ?? file.name ?? "imported-subflow"));
  // Keys are unique across the shared library; reject a conflicting import
  // before any tasks are created.
  await assertKeyUnique(key);

  return db.transaction(async (tx) => {
    // First pass: create all nested tasks
    const taskIdMap = new Map<number, number>();

    for (const task of taskList) {
      const taskValues = {
        name: (task.name as string) ?? "Untitled",
        type: (task.type as string) ?? "decision",
        decisionId: (task.decisionId as number | null) ?? null,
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
        .values(taskValues as any)
        .returning({ id: tasks.id });

      if (!created) {
        throw new Error("Could not create a task during subflow import");
      }
      taskIdMap.set(task.id as number, created.id);
    }

    // Second pass: wire up internal references
    for (const task of taskList) {
      const newId = taskIdMap.get(task.id as number);
      if (!newId) continue;

      const remap = (oldId: number | null): number | null => {
        if (oldId == null) return null;
        return taskIdMap.get(oldId) ?? null;
      };

      await tx
        .update(tasks)
        .set({
          fallbackTaskId: remap(task.fallbackTaskId as number | null),
          onTrueTaskId: remap(task.onTrueTaskId as number | null),
          onFalseTaskId: remap(task.onFalseTaskId as number | null),
          joinTaskId: remap(task.joinTaskId as number | null),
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
      const results =
        (task.taskResults as Array<Record<string, unknown>>) ?? [];
      if (results.length > 0) {
        await tx.insert(taskResults).values(
          results.map((r) => ({
            taskId: newId,
            type: r.type as DecisionType,
            option: r.option as string | null,
            scoreThreshold: r.scoreThreshold as number | null,
            probabilityThreshold: r.probabilityThreshold as number | null,
            confidenceThreshold: r.confidenceThreshold as number | null,
            resultTaskId: remap(r.resultTaskId as number | null),
            appendState: r.appendState as boolean,
          })) as unknown as any,
        );
      }

      // User decision options
      const options =
        (task.userDecisionOptions as Array<Record<string, unknown>>) ?? [];
      if (options.length > 0) {
        await tx.insert(userDecisionOptions).values(
          options.map((o, index) => ({
            taskId: newId,
            kind: o.kind as UserDecisionOptionKind,
            label: o.label as string | null,
            description: o.description as string | null,
            value: o.value as string | null,
            selector: o.selector,
            labelPath: o.labelPath as string | null,
            descriptionPath: o.descriptionPath as string | null,
            valuePath: o.valuePath as string | null,
            resultTaskId: remap(o.resultTaskId as number | null),
            appendState: o.appendState as boolean,
            sortOrder: o.sortOrder as number,
          })) as unknown as any,
        );
      }
    }

    // Create the subflow row. The stored definition must use the new ids too,
    // otherwise exporting the imported flow again would emit stale links.
    const remapImportedId = (value: unknown): number | null =>
      typeof value === "number" ? (taskIdMap.get(value) ?? null) : null;
    const reimportedTasks = taskList.map((task) => {
      const remap = (value: unknown): number | null => remapImportedId(value);
      return {
        ...task,
        id: taskIdMap.get(task.id as number) ?? task.id,
        fallbackTaskId: remap(task.fallbackTaskId),
        onTrueTaskId: remap(task.onTrueTaskId),
        onFalseTaskId: remap(task.onFalseTaskId),
        joinTaskId: remap(task.joinTaskId),
        toolConfig:
          task.toolKey === "switch"
            ? remapSwitchConfig(
                task.toolConfig,
                (oldId) => taskIdMap.get(oldId) ?? null,
              )
            : task.toolConfig,
        taskResults: (
          (task.taskResults as Array<Record<string, unknown>>) ?? []
        ).map((result) => ({
          ...result,
          resultTaskId: remap(result.resultTaskId),
        })),
        userDecisionOptions: (
          (task.userDecisionOptions as Array<Record<string, unknown>>) ?? []
        ).map((option) => ({
          ...option,
          resultTaskId: remap(option.resultTaskId),
        })),
      };
    });
    const importedExits = Array.isArray(file.exits)
      ? (file.exits as Array<Record<string, unknown>>).flatMap((exit) => {
          if (exit == null || typeof exit !== "object") return [];
          const sourceTaskId = remapImportedId(exit.sourceTaskId);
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
                typeof exit.sourceHandle === "string"
                  ? exit.sourceHandle
                  : null,
            },
          ];
        })
      : undefined;

    const definition = definitionFromFile({
      ...(file as unknown as SubflowDefinitionFile),
      tasks: reimportedTasks as unknown as SubflowTask[],
      decisions: ((file.decisions as Array<Record<string, unknown>>) ?? []).map(
        (d) => ({
          ...d,
          id: taskIdMap.get(d.id as number) ?? (d.id as number),
        }),
      ) as SubflowDefinitionFile["decisions"],
      entryTaskId: remapImportedId(file.entryTaskId),
      ...(typeof file.entryName === "string"
        ? { entryName: file.entryName }
        : {}),
      ...(importedExits != null ? { exits: importedExits } : {}),
    });

    const [subflow] = await tx
      .insert(subflows)
      .values({
        ownerId: userId,
        key,
        name: (file.name as string) ?? "Imported Subflow",
        definition,
        inputMappings: (file.inputMappings as unknown[]) ?? [],
        outputMappings: (file.outputMappings as unknown[]) ?? [],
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
