"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { Plus, RefreshCw } from "lucide-react";
import { MODELS } from "@repo/queries/model/model-queries";
import {
  EVALUATION_FILES,
  EVALUATION_STATS,
  EVALUATION_TARGETS,
  EVALUATIONS,
} from "@repo/queries/evaluations/evaluation-queries";
import { ErrorState } from "#components/feedback/error-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import { Button } from "#components/ui/button";
import { Spinner } from "#components/ui/spinner";
import { AutoRunScheduleDialog } from "../organisms/auto-run-schedule-dialog";
import { EvaluationForm } from "../organisms/evaluation-form";
import { EvaluationListCard } from "../organisms/evaluation-list-card";
import { EvaluationStatsPanel } from "../organisms/evaluation-stats-panel";
import { VerificationResultDialog } from "../organisms/verification-result-dialog";
import { EvaluationListItem } from "../molecules/evaluation-list-item";
import { SubflowBuilderContainer } from "./subflow-builder-container";
import { useEvaluationEditor } from "../hooks/use-evaluation-editor";
import { useEvaluationRuns } from "../hooks/use-evaluation-runs";
import type { AutoRunFrequency } from "../evaluation-types";

export function EvaluationsContainer() {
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

  const [actionError, setActionError] = useState<string | null>(null);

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

  const editor = useEvaluationEditor({
    targets,
    refetchEvaluations,
    setActionError,
  });
  const runs = useEvaluationRuns({ setActionError });

  return (
    <PageContainer>
      <PageHeader
        title="Evaluations"
        description="Verify existing prompts, decisions, and flows against a known input and expected result. Runs use the isolated simulator, never the task queue."
        actions={
          <>
            <Button
              variant="outline"
              onClick={runs.verifyAll}
              disabled={runs.runningAll || evaluations.length === 0}
            >
              {runs.runningAll ? <Spinner /> : <RefreshCw />}
              Verify all
            </Button>
            <Button onClick={editor.startCreate}>
              <Plus />
              New evaluation
            </Button>
          </>
        }
      />

      {actionError ? (
        <ErrorState title="Evaluation action failed" error={actionError} />
      ) : null}
      {runs.batchErrors.length > 0 ? (
        <ErrorState
          title="Some evaluations could not run"
          error={runs.batchErrors.join("\n")}
        />
      ) : null}

      <SubflowBuilderContainer modelNames={modelNames} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <EvaluationListCard
            loading={evaluationsLoading}
            error={evaluationsError}
            empty={evaluations.length === 0}
          >
            {evaluations.map((evaluation) => {
              const id = evaluation.id;
              if (id == null) return null;
              return (
                <EvaluationListItem
                  key={id}
                  name={evaluation.name}
                  targetKind={evaluation.targetKind}
                  targetKey={evaluation.targetKey}
                  targetName={evaluation.targetName}
                  lastRun={evaluation.lastRun}
                  autoRunEnabled={evaluation.autoRunEnabled}
                  autoRunFrequency={evaluation.autoRunFrequency}
                  running={runs.running}
                  runningAll={runs.runningAll}
                  onVerify={(mode) => runs.verify(id, mode)}
                  onScheduleAutoRun={() =>
                    runs.setAutoRunTarget({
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
                  onEdit={() => editor.startEdit(evaluation)}
                  onDelete={() => editor.remove(id)}
                />
              );
            })}
          </EvaluationListCard>

          <EvaluationForm
            form={editor.form}
            targetsForKind={editor.targetsForKind}
            files={files}
            modelNames={modelNames}
            selectedTargetOptions={editor.selectedTarget?.options ?? null}
            saving={editor.creating || editor.updating}
            attachmentBusy={editor.attachmentBusy}
            error={editor.formError}
            onChange={editor.update}
            onAddFiles={editor.addFiles}
            onRemoveAttachment={editor.removeAttachment}
            onSubmit={editor.save}
            onCancel={editor.cancelEdit}
          />
        </div>

        <EvaluationStatsPanel
          stats={stats}
          onRefresh={() => {
            void refetchStats();
          }}
        />
      </div>

      <AutoRunScheduleDialog
        target={runs.autoRunTarget}
        onChange={runs.setAutoRunTarget}
        onClose={() => runs.setAutoRunTarget(null)}
        onSave={runs.saveAutoRun}
      />

      <VerificationResultDialog
        result={runs.runResult}
        onClose={() => runs.setRunResult(null)}
      />
    </PageContainer>
  );
}
