export interface TodoCategory {
  id: number;
  name: string;
}

/** An account a todo can be assigned to. Only id and display name are needed. */
export interface TodoUser {
  id: number;
  name: string;
}

export interface TodoItemData {
  id: number | null;
  name: string;
  description: string;
  done: boolean;
  doByDate: string | null;
  createdAt?: string | null;
  archivedAt?: string | null;
  score?: number | null;
  authorId: number | null;
  actorId: number | null;
  /** Present on tool output; otherwise resolved from the known-user list. */
  actorName?: string | null;
  categories: TodoCategory[];
}

export interface TodoInput {
  id?: number | null;
  name?: string | null;
  description?: string | null;
  done?: boolean | null;
  doByDate?: unknown;
  createdAt?: unknown;
  archivedAt?: unknown;
  score?: number | null;
  authorId?: number | null;
  actorId?: number | null;
  actorName?: string | null;
  categories?: Array<{
    id?: number | null;
    name?: string | null;
  }> | null;
}

export interface TodoDraft {
  name: string;
  description: string;
  doByDate: string | null;
  /** Assignee account id; null leaves the create default (the caller). */
  actorId: number | null;
  categories: string[];
}

function toCategory(
  category: { id?: number | null; name?: string | null } | null | undefined,
): TodoCategory | null {
  if (
    !category ||
    typeof category.id !== "number" ||
    typeof category.name !== "string" ||
    !category.name.trim()
  ) {
    return null;
  }

  return { id: category.id, name: category.name.trim() };
}

function toCategories(todo: TodoInput): TodoCategory[] {
  const values = Array.isArray(todo.categories) ? todo.categories : [];

  const byId = new Map<number, TodoCategory>();

  for (const value of values) {
    const category = toCategory(value);
    if (category) byId.set(category.id, category);
  }

  return [...byId.values()];
}

/**
 * Normalizes a GraphQL row, a tool output entry, or a mutation result into the
 * shape the todo components expect.
 */
export function toTodoItem(todo: TodoInput): TodoItemData | null {
  const name = todo.name?.trim();
  if (!name) return null;

  return {
    id: todo.id ?? null,
    name,
    description: todo.description ?? "",
    done: Boolean(todo.done),
    doByDate: typeof todo.doByDate === "string" ? todo.doByDate : null,
    createdAt: typeof todo.createdAt === "string" ? todo.createdAt : null,
    archivedAt: typeof todo.archivedAt === "string" ? todo.archivedAt : null,
    ...(typeof todo.score === "number" ? { score: todo.score } : {}),
    authorId: typeof todo.authorId === "number" ? todo.authorId : null,
    actorId: typeof todo.actorId === "number" ? todo.actorId : null,
    ...(typeof todo.actorName === "string" && todo.actorName.trim()
      ? { actorName: todo.actorName.trim() }
      : {}),
    categories: toCategories(todo),
  };
}
