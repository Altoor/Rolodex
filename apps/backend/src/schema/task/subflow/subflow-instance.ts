import { builder } from "../../builder";
import { requireUserId } from "../../auth";
import { Subflow } from "./subflow";
import {
  createSubflowInstance,
  deleteSubflowInstance,
  forkSubflow,
  getSubflowInstances,
  updateSubflowInstance,
} from "./subflow-instance-service";
import { createStandardSubflowInstance } from "../standardFlow/service";

export const SubflowInstance = builder.drizzleObject("subflowInstances", {
  name: "SubflowInstance",
  fields: (t) => ({
    id: t.exposeInt("id"),
    subflowId: t.exposeInt("subflowId"),
    name: t.exposeString("name"),
    positionX: t.exposeFloat("positionX"),
    positionY: t.exposeFloat("positionY"),
    entryTaskId: t.exposeInt("entryTaskId"),
    entryTemplateTaskId: t.exposeInt("entryTemplateTaskId"),
    exits: t.field({
      type: "JSON",
      resolve: (parent) => parent.exits ?? [],
    }),
    createdAt: t.expose("createdAt", { type: "DateTime" }),
    updatedAt: t.expose("updatedAt", { type: "DateTime" }),
  }),
});

builder.queryType({
  fields: (t) => ({
    subflowInstances: t.field({
      type: [SubflowInstance],
      resolve: async (_root, _args, ctx) => {
        requireUserId(ctx);
        return getSubflowInstances();
      },
    }),
  }),
});

builder.mutationType({
  fields: (t) => ({
    createSubflowInstance: t.drizzleField({
      type: SubflowInstance,
      args: {
        subflowId: t.arg.int({ required: true }),
        name: t.arg.string(),
        positionX: t.arg.float(),
        positionY: t.arg.float(),
      },
      resolve: async (_query, _root, args, ctx) => {
        requireUserId(ctx);
        return createSubflowInstance(args.subflowId, {
          name: args.name ?? null,
          positionX: args.positionX ?? undefined,
          positionY: args.positionY ?? undefined,
        });
      },
    }),

    /** Places a catalog standard, restoring it first if it was deleted. */
    createStandardSubflowInstance: t.drizzleField({
      type: SubflowInstance,
      args: {
        sourceKey: t.arg.string({ required: true }),
        name: t.arg.string(),
        positionX: t.arg.float(),
        positionY: t.arg.float(),
      },
      resolve: async (_query, _root, args, ctx) => {
        requireUserId(ctx);
        return createStandardSubflowInstance(args.sourceKey, {
          name: args.name ?? null,
          positionX: args.positionX ?? undefined,
          positionY: args.positionY ?? undefined,
        });
      },
    }),

    deleteSubflowInstance: t.field({
      type: "String",
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_root, { id }, ctx) => {
        requireUserId(ctx);
        return deleteSubflowInstance(id);
      },
    }),

    /** Moves or renames one placement (template content is untouched). */
    updateSubflowInstance: t.drizzleField({
      type: SubflowInstance,
      args: {
        id: t.arg.int({ required: true }),
        name: t.arg.string(),
        positionX: t.arg.float(),
        positionY: t.arg.float(),
      },
      resolve: async (_query, _root, args, ctx) => {
        requireUserId(ctx);
        return updateSubflowInstance(args.id, {
          name: args.name ?? null,
          positionX: args.positionX ?? undefined,
          positionY: args.positionY ?? undefined,
        });
      },
    }),

    /** Forks the template into an independent copy with its own task rows. */
    forkSubflow: t.drizzleField({
      type: Subflow,
      args: {
        id: t.arg.int({ required: true }),
        name: t.arg.string(),
      },
      resolve: async (_query, _root, args, ctx) => {
        const userId = requireUserId(ctx);
        return forkSubflow(userId, args.id, args.name ?? null);
      },
    }),
  }),
});
