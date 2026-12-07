"use client";

import { useState } from "react";
import { ErrorState } from "#components/feedback/error-state";
import { Button } from "#components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Field, FieldLabel } from "#components/ui/field";
import { Input } from "#components/ui/input";
import { Spinner } from "#components/ui/spinner";
import { useApiOrigin } from "#lib/apiOriginContext";
import { TaskPicker } from "#components/picker/taskPicker";
import { invokeUrl, type TaskOption } from "../lib/api-utils";

export interface ApiCreateValues {
  name: string;
  slug: string | null;
  taskId: number;
  description: string | null;
  stateField: string | null;
}

interface ApiCreateFormProps {
  tasks: TaskOption[];
  busy: boolean;
  error: unknown;
  onSubmit: (values: ApiCreateValues) => Promise<boolean>;
}

/** Create form for a new API link. Resets itself after a successful submit. */
export function ApiCreateForm({
  tasks,
  busy,
  error,
  onSubmit,
}: ApiCreateFormProps) {
  const [name, setName] = useState("");
  const apiOrigin = useApiOrigin();
  const [slug, setSlug] = useState("");
  const [taskId, setTaskId] = useState("");
  const [description, setDescription] = useState("");
  const [stateField, setStateField] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    const created = await onSubmit({
      name: name.trim(),
      taskId: Number(taskId),
      description: description.trim() || null,
      stateField: stateField.trim() || null,
      slug: slug.trim() || null,
    });
    if (!created) return;

    setName("");
    setSlug("");
    setTaskId("");
    setDescription("");
    setStateField("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>New API link</CardTitle>
        <CardDescription>
          Pick the task to queue, then share the generated URL and key. The key
          is only shown once.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="api-name">Name</FieldLabel>
            <Input
              id="api-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Recipe importer"
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="api-slug">URL slug (optional)</FieldLabel>
            <Input
              id="api-slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="test"
            />
            <p className="text-xs text-muted-foreground">
              The last part of the URL. Use lowercase letters, numbers, dashes,
              or underscores; leave empty for a random slug.
            </p>
            <p className="font-mono text-[11px] break-all text-muted-foreground">
              {invokeUrl(apiOrigin, slug.trim() || null)}
            </p>
          </Field>

          <Field>
            <FieldLabel htmlFor="api-task">Task</FieldLabel>
            <TaskPicker
              label="Task"
              triggerId="api-task"
              value={taskId}
              tasks={tasks.flatMap((task) =>
                task.id == null
                  ? []
                  : [{ id: task.id, name: task.name, type: task.type }],
              )}
              onChange={setTaskId}
              placeholder="Choose a task"
              excludeInputs
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="api-description">Description</FieldLabel>
            <Input
              id="api-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this endpoint accepts"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="api-state-field">
              State field (optional)
            </FieldLabel>
            <Input
              id="api-state-field"
              value={stateField}
              onChange={(event) => setStateField(event.target.value)}
              placeholder="state"
            />
            <p className="text-xs text-muted-foreground">
              Use one request field as the task state. Leave empty to send the
              whole JSON body.
            </p>
          </Field>

          {error ? (
            <ErrorState title="Could not create the endpoint" error={error} />
          ) : null}

          <Button type="submit" disabled={busy || !name.trim() || !taskId}>
            {busy ? <Spinner /> : null}
            Create API link
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
