import { builder } from "../builder";
import { requireUserId } from "../auth";
import {
  createEvaluation,
  createEvaluationAttachment,
  deleteEvaluation,
  deleteEvaluationAttachment,
  getEvaluation,
  listEvaluations,
  setEvaluationAutoRun,
  updateEvaluation,
  type EvaluationInput,
} from "./evaluation-service";
import { executeEvaluation, type EvaluationRunMode } from "./evaluation-runner";
import {
  buildSubflowFromDescription,
  continueSubflowBuildJob,
  saveGeneratedSubflow,
  startSubflowBuildJob,
  type BuildSubflowInput,
} from "./subflow-builder";
import { Subflow } from "../task/subflow/subflow";
import {
  EvaluationAttachmentRef,
  EvaluationBatchRunRef,
  EvaluationRef,
  EvaluationRunRef,
  SubflowBuildJobRef,
  SubflowBuildResultRef,
} from "./evaluation";

function parseMode(value: string | null | undefined): EvaluationRunMode {
  return value === "offline" ? "offline" : "live";
}

builder.mutationType({
  fields: (t) => ({
    createEvaluation: t.field({
      type: EvaluationRef,
      args: {
        name: t.arg.string({ required: true }),
        description: t.arg.string(),
        targetKind: t.arg.string({ required: true }),
        targetKey: t.arg.string({ required: true }),
        targetName: t.arg.string(),
        targetVersion: t.arg.int(),
        state: t.arg.string(),
        toolConfig: t.arg({ type: "JSON" }),
        fileIds: t.arg.intList(),
        todos: t.arg({ type: "JSON" }),
        expected: t.arg({ type: "JSON" }),
        generationModel: t.arg.string(),
        decisionModel: t.arg.string(),
        judgeModel: t.arg.string(),
        passThreshold: t.arg.float(),
        autoRunEnabled: t.arg.boolean(),
        autoRunFrequency: t.arg.string(),
        autoRunHour: t.arg.int(),
        autoRunWeekday: t.arg.int(),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        return createEvaluation(userId, args as EvaluationInput);
      },
    }),

    updateEvaluation: t.field({
      type: EvaluationRef,
      args: {
        id: t.arg.int({ required: true }),
        name: t.arg.string({ required: true }),
        description: t.arg.string(),
        targetKind: t.arg.string({ required: true }),
        targetKey: t.arg.string({ required: true }),
        targetName: t.arg.string(),
        targetVersion: t.arg.int(),
        state: t.arg.string(),
        toolConfig: t.arg({ type: "JSON" }),
        fileIds: t.arg.intList(),
        todos: t.arg({ type: "JSON" }),
        expected: t.arg({ type: "JSON" }),
        generationModel: t.arg.string(),
        decisionModel: t.arg.string(),
        judgeModel: t.arg.string(),
        passThreshold: t.arg.float(),
        autoRunEnabled: t.arg.boolean(),
        autoRunFrequency: t.arg.string(),
        autoRunHour: t.arg.int(),
        autoRunWeekday: t.arg.int(),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        return updateEvaluation(userId, args.id, args as EvaluationInput);
      },
    }),

    deleteEvaluation: t.field({
      type: "Boolean",
      args: { id: t.arg.int({ required: true }) },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        return deleteEvaluation(userId, id);
      },
    }),

    createEvaluationAttachment: t.field({
      type: EvaluationAttachmentRef,
      args: {
        evaluationId: t.arg.int({ required: true }),
        name: t.arg.string({ required: true }),
        content: t.arg.string({ required: true }),
        contentType: t.arg.string(),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        return createEvaluationAttachment(userId, args.evaluationId, {
          name: args.name,
          content: args.content,
          contentType: args.contentType,
        });
      },
    }),

    deleteEvaluationAttachment: t.field({
      type: "Boolean",
      args: { id: t.arg.int({ required: true }) },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        return deleteEvaluationAttachment(userId, id);
      },
    }),

    setEvaluationAutoRun: t.field({
      type: EvaluationRef,
      args: {
        id: t.arg.int({ required: true }),
        enabled: t.arg.boolean({ required: true }),
        frequency: t.arg.string(),
        hour: t.arg.int(),
        weekday: t.arg.int(),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        return setEvaluationAutoRun(userId, args.id, {
          enabled: args.enabled,
          frequency: args.frequency,
          hour: args.hour,
          weekday: args.weekday,
        });
      },
    }),

    /** Runs one saved evaluation in the isolated simulator (never the queue). */
    runEvaluation: t.field({
      type: EvaluationRunRef,
      args: {
        id: t.arg.int({ required: true }),
        mode: t.arg.string(),
      },
      resolve: async (_root, { id, mode }, ctx) => {
        const userId = requireUserId(ctx);
        const evaluation = await getEvaluation(userId, id);
        if (!evaluation) throw new Error("evaluation not found");
        return executeEvaluation(evaluation, parseMode(mode));
      },
    }),

    /**
     * Runs every evaluation the caller owns. Individual failures are returned
     * in `errors` so one bad target cannot hide the other results.
     */
    runAllEvaluations: t.field({
      type: EvaluationBatchRunRef,
      args: { mode: t.arg.string() },
      resolve: async (_root, { mode }, ctx) => {
        const userId = requireUserId(ctx);
        const rows = await listEvaluations(userId);
        const runs = [];
        const errors: string[] = [];

        for (const evaluation of rows) {
          try {
            runs.push(await executeEvaluation(evaluation, parseMode(mode)));
          } catch (err) {
            errors.push(
              `${evaluation.name}: ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }

        return { runs, errors };
      },
    }),

    /**
     * Starts a background build with up to five attempts. Progress is
     * streamed through the `subflowBuildEvent` subscription, so the client can
     * follow each attempt live without holding a request open.
     */
    startSubflowBuild: t.field({
      type: SubflowBuildJobRef,
      args: {
        description: t.arg.string({ required: true }),
        exampleInput: t.arg.string(),
        generationModel: t.arg.string(),
        decisionModel: t.arg.string(),
        judgeModel: t.arg.string(),
        passThreshold: t.arg.float(),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        return startSubflowBuildJob(userId, args as BuildSubflowInput);
      },
    }),

    /**
     * Grants five more attempts to an exhausted build and resumes it. The
     * same subscription keeps streaming because the job id stays the same.
     */
    continueSubflowBuild: t.field({
      type: SubflowBuildJobRef,
      args: {
        jobId: t.arg.string({ required: true }),
        extraAttempts: t.arg.int(),
      },
      resolve: async (_root, { jobId, extraAttempts }, ctx) => {
        const userId = requireUserId(ctx);
        return continueSubflowBuildJob(userId, jobId, extraAttempts);
      },
    }),

    /**
     * Synchronous variant of `startSubflowBuild`. It waits for the whole loop
     * and returns the final result; kept for API clients and tests.
     */
    buildSubflowFromDescription: t.field({
      type: SubflowBuildResultRef,
      args: {
        description: t.arg.string({ required: true }),
        exampleInput: t.arg.string(),
        generationModel: t.arg.string(),
        decisionModel: t.arg.string(),
        judgeModel: t.arg.string(),
        passThreshold: t.arg.float(),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        return buildSubflowFromDescription(userId, args as BuildSubflowInput);
      },
    }),

    /** Persists a previously tested build as a loose library subflow. */
    saveGeneratedSubflow: t.field({
      type: Subflow,
      args: {
        name: t.arg.string({ required: true }),
        key: t.arg.string(),
        description: t.arg.string(),
        definition: t.arg({ type: "JSON", required: true }),
      },
      resolve: async (_root, args, ctx) => {
        const userId = requireUserId(ctx);
        const saved = await saveGeneratedSubflow(userId, args);
        return saved;
      },
    }),
  }),
});
