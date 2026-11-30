import { builder } from "../../builder";

export const Subflow = builder.drizzleObject("subflows", {
  name: "Subflow",
  fields: (t) => ({
    id: t.exposeInt("id"),
    ownerId: t.exposeInt("ownerId"),
    key: t.exposeString("key"),
    name: t.exposeString("name"),
    version: t.exposeInt("version"),
    definition: t.field({
      type: "JSON",
      resolve: (parent) => parent.definition ?? null,
    }),
    inputMappings: t.field({
      type: "JSON",
      nullable: true,
      resolve: (parent) => parent.inputMappings ?? null,
    }),
    outputMappings: t.field({
      type: "JSON",
      nullable: true,
      resolve: (parent) => parent.outputMappings ?? null,
    }),
    maxDepth: t.exposeInt("maxDepth"),
    /** Catalog key this copy was seeded from, if any. */
    sourceKey: t.exposeString("sourceKey", { nullable: true }),
    sourceVersion: t.exposeInt("sourceVersion", { nullable: true }),
    customized: t.exposeBoolean("customized"),
    dismissedVersion: t.exposeInt("dismissedVersion", { nullable: true }),
    lastSyncedAt: t.expose("lastSyncedAt", {
      type: "DateTime",
      nullable: true,
    }),
    createdAt: t.expose("createdAt", { type: "DateTime" }),
    updatedAt: t.expose("updatedAt", { type: "DateTime" }),
  }),
});
