import {
  and,
  cosineDistance,
  eq,
  exists,
  ilike,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { db, todoCategories, todos } from "@repo/db";
import { getDecisionModelForUser, tryEmbedText } from "@repo/ai";
import {
  mergeToolInput,
  readBoolean,
  readNumber,
  readString,
} from "../../../utils";
import {
  ToolInputError,
  ToolNoMatchError,
  type ToolRunContext,
} from "../../../model";
import {
  DEFAULT_MINIMUM_CONFIDENCE,
  DEFAULT_MINIMUM_SCORE,
  passesMinimumScore,
  readMinimumThreshold,
} from "../../search-thresholds";
import {
  findCategoryByName,
  loadCategoriesByTodoIds,
} from "../../category/services/category";
import { selectTodoWithDecision } from "./selection";

type TodoRow = typeof todos.$inferSelect;

export interface TodoCategory {
  id: number;
  name: string;
}

export interface TodoCandidate {
  id: number;
  name: string;
  description: string;
  done: boolean;
  doByDate: string | null;
  createdAt: string | null;
  archivedAt: string | null;
  authorId: number;
  actorId: number;
  categories: TodoCategory[];
  score: number;
}

export interface TodoMatches {
  /** Highest-scoring candidate. */
  todo: TodoCandidate;
  /** All candidates, in the order returned by the search strategy. */
  candidates: TodoCandidate[];
}

/**
 * Reads an id from a tool-state payload shaped like `{ todo }`,
 * `{ todos: [...] }`, or `{ id }`. This keeps selection working even though
 * tool state no longer carries a separate `data` block.
 */
function readEmbeddedTodoId(value: unknown): number | undefined {
  if (Array.isArray(value)) {
    return value.length > 0 ? readEmbeddedTodoId(value[0]) : undefined;
  }

  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return readNumber(record, "id") ?? readNumber(record, "todoId");
  }

  return undefined;
}

function categoryMatch(categoryIds: readonly number[]) {
  return exists(
    db
      .select({ value: sql`1` })
      .from(todoCategories)
      .where(
        and(
          eq(todoCategories.todoId, todos.id),
          inArray(todoCategories.categoryId, [...categoryIds]),
        ),
      ),
  );
}

async function listUserTodos(
  userId: number,
  includeArchived: boolean,
  categoryIds?: readonly number[],
): Promise<TodoRow[]> {
  return db.query.todos.findMany({
    where: {
      OR: [{ authorId: userId }, { actorId: userId }],
      ...(includeArchived ? {} : { archivedAt: { isNull: true } }),
      ...(categoryIds && categoryIds.length > 0
        ? { categories: { id: { in: [...categoryIds] } } }
        : {}),
    },
  });
}

interface CategoryReference {
  id?: number;
  name?: string;
}

/** Reads a category name/id from a string or a find_category result. */
function readCategoryReference(value: unknown): CategoryReference | null {
  if (value === undefined || value === null) return null;

  if (typeof value === "string") {
    const name = value.trim();
    return name ? { name } : null;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const id = readNumber(record, "id");
    const name =
      typeof record.name === "string" ? record.name.trim() : undefined;

    if (id !== undefined) return { id };
    if (name) return { name };
    return null;
  }

  throw new ToolInputError(
    '"category" must be a name or a category from find_category',
  );
}

interface CategoryFilter {
  /** Category ids to match; empty when no meaningful filter was supplied. */
  ids: number[];
  /**
   * True when a non-empty reference was supplied. A requested filter that
   * resolves to no ids can never match. `null`/blank values are not requests:
   * an optional `find_category` step with `allowEmpty` appends
   * `{ category: null }`, which must not turn into an empty filter.
   */
  requested: boolean;
}

/**
 * Reads the optional category filters. `categories` accepts a list, and the
 * singular `category`/`categoryId` inputs are added to it. A find_category
 * result can flow in through tool state, so objects with an id/name are
 * accepted too.
 */
async function readCategoryFilter(
  userId: number,
  input: Record<string, unknown>,
): Promise<CategoryFilter> {
  const values: unknown[] = [];

  if (input.categories !== undefined && input.categories !== null) {
    if (Array.isArray(input.categories)) values.push(...input.categories);
    else values.push(input.categories);
  }
  if (input.category !== undefined && input.category !== null) {
    values.push(input.category);
  }
  if (input.categoryId !== undefined && input.categoryId !== null) {
    values.push({ id: input.categoryId });
  }

  const ids = new Set<number>();
  let requested = false;

  for (const value of values) {
    const reference = readCategoryReference(value);
    if (!reference) continue;
    requested = true;

    if (reference.id !== undefined) {
      ids.add(reference.id);
      continue;
    }

    if (reference.name !== undefined) {
      const category = await findCategoryByName(userId, reference.name);
      if (category) ids.add(category.id);
    }
  }

  return { ids: [...ids], requested };
}

async function attachCategories(
  candidates: TodoCandidate[],
): Promise<TodoCandidate[]> {
  const categoriesByTodo = await loadCategoriesByTodoIds(
    candidates.map((candidate) => candidate.id),
  );

  return candidates.map((candidate) => ({
    ...candidate,
    categories: (categoriesByTodo.get(candidate.id) ?? []).map((category) => ({
      id: category.id,
      name: category.name,
    })),
  }));
}

async function loadUserTodo(userId: number, id: number): Promise<TodoRow> {
  const todo = await db.query.todos.findFirst({
    where: {
      AND: [{ OR: [{ authorId: userId }, { actorId: userId }] }, { id }],
    },
  });

  if (!todo) {
    throw new ToolInputError(`todo ${id} not found`);
  }

  return todo;
}

/**
 * Resolves todo candidates with the same strategy used by the find_todo tool:
 * explicit id, vector search, lexical fallback, then the decision-model
 * selector. Callers that only need a mutation target can use `todo`; the
 * find_todo tool also exposes the candidate list.
 */
export async function findTodoMatches(
  context: ToolRunContext,
  options: { includeArchived?: boolean; ignoreCategoryFilter?: boolean } = {},
): Promise<TodoMatches> {
  const input = mergeToolInput(context);
  const includeArchived =
    options.includeArchived ?? readBoolean(input, "includeArchived") ?? false;

  const categoryFilter = options.ignoreCategoryFilter
    ? { ids: [], requested: false }
    : await readCategoryFilter(context.userId, input);
  const categoryFilterIds = categoryFilter.requested
    ? categoryFilter.ids
    : undefined;

  // A requested category that does not exist can never match a todo.
  if (categoryFilter.requested && categoryFilter.ids.length === 0) {
    throw new ToolNoMatchError("no matching todo found");
  }

  const explicitId =
    readNumber(input, "id") ??
    readNumber(input, "todoId") ??
    readEmbeddedTodoId(input.todo) ??
    readEmbeddedTodoId(input.todos);

  if (explicitId !== undefined) {
    const todo = await loadUserTodo(context.userId, explicitId);
    const [candidate] = await attachCategories([
      {
        id: todo.id,
        name: todo.name,
        description: todo.description,
        done: todo.done,
        doByDate: todo.doByDate?.toISOString() ?? null,
        createdAt: todo.createdAt?.toISOString() ?? null,
        archivedAt: todo.archivedAt?.toISOString() ?? null,
        authorId: todo.authorId,
        actorId: todo.actorId,
        categories: [],
        score: 1,
      },
    ]);

    if (!candidate) {
      throw new ToolNoMatchError("no matching todo found");
    }

    if (
      categoryFilterIds &&
      categoryFilterIds.length > 0 &&
      !candidate.categories.some((category) =>
        categoryFilterIds.includes(category.id),
      )
    ) {
      throw new ToolNoMatchError("no matching todo found");
    }

    return {
      todo: candidate,
      candidates: [],
    };
  }

  const queryText = readString(input, "query") ?? context.state;
  if (!queryText || !queryText.trim()) {
    throw new ToolInputError("todo lookup requires a query or state");
  }

  const limit = Math.max(1, Math.floor(readNumber(input, "limit") ?? 5));
  const minimumScore = readMinimumThreshold(
    input,
    "minimumScore",
    DEFAULT_MINIMUM_SCORE,
  );
  const minimumConfidence = readMinimumThreshold(
    input,
    "minimumConfidence",
    DEFAULT_MINIMUM_CONFIDENCE,
  );

  const ownership = or(
    eq(todos.authorId, context.userId),
    eq(todos.actorId, context.userId),
  );

  const queryEmbedding = await tryEmbedText(queryText);
  let candidates: TodoCandidate[] = [];

  if (queryEmbedding) {
    const distance = cosineDistance(todos.descriptionEmbedding, queryEmbedding);

    const rows = await db
      .select({
        id: todos.id,
        name: todos.name,
        description: todos.description,
        done: todos.done,
        doByDate: todos.doByDate,
        createdAt: todos.createdAt,
        archivedAt: todos.archivedAt,
        authorId: todos.authorId,
        actorId: todos.actorId,
        distance,
      })
      .from(todos)
      .where(
        and(
          ownership,
          isNotNull(todos.descriptionEmbedding),
          includeArchived ? undefined : isNull(todos.archivedAt),
          categoryFilterIds && categoryFilterIds.length > 0
            ? categoryMatch(categoryFilterIds)
            : undefined,
        ),
      )
      .orderBy(distance)
      .limit(limit);

    candidates = rows
      .map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        done: row.done,
        doByDate: row.doByDate?.toISOString() ?? null,
        createdAt: row.createdAt?.toISOString() ?? null,
        archivedAt: row.archivedAt?.toISOString() ?? null,
        authorId: row.authorId,
        actorId: row.actorId,
        categories: [],
        score: 1 - Number(row.distance),
      }))
      .filter((row) => passesMinimumScore(row.score, minimumScore));
  }

  if (candidates.length === 0) {
    const pattern = `%${queryText}%`;
    const rows = await db
      .select({
        id: todos.id,
        name: todos.name,
        description: todos.description,
        done: todos.done,
        doByDate: todos.doByDate,
        createdAt: todos.createdAt,
        archivedAt: todos.archivedAt,
        authorId: todos.authorId,
        actorId: todos.actorId,
      })
      .from(todos)
      .where(
        and(
          ownership,
          includeArchived ? undefined : isNull(todos.archivedAt),
          categoryFilterIds && categoryFilterIds.length > 0
            ? categoryMatch(categoryFilterIds)
            : undefined,
          or(ilike(todos.name, pattern), ilike(todos.description, pattern)),
        ),
      )
      .limit(limit);

    candidates = rows.map((row) => ({
      ...row,
      doByDate: row.doByDate?.toISOString() ?? null,
      createdAt: row.createdAt?.toISOString() ?? null,
      archivedAt: row.archivedAt?.toISOString() ?? null,
      categories: [],
      score: 1,
    }));
  }

  if (candidates.length === 0) {
    const model =
      readString(input, "decisionModel") ??
      readString(input, "model") ??
      context.decisionModel ??
      (await getDecisionModelForUser(context.userId));

    const userTodos = await listUserTodos(
      context.userId,
      includeArchived,
      categoryFilterIds,
    );
    if (userTodos.length === 0) {
      throw new ToolNoMatchError("no matching todo found");
    }

    const selected = await selectTodoWithDecision(
      userTodos,
      queryText,
      model,
      minimumConfidence,
    );

    candidates = [
      {
        id: selected.id,
        name: selected.name,
        description: selected.description,
        done: selected.done,
        doByDate: selected.doByDate?.toISOString() ?? null,
        createdAt: selected.createdAt?.toISOString() ?? null,
        archivedAt: selected.archivedAt?.toISOString() ?? null,
        authorId: selected.authorId,
        actorId: selected.actorId,
        categories: [],
        score: 1,
      },
    ];
  }

  candidates = await attachCategories(candidates);

  let best = candidates[0];
  if (!best) {
    throw new ToolNoMatchError("no matching todo found");
  }

  for (const candidate of candidates.slice(1)) {
    if (candidate.score > best.score) {
      best = candidate;
    }
  }

  return { todo: best, candidates };
}
