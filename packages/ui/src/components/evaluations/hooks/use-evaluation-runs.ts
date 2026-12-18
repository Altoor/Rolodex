"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import {
  EVALUATIONS,
  EVALUATION_STATS,
} from "@repo/queries/evaluations/evaluation-queries";
import {
  RUN_ALL_EVALUATIONS,
  RUN_EVALUATION,
  SET_EVALUATION_AUTO_RUN,
} from "@repo/queries/evaluations/evaluation-mutations";
import type {
  AutoRunTarget,
  RunCaseView,
  RunResultView,
} from "../evaluation-types";

interface RunCaseRecord {
  caseId: string | null;
  caseName: string | null;
  passed: boolean | null;
  error?: string | null;
  metrics: unknown;
}

function toRunCases(cases: RunCaseRecord[] | null | undefined): RunCaseView[] {
  return (cases ?? []).map((item) => ({
    caseId: item.caseId ?? "",
    caseName: item.caseName ?? "Case",
    passed: item.passed === true,
    error: item.error,
    metrics: item.metrics,
  }));
}

interface UseEvaluationRunsArgs {
  setActionError: (message: string | null) => void;
}

/** Verification, batch runs, and auto-run scheduling for evaluations. */
export function useEvaluationRuns({ setActionError }: UseEvaluationRunsArgs) {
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

  const [autoRunTarget, setAutoRunTarget] = useState<AutoRunTarget | null>(
    null,
  );
  const [runResult, setRunResult] = useState<RunResultView | null>(null);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);

  async function verify(id: number, mode: "live" | "offline" = "live") {
    setActionError(null);
    setBatchErrors([]);
    try {
      const result = await runEvaluation({ variables: { id, mode } });
      const run = result.data?.runEvaluation;
      if (run) {
        setRunResult({
          summary: run.summary,
          cases: toRunCases(run.cases),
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
          cases: toRunCases(first.cases),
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

  return {
    running,
    runningAll,
    runResult,
    setRunResult,
    batchErrors,
    autoRunTarget,
    setAutoRunTarget,
    verify,
    verifyAll,
    saveAutoRun,
  };
}
