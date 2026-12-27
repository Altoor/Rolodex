"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { INSTALLED_MODELS } from "@repo/queries/model/model-queries";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { UPDATE_APP_SETTINGS } from "@repo/queries/settings/app-settings-mutations";
import { APP_SETTINGS } from "@repo/queries/settings/app-settings-queries";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";
import {
  AppSettingsForm,
  type AppSettingsValues,
} from "../app-settings-form";

/** Loads installation settings and owns the mutation; the form stays dumb. */
export function AppSettingsContainer() {
  const [saved, setSaved] = useState(false);
  const { data, loading, error, refetch } = useQuery(APP_SETTINGS, {
    fetchPolicy: "cache-and-network",
  });
  const { data: modelsData, loading: modelsLoading, error: modelsError } =
    useQuery(INSTALLED_MODELS);
  const { data: tasksData, loading: tasksLoading } = useQuery(TASKS);
  const [updateSettings, { loading: saving, error: saveError }] = useMutation(
    UPDATE_APP_SETTINGS,
    { refetchQueries: [APP_SETTINGS] },
  );

  if (loading && !data) return <LoadingState label="Loading settings…" />;

  if (error) {
    return (
      <ErrorState
        title="Could not load settings"
        error={error}
        onRetry={() => void refetch()}
      />
    );
  }

  const settings = data?.appSettings;

  if (!settings) {
    return (
      <ErrorState
        title="Could not load settings"
        error={new Error("No settings returned")}
        onRetry={() => void refetch()}
      />
    );
  }

  const save = async (values: AppSettingsValues) => {
    const { error: mutationError } = await updateSettings({
      variables: values,
    });

    if (mutationError) throw mutationError;
  };

  const models = (modelsData?.installedModels ?? []).flatMap((model) =>
    model.name ? [{ name: model.name }] : [],
  );
  const tasks = (tasksData?.tasks ?? []).flatMap((task) =>
    task != null && task.id != null
      ? [{ id: task.id, name: task.name, type: task.type }]
      : [],
  );

  return (
    <>
      <AppSettingsForm
        key={settings.updatedAt ? String(settings.updatedAt) : "defaults"}
        initial={{
          ollamaBaseUrl: settings.ollamaBaseUrl ?? "",
          transcriberBackend:
            settings.transcriberBackend === "whisper_cpp"
              ? "whisper_cpp"
              : "faster_whisper",
          whisperApiUrl: settings.whisperApiUrl ?? "",
          whisperModel: settings.whisperModel,
          maxParallelTasks: settings.maxParallelTasks ?? 5,
          maxChainDepth: settings.maxChainDepth ?? 50,
          ollamaKeepAlive: settings.ollamaKeepAlive ?? null,
          preloadModels: settings.preloadModels ?? true,
          warmModelsOnStartup: settings.warmModelsOnStartup ?? false,
          defaultTaskId: settings.defaultTaskId ?? null,
          defaultModelName: settings.defaultModelName ?? null,
          defaultDecisionModelName: settings.defaultDecisionModelName ?? null,
          defaultVisionModelName: settings.defaultVisionModelName ?? null,
          defaultOcrModelName: settings.defaultOcrModelName ?? null,
        }}
        models={models}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
        tasks={tasks}
        tasksLoading={tasksLoading}
        saving={saving}
        saveError={saveError}
        onSave={save}
        onSaved={() => setSaved(true)}
        onDirty={() => setSaved(false)}
      />

      {saved ? (
        <p className="text-sm text-muted-foreground" role="status">
          Settings saved.
        </p>
      ) : null}
    </>
  );
}
