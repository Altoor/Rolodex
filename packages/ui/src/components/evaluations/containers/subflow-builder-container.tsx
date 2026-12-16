"use client";

import { useMemo, useState } from "react";
import { useMutation, useSubscription } from "@apollo/client/react";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import {
  CONTINUE_SUBFLOW_BUILD,
  SAVE_GENERATED_SUBFLOW,
  START_SUBFLOW_BUILD,
} from "@repo/queries/evaluations/evaluation-mutations";
import { SUBFLOW_BUILD_EVENT } from "@repo/queries/evaluations/evaluation-subscriptions";
import { SubflowBuilderCard } from "../organisms/subflow-builder-card";
import {
  attemptsFromEvents,
  type SubflowBuildEventView,
  type SubflowBuildView,
} from "../subflow-build-model";
import { NONE_MODEL } from "../evaluation-utils";

/** State, mutations, and live progress for the subflow builder. */
export function SubflowBuilderContainer({
  modelNames,
}: {
  modelNames: string[];
}) {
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
    <SubflowBuilderCard
      modelNames={modelNames}
      description={description}
      exampleInput={exampleInput}
      generationModel={generationModel}
      decisionModel={decisionModel}
      judgeModel={judgeModel}
      passThreshold={passThreshold}
      starting={starting}
      continuing={continuing}
      running={running}
      saving={saving}
      jobStatus={jobStatus}
      maxAttempts={maxAttempts}
      attempts={attempts}
      result={result}
      saved={saved}
      error={error}
      onDescriptionChange={setDescription}
      onExampleInputChange={setExampleInput}
      onGenerationModelChange={setGenerationModel}
      onDecisionModelChange={setDecisionModel}
      onJudgeModelChange={setJudgeModel}
      onPassThresholdChange={setPassThreshold}
      onBuild={build}
      onContinue={continueTrying}
      onSave={save}
    />
  );
}
