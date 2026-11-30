import { builder } from "../builder";

export const UserSettings = builder.drizzleObject("userSettings", {
  name: "UserSettings",
  fields: (t) => ({
    userId: t.exposeInt("userId"),
    rootFolderId: t.exposeInt("rootFolderId", { nullable: true }),
    defaultTaskId: t.exposeInt("defaultTaskId", { nullable: true }),
    autoImprovement: t.exposeBoolean("autoImprovement"),
    defaultModelName: t.exposeString("defaultModelName", { nullable: true }),
    defaultDecisionModelName: t.exposeString("defaultDecisionModelName", {
      nullable: true,
    }),
    defaultVisionModelName: t.exposeString("defaultVisionModelName", {
      nullable: true,
    }),
    defaultOcrModelName: t.exposeString("defaultOcrModelName", {
      nullable: true,
    }),
    defaultTask: t.relation("defaultTask", { nullable: true }),
    defaultModel: t.relation("defaultModel", { nullable: true }),
    defaultDecisionModel: t.relation("defaultDecisionModel", {
      nullable: true,
    }),
    defaultVisionModel: t.relation("defaultVisionModel", {
      nullable: true,
    }),
    defaultOcrModel: t.relation("defaultOcrModel", {
      nullable: true,
    }),
    updatedAt: t.field({
      type: "DateTime",
      resolve: (parent) => parent.updatedAt,
    }),
  }),
});
