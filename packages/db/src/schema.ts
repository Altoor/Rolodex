import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  json,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
// Tool state is intentionally opaque at the database layer. The tools package
// owns the precise ToolStateEntry type; keeping this local avoids a package
// cycle between @repo/db and @repo/tools.
type ToolStateEntry = unknown;

export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  email: text("email").unique().notNull(),
  hashedPassword: text("hashedPassword").notNull(),
  /**
   * Installation administrators. The first account created becomes an admin
   * and can promote/demote other accounts from the admin page.
   */
  isAdmin: boolean("isAdmin").default(false).notNull(),
});

export const todos = pgTable(
  "todos",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    done: boolean("done").default(false).notNull(),
    doByDate: timestamp("do_by_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    authorId: integer("author_id").notNull(),
    actorId: integer("actor_id").notNull(),
    descriptionEmbedding: vector("descriptionEmbedding", {
      dimensions: 768,
    }),
  },
  (table) => [
    index("todos_description_embedding_idx").using(
      "hnsw",
      table.descriptionEmbedding.op("vector_cosine_ops"),
    ),
  ],
);

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

export const fileEntryKind = pgEnum("fileEntryKind", ["file", "folder"]);

export const fileType = pgEnum("fileType", [
  "image",
  "text",
  "plaintext",
  "audio",
  "video",
  "other",
]);

/**
 * One shared tree of files and folders backed by the physical files/ root.
 * `relativePath` is POSIX-style and relative to FILES_ROOT.
 *
 * Folders can be marked private by their owner. Privacy is inherited through
 * the path: a row is visible only when no ancestor folder is private for a
 * different user. Each user can select one of their accessible folders as a
 * search root through `userSettings.rootFolderId`; a root narrows that user's
 * task/flow file searches to its subtree.
 */
export const fileEntries = pgTable(
  "fileEntries",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    parentId: integer("parentId").references(
      (): AnyPgColumn => fileEntries.id,
      { onDelete: "set null" },
    ),
    kind: fileEntryKind("kind").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    relativePath: text("relativePath").notNull(),
    ownerId: integer("ownerId").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    isPrivate: boolean("isPrivate").notNull().default(false),
    fileType: fileType("fileType"),
    mimeType: text("mimeType"),
    size: bigint("size", { mode: "number" }),
    contentHash: text("contentHash"),
    filesystemModifiedAt: timestamp("filesystemModifiedAt", {
      withTimezone: true,
    }),
    lastEditedAt: timestamp("lastEditedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    deletedAt: timestamp("deletedAt", { withTimezone: true }),
    embedding: vector("embedding", { dimensions: 768 }),
  },
  (table) => [
    // One live entry per path in the shared tree.
    uniqueIndex("file_entries_path_live_idx")
      .on(table.relativePath)
      .where(sql`"deletedAt" IS NULL`),
    index("file_entries_parent_idx").on(table.parentId),
    index("file_entries_owner_idx").on(table.ownerId),
    index("file_entries_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  ],
);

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
]);

export const toolOutputTypeEnum = pgEnum("ToolOutputType", [
  "normal",
  "foreach",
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
});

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

/**
 * One externally reachable REST hook owned by a user. The slug is random and
 * unguessable; requests must also present the endpoint's API key.
 */
export const apiEndpoints = pgTable(
  "apiEndpoints",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: integer("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    slug: text("slug").notNull().unique(),
    taskId: integer("taskId")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    /** SHA-256 of the full API key. The key itself is never stored. */
    keyHash: text("keyHash").notNull(),
    keyPrefix: text("keyPrefix").notNull(),
    keyLastFour: text("keyLastFour").notNull(),
    /** Optional field in the request body used as the task state. */
    stateField: text("stateField"),
    enabled: boolean("enabled").default(true).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("api_endpoints_user_idx").on(table.userId),
    uniqueIndex("api_endpoints_key_hash_idx").on(table.keyHash),
  ],
);

/**
 * One optional per-user key for the standard `/api/v1` surface. Endpoint keys
 * remain valid; this gives users a single key they can rotate independently.
 */
export const standardApiKeys = pgTable("standardApiKeys", {
  userId: integer("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** SHA-256 of the full API key. The key itself is never stored. */
  keyHash: text("keyHash").notNull().unique(),
  keyPrefix: text("keyPrefix").notNull(),
  keyLastFour: text("keyLastFour").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * One accepted invocation of an API endpoint. It maps the public request id to
 * the standard run that executes the endpoint's task.
 */
export const apiRequests = pgTable(
  "apiRequests",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    endpointId: uuid("endpointId")
      .notNull()
      .references(() => apiEndpoints.id, { onDelete: "cascade" }),
    userId: integer("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    runId: uuid("runId")
      .notNull()
      .unique()
      .references(() => runs.id, { onDelete: "cascade" }),
    /** Snapshot of the state that was queued. */
    state: text("state").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("api_requests_endpoint_idx").on(table.endpointId),
    index("api_requests_user_idx").on(table.userId),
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

export const models = pgTable("models", {
  name: text("name").unique().primaryKey().notNull(),
  description: text("description"),
  pulled: boolean("pulled").default(false).notNull(),
  modified_at: date("modified_at"),
  model: text("model"),
  size: bigint("size", { mode: "bigint" }),
  digest: text("digest"),
  details: json("details"),
  expires_at: date("expires_at"),
  size_vram: bigint("size_vram", { mode: "bigint" }),
  capabilities: text("capabilities").array(),
});

export const transcriberBackend = pgEnum("transcriberBackend", [
  "whisper_cpp",
  "faster_whisper",
]);

/**
 * Global application settings. The table is a singleton: the service always
 * reads and writes row id 1. Empty strings mean "fall back to the environment
 * default", which keeps container configuration usable without a migration seed.
 */
export const appSettings = pgTable("appSettings", {
  id: integer("id").primaryKey().default(1),
  ollamaBaseUrl: text("ollamaBaseUrl").notNull().default(""),
  transcriberBackend: transcriberBackend("transcriberBackend")
    .default("faster_whisper")
    .notNull(),
  whisperApiUrl: text("whisperApiUrl").notNull().default(""),
  whisperModel: text("whisperModel"),
  // Upper bound for steps the queue may execute at the same time.
  maxParallelTasks: integer("maxParallelTasks").default(5).notNull(),
  // Optional per-request Ollama keep_alive. Null means "do not send one", so
  // the Ollama server's own OLLAMA_KEEP_ALIVE setting applies (the compose
  // files set 30m). This avoids the app overriding deployment configuration.
  ollamaKeepAlive: text("ollamaKeepAlive"),
  // Warm model-backed steps before they run, and optionally at startup.
  preloadModels: boolean("preloadModels").default(true).notNull(),
  warmModelsOnStartup: boolean("warmModelsOnStartup").default(false).notNull(),
  // Installation-wide model defaults. Users may override any of these in their
  // own settings; null falls back to the built-in or environment default.
  defaultModelName: text("defaultModelName").references(() => models.name, {
    onDelete: "set null",
  }),
  defaultDecisionModelName: text("defaultDecisionModelName").references(
    () => models.name,
    {
      onDelete: "set null",
    },
  ),
  defaultVisionModelName: text("defaultVisionModelName").references(
    () => models.name,
    {
      onDelete: "set null",
    },
  ),
  defaultOcrModelName: text("defaultOcrModelName").references(
    () => models.name,
    {
      onDelete: "set null",
    },
  ),
  updatedAt: timestamp("updatedAt", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Installation-wide catalog entry for a standard flow. Standard flows are
 * authored once and materialized into each user's workspace as subflow rows.
 * `key` is the stable identity shared by every seeded copy and every version.
 */
export const standardFlowKind = pgEnum("standardFlowKind", ["subflow", "flow"]);

export const standardFlows = pgTable("standardFlows", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  /** Stable, slug-like catalog key. Never change it after publishing. */
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  kind: standardFlowKind("kind").default("subflow").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * An immutable published version of a standard flow. New content always gets
 * a new row, so existing users can be compared against the exact definition
 * they were seeded from. `contentHash` covers the canonical content (without
 * the stable key) and is used to detect local customization.
 */
export const standardFlowVersions = pgTable(
  "standardFlowVersions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    standardFlowId: integer("standardFlowId")
      .notNull()
      .references(() => standardFlows.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    name: text("name").notNull(),
    definition: json("definition").notNull(),
    inputMappings: json("inputMappings")
      .notNull()
      .default(sql`'[]'::json`),
    outputMappings: json("outputMappings")
      .notNull()
      .default(sql`'[]'::json`),
    maxDepth: integer("maxDepth").notNull().default(5),
    contentHash: text("contentHash").notNull(),
    notes: text("notes").notNull().default(""),
    publishedBy: integer("publishedBy").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedAt: timestamp("publishedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("standard_flow_versions_flow_version_idx").on(
      table.standardFlowId,
      table.version,
    ),
    index("standard_flow_versions_flow_idx").on(table.standardFlowId),
  ],
);

/**
 * A reusable subflow that can be instantiated as a single node inside other
 * flows. Each subflow carries a stable `key` (machine-readable identifier),
 * a human-friendly `name`, and a `version` that changes whenever the
 * definition is mutated.
 *
 * The actual task graph lives inside `definition` as a flat list of task
 * objects whose ids are remapped during instantiation.  The `inputSchema`
 * and `outputSchema` describe the typed interface the subflow exposes so
 * that callers can connect parent-flow tasks to the subflow's entry and
 * exit points.
 *
 * `entryPoints` lists which task ids (inside the definition) accept input
 * edges from outside the subflow.  `exitPoints` lists which task ids may
 * produce output edges to parent-flow tasks.
 *
 * Standard-flow provenance lives in `sourceKey` / `sourceVersion`. A seeded
 * copy stops receiving automatic updates as soon as its content no longer
 * matches `sourceContentHash` (or `customized` is set by the user). The
 * original standard is always retained in `standardFlowVersions`, so a user
 * can review, reset, or explicitly keep their customized copy.
 */
export const subflows = pgTable(
  "subflows",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    ownerId: integer("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Unique, slug-like key scoped to the owner. */
    key: text("key").notNull(),
    /** Human-readable label shown in the builder. */
    name: text("name").notNull(),
    /** Semver-style version that increments on every schema change. */
    version: integer("version").notNull().default(1),
    /**
     * Full task graph definition. Shape: { format: "rolodex-tasks", version,
     * tasks: ExportTask[], decisions: ExportDecision[], subflowRefs?: [] }.
     */
    definition: json("definition").notNull(),
    /**
     * Input mappings: which parent-task fields or results connect to the
     * subflow's entry points. Shape: [{ subflowTaskId, sourceTaskId,
     * sourceKind: "input" | "taskField" | "taskResult", sourceHandle }].
     */
    inputMappings: json("inputMappings")
      .notNull()
      .default(sql`'[]'::json`),
    /**
     * Output mappings: which subflow exit tasks connect to parent tasks.
     * Shape: [{ subflowTaskId, targetTaskId, targetField, targetHandle }].
     */
    outputMappings: json("outputMappings")
      .notNull()
      .default(sql`'[]'::json`),
    /**
     * Maximum nesting depth when this subflow is used inside another
     * subflow. Prevents stack overflows and confusing UI.
     */
    maxDepth: integer("maxDepth").notNull().default(5),
    /** Stable catalog key this copy was seeded from, if any. */
    sourceKey: text("sourceKey"),
    /** Catalog version this copy was last synchronized with. */
    sourceVersion: integer("sourceVersion"),
    /** Hash of the materialized standard content at the last sync/reset. */
    sourceContentHash: text("sourceContentHash"),
    /** True once the user changed a seeded copy from its standard content. */
    customized: boolean("customized").default(false).notNull(),
    /**
     * Highest standard version the user explicitly chose to keep instead of
     * updating. Suppresses update prompts for that version without pretending
     * the copy is based on it.
     */
    dismissedVersion: integer("dismissedVersion"),
    /** When the copy last successfully synced from the catalog. */
    lastSyncedAt: timestamp("lastSyncedAt", { withTimezone: true }),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("subflows_owner_key_idx").on(table.ownerId, table.key),
    // One live copy of each standard flow per user.
    uniqueIndex("subflows_owner_source_key_idx")
      .on(table.ownerId, table.sourceKey)
      .where(sql`"sourceKey" IS NOT NULL`),
    index("subflows_owner_idx").on(table.ownerId),
    index("subflows_source_key_idx").on(table.sourceKey),
  ],
);

/**
 * A user deliberately removed a seeded standard flow. The suppression keeps
 * the next sync from recreating it. Restoring removes the row and seeds the
 * latest version again.
 */
export const standardFlowSuppressions = pgTable(
  "standardFlowSuppressions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    ownerId: integer("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceKey: text("sourceKey").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("standard_flow_suppressions_owner_key_idx").on(
      table.ownerId,
      table.sourceKey,
    ),
  ],
);

export const userSettings = pgTable(
  "userSettings",
  {
    userId: integer("userId")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    /** The viewer's personal search/create root. Shared folders may be roots
     * for several users; null means the whole accessible tree. */
    rootFolderId: integer("rootFolderId").references(() => fileEntries.id, {
      onDelete: "set null",
    }),
    defaultTaskId: integer("defaultTaskId").references(() => tasks.id, {
      onDelete: "set null",
    }),
    /** Opt in to assisted runs from the landing page and task builder. */
    autoImprovement: boolean("autoImprovement").default(false).notNull(),
    defaultModelName: text("defaultModelName").references(() => models.name, {
      onDelete: "set null",
    }),
    defaultDecisionModelName: text("defaultDecisionModelName").references(
      () => models.name,
      {
        onDelete: "set null",
      },
    ),
    defaultVisionModelName: text("defaultVisionModelName").references(
      () => models.name,
      {
        onDelete: "set null",
      },
    ),
    defaultOcrModelName: text("defaultOcrModelName").references(
      () => models.name,
      {
        onDelete: "set null",
      },
    ),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("user_settings_root_folder_idx").on(table.rootFolderId)],
);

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
