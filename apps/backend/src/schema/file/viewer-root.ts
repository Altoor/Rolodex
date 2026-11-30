import { getUserRootFolderId } from "@repo/tools/tools/file/services/user-roots";
import type { PothosTypes } from "../builder";

/**
 * Roots are per user, so the resolver needs the viewer's selection. Cache the
 * lookup per request (the GraphQL context identity) to avoid one query per
 * file row in a list response.
 */
const rootByContext = new WeakMap<object, Promise<number | null>>();

export function viewerRootFolderId(
  ctx: PothosTypes["Context"],
): Promise<number | null> {
  const userId = ctx.user?.id;
  if (!userId) return Promise.resolve(null);

  const cached = rootByContext.get(ctx);
  if (cached) return cached;

  const pending = getUserRootFolderId(userId);
  rootByContext.set(ctx, pending);
  return pending;
}
