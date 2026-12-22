import { builder, db } from "../builder";
import { requireAdmin, requireUserId } from "../auth";
import { AdminUser, SimpleUser, User } from "./user";
import { ensureUserSettings } from "./user-settings-service";

builder.queryType({
  fields: (t) => ({
    users: t.drizzleField({
      type: [SimpleUser],
      description:
        "Assignable accounts. The SimpleUser type exposes only id and display name.",
      resolve: (_query, _root, _args, ctx) => {
        requireUserId(ctx);
        return db.query.users.findMany({
          orderBy: (users, { asc }) => [asc(users.name), asc(users.id)],
        });
      },
    }),
    adminUsers: t.drizzleField({
      type: [AdminUser],
      description: "Every account with its role. Administrators only.",
      resolve: (_query, _root, _args, ctx) => {
        requireAdmin(ctx);
        return db.query.users.findMany({
          orderBy: (users, { asc }) => [asc(users.id)],
        });
      },
    }),
    me: t.field({
      type: User,
      nullable: true,
      resolve: async (_root, _args, ctx) => {
        const user = (ctx as any).user;

        if (!user?.id) return null;

        await ensureUserSettings(user.id);

        return user;
      },
    }),
  }),
});
