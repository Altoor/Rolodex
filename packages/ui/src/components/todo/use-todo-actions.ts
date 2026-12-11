"use client";

import { useMutation } from "@apollo/client/react";
import {
  ARCHIVE_TODO,
  CREATE_CATEGORY,
  CREATE_TODO,
  DELETE_CATEGORY,
  DELETE_TODO,
  MARK_TODO_DONE,
  UPDATE_TODO,
} from "@repo/queries/todos/todo-mutations";
import { GET_CATEGORIES, GET_TODOS } from "@repo/queries/todos/todo-queries";
import { useState } from "react";
import {
  toTodoItem,
  type TodoCategory,
  type TodoDraft,
  type TodoItemData,
} from "./types";

interface UseTodoActionsOptions {
  onUpdated?: (todo: TodoItemData) => void;
  onDeleted?: (id: number) => void;
  onArchived?: (todo: TodoItemData) => void;
}

const refetchOptions = {
  refetchQueries: [GET_TODOS],
  awaitRefetchQueries: true,
};

const categoryRefetchOptions = {
  refetchQueries: [GET_CATEGORIES],
  awaitRefetchQueries: true,
};

// Deleting a category also removes it from every todo, so refresh both lists.
const categoryDeleteRefetchOptions = {
  refetchQueries: [GET_CATEGORIES, GET_TODOS],
  awaitRefetchQueries: true,
};

/**
 * Maps the form draft to the GraphQL argument names. A null assignee is left
 * out so create keeps the caller and update keeps the current assignee.
 */
function todoVariables(draft: TodoDraft) {
  return {
    name: draft.name,
    description: draft.description,
    doByDate: draft.doByDate,
    categories: draft.categories,
    actor_id: draft.actorId ?? undefined,
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return "Todo operation failed";
}

export function useTodoActions({
  onUpdated,
  onDeleted,
  onArchived,
}: UseTodoActionsOptions = {}) {
  const [createMutation] = useMutation(CREATE_TODO, refetchOptions);
  const [createCategoryMutation] = useMutation(
    CREATE_CATEGORY,
    categoryRefetchOptions,
  );
  const [deleteCategoryMutation] = useMutation(
    DELETE_CATEGORY,
    categoryDeleteRefetchOptions,
  );
  const [markMutation] = useMutation(MARK_TODO_DONE, refetchOptions);
  const [updateMutation] = useMutation(UPDATE_TODO, refetchOptions);
  const [deleteMutation] = useMutation(DELETE_TODO, refetchOptions);
  const [archiveMutation] = useMutation(ARCHIVE_TODO, refetchOptions);

  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set());
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async <T>(
    id: number,
    action: () => Promise<T>,
  ): Promise<T | null> => {
    setPendingIds((current) => new Set(current).add(id));
    setError(null);

    try {
      return await action();
    } catch (err) {
      setError(errorMessage(err));
      return null;
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  const createCategory = async (name: string): Promise<TodoCategory | null> => {
    setError(null);

    try {
      const { data, error: mutationError } = await createCategoryMutation({
        variables: { name },
      });
      if (mutationError) throw mutationError;

      const category = data?.createCategory;
      return category &&
        typeof category.id === "number" &&
        typeof category.name === "string"
        ? { id: category.id, name: category.name }
        : null;
    } catch (err) {
      setError(errorMessage(err));
      return null;
    }
  };

  const deleteCategory = async (id: number): Promise<void> => {
    setError(null);

    try {
      const { error: mutationError } = await deleteCategoryMutation({
        variables: { id },
      });
      if (mutationError) throw mutationError;
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const createTodo = async (draft: TodoDraft): Promise<TodoItemData | null> => {
    setCreating(true);
    setError(null);

    try {
      const { data, error: mutationError } = await createMutation({
        variables: todoVariables(draft),
      });
      if (mutationError) throw mutationError;

      return data?.createTodo ? toTodoItem(data.createTodo) : null;
    } catch (err) {
      setError(errorMessage(err));
      return null;
    } finally {
      setCreating(false);
    }
  };

  const markDone = async (
    todo: TodoItemData,
    done: boolean,
  ): Promise<TodoItemData | null> => {
    const id = todo.id;
    if (id == null) return null;

    return run(id, async () => {
      const { data, error: mutationError } = await markMutation({
        variables: { id, done },
      });
      if (mutationError) throw mutationError;

      const updated = data?.markTodoDone ? toTodoItem(data.markTodoDone) : null;
      if (updated) onUpdated?.(updated);
      return updated;
    });
  };

  const updateTodo = async (
    todo: TodoItemData,
    draft: TodoDraft,
  ): Promise<TodoItemData | null> => {
    const id = todo.id;
    if (id == null) return null;

    return run(id, async () => {
      const { data, error: mutationError } = await updateMutation({
        variables: { id, ...todoVariables(draft) },
      });
      if (mutationError) throw mutationError;

      const updated = data?.updateTodo ? toTodoItem(data.updateTodo) : null;
      if (updated) onUpdated?.(updated);
      return updated;
    });
  };

  const archiveTodoAction = async (
    todo: TodoItemData,
    archived = true,
  ): Promise<TodoItemData | null> => {
    const id = todo.id;
    if (id == null) return null;

    return run(id, async () => {
      const { data, error: mutationError } = await archiveMutation({
        variables: { id, archived },
      });
      if (mutationError) throw mutationError;

      const updated = data?.archiveTodo ? toTodoItem(data.archiveTodo) : null;
      if (updated) onArchived?.(updated);
      return updated;
    });
  };

  const deleteTodo = async (todo: TodoItemData): Promise<void> => {
    const id = todo.id;
    if (id == null) return;

    await run(id, async () => {
      const { error: mutationError } = await deleteMutation({
        variables: { id },
      });
      if (mutationError) throw mutationError;

      onDeleted?.(id);
      return true;
    });
  };

  return {
    createCategory,
    deleteCategory,
    createTodo,
    markDone,
    updateTodo,
    archiveTodo: archiveTodoAction,
    deleteTodo,
    pendingIds,
    creating,
    error,
  };
}
