import { and, eq, inArray } from "drizzle-orm";
import { db, userSettings } from "@repo/db";

/**
 * Roots are per user. A folder is a root only in the settings of the account
 * that selected it, so shared folders can be roots for several users at once.
 */
export async function getUserRootFolderId(
  userId: number,
): Promise<number | null> {
  const settings = await db.query.userSettings.findFirst({
    where: { userId },
    columns: { rootFolderId: true },
  });

  return settings?.rootFolderId ?? null;
}

/** Replaces the user's root, creating their settings row if necessary. */
export async function setUserRootFolder(
  userId: number,
  fileEntryId: number | null,
): Promise<void> {
  await db
    .insert(userSettings)
    .values({ userId, rootFolderId: fileEntryId })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { rootFolderId: fileEntryId, updatedAt: new Date() },
    });
}

/** Clears the root only when it still points at this entry. */
export async function clearUserRootFolder(
  userId: number,
  fileEntryId: number,
): Promise<void> {
  await db
    .update(userSettings)
    .set({ rootFolderId: null, updatedAt: new Date() })
    .where(
      and(
        eq(userSettings.userId, userId),
        eq(userSettings.rootFolderId, fileEntryId),
      ),
    );
}

/** Drops roots that point at entries removed from the live tree. */
export async function clearRootsForEntries(
  fileEntryIds: readonly number[],
): Promise<void> {
  if (fileEntryIds.length === 0) return;

  await db
    .update(userSettings)
    .set({ rootFolderId: null, updatedAt: new Date() })
    .where(inArray(userSettings.rootFolderId, [...fileEntryIds]));
}
