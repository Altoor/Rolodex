import { eq, isNotNull, sql } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, standardFlowSuppressions, subflows, users } from "@repo/db";
import {
  createSubflowInstance,
  reconcileSubflowInstances,
} from "../subflow/subflow-instance-service";
import {
  materializeTemplateTasks,
  templateTasksExist,
} from "../subflow/template-tasks";
import { normaliseKey } from "../subflow/subflow-service";
import {
  ensureStandardCatalog,
  loadCatalog,
  type Executor,
} from "./catalog-store";
import { contentFromSubflow, flowContentHash } from "./content";
import { detectCustomized, materializeCatalogVersion } from "./materialize";

type SubflowRow = typeof subflows.$inferSelect;

export interface StandardFlowSyncResult {
  added: number;
  updated: number;
  skippedCustomized: number;
  upToDate: number;
  conflicts: string[];
}

function uniqueKey(desired: string, usedKeys: Set<string>): string {
  const base = normaliseKey(desired) || "standard-flow";
  if (!usedKeys.has(base)) return base;

  for (let suffix = 2; suffix < 10_000; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!usedKeys.has(candidate)) return candidate;
  }

  throw new GraphQLError(
    `Could not allocate a unique key for standard flow "${desired}".`,
    { extensions: { code: "INTERNAL_SERVER_ERROR" } },
  );
}

/**
 * The shared library needs an owner for attribution. Prefer the oldest
 * administrator, then the oldest account. Copies are seeded lazily once the
 * first account exists.
 */
async function resolveSeedOwner(executor: Executor): Promise<number | null> {
  const [admin] = await executor
    .select({ id: users.id })
    .from(users)
    .where(eq(users.isAdmin, true))
    .orderBy(users.id)
    .limit(1);
  if (admin) return admin.id;

  const [user] = await executor
    .select({ id: users.id })
    .from(users)
    .orderBy(users.id)
    .limit(1);
  return user?.id ?? null;
}

/**
 * Materializes new catalog entries and applies safe standard updates to the
 * shared library. A copy is only overwritten when its content still matches
 * the exact standard it was seeded from; customized copies are reported and
 * left alone.
 */
export async function syncStandardFlows(
  options: { ensureCatalog?: boolean } = {},
): Promise<StandardFlowSyncResult> {
  const catalogConflicts =
    options.ensureCatalog !== false ? await ensureStandardCatalog() : [];

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext('rolodex:standard-flows'))`,
    );

    const seedOwnerId = await resolveSeedOwner(tx);

    const catalog = await loadCatalog(tx);
    const seededRows = await tx
      .select()
      .from(subflows)
      .where(isNotNull(subflows.sourceKey));

    const bySourceKey = new Map<string, SubflowRow>();
    for (const row of seededRows) {
      if (row.sourceKey) bySourceKey.set(row.sourceKey, row);
    }

    const keyRows = await tx.select({ key: subflows.key }).from(subflows);
    const usedKeys = new Set(keyRows.map((row) => row.key));

    const suppressions = await tx
      .select({ sourceKey: standardFlowSuppressions.sourceKey })
      .from(standardFlowSuppressions);
    const suppressed = new Set(suppressions.map((row) => row.sourceKey));

    const result: StandardFlowSyncResult = {
      added: 0,
      updated: 0,
      skippedCustomized: 0,
      upToDate: 0,
      conflicts: [...catalogConflicts],
    };

    // Nothing to seed until the first account exists. The catalog itself is
    // already stored, and the sign-up hook retries this sync.
    if (seedOwnerId == null) return result;

    for (const item of catalog) {
      const { flow, latest } = item;
      if (suppressed.has(flow.key)) continue;

      const existing = bySourceKey.get(flow.key);

      if (!existing) {
        const key = uniqueKey(flow.key, usedKeys);
        usedKeys.add(key);

        const [inserted] = await tx
          .insert(subflows)
          .values({
            ownerId: seedOwnerId,
            key,
            name: latest.name,
            version: 1,
            definition: latest.definition,
            inputMappings: latest.inputMappings ?? [],
            outputMappings: latest.outputMappings ?? [],
            maxDepth: latest.maxDepth,
            sourceKey: flow.key,
            sourceVersion: latest.version,
            sourceContentHash: null,
            customized: false,
            lastSyncedAt: new Date(),
          })
          .returning();

        if (!inserted) {
          result.conflicts.push(`Could not seed standard flow "${flow.key}".`);
          continue;
        }

        const materialized = materializeCatalogVersion(
          item,
          latest,
          inserted,
          bySourceKey,
        );
        const hash = flowContentHash(materialized.content);

        const [ready] = await tx
          .update(subflows)
          .set({
            definition: materialized.content.definition,
            sourceContentHash: hash,
            updatedAt: new Date(),
          })
          .where(eq(subflows.id, inserted.id))
          .returning();

        await materializeTemplateTasks(
          tx,
          inserted.id,
          materialized.content.definition,
          { authorId: seedOwnerId },
        );

        if (ready) bySourceKey.set(flow.key, ready);
        result.added += 1;
        continue;
      }

      const customized = detectCustomized(existing, item, bySourceKey);
      const target = materializeCatalogVersion(
        item,
        latest,
        existing,
        bySourceKey,
      ).content;
      const targetHash = flowContentHash(target);
      const currentVersion = existing.sourceVersion ?? 0;

      if (latest.version > currentVersion) {
        if (customized) {
          if (!existing.customized) {
            const [updated] = await tx
              .update(subflows)
              .set({ customized: true, updatedAt: new Date() })
              .where(eq(subflows.id, existing.id))
              .returning();
            if (updated) bySourceKey.set(flow.key, updated);
          }
          await reconcileSubflowInstances(
            tx,
            existing.id,
            existing.definition,
            existing.definition,
          );
          result.skippedCustomized += 1;
          continue;
        }

        const [updated] = await tx
          .update(subflows)
          .set({
            name: target.name,
            definition: target.definition,
            inputMappings: target.inputMappings,
            outputMappings: target.outputMappings,
            maxDepth: target.maxDepth,
            version: existing.version + 1,
            sourceVersion: latest.version,
            sourceContentHash: targetHash,
            customized: false,
            dismissedVersion: null,
            lastSyncedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(subflows.id, existing.id))
          .returning();

        await materializeTemplateTasks(tx, existing.id, target.definition, {
          authorId: seedOwnerId,
        });
        await reconcileSubflowInstances(
          tx,
          existing.id,
          target.definition,
          existing.definition,
        );

        if (updated) bySourceKey.set(flow.key, updated);
        result.updated += 1;
        continue;
      }

      if (customized !== existing.customized) {
        const [updated] = await tx
          .update(subflows)
          .set({ customized, updatedAt: new Date() })
          .where(eq(subflows.id, existing.id))
          .returning();
        if (updated) bySourceKey.set(flow.key, updated);
      }

      // Even when the parent standard version did not change, a referenced
      // subflow may have a new local id or version. Refresh only the ref
      // metadata for a copy that still matches its standard content.
      const currentHash = flowContentHash(contentFromSubflow(existing));
      if (!customized && targetHash !== currentHash) {
        const [updated] = await tx
          .update(subflows)
          .set({
            definition: target.definition,
            sourceContentHash: targetHash,
            version: existing.version + 1,
            lastSyncedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(subflows.id, existing.id))
          .returning();

        await materializeTemplateTasks(tx, existing.id, target.definition, {
          authorId: seedOwnerId,
        });
        await reconcileSubflowInstances(
          tx,
          existing.id,
          target.definition,
          existing.definition,
        );

        if (updated) bySourceKey.set(flow.key, updated);
        result.updated += 1;
        continue;
      }

      // Backfill real task rows for standards seeded before instance support.
      // This is skipped for customized copies so a user edit is never
      // overwritten by the library definition.
      if (
        !existing.customized &&
        !(await templateTasksExist(tx, existing.definition))
      ) {
        await materializeTemplateTasks(tx, existing.id, existing.definition, {
          authorId: seedOwnerId,
        });
      }

      // Instance boundaries are derived from the template definition. Repair
      // stale entry/exits even when the standard version itself is up to date
      // (for example after an earlier seed changed template task ids).
      await reconcileSubflowInstances(
        tx,
        existing.id,
        existing.definition,
        existing.definition,
      );

      result.upToDate += 1;
    }

    return result;
  });
}

/** Seeds the shared library (used on sign-up and by the sync mutation). */
export async function seedStandardFlows(): Promise<StandardFlowSyncResult> {
  return syncStandardFlows();
}

/** Removes the "deleted standard flow" tombstone and seeds it again. */
export async function restoreStandardFlow(
  sourceKey: string,
): Promise<StandardFlowSyncResult> {
  await db
    .delete(standardFlowSuppressions)
    .where(eq(standardFlowSuppressions.sourceKey, sourceKey));

  return syncStandardFlows();
}

/**
 * Places a standard on the flow even when its library row was deleted before.
 * The suppression is cleared and the catalog re-synced first, then a normal
 * instance is created from the restored template.
 */
export async function createStandardSubflowInstance(
  sourceKey: string,
  input: { name?: string | null; positionX?: number; positionY?: number } = {},
) {
  const key = normaliseKey(sourceKey);
  if (!key) {
    throw new GraphQLError("A standard flow key is required.", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  await db
    .delete(standardFlowSuppressions)
    .where(eq(standardFlowSuppressions.sourceKey, key));
  await ensureStandardCatalog();
  await syncStandardFlows();

  const [row] = await db
    .select()
    .from(subflows)
    .where(eq(subflows.sourceKey, key))
    .limit(1);
  if (!row) {
    throw new GraphQLError(`Standard flow "${key}" was not found.`, {
      extensions: { code: "NOT_FOUND" },
    });
  }

  return createSubflowInstance(row.id, input);
}
