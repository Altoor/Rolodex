import type { MetricJudge } from "./judge";
import {
  nativeMetrics,
  type MetricDefinition,
  type MetricEvaluateContext,
} from "./metrics";
import type { MetricScore } from "./types";

/**
 * A metric provider owns the metric set used for a run. The native provider
 * implements the v1 RAGAS-style metrics; a future official-RAGAS adapter can
 * implement this interface without changing the runner, storage, or CLI.
 */
export interface MetricProvider {
  readonly name: string;
  readonly metrics: readonly MetricDefinition[];
  /** Runs every applicable metric and returns one score per metric. */
  evaluateCase(context: MetricEvaluateContext): Promise<MetricScore[]>;
}

export interface MetricProviderOptions {
  /** Only run these metric names (useful for focused experiments). */
  only?: readonly string[];
  /** Add provider-specific metrics without replacing the native set. */
  extraMetrics?: readonly MetricDefinition[];
}

function createProvider(
  name: string,
  metrics: readonly MetricDefinition[],
): MetricProvider {
  return {
    name,
    metrics,
    async evaluateCase(context: MetricEvaluateContext) {
      const applicable = metrics.filter((metric) => metric.appliesTo(context));
      if (applicable.length === 0) {
        throw new Error(
          `no ${name} metrics apply to case "${context.testCase.id}" (${context.kind})`,
        );
      }

      const scores: MetricScore[] = [];
      for (const metric of applicable) {
        const score = await metric.evaluate(context);
        scores.push({ ...score, score: clamp(score.score) });
      }
      return scores;
    },
  };
}

function clamp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** RAGAS-style metrics implemented natively in TypeScript. */
export function createNativeMetricProvider(
  judge: MetricJudge,
  options: MetricProviderOptions = {},
): MetricProvider {
  const only = options.only ? new Set(options.only) : null;
  const metrics = [
    ...nativeMetrics(judge),
    ...(options.extraMetrics ?? []),
  ].filter((metric) => !only || only.has(metric.name));
  return createProvider("native", metrics);
}

/**
 * Placeholder for the optional official Python RAGAS adapter. It keeps the
 * door open without adding a Python dependency to the repository today.
 */
export interface ExternalRagasAdapter extends MetricProvider {
  readonly runtime: "python-ragas";
}
