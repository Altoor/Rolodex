import { eq } from "drizzle-orm";
import { decisions } from "../../db";
import { builder, db } from "../builder";
import { GraphQLError } from "graphql/error";
import { DecisionType, SystemOnePrompt, SystemOneResponse } from "./ai";
import { setupQuestions } from "./ai-service";
import { isValidDecisionPremise } from "./decision-premise";
import { getOllamaClient, getOllamaKeepAlive } from "@repo/ai";
import { requireUserId } from "../auth";
import { syncResultBranchesForDecision } from "../task/task/task-result-branch-sync-db";

function assertPremise(value: string): void {
  if (!isValidDecisionPremise(value)) {
    throw new GraphQLError(
      "The decision premise must be one word, or at most two.",
      { extensions: { code: "BAD_USER_INPUT" } },
    );
  }
}

builder.mutationType({
  fields: (t) => ({
    createDecision: t.drizzleField({
      type: SystemOnePrompt,
      args: {
        name: t.arg.string({ required: true }),
        type: t.arg({ type: DecisionType, required: true }),
        decisionPremise: t.arg.string({ required: true }),
        instruction: t.arg.string({ required: true }),
        options: t.arg.stringList({ required: false }),
        optionDescriptions: t.arg.stringList({ required: false }),
      },
      resolve: async (
        _query,
        _root,
        {
          name,
          type,
          decisionPremise,
          instruction,
          options,
          optionDescriptions,
        },
        ctx,
      ) => {
        const author_id = requireUserId(ctx);
        assertPremise(decisionPremise);

        switch (type) {
          case "choice":
            if (!options) {
              throw new GraphQLError("missing options for choice", {
                extensions: { code: "BAD_USER_INPUT" },
              });
            }
            if (!optionDescriptions) {
              throw new GraphQLError("missing optionDescriptions for choice", {
                extensions: { code: "BAD_USER_INPUT" },
              });
            }
            break;
          case "score":
            if (!options) {
              throw new GraphQLError("missing options for score", {
                extensions: { code: "BAD_USER_INPUT" },
              });
            }

            break;
          default:
            break;
        }

        const decision = {
          name,
          type,
          decisionPremise,
          instruction,
          options,
          optionDescriptions,
          authorId: author_id,
        };
        const createdDecision = await db
          .insert(decisions)
          .values(decision)
          .returning();

        return createdDecision[0];
      },
    }),

    updateDecision: t.drizzleField({
      type: SystemOnePrompt,
      args: {
        id: t.arg.int({ required: true }),
        name: t.arg.string({ required: false }),
        type: t.arg({ type: DecisionType, required: false }),
        decisionPremise: t.arg.string({ required: false }),
        instruction: t.arg.string({ required: false }),
        options: t.arg.stringList({ required: false }),
        optionDescriptions: t.arg.stringList({ required: false }),
      },
      resolve: async (
        _query,
        _root,
        {
          id,
          name,
          type,
          decisionPremise,
          instruction,
          options,
          optionDescriptions,
        },
        ctx,
      ) => {
        const authorId = requireUserId(ctx);
        if (decisionPremise != null) assertPremise(decisionPremise);
        const decision = await db.query.decisions.findFirst({
          where: { id: id },
        });

        switch (type) {
          case "choice":
            if (!options) {
              throw new GraphQLError("missing options for choice", {
                extensions: { code: "BAD_USER_INPUT" },
              });
            }
            if (!optionDescriptions) {
              throw new GraphQLError("missing optionDescriptions for choice", {
                extensions: { code: "BAD_USER_INPUT" },
              });
            }
            break;
          case "score":
            if (!options) {
              throw new GraphQLError("missing options for score", {
                extensions: { code: "BAD_USER_INPUT" },
              });
            }

            break;
          default:
            break;
        }

        if (!decision) {
          throw new GraphQLError("no decision found");
        }

        const decisionDto = {
          name: name ?? decision.name,
          type: type ?? decision.type,
          decisionPremise: decisionPremise ?? decision.decisionPremise,
          instruction: instruction ?? decision.instruction,
          options: options ?? decision.options,
          optionDescriptions: optionDescriptions ?? decision.optionDescriptions,
          authorId: decision.authorId,
        };

        const updatedDecision = await db
          .update(decisions)
          .set(decisionDto)
          .where(eq(decisions.id, id))
          .returning();

        const updated = updatedDecision[0];

        // Keep every referencing decision task's result branches in step with
        // the edited outputs. Unchanged definitions are a no-op.
        if (updated) {
          const outputsChanged =
            updated.type !== decision.type ||
            JSON.stringify(updated.options) !== JSON.stringify(decision.options);

          if (outputsChanged) {
            await syncResultBranchesForDecision(id);
          }
        }

        return updated;
      },
    }),

    runDecision: t.field({
      type: SystemOneResponse,
      args: {
        id: t.arg.int({ required: true }),
        state: t.arg.string({ required: true }),
      },
      resolve: async (_query, { id, state }, ctx) => {
        const decision = await db.query.decisions.findFirst({
          where: { id: id },
        });

        if (!decision) {
          throw new GraphQLError("no decision found");
        }

        const questions = setupQuestions([
          {
            type: decision.type,
            instruction: decision.instruction,
            decisionPremise: decision.decisionPremise,
            options: decision.options ?? undefined,
            optionDescriptions: decision.optionDescriptions ?? undefined,
          },
        ]);

        const keepAlive = await getOllamaKeepAlive();
        const response = await (
          await getOllamaClient()
        ).systemone({
          model: "tev1:4b",
          state,
          questions,
          ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
        });
        return response;
      },
    }),

    deleteDecision: t.field({
      type: "String",
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        const authorId = requireUserId(ctx);
        const decision = await db.query.decisions.findFirst({
          where: { id: id },
        });

        if (!decision) {
          throw new GraphQLError("no decision found");
        }

        await db.delete(decisions).where(eq(decisions.id, id));

        return "successfully deleted decision";
      },
    }),
  }),
});
