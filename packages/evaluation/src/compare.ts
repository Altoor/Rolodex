import type { AppDatabase } from "@repo/db";
import { getLatestVersionScore } from "./store";
import type { EvalTargetKind, VersionComparison, VersionScore } from "./types";

function asVersionScore(
  row: Awaited<ReturnType<typeof getLatestVersionScore>>,
): VersionScore | null {
  if (!row) return null;
  return {
    targetKind: row.targetKind,
    targetKey: row.targetKey,
    targetVersion: row.targetVersion,
    dataset: row.dataset,
    metricProvider: row.metricProvider,
    scores: (row.scores ?? {}) as Record<string, number>,
    overallScore: row.overallScore,
    caseCount: row.caseCount,
    passedCount: row.passedCount,
    createdAt: row.createdAt.toISOString(),
  };
}

export interface RecommendationInput {
  candidate: VersionScore | null;
  standard: VersionScore | null;
  /** Score improvement required to recommend promotion. Default 0.01. */
  minImprovement?: number;
}

/**
 * Pure promotion heuristic, separated from storage so it is unit-testable.
 * A candidate must improve overall without regressing any shared metric.
 */
export function recommendPromotion(input: RecommendationInput): {
  delta: number | null;
  metricDeltas: Record<string, number>;
  recommendation: VersionComparison["recommendation"];
} {
  const { candidate, standard } = input;
  const metricDeltas: Record<string, number> = {};

  if (candidate && standard) {
    for (const [metric, score] of Object.entries(candidate.scores)) {
      const baseline = standard.scores[metric];
      if (baseline !== undefined) metricDeltas[metric] = score - baseline;
    }
  }

  const delta =
    candidate && standard
      ? candidate.overallScore - standard.overallScore
      : null;
  const minImprovement = input.minImprovement ?? 0.01;

  let recommendation: VersionComparison["recommendation"];
  if (!candidate) {
    recommendation = "insufficient-data";
  } else if (!standard) {
    recommendation =
      candidate.overallScore >= 0.5 ? "promote" : "keep-standard";
  } else {
    const regressed = Object.values(metricDeltas).some(
      (value) => value < -minImprovement,
    );
    recommendation =
      !regressed && (delta ?? 0) >= minImprovement
        ? "promote"
        : "keep-standard";
  }

  return { delta, metricDeltas, recommendation };
}

export interface CompareOptions {
  targetKind: EvalTargetKind;
  targetKey: string;
  dataset: string;
  candidateVersion: number;
  /** Version currently treated as the standard baseline. */
  standardVersion: number;
  /** Score improvement required to recommend promotion. Default 0.01. */
  minImprovement?: number;
  database?: AppDatabase;
}

/**
 * Compares a candidate version with the current standard. This only produces
 * a recommendation; publishing remains an explicit human action.
 */
export async function compareCandidateToStandard(
  options: CompareOptions,
): Promise<VersionComparison> {
  const [candidateRow, standardRow] = await Promise.all([
    getLatestVersionScore({
      targetKind: options.targetKind,
      targetKey: options.targetKey,
      targetVersion: options.candidateVersion,
      dataset: options.dataset,
      database: options.database,
    }),
    getLatestVersionScore({
      targetKind: options.targetKind,
      targetKey: options.targetKey,
      targetVersion: options.standardVersion,
      dataset: options.dataset,
      database: options.database,
    }),
  ]);

  const candidate = asVersionScore(candidateRow);
  const standard = asVersionScore(standardRow);
  const { delta, metricDeltas, recommendation } = recommendPromotion({
    candidate,
    standard,
    minImprovement: options.minImprovement,
  });

  return {
    targetKey: options.targetKey,
    dataset: options.dataset,
    candidate,
    standard,
    delta,
    metricDeltas,
    recommendation,
  };
}
