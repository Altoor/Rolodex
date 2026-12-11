"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { MODELS } from "@repo/queries/model/model-queries";
import {
  EVALUATION_FILES,
  EVALUATION_STATS,
  EVALUATION_TARGETS,
  EVALUATIONS,
} from "@repo/queries/evaluations/evaluation-queries";
import {
  CREATE_EVALUATION,
  DELETE_EVALUATION,
  RUN_ALL_EVALUATIONS,
  RUN_EVALUATION,
  SET_EVALUATION_AUTO_RUN,
  UPDATE_EVALUATION,
} from "@repo/queries/evaluations/evaluation-mutations";
import { Clock, Pencil, Play, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { AuthGate } from "../components/auth/auth-gate";
import { EmptyState } from "#components/feedback/empty-state";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import { ModelSelectField } from "#components/settings/molecules/model-select-field";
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
      expected,
      generationModel: form.generationModel.trim() || null,
      decisionModel: form.decisionModel.trim() || null,
      judgeModel: form.judgeModel.trim() || null,
      passThreshold: numberOrNull(form.passThreshold) ?? 0.5,
    };

    try {
      if (form.id) {
        await updateEvaluation({ variables: { ...variables, id: form.id } });
      } else {
        await createEvaluation({ variables });
      }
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
            error={formError}
            onChange={update}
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
  error,
  onChange,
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
  error: string | null;
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const modelOptions = modelNames.map((name) => ({ name }));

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

          <Field>
            <FieldLabel htmlFor="evaluation-tool-config">
              Tool config override (JSON)
            </FieldLabel>
            <Textarea
              id="evaluation-tool-config"
              value={form.toolConfig}
              onChange={(event) => onChange("toolConfig", event.target.value)}
              placeholder={'{"system": "Be concise."}'}
              rows={3}
              className="font-mono text-xs"
            />
            <FieldDescription>
              Prompt targets merge this into the prompt tool config. Flow
              targets merge it into the first task.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel>Files added to tool state</FieldLabel>
            {files.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No readable files available. Add a plaintext file in Files
                first.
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
            <FieldDescription>
              Files are exposed to templates as{" "}
              <code>{"{{files.0.text}}"}</code> and{" "}
              <code>{"{{files.0.name}}"}</code>.
            </FieldDescription>
          </Field>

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
                <FieldLabel htmlFor="expected-tool-calls">
                  Expected tool calls, in order
                </FieldLabel>
                <Textarea
                  id="expected-tool-calls"
                  value={form.expectedToolCalls}
                  onChange={(event) =>
                    onChange("expectedToolCalls", event.target.value)
                  }
                  placeholder="One per line, e.g. prompt"
                  rows={2}
                />
              </Field>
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
