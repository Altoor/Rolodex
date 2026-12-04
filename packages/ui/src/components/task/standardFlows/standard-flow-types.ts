/** A standard-flow copy whose published version can be reviewed. */
export interface StandardFlowUpdateItem {
  subflowId: number;
  availableVersion: number;
  currentVersion?: number | null;
  customized?: boolean | null;
  name: string;
}

/** The target selected from the updates list for review. */
export interface StandardFlowReviewTarget {
  subflowId: number;
  version: number;
  name: string;
}

/** One line in a standard-flow review diff. */
export interface StandardFlowChange {
  label?: string;
  kind?: string;
}
