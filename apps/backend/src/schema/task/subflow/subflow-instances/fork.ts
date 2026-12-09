import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflows } from "@repo/db";
import { materializeStandardDefinition } from "../../standardFlow/content";
import { materializeTemplateTasks } from "../template-tasks";
import { loadTemplate } from "./template";
import type { SubflowRow } from "./types";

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
