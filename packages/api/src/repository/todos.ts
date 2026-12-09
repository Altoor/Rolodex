import { and, eq, exists, isNull, or, sql, type SQL } from "drizzle-orm";
import { categories, db, todoCategories, todos } from "@repo/db";
import type { TodoListQuery } from "../domain/todos";

type CategoryRow = typeof categories.$inferSelect;

export interface TodoDto {
  id: number;
  name: string;
  description: string;
  done: boolean;
  doByDate: string | null;
  createdAt: string;
  archivedAt: string | null;
  authorId: number;
  actorId: number;
  /** First category, kept for callers using the original single-category API. */
  categoryId: number | null;
  category: { id: number; name: string } | null;
  categories: { id: number; name: string }[];
}

export interface TodoPage {
  items: TodoDto[];
  total: number;
}

/** Serialises a todo row without leaking the description embedding. */
export function toTodoDto(
  row: typeof todos.$inferSelect,
  categoriesForTodo: readonly CategoryRow[] = [],
): TodoDto {
  const categoryList = categoriesForTodo.map((category) => ({
    id: category.id,
    name: category.name,
  }));

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    done: row.done,
    doByDate: row.doByDate ? row.doByDate.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
    authorId: row.authorId,
    actorId: row.actorId,
    categoryId: categoryList[0]?.id ?? null,
    category: categoryList[0] ?? null,
    categories: categoryList,
  };
}

function categoryFilter(query: TodoListQuery): SQL | undefined {
  if (!query.category) return undefined;

  return exists(
    db
      .select({ value: sql`1` })
      .from(todoCategories)
      .innerJoin(categories, eq(todoCategories.categoryId, categories.id))
      .where(
        and(
          eq(todoCategories.todoId, todos.id),
          sql`lower(${categories.name}) = lower(${query.category})`,
        ),
      ),
  );
}

function ownedBy(userId: number, query: TodoListQuery): SQL | undefined {
  const conditions: Array<SQL | undefined> = [
    or(eq(todos.actorId, userId), eq(todos.authorId, userId)),
  ];

  if (query.done !== "all") conditions.push(eq(todos.done, query.done));
  if (!query.includeArchived) conditions.push(isNull(todos.archivedAt));

  const category = categoryFilter(query);
  if (category) conditions.push(category);

  return and(...conditions);
}

async function categoriesForTodo(todoId: number): Promise<CategoryRow[]> {
  const rows = await db
    .select({ category: categories })
    .from(todoCategories)
    .innerJoin(categories, eq(todoCategories.categoryId, categories.id))
    .where(eq(todoCategories.todoId, todoId))
    .orderBy(sql`lower(${categories.name}) asc`);

  return rows.map((row) => row.category);
}

/**
 * Lists a user's todos in due-date order. Null due dates sort last so dated
 * work stays at the top, and `id` keeps the order stable across pages.
 */
export async function listTodos(
  userId: number,
  query: TodoListQuery,
): Promise<TodoPage> {
  const where = ownedBy(userId, query);

  const [rows, [counted]] = await Promise.all([
    db.query.todos.findMany({
      where: {
        OR: [{ actorId: userId }, { authorId: userId }],
        ...(query.done !== "all" ? { done: query.done } : {}),
        ...(query.includeArchived ? {} : { archivedAt: { isNull: true } }),
        ...(query.category
          ? { categories: { name: { ilike: query.category } } }
          : {}),
      },
      with: { categories: true },
      orderBy: (todos, { asc, sql }) => [
        sql`${todos.doByDate} asc nulls last`,
        asc(todos.id),
      ],
      limit: query.limit,
      offset: query.offset,
    }),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(todos)
      .where(where),
  ]);

  return {
    items: rows.map((row) => toTodoDto(row, row.categories)),
    total: counted?.total ?? 0,
  };
}

/** Marks a todo done or not done, scoped to its owner. */
export async function setTodoDone(
  userId: number,
  id: number,
  done: boolean,
): Promise<TodoDto | null> {
  const [row] = await db
    .update(todos)
    .set({ done })
    .where(
      and(
        eq(todos.id, id),
        or(eq(todos.actorId, userId), eq(todos.authorId, userId)),
      ),
    )
    .returning();

  if (!row) return null;

  return toTodoDto(row, await categoriesForTodo(row.id));
}
