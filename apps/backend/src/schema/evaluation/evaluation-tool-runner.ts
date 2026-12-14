import { getTool, ToolNoMatchError } from "@repo/tools";
import type {
  ToolConfig,
  ToolOutputType,
  ToolStateEntry,
} from "@repo/tools";
import type {
  FlowTask,
  FlowToolExecution,
  FlowToolRunner,
} from "@repo/evaluation";

type JsonRecord = Record<string, unknown>;

/**
 * Tools that only read user data (or only manipulate the evaluation's own tool
 * state). These run against the real database/files for the evaluation owner.
 * `scan_files` is included but is forced into read-only mode below.
 */
const READ_ONLY_TOOLS = new Set([
  "end_flow",
  "find_category",
  "find_file",
  "find_files",
  "find_folder",
  "find_folders",
  "find_todo",
  "find_todos",
  "read_audio_file",
  "read_image_file",
  "read_other_file",
  "read_plaintext_file",
  "read_text_file",
  "read_video_file",
  "scan_files",
  "filter_tool_state",
  "switch",
  // Model-only state refinement; it never touches user data.
  "refine_prompt",
]);

const TODO_MUTATIONS = new Set([
  "archive_todo",
  "create_todo",
  "delete_todo",
  "delete_todos_older_than",
  "mark_todo_done",
  "update_todo",
]);

const FILE_MUTATIONS = new Set([
  "create_file",
  "create_folder",
  "delete_file_entry",
  "detect_file_type",
  "move_files",
  "update_file_metadata",
]);

interface TodoOverlay {
  deleted: Set<number>;
  patches: Map<number, JsonRecord>;
  created: JsonRecord[];
}

interface FileOverlay {
  deleted: Set<number>;
  patches: Map<number, JsonRecord>;
  created: JsonRecord[];
}

function isRecord(value: unknown): value is JsonRecord {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function booleanValue(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function configOf(task: FlowTask): JsonRecord {
  return isRecord(task.toolConfig) ? task.toolConfig : {};
}

function liftWarnings(
  execution: FlowToolExecution,
  output: unknown,
): string[] {
  const warnings = [...(execution.warnings ?? [])];
  if (isRecord(output) && Array.isArray(output.warnings)) {
    for (const warning of output.warnings) {
      if (typeof warning === "string" && warning.trim()) {
        warnings.push(warning);
      }
    }
  }
  return warnings;
}

/**
 * Evaluations cannot wait for a person, so a tool-initiated question resolves
 * deterministically to its recommended option (or the first option).
 */
function answerAsk(execution: FlowToolExecution): FlowToolExecution {
  const ask = execution.ask;
  if (!ask || ask.options.length === 0) return execution;

  const chosen =
    ask.options.find((option) => option.id === ask.recommendedOptionId) ??
    ask.options[0]!;
  const rest: FlowToolExecution = { ...execution };
  delete rest.ask;
  const warnings = [
    ...(execution.warnings ?? []),
    `Evaluation auto-answered "${ask.prompt}" with "${chosen.label}".`,
  ];

  if (chosen.nextStates && chosen.nextStates.length > 0) {
    return {
      ...rest,
      warnings,
      nextState: undefined,
      foreach: {
        items: chosen.nextStates.map((state) => ({
          refine_task: { state },
        })),
        itemStates: chosen.nextStates,
      },
    };
  }

  return chosen.nextState !== undefined
    ? { ...rest, warnings, nextState: chosen.nextState }
    : { ...rest, warnings };
}

function replaceInToolState(
  toolState: Record<string, unknown>[],
  kind: "todo" | "file" | "folder",
  id: number,
  next: JsonRecord,
): Record<string, unknown>[] {
  const singular = kind;
  const plural =
    kind === "todo" ? "todos" : kind === "file" ? "files" : "folders";

  return toolState.map((value) => {
    if (!isRecord(value)) return value;
    let changed = false;
    const entry: JsonRecord = { ...value };

    const single = value[singular];
    if (isRecord(single) && numberValue(single.id) === id) {
      entry[singular] = next;
      changed = true;
    }

    const list = value[plural];
    if (Array.isArray(list)) {
      const replaced = list.map((item) =>
        isRecord(item) && numberValue(item.id) === id ? next : item,
      );
      if (replaced.some((item, index) => item !== list[index])) {
        entry[plural] = replaced;
        changed = true;
      }
    }

    return changed ? entry : value;
  });
}

function removeFromToolState(
  toolState: Record<string, unknown>[],
  kind: "todo" | "file" | "folder",
  id: number,
): Record<string, unknown>[] {
  const singular = kind;
  const plural =
    kind === "todo" ? "todos" : kind === "file" ? "files" : "folders";

  return toolState.map((value) => {
    if (!isRecord(value)) return value;
    let changed = false;
    const entry: JsonRecord = { ...value };

    const single = value[singular];
    if (isRecord(single) && numberValue(single.id) === id) {
      entry[singular] = null;
      entry.matched = false;
      changed = true;
    }

    const list = value[plural];
    if (Array.isArray(list)) {
      const kept = list.filter(
        (item) => !(isRecord(item) && numberValue(item.id) === id),
      );
      if (kept.length !== list.length) {
        entry[plural] = kept;
        entry.matched = kept.length > 0;
        changed = true;
      }
    }

    return changed ? entry : value;
  });
}

function firstReference(
  toolState: Record<string, unknown>[],
  singular: "todo" | "file" | "folder",
): JsonRecord | null {
  const plural =
    singular === "todo" ? "todos" : singular === "file" ? "files" : "folders";

  for (const value of toolState) {
    if (!isRecord(value)) continue;
    const single = value[singular];
    if (isRecord(single) && numberValue(single.id) != null) return single;
    const list = value[plural];
    if (Array.isArray(list)) {
      for (const item of list) {
        if (isRecord(item) && numberValue(item.id) != null) return item;
      }
    }
  }
  return null;
}

function referenceById(
  toolState: Record<string, unknown>[],
  singular: "todo" | "file" | "folder",
  id: number,
): JsonRecord | null {
  const plural =
    singular === "todo" ? "todos" : singular === "file" ? "files" : "folders";

  for (const value of toolState) {
    if (!isRecord(value)) continue;
    const single = value[singular];
    if (isRecord(single) && numberValue(single.id) === id) return single;
    const list = value[plural];
    if (Array.isArray(list)) {
      for (const item of list) {
        if (isRecord(item) && numberValue(item.id) === id) return item;
      }
    }
  }
  return null;
}

function applyPatch(base: JsonRecord, patch: JsonRecord): JsonRecord {
  const next: JsonRecord = { ...base, ...patch };
  // Keep the alias fields consistent for templates and judges.
  if (patch.doByDate !== undefined) next.date = patch.doByDate;
  if (patch.dueDate !== undefined) next.doByDate = patch.dueDate;
  return next;
}

function applyTodoOverlay(
  execution: FlowToolExecution,
  toolKey: string,
  overlay: TodoOverlay,
): FlowToolExecution {
  const decorate = (value: unknown): JsonRecord | null => {
    if (!isRecord(value)) return null;
    const id = numberValue(value.id);
    if (id != null && overlay.deleted.has(id)) return null;
    const patch = id != null ? overlay.patches.get(id) : undefined;
    return patch ? applyPatch(value, patch) : value;
  };

  const output = isRecord(execution.output) ? execution.output : null;
  if (!output) return execution;

  if (toolKey === "find_todo") {
    let todo = decorate(output.todo);
    if (!todo && overlay.created.length > 0) {
      todo = overlay.created.find(
        (candidate) => !overlay.deleted.has(numberValue(candidate.id) ?? 0),
      ) ?? null;
    }
    const nextOutput = {
      ...output,
      todo,
      matched: todo != null,
      ...(todo == null ? { warning: "the matching todo was removed during the evaluation" } : {}),
    };
    const nextAppend = isRecord(execution.toolStateAppend)
      ? { ...execution.toolStateAppend, todo, matched: todo != null }
      : execution.toolStateAppend;
    return { ...execution, output: nextOutput, toolStateAppend: nextAppend };
  }

  if (toolKey === "find_todos") {
    const seen = new Set<number>();
    const todos: JsonRecord[] = [];
    const real = Array.isArray(output.todos) ? output.todos : [];
    for (const value of real) {
      const todo = decorate(value);
      const id = todo ? numberValue(todo.id) : null;
      if (!todo || (id != null && seen.has(id))) continue;
      if (id != null) seen.add(id);
      todos.push(todo);
    }
    for (const created of overlay.created) {
      const id = numberValue(created.id);
      if (id != null && (seen.has(id) || overlay.deleted.has(id))) continue;
      todos.push(created);
      if (id != null) seen.add(id);
    }
    const nextOutput = {
      ...output,
      todos,
      candidates: Array.isArray(output.candidates)
        ? output.candidates.filter((value) => decorate(value) != null)
        : output.candidates,
      matched: todos.length > 0,
    };
    const nextAppend = isRecord(execution.toolStateAppend)
      ? { ...execution.toolStateAppend, todos, matched: todos.length > 0 }
      : execution.toolStateAppend;
    return { ...execution, output: nextOutput, toolStateAppend: nextAppend };
  }

  return execution;
}

function applyFileOverlay(
  execution: FlowToolExecution,
  toolKey: string,
  overlay: FileOverlay,
): FlowToolExecution {
  const decorate = (value: unknown): JsonRecord | null => {
    if (!isRecord(value)) return null;
    const id = numberValue(value.id);
    if (id != null && overlay.deleted.has(id)) return null;
    const patch = id != null ? overlay.patches.get(id) : undefined;
    return patch ? applyPatch(value, patch) : value;
  };

  const output = isRecord(execution.output) ? execution.output : null;
  if (!output) return execution;

  const singular =
    toolKey === "find_file" || toolKey === "find_folder"
      ? toolKey === "find_file"
        ? "file"
        : "folder"
      : null;

  if (singular) {
    let item = decorate(output[singular]);
    if (!item && overlay.created.length > 0) {
      item = overlay.created.find((candidate) => {
        const id = numberValue(candidate.id);
        return id == null || !overlay.deleted.has(id);
      }) ?? null;
    }
    const nextOutput = {
      ...output,
      [singular]: item,
      matched: item != null,
    };
    const nextAppend = isRecord(execution.toolStateAppend)
      ? { ...execution.toolStateAppend, [singular]: item, matched: item != null }
      : execution.toolStateAppend;
    return { ...execution, output: nextOutput, toolStateAppend: nextAppend };
  }

  const plural =
    toolKey === "find_files"
      ? "files"
      : toolKey === "find_folders"
        ? "folders"
        : null;
  if (!plural) return execution;

  const seen = new Set<number>();
  const items: JsonRecord[] = [];
  const real = Array.isArray(output[plural]) ? output[plural] : [];
  for (const value of real) {
    const item = decorate(value);
    const id = item ? numberValue(item.id) : null;
    if (!item || (id != null && seen.has(id))) continue;
    if (id != null) seen.add(id);
    items.push(item);
  }
  for (const created of overlay.created) {
    const id = numberValue(created.id);
    if (id != null && (seen.has(id) || overlay.deleted.has(id))) continue;
    items.push(created);
    if (id != null) seen.add(id);
  }
  const nextOutput = {
    ...output,
    [plural]: items,
    matched: items.length > 0,
  };
  const nextAppend = isRecord(execution.toolStateAppend)
    ? { ...execution.toolStateAppend, [plural]: items, matched: items.length > 0 }
    : execution.toolStateAppend;
  return { ...execution, output: nextOutput, toolStateAppend: nextAppend };
}

export interface EvaluationToolRunnerOptions {
  userId: number;
  generationModel?: string | null;
  decisionModel?: string | null;
}

/**
 * Executes getter tools against the evaluation owner's real data. Mutating
 * tools are simulated: they update the in-memory tool state and a small
 * overlay so later finders observe the simulated change, but the database and
 * files are never modified.
 */
export function createEvaluationToolRunner(
  options: EvaluationToolRunnerOptions,
): FlowToolRunner {
  const todoOverlay: TodoOverlay = {
    deleted: new Set(),
    patches: new Map(),
    created: [],
  };
  const fileOverlay: FileOverlay = {
    deleted: new Set(),
    patches: new Map(),
    created: [],
  };
  let nextSimulatedId = -1;

  const simulateId = () => nextSimulatedId--;

  const warning = (toolKey: string): string[] => [
    `Simulated "${toolKey}": the evaluation did not change real data.`,
  ];

  async function simulateTodoMutation(
    toolKey: string,
    task: FlowTask,
    toolState: Record<string, unknown>[],
  ): Promise<FlowToolExecution> {
    const config = configOf(task);
    const id = numberValue(config.id);
    const reference = id != null
      ? referenceById(toolState, "todo", id)
      : firstReference(toolState, "todo");
    const resolvedId =
      id ?? (reference ? numberValue(reference.id) : null) ?? simulateId();

    if (toolKey === "create_todo") {
      const name = stringValue(config.name) ?? "Simulated todo";
      const todo: JsonRecord = {
        id: simulateId(),
        name,
        description: stringValue(config.description) ?? "",
        done: booleanValue(config.done) ?? false,
        doByDate:
          stringValue(config.doByDate) ??
          stringValue(config.date) ??
          stringValue(config.dueDate) ??
          null,
        archivedAt: null,
        createdAt: new Date().toISOString(),
        authorId: options.userId,
        actorId: numberValue(config.actorId) ?? options.userId,
        categories: [],
        simulated: true,
      };
      todoOverlay.created.push(todo);
      return {
        output: { todo, simulated: true },
        summary: `Created todo "${name}" (simulated)`,
        warnings: warning(toolKey),
      };
    }

    if (toolKey === "delete_todos_older_than") {
      return {
        output: {
          simulated: true,
          dryRun: true,
          matched: 0,
          deleted: 0,
          warning:
            "delete_todos_older_than runs in simulated dry-run mode during evaluations",
        },
        summary:
          "Simulated delete_todos_older_than without deleting any todos",
        warnings: warning(toolKey),
      };
    }

    const base: JsonRecord = reference && isRecord(reference)
      ? { ...reference }
      : {
          id: resolvedId,
          name: stringValue(config.name) ?? `Todo ${resolvedId}`,
          description: stringValue(config.description) ?? "",
          done: false,
          simulated: true,
        };

    if (toolKey === "delete_todo") {
      todoOverlay.deleted.add(resolvedId);
      todoOverlay.created = todoOverlay.created.filter(
        (todo) => numberValue(todo.id) !== resolvedId,
      );
      const name = stringValue(base.name) ?? `Todo ${resolvedId}`;
      return {
        output: { id: resolvedId, name, simulated: true },
        summary: `Deleted todo "${name}" (simulated)`,
        toolState: removeFromToolState(
          toolState,
          "todo",
          resolvedId,
        ),
        warnings: warning(toolKey),
      };
    }

    const patch: JsonRecord = {};
    if (toolKey === "mark_todo_done") {
      patch.done = booleanValue(config.done) ?? true;
    } else if (toolKey === "archive_todo") {
      patch.archivedAt =
        (booleanValue(config.archived) ?? true)
          ? new Date().toISOString()
          : null;
    } else {
      for (const key of [
        "name",
        "description",
        "doByDate",
        "date",
        "dueDate",
        "done",
        "actorId",
      ] as const) {
        if (config[key] !== undefined) patch[key] = config[key];
      }
      if (config.categories !== undefined) patch.categories = config.categories;
      if (config.category !== undefined) patch.category = config.category;
    }

    const updated = applyPatch(base, patch);
    todoOverlay.patches.set(resolvedId, {
      ...(todoOverlay.patches.get(resolvedId) ?? {}),
      ...patch,
    });
    todoOverlay.created = todoOverlay.created.map((todo) =>
      numberValue(todo.id) === resolvedId ? { ...todo, ...patch } : todo,
    );

    return {
      output: { todo: updated, simulated: true },
      summary: `Updated todo "${String(updated.name ?? resolvedId)}" (simulated)`,
      toolState: replaceInToolState(toolState, "todo", resolvedId, updated),
      warnings: warning(toolKey),
    };
  }

  async function simulateFileMutation(
    toolKey: string,
    task: FlowTask,
    toolState: Record<string, unknown>[],
  ): Promise<FlowToolExecution> {
    const config = configOf(task);
    const configId =
      numberValue(config.id) ??
      numberValue(config.fileId) ??
      numberValue(config.folderId);
    const reference =
      configId != null
        ? referenceById(toolState, "file", configId) ??
          referenceById(toolState, "folder", configId)
        : firstReference(toolState, "file") ??
          firstReference(toolState, "folder");
    const resolvedId =
      configId ?? (reference ? numberValue(reference.id) : null) ?? simulateId();

    if (toolKey === "create_file" || toolKey === "create_folder") {
      const isFolder = toolKey === "create_folder";
      const name =
        stringValue(config.name) ??
        (isFolder ? "Simulated folder" : "simulated-file.txt");
      const path = stringValue(config.path) ?? name;
      const item: JsonRecord = {
        id: simulateId(),
        name,
        path,
        kind: isFolder ? "folder" : "file",
        fileType: isFolder ? null : (stringValue(config.fileType) ?? "plaintext"),
        size: 0,
        simulated: true,
      };
      fileOverlay.created.push(item);
      return {
        output: { [isFolder ? "folder" : "file"]: item, simulated: true },
        summary: `Created ${isFolder ? "folder" : "file"} "${path}" (simulated)`,
        warnings: warning(toolKey),
      };
    }

    if (toolKey === "delete_file_entry") {
      fileOverlay.deleted.add(resolvedId);
      fileOverlay.created = fileOverlay.created.filter(
        (item) => numberValue(item.id) !== resolvedId,
      );
      const kind = reference && reference.kind === "folder" ? "folder" : "file";
      const name = stringValue(reference?.name) ?? String(resolvedId);
      return {
        output: { id: resolvedId, name, kind, simulated: true },
        summary: `Deleted ${kind} "${name}" (simulated)`,
        toolState: removeFromToolState(toolState, kind, resolvedId),
        warnings: warning(toolKey),
      };
    }

    const base: JsonRecord = reference
      ? { ...reference }
      : {
          id: resolvedId,
          name: stringValue(config.name) ?? String(resolvedId),
          simulated: true,
        };

    const patch: JsonRecord = {};
    for (const key of [
      "name",
      "description",
      "tags",
      "fileType",
      "mimeType",
      "path",
      "parentId",
    ] as const) {
      if (config[key] !== undefined) patch[key] = config[key];
    }

    if (toolKey === "detect_file_type") {
      patch.fileType = stringValue(config.fileType) ?? "plaintext";
      patch.mimeType = stringValue(config.mimeType) ?? "text/plain";
    }

    const updated = applyPatch(base, patch);
    const kind = base.kind === "folder" ? "folder" : "file";
    fileOverlay.patches.set(resolvedId, {
      ...(fileOverlay.patches.get(resolvedId) ?? {}),
      ...patch,
    });
    fileOverlay.created = fileOverlay.created.map((item) =>
      numberValue(item.id) === resolvedId ? { ...item, ...patch } : item,
    );

    return {
      output: {
        [kind]: updated,
        ...(toolKey === "move_files"
          ? { moved: 1, simulated: true }
          : { simulated: true }),
      },
      summary: `Updated ${kind} "${String(updated.name ?? resolvedId)}" (simulated)`,
      toolState: replaceInToolState(toolState, kind, resolvedId, updated),
      warnings: warning(toolKey),
    };
  }

  return {
    async run({ task, state, toolState }) {
      const toolKey = task.toolKey ?? "";
      if (!toolKey) {
        return {
          output: { error: "tool task has no toolKey" },
          summary: "Tool task has no toolKey",
          toolStateAppend: {
            text: "[evaluation] tool task has no toolKey",
          },
          warnings: ["Skipped a tool task without a toolKey."],
        };
      }

      if (TODO_MUTATIONS.has(toolKey)) {
        return simulateTodoMutation(toolKey, task, toolState);
      }
      if (FILE_MUTATIONS.has(toolKey)) {
        return simulateFileMutation(toolKey, task, toolState);
      }

      if (!READ_ONLY_TOOLS.has(toolKey)) {
        const definition = getTool(toolKey)?.definition;
        return {
          output: { simulated: true, toolKey },
          summary: `Simulated "${definition?.name ?? toolKey}" (real data unchanged)`,
          toolStateAppend: {
            text: `[evaluation] simulated ${toolKey}; real data was not changed`,
          },
          warnings: warning(toolKey),
        };
      }

      const tool = getTool(toolKey);
      if (!tool) {
        return {
          output: { error: `unknown tool "${toolKey}"` },
          summary: `Unknown tool "${toolKey}"`,
          toolStateAppend: { text: `[evaluation] unknown tool ${toolKey}` },
          warnings: [`Unknown tool "${toolKey}" was skipped.`],
        };
      }

      const baseConfig = configOf(task);
      const config: ToolConfig =
        toolKey === "scan_files"
          ? { ...baseConfig, apply: false }
          : baseConfig;
      const warnings: string[] = [];
      if (toolKey === "scan_files" && baseConfig.apply !== false) {
        warnings.push(
          "scan_files ran with apply=false so the evaluation does not index or move files.",
        );
      }

      try {
        const execution = await tool.execute({
          userId: options.userId,
          runId: "evaluation",
          taskId: task.id,
          queuedTaskId: 0,
          state,
          toolState: toolState as ToolStateEntry[],
          // Evaluations treat foreach as one aggregate step so the results
          // land in tool state instead of spawning queued tasks.
          outputType: "normal" as ToolOutputType,
          config,
          model: options.generationModel ?? null,
          decisionModel: options.decisionModel ?? null,
        });
        const withWarnings: FlowToolExecution = answerAsk({
          ...execution,
          warnings: [...warnings, ...liftWarnings(execution, execution.output)],
        });

        if (toolKey.startsWith("find_todo")) {
          return applyTodoOverlay(withWarnings, toolKey, todoOverlay);
        }
        if (
          toolKey === "find_file" ||
          toolKey === "find_files" ||
          toolKey === "find_folder" ||
          toolKey === "find_folders"
        ) {
          return applyFileOverlay(withWarnings, toolKey, fileOverlay);
        }
        return withWarnings;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const noMatch = err instanceof ToolNoMatchError;
        const emptyAppend =
          toolKey === "find_todos"
            ? { todos: [], matched: false }
            : toolKey === "find_todo"
              ? { todo: null, matched: false }
              : toolKey === "find_files"
                ? { files: [], matched: false }
                : toolKey === "find_file"
                  ? { file: null, matched: false }
                  : toolKey === "find_folders"
                    ? { folders: [], matched: false }
                    : toolKey === "find_folder"
                      ? { folder: null, matched: false }
                      : null;

        return {
          output: {
            error: message,
            ...(noMatch ? { matched: false } : {}),
          },
          summary: noMatch
            ? `${toolKey}: ${message}`
            : `${toolKey} failed: ${message}`,
          ...(emptyAppend
            ? { toolStateAppend: emptyAppend }
            : { toolStateAppend: { text: `[evaluation] ${toolKey} failed: ${message}` } }),
          warnings: [
            ...warnings,
            noMatch
              ? `"${toolKey}" found no match.`
              : `"${toolKey}" failed during the evaluation: ${message}`,
          ],
        };
      }
    },
  };
}
