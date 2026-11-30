import { and, asc, eq, isNull, type SQL } from "drizzle-orm";
import { db, fileEntries } from "@repo/db";
import { fileEntryEmbeddingText, tryEmbedText } from "@repo/ai";
import { accessibleFileEntryCondition } from "./access";
import { clearRootsForEntries, getUserRootFolderId } from "./user-roots";

export type FileEntryRow = typeof fileEntries.$inferSelect & {
  /** Set by viewer-scoped reads; roots are per user, not columns. */
  isRootForViewer?: boolean;
};
export type NewFileEntryRow = typeof fileEntries.$inferInsert;

/**
 * Every read of the shared file tree must state whose eyes it is using.
 * `bypassAccess` is reserved for trusted internal work (sync after the viewer
 * filter, cleanup of a row this call just created, scripts).
 */
export type FileEntryAccess = { viewerId: number } | { bypassAccess: true };

export interface FileEntryEmbeddingSource {
  id: number;
  name: string;
  relativePath: string;
  description: string;
}

export type FileEntryLookupOptions = FileEntryAccess & {
  includeDeleted?: boolean;
};

export type ListFileEntriesOptions = FileEntryAccess & {
  parentId?: number | null;
  includeDeleted?: boolean;
};

function accessCondition(access: FileEntryAccess): SQL | undefined {
  return "viewerId" in access
    ? accessibleFileEntryCondition(access.viewerId)
    : undefined;
}

/**
 * Marks the viewer's personal root on rows returned from a scoped read. The
 * flag is transient: roots live in `userSettings`, not on `fileEntries`.
 */
async function annotateRoot<T extends FileEntryRow>(
  rows: T[],
  access: FileEntryAccess,
): Promise<T[]> {
  if (!("viewerId" in access) || rows.length === 0) return rows;

  const rootFolderId = await getUserRootFolderId(access.viewerId);
  for (const row of rows) {
    row.isRootForViewer = row.id === rootFolderId;
  }

  return rows;
}

/** Loads one live (or optionally deleted) entry by id. */
export async function getFileEntryById(
  id: number,
  options: FileEntryLookupOptions,
): Promise<FileEntryRow | null> {
  const rows = await db
    .select()
    .from(fileEntries)
    .where(
      and(
        eq(fileEntries.id, id),
        options.includeDeleted ? undefined : isNull(fileEntries.deletedAt),
        accessCondition(options),
      ),
    )
    .limit(1);

  return (await annotateRoot(rows, options))[0] ?? null;
}

/** Loads one live (or optionally deleted) entry by relative path. */
export async function getFileEntryByPath(
  relativePath: string,
  options: FileEntryLookupOptions,
): Promise<FileEntryRow | null> {
  const rows = await db
    .select()
    .from(fileEntries)
    .where(
      and(
        eq(fileEntries.relativePath, relativePath),
        options.includeDeleted ? undefined : isNull(fileEntries.deletedAt),
        accessCondition(options),
      ),
    )
    .limit(1);

  return (await annotateRoot(rows, options))[0] ?? null;
}

/**
 * Lists entries. `parentId: null` selects the root level; omitting it selects
 * the whole tree. Results are ordered for deterministic tree rendering.
 */
export async function listFileEntries(
  options: ListFileEntriesOptions,
): Promise<FileEntryRow[]> {
  const conditions = [
    options.includeDeleted ? undefined : isNull(fileEntries.deletedAt),
    accessCondition(options),
  ];

  if (options.parentId !== undefined) {
    conditions.push(
      options.parentId === null
        ? isNull(fileEntries.parentId)
        : eq(fileEntries.parentId, options.parentId),
    );
  }

  const rows = await db
    .select()
    .from(fileEntries)
    .where(and(...conditions))
    .orderBy(asc(fileEntries.parentId), asc(fileEntries.name));

  return annotateRoot(rows, options);
}

/** Returns direct children of a folder, or root entries when id is null. */
export async function listFileEntryChildren(
  parentId: number | null,
  access: FileEntryAccess,
): Promise<FileEntryRow[]> {
  return listFileEntries({ parentId, ...access });
}

/** Inserts a new entry and returns the stored row. */
export async function insertFileEntry(
  values: NewFileEntryRow,
): Promise<FileEntryRow> {
  const [row] = await db.insert(fileEntries).values(values).returning();
  if (!row) throw new Error("failed to insert file entry");
  return row;
}

/** Updates an entry's metadata row. `updatedAt` is always refreshed. */
export async function updateFileEntryRow(
  id: number,
  values: Partial<NewFileEntryRow>,
): Promise<FileEntryRow> {
  const [row] = await db
    .update(fileEntries)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(fileEntries.id, id))
    .returning();

  if (!row) throw new Error(`file entry ${id} not found`);
  return row;
}

/**
 * Computes and stores the embedding for an entry. Embedding failures (for
 * example, Ollama being down) are swallowed so filesystem operations still
 * succeed; the backfill script can repair missing vectors later.
 */
export async function saveFileEntryWithEmbedding(
  entry: FileEntryEmbeddingSource,
): Promise<void> {
  const embedding = await tryEmbedText(fileEntryEmbeddingText(entry));
  if (!embedding) return;

  await db
    .update(fileEntries)
    .set({ embedding })
    .where(eq(fileEntries.id, entry.id));
}

/** Loads an entry and refreshes its embedding from the current row. */
export async function refreshFileEntryEmbedding(
  id: number,
  access: FileEntryAccess,
): Promise<FileEntryRow | null> {
  const row = await getFileEntryById(id, access);
  if (!row) return null;

  await saveFileEntryWithEmbedding(row);
  return row;
}

/**
 * Rewrites a file/folder row and, for folders, every descendant path in one
 * transaction. Used after the physical move succeeded.
 */
export async function moveFileEntryTree(
  rootId: number,
  fromPath: string,
  toPath: string,
  rootValues: Partial<NewFileEntryRow>,
  access: FileEntryAccess,
): Promise<FileEntryRow[]> {
  const updatedRows = await db.transaction(async (tx) => {
    const liveRows = await tx
      .select()
      .from(fileEntries)
      .where(and(isNull(fileEntries.deletedAt), accessCondition(access)));

    const subtree = liveRows
      .filter(
        (row) =>
          row.relativePath === fromPath ||
          row.relativePath.startsWith(`${fromPath}/`),
      )
      .sort(
        (left, right) =>
          left.relativePath.split("/").length -
          right.relativePath.split("/").length,
      );

    const updatedRows: FileEntryRow[] = [];

    for (const row of subtree) {
      const newPath = toPath + row.relativePath.slice(fromPath.length);
      const values: Partial<NewFileEntryRow> =
        row.id === rootId
          ? { ...rootValues, relativePath: newPath, updatedAt: new Date() }
          : { relativePath: newPath, updatedAt: new Date() };

      const [updated] = await tx
        .update(fileEntries)
        .set(values)
        .where(eq(fileEntries.id, row.id))
        .returning();

      if (updated) updatedRows.push(updated);
    }

    return updatedRows;
  });

  return annotateRoot(updatedRows, access);
}

/**
 * Soft-deletes an entry and every descendant path the actor can see. Returns
 * how many rows were touched. Hidden rows are never rewritten.
 */
export async function softDeleteFileEntryTree(
  fromPath: string,
  access: FileEntryAccess,
  when: Date = new Date(),
): Promise<number> {
  const deletedIds = await db.transaction(async (tx) => {
    const liveRows = await tx
      .select()
      .from(fileEntries)
      .where(and(isNull(fileEntries.deletedAt), accessCondition(access)));

    const subtree = liveRows.filter(
      (row) =>
        row.relativePath === fromPath ||
        row.relativePath.startsWith(`${fromPath}/`),
    );

    for (const row of subtree) {
      await tx
        .update(fileEntries)
        .set({ deletedAt: when, updatedAt: when })
        .where(eq(fileEntries.id, row.id));
    }

    return subtree.map((row) => row.id);
  });

  // Roots point at entries, not paths, so a deleted subtree must drop every
  // user's selection that would otherwise linger forever.
  await clearRootsForEntries(deletedIds);

  return deletedIds.length;
}

/** Soft-deletes an entry so scans can report removals without unique clashes. */
export async function softDeleteFileEntryRow(
  id: number,
  when: Date = new Date(),
): Promise<FileEntryRow> {
  const row = await updateFileEntryRow(id, { deletedAt: when });
  await clearRootsForEntries([id]);
  return row;
}

/** Permanently removes a DB row (used by smoke tests and hard deletes). */
export async function hardDeleteFileEntryRow(id: number): Promise<void> {
  await db.delete(fileEntries).where(eq(fileEntries.id, id));
}
