/**
 * Public subflow-instance surface.
 *
 * The implementation lives in cohesive modules:
 * - `definition`: template definition introspection (entry task, exits)
 * - `create`: place a template on the flow
 * - `reconcile`: keep placements aligned with template edits
 * - `boundaries`: link cleanup for entry/exit boundary tasks
 * - `queued-steps`: fail queued work whose task rows disappeared
 * - `lifecycle`: update, delete, and list placements
 * - `fork`: independent template copies
 *
 * This barrel keeps the existing `./subflow-instance-service` import path stable.
 */
export type { SubflowInstanceExit } from "./types";
export type { InstanceRow as SubflowInstanceRow } from "./types";
export {
  definitionTaskIds,
  templateEntryTaskId,
  templateExits,
} from "./definition";
export { createSubflowInstance } from "./create";
export { reconcileSubflowInstances } from "./reconcile";
export {
  pickInboundEntryTarget,
  planEntryRetarget,
  retargetInboundLinksToEntry,
  retargetSubflowEntryLinks,
  retargetSwitchConfig,
} from "./boundaries";
export {
  updateSubflowInstance,
  deleteSubflowInstance,
  deleteInstancesForTemplate,
  getSubflowInstances,
} from "./lifecycle";
export { forkSubflow } from "./fork";
