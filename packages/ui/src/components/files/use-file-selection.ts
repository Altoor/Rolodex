"use client";

import { useMemo, useState } from "react";
import {
  selectionRangeIds,
  toggleSelection,
  visibleSelectionIds,
} from "./file-selection-model";
import { getAncestors, type FileEntry, type FileTreeNode } from "./types";

/**
 * Owns the selected entries, the range anchor, expanded folders, and the
 * unsaved-editor guard.
 *
 * `selectedIds` holds the live selection (stale ids are filtered out during
 * render, so live refreshes keep the selection stable). `anchorId` is where a
 * Shift+click range starts; `primaryId` is the entry the user focused last,
 * which single-entry consumers fall back to when the anchor disappears.
 */
export function useFileSelection(
  byId: ReadonlyMap<number, FileEntry>,
  tree: FileTreeNode[],
) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(
    () => new Set<number>(),
  );
  const [anchorId, setAnchorId] = useState<number | null>(null);
  const [primaryId, setPrimaryId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(
    () => new Set<number>(),
  );
  const [dirtyEntryId, setDirtyEntryId] = useState<number | null>(null);

  const visibleIds = useMemo(
    () => visibleSelectionIds(tree, expandedIds),
    [tree, expandedIds],
  );

  // Selection is keyed by id, so it survives live refetches. Stale ids are
  // filtered during render rather than written back from an effect, which
  // also means the anchor moves to the first surviving selection immediately.
  const visibleSelectedIds = useMemo(
    () => new Set([...selectedIds].filter((id) => byId.has(id))),
    [byId, selectedIds],
  );
  const fallbackId = visibleSelectedIds.values().next().value as
    number | undefined;
  const visibleAnchorId =
    anchorId !== null && byId.has(anchorId) ? anchorId : (fallbackId ?? null);
  const visiblePrimaryId =
    primaryId !== null && byId.has(primaryId)
      ? primaryId
      : (fallbackId ?? null);
  const visibleDirtyEntryId =
    dirtyEntryId !== null && byId.has(dirtyEntryId) ? dirtyEntryId : null;

  const selectedEntries = useMemo(() => {
    const ordered = visibleIds.flatMap((id) => {
      const entry = visibleSelectedIds.has(id) ? byId.get(id) : undefined;
      return entry ? [entry] : [];
    });

    // Selected entries under a collapsed folder are still selected even
    // though they are not in the visible order.
    if (ordered.length === visibleSelectedIds.size) return ordered;

    const visible = new Set(ordered.map((entry) => entry.id));
    const remaining = [...visibleSelectedIds]
      .flatMap((id) => {
        if (visible.has(id)) return [];
        const entry = byId.get(id);
        return entry ? [entry] : [];
      })
      .sort((left, right) => left.name.localeCompare(right.name));

    return [...ordered, ...remaining];
  }, [byId, visibleSelectedIds, visibleIds]);

  const primaryEntry =
    visiblePrimaryId === null ? undefined : byId.get(visiblePrimaryId);

  const selectedEntry =
    visibleSelectedIds.size === 1
      ? byId.get(visibleSelectedIds.values().next().value as number)
      : undefined;

  const ancestors = useMemo(
    () => (selectedEntry ? getAncestors(selectedEntry.id, byId) : []),
    [byId, selectedEntry],
  );

  const expandAncestors = (id: number) => {
    const ancestorIds = getAncestors(id, byId).map((entry) => entry.id);

    setExpandedIds((current) => {
      const next = new Set(current);
      for (const ancestorId of ancestorIds) next.add(ancestorId);
      return next;
    });
  };

  const expandFolder = (id: number) => {
    const ancestorIds = getAncestors(id, byId).map((entry) => entry.id);

    setExpandedIds((current) => {
      const next = new Set(current);
      for (const ancestorId of ancestorIds) next.add(ancestorId);
      next.add(id);
      return next;
    });
  };

  const expandFolders = (ids: Iterable<number>) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      for (const id of ids) next.add(id);
      return next;
    });
  };

  const toggleFolder = (id: number, open: boolean) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  /** Plain click: select exactly one entry and reset the range anchor. */
  const selectSingle = (id: number) => {
    setSelectedIds(new Set([id]));
    setAnchorId(id);
    setPrimaryId(id);
  };

  /** The visible ids a Shift+click range would cover. */
  const rangeIds = (id: number): number[] =>
    selectionRangeIds(visibleAnchorId, id, visibleIds);

  /** Shift+click: select the contiguous visible range from the anchor. */
  const selectRange = (id: number) => {
    if (visibleAnchorId === null) {
      selectSingle(id);
      return;
    }

    setSelectedIds(new Set(rangeIds(id)));
    setPrimaryId(id);
  };

  /** Cmd/Ctrl+click: toggle one entry and leave the anchor in place. */
  const toggle = (id: number) => {
    setSelectedIds((current) =>
      toggleSelection(
        new Set([...current].filter((entryId) => byId.has(entryId))),
        id,
      ),
    );
    setPrimaryId(id);
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setAnchorId(null);
    setPrimaryId(null);
  };

  const removeFromSelection = (ids: Iterable<number>) => {
    const removing = new Set(ids);

    setSelectedIds((current) => {
      const live = [...current].filter((id) => byId.has(id));
      const next = new Set(live.filter((id) => !removing.has(id)));
      return next.size === live.length ? current : next;
    });
  };

  /** Prompts before leaving an editor with unsaved changes. */
  const confirmLeaveDirty = (nextIds: Iterable<number> | number | null) => {
    if (visibleDirtyEntryId === null) return true;

    const ids =
      nextIds === null
        ? []
        : typeof nextIds === "number"
          ? [nextIds]
          : [...nextIds];

    // Keep the editor only when it stays the sole selection; adding another
    // entry replaces the single-entry preview just as leaving does.
    if (ids.length === 1 && ids[0] === visibleDirtyEntryId) return true;

    const confirmed = window.confirm("You have unsaved changes. Discard them?");

    if (confirmed) setDirtyEntryId(null);
    return confirmed;
  };

  return {
    selectedIds: visibleSelectedIds,
    selectedEntries,
    visibleIds,
    selectedEntry,
    primaryEntry,
    anchorId: visibleAnchorId,
    ancestors,
    expandedIds,
    dirtyEntryId: visibleDirtyEntryId,
    setSelectedIds,
    setDirtyEntryId,
    selectSingle,
    selectRange,
    rangeIds,
    toggle,
    clearSelection,
    removeFromSelection,
    expandAncestors,
    expandFolder,
    expandFolders,
    toggleFolder,
    confirmLeaveDirty,
  };
}
