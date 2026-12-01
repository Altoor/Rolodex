"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { INSTALLED_MODELS } from "@repo/queries/model/model-queries";
import { APP_SETTINGS } from "@repo/queries/settings/app-settings-queries";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { UPDATE_USER_SETTINGS } from "@repo/queries/user/user-mutations";
import { ME } from "@repo/queries/user/users-queries";
import { ErrorState } from "#components/feedback/error-state";
import { Button } from "#components/ui/button";
import { CheckboxField } from "#components/ui/checkbox-field";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import { Spinner } from "#components/ui/spinner";
import { TaskPicker } from "#components/picker/taskPicker";
import { ModelSelectField } from "../settings/molecules/model-select-field";

const NONE = "__none__";

interface UserSettingsFormProps {
  initialDefaultTaskId: number | null;
  initialAutoImprovement: boolean;
  initialDefaultModelName: string | null;
  initialDefaultDecisionModelName: string | null;
  initialDefaultVisionModelName: string | null;
  initialDefaultOcrModelName: string | null;
  onSaved?: () => void;
  onDirty?: () => void;
}

/**
 * Parent should pass a `key` built from the saved settings so this form
 * remounts with fresh state after settings change.
 */
export function UserSettingsForm({
  initialDefaultTaskId,
  initialAutoImprovement,
  initialDefaultModelName,
  initialDefaultDecisionModelName,
  initialDefaultVisionModelName,
  initialDefaultOcrModelName,
  onSaved,
  onDirty,
}: UserSettingsFormProps) {
  const {
    data: tasksData,
    loading: tasksLoading,
    error: tasksError,
  } = useQuery(TASKS);
  const {
    data: modelsData,
    loading: modelsLoading,
    error: modelsError,
  } = useQuery(INSTALLED_MODELS);
  const { data: appSettingsData } = useQuery(APP_SETTINGS);
  const [updateSettings, { loading: saving, error: saveError }] = useMutation(
    UPDATE_USER_SETTINGS,
    { refetchQueries: [ME] },
  );

  const [defaultTaskId, setDefaultTaskId] = useState(
    initialDefaultTaskId?.toString() ?? NONE,
  );
  const [autoImprovement, setFlowAutoImprovement] = useState(
    initialAutoImprovement,
  );
  const [defaultModelName, setDefaultModelName] = useState(
    initialDefaultModelName ?? NONE,
  );
  const [defaultDecisionModelName, setDefaultDecisionModelName] = useState(
    initialDefaultDecisionModelName ?? NONE,
  );
  const [defaultVisionModelName, setDefaultVisionModelName] = useState(
    initialDefaultVisionModelName ?? NONE,
  );
  const [defaultOcrModelName, setDefaultOcrModelName] = useState(
    initialDefaultOcrModelName ?? NONE,
  );

  const tasks = (tasksData?.tasks ?? []).flatMap((task) =>
    task != null && task.id != null
      ? [{ id: task.id, name: task.name, type: task.type }]
      : [],
  );
  const models = (modelsData?.installedModels ?? []).flatMap((model) =>
    model.name ? [{ name: model.name }] : [],
  );
  const appDefaults = appSettingsData?.appSettings;
  const installationDefaultTaskId = appDefaults?.defaultTaskId ?? null;
  const installationDefaultTaskName =
    installationDefaultTaskId != null
      ? (tasks.find((task) => task.id === installationDefaultTaskId)?.name ??
        `task ${installationDefaultTaskId}`)
      : null;

  const installationLabel = (
    model: string | null | undefined,
    fallback: string,
  ): string => (model ? `Use installation default (${model})` : fallback);

  const save = async () => {
    const { error } = await updateSettings({
      variables: {
        defaultTaskId: defaultTaskId === NONE ? null : Number(defaultTaskId),
        autoImprovement,
        defaultModelName: defaultModelName === NONE ? null : defaultModelName,
        defaultDecisionModelName:
          defaultDecisionModelName === NONE ? null : defaultDecisionModelName,
        defaultVisionModelName:
          defaultVisionModelName === NONE ? null : defaultVisionModelName,
        defaultOcrModelName:
          defaultOcrModelName === NONE ? null : defaultOcrModelName,
      },
    });

    if (!error) onSaved?.();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Queue defaults</CardTitle>
        <CardDescription>
          These settings override the installation defaults for your account.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <CheckboxField
          label="Assisted runs"
          description="Start reviewed assisted runs from the landing page or task builder. Each tool or decision step pauses so you can accept it, repair it, or cancel before its effects are committed."
          checked={autoImprovement}
          onCheckedChange={(checked) => {
            setFlowAutoImprovement(checked);
            onDirty?.();
          }}
          disabled={saving}
        />

        <Field>
          <FieldLabel htmlFor="default-task">Starting task</FieldLabel>
          <TaskPicker
            label="Starting task"
            triggerId="default-task"
            value={defaultTaskId}
            tasks={tasks}
            placeholder="Choose a task"
            noneOption={{
              value: NONE,
              label: installationDefaultTaskName
                ? `Use installation default (${installationDefaultTaskName})`
                : "No default — choose each run",
              description: installationDefaultTaskName
                ? "Inherit the starting task configured by the administrator until you pick your own."
                : "Ask for a task whenever a run is started without one.",
            }}
            onChange={(value) => {
              setDefaultTaskId(value ?? NONE);
              onDirty?.();
            }}
            disabled={tasksLoading || saving}
            loading={tasksLoading}
          />
          <FieldDescription>
            Preselected when you open the main page or queue a run without a
            task.
          </FieldDescription>
        </Field>

        <ModelSelectField
          id="default-model"
          label="Generation model"
          value={defaultModelName}
          noneValue={NONE}
          noneLabel={installationLabel(
            appDefaults?.defaultModelName,
            "Use the built-in default",
          )}
          placeholder="Use the backend default"
          description="Used by prompt-style tools and todo field extraction. Overrides the installation default."
          models={models}
          loading={modelsLoading}
          disabled={saving}
          onChange={(value) => {
            setDefaultModelName(value);
            onDirty?.();
          }}
        />

        <ModelSelectField
          id="default-decision-model"
          label="Decision model"
          value={defaultDecisionModelName}
          noneValue={NONE}
          noneLabel={installationLabel(
            appDefaults?.defaultDecisionModelName,
            "Use the built-in default",
          )}
          placeholder="Use the backend default"
          description="Used by decision tasks and todo selection (System One). Overrides the installation default."
          models={models}
          loading={modelsLoading}
          disabled={saving}
          onChange={(value) => {
            setDefaultDecisionModelName(value);
            onDirty?.();
          }}
        />

        <ModelSelectField
          id="default-vision-model"
          label="Vision model"
          value={defaultVisionModelName}
          noneValue={NONE}
          noneLabel={installationLabel(
            appDefaults?.defaultVisionModelName,
            "Use VISION_MODEL",
          )}
          placeholder="Use VISION_MODEL"
          description={
            <>
              Used to describe images. Overrides the installation default. There
              is no built-in text-only fallback; set a model here, in Settings,
              or with <code>VISION_MODEL</code>.
            </>
          }
          models={models}
          loading={modelsLoading}
          disabled={saving}
          onChange={(value) => {
            setDefaultVisionModelName(value);
            onDirty?.();
          }}
        />

        <ModelSelectField
          id="default-ocr-model"
          label="OCR model"
          value={defaultOcrModelName}
          noneValue={NONE}
          noneLabel={
            appDefaults?.defaultOcrModelName
              ? `Use installation default (${appDefaults.defaultOcrModelName})`
              : appDefaults?.defaultVisionModelName
                ? `Use vision model (${appDefaults.defaultVisionModelName})`
                : "Use the vision model"
          }
          placeholder="Use the vision model"
          description={
            <>
              Used by <code>read_image_file</code> when extracting text.
              Overrides the installation default; when unset it uses the vision
              model.
            </>
          }
          models={models}
          loading={modelsLoading}
          disabled={saving}
          onChange={(value) => {
            setDefaultOcrModelName(value);
            onDirty?.();
          }}
        />

        {tasksError ? (
          <ErrorState title="Could not load tasks" error={tasksError} />
        ) : null}
        {modelsError ? (
          <ErrorState title="Could not load models" error={modelsError} />
        ) : null}
        {saveError ? (
          <ErrorState title="Could not save settings" error={saveError} />
        ) : null}

        {tasks.length === 0 && !tasksLoading ? (
          <p className="text-sm text-muted-foreground">
            No tasks exist yet. Create one on the{" "}
            <a className="underline underline-offset-4" href="/task-queue">
              task queue page
            </a>{" "}
            first.
          </p>
        ) : null}

        {models.length === 0 && !modelsLoading ? (
          <p className="text-sm text-muted-foreground">
            No models are installed yet. Pull one on the{" "}
            <a className="underline underline-offset-4" href="/models">
              models page
            </a>{" "}
            first.
          </p>
        ) : null}
      </CardContent>
      <CardFooter>
        <Button type="button" onClick={save} disabled={saving}>
          {saving ? <Spinner /> : null}
          Save changes
        </Button>
      </CardFooter>
    </Card>
  );
}
