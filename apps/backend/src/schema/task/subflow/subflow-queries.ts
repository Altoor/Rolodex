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
        // Authentication is still required; the library itself is shared.
        requireUserId(ctx);
        return getSubflows();
      },
    }),

    subflow: t.field({
      type: Subflow,
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        requireUserId(ctx);
        const result = await getSubflow(id);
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
        requireUserId(ctx);
        const result = await loadSubflow(id);
        if (!result) throw new SubflowValidationError(id);
        return result.definition ?? null;
      },
    }),
  }),
});
