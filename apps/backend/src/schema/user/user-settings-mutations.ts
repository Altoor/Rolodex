import { GraphQLError } from "graphql";
import { builder } from "../builder";
import { UserSettings } from "./user-settings";
import { updateUserSettings as updateSettings } from "./user-settings-service";

builder.mutationType({
  fields: (t) => ({
    updateUserSettings: t.field({
      type: UserSettings,
      args: {
        defaultTaskId: t.arg.int(),
        autoImprovement: t.arg.boolean(),
        defaultModelName: t.arg.string(),
        defaultDecisionModelName: t.arg.string(),
        defaultVisionModelName: t.arg.string(),
        defaultOcrModelName: t.arg.string(),
      },
      resolve: async (_root, args, ctx) => {
        const user = (ctx as any).user;

        if (!user?.id) {
          throw new GraphQLError("Not logged in", {
            extensions: { code: "UNAUTHENTICATED" },
          });
        }

        return updateSettings(user.id, {
          defaultTaskId: args.defaultTaskId,
          autoImprovement: args.autoImprovement ?? undefined,
          defaultModelName: args.defaultModelName,
          defaultDecisionModelName: args.defaultDecisionModelName,
          defaultVisionModelName: args.defaultVisionModelName,
          defaultOcrModelName: args.defaultOcrModelName,
        });
      },
    }),
  }),
});
