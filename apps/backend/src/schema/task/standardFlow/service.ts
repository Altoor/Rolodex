/**
 * Public standard-flow service surface.
 *
 * The implementation lives in cohesive modules:
 * - `catalog-store`: repository-file catalog and version reads/writes
 * - `materialize`: catalog definitions -> local subflow content
 * - `sync`: seed and safely apply standard updates
 * - `review`: update discovery, diff review, reset, and keep-mine
 * - `publish`: immutable version publishing
 *
 * This file keeps the existing import path stable for GraphQL resolvers and
 * other backend modules.
 */
export {
  ensureStandardCatalog,
  getCatalogFlows,
  getCatalogVersions,
  standardCatalogFileKeys,
  type CatalogFlowWithLatest,
} from "./catalog-store";
export {
  createStandardSubflowInstance,
  restoreStandardFlow,
  seedStandardFlows,
  syncStandardFlows,
  type StandardFlowSyncResult,
} from "./sync";
export {
  getStandardFlowReview,
  getStandardFlowUpdates,
  keepMyStandardFlow,
  resetSubflowToStandard,
  type StandardFlowReview,
  type StandardFlowUpdate,
} from "./review";
export {
  publishStandardFlowFromSubflow,
  publishStandardFlowVersion,
  type PublishStandardFlowInput,
  type PublishStandardFlowResult,
} from "./publish";
