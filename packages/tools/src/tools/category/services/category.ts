import { and, eq, inArray, sql } from "drizzle-orm";
import { categories, db, todoCategories } from "@repo/db";

export type CategoryRow = typeof categories.$inferSelect;

export interface ToolCategory {
  id: number;
  name: string;
  ownerId: number;
  createdAt: string;
  updatedAt: string;
}

export function toToolCategory(category: CategoryRow): ToolCategory {
  return {
    id: category.id,
    name: category.name,
    ownerId: category.ownerId,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

/** Loads a category only when it belongs to the given user. */
export async function findCategoryById(
  userId: number,
  id: number,
): Promise<CategoryRow | null> {
  const [category] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.ownerId, userId)))
    .limit(1);

  return category ?? null;
}

/** Finds a user's category by name, ignoring case and surrounding space. */
export async function findCategoryByName(
  userId: number,
  name: string,
): Promise<CategoryRow | null> {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const [category] = await db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.ownerId, userId),
        sql`lower(${categories.name}) = lower(${trimmed})`,
      ),
    )
    .limit(1);

  return category ?? null;
}

/**
 * Resolves a category name to the user's existing row, creating it when it is
 * new. Names are unique per user ignoring case, so a concurrent create falls
 * back to the winning row instead of failing.
 */
export async function findOrCreateCategory(
  userId: number,
  name: string,
): Promise<CategoryRow> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("category name cannot be empty");
  }

  const existing = await findCategoryByName(userId, trimmed);
  if (existing) return existing;

  const [created] = await db
    .insert(categories)
    .values({ name: trimmed, ownerId: userId })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  const raced = await findCategoryByName(userId, trimmed);
  if (!raced) {
    throw new Error(`could not create category "${trimmed}"`);
  }

  return raced;
}

/** Lists a user's categories, alphabetically. */
export async function listUserCategories(
  userId: number,
): Promise<CategoryRow[]> {
  return db
    .select()
    .from(categories)
    .where(eq(categories.ownerId, userId))
    .orderBy(sql`lower(${categories.name}) asc`);
}

export async function loadCategoriesByIds(
  ids: number[],
): Promise<Map<number, CategoryRow>> {
  if (ids.length === 0) return new Map();

  const rows = await db
    .select()
    .from(categories)
    .where(inArray(categories.id, ids));

  return new Map(rows.map((row) => [row.id, row]));
}

/** Resolves several names, creating missing categories and removing duplicates. */
export async function findOrCreateCategories(
  userId: number,
  names: readonly string[],
): Promise<CategoryRow[]> {
  const uniqueNames = [
    ...new Set(
      names.map((name) => name.trim()).filter((name) => name.length > 0),
    ),
  ];

  const rows = await Promise.all(
    uniqueNames.map((name) => findOrCreateCategory(userId, name)),
  );

  const byId = new Map(rows.map((row) => [row.id, row]));
  return [...byId.values()];
}

/** Lists the categories attached to one todo, alphabetically. */
export async function loadCategoriesForTodo(
  todoId: number,
): Promise<CategoryRow[]> {
  const rows = await db
    .select({ category: categories })
    .from(todoCategories)
    .innerJoin(categories, eq(todoCategories.categoryId, categories.id))
    .where(eq(todoCategories.todoId, todoId))
    .orderBy(sql`lower(${categories.name}) asc`);

  return rows.map((row) => row.category);
}

/** Loads the categories for many todos in one query. */
export async function loadCategoriesByTodoIds(
  todoIds: readonly number[],
): Promise<Map<number, CategoryRow[]>> {
  const ids = [...new Set(todoIds)];
  if (ids.length === 0) return new Map();

  const rows = await db
    .select({
      todoId: todoCategories.todoId,
      category: categories,
    })
    .from(todoCategories)
    .innerJoin(categories, eq(todoCategories.categoryId, categories.id))
    .where(inArray(todoCategories.todoId, ids))
    .orderBy(sql`lower(${categories.name}) asc`);

  const result = new Map<number, CategoryRow[]>();
  for (const row of rows) {
    const current = result.get(row.todoId);
    if (current) current.push(row.category);
    else result.set(row.todoId, [row.category]);
  }

  return result;
}

/** Replaces the full category set for a todo. */
export async function replaceTodoCategories(
  todoId: number,
  categoryIds: readonly number[],
): Promise<void> {
  const ids = [...new Set(categoryIds)];

  await db.transaction(async (tx) => {
    await tx.delete(todoCategories).where(eq(todoCategories.todoId, todoId));

    if (ids.length > 0) {
      await tx
        .insert(todoCategories)
        .values(ids.map((categoryId) => ({ todoId, categoryId })));
    }
  });
}
