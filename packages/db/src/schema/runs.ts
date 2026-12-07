import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  json,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { subflowInstances } from "./standard-flows";
import { users } from "./users";

// Tool state is intentionally opaque at the database layer. The tools package
// owns the precise ToolStateEntry type; keeping this local avoids a package
// cycle between @repo/db and @repo/tools.
type ToolStateEntry = unknown;

export const runMode = pgEnum("runMode", ["standard", "assisted"]);

export const runStatus = pgEnum("runStatus", [
  "running",
  "awaiting_step_review",
  "awaiting_decision_review",
  "awaiting_user_choice",
  "completed",
  "cancelled",
  "failed",
]);

/**
 * One chain run. Standard runs are executed by the queue exactly as before;
 * assisted runs pause after each reviewed step until the user accepts it.
 */
export const runs = pgTable(
  "runs",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: integer("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: runMode("mode").default("standard").notNull(),
    status: runStatus("status").default("running").notNull(),
    state: text("state").notNull(),
    startTaskId: integer("startTaskId"),
    startTaskSnapshot: json("startTaskSnapshot"),
    parentRunId: uuid("parentRunId"),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("runs_status_user_idx").on(table.status, table.userId),
    index("runs_mode_idx").on(table.mode),
  ],
);

export const attemptKind = pgEnum("attemptKind", [
  "initial",
  "revision",
  "replay",
]);

export const attemptStatus = pgEnum("attemptStatus", [
  "running",
  "succeeded",
  "failed",
  "cancelled",
  "committed",
]);

/**
 * One execution of a step with a particular task snapshot. A rejected outcome
 * is kept here until the run is accepted/cancelled so it can be previewed and
 * compared; it is never partially committed.
 */
export const stepAttempts = pgTable(
  "stepAttempts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    queuedTaskId: integer("queuedTaskId")
      .notNull()
      .references(() => queuedTasks.id, { onDelete: "cascade" }),
    runId: uuid("runId")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    attemptNumber: integer("attemptNumber").notNull(),
    kind: attemptKind("kind").default("initial").notNull(),
    status: attemptStatus("status").default("running").notNull(),
    taskSnapshot: json("taskSnapshot").notNull(),
    beforeState: text("beforeState").notNull(),
    beforeToolState: json("beforeToolState")
      .notNull()
      .default(sql`'[]'::json`),
    afterState: text("afterState"),
    afterToolState: json("afterToolState"),
    result: json("result"),
    effectJournal: json("effectJournal"),
    revision: json("revision"),
    review: json("review"),
    workspaceKey: text("workspaceKey"),
    cause: text("cause"),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    finishedAt: timestamp("finishedAt", { withTimezone: true }),
    committedAt: timestamp("committedAt", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("step_attempts_step_number_idx").on(
      table.queuedTaskId,
      table.attemptNumber,
    ),
    index("step_attempts_run_idx").on(table.runId),
  ],
);

/**
 * Append-only observable trace for an assisted run. Events are scoped to the
 * run and removed with it.
 */
export const traceEvents = pgTable(
  "traceEvents",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    runId: uuid("runId")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    attemptId: integer("attemptId").references(() => stepAttempts.id, {
      onDelete: "cascade",
    }),
    sequence: integer("sequence").notNull(),
    kind: text("kind").notNull(),
    payload: json("payload"),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("trace_events_run_sequence_idx").on(table.runId, table.sequence),
    index("trace_events_attempt_idx").on(table.attemptId),
  ],
);

export const queuedTaskStatus = pgEnum("queuedTaskStatus", [
  "queued",
  "running",
  "awaiting_input",
  // A join row parked until every branch in its fork group is terminal.
  "waiting",
  "completed",
  "failed",
]);

export const queuedTasks = pgTable(
  "queuedTasks",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    taskId: integer("taskId").notNull(),
    /**
     * Set while the step runs inside a placed subflow instance. Removing the
     * placement also removes its queued steps so they can never resume in the
     * parent flow's scope.
     */
    subflowInstanceId: integer("subflowInstanceId").references(
      () => subflowInstances.id,
      { onDelete: "cascade" },
    ),
    state: text("state").notNull(),
    /** Accumulated structured tool output, separate from the immutable state. */
    toolState: json("toolState")
      .$type<ToolStateEntry[]>()
      .notNull()
      .default(sql`'[]'::json`),
    /** Set for foreach children. */
    parentQueuedTaskId: integer("parentQueuedTaskId"),
    /**
     * Groups a foreach fan-out and its join barrier. Every branch row inherits
     * the group; the join row uses it to wait for its siblings. Null outside a
     * fan-out (and for rows after the fan-in).
     */
    forkGroupId: uuid("forkGroupId"),
    /** Per-item ordinal inside a fan-out, used for deterministic join ordering. */
    forkIndex: integer("forkIndex"),
    /** True for the single barrier row that runs after all branches finish. */
    isJoin: boolean("isJoin").default(false).notNull(),
    /** Chain depth, used instead of a shared per-run step budget. */
    depth: integer("depth").notNull().default(0),
    status: queuedTaskStatus().default("queued").notNull(),
    // Groups all steps that belong to one chain run.
    runId: uuid("runId")
      .default(sql`gen_random_uuid()`)
      .notNull(),
    // The step's SystemOne answer, chosen branch and any note.
    result: json("result"),
    // Immutable snapshot of a choice that is waiting for the user.
    pendingChoice: json("pendingChoice"),
    queued_at: timestamp("queued_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    queued_by: integer("queued_by").notNull(),
    // Per-step generation model override.
    model: text("model"),
    // Per-step decision model override.
    decisionModel: text("decisionModel"),
  },
  (table) => [index("queued_tasks_fork_group_idx").on(table.forkGroupId)],
);
