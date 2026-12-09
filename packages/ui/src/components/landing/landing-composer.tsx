"use client";

import { Controller } from "react-hook-form";
import { Button } from "#components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { ErrorState } from "#components/feedback/error-state";
import { Field, FieldLabel } from "#components/ui/field";
import { Spinner } from "#components/ui/spinner";
import TaskPicker from "#components/picker/taskPicker";
import { StateComposer } from "./state-composer";
import type { LandingComposerProps } from "./landing-model";

/** The landing-page run composer. A starting task is always explicit. */
export function LandingComposer({
  tasks,
  autoEnabled,
  control,
  submit,
  onKeyDown,
  attachments,
  recording,
  isSubmitting,
  attachError,
  submitError,
  addFiles,
  removeAttachment,
  rejectDirectory,
  toggleRecording,
  children,
}: LandingComposerProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>What do you want to do today?</CardTitle>
        <CardDescription>
          {autoEnabled
            ? "Pick a starting task and describe the situation. Each step pauses for review."
            : "Pick a starting task, describe the situation, and hit enter."}
        </CardDescription>
      </CardHeader>
      <CardContent className="min-h-32">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor="landing-task">Starting task</FieldLabel>
            <Controller
              name="taskId"
              control={control}
              rules={{ required: "Choose a starting task" }}
              render={({ field }) => (
                <TaskPicker
                  label="Starting task"
                  triggerId="landing-task"
                  value={field.value || undefined}
                  tasks={tasks.flatMap((task) =>
                    task.id == null
                      ? []
                      : [{ id: task.id, name: task.name, type: task.type }],
                  )}
                  onChange={field.onChange}
                  placeholder={
                    tasks.length === 0 ? "No tasks yet" : "Choose a task"
                  }
                  disabled={isSubmitting || tasks.length === 0}
                />
              )}
            />
          </Field>
          <Controller
            name="state"
            control={control}
            rules={{
              validate: (value) =>
                value.trim().length > 0 ||
                attachments.length > 0 ||
                "Describe the situation or attach a file.",
            }}
            render={({ field }) => (
              <StateComposer
                value={field.value}
                onChange={field.onChange}
                onKeyDown={onKeyDown}
                disabled={isSubmitting}
                attachments={attachments}
                recording={recording}
                onAddFiles={addFiles}
                onRemoveAttachment={removeAttachment}
                onDirectoryRejected={rejectDirectory}
                onToggleRecording={toggleRecording}
              />
            )}
          />
          {attachError ? (
            <ErrorState title="Could not add files" error={attachError} />
          ) : null}
          {submitError ? (
            <ErrorState title="Could not start a run" error={submitError} />
          ) : null}
          <Button
            type="submit"
            disabled={isSubmitting || recording || tasks.length === 0}
          >
            {isSubmitting ? <Spinner /> : "Submit"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-3">
        {children}
      </CardFooter>
    </Card>
  );
}
