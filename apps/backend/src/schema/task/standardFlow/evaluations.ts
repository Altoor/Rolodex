import type { evalVersionScores } from "@repo/db";
import { listLatestVersionScores } from "@repo/evaluation";
import { builder } from "../../builder";
import { requireUserId } from "../../auth";

type EvaluationScoreRow = typeof evalVersionScores.$inferSelect;

/**
 * Read-only view of the newest offline score for each standard-flow version.
 * The publish UI can require that a candidate has an evaluation at least as
 * good as the current standard before promoting it. Nothing on the runtime
 * queue path reads this.
 */
export const StandardFlowEvaluationRef = builder
  .objectRef<EvaluationScoreRow>("StandardFlowEvaluation")
  .implement({
    fields: (t) => ({
      id: t.exposeInt("id"),
      targetVersion: t.exposeInt("targetVersion", { nullable: true }),
      dataset: t.exposeString("dataset"),
      metricProvider: t.exposeString("metricProvider"),
      judgeModel: t.exposeString("judgeModel"),
      generationModel: t.exposeString("generationModel"),
      runId: t.exposeInt("runId", { nullable: true }),
      scores: t.field({
        type: "JSON",
        nullable: false,
        resolve: (row) => row.scores ?? {},
      }),
      overallScore: t.exposeFloat("overallScore"),
      caseCount: t.exposeInt("caseCount"),
      passedCount: t.exposeInt("passedCount"),
      createdAt: t.expose("createdAt", { type: "DateTime" }),
    }),
  });

builder.queryType({
  fields: (t) => ({
    /**
     * Latest per-version evaluation scores for one catalog flow. Pass a
     * dataset name to compare like-for-like; omit it to return every dataset.
     */
    standardFlowEvaluations: t.field({
      type: [StandardFlowEvaluationRef],
      args: {
        key: t.arg.string({ required: true }),
        dataset: t.arg.string(),
      },
      resolve: async (_root, { key, dataset }, ctx) => {
        requireUserId(ctx);
        return listLatestVersionScores({
          targetKind: "flow",
          targetKey: key,
          dataset: dataset ?? undefined,
        });
      },
    }),
  }),
});
