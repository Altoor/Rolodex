import { and, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, fileEntries } from "@repo/db";
import type { ScanCounts, ScanEntry, ScanReport } from "./sync/types";
import { TEMP_DIR_NAME, TRIALS_DIR_NAME, isInternalPath } from "./paths";

/**
 * Internal workspace paths (uploads and assisted trials) are never visible to
 * any user. Trial copies of private files keep the original relative path
 * below `.trials/<run>/<attempt>/`, so an ancestor check on the private folder
 * would not catch them; hiding the whole internal tree closes that gap.
 */
function internalPathCondition(): SQL {
  return sql`NOT (
    "fileEntries"."relativePath" = ${TRIALS_DIR_NAME}
    OR starts_with(
      "fileEntries"."relativePath",
      ${`${TRIALS_DIR_NAME}/`}
    )
    OR "fileEntries"."relativePath" = ${TEMP_DIR_NAME}
    OR starts_with("fileEntries"."relativePath", ${`${TEMP_DIR_NAME}/`})
  )`;
}

export interface PrivateFolder {
  relativePath: string;
  ownerId: number | null;
  deletedAt: Date | null;
}

/** Loads every private folder, optionally including soft-deleted ones. */
export async function loadPrivateFolders(
  options: { includeDeleted?: boolean } = {},
): Promise<PrivateFolder[]> {
  return db
    .select({
      relativePath: fileEntries.relativePath,
      ownerId: fileEntries.ownerId,
      deletedAt: fileEntries.deletedAt,
    })
    .from(fileEntries)
    .where(
      and(
        eq(fileEntries.kind, "folder"),
        eq(fileEntries.isPrivate, true),
        options.includeDeleted ? undefined : isNull(fileEntries.deletedAt),
      ),
    );
}

/**
 * Returns the private folder closest to `relativePath` (including the path
 * itself). Privacy is inherited through the path, but the *nearest* private
 * folder owns the decision: a private folder nested inside another user's
 * private folder must still be visible to its own owner.
 */
export function nearestPrivateAncestor(
  relativePath: string,
  folders: readonly PrivateFolder[],
): PrivateFolder | null {
  let nearest: PrivateFolder | null = null;

  for (const folder of folders) {
    const isSelf = relativePath === folder.relativePath;
    const isDescendant = relativePath.startsWith(`${folder.relativePath}/`);
    if (!isSelf && !isDescendant) continue;

    if (
      nearest === null ||
      folder.relativePath.length > nearest.relativePath.length
    ) {
      nearest = folder;
    }
  }

  return nearest;
}

/**
 * True when the viewer may see the path. Internal paths are always hidden.
 * The nearest private ancestor must be owned by the viewer (or not exist).
 */
export function isPathVisibleToViewer(
  relativePath: string,
  folders: readonly PrivateFolder[],
  viewerId: number,
): boolean {
  if (isInternalPath(relativePath)) return false;

  const nearest = nearestPrivateAncestor(relativePath, folders);
  return nearest === null || nearest.ownerId === viewerId;
}

/**
 * File-tree visibility rules.
 *
 * A folder can be marked private. Privacy is inherited through the physical
 * path, so every descendant of a private folder is only visible to that
 * folder's owner. Keeping the rule path-based means moving a folder into or
 * out of a private tree automatically updates what its descendants expose.
 *
 * Only the nearest private ancestor matters, which keeps a user's own private
 * folder visible even when it is nested inside another user's private folder.
 */
export function accessibleFileEntryCondition(viewerId: number): SQL {
  return sql`${internalPathCondition()} AND NOT EXISTS (
    SELECT 1 FROM "fileEntries" AS "accessAncestor"
    WHERE "accessAncestor"."isPrivate" = TRUE
      AND (
        "accessAncestor"."deletedAt" IS NULL
        OR "fileEntries"."deletedAt" IS NOT NULL
      )
      AND "accessAncestor"."ownerId" IS DISTINCT FROM ${viewerId}
      AND (
        "fileEntries"."relativePath" = "accessAncestor"."relativePath"
        OR starts_with(
          "fileEntries"."relativePath",
          "accessAncestor"."relativePath" || '/'
        )
      )
      AND NOT EXISTS (
        SELECT 1 FROM "fileEntries" AS "closerAncestor"
        WHERE "closerAncestor"."isPrivate" = TRUE
          AND (
            "closerAncestor"."deletedAt" IS NULL
            OR "fileEntries"."deletedAt" IS NOT NULL
          )
          AND (
            "fileEntries"."relativePath" = "closerAncestor"."relativePath"
            OR starts_with(
              "fileEntries"."relativePath",
              "closerAncestor"."relativePath" || '/'
            )
          )
          AND length("closerAncestor"."relativePath") >
            length("accessAncestor"."relativePath")
      )
  )`;
}

/**
 * Private folders that belong to someone other than the viewer and are
 * actually hidden (not shielded by a nearer private folder of their own).
 */
export async function hiddenPrivateFolderPaths(
  viewerId: number,
  options: { includeDeleted?: boolean } = {},
): Promise<string[]> {
  const folders = await loadPrivateFolders(options);

  return folders
    .filter(
      (folder) =>
        folder.ownerId !== viewerId &&
        isPathVisibleToViewer(folder.relativePath, folders, viewerId) ===
          false,
    )
    .map((folder) => folder.relativePath);
}

/** True when a path is a hidden private folder or one of its descendants. */
export function isPathHidden(
  relativePath: string,
  hiddenFolders: readonly string[],
): boolean {
  return hiddenFolders.some(
    (folder) =>
      relativePath === folder || relativePath.startsWith(`${folder}/`),
  );
}

/**
 * Drops warnings that mention a hidden path. Warnings often embed relative
 * paths (for example `Could not update "private/notes"`), so filtering only
 * the entry list would still leak the existence and names of private folders.
 */
export function redactScanWarnings(
  warnings: readonly string[],
  hiddenFolders: readonly string[],
): string[] {
  const internalNames = [TRIALS_DIR_NAME, TEMP_DIR_NAME];

  return warnings.filter((warning) => {
    // Internal directory names are distinctive; a substring check is safe and
    // avoids running the path normalizer over free-form warning text.
    if (internalNames.some((name) => warning.includes(name))) return false;

    return !hiddenFolders
      .filter((path) => path.trim().length > 0)
      .some(
        (path) =>
          warning.includes(`${path}/`) ||
          warning.includes(`"${path}"`) ||
          warning.includes(`'${path}'`) ||
          warning === path ||
          warning.includes(` ${path} `),
      );
  });
}

/** Drops entries that the viewer may not see from a scan report. */
export async function filterScanReportForViewer(
  report: ScanReport,
  viewerId: number,
): Promise<ScanReport> {
  const liveFolders = await loadPrivateFolders();
  const allFolders = await loadPrivateFolders({ includeDeleted: true });
  const hidden = await hiddenPrivateFolderPaths(viewerId, {
    includeDeleted: true,
  });

  const entries = report.entries.filter((entry) => {
    // Deleted report entries may point below a private folder that was also
    // deleted, so they need the deleted-folder list. Live entries use only
    // live folders so a reused path does not stay hidden.
    const folders = entry.change === "deleted" ? allFolders : liveFolders;

    const pathVisible = isPathVisibleToViewer(entry.path, folders, viewerId);
    const fromVisible = entry.fromPath
      ? isPathVisibleToViewer(entry.fromPath, folders, viewerId)
      : true;

    return pathVisible && fromVisible;
  });

  return {
    ...report,
    entries,
    counts: countScanChanges(entries),
    warnings: redactScanWarnings(report.warnings, hidden),
  };
}

/** True when a live-event path is safe to show to the viewer. */
export async function isPathAccessibleToViewer(
  viewerId: number,
  relativePath: string | null | undefined,
  options: { includeDeleted?: boolean } = {},
): Promise<boolean> {
  if (!relativePath || !relativePath.trim()) return true;
  if (isInternalPath(relativePath)) return false;

  return isPathVisibleToViewer(
    relativePath,
    await loadPrivateFolders({ includeDeleted: options.includeDeleted }),
    viewerId,
  );
}

/**
 * True when a folder/file subtree contains a private entry owned by a
 * different user. Such subtrees must not be privatized, moved or deleted,
 * because the actor cannot see the entries that would be affected.
 */
export async function subtreeHasForeignPrivateEntries(
  relativePath: string,
  viewerId: number,
): Promise<boolean> {
  const [row] = await db
    .select({ id: fileEntries.id })
    .from(fileEntries)
    .where(
      and(
        isNull(fileEntries.deletedAt),
        eq(fileEntries.isPrivate, true),
        sql`${fileEntries.ownerId} IS DISTINCT FROM ${viewerId}`,
        or(
          eq(fileEntries.relativePath, relativePath),
          sql`starts_with(${fileEntries.relativePath}, ${`${relativePath}/`})`,
        ),
      ),
    )
    .limit(1);

  return row !== undefined;
}

/** Live folders the viewer marked as search roots, ordered by path. */
export async function accessibleRootFolders(
  viewerId: number,
): Promise<(typeof fileEntries.$inferSelect)[]> {
  return db
    .select()
    .from(fileEntries)
    .where(
      and(
        eq(fileEntries.kind, "folder"),
        eq(fileEntries.isRoot, true),
        eq(fileEntries.isPrivate, false),
        isNull(fileEntries.deletedAt),
        accessibleFileEntryCondition(viewerId),
      ),
    )
    .orderBy(fileEntries.relativePath);
}

/**
 * Search scope for task/flow tools. When an accessible root folder exists,
 * searches are limited to that subtree. Otherwise the whole accessible tree is
 * searched.
 */
export async function fileSearchScopeCondition(
  viewerId: number,
): Promise<SQL | undefined> {
  const roots = await accessibleRootFolders(viewerId);

  if (roots.length === 0) return undefined;

  return or(
    ...roots.map(
      ({ relativePath }) =>
        sql`(${fileEntries.relativePath} = ${relativePath} OR starts_with(${fileEntries.relativePath}, ${`${relativePath}/`}))`,
    ),
  );
}

function countScanChanges(entries: ScanEntry[]): ScanCounts {
  const counts: ScanCounts = {
    added: 0,
    changed: 0,
    moved: 0,
    deleted: 0,
    unchanged: 0,
  };

  for (const entry of entries) counts[entry.change] += 1;
  return counts;
}
