import { builder } from "../builder";
import { requireUserId } from "../auth";
import {
  getEvaluation,
  getEvaluationRun,
  getEvaluationStats,
  listEvaluationFiles,
  listEvaluationRuns,
  listEvaluationTargets,
  listEvaluations,
} from "./evaluation-service";
import {
  EvaluationFileRef,
  EvaluationRef,
  EvaluationRunRef,
  EvaluationStatsRef,
  EvaluationTargetRef,
} from "./evaluation";

builder.queryType({
  fields: (t) => ({
    /** Saved evaluations owned by the caller. */
    evaluations: t.field({
      type: [EvaluationRef],
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        return listEvaluations(userId);
      },
    }),

    evaluation: t.field({
      type: EvaluationRef,
      nullable: true,
      args: { id: t.arg.int({ required: true }) },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        return getEvaluation(userId, id);
      },
    }),

    /** Targets are existing rows only; the page never creates one to test. */
    evaluationTargets: t.field({
      type: [EvaluationTargetRef],
      resolve: async (_root, _args, ctx) => {
        requireUserId(ctx);
        return listEvaluationTargets();
      },
    }),

    evaluationFiles: t.field({
      type: [EvaluationFileRef],
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        return listEvaluationFiles(userId);
      },
    }),

    evaluationStats: t.field({
      type: EvaluationStatsRef,
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        return getEvaluationStats(userId);
      },
    }),

    evaluationRuns: t.field({
      type: [EvaluationRunRef],
      args: {
        evaluationId: t.arg.int({ required: true }),
        limit: t.arg.int(),
      },
      resolve: async (_root, { evaluationId, limit }, ctx) => {
        const userId = requireUserId(ctx);
        return listEvaluationRuns(userId, evaluationId, limit ?? 20);
      },
    }),

    evaluationRun: t.field({
      type: EvaluationRunRef,
      nullable: true,
      args: { id: t.arg.int({ required: true }) },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        return getEvaluationRun(userId, id);
      },
    }),
  }),
});
