import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  json,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Offline evaluation harness. Prompt, decision, and standard-flow versions are
 * scored against golden datasets by a dedicated judge model. Nothing here is
 * read by the runtime task queue; the tables only feed publish decisions and
 * the evaluation CLI.
 */
export const evalTargetKind = pgEnum("evalTargetKind", [
  "prompt",
  "decision",
  "flow",
]);

export const evalRunStatus = pgEnum("evalRunStatus", [
  "running",
  "completed",
  "failed",
]);

/**
 * How often a saved evaluation may run on its own. Auto-run is opt-in for each
 * evaluation, so a fresh installation never starts a nightly model workload.
 */
export const evaluationAutoRunFrequency = pgEnum("evaluationAutoRunFrequency", [
  "hourly",
  "daily",
  "weekly",
]);

/**
 * A saved evaluation definition. It references an existing prompt task,
 * decision, or standard flow by its stable key; it never creates or edits the
 * thing it measures. The optional files are materialized into the initial
 * tool state so a prompt or flow can read them with `{{files.0.text}}`.
 */
export const evaluations = pgTable(
  "evaluations",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    authorId: integer("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    targetKind: evalTargetKind("targetKind").notNull(),
    /** Prompt task id, decision id, or standard-flow catalog key. */
    targetKey: text("targetKey").notNull(),
    /** Human-readable target label snapshotted when the evaluation is saved. */
    targetName: text("targetName").notNull().default(""),
    /** Optional standard-flow version; null means "latest at run time". */
    targetVersion: integer("targetVersion"),
    /** Initial run state (the input text/state). */
    state: text("state").notNull().default(""),
    /** Optional per-evaluation tool config merged into the target. */
    toolConfig: json("toolConfig"),
    /** File entry ids materialized into the initial tool state. */
    fileIds: integer("fileIds")
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    /** Inline todos materialized as `{ todos: [...] }` for the evaluation. */
    todos: json("todos")
      .notNull()
      .default(sql`'[]'::json`),
    /** Expected output: PromptExpected, DecisionExpected, or FlowExpected. */
    expected: json("expected")
      .notNull()
      .default(sql`'{}'::json`),
    /** Generation model under test. Empty means "resolve from env/default". */
    generationModel: text("generationModel").notNull().default(""),
    /** Decision model used by flow decision tasks. */
    decisionModel: text("decisionModel").notNull().default(""),
    /** Independent judge model; never silently equals the generation model. */
    judgeModel: text("judgeModel").notNull().default(""),
    passThreshold: real("passThreshold").notNull().default(0.5),
    /** Off by default. The scheduler only considers enabled evaluations. */
    autoRunEnabled: boolean("autoRunEnabled").notNull().default(false),
    autoRunFrequency: evaluationAutoRunFrequency("autoRunFrequency")
      .notNull()
      .default("daily"),
    /** Local server hour (0-23) for daily/weekly schedules. */
    autoRunHour: integer("autoRunHour").notNull().default(3),
    /** Local server weekday (0=Sunday) for weekly schedules. */
    autoRunWeekday: integer("autoRunWeekday").notNull().default(1),
    autoRunNextAt: timestamp("autoRunNextAt", { withTimezone: true }),
    lastRunId: integer("lastRunId"),
    lastRunAt: timestamp("lastRunAt", { withTimezone: true }),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("evaluations_author_idx").on(table.authorId, table.updatedAt),
    index("evaluations_due_idx")
      .on(table.autoRunNextAt)
      .where(sql`"autoRunEnabled" = true`),
  ],
);

/**
 * A text file owned by one saved evaluation. Attachments live with the
 * evaluation instead of the shared Files tree, so dropping a file onto the
 * evaluations page never pollutes `files/`. Deleting the evaluation cascades.
 */
export const evaluationAttachments = pgTable(
  "evaluationAttachments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    evaluationId: integer("evaluationId")
      .notNull()
      .references(() => evaluations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    contentType: text("contentType").notNull().default("text/plain"),
    size: integer("size").notNull().default(0),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("evaluation_attachments_evaluation_idx").on(
      table.evaluationId,
      table.createdAt,
    ),
  ],
);

export const evalRuns = pgTable(
  "evalRuns",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    /** Saved evaluation that produced this run, when it came from the UI. */
    evaluationId: integer("evaluationId").references(() => evaluations.id, {
      onDelete: "set null",
    }),
    /** Dataset identifier, usually the fixture file's `name`. */
    dataset: text("dataset").notNull(),
    targetKind: evalTargetKind("targetKind").notNull(),
    /** Prompt name, decision name, or standard-flow catalog key. */
    targetKey: text("targetKey").notNull(),
    /** Standard-flow version or prompt/decision revision, when known. */
    targetVersion: integer("targetVersion"),
    /** The generation model used for cases. */
    generationModel: text("generationModel").notNull(),
    /** The independent judge model used for model-graded metrics. */
    judgeModel: text("judgeModel").notNull(),
    metricProvider: text("metricProvider").notNull().default("native"),
    status: evalRunStatus("status").default("running").notNull(),
    /** { overallScore, metricAverages, passedCount, caseCount }. */
    summary: json("summary"),
    error: text("error"),
    startedAt: timestamp("startedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    finishedAt: timestamp("finishedAt", { withTimezone: true }),
  },
  (table) => [
    index("eval_runs_target_idx").on(
      table.targetKind,
      table.targetKey,
      table.startedAt,
    ),
    index("eval_runs_dataset_idx").on(table.dataset),
    index("eval_runs_evaluation_idx").on(table.evaluationId, table.startedAt),
  ],
);

export const evalCaseResults = pgTable(
  "evalCaseResults",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    runId: integer("runId")
      .notNull()
      .references(() => evalRuns.id, { onDelete: "cascade" }),
    caseId: text("caseId").notNull(),
    caseName: text("caseName").notNull().default(""),
    passed: boolean("passed").default(false).notNull(),
    /** MetricScore[] for this case. */
    metrics: json("metrics")
      .notNull()
      .default(sql`'[]'::json`),
    /** Normalized actual output: text, chosen option, tool calls, etc. */
    actual: json("actual"),
    expected: json("expected"),
    error: text("error"),
    latencyMs: integer("latencyMs"),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("eval_case_results_run_idx").on(table.runId),
    uniqueIndex("eval_case_results_run_case_idx").on(table.runId, table.caseId),
  ],
);

/**
 * Aggregated score for one version of a target. The comparison helper reads
 * the newest row per (target, version, dataset) to recommend whether a
 * candidate should replace the current standard.
 */
export const evalVersionScores = pgTable(
  "evalVersionScores",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    targetKind: evalTargetKind("targetKind").notNull(),
    targetKey: text("targetKey").notNull(),
    targetVersion: integer("targetVersion"),
    dataset: text("dataset").notNull(),
    metricProvider: text("metricProvider").notNull().default("native"),
    judgeModel: text("judgeModel").notNull(),
    generationModel: text("generationModel").notNull(),
    runId: integer("runId").references(() => evalRuns.id, {
      onDelete: "set null",
    }),
    /** { [metric]: averageScore }. */
    scores: json("scores")
      .notNull()
      .default(sql`'{}'::json`),
    overallScore: real("overallScore").notNull().default(0),
    caseCount: integer("caseCount").notNull().default(0),
    passedCount: integer("passedCount").notNull().default(0),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("eval_version_scores_target_idx").on(
      table.targetKind,
      table.targetKey,
      table.targetVersion,
      table.dataset,
      table.createdAt,
    ),
  ],
);
