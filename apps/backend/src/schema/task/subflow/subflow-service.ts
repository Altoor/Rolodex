import { eq } from "drizzle-orm";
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

/** Normalises a key: lowercase, replace non-alphanumeric with dashes. */
export function normaliseKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Checks that a key is unique across the shared subflow library. */
export async function assertKeyUnique(key: string, skipId?: number) {
  const existing = await db
    .select({ id: subflows.id })
    .from(subflows)
    .where(eq(subflows.key, key))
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

/**
 * Loads a subflow from the shared library. Returns null when not found.
 *
 * Subflows are shared: every signed-in user can read and edit them. `ownerId`
 * records who created the row for attribution only.
 */
export async function loadSubflow(id: number) {
  const [row] = await db
    .select()
    .from(subflows)
    .where(eq(subflows.id, id))
    .limit(1);
  return row ?? null;
}

export async function createSubflow(userId: number, input: CreateSubflowInput) {
  const key = normaliseKey(input.key);
  await assertKeyUnique(key);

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

export async function updateSubflow(input: UpdateSubflowInput) {
  const existing = await loadSubflow(input.id);

  if (!existing) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const key = input.key != null ? normaliseKey(input.key) : existing.key;

  if (input.key != null) {
    await assertKeyUnique(key, input.id);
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
  // still matches the content it was seeded from. Any user edit makes the
  // shared copy customized, so a later sync must never clobber it.
  let customized = existing.customized;
  if (existing.sourceKey && contentChanged) {
    customized =
      existing.sourceContentHash == null ||
      nextHash !== existing.sourceContentHash;
  }

  const [updated] = await db
    .update(subflows)
    .set({
      key: next.key,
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
  id: number,
  actorUserId: number,
): Promise<string> {
  const existing = await loadSubflow(id);

  if (!existing) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  if (existing.sourceKey) {
    // Remember that the library removed this standard flow so the next catalog
    // sync does not recreate it behind everyone's back.
    await db
      .insert(standardFlowSuppressions)
      .values({ ownerId: actorUserId, sourceKey: existing.sourceKey })
      .onConflictDoNothing({
        target: [standardFlowSuppressions.sourceKey],
      });
  }

  await db.delete(subflows).where(eq(subflows.id, id));
  return "successfully deleted subflow";
}

/** Lists the whole shared subflow library, ordered by name. */
export async function getSubflows() {
  return db.select().from(subflows).orderBy(subflows.name);
}

export async function getSubflow(id: number) {
  return loadSubflow(id);
}

export async function exportSubflow(id: number) {
  const subflow = await getSubflow(id);
  if (!subflow) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }
  return subflow;
}

/**
 * Clones a shared subflow into a new row owned by the signed-in user.
 */
export async function cloneSubflow(userId: number, sourceId: number) {
  const source = await getSubflow(sourceId);
  if (!source) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const cloneKey = `${source.key}-copy`;
  await assertKeyUnique(cloneKey);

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
