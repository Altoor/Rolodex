import { builder } from "../builder";

export const User = builder.drizzleObject("users", {
  name: "User",
  fields: (t) => ({
    id: t.exposeInt("id"),
    name: t.exposeString("name"),
    email: t.exposeString("email"),
    isAdmin: t.exposeBoolean("isAdmin"),
    settings: t.relation("settings", { nullable: true }),
  }),
});

export const SimpleUser = builder.drizzleObject("users", {
  variant: "SimpleUser",
  fields: (t) => ({
    id: t.exposeInt("id"),
    name: t.exposeString("name"),
  }),
});

/** Full account information, only exposed through the admin queries. */
export const AdminUser = builder.drizzleObject("users", {
  variant: "AdminUser",
  fields: (t) => ({
    id: t.exposeInt("id"),
    name: t.exposeString("name"),
    email: t.exposeString("email"),
    isAdmin: t.exposeBoolean("isAdmin"),
  }),
});
