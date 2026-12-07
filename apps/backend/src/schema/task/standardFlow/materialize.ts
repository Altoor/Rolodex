import type { subflows } from "@repo/db";
import {
  materializeStandardDefinition,
  contentFromSubflow,
  flowContentHash,
  type FlowContent,
  type ResolvedSubflowRef,
} from "./content";
import {
  versionFor,
  type CatalogFlowWithLatest,
  type StandardVersionRow,
} from "./catalog-store";

type SubflowRow = typeof subflows.$inferSelect;

/** Materializes one catalog version against the ids of a local subflow. */
export function materializeCatalogVersion(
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
    { stableSourceIds: true },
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

/**
 * A seeded copy is customized when it was explicitly marked, when its content
 * no longer matches the hash recorded at seed time, or when older provenance
 * points at a version that no longer exists.
 */
export function detectCustomized(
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

  const base = materializeCatalogVersion(item, baseVersion, row, refs).content;
  return flowContentHash(base) !== currentHash;
}
