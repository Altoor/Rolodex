"use client";

import { Pencil, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import type { GetTasksQuery } from "@repo/queries/__generated__/graphql";
import { Button } from "#components/ui/button";
import { Badge } from "#components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Input } from "#components/ui/input";
import { Item, ItemActions, ItemContent, ItemTitle } from "#components/ui/item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Spinner } from "#components/ui/spinner";
import { EmptyState } from "#components/feedback/empty-state";
import { ErrorState } from "#components/feedback/error-state";
import { ConfirmButton } from "#components/feedback/confirm-button";
import { useMutation, useQuery } from "@apollo/client/react";
import { DELETE_TASK } from "@repo/queries/tasks/task-mutations";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { TASK_TYPES } from "../taskCard/taskCard.types";

const ALL_TYPES = "all";

const TYPE_LABELS = new Map<string, string>(
  TASK_TYPES.map(({ label, value }) => [value, label]),
);

type QueryTask = NonNullable<GetTasksQuery["tasks"]>[number];
type IdTask = QueryTask & { id: number };

interface TaskListProps {
  setSelectedTaskId: (id: number | undefined) => void;
  selectedTaskId: number | undefined;
}

/**
 * The task picker in the task-queue inspector. The canvas stays the primary
 * way to browse the graph; this list adds search and type filtering.
 */
const TaskList = ({ selectedTaskId, setSelectedTaskId }: TaskListProps) => {
  const { loading, error, data } = useQuery(TASKS);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);
  const [deleteTask, { loading: deleting }] = useMutation(DELETE_TASK, {
    refetchQueries: [TASKS],
    awaitRefetchQueries: true,
  });

  const tasks = useMemo(
    () =>
      (data?.tasks ?? []).filter(
        (task): task is IdTask => task != null && task.id != null,
      ),
    [data],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return tasks.filter((task) => {
      if (typeFilter !== ALL_TYPES && task.type !== typeFilter) return false;
      if (!needle) return true;

      return [task.name, task.toolKey, task.tool?.name, task.type].some(
        (value) => value?.toLowerCase().includes(needle),
      );
    });
  }, [query, tasks, typeFilter]);

  if (loading) return <Spinner />;
  if (error) {
    return <ErrorState title="Could not load tasks" error={error} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tasks</CardTitle>
        <CardDescription>
          Showing {filtered.length} of {tasks.length} task
          {tasks.length === 1 ? "" : "s"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="pl-8"
          />
        </div>

        <Select
          value={typeFilter}
          onValueChange={(value) => setTypeFilter(value ?? ALL_TYPES)}
        >
          <SelectTrigger className="w-full" aria-label="Filter tasks by type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL_TYPES}>All types</SelectItem>
              {TASK_TYPES.map(({ label, value }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks yet"
            description="Create a task from the run controls to start building a flow."
          />
        ) : filtered.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
            No tasks match this filter.
          </p>
        ) : (
          <div className="flex max-h-72 flex-col gap-1 overflow-y-auto pr-1">
            {filtered.map((task) => {
              const isSelected = task.id === selectedTaskId;
              const typeLabel = task.type
                ? (TYPE_LABELS.get(task.type) ?? task.type)
                : "Task";

              return (
                <Item
                  variant={isSelected ? "muted" : "outline"}
                  key={task.id}
                  className={cn(isSelected && "ring-1 ring-primary/40")}
                >
                  <ItemContent>
                    <ItemTitle>{task.name ?? "Untitled task"}</ItemTitle>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{typeLabel}</Badge>
                      {task.type === "tool" && task.toolKey ? (
                        <span className="truncate text-xs text-muted-foreground">
                          {task.toolKey}
                        </span>
                      ) : null}
                    </div>
                  </ItemContent>
                  <ItemActions>
                    {isSelected ? (
                      <ConfirmButton
                        title="Delete task"
                        onConfirm={() => {
                          void deleteTask({
                            variables: { id: task.id },
                          }).then(({ error: deleteError }) => {
                            if (!deleteError) setSelectedTaskId(undefined);
                          });
                        }}
                        disabled={deleting}
                      >
                        <Trash2 />
                      </ConfirmButton>
                    ) : null}
                    <Button
                      type="button"
                      variant={isSelected ? "secondary" : "ghost"}
                      size="icon-sm"
                      title={isSelected ? "Selected task" : "Edit task"}
                      aria-label={isSelected ? "Selected task" : "Edit task"}
                      onClick={() => setSelectedTaskId(task.id)}
                    >
                      <Pencil />
                    </Button>
                  </ItemActions>
                </Item>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TaskList;
