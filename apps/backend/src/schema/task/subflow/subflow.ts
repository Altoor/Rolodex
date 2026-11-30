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
    createdAt: t.expose("createdAt", { type: "DateTime" }),
    updatedAt: t.expose("updatedAt", { type: "DateTime" }),
  }),
});
