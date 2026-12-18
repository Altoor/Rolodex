import {
  and,
  eq,
  isNull,
  ne,
  not,
  notExists,
  or,
  sql,
  type SQL,
  type SQLWrapper,
} from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";
import { db, fileEntries } from "@repo/db";
import type { ScanCounts, ScanEntry, ScanReport } from "./sync/types";
import { TEMP_DIR_NAME, TRIALS_DIR_NAME, isInternalPath } from "./paths";
import { getUserRootFolderId } from "./user-roots";

const privateAncestor = alias(fileEntries, "accessAncestor");
const closerPrivateAncestor = alias(fileEntries, "closerAncestor");

/**
 * Matches rows whose path is `tree` itself or lives below it. `starts_with` is
 * used instead of `LIKE` because paths may legitimately contain `%` or `_`.
 */
function pathAtOrBelow(column: SQLWrapper, tree: SQLWrapper | string): SQL {
  return sql`(${column} = ${tree} OR starts_with(${column}, ${tree} || '/'))`;
}

/** True when the row is hidden because an internal workspace path owns it. */
function isBelowInternalDirectory(path: string): SQL {
  return pathAtOrBelow(fileEntries.relativePath, path);
}

function isForeignOwner(ownerId: SQLWrapper, viewerId: number): SQL {
  // `IS DISTINCT FROM` includes NULL owners, which `<>` would drop.
  return or(isNull(ownerId), ne(ownerId, viewerId))!;
}

/**
 * Internal workspace paths (uploads and legacy trial dirs) are never visible to
 * any user. Trial copies of private files keep the original relative path
 * below `.trials/<run>/<attempt>/`, so an ancestor check on the private folder
 * would not catch them; hiding the whole internal tree closes that gap.
 */
function internalPathCondition(): SQL {
  return not(
    or(
      isBelowInternalDirectory(TRIALS_DIR_NAME),
      isBelowInternalDirectory(TEMP_DIR_NAME),
    ),
  )!;
}

interface PrivateAncestorColumns {
  isPrivate: AnyPgColumn;
  deletedAt: AnyPgColumn;
  relativePath: AnyPgColumn;
}

/**
 * A private ancestor of the current `fileEntries` row. Deleted ancestors only
 * count for deleted rows, so reusing a path does not keep new entries hidden.
 */
function privateAncestorCondition(ancestor: PrivateAncestorColumns): SQL {
  return and(
    eq(ancestor.isPrivate, true),
    sql`(${ancestor.deletedAt} IS NULL OR ${fileEntries.deletedAt} IS NOT NULL)`,
    pathAtOrBelow(fileEntries.relativePath, ancestor.relativePath),
  )!;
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
  return and(
    internalPathCondition(),
    notExists(
      db
        .select({ present: sql`1` })
        .from(privateAncestor)
        .where(
          and(
            privateAncestorCondition(privateAncestor),
            isForeignOwner(privateAncestor.ownerId, viewerId),
            // A nearer private folder always wins, even when it belongs to the
            // viewer: only the nearest ancestor decides visibility.
            notExists(
              db
                .select({ present: sql`1` })
                .from(closerPrivateAncestor)
                .where(
                  and(
                    privateAncestorCondition(closerPrivateAncestor),
                    sql`length(${closerPrivateAncestor.relativePath}) > length(${privateAncestor.relativePath})`,
                  ),
                ),
            ),
          ),
        ),
    ),
  )!;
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
        isPathVisibleToViewer(folder.relativePath, folders, viewerId) === false,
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
        isForeignOwner(fileEntries.ownerId, viewerId),
        pathAtOrBelow(fileEntries.relativePath, relativePath),
      ),
    )
    .limit(1);

  return row !== undefined;
}

/** The live folder the viewer selected as their personal search root. */
export async function accessibleRootFolders(
  viewerId: number,
): Promise<(typeof fileEntries.$inferSelect)[]> {
  const rootFolderId = await getUserRootFolderId(viewerId);
  if (rootFolderId === null) return [];

  return db
    .select()
    .from(fileEntries)
    .where(
      and(
        eq(fileEntries.id, rootFolderId),
        eq(fileEntries.kind, "folder"),
        isNull(fileEntries.deletedAt),
        accessibleFileEntryCondition(viewerId),
      ),
    )
    .limit(1);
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
    ...roots.map(({ relativePath }) =>
      pathAtOrBelow(fileEntries.relativePath, relativePath),
    ),
  );
}

/**
 * Read-only lock rules.
 *
 * `isReadOnly` locks entries for non-owners. The flag is independent of
 * `isPrivate` and applies to both files and folders.
 *
 * When a folder is read-only, its entire subtree is locked for any viewer who
 * is not the folder owner — the nearest read-only ancestor governs, mirroring
 * the privacy inheritance model.  Admins have no override (consistent with
 * the existing privacy behaviour).
 */

/**
 * Finds the read-only lock nearest to `relativePath` (including the path
 * itself).  Returns `null` when no read-only ancestor exists.
 */
function findNearestReadOnlyLock(
  relativePath: string,
  rows: readonly {
    relativePath: string;
    ownerId: number | null;
    isReadOnly: boolean;
    deletedAt: Date | null;
  }[],
): { relativePath: string; ownerId: number | null } | null {
  let nearest: { relativePath: string; ownerId: number | null } | null = null;

  for (const row of rows) {
    if (!row.isReadOnly || row.deletedAt !== null) continue;

    const isSelf = relativePath === row.relativePath;
    const isDescendant = relativePath.startsWith(`${row.relativePath}/`);
    if (!isSelf && !isDescendant) continue;

    if (
      nearest === null ||
      row.relativePath.length > nearest.relativePath.length
    ) {
      nearest = { relativePath: row.relativePath, ownerId: row.ownerId ?? null };
    }
  }

  return nearest;
}

/**
 * Checks whether a path is locked by `isReadOnly` for a viewer who is not the
 * owner of that lock.  Returns the path of the nearest read-only ancestor
 * (including the path itself) when the viewer may *see* the entry but not
 * modify it.
 *
 * The result is `null` when:
 *  - the entry is not covered by any read-only lock, or
 *  - the viewer *owns* the nearest read-only ancestor (owner always bypasses), or
 *  - the nearest read-only ancestor has no owner (null-owner locks do not
 *    block writes; only explicit owners trigger the lock).
 *
 * The nearest ancestor governs, like privacy.
 */
export function nearestReadOnlyAncestor(
  relativePath: string,
  rows: readonly {
    relativePath: string;
    ownerId: number | null;
    isReadOnly: boolean;
    deletedAt: Date | null;
  }[],
  viewerId: number,
): { relativePath: string; ownerId: number | null } | null {
  const nearest = findNearestReadOnlyLock(relativePath, rows);
  if (!nearest) return null;

  // Null-owner locks do not block anyone; only explicit owners trigger the
  // lock, consistent with the `ownerId` semantics for private entries.
  if (nearest.ownerId === null) return null;
  // Owner always bypasses their own lock.
  if (nearest.ownerId === viewerId) return null;

  return nearest;
}

/**
 * True when the viewer may write (update, delete, move, create child) at
 * `relativePath`.
 *
 * Write is denied when a non-owner viewer hits an `isReadOnly` barrier on the
 * entry itself or any ancestor folder.  The nearest read-only ancestor governs,
 * exactly like the privacy inheritance model.  Admins have no override
 * (matching privacy behaviour).
 */
export function canWriteFileEntry(
  relativePath: string,
  rows: readonly {
    relativePath: string;
    ownerId: number | null;
    isReadOnly: boolean;
    deletedAt: Date | null;
  }[],
  viewerId: number,
): boolean {
  const lock = nearestReadOnlyAncestor(relativePath, rows, viewerId);
  return lock === null;
}

/**
 * Loads read-only locks needed for write-checking.
 */
export async function loadReadOnlyLocks(): Promise<
  {
    relativePath: string;
    ownerId: number | null;
    isReadOnly: boolean;
    deletedAt: Date | null;
  }[]
> {
  return db
    .select({
      relativePath: fileEntries.relativePath,
      ownerId: fileEntries.ownerId,
      isReadOnly: fileEntries.isReadOnly,
      deletedAt: fileEntries.deletedAt,
    })
    .from(fileEntries)
    .where(
      and(
        eq(fileEntries.isReadOnly, true),
        isNull(fileEntries.deletedAt),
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
