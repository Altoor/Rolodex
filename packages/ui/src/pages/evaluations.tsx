"use client";

import { useMutation, useQuery, useSubscription } from "@apollo/client/react";
import { MODELS } from "@repo/queries/model/model-queries";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import {
  EVALUATION_FILES,
  EVALUATION_STATS,
  EVALUATION_TARGETS,
  EVALUATIONS,
} from "@repo/queries/evaluations/evaluation-queries";
import {
  CONTINUE_SUBFLOW_BUILD,
  CREATE_EVALUATION,
  CREATE_EVALUATION_ATTACHMENT,
  DELETE_EVALUATION,
  DELETE_EVALUATION_ATTACHMENT,
  RUN_ALL_EVALUATIONS,
  RUN_EVALUATION,
  SAVE_GENERATED_SUBFLOW,
  SET_EVALUATION_AUTO_RUN,
  START_SUBFLOW_BUILD,
  UPDATE_EVALUATION,
} from "@repo/queries/evaluations/evaluation-mutations";
import { SUBFLOW_BUILD_EVENT } from "@repo/queries/evaluations/evaluation-subscriptions";
import {
  Clock,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import { AuthGate } from "../components/auth/auth-gate";
import { SubflowFlowPreview } from "#components/evaluations/subflow-flow-preview";
import { useFileDrop } from "../components/files/use-file-drop";
import { EmptyState } from "#components/feedback/empty-state";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import { ModelSelectField } from "#components/settings/molecules/model-select-field";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "#components/ui/accordion";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "#components/ui/card";
import { CheckboxField } from "#components/ui/checkbox-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "#components/ui/field";
import { Input } from "#components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Spinner } from "#components/ui/spinner";
import { Textarea } from "#components/ui/textarea";

type TargetKind = "prompt" | "decision" | "flow";
type AutoRunFrequency = "hourly" | "daily" | "weekly";

interface AttachmentDraft {
  id?: number;
  name: string;
  contentType: string;
  size: number;
  /** Present only until a new evaluation has been saved. */
  content?: string;
}

interface TodoDraft {
  name: string;
  description: string;
  done: boolean;
  doByDate: string;
}

interface EvaluationFormState {
  id?: number;
  name: string;
  description: string;
  targetKind: TargetKind;
  targetKey: string;
  targetVersion: string;
  state: string;
  toolConfig: string;
  fileIds: number[];
  attachments: AttachmentDraft[];
  todos: TodoDraft[];
  expectedOutput: string;
  expectedContains: string;
  expectedFacts: string;
  expectedOption: string;
  expectedToolCalls: string;
  expectedGoal: string;
  expectedFinalContains: string;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: string;
}

const EMPTY_FORM: EvaluationFormState = {
  name: "",
  description: "",
  targetKind: "flow",
  targetKey: "",
  targetVersion: "",
  state: "",
  toolConfig: "",
  fileIds: [],
  attachments: [],
  todos: [],
  expectedOutput: "",
  expectedContains: "",
  expectedFacts: "",
  expectedOption: "",
  expectedToolCalls: "",
  expectedGoal: "",
  expectedFinalContains: "",
  generationModel: "",
  decisionModel: "",
  judgeModel: "",
  passThreshold: "0.5",
};

const NONE_MODEL = "__default__";
const MAX_EVALUATION_FILE_BYTES = 1_000_000;

const TARGET_KIND_LABEL: Record<TargetKind, string> = {
  prompt: "Prompt task",
  decision: "Decision",
  flow: "Standard flow",
};

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function commaList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function numberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function scoreOf(summary: unknown): number | null {
  if (!summary || typeof summary !== "object") return null;
  const value = (summary as Record<string, unknown>).overallScore;
  return typeof value === "number" ? value : null;
}

function passedOf(summary: unknown): { passed: number; total: number } | null {
  if (!summary || typeof summary !== "object") return null;
  const record = summary as Record<string, unknown>;
  if (
    typeof record.passedCount !== "number" ||
    typeof record.caseCount !== "number"
  ) {
    return null;
  }
  return { passed: record.passedCount, total: record.caseCount };
}

function formatScore(summary: unknown): string {
  const score = scoreOf(summary);
  return score == null ? "—" : `${Math.round(score * 100)}%`;
}

function formatDateTime(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value).toLocaleString();
  }
  if (value instanceof Date) return value.toLocaleString();
  return "—";
}

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function buildExpected(form: EvaluationFormState): Record<string, unknown> {
  if (form.targetKind === "prompt") {
    const contains = lines(form.expectedContains);
    const facts = lines(form.expectedFacts);
    return {
      ...(form.expectedOutput.trim()
        ? { output: form.expectedOutput.trim() }
        : {}),
      ...(contains.length ? { contains } : {}),
      ...(facts.length ? { facts } : {}),
    };
  }
  if (form.targetKind === "decision") {
    return form.expectedOption.trim()
      ? { option: form.expectedOption.trim() }
      : {};
  }
  const toolCalls = commaList(form.expectedToolCalls);
  const finalContains = lines(form.expectedFinalContains);
  return {
    ...(toolCalls.length ? { toolCalls } : {}),
    ...(form.expectedGoal.trim() ? { goal: form.expectedGoal.trim() } : {}),
    ...(finalContains.length ? { finalContains } : {}),
  };
}

function expectedIsEmpty(expected: Record<string, unknown>): boolean {
  return Object.keys(expected).length === 0;
}

function parseToolConfig(
  value: string,
): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!value.trim()) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(value) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

function formFromEvaluation(evaluation: {
  id: number | null;
  name: string | null;
  description: string | null;
  targetKind: string | null;
  targetKey: string | null;
  targetVersion: number | null;
  state: string | null;
  toolConfig: unknown;
  fileIds: number[] | null;
  todos?: unknown;
  attachments?: Array<{
    id: number | null;
    name: string | null;
    contentType: string | null;
    size: number | null;
  }> | null;
  expected: unknown;
  generationModel: string | null;
  decisionModel: string | null;
  judgeModel: string | null;
  passThreshold: number | null;
}): EvaluationFormState {
  const expected =
    evaluation.expected && typeof evaluation.expected === "object"
      ? (evaluation.expected as Record<string, unknown>)
      : {};
  const stringArray = (value: unknown): string =>
    Array.isArray(value)
      ? value
          .filter((item): item is string => typeof item === "string")
          .join("\n")
      : "";
  const kind: TargetKind =
    evaluation.targetKind === "prompt" || evaluation.targetKind === "decision"
      ? evaluation.targetKind
      : "flow";
  const todos: TodoDraft[] = Array.isArray(evaluation.todos)
    ? evaluation.todos.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const record = item as Record<string, unknown>;
        const name = typeof record.name === "string" ? record.name : "";
        if (!name.trim()) return [];
        return [
          {
            name,
            description:
              typeof record.description === "string" ? record.description : "",
            done: record.done === true,
            doByDate:
              typeof record.doByDate === "string"
                ? record.doByDate.slice(0, 16)
                : "",
          },
        ];
      })
    : [];
  const attachments: AttachmentDraft[] = (evaluation.attachments ?? []).flatMap(
    (attachment) =>
      attachment?.name
        ? [
            {
              id: attachment.id ?? undefined,
              name: attachment.name,
              contentType: attachment.contentType ?? "text/plain",
              size: attachment.size ?? 0,
            },
          ]
        : [],
  );

  return {
    id: evaluation.id ?? undefined,
    name: evaluation.name ?? "",
    description: evaluation.description ?? "",
    targetKind: kind,
    targetKey: evaluation.targetKey ?? "",
    targetVersion: evaluation.targetVersion?.toString() ?? "",
    state: evaluation.state ?? "",
    toolConfig: evaluation.toolConfig
      ? JSON.stringify(evaluation.toolConfig, null, 2)
      : "",
    fileIds: evaluation.fileIds ?? [],
    attachments,
    todos,
    expectedOutput: typeof expected.output === "string" ? expected.output : "",
    expectedContains: stringArray(expected.contains),
    expectedFacts: stringArray(expected.facts),
    expectedOption: typeof expected.option === "string" ? expected.option : "",
    expectedToolCalls: stringArray(expected.toolCalls),
    expectedGoal: typeof expected.goal === "string" ? expected.goal : "",
    expectedFinalContains: stringArray(expected.finalContains),
    generationModel: evaluation.generationModel ?? "",
    decisionModel: evaluation.decisionModel ?? "",
    judgeModel: evaluation.judgeModel ?? "",
    passThreshold: (evaluation.passThreshold ?? 0.5).toString(),
  };
}

export default function EvaluationsPage() {
  return (
    <AuthGate>
      <EvaluationsPageContent />
    </AuthGate>
  );
}

function EvaluationsPageContent() {
  const {
    data: evaluationsData,
    loading: evaluationsLoading,
    error: evaluationsError,
    refetch: refetchEvaluations,
  } = useQuery(EVALUATIONS);
  const { data: targetsData } = useQuery(EVALUATION_TARGETS);
  const { data: filesData } = useQuery(EVALUATION_FILES);
  const { data: statsData, refetch: refetchStats } = useQuery(EVALUATION_STATS);
  const { data: modelsData } = useQuery(MODELS);

  const [createEvaluation, { loading: creating }] = useMutation(
    CREATE_EVALUATION,
    { refetchQueries: [EVALUATIONS, EVALUATION_STATS] },
  );
  const [updateEvaluation, { loading: updating }] = useMutation(
    UPDATE_EVALUATION,
    { refetchQueries: [EVALUATIONS, EVALUATION_STATS] },
  );
  const [deleteEvaluation] = useMutation(DELETE_EVALUATION, {
    refetchQueries: [EVALUATIONS, EVALUATION_STATS],
  });
  const [createAttachment] = useMutation(CREATE_EVALUATION_ATTACHMENT);
  const [deleteAttachment] = useMutation(DELETE_EVALUATION_ATTACHMENT);
  const [setAutoRun] = useMutation(SET_EVALUATION_AUTO_RUN, {
    refetchQueries: [EVALUATIONS, EVALUATION_STATS],
  });
  const [runEvaluation, { loading: running }] = useMutation(RUN_EVALUATION, {
    refetchQueries: [EVALUATIONS, EVALUATION_STATS],
  });
  const [runAllEvaluations, { loading: runningAll }] = useMutation(
    RUN_ALL_EVALUATIONS,
    { refetchQueries: [EVALUATIONS, EVALUATION_STATS] },
  );

  const [form, setForm] = useState<EvaluationFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [autoRunTarget, setAutoRunTarget] = useState<{
    id: number;
    name: string;
    enabled: boolean;
    frequency: AutoRunFrequency;
    hour: number;
    weekday: number;
  } | null>(null);
  const [runResult, setRunResult] = useState<{
    summary: unknown;
    cases: Array<{
      caseId: string;
      caseName: string;
      passed: boolean;
      error?: string | null;
      metrics: unknown;
    }>;
  } | null>(null);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [attachmentBusy, setAttachmentBusy] = useState(false);

  const evaluations = evaluationsData?.evaluations ?? [];
  const targets = (targetsData?.evaluationTargets ?? []).flatMap((target) =>
    target?.key && target.name
      ? [
          {
            targetKind: target.targetKind ?? "flow",
            key: target.key,
            name: target.name,
            targetVersion: target.targetVersion ?? null,
            options: target.options ?? null,
          },
        ]
      : [],
  );
  const files = (filesData?.evaluationFiles ?? []).flatMap((file) =>
    file?.id != null && file.name && file.path
      ? [
          {
            id: file.id,
            name: file.name,
            path: file.path,
            fileType: file.fileType ?? null,
          },
        ]
      : [],
  );
  const stats = statsData?.evaluationStats;
  const modelNames = useMemo(
    () =>
      (modelsData?.models ?? [])
        .map((model) => model?.name)
        .filter((name): name is string => Boolean(name)),
    [modelsData],
  );

  const targetsForKind = targets.filter(
    (target) => target.targetKind === form.targetKind,
  );
  const selectedTarget = targetsForKind.find(
    (target) => target.key === form.targetKey,
  );

  function update<K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startCreate() {
    setForm({ ...EMPTY_FORM });
    setFormError(null);
    setActionError(null);
  }

  function startEdit(evaluation: (typeof evaluations)[number]) {
    setForm(formFromEvaluation(evaluation));
    setFormError(null);
    setActionError(null);
  }

  async function save() {
    setFormError(null);
    setActionError(null);
    if (!form.name.trim()) return setFormError("Name is required.");
    if (!form.targetKey) return setFormError("Choose an existing target.");
    const expected = buildExpected(form);
    if (expectedIsEmpty(expected)) {
      return setFormError(
        "Add at least one expected result so the judge has something to verify.",
      );
    }
    const parsedConfig = parseToolConfig(form.toolConfig);
    if (!parsedConfig.ok) {
      return setFormError(
        `Tool config is not valid JSON: ${parsedConfig.error}`,
      );
    }

    const variables = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      targetKind: form.targetKind,
      targetKey: form.targetKey,
      targetName: selectedTarget?.name ?? null,
      targetVersion:
        form.targetKind === "flow" ? numberOrNull(form.targetVersion) : null,
      state: form.state,
      toolConfig: parsedConfig.value,
      fileIds: form.fileIds,
      todos: form.todos
        .filter((todo) => todo.name.trim())
        .map((todo) => ({
          name: todo.name.trim(),
          description: todo.description.trim(),
          done: todo.done,
          doByDate: todo.doByDate.trim() || null,
        })),
      expected,
      generationModel: form.generationModel.trim() || null,
      decisionModel: form.decisionModel.trim() || null,
      judgeModel: form.judgeModel.trim() || null,
      passThreshold: numberOrNull(form.passThreshold) ?? 0.5,
    };

    try {
      let evaluationId = form.id ?? null;
      if (form.id) {
        await updateEvaluation({ variables: { ...variables, id: form.id } });
      } else {
        const created = await createEvaluation({ variables });
        evaluationId = created.data?.createEvaluation?.id ?? null;
      }

      if (evaluationId != null) {
        if (form.id == null) {
          // Keep the id so a failed attachment can be retried as an edit
          // instead of creating a duplicate evaluation.
          setForm((current) => ({ ...current, id: evaluationId }));
        }
        for (const attachment of form.attachments) {
          if (attachment.id != null || attachment.content == null) continue;
          const createdResult = await createAttachment({
            variables: {
              evaluationId,
              name: attachment.name,
              content: attachment.content,
              contentType: attachment.contentType,
            },
          });
          const created = createdResult.data?.createEvaluationAttachment;
          setForm((current) => ({
            ...current,
            attachments: current.attachments.map((item) =>
              item === attachment
                ? {
                    id: created?.id ?? undefined,
                    name: created?.name ?? attachment.name,
                    contentType: created?.contentType ?? attachment.contentType,
                    size: created?.size ?? attachment.size,
                  }
                : item,
            ),
          }));
        }
      }

      await refetchEvaluations();
      setForm({ ...EMPTY_FORM });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function remove(id: number) {
    setActionError(null);
    try {
      await deleteEvaluation({ variables: { id } });
      if (form.id === id) setForm({ ...EMPTY_FORM });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function addFiles(selected: File[]) {
    if (selected.length === 0) return;
    setAttachmentBusy(true);
    setActionError(null);
    try {
      for (const file of selected) {
        if (file.size > MAX_EVALUATION_FILE_BYTES) {
          throw new Error(
            `"${file.name}" is larger than ${formatBytes(MAX_EVALUATION_FILE_BYTES)}.`,
          );
        }
        const content = await file.text();
        if (content.includes("\u0000")) {
          throw new Error(`"${file.name}" is not a text file.`);
        }
        const contentType = file.type || "text/plain";

        if (form.id != null) {
          const result = await createAttachment({
            variables: {
              evaluationId: form.id,
              name: file.name,
              content,
              contentType,
            },
          });
          const created = result.data?.createEvaluationAttachment;
          if (!created?.name) {
            throw new Error("The server returned an incomplete attachment.");
          }
          setForm((current) => ({
            ...current,
            attachments: [
              ...current.attachments,
              {
                id: created.id ?? undefined,
                name: created.name ?? file.name,
                contentType: created.contentType ?? contentType,
                size: created.size ?? file.size,
              },
            ],
          }));
        } else {
          setForm((current) => ({
            ...current,
            attachments: [
              ...current.attachments,
              {
                name: file.name,
                contentType,
                size: file.size,
                content,
              },
            ],
          }));
        }
      }

      if (form.id != null) await refetchEvaluations();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setAttachmentBusy(false);
    }
  }

  async function removeAttachment(attachment: AttachmentDraft) {
    setActionError(null);
    if (attachment.id == null) {
      setForm((current) => ({
        ...current,
        attachments: current.attachments.filter((item) => item !== attachment),
      }));
      return;
    }

    try {
      await deleteAttachment({ variables: { id: attachment.id } });
      setForm((current) => ({
        ...current,
        attachments: current.attachments.filter(
          (item) => item.id !== attachment.id,
        ),
      }));
      await refetchEvaluations();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function verify(id: number, mode: "live" | "offline" = "live") {
    setActionError(null);
    setBatchErrors([]);
    try {
      const result = await runEvaluation({ variables: { id, mode } });
      const run = result.data?.runEvaluation;
      if (run) {
        setRunResult({
          summary: run.summary,
          cases: (run.cases ?? []).map((item) => ({
            caseId: item.caseId ?? "",
            caseName: item.caseName ?? "Case",
            passed: item.passed === true,
            error: item.error,
            metrics: item.metrics,
          })),
        });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function verifyAll() {
    setActionError(null);
    setBatchErrors([]);
    try {
      const result = await runAllEvaluations({
        variables: { mode: "live" },
      });
      const batch = result.data?.runAllEvaluations;
      setBatchErrors(batch?.errors ?? []);
      const first = batch?.runs?.[0];
      if (first) {
        setRunResult({
          summary: first.summary,
          cases: (first.cases ?? []).map((item) => ({
            caseId: item.caseId ?? "",
            caseName: item.caseName ?? "Case",
            passed: item.passed === true,
            error: item.error,
            metrics: item.metrics,
          })),
        });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function saveAutoRun() {
    if (!autoRunTarget) return;
    setActionError(null);
    try {
      await setAutoRun({
        variables: {
          id: autoRunTarget.id,
          enabled: autoRunTarget.enabled,
          frequency: autoRunTarget.frequency,
          hour: autoRunTarget.hour,
          weekday: autoRunTarget.weekday,
        },
      });
      setAutoRunTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Evaluations"
        description="Verify existing prompts, decisions, and flows against a known input and expected result. Runs use the isolated simulator, never the task queue."
        actions={
          <>
            <Button
              variant="outline"
              onClick={verifyAll}
              disabled={runningAll || evaluations.length === 0}
            >
              {runningAll ? <Spinner /> : <RefreshCw />}
              Verify all
            </Button>
            <Button onClick={startCreate}>
              <Plus />
              New evaluation
            </Button>
          </>
        }
      />

      {actionError ? (
        <ErrorState title="Evaluation action failed" error={actionError} />
      ) : null}
      {batchErrors.length > 0 ? (
        <ErrorState
          title="Some evaluations could not run"
          error={batchErrors.join("\n")}
        />
      ) : null}

      <SubflowBuilderCard modelNames={modelNames} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Saved evaluations</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {evaluationsLoading ? (
                <LoadingState label="Loading evaluations…" />
              ) : evaluationsError ? (
                <ErrorState
                  title="Could not load evaluations"
                  error={evaluationsError}
                />
              ) : evaluations.length === 0 ? (
                <EmptyState
                  title="No evaluations yet"
                  description="Create one from an existing prompt task, decision, or standard flow."
                />
              ) : (
                evaluations.map((evaluation) => {
                  const id = evaluation.id;
                  if (id == null) return null;
                  const latest = evaluation.lastRun;
                  const lastScore = formatScore(latest?.summary);
                  return (
                    <div
                      key={id}
                      className="flex flex-col gap-2 rounded-lg border px-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {evaluation.name ?? "Untitled evaluation"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {TARGET_KIND_LABEL[
                              (evaluation.targetKind ?? "flow") as TargetKind
                            ] ?? evaluation.targetKind}
                            {" · "}
                            {evaluation.targetName ||
                              evaluation.targetKey ||
                              "unknown target"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">{lastScore}</Badge>
                          {latest ? (
                            <Badge
                              variant={
                                latest.status === "failed"
                                  ? "destructive"
                                  : latest.status === "running"
                                    ? "outline"
                                    : "default"
                              }
                            >
                              {latest.status}
                            </Badge>
                          ) : null}
                          {evaluation.autoRunEnabled ? (
                            <Badge variant="outline">
                              <Clock />
                              {evaluation.autoRunFrequency ?? "scheduled"}
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="sm"
                          onClick={() => verify(id)}
                          disabled={running || runningAll}
                        >
                          {running ? <Spinner /> : <Play />}
                          Verify live
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => verify(id, "offline")}
                          disabled={running || runningAll}
                        >
                          Dry run
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setAutoRunTarget({
                              id,
                              name: evaluation.name ?? "Untitled evaluation",
                              enabled: evaluation.autoRunEnabled === true,
                              frequency:
                                (evaluation.autoRunFrequency as AutoRunFrequency) ??
                                "daily",
                              hour: evaluation.autoRunHour ?? 3,
                              weekday: evaluation.autoRunWeekday ?? 1,
                            })
                          }
                        >
                          <Clock />
                          Auto-run
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEdit(evaluation)}
                        >
                          <Pencil />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => remove(id)}
                        >
                          <Trash2 />
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <EvaluationForm
            form={form}
            targetsForKind={targetsForKind}
            files={files}
            modelNames={modelNames}
            selectedTargetOptions={selectedTarget?.options ?? null}
            saving={creating || updating}
            attachmentBusy={attachmentBusy}
            error={formError}
            onChange={update}
            onAddFiles={addFiles}
            onRemoveAttachment={removeAttachment}
            onSubmit={save}
            onCancel={() => setForm({ ...EMPTY_FORM })}
          />
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>At a glance</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm">
              <Stat label="Evaluations" value={stats?.totalEvaluations ?? 0} />
              <Stat
                label="Scheduled"
                value={stats?.scheduledEvaluations ?? 0}
              />
              <Stat label="Runs" value={stats?.totalRuns ?? 0} />
              <Stat
                label="Pass rate"
                value={`${Math.round((stats?.passRate ?? 0) * 100)}%`}
              />
              <Stat
                label="Average score"
                value={`${Math.round((stats?.averageScore ?? 0) * 100)}%`}
              />
              <Stat label="Failed runs" value={stats?.failedRuns ?? 0} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent runs</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {(stats?.recentRuns ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No runs yet. Verify an evaluation to populate this list.
                </p>
              ) : (
                (stats?.recentRuns ?? []).map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        Run {run.id} · {run.status}
                      </p>
                      <p className="truncate text-muted-foreground">
                        {formatDateTime(run.startedAt)}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {formatScore(run.summary)}
                    </Badge>
                  </div>
                ))
              )}
              <Button variant="ghost" size="sm" onClick={() => refetchStats()}>
                <RefreshCw />
                Refresh stats
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog
        open={autoRunTarget !== null}
        onOpenChange={(open) => {
          if (!open) setAutoRunTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Auto-run schedule</DialogTitle>
            <DialogDescription>
              Auto-run is off by default and only applies to this evaluation.
              Choose a cadence; the backend scheduler claims due evaluations.
            </DialogDescription>
          </DialogHeader>
          {autoRunTarget ? (
            <FieldGroup>
              <CheckboxField
                label="Enable auto-run"
                checked={autoRunTarget.enabled}
                onCheckedChange={(enabled) =>
                  setAutoRunTarget({ ...autoRunTarget, enabled })
                }
              />
              <Field>
                <FieldLabel>Frequency</FieldLabel>
                <Select
                  value={autoRunTarget.frequency}
                  onValueChange={(value) =>
                    setAutoRunTarget({
                      ...autoRunTarget,
                      frequency: (value ?? "daily") as AutoRunFrequency,
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {autoRunTarget.frequency !== "hourly" ? (
                <div className="grid grid-cols-2 gap-3">
                  <Field>
                    <FieldLabel>Hour</FieldLabel>
                    <Select
                      value={String(autoRunTarget.hour)}
                      onValueChange={(value) =>
                        setAutoRunTarget({
                          ...autoRunTarget,
                          hour: Number(value ?? 3),
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }, (_, hour) => (
                          <SelectItem key={hour} value={String(hour)}>
                            {String(hour).padStart(2, "0")}:00
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  {autoRunTarget.frequency === "weekly" ? (
                    <Field>
                      <FieldLabel>Weekday</FieldLabel>
                      <Select
                        value={String(autoRunTarget.weekday)}
                        onValueChange={(value) =>
                          setAutoRunTarget({
                            ...autoRunTarget,
                            weekday: Number(value ?? 1),
                          })
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {WEEKDAYS.map((label, weekday) => (
                            <SelectItem key={label} value={String(weekday)}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  ) : null}
                </div>
              ) : null}
            </FieldGroup>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAutoRunTarget(null)}>
              Cancel
            </Button>
            <Button onClick={saveAutoRun}>Save schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={runResult !== null}
        onOpenChange={(open) => {
          if (!open) setRunResult(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Verification result</DialogTitle>
            <DialogDescription>
              Overall score {formatScore(runResult?.summary)}.
              {passedOf(runResult?.summary)
                ? ` ${passedOf(runResult?.summary)?.passed}/${passedOf(runResult?.summary)?.total} cases passed.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-96 flex-col gap-2 overflow-y-auto">
            {(runResult?.cases ?? []).map((item) => (
              <div
                key={item.caseId}
                className="flex flex-col gap-1 rounded-md border px-3 py-2 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{item.caseName}</span>
                  <Badge variant={item.passed ? "default" : "destructive"}>
                    {item.passed ? "pass" : "fail"}
                  </Badge>
                </div>
                {item.error ? (
                  <p className="text-xs text-destructive">{item.error}</p>
                ) : null}
                <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-xs">
                  {JSON.stringify(item.metrics, null, 2)}
                </pre>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setRunResult(null)}>
              <X />
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md border px-2.5 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-lg font-semibold">{value}</span>
    </div>
  );
}

function EvaluationForm({
  form,
  targetsForKind,
  files,
  modelNames,
  selectedTargetOptions,
  saving,
  attachmentBusy,
  error,
  onChange,
  onAddFiles,
  onRemoveAttachment,
  onSubmit,
  onCancel,
}: {
  form: EvaluationFormState;
  targetsForKind: Array<{
    targetKind: string;
    key: string;
    name: string;
    targetVersion: number | null;
    options?: string[] | null;
  }>;
  files: Array<{
    id: number;
    name: string;
    path: string;
    fileType?: string | null;
  }>;
  modelNames: string[];
  selectedTargetOptions: string[] | null;
  saving: boolean;
  attachmentBusy: boolean;
  error: string | null;
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveAttachment: (attachment: AttachmentDraft) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const modelOptions = modelNames.map((name) => ({ name }));
  const { dragging, dropProps } = useFileDrop({
    disabled: attachmentBusy,
    onFiles: onAddFiles,
    onDirectory: () => undefined,
  });

  function updateTodo(index: number, patch: Partial<TodoDraft>) {
    onChange(
      "todos",
      form.todos.map((todo, todoIndex) =>
        todoIndex === index ? { ...todo, ...patch } : todo,
      ),
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>
          {form.id ? "Edit evaluation" : "Create evaluation"}
        </CardTitle>
        {form.id ? (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X />
            Cancel edit
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <ErrorState title="Check the form" error={error} /> : null}
        <FieldGroup>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="evaluation-name">Name</FieldLabel>
              <Input
                id="evaluation-name"
                value={form.name}
                onChange={(event) => onChange("name", event.target.value)}
                placeholder="e.g. Todo flow keeps a short summary"
              />
            </Field>
            <Field>
              <FieldLabel>Target kind</FieldLabel>
              <Select
                value={form.targetKind}
                onValueChange={(value) => {
                  onChange("targetKind", (value ?? "flow") as TargetKind);
                  onChange("targetKey", "");
                  onChange("targetVersion", "");
                  onChange("expectedOption", "");
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="prompt">Prompt task</SelectItem>
                  <SelectItem value="decision">Decision</SelectItem>
                  <SelectItem value="flow">Standard flow</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field>
            <FieldLabel>Existing target</FieldLabel>
            <Select
              value={form.targetKey}
              onValueChange={(value) => {
                const key = value ?? "";
                onChange("targetKey", key);
                const selected = targetsForKind.find(
                  (target) => target.key === key,
                );
                onChange(
                  "targetVersion",
                  selected?.targetVersion?.toString() ?? "",
                );
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose an existing prompt, decision, or flow" />
              </SelectTrigger>
              <SelectContent>
                {targetsForKind.length === 0 ? (
                  <SelectItem value="__none" disabled>
                    Nothing available
                  </SelectItem>
                ) : (
                  targetsForKind.map((target) => (
                    <SelectItem key={target.key} value={target.key}>
                      {target.name}
                      {target.targetVersion
                        ? ` (v${target.targetVersion})`
                        : ""}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <FieldDescription>
              Only existing rows can be evaluated. The page never creates or
              edits the target.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="evaluation-state">Input state</FieldLabel>
            <Textarea
              id="evaluation-state"
              value={form.state}
              onChange={(event) => onChange("state", event.target.value)}
              placeholder="The state passed into the prompt or flow."
              rows={3}
            />
          </Field>

          <Accordion>
            <AccordionItem value="files">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  Files added to tool state
                  <Badge variant="secondary">
                    {form.attachments.length + form.fileIds.length}
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionPanel className="flex flex-col gap-3 pb-3">
                <div
                  {...dropProps}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-lg border border-dashed p-4 text-center transition-colors",
                    dragging && "border-primary bg-primary/5",
                    attachmentBusy && "opacity-60",
                  )}
                >
                  {attachmentBusy ? (
                    <Spinner />
                  ) : (
                    <Upload className="size-5 text-muted-foreground" />
                  )}
                  <p className="text-sm font-medium">
                    {attachmentBusy
                      ? "Uploading…"
                      : dragging
                        ? "Drop to attach"
                        : "Drop text files here"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Stored with this evaluation, not in the shared Files tree.
                    They are removed with the evaluation.
                  </p>
                  <label className="cursor-pointer text-xs font-medium underline underline-offset-4">
                    Choose files
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        const selected = Array.from(event.target.files ?? []);
                        event.target.value = "";
                        onAddFiles(selected);
                      }}
                    />
                  </label>
                </div>

                {form.attachments.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {form.attachments.map((attachment, index) => (
                      <div
                        key={
                          attachment.id ?? `pending-${index}-${attachment.name}`
                        }
                        className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm">{attachment.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {attachment.id == null ? "New" : "Saved"} ·{" "}
                            {formatBytes(attachment.size)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onRemoveAttachment(attachment)}
                          aria-label={`Remove ${attachment.name}`}
                        >
                          <X />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Or select an existing Files entry
                  </p>
                  {files.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No readable text files are available.
                    </p>
                  ) : (
                    <div className="grid max-h-40 gap-2 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
                      {files.map((file) => (
                        <CheckboxField
                          key={file.id}
                          label={file.name}
                          description={file.path}
                          checked={form.fileIds.includes(file.id)}
                          onCheckedChange={(checked) =>
                            onChange(
                              "fileIds",
                              checked
                                ? [...form.fileIds, file.id]
                                : form.fileIds.filter((id) => id !== file.id),
                            )
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
                <FieldDescription>
                  Files are exposed to templates as{" "}
                  <code>{"{{files.0.text}}"}</code> and{" "}
                  <code>{"{{files.0.name}}"}</code>.
                </FieldDescription>
              </AccordionPanel>
            </AccordionItem>

            <AccordionItem value="tool-config">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  Tool config override
                  <Badge variant="secondary">
                    {form.toolConfig.trim() ? "custom" : "none"}
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionPanel className="flex flex-col gap-2 pb-3">
                <Textarea
                  id="evaluation-tool-config"
                  value={form.toolConfig}
                  onChange={(event) =>
                    onChange("toolConfig", event.target.value)
                  }
                  placeholder={'{"system": "Be concise."}'}
                  rows={3}
                  className="font-mono text-xs"
                />
                <FieldDescription>
                  Prompt targets merge this into the prompt tool config. Flow
                  targets merge it into the first task.
                </FieldDescription>
              </AccordionPanel>
            </AccordionItem>

            <AccordionItem value="todos">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  Todo override
                  <Badge variant="secondary">{form.todos.length}</Badge>
                </span>
              </AccordionTrigger>
              <AccordionPanel className="flex flex-col gap-3 pb-3">
                <p className="text-xs text-muted-foreground">
                  These todos are added to the initial state as{" "}
                  <code>{"{{todos}}"}</code>. Use{" "}
                  <code>{"{{todos.0.name}}"}</code> in a template.
                </p>
                {form.todos.map((todo, index) => (
                  <div
                    key={index}
                    className="flex flex-col gap-2 rounded-md border p-2"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={todo.name}
                        onChange={(event) =>
                          updateTodo(index, { name: event.target.value })
                        }
                        placeholder="Todo name"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          onChange(
                            "todos",
                            form.todos.filter(
                              (_item, todoIndex) => todoIndex !== index,
                            ),
                          )
                        }
                        aria-label="Remove todo"
                      >
                        <X />
                      </Button>
                    </div>
                    <Input
                      value={todo.description}
                      onChange={(event) =>
                        updateTodo(index, {
                          description: event.target.value,
                        })
                      }
                      placeholder="Description (optional)"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <CheckboxField
                        label="Done"
                        checked={todo.done}
                        onCheckedChange={(done) => updateTodo(index, { done })}
                      />
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        Due
                        <Input
                          type="datetime-local"
                          value={todo.doByDate}
                          onChange={(event) =>
                            updateTodo(index, { doByDate: event.target.value })
                          }
                          className="w-auto"
                        />
                      </label>
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    onChange("todos", [
                      ...form.todos,
                      {
                        name: "",
                        description: "",
                        done: false,
                        doByDate: "",
                      },
                    ])
                  }
                >
                  <Plus />
                  Add todo
                </Button>
              </AccordionPanel>
            </AccordionItem>

            {form.targetKind === "flow" ? (
              <AccordionItem value="expected-tool-calls">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    Expected tool calls, in order
                    <Badge variant="secondary">
                      {commaList(form.expectedToolCalls).length}
                    </Badge>
                  </span>
                </AccordionTrigger>
                <AccordionPanel className="flex flex-col gap-2 pb-3">
                  <Textarea
                    id="expected-tool-calls"
                    value={form.expectedToolCalls}
                    onChange={(event) =>
                      onChange("expectedToolCalls", event.target.value)
                    }
                    placeholder="One per line, e.g. prompt"
                    rows={2}
                  />
                  <FieldDescription>
                    Leave empty if call order is not part of the check.
                  </FieldDescription>
                </AccordionPanel>
              </AccordionItem>
            ) : null}
          </Accordion>

          {form.targetKind === "prompt" ? (
            <div className="grid gap-3">
              <Field>
                <FieldLabel htmlFor="expected-output">
                  Expected answer (optional)
                </FieldLabel>
                <Textarea
                  id="expected-output"
                  value={form.expectedOutput}
                  onChange={(event) =>
                    onChange("expectedOutput", event.target.value)
                  }
                  rows={2}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="expected-contains">
                    Required substrings
                  </FieldLabel>
                  <Textarea
                    id="expected-contains"
                    value={form.expectedContains}
                    onChange={(event) =>
                      onChange("expectedContains", event.target.value)
                    }
                    placeholder="One per line"
                    rows={3}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="expected-facts">
                    Required facts for the judge
                  </FieldLabel>
                  <Textarea
                    id="expected-facts"
                    value={form.expectedFacts}
                    onChange={(event) =>
                      onChange("expectedFacts", event.target.value)
                    }
                    placeholder="One per line"
                    rows={3}
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {form.targetKind === "decision" ? (
            <Field>
              <FieldLabel>Expected option</FieldLabel>
              <Select
                value={form.expectedOption}
                onValueChange={(value) =>
                  onChange("expectedOption", value ?? "")
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose the expected option" />
                </SelectTrigger>
                <SelectContent>
                  {(selectedTargetOptions ?? []).map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}

          {form.targetKind === "flow" ? (
            <div className="grid gap-3">
              <Field>
                <FieldLabel htmlFor="expected-goal">
                  Goal for the judge
                </FieldLabel>
                <Textarea
                  id="expected-goal"
                  value={form.expectedGoal}
                  onChange={(event) =>
                    onChange("expectedGoal", event.target.value)
                  }
                  placeholder="A natural-language description of the successful end state."
                  rows={2}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="expected-final-contains">
                  Final state must contain
                </FieldLabel>
                <Textarea
                  id="expected-final-contains"
                  value={form.expectedFinalContains}
                  onChange={(event) =>
                    onChange("expectedFinalContains", event.target.value)
                  }
                  placeholder="One per line"
                  rows={2}
                />
              </Field>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <ModelSelectField
              id="generation-model"
              label="Generation model"
              value={form.generationModel || NONE_MODEL}
              noneValue={NONE_MODEL}
              noneLabel="Use the backend default"
              placeholder="Use the backend default"
              description="Runs the prompt or flow under test."
              models={modelOptions}
              onChange={(value) =>
                onChange("generationModel", value === NONE_MODEL ? "" : value)
              }
            />
            <ModelSelectField
              id="decision-model"
              label="Decision model"
              value={form.decisionModel || NONE_MODEL}
              noneValue={NONE_MODEL}
              noneLabel="Use the backend default"
              placeholder="Use the backend default"
              description="Chooses branches in flow evaluations."
              models={modelOptions}
              onChange={(value) =>
                onChange("decisionModel", value === NONE_MODEL ? "" : value)
              }
            />
            <ModelSelectField
              id="judge-model"
              label="Judge model"
              value={form.judgeModel || NONE_MODEL}
              noneValue={NONE_MODEL}
              noneLabel="Use the default judge"
              placeholder="Choose a dedicated judge"
              description="Grades live runs. A separate model is recommended."
              models={modelOptions}
              onChange={(value) =>
                onChange("judgeModel", value === NONE_MODEL ? "" : value)
              }
            />
          </div>

          <Field>
            <FieldLabel htmlFor="pass-threshold">Pass threshold</FieldLabel>
            <Input
              id="pass-threshold"
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={form.passThreshold}
              onChange={(event) =>
                onChange("passThreshold", event.target.value)
              }
            />
            <FieldDescription>
              A case passes when every applicable metric reaches this score.
            </FieldDescription>
          </Field>
        </FieldGroup>

        <div className="flex flex-wrap gap-2">
          <Button onClick={onSubmit} disabled={saving}>
            {saving ? <Spinner /> : <Plus />}
            {form.id ? "Save changes" : "Create evaluation"}
          </Button>
          {form.id ? (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

interface SubflowBuildView {
  name: string;
  key: string;
  description: string;
  definition: unknown;
  preview: unknown;
  testInput: string;
  expected: unknown;
  passed: boolean;
  score: number;
  output: string;
  toolCalls: string[];
  steps: unknown;
  metrics: unknown;
  warnings: string[];
  error?: string | null;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  attempt: number;
}

interface SubflowBuildEventView {
  sequence: number;
  kind: string;
  message: string;
  attempt: number | null;
  maxAttempts: number;
  thinking: string | null;
  detail: unknown;
  result: SubflowBuildView | null;
}

interface SubflowAttemptView {
  attempt: number;
  status: "running" | "validating" | "scored" | "invalid";
  thinking: string;
  output: string;
  validationErrors: string[];
  passed: boolean | null;
  score: number | null;
  toolCalls: string[];
  metrics: unknown;
  feedback: string | null;
}

function eventDetail(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/** Rebuilds the attempt view from the ordered, deduplicated event stream. */
function attemptsFromEvents(
  events: SubflowBuildEventView[],
): SubflowAttemptView[] {
  const byAttempt = new Map<number, SubflowAttemptView>();

  const ensure = (attempt: number): SubflowAttemptView => {
    const existing = byAttempt.get(attempt);
    if (existing) return existing;
    const created: SubflowAttemptView = {
      attempt,
      status: "running",
      thinking: "",
      output: "",
      validationErrors: [],
      passed: null,
      score: null,
      toolCalls: [],
      metrics: null,
      feedback: null,
    };
    byAttempt.set(attempt, created);
    return created;
  };

  for (const event of [...events].sort((a, b) => a.sequence - b.sequence)) {
    if (event.attempt == null) continue;
    const attempt = ensure(event.attempt);
    const detail = eventDetail(event.detail);

    if (event.kind === "thinking") {
      attempt.thinking += event.thinking ?? "";
      if (typeof detail.output === "string") {
        attempt.output += detail.output;
      }
    } else if (event.kind === "generated") {
      attempt.status = "validating";
    } else if (event.kind === "validation_failed") {
      attempt.status = "invalid";
      const errors = stringList(detail.errors);
      attempt.validationErrors =
        errors.length > 0 ? errors : [event.message];
    } else if (event.kind === "validation_passed") {
      attempt.status = "validating";
    } else if (event.kind === "scored") {
      attempt.status = "scored";
      attempt.passed = detail.passed === true;
      attempt.score =
        typeof detail.score === "number" ? detail.score : null;
      attempt.toolCalls = stringList(detail.toolCalls);
      attempt.metrics = detail.metrics ?? null;
      attempt.feedback =
        typeof detail.feedback === "string" ? detail.feedback : null;
    } else if (event.kind === "retry") {
      attempt.feedback =
        typeof detail.feedback === "string" ? detail.feedback : event.message;
    }
  }

  return [...byAttempt.values()].sort((a, b) => a.attempt - b.attempt);
}

function SubflowAttemptRow({
  attempt,
  active,
}: {
  attempt: SubflowAttemptView;
  active: boolean;
}) {
  const badge = attempt.passed
    ? { label: "pass", variant: "default" as const }
    : attempt.status === "invalid"
      ? { label: "invalid", variant: "destructive" as const }
      : attempt.score != null
        ? { label: "fail", variant: "destructive" as const }
        : { label: attempt.status, variant: "secondary" as const };

  return (
    <details
      open={active}
      className="rounded-md border bg-background/60 p-2"
    >
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-xs">
        <span className="font-medium">Attempt {attempt.attempt}</span>
        <Badge variant={badge.variant}>{badge.label}</Badge>
        {attempt.score != null ? (
          <Badge variant="secondary">
            {Math.round(attempt.score * 100)}%
          </Badge>
        ) : null}
        {attempt.toolCalls.length > 0 ? (
          <span className="truncate text-muted-foreground">
            {attempt.toolCalls.join(" → ")}
          </span>
        ) : null}
        {active ? <Spinner /> : null}
      </summary>

      <div className="mt-2 flex flex-col gap-2">
        {attempt.thinking ? (
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Thinking
            </p>
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-[11px] leading-relaxed">
              {attempt.thinking}
            </pre>
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            No thinking stream for this attempt.
          </p>
        )}

        {attempt.output ? (
          <details>
            <summary className="cursor-pointer text-[11px] text-muted-foreground">
              Draft JSON
            </summary>
            <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-[11px]">
              {attempt.output}
            </pre>
          </details>
        ) : null}

        {attempt.validationErrors.length > 0 ? (
          <div className="rounded border border-destructive/40 bg-destructive/5 p-2 text-[11px] text-destructive">
            {attempt.validationErrors.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        ) : null}

        {attempt.feedback ? (
          <div className="rounded border border-amber-300 bg-amber-50 p-2 text-[11px] whitespace-pre-wrap text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
            {attempt.feedback}
          </div>
        ) : null}

        {attempt.metrics ? (
          <details>
            <summary className="cursor-pointer text-[11px] text-muted-foreground">
              Metrics
            </summary>
            <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-[11px]">
              {JSON.stringify(attempt.metrics, null, 2)}
            </pre>
          </details>
        ) : null}
      </div>
    </details>
  );
}

/**
 * The evaluation-driven subflow builder. A plain-language description starts a
 * background build that runs up to five attempts, retrying with the feedback
 * from every prior attempt. Live progress, the chain of thought, and a flow
 * preview are streamed back through a GraphQL subscription.
 */
function SubflowBuilderCard({ modelNames }: { modelNames: string[] }) {
  const [description, setDescription] = useState("");
  const [exampleInput, setExampleInput] = useState("");
  const [generationModel, setGenerationModel] = useState(NONE_MODEL);
  const [decisionModel, setDecisionModel] = useState(NONE_MODEL);
  const [judgeModel, setJudgeModel] = useState(NONE_MODEL);
  const [passThreshold, setPassThreshold] = useState("0.5");
  const [starting, setStarting] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [maxAttempts, setMaxAttempts] = useState(5);
  const [events, setEvents] = useState<SubflowBuildEventView[]>([]);
  const [result, setResult] = useState<SubflowBuildView | null>(null);
  const [saved, setSaved] = useState<{ key: string; name: string } | null>(
    null,
  );

  const [startSubflowBuild] = useMutation(START_SUBFLOW_BUILD);
  const [continueSubflowBuild] = useMutation(CONTINUE_SUBFLOW_BUILD);
  const [saveGeneratedSubflow] = useMutation(SAVE_GENERATED_SUBFLOW, {
    refetchQueries: [SUBFLOWS],
  });
  const modelOptions = modelNames.map((name) => ({ name }));

  useSubscription(SUBFLOW_BUILD_EVENT, {
    skip: !jobId,
    variables: { jobId: jobId ?? "" },
    onData: ({ data }) => {
      const raw = data.data?.subflowBuildEvent;
      if (!raw) return;
      const event = raw as unknown as SubflowBuildEventView;

      setEvents((previous) =>
        previous.some((item) => item.sequence === event.sequence)
          ? previous
          : [...previous, event].sort((a, b) => a.sequence - b.sequence),
      );
      if (event.maxAttempts) setMaxAttempts(event.maxAttempts);

      if (event.result) setResult(event.result);

      if (event.kind === "completed") {
        setJobStatus("completed");
      } else if (event.kind === "failed") {
        setJobStatus("failed");
        if (!event.result) setError(event.message);
      } else if (event.kind === "awaiting_continuation") {
        setJobStatus("awaiting_continuation");
      } else if (
        event.kind === "started" ||
        event.kind === "continued" ||
        event.kind === "attempt_started" ||
        event.kind === "thinking" ||
        event.kind === "generated" ||
        event.kind === "validation_passed" ||
        event.kind === "validation_failed" ||
        event.kind === "scored" ||
        event.kind === "retry"
      ) {
        setJobStatus("running");
      }
    },
  });

  const attempts = useMemo(() => attemptsFromEvents(events), [events]);
  const running = jobStatus === "running";
  const busy = starting || continuing || running || saving;

  function optionalModel(value: string): string | null {
    return value === NONE_MODEL ? null : value;
  }

  async function build() {
    setError(null);
    setSaved(null);
    setResult(null);
    setEvents([]);
    setJobId(null);
    setJobStatus(null);
    if (!description.trim()) {
      setError("Describe the task the subflow should perform.");
      return;
    }
    setStarting(true);
    setJobStatus("running");
    try {
      const { data } = await startSubflowBuild({
        variables: {
          description: description.trim(),
          exampleInput: exampleInput.trim() || null,
          generationModel: optionalModel(generationModel),
          decisionModel: optionalModel(decisionModel),
          judgeModel: optionalModel(judgeModel),
          passThreshold: Number(passThreshold) || 0.5,
        },
      });
      const job = data?.startSubflowBuild;
      if (!job) throw new Error("The server returned no build job.");
      setJobId(job.id);
      setJobStatus(job.status);
      setMaxAttempts(job.maxAttempts ?? 5);
      if (job.result) setResult(job.result as unknown as SubflowBuildView);
    } catch (err) {
      setJobStatus(null);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setStarting(false);
    }
  }

  async function continueTrying() {
    if (!jobId) return;
    setError(null);
    setContinuing(true);
    setJobStatus("running");
    try {
      const { data } = await continueSubflowBuild({
        variables: { jobId, extraAttempts: 5 },
      });
      const job = data?.continueSubflowBuild;
      if (!job) throw new Error("The server returned no build job.");
      setJobStatus(job.status);
      setMaxAttempts(job.maxAttempts ?? maxAttempts + 5);
      if (job.result) setResult(job.result as unknown as SubflowBuildView);
    } catch (err) {
      setJobStatus("awaiting_continuation");
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setContinuing(false);
    }
  }

  async function save() {
    if (!result) return;
    setError(null);
    setSaving(true);
    try {
      const { data } = await saveGeneratedSubflow({
        variables: {
          name: result.name,
          key: result.key,
          description: result.description || null,
          definition: result.definition,
        },
      });
      const row = data?.saveGeneratedSubflow;
      if (!row) throw new Error("The server did not return the saved subflow.");
      setSaved({ key: row.key ?? result.key, name: row.name ?? result.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Build a subflow</CardTitle>
        <p className="text-sm text-muted-foreground">
          Describe a task; the generation model drafts a subflow and the
          isolated simulator tests it. Up to five attempts are made, and every
          failure feeds its feedback into the next attempt. Save the result to
          add it to the task builder&apos;s subflow library.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <ErrorState title="Subflow build failed" error={error} /> : null}
        <div className="grid gap-3 lg:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="subflow-description">
              What should this subflow do?
            </FieldLabel>
            <Textarea
              id="subflow-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. Find the todo the user asks about, mark it done, and summarize what changed."
              rows={4}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="subflow-example">
              Example request (optional)
            </FieldLabel>
            <Textarea
              id="subflow-example"
              value={exampleInput}
              onChange={(event) => setExampleInput(event.target.value)}
              placeholder="Used as the test input. Leave blank to let the model invent one."
              rows={4}
            />
            <FieldDescription>
              The build is scored against this input. Nothing is saved until you
              press Save.
            </FieldDescription>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ModelSelectField
            id="subflow-generation-model"
            label="Generation model"
            value={generationModel}
            noneValue={NONE_MODEL}
            noneLabel="Use default"
            placeholder="Default model"
            description="Authors the subflow."
            models={modelOptions}
            onChange={setGenerationModel}
          />
          <ModelSelectField
            id="subflow-decision-model"
            label="Decision model"
            value={decisionModel}
            noneValue={NONE_MODEL}
            noneLabel="Use default"
            placeholder="Default decision model"
            description="Chooses decision branches."
            models={modelOptions}
            onChange={setDecisionModel}
          />
          <ModelSelectField
            id="subflow-judge-model"
            label="Judge model"
            value={judgeModel}
            noneValue={NONE_MODEL}
            noneLabel="Use generation model"
            placeholder="Generation model"
            description="Scores the test run."
            models={modelOptions}
            onChange={setJudgeModel}
          />
          <Field>
            <FieldLabel htmlFor="subflow-threshold">Pass threshold</FieldLabel>
            <Input
              id="subflow-threshold"
              type="number"
              min="0"
              max="1"
              step="0.05"
              value={passThreshold}
              onChange={(event) => setPassThreshold(event.target.value)}
            />
            <FieldDescription>Every metric must reach this score.</FieldDescription>
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={build} disabled={busy}>
            {starting || running ? <Spinner /> : <RefreshCw />}
            {starting
              ? "Starting…"
              : running
                ? "Building…"
                : "Build and test"}
          </Button>
          {jobStatus === "awaiting_continuation" ? (
            <Button
              variant="outline"
              onClick={continueTrying}
              disabled={busy}
            >
              {continuing ? <Spinner /> : <Play />}
              Continue trying (5 more)
            </Button>
          ) : null}
          {result ? (
            <Button variant="outline" onClick={save} disabled={busy}>
              {saving ? <Spinner /> : <Plus />}
              Save to subflow library
            </Button>
          ) : null}
          {jobStatus ? (
            <Badge
              variant={
                jobStatus === "completed"
                  ? "default"
                  : jobStatus === "failed"
                    ? "destructive"
                    : "secondary"
              }
            >
              {jobStatus === "awaiting_continuation"
                ? `out of attempts · ${attempts.length}/${maxAttempts}`
                : jobStatus === "completed"
                  ? `succeeded · ${attempts.length}/${maxAttempts}`
                  : jobStatus === "failed"
                    ? "failed"
                    : `attempt ${Math.max(attempts.length, 1)}/${maxAttempts}`}
            </Badge>
          ) : null}
          {saved ? (
            <Badge variant="default">
              Saved “{saved.name}” · {saved.key}
            </Badge>
          ) : null}
        </div>

        {result ? (
          <div className="flex flex-col gap-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{result.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {result.key} · {result.generationModel} /{" "}
                  {result.decisionModel} / {result.judgeModel} · attempt{" "}
                  {result.attempt}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant={result.passed ? "default" : "destructive"}>
                  {result.passed ? "pass" : "best attempt"}
                </Badge>
                <Badge variant="secondary">
                  {Math.round(result.score * 100)}%
                </Badge>
              </div>
            </div>

            <div className="grid gap-2 text-sm">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Test input
                </p>
                <p className="whitespace-pre-wrap rounded bg-muted p-2 text-xs">
                  {result.testInput}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Expected
                </p>
                <pre className="max-h-32 overflow-auto rounded bg-muted p-2 text-xs">
                  {JSON.stringify(result.expected, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Output
                </p>
                <p className="whitespace-pre-wrap rounded bg-muted p-2 text-xs">
                  {result.output || "(no output)"}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Tool calls
                </p>
                <div className="flex flex-wrap gap-1">
                  {result.toolCalls.length === 0 ? (
                    <span className="text-xs text-muted-foreground">None</span>
                  ) : (
                    result.toolCalls.map((tool, index) => (
                      <Badge key={`${tool}-${index}`} variant="outline">
                        {tool}
                      </Badge>
                    ))
                  )}
                </div>
              </div>
              {result.error ? (
                <p className="text-xs text-destructive">{result.error}</p>
              ) : null}
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Metrics
                </p>
                <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-xs">
                  {JSON.stringify(result.metrics, null, 2)}
                </pre>
              </div>
            </div>

            {result.warnings.length > 0 ? (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
                {result.warnings.map((warning) => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            ) : null}

            {result.preview ? (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">Flow preview</p>
                  <p className="text-xs text-muted-foreground">
                    How the saved subflow will look in the task builder
                  </p>
                </div>
                <SubflowFlowPreview definition={result.preview} />
              </div>
            ) : null}

            <details>
              <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
                Generated definition
              </summary>
              <pre className="max-h-64 overflow-auto rounded bg-muted p-2 text-xs">
                {JSON.stringify(result.definition, null, 2)}
              </pre>
            </details>
          </div>
        ) : null}

        {attempts.length > 0 ? (
          <Accordion defaultValue={["cot"]}>
            <AccordionItem value="cot">
              <AccordionTrigger>
                Chain of thought &amp; attempts ({attempts.length}/{maxAttempts})
              </AccordionTrigger>
              <AccordionPanel className="flex max-h-120 flex-col gap-2 overflow-auto pb-3">
                {attempts.map((attempt) => (
                  <SubflowAttemptRow
                    key={attempt.attempt}
                    attempt={attempt}
                    active={
                      running &&
                      attempt.attempt ===
                        attempts[attempts.length - 1]?.attempt
                    }
                  />
                ))}
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        ) : null}
      </CardContent>
    </Card>
  );
}
