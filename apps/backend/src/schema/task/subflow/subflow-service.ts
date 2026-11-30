import { and, eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, standardFlowSuppressions, subflows } from "@repo/db";
import { contentFromSubflow, flowContentHash } from "../standardFlow/content";

export interface CreateSubflowInput {
  key: string;
  name: string;
  definition: unknown;
  inputMappings: unknown;
  outputMappings: unknown;
  maxDepth?: number;
}

export interface UpdateSubflowInput {
  id: number;
  name?: string;
  definition?: unknown;
  inputMappings?: unknown;
  outputMappings?: unknown;
  maxDepth?: number;
  key?: string;
}

/** Returns the provided value when defined, otherwise the stored fallback. */
function keepOrSet<T>(provided: T | undefined, fallback: T): T {
  return provided !== undefined ? provided : fallback;
}

/** Normalises a key: lowercase, replace non-alphanumeric with dashes. */
export function normaliseKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Checks that a key is unique for the current owner. */
export async function assertKeyUnique(
  userId: number,
  key: string,
  skipId?: number,
) {
  const existing = await db
    .select({ id: subflows.id })
    .from(subflows)
    .where(and(eq(subflows.ownerId, userId), eq(subflows.key, key)))
    .limit(1);

  if (existing.length > 0) {
    const row = existing[0]!;
    if (skipId == null || row.id !== skipId) {
      throw new GraphQLError(`Subflow key "${key}" is already in use.`, {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
  }
}

/** Loads a subflow and verifies ownership. Returns null when not found. */
export async function loadSubflow(userId: number, id: number) {
  const [row] = await db
    .select()
    .from(subflows)
    .where(and(eq(subflows.id, id), eq(subflows.ownerId, userId)))
    .limit(1);
  return row ?? null;
}

export async function createSubflow(userId: number, input: CreateSubflowInput) {
  const key = normaliseKey(input.key);
  await assertKeyUnique(userId, key);

  const [created] = await db
    .insert(subflows)
    .values({
      ownerId: userId,
      key,
      name: input.name,
      definition: input.definition,
      inputMappings: input.inputMappings ?? [],
      outputMappings: input.outputMappings ?? [],
      maxDepth: input.maxDepth ?? 5,
    })
    .returning();
  return created;
}

export async function updateSubflow(userId: number, input: UpdateSubflowInput) {
  const existing = await loadSubflow(userId, input.id);

  if (!existing) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const key =
    input.name != null && input.key != null
      ? normaliseKey(input.key)
      : existing.key;

  if (input.key != null) {
    await assertKeyUnique(userId, key, input.id);
  }

  const next = {
    key,
    name: input.name ?? existing.name,
    definition: input.definition ?? existing.definition,
    inputMappings: input.inputMappings ?? existing.inputMappings,
    outputMappings: input.outputMappings ?? existing.outputMappings,
    maxDepth: input.maxDepth ?? existing.maxDepth,
  };

  const nextHash = flowContentHash(next);
  const previousHash = flowContentHash(contentFromSubflow(existing));
  const contentChanged = nextHash !== previousHash;

  // A seeded copy stays eligible for automatic standard updates only while it
  // still matches the content it was seeded from. Any user edit makes it a
  // customized copy, so a later sync must never clobber it.
  let customized = existing.customized;
  if (existing.sourceKey && contentChanged) {
    customized =
      existing.sourceContentHash == null ||
      nextHash !== existing.sourceContentHash;
  }

  const [updated] = await db
    .update(subflows)
    .set({
      name: next.name,
      definition: next.definition,
      inputMappings: next.inputMappings,
      outputMappings: next.outputMappings,
      maxDepth: next.maxDepth,
      version: contentChanged ? existing.version + 1 : existing.version,
      customized,
      updatedAt: new Date(),
    })
    .where(eq(subflows.id, input.id))
    .returning();
  return updated;
}

export async function deleteSubflow(
  userId: number,
  id: number,
): Promise<string> {
  const existing = await loadSubflow(userId, id);

  if (!existing) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  if (existing.sourceKey) {
    // Remember that the user removed this standard flow so the next catalog
    // sync does not recreate it behind their back.
    await db
      .insert(standardFlowSuppressions)
      .values({ ownerId: userId, sourceKey: existing.sourceKey })
      .onConflictDoNothing({
        target: [
          standardFlowSuppressions.ownerId,
          standardFlowSuppressions.sourceKey,
        ],
      });
  }

  await db.delete(subflows).where(eq(subflows.id, id));
  return "successfully deleted subflow";
}

export async function getSubflows(userId: number) {
  return db
    .select()
    .from(subflows)
    .where(eq(subflows.ownerId, userId))
    .orderBy(subflows.name);
}

export async function getSubflow(userId: number, id: number) {
  const [row] = await db
    .select()
    .from(subflows)
    .where(and(eq(subflows.id, id), eq(subflows.ownerId, userId)))
    .limit(1);
  return row ?? null;
}

export async function exportSubflow(userId: number, id: number) {
  const subflow = await getSubflow(userId, id);
  if (!subflow) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }
  return subflow;
}

/**
 * Clones a subflow: creates a new row with a derived key and a bumped version.
 */
export async function cloneSubflow(userId: number, sourceId: number) {
  const source = await getSubflow(userId, sourceId);
  if (!source) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const cloneKey = `${source.key}-copy`;
  await assertKeyUnique(userId, cloneKey);

  const [created] = await db
    .insert(subflows)
    .values({
      ownerId: userId,
      key: cloneKey,
      name: `${source.name} (copy)`,
      definition: source.definition,
      inputMappings: source.inputMappings,
      outputMappings: source.outputMappings,
      maxDepth: source.maxDepth,
      version: 1,
    })
    .returning();
  return created;
}

/** Validates that no cycles exist among subflow references inside definition. */
export function validateSubflowDefinition(definition: unknown): string[] {
  const warnings: string[] = [];
  if (
    definition == null ||
    typeof definition !== "object" ||
    Array.isArray(definition)
  ) {
    return ["Subflow definition must be a JSON object."];
  }
  const obj = definition as Record<string, unknown>;
  const tasks = obj.tasks;
  if (!Array.isArray(tasks)) {
    return ["Subflow definition is missing tasks array."];
  }
  const taskIds = new Set(tasks.map((t: Record<string, unknown>) => t.id));
  for (const task of tasks as Record<string, unknown>[]) {
    const refs = [
      task.fallbackTaskId,
      task.onTrueTaskId,
      task.onFalseTaskId,
      task.joinTaskId,
    ];
    for (const ref of refs) {
      if (ref != null && !taskIds.has(ref)) {
        warnings.push(
          `Task "${String(task.name ?? "?")}" references unknown task id ${ref}.`,
        );
      }
    }
  }
  return warnings;
}
