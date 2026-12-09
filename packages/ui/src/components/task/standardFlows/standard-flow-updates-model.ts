import type { StandardFlowUpdateItem } from "./standard-flow-types";

interface StandardFlowUpdateSource {
  needsReview?: boolean | null;
  subflowId?: number | null;
  availableVersion?: number | null;
  currentVersion?: number | null;
  customized?: boolean | null;
  name?: string | null;
}

/** Narrows the query result to updates that can actually be reviewed. */
export function pendingStandardFlowUpdates(
  updates: readonly StandardFlowUpdateSource[] | null | undefined,
): StandardFlowUpdateItem[] {
  return (updates ?? []).flatMap((update) => {
    if (
      !update.needsReview ||
      update.subflowId == null ||
      update.availableVersion == null
    ) {
      return [];
    }
    return [
      {
        subflowId: update.subflowId,
        availableVersion: update.availableVersion,
        currentVersion: update.currentVersion,
        customized: update.customized,
        name: update.name ?? "Standard flow",
      },
    ];
  });
}
