import { eq } from "drizzle-orm";
import { db, todos, users } from "@repo/db";
import { todoEmbeddingText, tryEmbedText } from "@repo/ai";
import type { ToolRunContext } from "../../../model";
import { findTodoMatches, type TodoCandidate } from "./search";

export async function resolveTodoId(
  context: ToolRunContext,
  options: { includeArchived?: boolean } = {},
): Promise<TodoCandidate> {
  const { todo } = await findTodoMatches(context, options);
  return todo;
}

export async function saveTodoWithEmbedding(todo: {
  id: number;
  name: string;
  description: string;
}): Promise<void> {
  const embedding = await tryEmbedText(todoEmbeddingText(todo));
  if (!embedding) return;

  await db
    .update(todos)
    .set({ descriptionEmbedding: embedding })
    .where(eq(todos.id, todo.id));
}

/**
 * Shapes a todo for tool output. The assignee's display name is included so a
 * later task can echo "assigned to Maria" without another lookup. Pass a known
 * name when the caller already resolved the actor.
 */
export async function toToolTodo(
  todo: typeof todos.$inferSelect,
  actorName?: string | null,
) {
  let name = actorName;

  if (name === undefined) {
    const [actor] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, todo.actorId))
      .limit(1);
    name = actor?.name ?? null;
  }

  return {
    id: todo.id,
    name: todo.name,
    description: todo.description,
    done: todo.done,
    doByDate: todo.doByDate?.toISOString() ?? null,
    createdAt: todo.createdAt?.toISOString() ?? null,
    archivedAt: todo.archivedAt?.toISOString() ?? null,
    authorId: todo.authorId,
    actorId: todo.actorId,
    actorName: name,
  };
}
