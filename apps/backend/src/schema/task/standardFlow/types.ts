import type { standardFlowVersions, standardFlows } from "@repo/db";
import { builder } from "../../builder";
import type {
  CatalogFlowWithLatest,
  PublishStandardFlowResult,
  StandardFlowReview,
  StandardFlowSyncResult,
  StandardFlowUpdate,
} from "./service";

export type StandardFlowRow = typeof standardFlows.$inferSelect;
export type StandardFlowVersionRow = typeof standardFlowVersions.$inferSelect;

export const StandardFlowVersionRef = builder
  .objectRef<StandardFlowVersionRow>("StandardFlowVersion")
  .implement({
    fields: (t) => ({
      id: t.exposeInt("id"),
      version: t.exposeInt("version"),
      name: t.exposeString("name"),
      definition: t.field({
        type: "JSON",
        nullable: false,
        resolve: (row) => row.definition ?? {},
      }),
      inputMappings: t.field({
        type: "JSON",
        nullable: true,
        resolve: (row) => row.inputMappings ?? null,
      }),
      outputMappings: t.field({
        type: "JSON",
        nullable: true,
        resolve: (row) => row.outputMappings ?? null,
      }),
      maxDepth: t.exposeInt("maxDepth"),
      contentHash: t.exposeString("contentHash"),
      notes: t.exposeString("notes"),
      publishedBy: t.exposeInt("publishedBy", { nullable: true }),
      publishedAt: t.expose("publishedAt", { type: "DateTime" }),
    }),
  });

export const StandardFlowRef = builder
  .objectRef<CatalogFlowWithLatest>("StandardFlow")
  .implement({
    fields: (t) => ({
      key: t.string({ resolve: (item) => item.flow.key }),
      name: t.string({ resolve: (item) => item.flow.name }),
      description: t.string({ resolve: (item) => item.flow.description }),
      kind: t.string({ resolve: (item) => item.flow.kind }),
      latestVersion: t.field({
        type: StandardFlowVersionRef,
        nullable: false,
        resolve: (item) => item.latest,
      }),
      versionCount: t.int({ resolve: (item) => item.versions.length }),
      updatedAt: t.field({
        type: "DateTime",
        nullable: false,
        resolve: (item) => item.flow.updatedAt,
      }),
    }),
  });

export const StandardFlowUpdateRef = builder
  .objectRef<StandardFlowUpdate>("StandardFlowUpdate")
  .implement({
    fields: (t) => ({
      subflowId: t.exposeInt("subflowId"),
      sourceKey: t.exposeString("sourceKey"),
      name: t.exposeString("name"),
      currentVersion: t.exposeInt("currentVersion", { nullable: true }),
      availableVersion: t.exposeInt("availableVersion"),
      customized: t.exposeBoolean("customized"),
      dismissed: t.exposeBoolean("dismissed"),
      needsReview: t.exposeBoolean("needsReview"),
    }),
  });

export const StandardFlowReviewRef = builder
  .objectRef<StandardFlowReview>("StandardFlowReview")
  .implement({
    fields: (t) => ({
      subflowId: t.exposeInt("subflowId"),
      sourceKey: t.exposeString("sourceKey"),
      name: t.exposeString("name"),
      currentVersion: t.exposeInt("currentVersion", { nullable: true }),
      targetVersion: t.exposeInt("targetVersion"),
      customized: t.exposeBoolean("customized"),
      changes: t.field({
        type: "JSON",
        nullable: false,
        resolve: (review) => review.changes,
      }),
      currentContent: t.field({
        type: "JSON",
        nullable: false,
        resolve: (review) => review.currentContent,
      }),
      standardContent: t.field({
        type: "JSON",
        nullable: false,
        resolve: (review) => review.standardContent,
      }),
    }),
  });

export const StandardFlowSyncResultRef = builder
  .objectRef<StandardFlowSyncResult>("StandardFlowSyncResult")
  .implement({
    fields: (t) => ({
      added: t.exposeInt("added"),
      updated: t.exposeInt("updated"),
      skippedCustomized: t.exposeInt("skippedCustomized"),
      upToDate: t.exposeInt("upToDate"),
      conflicts: t.exposeStringList("conflicts"),
    }),
  });

export const StandardFlowPublishResultRef = builder
  .objectRef<PublishStandardFlowResult>("StandardFlowPublishResult")
  .implement({
    fields: (t) => ({
      flow: t.field({
        type: StandardFlowRef,
        nullable: false,
        resolve: (result) => ({
          flow: result.flow,
          latest: result.version,
          versions: [result.version],
        }),
      }),
      version: t.field({
        type: StandardFlowVersionRef,
        nullable: false,
        resolve: (result) => result.version,
      }),
      created: t.exposeBoolean("created"),
      filePath: t.exposeString("filePath", { nullable: true }),
      fileWarning: t.exposeString("fileWarning", { nullable: true }),
      syncError: t.exposeString("syncError", { nullable: true }),
      applied: t.field({
        type: "JSON",
        nullable: true,
        resolve: (result) => result.sync ?? null,
      }),
    }),
  });

export function catalogItem(
  flow: StandardFlowRow,
  versions: StandardFlowVersionRow[],
): CatalogFlowWithLatest | null {
  const latest = versions.reduce<StandardFlowVersionRow | null>(
    (newest, row) => (!newest || row.version > newest.version ? row : newest),
    null,
  );
  if (!latest) return null;
  return { flow, latest, versions };
}
