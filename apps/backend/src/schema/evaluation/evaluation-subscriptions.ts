import { GraphQLError } from "graphql/error";
import { builder } from "../builder";
import { SubflowBuildEventRef } from "./evaluation";
import {
  getOwnedBuildJob,
  subscribeToBuildEvents,
} from "./subflow-build-jobs";

builder.subscriptionType({
  fields: (t) => ({
    /**
     * Replays every buffered attempt event, then streams new ones. The stream
     * stays open while the job is awaiting continuation, so granting more
     * attempts continues the same trace.
     */
    subflowBuildEvent: t.field({
      type: SubflowBuildEventRef,
      args: { jobId: t.arg.string({ required: true }) },
      subscribe: async function* (_query, { jobId }, ctx) {
        const user = (ctx as any).user;
        if (!user) {
          throw new GraphQLError("Not logged in", {
            extensions: { code: "UNAUTHENTICATED" },
          });
        }
        if (!getOwnedBuildJob(jobId, user.id)) {
          throw new GraphQLError("build not found", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        yield* subscribeToBuildEvents(jobId, user.id);
      },
      resolve: (event) => event,
    }),
  }),
});
