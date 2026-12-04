import { eq, isNotNull, sql } from "drizzle-orm";
import { GraphQLError } from "graphql";
import {
  db,
  standardFlowSuppressions,
  standardFlowVersions,
  standardFlows,
  subflows,
  users,
  type AppDatabase,
} from "@repo/db";
import {
  orderCatalogByReferences,
  standardFileToCatalogEntry,
  type StandardCatalogEntry,
} from "./catalog";
import {
  configuredStandardFlowsDir,
  readStandardFlowFiles,
  standardFileToContent,
  writeStandardFlowFile,
} from "../subflow/subflow-transfer/standard-file";
import {
  subflowRefsFromDefinition,
  type SubflowDefinitionFile,
} from "../subflow/subflow-transfer/types";
import {
  exportSubflowFile,
} from "../subflow/subflow-transfer/export-import";
import {
  contentFromSubflow,
  flowContentHash,
  materializeStandardDefinition,
  summariseFlowChanges,
  type FlowChange,
  type FlowContent,
  type ResolvedSubflowRef,
} from "./content";
import { loadSubflow, normaliseKey } from "../subflow/subflow-service";
import { createSubflowInstance } from "../subflow/subflow-instance-service";
import {
  materializeTemplateTasks,
  templateTasksExist,
} from "../subflow/template-tasks";

type SubflowRow = typeof subflows.$inferSelect;
type StandardFlowRow = typeof standardFlows.$inferSelect;
type StandardVersionRow = typeof standardFlowVersions.$inferSelect;
type TransactionExecutor = Parameters<
  Parameters<AppDatabase["transaction"]>[0]
>[0];
type Executor = AppDatabase | TransactionExecutor;

export interface StandardFlowSyncResult {
  added: number;
  updated: number;
  skippedCustomized: number;
  upToDate: number;
  conflicts: string[];
}

export interface StandardFlowUpdate {
  subflowId: number;
  sourceKey: string;
  name: string;
  currentVersion: number | null;
  availableVersion: number;
  customized: boolean;
  dismissed: boolean;
  needsReview: boolean;
}

export interface StandardFlowReview {
  subflowId: number;
  sourceKey: string;
  name: string;
  currentVersion: number | null;
  targetVersion: number;
  customized: boolean;
  changes: FlowChange[];
  currentContent: FlowContent;
  standardContent: FlowContent;
}

export interface CatalogFlowWithLatest {
  flow: StandardFlowRow;
  latest: StandardVersionRow;
  versions: StandardVersionRow[];
}

function newestVersion(
  versions: StandardVersionRow[],
): StandardVersionRow | null {
  let newest: StandardVersionRow | null = null;
  for (const version of versions) {
    if (!newest || version.version > newest.version) newest = version;
  }
  return newest;
}

/**
 * Reads `standard-flows/*.json` and inserts any missing catalog entries and
 * versions. Existing rows and versions are never edited, so an administrator's
 * published version and every copy's provenance stay valid across deploys.
 *
 * File-managed entries that disappeared from the repository are retired: their
 * seeded copies become ordinary subflows (no data loss) and their tombstones
 * are cleared, so re-adding the file seeds them again.
 *
 * Returns conflicts for files whose `definitionVersion` already exists with
 * different content (the author forgot to bump the version).
 */
export async function ensureStandardCatalog(): Promise<string[]> {
  const files = await readStandardFlowFiles();
  if (files == null) {
    console.warn(
      `Standard flows: no standards directory found at ${configuredStandardFlowsDir()}; leaving the catalog untouched.`,
    );
    return [];
  }

  const entries = orderCatalogByReferences(
    files.map(standardFileToCatalogEntry),
  );
  const conflicts: string[] = [];

  for (const entry of entries) {
    const [flow] = await db
      .insert(standardFlows)
      .values({
        key: entry.key,
        name: entry.name,
        description: entry.description,
        kind: entry.kind,
        managedBy: "file",
      })
      .onConflictDoUpdate({
        target: standardFlows.key,
        set: {
          name: entry.name,
          description: entry.description,
          kind: entry.kind,
          managedBy: "file",
          updatedAt: new Date(),
        },
      })
      .returning();

    if (!flow) continue;

    const existing = await db
      .select({
        version: standardFlowVersions.version,
        contentHash: standardFlowVersions.contentHash,
      })
      .from(standardFlowVersions)
      .where(eq(standardFlowVersions.standardFlowId, flow.id));
    const existingVersions = new Map(
      existing.map((row) => [row.version, row.contentHash]),
    );

    for (const version of entry.versions) {
      const content: FlowContent = {
        key: entry.key,
        name: version.name,
        definition: version.definition,
        inputMappings: version.inputMappings ?? [],
        outputMappings: version.outputMappings ?? [],
        maxDepth: version.maxDepth ?? 5,
      };
      const hash = flowContentHash(content);
      const knownHash = existingVersions.get(version.version);

      if (knownHash != null) {
        if (knownHash !== hash) {
          conflicts.push(
            `Standard flow "${entry.key}" v${version.version} already exists with different content. ` +
              `Bump definitionVersion to publish the change.`,
          );
        }
        continue;
      }

      await db
        .insert(standardFlowVersions)
        .values({
          standardFlowId: flow.id,
          version: version.version,
          name: content.name,
          definition: content.definition,
          inputMappings: content.inputMappings,
          outputMappings: content.outputMappings,
          maxDepth: content.maxDepth,
          contentHash: hash,
          notes: version.notes ?? "",
        })
        .onConflictDoNothing({
          target: [
            standardFlowVersions.standardFlowId,
            standardFlowVersions.version,
          ],
        });
    }
  }

  // Retire file-managed standards that were removed from the repository.
  const fileKeys = new Set(entries.map((entry) => entry.key));
  const managed = await db
    .select({ id: standardFlows.id, key: standardFlows.key })
    .from(standardFlows)
    .where(eq(standardFlows.managedBy, "file"));

  for (const flow of managed) {
    if (fileKeys.has(flow.key)) continue;

    await db.transaction(async (tx) => {
      // Keep the seeded copy as a normal subflow so user work is never lost.
      await tx
        .update(subflows)
        .set({
          sourceKey: null,
          sourceVersion: null,
          sourceContentHash: null,
          customized: false,
          dismissedVersion: null,
        })
        .where(eq(subflows.sourceKey, flow.key));

      await tx
        .delete(standardFlowSuppressions)
        .where(eq(standardFlowSuppressions.sourceKey, flow.key));

      await tx.delete(standardFlows).where(eq(standardFlows.id, flow.id));
    });

    console.info(
      `Standard flows: retired "${flow.key}" (file removed); seeded copies kept as normal subflows.`,
    );
  }

  return conflicts;
}

async function loadCatalog(
  executor: Executor,
): Promise<CatalogFlowWithLatest[]> {
  const flowRows = await executor.select().from(standardFlows);
  const versionRows = await executor.select().from(standardFlowVersions);

  const versionsByFlow = new Map<number, StandardVersionRow[]>();
  for (const version of versionRows) {
    const list = versionsByFlow.get(version.standardFlowId) ?? [];
    list.push(version);
    versionsByFlow.set(version.standardFlowId, list);
  }

  const catalog: CatalogFlowWithLatest[] = [];
  for (const flow of flowRows) {
    const versions = versionsByFlow.get(flow.id) ?? [];
    const latest = newestVersion(versions);
    if (!latest) continue;
    catalog.push({ flow, latest, versions });
  }

  const entries: StandardCatalogEntry[] = catalog.map((item) => ({
    key: item.flow.key,
    name: item.flow.name,
    description: item.flow.description,
    kind: item.flow.kind,
    versions: [
      {
        version: item.latest.version,
        name: item.latest.name,
        definition: item.latest.definition,
      },
    ],
  }));

  let orderedKeys: string[];
  try {
    orderedKeys = orderCatalogByReferences(entries).map((entry) => entry.key);
  } catch {
    orderedKeys = catalog.map((item) => item.flow.key);
  }

  const byKey = new Map(catalog.map((item) => [item.flow.key, item]));
  return orderedKeys
    .map((key) => byKey.get(key))
    .filter((item): item is CatalogFlowWithLatest => item != null);
}

function versionFor(
  item: CatalogFlowWithLatest,
  version: number,
): StandardVersionRow | null {
  return item.versions.find((row) => row.version === version) ?? null;
}

function materialize(
  item: CatalogFlowWithLatest,
  version: StandardVersionRow,
  subflow: Pick<SubflowRow, "id" | "key">,
  refs: Map<string, SubflowRow>,
): { content: FlowContent; refs: ResolvedSubflowRef[] } {
  const { definition, refs: resolvedRefs } = materializeStandardDefinition(
    version.definition,
    subflow.id,
    (refKey) => {
      const target = refs.get(refKey);
      if (!target) return null;
      return {
        id: target.id,
        version: target.sourceVersion ?? target.version,
      };
    },
  );

  return {
    content: {
      key: subflow.key,
      name: version.name,
      definition,
      inputMappings: version.inputMappings ?? [],
      outputMappings: version.outputMappings ?? [],
      maxDepth: version.maxDepth,
    },
    refs: resolvedRefs,
  };
}

function detectCustomized(
  row: SubflowRow,
  item: CatalogFlowWithLatest,
  refs: Map<string, SubflowRow>,
): boolean {
  if (row.customized) return true;

  const currentHash = flowContentHash(contentFromSubflow(row));
  if (row.sourceContentHash != null) {
    return currentHash !== row.sourceContentHash;
  }

  // Older rows have provenance but no hash. Compare against the exact version
  // they claim to be based on, and fail safe (treat as customized) if that
  // version is no longer available.
  if (row.sourceVersion == null) return true;
  const baseVersion = versionFor(item, row.sourceVersion);
  if (!baseVersion) return true;

  const base = materialize(item, baseVersion, row, refs).content;
  return flowContentHash(base) !== currentHash;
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

        const materialized = materialize(item, latest, inserted, bySourceKey);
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
      const target = materialize(item, latest, existing, bySourceKey).content;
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

      result.upToDate += 1;
    }

    return result;
  });
}

/** Seeds the shared library (used on sign-up and by the sync mutation). */
export async function seedStandardFlows(): Promise<StandardFlowSyncResult> {
  return syncStandardFlows();
}

async function catalogItemFor(
  executor: Executor,
  sourceKey: string,
): Promise<CatalogFlowWithLatest | null> {
  const [flow] = await executor
    .select()
    .from(standardFlows)
    .where(eq(standardFlows.key, sourceKey))
    .limit(1);
  if (!flow) return null;

  const versions = await executor
    .select()
    .from(standardFlowVersions)
    .where(eq(standardFlowVersions.standardFlowId, flow.id));
  const latest = newestVersion(versions);
  if (!latest) return null;

  return { flow, latest, versions };
}

async function seededRowFor(
  executor: Executor,
  subflowId: number,
): Promise<SubflowRow> {
  const [row] = await executor
    .select()
    .from(subflows)
    .where(eq(subflows.id, subflowId))
    .limit(1);

  if (!row) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  if (!row.sourceKey) {
    throw new GraphQLError(
      "This subflow was not seeded from a standard flow.",
      {
        extensions: { code: "BAD_USER_INPUT" },
      },
    );
  }

  return row;
}

async function refsForCatalog(
  executor: Executor,
): Promise<Map<string, SubflowRow>> {
  const rows = await executor
    .select()
    .from(subflows)
    .where(isNotNull(subflows.sourceKey));
  const map = new Map<string, SubflowRow>();
  for (const row of rows) {
    if (row.sourceKey) map.set(row.sourceKey, row);
  }
  return map;
}

export async function getStandardFlowUpdates(): Promise<
  StandardFlowUpdate[]
> {
  const catalog = await loadCatalog(db);
  const latestByKey = new Map(
    catalog.map((item) => [item.flow.key, item.latest]),
  );

  const rows = await db
    .select()
    .from(subflows)
    .where(isNotNull(subflows.sourceKey));

  const updates: StandardFlowUpdate[] = [];
  for (const row of rows) {
    if (!row.sourceKey) continue;
    const latest = latestByKey.get(row.sourceKey);
    if (!latest) continue;

    const currentVersion = row.sourceVersion;
    const dismissed =
      row.dismissedVersion != null && row.dismissedVersion >= latest.version;
    const available =
      currentVersion == null
        ? !dismissed
        : latest.version > currentVersion && !dismissed;

    updates.push({
      subflowId: row.id,
      sourceKey: row.sourceKey,
      name: row.name,
      currentVersion,
      availableVersion: latest.version,
      customized: row.customized,
      dismissed,
      needsReview: available,
    });
  }

  return updates.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getStandardFlowReview(
  subflowId: number,
  version?: number | null,
): Promise<StandardFlowReview> {
  const row = await seededRowFor(db, subflowId);
  const item = await catalogItemFor(db, row.sourceKey!);
  if (!item) {
    throw new GraphQLError(
      `Standard flow "${row.sourceKey}" is no longer in the catalog.`,
      { extensions: { code: "NOT_FOUND" } },
    );
  }

  const target = version != null ? versionFor(item, version) : item.latest;
  if (!target) {
    throw new GraphQLError(`Standard version ${version} not found.`, {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const refs = await refsForCatalog(db);
  const standard = materialize(item, target, row, refs).content;
  const current = contentFromSubflow(row);

  return {
    subflowId: row.id,
    sourceKey: row.sourceKey!,
    name: row.name,
    currentVersion: row.sourceVersion,
    targetVersion: target.version,
    customized: detectCustomized(row, item, refs),
    changes: summariseFlowChanges(current, standard),
    currentContent: current,
    standardContent: standard,
  };
}

export async function resetSubflowToStandard(
  subflowId: number,
  version?: number | null,
): Promise<SubflowRow> {
  const row = await seededRowFor(db, subflowId);
  const item = await catalogItemFor(db, row.sourceKey!);
  if (!item) {
    throw new GraphQLError(
      `Standard flow "${row.sourceKey}" is no longer in the catalog.`,
      { extensions: { code: "NOT_FOUND" } },
    );
  }

  const target = version != null ? versionFor(item, version) : item.latest;
  if (!target) {
    throw new GraphQLError(`Standard version ${version} not found.`, {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const refs = await refsForCatalog(db);
  const standard = materialize(item, target, row, refs).content;

  const [updated] = await db
    .update(subflows)
    .set({
      name: standard.name,
      definition: standard.definition,
      inputMappings: standard.inputMappings,
      outputMappings: standard.outputMappings,
      maxDepth: standard.maxDepth,
      version: row.version + 1,
      sourceVersion: target.version,
      sourceContentHash: flowContentHash(standard),
      customized: false,
      dismissedVersion: null,
      lastSyncedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(subflows.id, row.id))
    .returning();

  if (!updated) {
    throw new GraphQLError("Could not reset the subflow.", {
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
  }

  await materializeTemplateTasks(db, row.id, standard.definition, {
    authorId: updated.ownerId,
  });

  return updated;
}

/**
 * "Keep mine" records the library's explicit decision for one standard
 * version. The shared copy stays customized; the update is hidden until a
 * newer version is published.
 */
export async function keepMyStandardFlow(
  subflowId: number,
  version?: number | null,
): Promise<SubflowRow> {
  const row = await seededRowFor(db, subflowId);
  const item = await catalogItemFor(db, row.sourceKey!);
  if (!item) {
    throw new GraphQLError(
      `Standard flow "${row.sourceKey}" is no longer in the catalog.`,
      { extensions: { code: "NOT_FOUND" } },
    );
  }

  const targetVersion = version ?? item.latest.version;
  if (!versionFor(item, targetVersion)) {
    throw new GraphQLError(`Standard version ${targetVersion} not found.`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  const [updated] = await db
    .update(subflows)
    .set({
      customized: true,
      dismissedVersion: targetVersion,
      updatedAt: new Date(),
    })
    .where(eq(subflows.id, row.id))
    .returning();

  if (!updated) {
    throw new GraphQLError("Could not keep the subflow.", {
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
  }

  return updated;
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

export interface PublishStandardFlowInput {
  key: string;
  name?: string | null;
  description?: string | null;
  kind?: string | null;
  definition: unknown;
  inputMappings?: unknown;
  outputMappings?: unknown;
  maxDepth?: number | null;
  notes?: string | null;
  publishedBy: number;
  applyToUsers?: boolean;
  /** "file" when the publish also wrote `standard-flows/<key>.json`. */
  managedBy?: "file" | "admin";
}

export interface PublishStandardFlowResult {
  flow: StandardFlowRow;
  version: StandardVersionRow;
  created: boolean;
  sync?: StandardFlowSyncResult;
  /** Repository file written by a subflow publish, when available. */
  filePath?: string;
  /** Set when the file could not be written (for example a read-only image). */
  fileWarning?: string;
}

/** Admin-only publish path. Creates a new immutable version for a catalog key. */
export async function publishStandardFlowVersion(
  input: PublishStandardFlowInput,
): Promise<PublishStandardFlowResult> {
  const key = normaliseKey(input.key);
  if (!key) {
    throw new GraphQLError("A standard flow key is required.", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  const kind =
    input.kind === "flow" || input.kind === "subflow" ? input.kind : undefined;

  const result = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${`rolodex:standard-flow-publish:${key}`}))`,
    );

    const [existingFlow] = await tx
      .select()
      .from(standardFlows)
      .where(eq(standardFlows.key, key))
      .limit(1);

    let flow = existingFlow;
    if (!flow) {
      const [created] = await tx
        .insert(standardFlows)
        .values({
          key,
          name: input.name?.trim() || key,
          description: input.description ?? "",
          kind: kind ?? "subflow",
          managedBy: input.managedBy ?? "admin",
        })
        .returning();
      if (!created) {
        throw new GraphQLError("Could not create the standard flow.", {
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        });
      }
      flow = created;
    } else {
      const [updated] = await tx
        .update(standardFlows)
        .set({
          name: input.name?.trim() || flow.name,
          description: input.description ?? flow.description,
          kind: kind ?? flow.kind,
          managedBy: input.managedBy ?? flow.managedBy,
          updatedAt: new Date(),
        })
        .where(eq(standardFlows.id, flow.id))
        .returning();
      if (updated) flow = updated;
    }

    const versions = await tx
      .select()
      .from(standardFlowVersions)
      .where(eq(standardFlowVersions.standardFlowId, flow.id));
    const latest = newestVersion(versions);

    const content: FlowContent = {
      key,
      name: input.name?.trim() || latest?.name || flow.name,
      definition: input.definition,
      inputMappings: input.inputMappings ?? [],
      outputMappings: input.outputMappings ?? [],
      maxDepth: input.maxDepth ?? 5,
    };
    const hash = flowContentHash(content);

    if (latest && latest.contentHash === hash) {
      return { flow, version: latest, created: false };
    }

    const [version] = await tx
      .insert(standardFlowVersions)
      .values({
        standardFlowId: flow.id,
        version: (latest?.version ?? 0) + 1,
        name: content.name,
        definition: content.definition,
        inputMappings: content.inputMappings,
        outputMappings: content.outputMappings,
        maxDepth: content.maxDepth,
        contentHash: hash,
        notes: input.notes ?? "",
        publishedBy: input.publishedBy,
      })
      .returning();

    if (!version) {
      throw new GraphQLError("Could not publish the standard version.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    return { flow, version, created: true };
  });

  if (input.applyToUsers) {
    return { ...result, sync: await syncStandardFlows() };
  }

  return result;
}

export async function publishStandardFlowFromSubflow(
  adminUserId: number,
  subflowId: number,
  options: {
    key?: string | null;
    name?: string | null;
    description?: string | null;
    notes?: string | null;
    applyToUsers?: boolean;
  } = {},
): Promise<PublishStandardFlowResult> {
  const subflow = await loadSubflow(subflowId);
  if (!subflow) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const key = normaliseKey(
    options.key?.trim() || subflow.sourceKey || subflow.key,
  );
  if (!key) {
    throw new GraphQLError("A standard flow key is required.", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  const latest = await latestCatalogVersion(key);
  const name = options.name?.trim() || subflow.name;

  // Reuse the user-facing export format so the committed file is exactly what
  // a user downloads from "Export subflow". The file is the source of truth:
  // the catalog version is derived from it, so manual edits and publishes hash
  // the same content.
  const exported = (await exportSubflowFile(
    subflowId,
  )) as unknown as SubflowDefinitionFile;
  const { exportedAt: _exportedAt, ...exportedBody } = exported;

  const baseFile: SubflowDefinitionFile = {
    ...exportedBody,
    key,
    name,
    definitionVersion: latest?.version ?? 1,
    description: options.description ?? "",
    kind: "subflow",
    notes: options.notes ?? `Published from subflow ${subflow.id}.`,
    maxDepth: subflow.maxDepth,
    subflowRefs: subflowRefsFromDefinition(subflow.definition),
  };
  const content = standardFileToContent(baseFile, key);
  const unchanged =
    latest != null && latest.contentHash === flowContentHash(content);
  const version = latest ? (unchanged ? latest.version : latest.version + 1) : 1;

  let filePath: string | undefined;
  let fileWarning: string | undefined;
  let managedBy: "file" | "admin" = "admin";

  // Publishing unchanged content is a no-op; never rewrite the repository file
  // in that case (it would churn notes/metadata for no reason).
  if (!unchanged) {
    try {
      filePath = await writeStandardFlowFile({ ...baseFile, definitionVersion: version });
      managedBy = "file";
    } catch (err) {
      fileWarning = `Published to the database, but could not write ${key}.json: ${
        err instanceof Error ? err.message : String(err)
      }`;
      console.warn(`Standard flows: ${fileWarning}`);
    }
  }

  const result = await publishStandardFlowVersion({
    key,
    name: content.name,
    description: options.description ?? "",
    kind: "subflow",
    definition: content.definition,
    inputMappings: content.inputMappings,
    outputMappings: content.outputMappings,
    maxDepth: content.maxDepth,
    notes: options.notes ?? `Published from subflow ${subflow.id}.`,
    publishedBy: adminUserId,
    applyToUsers: options.applyToUsers,
    managedBy,
  });

  return { ...result, filePath, fileWarning };
}

async function latestCatalogVersion(
  key: string,
): Promise<StandardVersionRow | null> {
  const [flow] = await db
    .select({ id: standardFlows.id })
    .from(standardFlows)
    .where(eq(standardFlows.key, key))
    .limit(1);
  if (!flow) return null;

  const versions = await db
    .select()
    .from(standardFlowVersions)
    .where(eq(standardFlowVersions.standardFlowId, flow.id));
  return newestVersion(versions);
}

export async function getCatalogFlows(): Promise<CatalogFlowWithLatest[]> {
  await ensureStandardCatalog();
  return loadCatalog(db);
}

export async function getCatalogVersions(
  key: string,
): Promise<StandardVersionRow[]> {
  const [flow] = await db
    .select({ id: standardFlows.id })
    .from(standardFlows)
    .where(eq(standardFlows.key, normaliseKey(key)))
    .limit(1);
  if (!flow) return [];

  return db
    .select()
    .from(standardFlowVersions)
    .where(eq(standardFlowVersions.standardFlowId, flow.id))
    .orderBy(standardFlowVersions.version);
}

/** Catalog keys currently provided by the repository files. */
export async function standardCatalogFileKeys(): Promise<string[]> {
  const files = await readStandardFlowFiles();
  return (files ?? []).map((entry) => entry.key);
}
