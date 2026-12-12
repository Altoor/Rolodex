/**
 * Custom dataTransfer type for internal file-tree moves. External uploads
 * only ever carry `Files`, so checking this type keeps a drag from becoming an
 * upload (and an upload from becoming a move).
 */
export const FILE_DRAG_TYPE = "application/x-rolodex-file-ids";

export function hasInternalFileDrag(dataTransfer: DataTransfer): boolean {
  return Array.from(dataTransfer.types).includes(FILE_DRAG_TYPE);
}

export function writeDraggedIds(
  dataTransfer: DataTransfer,
  ids: readonly number[],
): void {
  dataTransfer.setData(FILE_DRAG_TYPE, JSON.stringify(ids));
  dataTransfer.effectAllowed = "move";
}

/**
 * Reads ids from an internal drag. Returns `null` for external uploads and an
 * empty array for a malformed payload so callers can tell them apart.
 */
export function readDraggedIds(dataTransfer: DataTransfer): number[] | null {
  if (!hasInternalFileDrag(dataTransfer)) return null;

  const raw = dataTransfer.getData(FILE_DRAG_TYPE);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value),
    );
  } catch {
    return [];
  }
}
