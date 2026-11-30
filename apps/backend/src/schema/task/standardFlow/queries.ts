import { builder } from "../../builder";
import { requireUserId } from "../../auth";
import {
  getCatalogFlows,
  getCatalogVersions,
  getStandardFlowReview,
  getStandardFlowUpdates,
} from "./service";
import {
  StandardFlowRef,
  StandardFlowReviewRef,
  StandardFlowUpdateRef,
  StandardFlowVersionRef,
} from "./types";

builder.queryType({
  fields: (t) => ({
    /** Installation-wide standard flow catalog, newest version included. */
    standardFlows: t.field({
      type: [StandardFlowRef],
      resolve: async (_root, _args, ctx) => {
        requireUserId(ctx);
        return getCatalogFlows();
      },
    }),

    standardFlowVersions: t.field({
      type: [StandardFlowVersionRef],
      args: {
        key: t.arg.string({ required: true }),
      },
      resolve: async (_root, { key }, ctx) => {
        requireUserId(ctx);
        return getCatalogVersions(key);
      },
    }),

    /** Seeded copies that have a newer standard, including customized ones. */
    standardFlowUpdates: t.field({
      type: [StandardFlowUpdateRef],
      resolve: async (_root, _args, ctx) => {
        const userId = requireUserId(ctx);
        return getStandardFlowUpdates(userId);
      },
    }),

    standardFlowReview: t.field({
      type: StandardFlowReviewRef,
      args: {
        subflowId: t.arg.int({ required: true }),
        version: t.arg.int(),
      },
      resolve: async (_root, { subflowId, version }, ctx) => {
        const userId = requireUserId(ctx);
        return getStandardFlowReview(userId, subflowId, version ?? null);
      },
    }),
  }),
});
