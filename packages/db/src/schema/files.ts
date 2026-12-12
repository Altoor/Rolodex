import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  vector,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { users } from "./users";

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
    isReadOnly: boolean("isReadOnly").notNull().default(false),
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
