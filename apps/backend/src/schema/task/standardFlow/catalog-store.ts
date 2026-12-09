import { eq } from "drizzle-orm";
import {
  db,
  standardFlowSuppressions,
  standardFlowVersions,
  standardFlows,
  subflows,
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
} from "../subflow/subflow-transfer/standard-file";
import { normaliseKey } from "../subflow/subflow-service";
import { flowContentHash, type FlowContent } from "./content";

export type StandardFlowRow = typeof standardFlows.$inferSelect;
export type StandardVersionRow = typeof standardFlowVersions.$inferSelect;
export type TransactionExecutor = Parameters<
  Parameters<AppDatabase["transaction"]>[0]
>[0];
export type Executor = AppDatabase | TransactionExecutor;

export interface CatalogFlowWithLatest {
  flow: StandardFlowRow;
  latest: StandardVersionRow;
  versions: StandardVersionRow[];
}

export function newestVersion(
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
  const fileErrors: string[] = [];
  const files = await readStandardFlowFiles(undefined, fileErrors);
  if (files == null) {
    console.warn(
      `Standard flows: no standards directory found at ${configuredStandardFlowsDir()}; leaving the catalog untouched.`,
    );
    return fileErrors;
  }

  const entries = orderCatalogByReferences(
    files.map(standardFileToCatalogEntry),
  );
  // A malformed file is reported, but the remaining standards still sync.
  const conflicts: string[] = [...fileErrors];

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

export async function loadCatalog(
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

export function versionFor(
  item: CatalogFlowWithLatest,
  version: number,
): StandardVersionRow | null {
  return item.versions.find((row) => row.version === version) ?? null;
}

export async function catalogItemFor(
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

export async function latestCatalogVersion(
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
