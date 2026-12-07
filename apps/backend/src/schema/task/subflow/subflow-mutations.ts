import { eq } from "drizzle-orm";
import { db, subflows } from "@repo/db";
import { GraphQLError } from "graphql";
import { builder } from "../../builder";
import { requireAdmin, requireUserId } from "../../auth";
import { Subflow } from "./subflow";
import {
  cloneSubflow,
  createSubflow,
  deleteSubflow,
  dissolveSubflow,
  updateSubflow,
  validateSubflowDefinition,
} from "./subflow-service";
import type { CreateSubflowInput, UpdateSubflowInput } from "./subflow-service";
import { exportSubflowFile, importSubflowFile } from "./subflow-transfer";

builder.mutationType({
  fields: (t) => ({
    createSubflow: t.drizzleField({
      type: Subflow,
      args: {
        key: t.arg.string({ required: true }),
        name: t.arg.string({ required: true }),
        definition: t.arg({ type: "JSON", required: true }),
        inputMappings: t.arg({ type: "JSON" }),
        outputMappings: t.arg({ type: "JSON" }),
        maxDepth: t.arg.int(),
      },
      resolve: async (_query, _root, args, ctx) => {
        const userId = requireUserId(ctx);
        const input: CreateSubflowInput = {
          key: args.key,
          name: args.name,
          definition: args.definition,
          inputMappings: args.inputMappings ?? undefined,
          outputMappings: args.outputMappings ?? undefined,
          maxDepth: args.maxDepth ?? undefined,
        };
        // Mirror the update path: a definition whose links point at ids that
        // are not members would import a broken template.
        const warnings = validateSubflowDefinition(input.definition);
        if (warnings.some((w) => w.includes("unknown task id"))) {
          throw new GraphQLError(warnings.join("\n"), {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        return createSubflow(userId, input);
      },
    }),

    updateSubflow: t.drizzleField({
      type: Subflow,
      args: {
        id: t.arg.int({ required: true }),
        name: t.arg.string(),
        definition: t.arg({ type: "JSON" }),
        inputMappings: t.arg({ type: "JSON" }),
        outputMappings: t.arg({ type: "JSON" }),
        maxDepth: t.arg.int(),
        key: t.arg.string(),
      },
      resolve: async (_query, _root, args, ctx) => {
        requireUserId(ctx);
        const input: UpdateSubflowInput = {
          id: args.id,
          name: args.name ?? undefined,
          definition: args.definition ?? undefined,
          inputMappings: args.inputMappings ?? undefined,
          outputMappings: args.outputMappings ?? undefined,
          maxDepth: args.maxDepth ?? undefined,
          key: args.key ?? undefined,
        };
        // Validate definition if provided
        if (input.definition != null) {
          const warnings = validateSubflowDefinition(input.definition);
          if (warnings.some((w) => w.includes("unknown task id"))) {
            throw new GraphQLError(warnings.join("\n"), {
              extensions: { code: "BAD_USER_INPUT" },
            });
          }
        }
        return updateSubflow(input);
      },
    }),

    deleteSubflow: t.field({
      type: "String",
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        // A seeded standard is shared by the whole install, so removing it is
        // an administrative decision.
        const [row] = await db
          .select({ sourceKey: subflows.sourceKey })
          .from(subflows)
          .where(eq(subflows.id, id))
          .limit(1);
        if (row?.sourceKey) requireAdmin(ctx);
        return deleteSubflow(id, userId);
      },
    }),

    /** Removes the container but leaves its member tasks on the parent flow. */
    dissolveSubflow: t.field({
      type: "String",
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        const [row] = await db
          .select({ sourceKey: subflows.sourceKey })
          .from(subflows)
          .where(eq(subflows.id, id))
          .limit(1);
        if (row?.sourceKey) requireAdmin(ctx);
        return dissolveSubflow(id, userId);
      },
    }),

    cloneSubflow: t.drizzleField({
      type: Subflow,
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_query, _root, args, ctx) => {
        const userId = requireUserId(ctx);
        return cloneSubflow(userId, args.id);
      },
    }),

    /** Exports a subflow (including nested tasks) as a JSON structure. */
    exportSubflow: t.field({
      type: "JSON",
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        requireUserId(ctx);
        return exportSubflowFile(id);
      },
    }),

    /**
     * Imports a subflow file. Creates a new subflow row with nested tasks.
     * The `file` argument is a JSON object (parsed from multipart).
     */
    importSubflow: t.field({
      type: Subflow,
      args: {
        file: t.arg({ type: "JSON", required: true }),
      },
      resolve: async (_root, { file }, ctx) => {
        const userId = requireUserId(ctx);
        const result = await importSubflowFile(userId, file);
        const [subflow] = await db
          .select()
          .from(subflows)
          .where(eq(subflows.id, result.subflowId))
          .limit(1);
        if (!subflow) {
          throw new GraphQLError("Imported subflow not found", {
            extensions: { code: "INTERNAL_SERVER_ERROR" },
          });
        }
        return subflow;
      },
    }),
  }),
});
