import { builder } from "../builder";
import {
  getRunById,
  listEvaluationAttachmentSummaries,
  listEvaluationRunCases,
  type EvalCaseResultRow,
  type EvalRunRow,
  type EvaluationAttachmentSummary,
  type EvaluationFileOption,
  type EvaluationRow,
  type EvaluationStats,
  type EvaluationTargetOption,
} from "./evaluation-service";
import type { SubflowBuildResult } from "./subflow-builder";

export const EvaluationAutoRunFrequency = builder.enumType(
  "EvaluationAutoRunFrequency",
  {
    values: ["hourly", "daily", "weekly"] as const,
  },
);

export const EvaluationTargetKind = builder.enumType("EvaluationTargetKind", {
  values: ["prompt", "decision", "flow"] as const,
});

export const EvaluationTargetRef = builder
  .objectRef<EvaluationTargetOption>("EvaluationTarget")
  .implement({
    description:
      "An existing prompt task, decision, or standard flow that can be evaluated.",
    fields: (t) => ({
      targetKind: t.exposeString("targetKind"),
      key: t.exposeString("key"),
      name: t.exposeString("name"),
      description: t.exposeString("description"),
      targetVersion: t.exposeInt("targetVersion", { nullable: true }),
      options: t.exposeStringList("options", { nullable: true }),
    }),
  });

export const EvaluationFileRef = builder
  .objectRef<EvaluationFileOption>("EvaluationFile")
  .implement({
    description: "A readable file entry that an evaluation can add to state.",
    fields: (t) => ({
      id: t.exposeInt("id"),
      name: t.exposeString("name"),
      path: t.exposeString("path"),
      fileType: t.exposeString("fileType", { nullable: true }),
    }),
  });

export const EvaluationCaseResultRef = builder
  .objectRef<EvalCaseResultRow>("EvaluationCaseResult")
  .implement({
    fields: (t) => ({
      id: t.exposeInt("id"),
      runId: t.exposeInt("runId"),
      caseId: t.exposeString("caseId"),
      caseName: t.exposeString("caseName"),
      passed: t.exposeBoolean("passed"),
      metrics: t.field({
        type: "JSON",
        nullable: false,
        resolve: (row) => row.metrics ?? [],
      }),
      actual: t.field({
        type: "JSON",
        nullable: true,
        resolve: (row) => row.actual ?? null,
      }),
      expected: t.field({
        type: "JSON",
        nullable: true,
        resolve: (row) => row.expected ?? null,
      }),
      error: t.exposeString("error", { nullable: true }),
      latencyMs: t.exposeInt("latencyMs", { nullable: true }),
      createdAt: t.expose("createdAt", { type: "DateTime" }),
    }),
  });

export const EvaluationRunRef = builder
  .objectRef<EvalRunRow>("EvaluationRun")
  .implement({
    fields: (t) => ({
      id: t.exposeInt("id"),
      evaluationId: t.exposeInt("evaluationId", { nullable: true }),
      dataset: t.exposeString("dataset"),
      targetKind: t.exposeString("targetKind"),
      targetKey: t.exposeString("targetKey"),
      targetVersion: t.exposeInt("targetVersion", { nullable: true }),
      generationModel: t.exposeString("generationModel"),
      judgeModel: t.exposeString("judgeModel"),
      metricProvider: t.exposeString("metricProvider"),
      status: t.exposeString("status"),
      summary: t.field({
        type: "JSON",
        nullable: true,
        resolve: (row) => row.summary ?? null,
      }),
      error: t.exposeString("error", { nullable: true }),
      startedAt: t.expose("startedAt", { type: "DateTime" }),
      finishedAt: t.expose("finishedAt", { type: "DateTime", nullable: true }),
      cases: t.field({
        type: [EvaluationCaseResultRef],
        resolve: (row) => listEvaluationRunCases(row.id),
      }),
    }),
  });

export const EvaluationAttachmentRef = builder
  .objectRef<EvaluationAttachmentSummary>("EvaluationAttachment")
  .implement({
    description:
      "A text file stored with one evaluation instead of the shared Files tree.",
    fields: (t) => ({
      id: t.exposeInt("id"),
      name: t.exposeString("name"),
      contentType: t.exposeString("contentType"),
      size: t.exposeInt("size"),
      createdAt: t.expose("createdAt", { type: "DateTime" }),
    }),
  });

export const EvaluationRef = builder
  .objectRef<EvaluationRow>("Evaluation")
  .implement({
    description:
      "A saved evaluation of an existing prompt task, decision, or standard flow.",
    fields: (t) => ({
      id: t.exposeInt("id"),
      name: t.exposeString("name"),
      description: t.exposeString("description"),
      targetKind: t.exposeString("targetKind"),
      targetKey: t.exposeString("targetKey"),
      targetName: t.exposeString("targetName"),
      targetVersion: t.exposeInt("targetVersion", { nullable: true }),
      state: t.exposeString("state"),
      toolConfig: t.field({
        type: "JSON",
        nullable: true,
        resolve: (row) => row.toolConfig ?? null,
      }),
      fileIds: t.exposeIntList("fileIds"),
      todos: t.field({
        type: "JSON",
        nullable: false,
        resolve: (row) => row.todos ?? [],
      }),
      attachments: t.field({
        type: [EvaluationAttachmentRef],
        resolve: (row) => listEvaluationAttachmentSummaries(row.id),
      }),
      expected: t.field({
        type: "JSON",
        nullable: false,
        resolve: (row) => row.expected ?? {},
      }),
      generationModel: t.exposeString("generationModel"),
      decisionModel: t.exposeString("decisionModel"),
      judgeModel: t.exposeString("judgeModel"),
      passThreshold: t.exposeFloat("passThreshold"),
      autoRunEnabled: t.exposeBoolean("autoRunEnabled"),
      autoRunFrequency: t.exposeString("autoRunFrequency"),
      autoRunHour: t.exposeInt("autoRunHour"),
      autoRunWeekday: t.exposeInt("autoRunWeekday"),
      autoRunNextAt: t.expose("autoRunNextAt", {
        type: "DateTime",
        nullable: true,
      }),
      lastRunId: t.exposeInt("lastRunId", { nullable: true }),
      lastRunAt: t.expose("lastRunAt", { type: "DateTime", nullable: true }),
      lastRun: t.field({
        type: EvaluationRunRef,
        nullable: true,
        resolve: (row) => (row.lastRunId ? getRunById(row.lastRunId) : null),
      }),
      createdAt: t.expose("createdAt", { type: "DateTime" }),
      updatedAt: t.expose("updatedAt", { type: "DateTime" }),
    }),
  });

export const EvaluationStatsRef = builder
  .objectRef<EvaluationStats>("EvaluationStats")
  .implement({
    fields: (t) => ({
      totalEvaluations: t.exposeInt("totalEvaluations"),
      scheduledEvaluations: t.exposeInt("scheduledEvaluations"),
      totalRuns: t.exposeInt("totalRuns"),
      completedRuns: t.exposeInt("completedRuns"),
      failedRuns: t.exposeInt("failedRuns"),
      passRate: t.exposeFloat("passRate"),
      averageScore: t.exposeFloat("averageScore"),
      lastRunAt: t.expose("lastRunAt", { type: "DateTime", nullable: true }),
      recentRuns: t.field({
        type: [EvaluationRunRef],
        resolve: (stats) => stats.recentRuns,
      }),
    }),
  });

export interface EvaluationBatchRun {
  runs: EvalRunRow[];
  errors: string[];
}

export const EvaluationBatchRunRef = builder
  .objectRef<EvaluationBatchRun>("EvaluationBatchRun")
  .implement({
    fields: (t) => ({
      runs: t.field({
        type: [EvaluationRunRef],
        resolve: (batch) => batch.runs,
      }),
      errors: t.exposeStringList("errors"),
    }),
  });

/**
 * The outcome of an AI-authored subflow: the generated definition, the test
 * case it was scored against, and the simulator's trace. The client shows
 * this before the user decides to save it to the subflow library.
 */
export const SubflowBuildResultRef = builder
  .objectRef<SubflowBuildResult>("SubflowBuildResult")
  .implement({
    fields: (t) => ({
      name: t.exposeString("name"),
      key: t.exposeString("key"),
      description: t.exposeString("description"),
      definition: t.field({
        type: "JSON",
        resolve: (result) => result.definition,
      }),
      testInput: t.exposeString("testInput"),
      expected: t.field({
        type: "JSON",
        resolve: (result) => result.expected,
      }),
      passed: t.exposeBoolean("passed"),
      score: t.exposeFloat("score"),
      output: t.exposeString("output"),
      toolCalls: t.exposeStringList("toolCalls"),
      steps: t.field({
        type: "JSON",
        resolve: (result) => result.steps,
      }),
      metrics: t.field({
        type: "JSON",
        resolve: (result) => result.metrics,
      }),
      warnings: t.exposeStringList("warnings"),
      error: t.exposeString("error", { nullable: true }),
      generationModel: t.exposeString("generationModel"),
      decisionModel: t.exposeString("decisionModel"),
      judgeModel: t.exposeString("judgeModel"),
    }),
  });
