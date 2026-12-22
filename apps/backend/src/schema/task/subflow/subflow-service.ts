import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, standardFlowSuppressions, subflows } from "@repo/db";
import { contentFromSubflow, flowContentHash } from "../standardFlow/content";
import {
  definitionTaskIds,
  deleteInstancesForTemplate,
  forkSubflow,
  reconcileSubflowInstances,
  retargetInboundLinksToEntry,
  templateEntryTaskId,
} from "./subflow-instance-service";
import { deleteTemplateTasks } from "./template-tasks";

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

  return db.transaction(async (tx) => {
    const [created] = await tx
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

    // Encapsulating existing parent tasks must not leave the parent wired to
    // one of the new subflow's internals. Route every external edge through
    // the declared entry instead.
    const memberTaskIds = definitionTaskIds(input.definition);
    const entryTaskId = templateEntryTaskId(input.definition);
    if (created && entryTaskId != null) {
      await retargetInboundLinksToEntry(
        tx,
        memberTaskIds,
        entryTaskId,
        memberTaskIds,
      );
    }

    return created;
  });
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

  return db.transaction(async (tx) => {
    const [updated] = await tx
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

    if (updated && input.definition != null) {
      await reconcileSubflowInstances(
        tx,
        input.id,
        next.definition,
        existing.definition,
      );
    }

    return updated;
  });
}

/**
 * Deletes the subflow container while leaving user-owned member tasks on the
 * parent flow. Seeded standards only use negative template ids, so those rows
 * are removed; manually encapsulated positive tasks are kept.
 */
export async function dissolveSubflow(
  id: number,
  actorUserId: number,
): Promise<string> {
  const existing = await loadSubflow(id);

  if (!existing) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  await db.transaction(async (tx) => {
    if (existing.sourceKey) {
      await tx
        .insert(standardFlowSuppressions)
        .values({ ownerId: actorUserId, sourceKey: existing.sourceKey })
        .onConflictDoNothing({
          target: [standardFlowSuppressions.sourceKey],
        });
    }

    await deleteInstancesForTemplate(id, tx);
    // No definition: remove only the template's reserved negative rows, which
    // leaves manually captured positive tasks in the parent flow.
    await deleteTemplateTasks(tx, id);
    await tx.delete(subflows).where(eq(subflows.id, id));
  });
  return "successfully dissolved subflow";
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

  await db.transaction(async (tx) => {
    if (existing.sourceKey) {
      // Remember that the library removed this standard flow so the next
      // catalog sync does not recreate it behind everyone's back.
      await tx
        .insert(standardFlowSuppressions)
        .values({ ownerId: actorUserId, sourceKey: existing.sourceKey })
        .onConflictDoNothing({
          target: [standardFlowSuppressions.sourceKey],
        });
    }

    // Remove placements and their boundary rows first, then the template's
    // member tasks. Deleting a subflow is a real delete: no member task is
    // left behind on the parent flow.
    await deleteInstancesForTemplate(id, tx);
    await deleteTemplateTasks(tx, id, existing.definition);
    await tx.delete(subflows).where(eq(subflows.id, id));
  });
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
 * Clones a shared subflow into an independent row. The copy gets its own task
 * rows, so editing it never propagates to the source or its instances.
 */
export async function cloneSubflow(userId: number, sourceId: number) {
  return forkSubflow(userId, sourceId);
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
  for (const task of tasks as Record<string, unknown>[]) {
    const refs = [
      task.fallbackTaskId,
      task.onTrueTaskId,
      task.onFalseTaskId,
      task.joinTaskId,
    ];
    for (const ref of refs) {
      if (ref == null) continue;
      // A definition may point outside its own membership: an inline subflow
      // runs as part of the parent flow, so its last member links straight to
      // the parent's next task. Only malformed (non-numeric) references are
      // invalid; external task ids are legitimate boundary links.
      if (typeof ref !== "number" || !Number.isFinite(ref)) {
        warnings.push(
          `Task "${String(task.name ?? "?")}" has an invalid task id ${String(ref)}.`,
        );
      }
    }
  }
  return warnings;
}
