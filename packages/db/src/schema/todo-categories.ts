import { index, integer, pgTable, primaryKey } from "drizzle-orm/pg-core";
import { categories } from "./categories";
import { todos } from "./todos";

/**
 * Join table linking todos to the categories they belong to. A todo may have
 * any number of categories, and every category stays owned by the user that
 * created it.
 */
export const todoCategories = pgTable(
  "todo_categories",
  {
    todoId: integer("todo_id")
      .notNull()
      .references(() => todos.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.todoId, table.categoryId] }),
    index("todo_categories_category_idx").on(table.categoryId),
  ],
);
