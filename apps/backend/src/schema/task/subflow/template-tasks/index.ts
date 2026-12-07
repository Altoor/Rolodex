/**
 * Public template-task surface.
 *
 * The implementation lives in cohesive modules:
 * - `definitions`: definition parsing plus definition <-> row value mapping
 * - `materialize`: create/update real rows behind a template
 * - `delete`: remove a template's rows and clear dangling links
 * - `task-sync`: mirror direct task edits back into owning definitions
 *
 * This barrel keeps the existing `./template-tasks` import path stable.
 */
export type { TemplateTaskDefinition } from "./definitions";
export { materializeTemplateTasks, templateTasksExist } from "./materialize";
export { deleteOrphanedPositiveTasks, deleteTemplateTasks } from "./delete";
export { nestedTaskFromRows } from "./definitions";
export {
  markTemplateCustomizedForTask,
  refreshTemplateDefinitionForTask,
} from "./task-sync";
