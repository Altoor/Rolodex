"use client";

import { Button } from "#components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Input } from "#components/ui/input";
import { Spinner } from "#components/ui/spinner";
import { useMemo, useState, type FormEvent } from "react";
import { CategoryBadge } from "./category-badge";
import type { TodoCategory, TodoItemData } from "./types";

interface CategoryOverviewProps {
  categories: readonly TodoCategory[];
  todos: readonly TodoItemData[];
  error?: string | null;
  onCreate: (name: string) => Promise<TodoCategory | null>;
  onDelete: (id: number) => Promise<void>;
}

export function CategoryOverview({
  categories,
  todos,
  error,
  onCreate,
  onDelete,
}: CategoryOverviewProps) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const counts = useMemo(() => {
    const result = new Map<number, number>();

    for (const todo of todos) {
      for (const category of todo.categories) {
        result.set(category.id, (result.get(category.id) ?? 0) + 1);
      }
    }

    return result;
  }, [todos]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || creating) return;

    setCreating(true);
    try {
      const created = await onCreate(trimmed);
      if (created) setName("");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Categories</CardTitle>
        <CardDescription>
          Drag a badge into the todo form, or add a new category below.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((category) => (
              <CategoryBadge
                key={category.id}
                category={category}
                count={counts.get(category.id) ?? 0}
                draggable
                onRemove={() => {
                  void onDelete(category.id);
                }}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No categories yet.</p>
        )}

        <form onSubmit={submit} className="flex gap-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New category"
            aria-label="New category name"
          />
          <Button type="submit" disabled={!name.trim() || creating}>
            {creating ? <Spinner /> : "Add"}
          </Button>
        </form>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
