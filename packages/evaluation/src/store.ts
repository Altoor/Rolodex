import { and, desc, eq, isNull } from "drizzle-orm";
import {
  db,
  evalCaseResults,
  evalRuns,
  evalVersionScores,
  type AppDatabase,
} from "@repo/db";
import type { EvalRunResult, EvalTargetKind, EvalSummary } from "./types";
import { toVersionScore } from "./runner";

export interface StoredEvalRun {
  id: number;
  summary: EvalSummary;
}

export interface SaveEvalRunOptions {
  run: EvalRunResult;
  /** Saved evaluation definition that produced this run, when applicable. */
  evaluationId?: number;
  status?: "completed" | "failed";
  error?: string;
  startedAt?: Date;
  database?: AppDatabase;
}

/**
 * Persists a completed run, its per-case results, and the aggregate version
 * score in one transaction. The runtime queue never reads these tables.
 */
export async function saveEvalRun(
  options: SaveEvalRunOptions,
): Promise<StoredEvalRun> {
  const database = options.database ?? db;
  const { run } = options;

  return database.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(evalRuns)
      .values({
        evaluationId: options.evaluationId ?? null,
        dataset: run.dataset,
        targetKind: run.targetKind,
        targetKey: run.targetKey,
        targetVersion: run.targetVersion,
        generationModel: run.generationModel,
        judgeModel: run.judgeModel,
        metricProvider: run.metricProvider,
        status: options.status ?? "completed",
        summary: run.summary,
        error: options.error ?? null,
        ...(options.startedAt ? { startedAt: options.startedAt } : {}),
        finishedAt: new Date(),
      })
      .returning({ id: evalRuns.id });

    if (!inserted) throw new Error("failed to insert eval run");

    if (run.results.length > 0) {
      await tx.insert(evalCaseResults).values(
        run.results.map((result) => ({
          runId: inserted.id,
          caseId: result.caseId,
          caseName: result.caseName,
          passed: result.passed,
          metrics: result.metrics,
          actual: result.actual,
          expected: result.expected ?? null,
          error: result.error ?? null,
          latencyMs: result.actual.latencyMs ?? null,
        })),
      );
    }

    const score = toVersionScore(run);
    await tx.insert(evalVersionScores).values({
      targetKind: score.targetKind,
      targetKey: score.targetKey,
      targetVersion: score.targetVersion,
      dataset: score.dataset,
      metricProvider: score.metricProvider,
      judgeModel: run.judgeModel,
      generationModel: run.generationModel,
      runId: inserted.id,
      scores: score.scores,
      overallScore: score.overallScore,
      caseCount: score.caseCount,
      passedCount: score.passedCount,
    });

    return { id: inserted.id, summary: run.summary };
  });
}

/** Newest aggregate score for a specific target version. */
export async function getLatestVersionScore(input: {
  targetKind: EvalTargetKind;
  targetKey: string;
  targetVersion: number | null;
  dataset: string;
  database?: AppDatabase;
}) {
  const database = input.database ?? db;
  const versionCondition =
    input.targetVersion == null
      ? isNull(evalVersionScores.targetVersion)
      : eq(evalVersionScores.targetVersion, input.targetVersion);

  const [row] = await database
    .select()
    .from(evalVersionScores)
    .where(
      and(
        eq(evalVersionScores.targetKind, input.targetKind),
        eq(evalVersionScores.targetKey, input.targetKey),
        versionCondition,
        eq(evalVersionScores.dataset, input.dataset),
      ),
    )
    .orderBy(desc(evalVersionScores.createdAt), desc(evalVersionScores.id))
    .limit(1);

  return row ?? null;
}

/**
 * Newest score per version for a target. Used by the publish-decision query
 * and the candidate-vs-standard comparison.
 */
export async function listLatestVersionScores(input: {
  targetKind: EvalTargetKind;
  targetKey: string;
  dataset?: string;
  database?: AppDatabase;
}) {
  const database = input.database ?? db;
  const rows = await database
    .select()
    .from(evalVersionScores)
    .where(
      and(
        eq(evalVersionScores.targetKind, input.targetKind),
        eq(evalVersionScores.targetKey, input.targetKey),
        input.dataset
          ? eq(evalVersionScores.dataset, input.dataset)
          : undefined,
      ),
    )
    .orderBy(desc(evalVersionScores.createdAt), desc(evalVersionScores.id));

  const newest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const key = `${row.dataset}:${row.targetVersion ?? "none"}`;
    if (!newest.has(key)) newest.set(key, row);
  }

  return [...newest.values()].sort(
    (a, b) => (b.targetVersion ?? 0) - (a.targetVersion ?? 0),
  );
}
