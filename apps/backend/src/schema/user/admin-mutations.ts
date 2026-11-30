import { eq, sql } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { builder, db } from "../builder";
import { requireAdmin } from "../auth";
import { users } from "@repo/db";
import { AdminUser } from "./user";
import { canChangeAdminStatus } from "./admin-rules";

builder.mutationType({
  fields: (t) => ({
    setUserAdmin: t.field({
      type: AdminUser,
      description:
        "Promote or demote an account. Administrators only; you cannot demote yourself, and the last admin cannot be demoted.",
      args: {
        id: t.arg.int({ required: true }),
        isAdmin: t.arg.boolean({ required: true }),
      },
      resolve: async (_root, { id, isAdmin }, ctx) => {
        const actor = requireAdmin(ctx);

        const target = await db.query.users.findFirst({ where: { id } });
        if (!target) {
          throw new GraphQLError(`user ${id} not found`, {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }

        if (target.isAdmin === isAdmin) return target;

        const isSelf = actor.id === id;
        if (isSelf && !isAdmin) {
          throw new GraphQLError(
            "You cannot remove your own administrator status. Ask another administrator to do it.",
            { extensions: { code: "BAD_USER_INPUT" } },
          );
        }

        const [adminCountRow] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(users)
          .where(eq(users.isAdmin, true));
        const adminCount = adminCountRow?.count ?? 0;

        if (
          !canChangeAdminStatus({
            adminCount,
            targetIsAdmin: target.isAdmin,
            nextIsAdmin: isAdmin,
            isSelf,
          })
        ) {
          throw new GraphQLError(
            "At least one administrator must remain. Promote another account first.",
            { extensions: { code: "BAD_USER_INPUT" } },
          );
        }

        const [updated] = await db
          .update(users)
          .set({ isAdmin })
          .where(eq(users.id, id))
          .returning();

        if (!updated) {
          throw new GraphQLError(`user ${id} not found`, {
            extensions: { code: "INTERNAL_SERVER_ERROR" },
          });
        }

        return updated;
      },
    }),
  }),
});
