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

export const evalRuns = pgTable(
  "evalRuns",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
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
