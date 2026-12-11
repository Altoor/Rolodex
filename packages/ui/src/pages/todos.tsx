"use client";

import { useQuery } from "@apollo/client/react";
import { GET_CATEGORIES, GET_TODOS } from "@repo/queries/todos/todo-queries";
import { GET_USERS } from "@repo/queries/user/users-queries";
import { useMemo, useState } from "react";
import { AuthGate } from "../components/auth/auth-gate";
import { useAuth } from "../components/auth/auth-provider";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import { CategoryOverview } from "#components/todo/category-overview";
import { TodoForm } from "#components/todo/todo-form";
import { TodoList } from "#components/todo/todo-list";
import {
  toTodoItem,
  type TodoCategory,
  type TodoItemData,
  type TodoUser,
} from "../components/todo/types";
import { useTodoActions } from "../components/todo/use-todo-actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Button } from "#components/ui/button";

export default function TodosPage() {
  return (
    <AuthGate>
      <TodosPageContent />
    </AuthGate>
  );
}

function TodosPageContent() {
  const { user } = useAuth();
  const [showArchived, setShowArchived] = useState(false);
  const {
    data,
    error: queryError,
    loading,
  } = useQuery(GET_TODOS, {
    variables: { includeArchived: showArchived },
  });
  const { data: categoryData } = useQuery(GET_CATEGORIES);
  const { data: userData } = useQuery(GET_USERS);
  const [createFormKey, setCreateFormKey] = useState(0);

  const todos = useMemo<TodoItemData[]>(() => {
    return (data?.getTodos ?? []).flatMap((todo) => {
      const item = toTodoItem({
        id: todo.id,
        name: todo.name,
        description: todo.description,
        done: todo.done,
        doByDate: todo.doByDate,
        createdAt: todo.createdAt,
        archivedAt: todo.archivedAt,
        authorId: todo.authorId,
        actorId: todo.actorId,
        categories: todo.categories,
      });
      return item ? [item] : [];
    });
  }, [data]);

  const categories = useMemo<TodoCategory[]>(() => {
    const byId = new Map<number, TodoCategory>();

    for (const category of categoryData?.getCategories ?? []) {
      if (typeof category.id === "number" && category.name) {
        byId.set(category.id, { id: category.id, name: category.name });
      }
    }

    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
  }, [categoryData]);

  const users = useMemo<TodoUser[]>(() => {
    const byId = new Map<number, TodoUser>();

    for (const user of userData?.users ?? []) {
      if (typeof user.id === "number" && user.name) {
        byId.set(user.id, { id: user.id, name: user.name });
      }
    }

    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
  }, [userData]);

  const {
    createCategory,
    deleteCategory,
    createTodo,
    markDone,
    updateTodo,
    archiveTodo,
    deleteTodo,
    pendingIds,
    error: actionError,
  } = useTodoActions();

  return (
    <PageContainer>
      <PageHeader
        title="Todos"
        description="Create, schedule, and complete your todos."
      />

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowArchived((current) => !current)}
        >
          {showArchived ? "Hide archived" : "Show archived"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:items-start">
        <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1">
          {actionError ? (
            <ErrorState title="Todo operation failed" error={actionError} />
          ) : null}

          {loading ? (
            <LoadingState label="Loading todos…" />
          ) : queryError ? (
            <ErrorState title="Could not load todos" error={queryError} />
          ) : (
            <TodoList
              todos={todos}
              categories={categories}
              users={users}
              editable
              viewerId={user?.id ?? null}
              pendingIds={pendingIds}
              onToggle={(todo, done) => {
                void markDone(todo, done);
              }}
              onSave={(todo, draft) => updateTodo(todo, draft)}
              onArchive={(todo, archived) => {
                void archiveTodo(todo, archived);
              }}
              onDelete={(todo) => {
                void deleteTodo(todo);
              }}
              emptyTitle="No todos yet"
              emptyDescription="Create your first todo to get started."
            />
          )}
        </div>

        <aside className="order-1 flex flex-col gap-4 lg:order-2">
          <Card>
            <CardHeader>
              <CardTitle>New todo</CardTitle>
              <CardDescription>
                Add a do-by time to sort it into the list.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TodoForm
                key={createFormKey}
                categories={categories}
                users={users}
                viewerId={user?.id ?? null}
                onSubmit={async (draft) => {
                  const created = await createTodo(draft);
                  if (created) setCreateFormKey((current) => current + 1);
                }}
              />
            </CardContent>
          </Card>

          <CategoryOverview
            categories={categories}
            todos={todos}
            onCreate={createCategory}
            onDelete={deleteCategory}
          />
        </aside>
      </div>
    </PageContainer>
  );
}
