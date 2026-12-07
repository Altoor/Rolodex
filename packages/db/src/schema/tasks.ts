import {
  boolean,
  integer,
  json,
  pgEnum,
  pgTable,
  real,
  text,
} from "drizzle-orm/pg-core";
import { subflowInstances } from "./standard-flows";

export const decisionType = pgEnum("decisionType", ["choice", "noul", "score"]);

export const userDecisionType = pgEnum("userDecisionType", [
  "yesNo",
  "list",
  "dropdown",
]);

export const userDecisionOptionKind = pgEnum("userDecisionOptionKind", [
  "static",
  "dynamic",
]);

export const decisions = pgTable("decisions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  type: decisionType().default("choice").notNull(),
  decisionPremise: text("decisionPremise").notNull(),
  instruction: text("instruction").notNull(),
  options: text("options").array(),
  optionDescriptions: text("optionDescriptions").array(),
  authorId: integer("authorId").notNull(),
});

export const userDecisionOptions = pgTable("userDecisionOptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  taskId: integer("taskId").notNull(),
  kind: userDecisionOptionKind("kind").default("static").notNull(),
  label: text("label"),
  description: text("description"),
  value: text("value"),
  // Dynamic source config: { mode, path, where }.
  selector: json("selector"),
  labelPath: text("labelPath"),
  descriptionPath: text("descriptionPath"),
  valuePath: text("valuePath"),
  resultTaskId: integer("resultTaskId"),
  appendState: boolean("appendState").default(false).notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
});

export const taskResults = pgTable("taskResults", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  taskId: integer("taskId").notNull(),
  type: decisionType().default("choice").notNull(),
  option: text("option"),
  scoreThreshold: real("scoreThreshold"),
  probabilityThreshold: real("probabilityThreshold"),
  confidenceThreshold: real("confidenceThreshold"),
  resultTaskId: integer("resultTaskId"),
  appendState: boolean("appendState").default(false).notNull(),
});

export const TaskType = pgEnum("TaskType", [
  "decision",
  "textPrompt",
  "tool",
  "userDecision",
  "input",
]);

export const toolOutputTypeEnum = pgEnum("ToolOutputType", [
  "normal",
  "foreach",
]);

/**
 * A real task row that acts as a subflow instance's boundary. Entry rows are
 * targets for parent edges; exit rows are sources. The queue passes through
 * them and continues the linked template inside the instance.
 */
export const subflowBoundaryRole = pgEnum("subflowBoundaryRole", [
  "entry",
  "exit",
]);

export const tasks = pgTable("tasks", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  type: TaskType().default("decision").notNull(),
  decisionId: integer("decisionId"),
  fallbackTaskId: integer("fallbackTaskId"),
  toolKey: text("toolKey"),
  toolConfig: json("toolConfig"),
  toolOutputType: toolOutputTypeEnum("toolOutputType")
    .default("normal")
    .notNull(),
  // Conditional tool branches (currently used by the `if` tool).
  onTrueTaskId: integer("onTrueTaskId"),
  onFalseTaskId: integer("onFalseTaskId"),
  // For foreach tasks: runs once after every per-item branch is terminal.
  joinTaskId: integer("joinTaskId"),
  // Generation model used by prompt-style tools.
  model: text("model"),
  // System One decision model used by decision tasks and todo selection.
  decisionModel: text("decisionModel"),
  // Which tool-state values decision tasks add to the model's prompt state.
  // Shape: { mode: "none" | "all" | "paths", paths: string[] }. This never
  // changes the run's task state or tool state.
  decisionStateConfig: json("decisionStateConfig"),
  // Decision tasks ask the user to choose when the model finds no match.
  forceUserDecideIfNoMatch: boolean("forceUserDecideIfNoMatch")
    .default(true)
    .notNull(),
  // Presentation settings for userDecision tasks.
  userDecisionType: userDecisionType("userDecisionType")
    .default("list")
    .notNull(),
  userDecisionConfig: json("userDecisionConfig"),
  // Model-backed tasks default to exclusive execution; deterministic tools and
  // user decisions may run alongside other queued steps.
  canRunInParallel: boolean("canRunInParallel").default(true).notNull(),
  // Prioritized steps jump to the top of the queue, even when they must run
  // exclusively.
  prioritize: boolean("prioritize").default(false).notNull(),
  // Draft tasks belong to an assisted task-builder run. They are hidden from
  // normal task lists/export and promoted or deleted when the run ends.
  isDraft: boolean("isDraft").default(false).notNull(),
  draftOwnerId: integer("draftOwnerId"),
  // Boundary rows belong to one placed subflow instance. They are not part of
  // the reusable template definition; parent edges point at their positive ids.
  // Deleting the placement removes its boundary rows with it.
  subflowInstanceId: integer("subflowInstanceId").references(
    () => subflowInstances.id,
    { onDelete: "cascade" },
  ),
  subflowBoundaryRole: subflowBoundaryRole("subflowBoundaryRole"),
  /** The named exit this row represents (matches the instance's exit id). */
  subflowBoundaryExitId: text("subflowBoundaryExitId"),
});
