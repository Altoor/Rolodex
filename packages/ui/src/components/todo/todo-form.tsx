"use client";

import { useQuery } from "@apollo/client/react";
import { GET_CATEGORIES } from "@repo/queries/todos/todo-queries";
import { GET_USERS } from "@repo/queries/user/users-queries";
import { Button } from "#components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "#components/ui/field";
import { Input } from "#components/ui/input";
import {
  Select,
  SelectContent,
  SelectController,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Spinner } from "#components/ui/spinner";
import { Textarea } from "#components/ui/textarea";
import { fromDateTimeLocal, toDateTimeLocal } from "#lib/todo-date";
import { useEffect, useId, useMemo, useState, type DragEvent } from "react";
import { useForm } from "react-hook-form";
import { CategoryBadge, CATEGORY_DRAG_TYPE } from "./category-badge";
import type { TodoCategory, TodoDraft, TodoItemData, TodoUser } from "./types";

interface TodoFormInputs {
  name: string;
  description: string;
  doByDate: string;
  actorId: string;
}

interface TodoFormProps {
  initialTodo?: TodoItemData;
  /** Categories available to pick from. Loaded from the API when omitted. */
  categories?: readonly TodoCategory[];
  /** Accounts available to assign. Loaded from the API when omitted. */
  users?: readonly TodoUser[];
  /** Current user id, used as the default assignee for a new todo. */
  viewerId?: number | null;
  submitLabel?: string;
  onSubmit: (draft: TodoDraft) => Promise<void> | void;
  onCancel?: () => void;
}

function initialCategoryIds(todo: TodoItemData | undefined): number[] {
  return todo?.categories.map((category) => category.id) ?? [];
}

/** New todos default to the caller; edits keep the current assignee. */
function initialActorId(
  todo: TodoItemData | undefined,
  viewerId: number | null | undefined,
): string {
  const id = todo ? todo.actorId : viewerId;
  return id == null ? "" : String(id);
}

export function TodoForm({
  initialTodo,
  categories,
  users,
  viewerId,
  submitLabel = initialTodo ? "Save" : "Create todo",
  onSubmit,
  onCancel,
}: TodoFormProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TodoFormInputs>({
    mode: "onSubmit",
    defaultValues: {
      name: initialTodo?.name ?? "",
      description: initialTodo?.description ?? "",
      doByDate: toDateTimeLocal(initialTodo?.doByDate),
      actorId: initialActorId(initialTodo, viewerId),
    },
  });

  const { data: categoryData } = useQuery(GET_CATEGORIES, {
    skip: categories !== undefined,
  });
  const { data: userData } = useQuery(GET_USERS, {
    skip: users !== undefined,
  });
  const todoKey = initialTodo?.id ?? null;
  const [selection, setSelection] = useState(() => ({
    key: todoKey,
    ids: initialCategoryIds(initialTodo),
  }));

  // Derive the selection instead of resetting it in an effect: if the form is
  // reused for another todo, its own categories win until the user changes it.
  const selectedIds =
    selection.key === todoKey ? selection.ids : initialCategoryIds(initialTodo);

  const fieldId = useId();

  const allCategories = useMemo(() => {
    const byId = new Map<number, TodoCategory>();

    for (const category of categories ?? categoryData?.getCategories ?? []) {
      if (typeof category.id === "number" && category.name) {
        byId.set(category.id, { id: category.id, name: category.name });
      }
    }
    for (const category of initialTodo?.categories ?? []) {
      byId.set(category.id, category);
    }

    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
  }, [categories, categoryData, initialTodo]);

  const selectedCategories = useMemo(
    () =>
      selectedIds.flatMap((id) => {
        const category = allCategories.find((item) => item.id === id);
        return category ? [category] : [];
      }),
    [allCategories, selectedIds],
  );

  const availableCategories = allCategories.filter(
    (category) => !selectedIds.includes(category.id),
  );

  const allUsers = useMemo(() => {
    const byId = new Map<number, TodoUser>();

    for (const user of users ?? userData?.users ?? []) {
      if (typeof user.id === "number" && user.name) {
        byId.set(user.id, { id: user.id, name: user.name });
      }
    }

    // Keep the current assignee selectable while the directory is loading.
    const actorId = initialTodo?.actorId;
    if (actorId != null && !byId.has(actorId)) {
      byId.set(actorId, {
        id: actorId,
        name: initialTodo?.actorName?.trim() || `User ${actorId}`,
      });
    }

    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
  }, [users, userData, initialTodo]);

  useEffect(() => {
    reset({
      name: initialTodo?.name ?? "",
      description: initialTodo?.description ?? "",
      doByDate: toDateTimeLocal(initialTodo?.doByDate),
      actorId: initialActorId(initialTodo, viewerId),
    });
  }, [initialTodo, viewerId, reset]);

  const updateSelection = (update: (current: number[]) => number[]) => {
    setSelection((current) => {
      const currentIds =
        current.key === todoKey ? current.ids : initialCategoryIds(initialTodo);

      return { key: todoKey, ids: update(currentIds) };
    });
  };

  const addCategory = (id: number) => {
    updateSelection((current) =>
      current.includes(id) ? current : [...current, id],
    );
  };

  const removeCategory = (id: number) => {
    updateSelection((current) => current.filter((value) => value !== id));
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    const rawId = event.dataTransfer.getData(CATEGORY_DRAG_TYPE);
    const id = Number(rawId);
    if (rawId && Number.isInteger(id)) {
      if (allCategories.some((category) => category.id === id)) {
        addCategory(id);
      }
      return;
    }

    const name = event.dataTransfer.getData("text/plain").trim();
    if (!name) return;

    const category = allCategories.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    );
    if (category) addCategory(category.id);
  };

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        name: values.name.trim(),
        description: values.description.trim(),
        doByDate: fromDateTimeLocal(values.doByDate),
        actorId: values.actorId ? Number(values.actorId) : null,
        categories: selectedCategories.map((category) => category.name),
      });
    } catch (err) {
      setError("root", {
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor={`${fieldId}-name`}>Name</FieldLabel>
          <Input
            id={`${fieldId}-name`}
            placeholder="What needs doing?"
            {...register("name", {
              validate: (value) => (value.trim() ? true : "name is required"),
            })}
          />
          <FieldError errors={[errors.name]} />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${fieldId}-description`}>
            Description
          </FieldLabel>
          <Textarea
            id={`${fieldId}-description`}
            placeholder="Optional details."
            {...register("description")}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${fieldId}-do-by-date`}>Do by</FieldLabel>
          <Input
            id={`${fieldId}-do-by-date`}
            type="datetime-local"
            {...register("doByDate")}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${fieldId}-assignee`}>Assignee</FieldLabel>
          <SelectController name="actorId" control={control}>
            {(value, onChange) => (
              <Select
                value={value}
                onValueChange={(next) => onChange(next ?? null)}
              >
                <SelectTrigger id={`${fieldId}-assignee`} className="w-full">
                  <SelectValue placeholder="Assign to…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {allUsers.map((user) => (
                      <SelectItem key={user.id} value={String(user.id)}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </SelectController>
          <FieldDescription>
            {initialTodo
              ? "Only the author can change the assignee."
              : "Defaults to you. Pick another account to assign the todo."}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel>Categories</FieldLabel>
          <div
            onDrop={onDrop}
            onDragOver={(event) => {
              if (
                !event.dataTransfer.types.includes(CATEGORY_DRAG_TYPE) &&
                !event.dataTransfer.types.includes("text/plain")
              ) {
                return;
              }
              event.preventDefault();
              event.dataTransfer.dropEffect = "copy";
            }}
            className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-input p-2"
          >
            {selectedCategories.length > 0 ? (
              selectedCategories.map((category) => (
                <CategoryBadge
                  key={category.id}
                  category={category}
                  selected
                  onRemove={() => removeCategory(category.id)}
                />
              ))
            ) : (
              <span className="text-xs text-muted-foreground">
                Drag category badges here, or click one below.
              </span>
            )}
          </div>

          {availableCategories.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {availableCategories.map((category) => (
                <CategoryBadge
                  key={category.id}
                  category={category}
                  draggable
                  onClick={() => addCategory(category.id)}
                />
              ))}
            </div>
          ) : null}

          <FieldDescription>
            {allCategories.length === 0
              ? "Create a category first, then pick it here."
              : "Drag badges into the dashed area or click to add them. Use a badge's × to remove it."}
          </FieldDescription>
        </Field>

        <FieldError errors={[errors.root]} />

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : submitLabel}
          </Button>
          {onCancel ? (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </FieldGroup>
    </form>
  );
}
