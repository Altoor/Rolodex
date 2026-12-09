import { eq, sql } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, standardFlowVersions, standardFlows } from "@repo/db";
import { exportSubflowFile } from "../subflow/subflow-transfer/export-import";
import {
  standardFileToContent,
  standardFlowsWritable,
  writeStandardFlowFile,
} from "../subflow/subflow-transfer/standard-file";
import {
  subflowRefsFromDefinition,
  type SubflowDefinitionFile,
} from "../subflow/subflow-transfer/types";
import { loadSubflow, normaliseKey } from "../subflow/subflow-service";
import {
  latestCatalogVersion,
  newestVersion,
  type StandardFlowRow,
  type StandardVersionRow,
} from "./catalog-store";
import { flowContentHash, type FlowContent } from "./content";
import { syncStandardFlows, type StandardFlowSyncResult } from "./sync";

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
  /** Set when applying the new version failed after it was committed. */
  syncError?: string;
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
    try {
      return { ...result, sync: await syncStandardFlows() };
    } catch (err) {
      // The version is already committed. Report the failed apply instead of
      // throwing and making the caller believe nothing was published.
      return {
        ...result,
        syncError: err instanceof Error ? err.message : String(err),
      };
    }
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
  const version = latest
    ? unchanged
      ? latest.version
      : latest.version + 1
    : 1;

  let filePath: string | undefined;
  let fileWarning: string | undefined;
  let managedBy: "file" | "admin" = "admin";

  // Publishing unchanged content is a no-op; never rewrite the repository file
  // in that case (it would churn notes/metadata for no reason). A publish that
  // is explicitly not applied to users must not touch the checkout either.
  const shouldWriteFile =
    !unchanged && options.applyToUsers !== false && standardFlowsWritable();

  if (shouldWriteFile) {
    try {
      filePath = await writeStandardFlowFile({
        ...baseFile,
        definitionVersion: version,
      });
      // Only a file-backed entry may be retired when its file disappears.
      // Writing to a deployed image's ephemeral layer would otherwise make the
      // next startup believe the standard was deleted.
      managedBy = "file";
    } catch (err) {
      fileWarning = `Published to the database, but could not write ${key}.json: ${
        err instanceof Error ? err.message : String(err)
      }`;
      console.warn(`Standard flows: ${fileWarning}`);
    }
  } else if (!unchanged && options.applyToUsers !== false) {
    fileWarning =
      `Published version ${version} to the database only. ` +
      `This runtime is read-only; set STANDARD_FLOWS_WRITABLE=1 in a writable ` +
      `checkout to update standard-flows/${key}.json.`;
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
