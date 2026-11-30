import { subflows } from "@repo/db";
import { builder } from "../../builder";
import { requireUserId } from "../../auth";
import { Subflow } from "./subflow";
import { getSubflow, getSubflows, loadSubflow } from "./subflow-service";
import { SubflowValidationError } from "./subflow-validation";

builder.queryType({
  fields: (t) => ({
    subflows: t.field({
      type: [Subflow],
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        return getSubflows(userId);
      },
    }),

    subflow: t.field({
      type: Subflow,
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        const result = await getSubflow(userId, id);
        if (!result) throw new SubflowValidationError(id);
        return result;
      },
    }),

    /**
     * Returns the tasks and decisions embedded in the subflow definition
     * so the frontend can preview the nested graph.
     */
    subflowDefinition: t.field({
      type: "JSON",
      nullable: true,
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        const result = await loadSubflow(userId, id);
        if (!result) throw new SubflowValidationError(id);
        return result.definition ?? null;
      },
    }),
  }),
});
