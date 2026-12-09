import { builder } from "../../builder";
import { requireAdmin } from "../../auth";
import { Subflow } from "../subflow/subflow";
import {
  keepMyStandardFlow,
  publishStandardFlowFromSubflow,
  publishStandardFlowVersion,
  restoreStandardFlow,
  resetSubflowToStandard,
  syncStandardFlows,
} from "./service";
import {
  StandardFlowPublishResultRef,
  StandardFlowSyncResultRef,
} from "./types";

builder.mutationType({
  fields: (t) => ({
    /** Idempotent manual sync. Runs automatically on sign-up and startup. */
    syncStandardFlows: t.field({
      type: StandardFlowSyncResultRef,
      resolve: async (_root, _args, ctx) => {
        // The sync mutates the installation-wide library, not one user's copy.
        requireAdmin(ctx);
        return syncStandardFlows();
      },
    }),

    /**
     * Explicitly replace a seeded copy with the standard, even when it was
     * customized. This is the "reset to standard" action.
     */
    resetSubflowToStandard: t.field({
      type: Subflow,
      args: {
        subflowId: t.arg.int({ required: true }),
        version: t.arg.int(),
      },
      resolve: async (_root, { subflowId, version }, ctx) => {
        // There is one shared copy per standard, so resetting it affects every
        // user and is an administrative action.
        requireAdmin(ctx);
        return resetSubflowToStandard(subflowId, version ?? null);
      },
    }),

    /**
     * Keep the user's customized copy and suppress this exact standard update.
     * A future published version prompts again.
     */
    keepMyStandardFlow: t.field({
      type: Subflow,
      args: {
        subflowId: t.arg.int({ required: true }),
        version: t.arg.int(),
      },
      resolve: async (_root, { subflowId, version }, ctx) => {
        requireAdmin(ctx);
        return keepMyStandardFlow(subflowId, version ?? null);
      },
    }),

    /** Remove a deleted-standard tombstone and seed the flow again. */
    restoreStandardFlow: t.field({
      type: StandardFlowSyncResultRef,
      args: {
        sourceKey: t.arg.string({ required: true }),
      },
      resolve: async (_root, { sourceKey }, ctx) => {
        requireAdmin(ctx);
        return restoreStandardFlow(sourceKey);
      },
    }),

    /**
     * Administrator publish path. Publishing creates an immutable version and,
     * by default, safely applies it to the shared library copy unless it has
     * been customized.
     */
    publishStandardFlowVersion: t.field({
      type: StandardFlowPublishResultRef,
      args: {
        key: t.arg.string({ required: true }),
        name: t.arg.string(),
        description: t.arg.string(),
        kind: t.arg.string(),
        definition: t.arg({ type: "JSON", required: true }),
        inputMappings: t.arg({ type: "JSON" }),
        outputMappings: t.arg({ type: "JSON" }),
        maxDepth: t.arg.int(),
        notes: t.arg.string(),
        applyToUsers: t.arg.boolean(),
      },
      resolve: async (_root, args, ctx) => {
        const admin = requireAdmin(ctx);
        return publishStandardFlowVersion({
          key: args.key,
          name: args.name ?? null,
          description: args.description ?? null,
          kind: args.kind ?? null,
          definition: args.definition,
          inputMappings: args.inputMappings ?? undefined,
          outputMappings: args.outputMappings ?? undefined,
          maxDepth: args.maxDepth ?? null,
          notes: args.notes ?? null,
          publishedBy: admin.id,
          applyToUsers: args.applyToUsers ?? true,
        });
      },
    }),

    /** Publish the administrator's own subflow as a new standard version. */
    publishStandardFlowFromSubflow: t.field({
      type: StandardFlowPublishResultRef,
      args: {
        subflowId: t.arg.int({ required: true }),
        key: t.arg.string(),
        name: t.arg.string(),
        description: t.arg.string(),
        notes: t.arg.string(),
        applyToUsers: t.arg.boolean(),
      },
      resolve: async (_root, args, ctx) => {
        const admin = requireAdmin(ctx);
        return publishStandardFlowFromSubflow(admin.id, args.subflowId, {
          key: args.key ?? null,
          name: args.name ?? null,
          description: args.description ?? null,
          notes: args.notes ?? null,
          applyToUsers: args.applyToUsers ?? true,
        });
      },
    }),
  }),
});
