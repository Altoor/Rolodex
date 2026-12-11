import type { CaseExecutor } from "./executors";
import type { MetricProvider } from "./provider";
import type {
  CaseActual,
  EvalCaseResult,
  EvalDataset,
  EvalRunResult,
  EvalSummary,
  MetricAverage,
  MetricScore,
  VersionScore,
} from "./types";
import { clamp01 } from "./text";

export interface RunEvaluationOptions {
  dataset: EvalDataset;
  executor: CaseExecutor;
  metricProvider: MetricProvider;
  judgeModel: string;
  generationModel: string;
  /** A case passes when every metric is at least this value. Default 0.5. */
  passThreshold?: number;
  /** Called after each case, useful for CLI progress output. */
  onCase?: (result: EvalCaseResult, index: number, total: number) => void;
}

export function summarize(results: readonly EvalCaseResult[]): EvalSummary {
  const totals = new Map<string, { sum: number; count: number }>();
  let scoreSum = 0;
  let scoreCount = 0;
  let passedCount = 0;

  for (const result of results) {
    if (result.passed) passedCount += 1;
    for (const metric of result.metrics) {
      scoreSum += metric.score;
      scoreCount += 1;
      const current = totals.get(metric.metric) ?? { sum: 0, count: 0 };
      current.sum += metric.score;
      current.count += 1;
      totals.set(metric.metric, current);
    }
  }

  const metricAverages: MetricAverage[] = [...totals.entries()]
    .map(([metric, value]) => ({
      metric,
      average: clamp01(value.sum / value.count),
      count: value.count,
    }))
    .sort((a, b) => a.metric.localeCompare(b.metric));

  return {
    overallScore: scoreCount === 0 ? 0 : clamp01(scoreSum / scoreCount),
    metricAverages,
    passedCount,
    caseCount: results.length,
  };
}

export function toVersionScore(
  run: Pick<
    EvalRunResult,
    | "targetKind"
    | "targetKey"
    | "targetVersion"
    | "dataset"
    | "metricProvider"
    | "summary"
  >,
): VersionScore {
  return {
    targetKind: run.targetKind,
    targetKey: run.targetKey,
    targetVersion: run.targetVersion,
    dataset: run.dataset,
    metricProvider: run.metricProvider,
    scores: Object.fromEntries(
      run.summary.metricAverages.map((average) => [
        average.metric,
        average.average,
      ]),
    ),
    overallScore: run.summary.overallScore,
    caseCount: run.summary.caseCount,
    passedCount: run.summary.passedCount,
    createdAt: new Date().toISOString(),
  };
}

function failedResult(
  testCase: EvalDataset["cases"][number],
  error: string,
): EvalCaseResult {
  return {
    caseId: testCase.id,
    caseName: testCase.name ?? testCase.id,
    passed: false,
    metrics: [],
    actual: { output: "" },
    expected: testCase.expected ?? null,
    error,
  };
}

/**
 * Scores every case in a dataset. The executor and metric provider are fully
 * injected: tests use deterministic fakes, the CLI wires live Ollama clients.
 */
export async function runEvaluation(
  options: RunEvaluationOptions,
): Promise<EvalRunResult> {
  const {
    dataset,
    executor,
    metricProvider,
    judgeModel,
    generationModel,
    passThreshold = 0.5,
    onCase,
  } = options;

  const results: EvalCaseResult[] = [];

  for (const [index, testCase] of dataset.cases.entries()) {
    let actual: CaseActual = { output: "" };
    let failure: string | undefined;
    try {
      actual = await executor.run(testCase);
    } catch (err) {
      failure = err instanceof Error ? err.message : String(err);
    }

    let metrics: MetricScore[] = [];
    if (!failure) {
      try {
        metrics = await metricProvider.evaluateCase({
          kind: dataset.target.kind,
          testCase,
          actual,
        });
      } catch (err) {
        failure = err instanceof Error ? err.message : String(err);
      }
    }

    const passed =
      !failure &&
      metrics.length > 0 &&
      metrics.every((metric) => metric.score >= passThreshold);

    const result: EvalCaseResult = failure
      ? { ...failedResult(testCase, failure), actual }
      : {
          caseId: testCase.id,
          caseName: testCase.name ?? testCase.id,
          passed,
          metrics,
          actual,
          expected: testCase.expected ?? null,
        };

    results.push(result);
    onCase?.(result, index, dataset.cases.length);
  }

  const summary = summarize(results);

  return {
    dataset: dataset.name,
    targetKind: dataset.target.kind,
    targetKey: dataset.target.key,
    targetVersion: dataset.target.version ?? null,
    generationModel,
    judgeModel,
    metricProvider: metricProvider.name,
    results,
    summary,
  };
}
