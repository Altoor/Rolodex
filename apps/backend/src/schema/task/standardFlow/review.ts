import { eq, isNotNull } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflows } from "@repo/db";
import {
  deleteOrphanedPositiveTasks,
  materializeTemplateTasks,
} from "../subflow/template-tasks";
import { reconcileSubflowInstances } from "../subflow/subflow-instance-service";
import {
  catalogItemFor,
  loadCatalog,
  versionFor,
  type Executor,
} from "./catalog-store";
import {
  contentFromSubflow,
  flowContentHash,
  summariseFlowChanges,
  type FlowChange,
  type FlowContent,
} from "./content";
import { detectCustomized, materializeCatalogVersion } from "./materialize";

type SubflowRow = typeof subflows.$inferSelect;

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

export async function getStandardFlowUpdates(): Promise<StandardFlowUpdate[]> {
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
  const standard = materializeCatalogVersion(item, target, row, refs).content;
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
  const standard = materializeCatalogVersion(item, target, row, refs).content;

  return db.transaction(async (tx) => {
    const [updated] = await tx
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

    await materializeTemplateTasks(tx, row.id, standard.definition, {
      authorId: updated.ownerId,
    });
    await deleteOrphanedPositiveTasks(tx, row.definition, standard.definition);
    await reconcileSubflowInstances(
      tx,
      row.id,
      standard.definition,
      row.definition,
    );

    return updated;
  });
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
