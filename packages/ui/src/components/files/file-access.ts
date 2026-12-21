import { getAncestors, type FileEntry } from "./types";

/**
 * The read-only lock that governs `entry`, or null when the viewer may write.
 *
 * The nearest locked ancestor wins, mirroring the backend's
 * `canWriteFileEntry` rule. Public locks without an owner do not block writes,
 * and an owner always bypasses their own lock.
 */
export function nearestReadOnlyLock(
  entry: FileEntry,
  byId: ReadonlyMap<number, FileEntry>,
  viewerId: number | null,
): FileEntry | null {
  if (viewerId === null) return null;

  const chain = [...getAncestors(entry.id, byId), entry];
  let lock: FileEntry | null = null;

  for (const candidate of chain) {
    if (!candidate.readOnly) continue;
    if (candidate.ownerId === null) continue;
    lock = candidate;
  }

  if (!lock || lock.ownerId === viewerId) return null;
  return lock;
}

export function isEntryWritable(
  entry: FileEntry,
  byId: ReadonlyMap<number, FileEntry>,
  viewerId: number | null,
): boolean {
  return nearestReadOnlyLock(entry, byId, viewerId) === null;
}

export interface MoveValidation {
  /** Destination id, or null for the files-tree root. */
  destinationId: number | null;
  /** Entries that actually need a filesystem move. */
  ids: number[];
  /** Selected entries already in the destination; the API skips these. */
  unchangedIds: number[];
  /** Human-readable reason the whole drop must be rejected. */
  error: string | null;
}

function isSameOrDescendantPath(path: string, ancestor: string): boolean {
  return path === ancestor || path.startsWith(`${ancestor}/`);
}

/**
 * Validates an internal move before calling the API. The first actionable
 * reason is returned, which keeps drop errors short and focused.
 */
export function validateMove(options: {
  sources: readonly FileEntry[];
  destinationId: number | null;
  byId: ReadonlyMap<number, FileEntry>;
  viewerId: number | null;
}): MoveValidation {
  const { sources, destinationId, byId, viewerId } = options;
  const unchangedIds: number[] = [];
  const result: MoveValidation = {
    destinationId,
    ids: [],
    unchangedIds,
    error: null,
  };

  if (sources.length === 0) {
    result.error = "Select at least one file or folder to move.";
    return result;
  }

  const destination =
    destinationId === null ? null : (byId.get(destinationId) ?? null);

  if (destinationId !== null && !destination) {
    result.error = "The destination folder no longer exists.";
    return result;
  }

  if (destination && destination.kind !== "folder") {
    result.error = "Files can only be moved into a folder or the tree root.";
    return result;
  }

  if (destination && sources.some((source) => source.id === destination.id)) {
    result.error = "A folder cannot be moved inside itself.";
    return result;
  }

  const selectedFolders = sources.filter((source) => source.kind === "folder");

  if (
    destination &&
    selectedFolders.some((folder) =>
      isSameOrDescendantPath(destination.path, folder.path),
    )
  ) {
    result.error =
      "The destination is inside a selected folder. Pick a folder outside the selection.";
    return result;
  }

  // A selected folder already carries selected descendants.
  const deduped = sources.filter(
    (source) =>
      !sources.some(
        (other) =>
          other.id !== source.id &&
          other.kind === "folder" &&
          isSameOrDescendantPath(source.path, other.path),
      ),
  );

  for (const source of deduped) {
    if (!isEntryWritable(source, byId, viewerId)) {
      result.error = `"${source.name}" is read-only; only its owner can move it.`;
      return result;
    }
  }

  if (destination && !isEntryWritable(destination, byId, viewerId)) {
    result.error = `"${destination.name}" is read-only; only its owner can add items to it.`;
    return result;
  }

  const moving = deduped.filter((source) => source.parentId !== destinationId);
  const sameParent = deduped.filter(
    (source) => source.parentId === destinationId,
  );
  unchangedIds.push(...sameParent.map((source) => source.id));

  // No-op moves are skipped: the destination already holds every entry.
  if (moving.length === 0) return result;

  const names = new Map<string, FileEntry>();
  for (const source of moving) {
    const clash = names.get(source.name);
    if (clash) {
      result.error = `Two selected entries are both named "${source.name}". Rename one before moving them together.`;
      return result;
    }
    names.set(source.name, source);

    const existing = [...byId.values()].find(
      (candidate) =>
        candidate.parentId === destinationId &&
        candidate.name === source.name &&
        candidate.id !== source.id &&
        !moving.some((entry) => entry.id === candidate.id),
    );

    if (existing) {
      result.error = `"${source.name}" already exists in the destination.`;
      return result;
    }
  }

  result.ids = moving.map((source) => source.id);
  return result;
}

export interface MoveFailureLike {
  path: string;
  message: string;
}

/** One-line summary for a best-effort batch that partially failed. */
export function summarizeMoveFailures(
  failures: readonly MoveFailureLike[],
  total: number,
): string {
  return `${failures.length} of ${total} ${
    total === 1 ? "entry" : "entries"
  } could not be moved: ${failures
    .map((failure) => `${failure.path}: ${failure.message}`)
    .join("; ")}`;
}

/**
 * A selected folder already contains any selected descendants, so deleting
 * both would fail on the second call. Keep only the top-most selections.
 */
export function topLevelEntries(entries: readonly FileEntry[]): FileEntry[] {
  return entries.filter(
    (entry) =>
      !entries.some(
        (other) =>
          other.id !== entry.id &&
          other.kind === "folder" &&
          isSameOrDescendantPath(entry.path, other.path),
      ),
  );
}
