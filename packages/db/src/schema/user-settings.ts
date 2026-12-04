import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { fileEntries } from "./files";
import { models } from "./models";
import { tasks } from "./tasks";
import { users } from "./users";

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
