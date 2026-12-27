"use client";

import { useState } from "react";
import { ErrorState } from "#components/feedback/error-state";
import { Button } from "#components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { CheckboxField } from "#components/ui/checkbox-field";
import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import { Input } from "#components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Spinner } from "#components/ui/spinner";
import TaskPicker from "#components/picker/taskPicker";
import type { PickerTaskLike } from "../picker/picker-types";
import {
  ModelSelectField,
  type ModelOption,
} from "./molecules/model-select-field";

const NONE = "__none__";

export interface AppSettingsValues {
  ollamaBaseUrl: string;
  transcriberBackend: "whisper_cpp" | "faster_whisper";
  whisperApiUrl: string;
  whisperModel: string | null;
  maxParallelTasks: number;
  maxChainDepth: number;
  ollamaKeepAlive: string | null;
  preloadModels: boolean;
  warmModelsOnStartup: boolean;
  defaultTaskId: number | null;
  defaultModelName: string | null;
  defaultDecisionModelName: string | null;
  defaultVisionModelName: string | null;
  defaultOcrModelName: string | null;
}

interface AppSettingsFormProps {
  initial: AppSettingsValues;
  models: readonly ModelOption[];
  modelsLoading?: boolean;
  modelsError?: unknown;
  tasks: readonly PickerTaskLike[];
  tasksLoading?: boolean;
  saving?: boolean;
  saveError?: unknown;
  onSave: (values: AppSettingsValues) => void | Promise<void>;
  onSaved?: () => void;
  onDirty?: () => void;
}

/**
 * Presentational installation settings form. Data fetching and mutation live
 * in `AppSettingsContainer`; this component only edits and submits values.
 */
export function AppSettingsForm({
  initial,
  models,
  modelsLoading,
  modelsError,
  tasks,
  tasksLoading,
  saving = false,
  saveError,
  onSave,
  onSaved,
  onDirty,
}: AppSettingsFormProps) {
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState(initial.ollamaBaseUrl);
  const [transcriberBackend, setTranscriberBackend] = useState<
    AppSettingsValues["transcriberBackend"]
  >(initial.transcriberBackend);
  const [whisperApiUrl, setWhisperApiUrl] = useState(initial.whisperApiUrl);
  const [whisperModel, setWhisperModel] = useState(initial.whisperModel ?? "");
  const [maxParallelTasks, setMaxParallelTasks] = useState(
    String(initial.maxParallelTasks),
  );
  const [maxChainDepth, setMaxChainDepth] = useState(
    String(initial.maxChainDepth),
  );
  const [ollamaKeepAlive, setOllamaKeepAlive] = useState(
    initial.ollamaKeepAlive ?? "",
  );
  const [preloadModels, setPreloadModels] = useState(initial.preloadModels);
  const [warmModelsOnStartup, setWarmModelsOnStartup] = useState(
    initial.warmModelsOnStartup,
  );
  const [defaultTaskId, setDefaultTaskId] = useState(
    initial.defaultTaskId != null ? String(initial.defaultTaskId) : NONE,
  );
  const [defaultModelName, setDefaultModelName] = useState(
    initial.defaultModelName ?? NONE,
  );
  const [defaultDecisionModelName, setDefaultDecisionModelName] = useState(
    initial.defaultDecisionModelName ?? NONE,
  );
  const [defaultVisionModelName, setDefaultVisionModelName] = useState(
    initial.defaultVisionModelName ?? NONE,
  );
  const [defaultOcrModelName, setDefaultOcrModelName] = useState(
    initial.defaultOcrModelName ?? NONE,
  );

  const save = async () => {
    await onSave({
      ollamaBaseUrl,
      transcriberBackend,
      whisperApiUrl,
      whisperModel: whisperModel.trim() || null,
      maxParallelTasks: Number(maxParallelTasks),
      maxChainDepth: Number(maxChainDepth),
      ollamaKeepAlive: ollamaKeepAlive.trim() || null,
      preloadModels,
      warmModelsOnStartup,
      defaultTaskId: defaultTaskId === NONE ? null : Number(defaultTaskId),
      defaultModelName: defaultModelName === NONE ? null : defaultModelName,
      defaultDecisionModelName:
        defaultDecisionModelName === NONE ? null : defaultDecisionModelName,
      defaultVisionModelName:
        defaultVisionModelName === NONE ? null : defaultVisionModelName,
      defaultOcrModelName:
        defaultOcrModelName === NONE ? null : defaultOcrModelName,
    });
    onSaved?.();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Installation settings</CardTitle>
        <CardDescription>
          Endpoints and defaults shared by every user on this installation.
          Only administrators can change these values.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Field>
          <FieldLabel htmlFor="ollama-base-url">Ollama API URL</FieldLabel>
          <Input
            id="ollama-base-url"
            value={ollamaBaseUrl}
            placeholder="http://127.0.0.1:11434"
            onChange={(event) => {
              setOllamaBaseUrl(event.target.value);
              onDirty?.();
            }}
            disabled={saving}
          />
          <FieldDescription>
            Base URL used by prompts, embeddings, and decision models. Point
            this at a remote Ollama instance if you do not run one locally.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="ollama-keep-alive">Ollama keep-alive</FieldLabel>
          <Input
            id="ollama-keep-alive"
            value={ollamaKeepAlive}
            placeholder="Leave empty to use the Ollama server setting"
            onChange={(event) => {
              setOllamaKeepAlive(event.target.value);
              onDirty?.();
            }}
            disabled={saving}
          />
          <FieldDescription>
            How long Ollama keeps a model in memory after a request, for example
            <code>30m</code> or <code>1h</code>. Leave empty to use the server's
            own <code>OLLAMA_KEEP_ALIVE</code> value; the bundled compose files
            set 30m. Use <code>-1</code> to keep models loaded until Ollama
            needs the memory.
          </FieldDescription>
        </Field>

        <div className="flex flex-col gap-1 border-t pt-5">
          <p className="text-sm font-medium">Task defaults</p>
          <p className="text-xs text-muted-foreground">
            Installation-wide starting task. Users inherit it until they choose
            their own on the account page.
          </p>
        </div>

        <Field>
          <FieldLabel htmlFor="app-default-task">Starting task</FieldLabel>
          <TaskPicker
            label="Starting task"
            triggerId="app-default-task"
            value={defaultTaskId}
            tasks={[...tasks]}
            placeholder="Choose a task"
            noneOption={{
              value: NONE,
              label: "No installation default",
              description:
                "Users without their own starting task choose one for each run.",
            }}
            onChange={(value) => {
              setDefaultTaskId(value ?? NONE);
              onDirty?.();
            }}
            disabled={tasksLoading || saving}
            loading={tasksLoading}
          />
          <FieldDescription>
            Used by the landing page and by queued runs that do not specify a
            task. Users can override it on their account page.
          </FieldDescription>
        </Field>

        <div className="flex flex-col gap-1 border-t pt-5">
          <p className="text-sm font-medium">Model defaults</p>
          <p className="text-xs text-muted-foreground">
            Installation-wide models. Users can override any of these on their
            account page.
          </p>
        </div>

        <ModelSelectField
          id="app-default-model"
          label="Generation model"
          value={defaultModelName}
          noneValue={NONE}
          noneLabel="Use the built-in default"
          placeholder="Use the built-in default"
          description="Used by prompt-style tools and todo field extraction when a user has not chosen their own model."
          models={models}
          loading={modelsLoading}
          disabled={saving}
          onChange={(value) => {
            setDefaultModelName(value);
            onDirty?.();
          }}
        />

        <ModelSelectField
          id="app-default-decision-model"
          label="Decision model"
          value={defaultDecisionModelName}
          noneValue={NONE}
          noneLabel="Use the built-in default"
          placeholder="Use the built-in default"
          description="Used by decision tasks and todo selection (System One) when a user has not chosen their own model."
          models={models}
          loading={modelsLoading}
          disabled={saving}
          onChange={(value) => {
            setDefaultDecisionModelName(value);
            onDirty?.();
          }}
        />

        <ModelSelectField
          id="app-default-vision-model"
          label="Vision model"
          value={defaultVisionModelName}
          noneValue={NONE}
          noneLabel="Use VISION_MODEL"
          placeholder="Use VISION_MODEL"
          description={
            <>
              Used to describe images. There is no built-in text-only fallback;
              when this is empty the backend uses <code>VISION_MODEL</code>.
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
          id="app-default-ocr-model"
          label="OCR model"
          value={defaultOcrModelName}
          noneValue={NONE}
          noneLabel="Use the vision model"
          placeholder="Use the vision model"
          description={
            <>
              Used by <code>read_image_file</code> when extracting text. When
              empty, the backend uses <code>OCR_MODEL</code> and then falls back
              to the vision model.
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

        <Field>
          <FieldLabel htmlFor="transcriber-backend">Whisper backend</FieldLabel>
          <Select
            value={transcriberBackend}
            onValueChange={(value) => {
              setTranscriberBackend(
                (value ??
                  "faster_whisper") as AppSettingsValues["transcriberBackend"],
              );
              onDirty?.();
            }}
            disabled={saving}
          >
            <SelectTrigger id="transcriber-backend" className="w-full">
              <SelectValue placeholder="Choose a backend" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="faster_whisper">
                  faster-whisper (OpenAI-compatible)
                </SelectItem>
                <SelectItem value="whisper_cpp">whisper.cpp (/asr)</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Select the request shape used by your Whisper service. The bundled
            container uses faster-whisper.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="whisper-api-url">Whisper API URL</FieldLabel>
          <Input
            id="whisper-api-url"
            value={whisperApiUrl}
            placeholder="http://127.0.0.1:9000/v1/audio/transcriptions"
            onChange={(event) => {
              setWhisperApiUrl(event.target.value);
              onDirty?.();
            }}
            disabled={saving}
          />
          <FieldDescription>
            Full transcription endpoint. Use{" "}
            <code>/v1/audio/transcriptions</code> for faster-whisper or{" "}
            <code>/asr</code> for a whisper.cpp service.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="whisper-model">Whisper model</FieldLabel>
          <Input
            id="whisper-model"
            value={whisperModel}
            placeholder="Optional, for example Systran/faster-whisper-large-v3"
            onChange={(event) => {
              setWhisperModel(event.target.value);
              onDirty?.();
            }}
            disabled={saving}
          />
          <FieldDescription>
            Optional HuggingFace CTranslate2 model id sent with faster-whisper
            requests. The model must already be downloaded on the server; other
            services may ignore it.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="max-parallel-tasks">
            Maximum parallel tasks
          </FieldLabel>
          <Input
            id="max-parallel-tasks"
            type="number"
            min={1}
            max={50}
            value={maxParallelTasks}
            onChange={(event) => {
              setMaxParallelTasks(event.target.value);
              onDirty?.();
            }}
            disabled={saving}
          />
          <FieldDescription>
            How many parallel-capable queue steps may run at the same time.
            Defaults to 5. Steps marked not parallel always run alone, after the
            available parallel work drains.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="max-chain-depth">Maximum chain depth</FieldLabel>
          <Input
            id="max-chain-depth"
            type="number"
            min={1}
            max={1000}
            value={maxChainDepth}
            onChange={(event) => {
              setMaxChainDepth(event.target.value);
              onDirty?.();
            }}
            disabled={saving}
          />
          <FieldDescription>
            Maximum number of chained steps a run may execute before it is
            stopped. Defaults to 50. Increase this for flows with long chains
            of sequential steps or looping subflows.
          </FieldDescription>
        </Field>

        <CheckboxField
          label="Preload models before they run"
          description="Load a model as soon as a queued step that needs it is added, and while the queue waits for earlier work. This avoids first-request timeouts for large vision models."
          checked={preloadModels}
          onCheckedChange={(checked) => {
            setPreloadModels(checked);
            onDirty?.();
          }}
          disabled={saving}
        />

        <CheckboxField
          label="Preload configured models on startup"
          description="Warms the configured generation, decision, and vision models once after the backend starts. Keep this off if VRAM is limited or the Ollama instance is shared."
          checked={warmModelsOnStartup}
          onCheckedChange={(checked) => {
            setWarmModelsOnStartup(checked);
            onDirty?.();
          }}
          disabled={saving || !preloadModels}
        />

        {modelsError ? (
          <ErrorState title="Could not load models" error={modelsError} />
        ) : null}
        {saveError ? (
          <p className="text-sm text-destructive" role="alert">
            {saveError instanceof Error ? saveError.message : String(saveError)}
          </p>
        ) : null}
      </CardContent>
      <CardFooter className="justify-end">
        <Button onClick={save} disabled={saving}>
          {saving ? <Spinner /> : null}
          Save settings
        </Button>
      </CardFooter>
    </Card>
  );
}
