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
 * Installation-wide catalog entry for a standard flow. Standard flows are
 * authored once and materialized into each user's workspace as subflow rows.
 * `key` is the stable identity shared by every seeded copy and every version.
 */
export const standardFlowKind = pgEnum("standardFlowKind", ["subflow", "flow"]);

/**
 * Where a catalog entry comes from. File-managed entries are reconciled
 * against `standard-flows/*.json` on every startup; admin-published entries
 * live only in the database and are never removed by the file sync.
 */
export const standardFlowManagedBy = pgEnum("standardFlowManagedBy", [
  "file",
  "admin",
]);

export const standardFlows = pgTable("standardFlows", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  /** Stable, slug-like catalog key. Never change it after publishing. */
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  kind: standardFlowKind("kind").default("subflow").notNull(),
  /** File-managed entries are seeded from the repository and reconciled. */
  managedBy: standardFlowManagedBy("managedBy").default("admin").notNull(),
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
    // The unique index already covers lookups by standardFlowId.
    uniqueIndex("standard_flow_versions_flow_version_idx").on(
      table.standardFlowId,
      table.version,
    ),
    index("standard_flow_versions_published_by_idx").on(table.publishedBy),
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
 * Subflows are a shared library: all signed-in users can read and edit every
 * row. `ownerId` records the creator for attribution only.
 *
 * Standard-flow provenance lives in `sourceKey` / `sourceVersion`. A seeded
 * copy stops receiving automatic updates as soon as its content no longer
 * matches `sourceContentHash` (or `customized` is set by the user). The
 * original standard is always retained in `standardFlowVersions`, so a user
 * can review, reset, or explicitly keep their customized copy. Because the
 * library is shared there is exactly one copy per standard flow.
 */
export const subflows = pgTable(
  "subflows",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    /** Creator of the row; does not restrict access. */
    ownerId: integer("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Unique, slug-like key shared across the whole library. */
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
    // Subflows are a shared library, so keys are globally unique.
    uniqueIndex("subflows_key_idx").on(table.key),
    // One shared copy of each standard flow.
    uniqueIndex("subflows_source_key_idx")
      .on(table.sourceKey)
      .where(sql`"sourceKey" IS NOT NULL`),
    index("subflows_owner_idx").on(table.ownerId),
  ],
);

/**
 * One placement of a reusable subflow template. Instances share the template's
 * canonical task rows, so editing the template updates every instance. Only the
 * boundary is per-instance: `entryTaskId` and each exit's `exitTaskId` are real
 * task rows that parent flows can connect to.
 *
 * `entryTemplateTaskId` and `exits[].sourceTaskId` point at the shared template
 * tasks. Shape of `exits`:
 * [{ id, name, sourceTaskId, sourceHandle, exitTaskId }].
 */
export const subflowInstances = pgTable(
  "subflowInstances",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    subflowId: integer("subflowId")
      .notNull()
      .references(() => subflows.id, { onDelete: "cascade" }),
    /** Human-readable label; defaults to the template name. */
    name: text("name").notNull(),
    positionX: real("positionX").default(0).notNull(),
    positionY: real("positionY").default(0).notNull(),
    /** Boundary task that parent edges target. */
    entryTaskId: integer("entryTaskId").notNull(),
    /** Shared template task the entry boundary continues into. */
    entryTemplateTaskId: integer("entryTemplateTaskId").notNull(),
    exits: json("exits")
      .notNull()
      .default(sql`'[]'::json`),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("subflow_instances_subflow_idx").on(table.subflowId),
    index("subflow_instances_entry_task_idx").on(table.entryTaskId),
  ],
);

/**
 * The shared library deliberately removed a seeded standard flow. The
 * suppression keeps the next sync from recreating it. Restoring removes the
 * row and seeds the latest version again. `ownerId` records who removed it.
 */
export const standardFlowSuppressions = pgTable(
  "standardFlowSuppressions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    /**
     * Who removed the standard. Nullable so deleting that user does not
     * silently resurrect a flow the whole install agreed to remove.
     */
    ownerId: integer("ownerId").references(() => users.id, {
      onDelete: "set null",
    }),
    sourceKey: text("sourceKey").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    // One global tombstone per removed standard flow.
    uniqueIndex("standard_flow_suppressions_source_key_idx").on(
      table.sourceKey,
    ),
    index("standard_flow_suppressions_owner_idx").on(table.ownerId),
  ],
);
