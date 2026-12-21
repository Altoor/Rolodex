import { flattenVisibleTree, type FileTreeNode } from "./types";

/**
 * Pure selection helpers shared by the tree hook and its tests.
 *
 * Ranges use the visible display order only: descendants of a collapsed
 * folder are not selected by Shift+click.
 */

export function visibleSelectionIds(
  tree: FileTreeNode[],
  expandedIds: ReadonlySet<number>,
): number[] {
  return flattenVisibleTree(tree, expandedIds).map((node) => node.id);
}

/** IDs covered by a Shift+click from `anchorId` to `targetId`. */
export function selectionRangeIds(
  anchorId: number | null,
  targetId: number,
  visibleIds: readonly number[],
): number[] {
  if (anchorId === null) return [targetId];

  const from = visibleIds.indexOf(anchorId);
  const to = visibleIds.indexOf(targetId);

  if (from === -1 || to === -1) return [targetId];

  const [start, end] = from <= to ? [from, to] : [to, from];
  return visibleIds.slice(start, end + 1);
}

/** Cmd/Ctrl+click toggles one id and keeps every other selection. */
export function toggleSelection(
  selectedIds: ReadonlySet<number>,
  id: number,
): Set<number> {
  const next = new Set(selectedIds);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
