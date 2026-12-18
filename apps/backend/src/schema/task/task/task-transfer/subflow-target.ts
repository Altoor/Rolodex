import type { SubflowTask } from "../../subflow/subflow-transfer/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Appends imported tasks to a subflow definition.
 *
 * Tasks already present in the definition are ignored, so re-pasting the same
 * task never duplicates it. Returns `null` when there is nothing to add, which
 * lets the importer skip the update entirely.
 */
export function mergeTasksIntoSubflowDefinition(
  definition: unknown,
  tasks: SubflowTask[],
): Record<string, unknown> | null {
  if (tasks.length === 0) return null;

  if (!isRecord(definition)) {
    return {
      format: "rolodex-tasks",
      version: 1,
      tasks: [...tasks],
      decisions: [],
    };
  }

  const existing = Array.isArray(definition.tasks)
    ? (definition.tasks as Array<Record<string, unknown>>)
    : [];
  const existingIds = new Set(
    existing
      .map((task) => (typeof task?.id === "number" ? task.id : null))
      .filter((id): id is number => id != null),
  );
  const additions = tasks.filter(
    (task) => typeof task.id === "number" && !existingIds.has(task.id),
  );

  if (additions.length === 0) return null;

  return { ...definition, tasks: [...existing, ...additions] };
}
