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
import { Checkbox } from "#components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Spinner } from "#components/ui/spinner";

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

  const tasks = tasksData?.tasks ?? [];
  const models = modelsData?.installedModels ?? [];
  const appDefaults = appSettingsData?.appSettings;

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
        <Field orientation="horizontal">
          <Checkbox
            checked={autoImprovement}
            onCheckedChange={(checked) => {
              setFlowAutoImprovement(checked === true);
              onDirty?.();
            }}
            disabled={saving}
          />
          <div className="flex flex-col gap-0.5">
            <FieldLabel>Assisted runs</FieldLabel>
            <FieldDescription>
              Start reviewed assisted runs from the landing page or task
              builder. Each tool or decision step pauses so you can accept it,
              repair it, or cancel before its effects are committed.
            </FieldDescription>
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="default-task">Starting task</FieldLabel>
          <Select
            value={defaultTaskId}
            onValueChange={(value) => {
              setDefaultTaskId(value ?? NONE);
              onDirty?.();
            }}
            disabled={tasksLoading || saving}
          >
            <SelectTrigger id="default-task" className="w-full">
              <SelectValue placeholder="Choose a task" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={NONE}>
                  No default — choose each run
                </SelectItem>
                {tasks.map((task) => (
                  <SelectItem key={task.id} value={String(task.id)}>
                    {task.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Preselected when you open the main page or queue a run without a
            task.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="default-model">Generation model</FieldLabel>
          <Select
            value={defaultModelName}
            onValueChange={(value) => {
              setDefaultModelName(value ?? NONE);
              onDirty?.();
            }}
            disabled={modelsLoading || saving}
          >
            <SelectTrigger id="default-model" className="w-full">
              <SelectValue placeholder="Use the backend default" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={NONE}>
                  {installationLabel(
                    appDefaults?.defaultModelName,
                    "Use the built-in default",
                  )}
                </SelectItem>
                {models.map((model) => (
                  <SelectItem key={model.name} value={model.name}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Used by prompt-style tools and todo field extraction. Overrides the
            installation default.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="default-decision-model">
            Decision model
          </FieldLabel>
          <Select
            value={defaultDecisionModelName}
            onValueChange={(value) => {
              setDefaultDecisionModelName(value ?? NONE);
              onDirty?.();
            }}
            disabled={modelsLoading || saving}
          >
            <SelectTrigger id="default-decision-model" className="w-full">
              <SelectValue placeholder="Use the backend default" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={NONE}>
                  {installationLabel(
                    appDefaults?.defaultDecisionModelName,
                    "Use the built-in default",
                  )}
                </SelectItem>
                {models.map((model) => (
                  <SelectItem key={model.name} value={model.name}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Used by decision tasks and todo selection (System One). Overrides
            the installation default.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="default-vision-model">Vision model</FieldLabel>
          <Select
            value={defaultVisionModelName}
            onValueChange={(value) => {
              setDefaultVisionModelName(value ?? NONE);
              onDirty?.();
            }}
            disabled={modelsLoading || saving}
          >
            <SelectTrigger id="default-vision-model" className="w-full">
              <SelectValue placeholder="Use VISION_MODEL" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={NONE}>
                  {installationLabel(
                    appDefaults?.defaultVisionModelName,
                    "Use VISION_MODEL",
                  )}
                </SelectItem>
                {models.map((model) => (
                  <SelectItem key={model.name} value={model.name}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Used to describe images. Overrides the installation default. There
            is no built-in text-only fallback; set a model here, in Settings, or
            with <code>VISION_MODEL</code>.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="default-ocr-model">OCR model</FieldLabel>
          <Select
            value={defaultOcrModelName}
            onValueChange={(value) => {
              setDefaultOcrModelName(value ?? NONE);
              onDirty?.();
            }}
            disabled={modelsLoading || saving}
          >
            <SelectTrigger id="default-ocr-model" className="w-full">
              <SelectValue placeholder="Use the vision model" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={NONE}>
                  {appDefaults?.defaultOcrModelName
                    ? `Use installation default (${appDefaults.defaultOcrModelName})`
                    : appDefaults?.defaultVisionModelName
                      ? `Use vision model (${appDefaults.defaultVisionModelName})`
                      : "Use the vision model"}
                </SelectItem>
                {models.map((model) => (
                  <SelectItem key={model.name} value={model.name}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Used by <code>read_image_file</code> when extracting text. Overrides
            the installation default; when unset it uses the vision model.
          </FieldDescription>
        </Field>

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
