import { GraphQLError } from "graphql";

type AuthContext = { user?: { id?: number; isAdmin?: boolean } | null };
type AuthenticatedUser = NonNullable<AuthContext["user"]> & { id: number };
type AuthErrorCode = "UNAUTHENTICATED" | "BAD_USER_INPUT";

export function requireUser(
  ctx: AuthContext,
  code: AuthErrorCode = "UNAUTHENTICATED",
): AuthenticatedUser {
  const user = ctx.user;

  if (!user?.id) {
    throw new GraphQLError("Not logged in", {
      extensions: { code },
    });
  }

  return user as AuthenticatedUser;
}

export function requireUserId(ctx: AuthContext): number {
  return requireUser(ctx).id;
}

/**
 * Installation-wide settings and user administration are restricted to
 * administrators. The current user is loaded from the database on every
 * request, so a demotion takes effect on the next request.
 */
export function requireAdmin(ctx: AuthContext): AuthenticatedUser {
  const user = requireUser(ctx);

  if (user.isAdmin !== true) {
    throw new GraphQLError("Administrator access required", {
      extensions: { code: "FORBIDDEN" },
    });
  }

  return user;
}
