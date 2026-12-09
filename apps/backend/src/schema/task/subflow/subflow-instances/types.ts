import type { db, subflowInstances, subflows } from "@repo/db";

/** Database handle or an open transaction. */
export type Executor =
  typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export type SubflowRow = typeof subflows.$inferSelect;
export type InstanceRow = typeof subflowInstances.$inferSelect;

export interface SubflowInstanceExit {
  id: string;
  name: string;
  /** Task in the shared template whose output feeds this exit. */
  sourceTaskId: number;
  sourceHandle: string | null;
  /** Real boundary task the parent flow can connect from. */
  exitTaskId: number;
}
