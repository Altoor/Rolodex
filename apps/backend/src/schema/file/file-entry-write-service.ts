import { GraphQLError } from "graphql";
import {
  deleteEntry,
  ensureDirectory,
  listDirectory,
  moveEntry,
  statEntry,
  writeTextFile,
} from "@repo/tools/tools/file/services/storage";
import {
  joinRelativePath,
  parentRelativePath,
  validateEntryName,
} from "@repo/tools/tools/file/services/paths";
import {
  folderContentHash,
  hashFile,
} from "@repo/tools/tools/file/services/hash";
import {
  canWriteFileEntry,
  loadReadOnlyLocks,
  subtreeHasForeignPrivateEntries,
} from "@repo/tools/tools/file/services/access";
import { detectFileTypeFromName } from "@repo/tools/tools/file/services/type";
import {
  getFileEntryByPath,
  insertFileEntry,
  moveFileEntryTree,
  refreshFileEntryEmbedding,
  saveFileEntryWithEmbedding,
  softDeleteFileEntryTree,
  updateFileEntryRow,
  type FileEntryRow,
} from "@repo/tools/tools/file/services/entry";
import { ensureFileType } from "@repo/tools/tools/file/services/fileType";
import {
  clearUserRootFolder,
  setUserRootFolder,
} from "@repo/tools/tools/file/services/user-roots";
import { publishFileEvent } from "./file-events";
import { asGraphQLError, badInput } from "./file-errors";
import { requireLiveEntry, resolveParent } from "./file-entry-service";
import { indexCreatedFile } from "./file-index-service";

function assertNameAvailable(
  relativePath: string,
  existing: FileEntryRow | null,
): void {
  if (existing) throw badInput(`"${relativePath}" already exists`);
}

/**
 * Refuse operations that would rewrite a subtree containing another user's
 * private entries. The actor cannot see those rows, so silently moving or
 * deleting them would violate the other user's privacy.
 */
async function assertNoForeignPrivateSubtree(
  relativePath: string,
  userId: number,
): Promise<void> {
  if (await subtreeHasForeignPrivateEntries(relativePath, userId)) {
    throw new GraphQLError(
      `"${relativePath}" contains private entries owned by another user`,
      { extensions: { code: "FORBIDDEN" } },
    );
  }
}

/**
 * Refuse operations when the target is locked read-only for the caller.
 * The nearest read-only ancestor governs; admins have no override.
 */
async function assertWritable(
  relativePath: string,
  userId: number,
): Promise<void> {
  const locks = await loadReadOnlyLocks();
  if (!canWriteFileEntry(relativePath, locks, userId)) {
    throw new GraphQLError(
      `"${relativePath}" is read-only; only its owner can change it`,
      { extensions: { code: "FORBIDDEN" } },
    );
  }
}

async function directoryChildCount(relativePath: string): Promise<number> {
  try {
    return (await listDirectory(relativePath)).length;
  } catch (err) {
    // The index can outlive the physical folder (external deletion); treat a
    // missing folder as empty so the row can still be soft-deleted.
    if (err instanceof Error && /not found/i.test(err.message)) return 0;
    throw err;
  }
}

export async function createFileEntryForApi(input: {
  kind: "file" | "folder";
  parentId?: number | null;
  name: string;
  description?: string | null;
  content?: string | null;
  private?: boolean | null;
  readOnly?: boolean | null;
  root?: boolean | null;
  userId: number;
}): Promise<FileEntryRow> {
  try {
    const name = validateEntryName(input.name);
    const parent = await resolveParent(input.parentId, input.userId);

    // Check that the parent folder is writable.
    if (parent) {
      await assertWritable(parent.relativePath, input.userId);
    }

    const relativePath = joinRelativePath(parent?.relativePath ?? "", name);

    assertNameAvailable(
      relativePath,
      await getFileEntryByPath(relativePath, { viewerId: input.userId }),
    );

    if (input.kind === "file" && (input.private || input.root)) {
      throw badInput("private and root apply to folders only");
    }

    if (input.kind === "folder") {
      if (await statEntry(relativePath)) {
        throw badInput(`"${relativePath}" already exists`);
      }

      const isPrivate = input.private ?? false;
      const isRoot = input.root ?? false;
      const isReadOnly = input.readOnly ?? false;

      await ensureDirectory(relativePath);
      const stat = await statEntry(relativePath);
      const now = stat?.mtime ?? new Date();

      try {
        const row = await insertFileEntry({
          kind: "folder",
          name,
          relativePath,
          parentId: parent?.id ?? null,
          description: input.description ?? "",
          ownerId: isPrivate ? input.userId : null,
          isPrivate,
          isReadOnly,
          contentHash: folderContentHash([]),
          filesystemModifiedAt: now,
          lastEditedAt: now,
        });
        await saveFileEntryWithEmbedding(row);

        if (isRoot) {
          await setUserRootFolder(input.userId, row.id);
          row.isRootForViewer = true;
        }

        publishFileEvent({
          type: "created",
          id: row.id,
          parentId: row.parentId,
          path: row.relativePath,
        });
        return row;
      } catch (err) {
        await deleteEntry(relativePath, { recursive: false }).catch(
          () => undefined,
        );
        await softDeleteFileEntryTree(relativePath, {
          viewerId: input.userId,
        }).catch(() => undefined);
        throw err;
      }
    }

    const content = input.content ?? "";
    const detected = detectFileTypeFromName(name);
    if (detected.fileType !== "plaintext") {
      throw badInput(
        `createFileEntry supports plaintext files only; "${name}" is ${detected.fileType}`,
      );
    }

    if (await statEntry(relativePath)) {
      throw badInput(`"${relativePath}" already exists`);
    }

    await writeTextFile(relativePath, content, {
      overwrite: false,
      createParent: false,
    });

    try {
      const row = await indexCreatedFile({
        relativePath,
        name,
        parentId: parent?.id ?? null,
        description: input.description ?? "",
      });

      publishFileEvent({
        type: "created",
        id: row.id,
        parentId: row.parentId,
        path: row.relativePath,
      });

      return row;
    } catch (err) {
      await deleteEntry(relativePath, { recursive: false }).catch(
        () => undefined,
      );
      throw err;
    }
  } catch (err) {
    throw asGraphQLError(err);
  }
}

export async function updateFileEntryForApi(input: {
  id: number;
  name?: string | null;
  description?: string | null;
  parentId?: number | null;
  parentIdProvided: boolean;
  private?: boolean | null;
  privateProvided: boolean;
  readOnly?: boolean | null;
  readOnlyProvided: boolean;
  root?: boolean | null;
  rootProvided: boolean;
  userId: number;
}): Promise<FileEntryRow> {
  try {
    const row = await requireLiveEntry(input.id, input.userId);

    // Enforce read-only on the entry itself (and any ancestor read-only lock).
    await assertWritable(row.relativePath, input.userId);
    const name =
      input.name !== undefined && input.name !== null
        ? validateEntryName(input.name)
        : row.name;
    const description =
      input.description !== undefined && input.description !== null
        ? input.description
        : row.description;

    const isFolder = row.kind === "folder";
    let isPrivate = isFolder ? row.isPrivate : false;
    let ownerId = isFolder ? row.ownerId : null;
    let isReadOnly = row.isReadOnly;

    if (isFolder && input.privateProvided) {
      const nextPrivate = input.private ?? false;

      if (!nextPrivate && row.isPrivate && row.ownerId !== input.userId) {
        throw badInput("only the folder owner can make it public");
      }

      if (nextPrivate && !row.isPrivate) {
        await assertNoForeignPrivateSubtree(row.relativePath, input.userId);
      }

      isPrivate = nextPrivate;
      ownerId = nextPrivate ? (row.ownerId ?? input.userId) : null;
    }

    if (input.readOnlyProvided) {
      const nextReadOnly = input.readOnly ?? false;

      // Non-owners cannot toggle the read-only flag.
      if (nextReadOnly && row.ownerId !== input.userId) {
        throw badInput(
          "only the entry owner can toggle read-only on this entry",
        );
      }

      isReadOnly = nextReadOnly;
      // When toggling on, set owner if none exists.
      if (isReadOnly && ownerId === null) {
        ownerId = input.userId;
      } else if (!isReadOnly && row.isReadOnly && ownerId === input.userId) {
        ownerId = null;
      }
    }

    // Root is a personal preference, not a column on the folder. Setting it
    // replaces only this user's previous root; other users are unaffected.
    const applyRootChange = async (target: FileEntryRow): Promise<void> => {
      if (!isFolder || !input.rootProvided) return;

      if (input.root) {
        await setUserRootFolder(input.userId, target.id);
      } else {
        await clearUserRootFolder(input.userId, target.id);
      }
      target.isRootForViewer = input.root ?? false;
    };

    let parentId = row.parentId;
    let parentPath = parentRelativePath(row.relativePath);

    if (input.parentIdProvided) {
      const parent = await resolveParent(input.parentId, input.userId);

      // Moving is a write in the destination as well as at the source: a
      // read-only destination must reject new children just like create does.
      if (parent) await assertWritable(parent.relativePath, input.userId);

      parentId = parent?.id ?? null;
      parentPath = parent?.relativePath ?? "";
    }

    const newPath = joinRelativePath(parentPath, name);

    if (
      row.kind === "folder" &&
      newPath !== row.relativePath &&
      newPath.startsWith(`${row.relativePath}/`)
    ) {
      throw badInput("a folder cannot be moved inside itself");
    }

    if (newPath !== row.relativePath) {
      await assertNoForeignPrivateSubtree(row.relativePath, input.userId);

      const destination = await getFileEntryByPath(newPath, {
        viewerId: input.userId,
      });
      if (destination && destination.id !== row.id) {
        throw badInput(`"${newPath}" already exists`);
      }

      await moveEntry(row.relativePath, newPath);

      let root: FileEntryRow;
      try {
        const updated = await moveFileEntryTree(
          row.id,
          row.relativePath,
          newPath,
          { name, parentId, description, isPrivate, ownerId, isReadOnly },
          { viewerId: input.userId },
        );

        for (const changed of updated) {
          await refreshFileEntryEmbedding(changed.id, {
            viewerId: input.userId,
          });
        }

        root = updated.find((candidate) => candidate.id === row.id) ?? row;
      } catch (err) {
        await moveEntry(newPath, row.relativePath).catch(() => undefined);
        throw err;
      }

      await applyRootChange(root);

      publishFileEvent({
        type: "updated",
        id: root.id,
        parentId: root.parentId,
        path: root.relativePath,
      });
      return root;
    }

    const metadataChanged =
      name !== row.name ||
      description !== row.description ||
      parentId !== row.parentId ||
      isPrivate !== row.isPrivate ||
      ownerId !== row.ownerId ||
      isReadOnly !== row.isReadOnly;

    if (!metadataChanged) {
      await applyRootChange(row);
      return row;
    }

    const updated = await updateFileEntryRow(row.id, {
      name,
      description,
      parentId,
      isPrivate,
      ownerId,
      isReadOnly,
    });
    updated.isRootForViewer = row.isRootForViewer ?? false;
    await applyRootChange(updated);

    await refreshFileEntryEmbedding(updated.id, { viewerId: input.userId });
    publishFileEvent({
      type: "updated",
      id: updated.id,
      parentId: updated.parentId,
      path: updated.relativePath,
    });
    return updated;
  } catch (err) {
    throw asGraphQLError(err);
  }
}

export interface MoveFileFailure {
  id: number;
  path: string;
  message: string;
}

export interface MoveFileEntriesForApiResult {
  destination: FileEntryRow | null;
  moved: FileEntryRow[];
  unchanged: FileEntryRow[];
  failed: MoveFileFailure[];
}

function moveFailureMessage(err: unknown): string {
  if (err instanceof GraphQLError) return err.message;

  // Reuse the normal sanitiser so an unexpected batch failure cannot leak an
  // absolute path or database detail into the per-entry message.
  return asGraphQLError(err).message;
}

/**
 * Moves several entries into one destination as a best-effort batch.
 *
 * Filesystem moves are not transactional, so each entry is validated and moved
 * independently: a collision or permission failure on one entry does not roll
 * back the entries that already moved. Descendants of a selected folder are
 * skipped because the folder move already carries them. The destination is
 * checked once up front; every source is still checked by
 * `updateFileEntryForApi`.
 */
export async function moveFileEntriesForApi(input: {
  ids: number[];
  parentId?: number | null;
  userId: number;
}): Promise<MoveFileEntriesForApiResult> {
  const uniqueIds = [...new Set(input.ids)];
  const destination = await resolveParent(input.parentId, input.userId);

  if (destination) await assertWritable(destination.relativePath, input.userId);

  const failed: MoveFileFailure[] = [];
  const rows: FileEntryRow[] = [];

  for (const id of uniqueIds) {
    try {
      rows.push(await requireLiveEntry(id, input.userId));
    } catch (err) {
      failed.push({ id, path: String(id), message: moveFailureMessage(err) });
    }
  }

  // A selected folder carries its selected descendants; moving those again
  // would duplicate work (or fail after the parent already moved).
  const sources = rows.filter(
    (row) =>
      !rows.some(
        (other) =>
          other.id !== row.id &&
          row.relativePath.startsWith(`${other.relativePath}/`),
      ),
  );

  if (
    destination &&
    sources.some(
      (source) =>
        source.kind === "folder" &&
        (destination.relativePath === source.relativePath ||
          destination.relativePath.startsWith(`${source.relativePath}/`)),
    )
  ) {
    throw badInput("cannot move entries into one of the selected folders");
  }

  const moved: FileEntryRow[] = [];
  const unchanged: FileEntryRow[] = [];

  for (const source of sources) {
    if (source.parentId === (destination?.id ?? null)) {
      unchanged.push(source);
      continue;
    }

    try {
      moved.push(
        await updateFileEntryForApi({
          id: source.id,
          parentId: destination?.id ?? null,
          parentIdProvided: true,
          privateProvided: false,
          readOnlyProvided: false,
          rootProvided: false,
          userId: input.userId,
        }),
      );
    } catch (err) {
      failed.push({
        id: source.id,
        path: source.relativePath,
        message: moveFailureMessage(err),
      });
    }
  }

  return { destination, moved, unchanged, failed };
}

export async function deleteFileEntryForApi(
  id: number,
  recursive: boolean | null | undefined,
  userId: number,
): Promise<string> {
  try {
    const row = await requireLiveEntry(id, userId);

    await assertWritable(row.relativePath, userId);

    await assertNoForeignPrivateSubtree(row.relativePath, userId);

    if (
      row.kind === "folder" &&
      !recursive &&
      (await directoryChildCount(row.relativePath)) > 0
    ) {
      throw badInput(
        `folder "${row.relativePath}" is not empty; set recursive=true to delete it`,
      );
    }

    if (await statEntry(row.relativePath)) {
      await deleteEntry(row.relativePath, { recursive: recursive ?? false });
    }

    await softDeleteFileEntryTree(row.relativePath, { viewerId: userId });

    publishFileEvent({
      type: "deleted",
      id: row.id,
      parentId: row.parentId,
      path: row.relativePath,
    });

    return `Deleted ${row.kind} "${row.relativePath}"`;
  } catch (err) {
    throw asGraphQLError(err);
  }
}

export async function writeFileTextForApi(
  id: number,
  content: string,
  userId: number,
): Promise<FileEntryRow> {
  try {
    const row = await requireLiveEntry(id, userId);

    // Check both the entry itself and its parent folder.
    await assertWritable(row.relativePath, userId);

    const { row: typedRow, detected } = await ensureFileType(row);

    if (typedRow.kind !== "file" || detected.fileType !== "plaintext") {
      throw badInput(
        `writeFileText only supports plaintext files; "${typedRow.relativePath}" is ${typedRow.kind === "folder" ? "a folder" : detected.fileType}`,
      );
    }

    const stat = await writeTextFile(typedRow.relativePath, content, {
      overwrite: true,
    });
    const contentHash = await hashFile(typedRow.relativePath);

    const updated = await updateFileEntryRow(typedRow.id, {
      size: stat.size,
      contentHash,
      filesystemModifiedAt: stat.mtime,
      lastEditedAt: new Date(
        Math.max(typedRow.lastEditedAt.getTime(), stat.mtimeMs),
      ),
    });

    publishFileEvent({
      type: "updated",
      id: updated.id,
      parentId: updated.parentId,
      path: updated.relativePath,
    });

    return updated;
  } catch (err) {
    throw asGraphQLError(err);
  }
}
