/**
 * Pure logic for keeping a decision task's result branches in sync with the
 * decision it references.
 *
 * This file has no database dependencies so it can be unit-tested in
 * isolation.
 */

export type ResultBranchType = "choice" | "noul" | "score";

/** Minimal decision shape needed to derive result branches. */
export interface DecisionBranchSource {
  type: string;
  options?: Array<string | null> | null;
}

/** A result branch that should exist for a decision. */
export interface DesiredResultBranch {
  type: ResultBranchType;
  option: string | null;
  scoreThreshold: number | null;
  probabilityThreshold: number | null;
  confidenceThreshold: number | null;
}

/** The identity fields of an existing result branch. */
export interface ExistingResultBranch {
  id: number;
  type: string;
  option: string | null;
}

export interface ResultBranchSyncPlan {
  toAdd: DesiredResultBranch[];
  toDelete: ExistingResultBranch[];
}

/** Default thresholds applied to newly-created result branches. */
export const DEFAULT_PROBABILITY_THRESHOLD = 0.8;
export const DEFAULT_CONFIDENCE_THRESHOLD = 0.5;

/**
 * Builds the complete set of result branches a decision should have:
 *
 * - `choice`: one branch per option, probability 0.8 / confidence 0.5.
 * - `score`: one branch with an empty score threshold and confidence 0.5.
 * - `noul`: one branch with noul probability 0.8 and confidence 0.5.
 *
 * Options are trimmed, empty values are skipped, and duplicates are collapsed
 * so a decision with repeated labels still yields one branch per label.
 */
export function desiredResultBranches(
  decision: DecisionBranchSource,
): DesiredResultBranch[] {
  switch (decision.type) {
    case "choice": {
      const seen = new Set<string>();
      const branches: DesiredResultBranch[] = [];

      for (const raw of decision.options ?? []) {
        const option = raw?.trim();
        if (!option || seen.has(option)) continue;
        seen.add(option);
        branches.push({
          type: "choice",
          option,
          scoreThreshold: null,
          probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        });
      }

      return branches;
    }
    case "score":
      return [
        {
          type: "score",
          option: null,
          scoreThreshold: null,
          probabilityThreshold: null,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        },
      ];
    case "noul":
      return [
        {
          type: "noul",
          option: null,
          scoreThreshold: null,
          probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        },
      ];
    default:
      return [];
  }
}

function sameBranch(
  existing: ExistingResultBranch,
  desired: DesiredResultBranch,
): boolean {
  if (existing.type !== desired.type) return false;
  if (desired.type !== "choice") return true;
  return (existing.option ?? null) === desired.option;
}

/**
 * Compares the desired branches with the branches that already exist.
 *
 * Matching branches are kept untouched so a user's customized thresholds
 * survive option renames/reorders. Every unmatched existing branch is deleted
 * (mirror exactly), and every unmatched desired branch is added.
 */
export function planResultBranchSync(
  desired: DesiredResultBranch[],
  existing: ExistingResultBranch[],
): ResultBranchSyncPlan {
  const unmatched = [...existing];
  const toAdd: DesiredResultBranch[] = [];

  for (const branch of desired) {
    const index = unmatched.findIndex((entry) => sameBranch(entry, branch));
    if (index >= 0) {
      unmatched.splice(index, 1);
    } else {
      toAdd.push(branch);
    }
  }

  return { toAdd, toDelete: unmatched };
}
