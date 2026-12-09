import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * A user-owned label for grouping workspace items. Todos reference a
 * category today; files and folders can be tagged with the same rows later.
 */
export const categories = pgTable(
  "categories",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    ownerId: integer("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    // Category names are unique per user, ignoring case, so "Work" and "work"
    // resolve to the same row when a todo supplies a category by name.
    uniqueIndex("categories_owner_name_idx").on(
      table.ownerId,
      sql`lower(${table.name})`,
    ),
    index("categories_owner_idx").on(table.ownerId),
  ],
);
