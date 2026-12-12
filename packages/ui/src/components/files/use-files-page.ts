"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_FILE_ENTRIES } from "@repo/queries/files/file-queries";
import { INDEX_FILE_TREE } from "@repo/queries/files/file-mutations";
import { useAuth } from "../auth/auth-provider";
import {
  isEntryWritable,
  summarizeMoveFailures,
  topLevelEntries,
  validateMove,
} from "./file-access";
import { useFileActions } from "./file-actions";
import { readDraggedIds } from "./file-drag";
import type { MoveFolderOption } from "./file-move-dialog";
import type { FileSelectModifiers } from "./file-tree-view";
import { useFileLiveRefresh } from "./use-file-live-refresh";
import { useFileSelection } from "./use-file-selection";
import {
  buildFileTree,
  toFileEntry,
  type FileEntry,
  type FileTreeNode,
} from "./types";

const DELETE_ENTRY_FAILURE = (count: number, total: number) =>
  `${count} of ${total} selected ${
    total === 1 ? "entry" : "entries"
  } could not be deleted.`;

/**
 * Owns the files page data and actions. Selection, expansion, and live refresh
 * live in their own hooks; this hook composes them with the file mutations.
 */
export function useFilesPage() {
  const { user } = useAuth();
  const viewerId = user?.id ?? null;
  const [refreshError, setRefreshError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [editingMetadata, setEditingMetadata] = useState(false);
  const [createKind, setCreateKind] = useState<"file" | "folder" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [rootDragOver, setRootDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data, loading, error, refetch } = useQuery(GET_FILE_ENTRIES, {
    fetchPolicy: "cache-and-network",
  });
  const [indexFileTree, { loading: refreshing }] = useMutation(INDEX_FILE_TREE);
  const fileActions = useFileActions();
  const liveNotice = useFileLiveRefresh(refetch);

  const entries = useMemo(
    () =>
      (data?.fileEntries ?? []).flatMap((fragment) => {
        const entry = toFileEntry(fragment);
        return entry ? [entry] : [];
      }),
    [data],
  );

  const byId = useMemo(
    () => new Map<number, FileEntry>(entries.map((entry) => [entry.id, entry])),
    [entries],
  );
  const tree = useMemo(() => buildFileTree(entries), [entries]);

  const selection = useFileSelection(byId, tree);
  const {
    selectedEntry,
    selectedEntries,
    selectedIds,
    ancestors,
    primaryEntry,
  } = selection;
  const selectedCount = selectedEntries.length;
  const deleteTargets = useMemo(
    () => topLevelEntries(selectedEntries),
    [selectedEntries],
  );
  const lockedSelection = useMemo(
    () =>
      selectedEntries.filter(
        (entry) => !isEntryWritable(entry, byId, viewerId),
      ),
    [byId, selectedEntries, viewerId],
  );
  const moveFolderOptions = useMemo<MoveFolderOption[]>(() => {
    const selectedFolders = selectedEntries.filter(
      (entry) => entry.kind === "folder",
    );

    return entries
      .filter((entry) => entry.kind === "folder")
      .sort((left, right) => left.path.localeCompare(right.path))
      .map((entry) => {
        const insideSelection = selectedFolders.some(
          (folder) =>
            entry.path === folder.path ||
            entry.path.startsWith(`${folder.path}/`),
        );

        if (insideSelection) {
          return { entry, disabledReason: "inside the selection" };
        }

        if (!isEntryWritable(entry, byId, viewerId)) {
          return { entry, disabledReason: "read-only" };
        }

        return { entry, disabledReason: null };
      });
  }, [byId, entries, selectedEntries, viewerId]);

  const moveDefaultDestinationId = useMemo(() => {
    if (selectedEntries.length === 0) return null;

    const firstParent = selectedEntries[0]?.parentId ?? null;
    return selectedEntries.every((entry) => entry.parentId === firstParent)
      ? firstParent
      : null;
  }, [selectedEntries]);

  // Selection is deliberately kept as-is across live refreshes; ids that
  // disappear are pruned by the selection hook.
  const targetFolderId =
    selectedCount === 1
      ? selectedEntry?.kind === "folder"
        ? selectedEntry.id
        : (selectedEntry?.parentId ?? null)
      : null;
  const targetFolderLabel =
    selectedCount === 1
      ? targetFolderId === null
        ? "the root folder"
        : `"${byId.get(targetFolderId)?.name ?? "folder"}"`
      : selectedCount === 0
        ? "the root folder"
        : "the root folder (multiple entries selected)";

  const applySelection = (
    nextIds: Iterable<number>,
    action: () => void,
  ): boolean => {
    if (!selection.confirmLeaveDirty(nextIds)) return false;

    action();
    setEditingMetadata(false);
    setActionError(null);
    return true;
  };

  const handleSelect = (
    entry: FileTreeNode,
    modifiers: FileSelectModifiers,
  ) => {
    if (modifiers.toggle) {
      const next = new Set(selectedIds);
      if (next.has(entry.id)) next.delete(entry.id);
      else next.add(entry.id);

      applySelection(next, () => selection.toggle(entry.id));
      return;
    }

    if (modifiers.range) {
      applySelection(selection.rangeIds(entry.id), () => {
        selection.expandAncestors(entry.id);
        selection.selectRange(entry.id);
      });
      return;
    }

    applySelection([entry.id], () => {
      selection.expandAncestors(entry.id);
      selection.selectSingle(entry.id);
    });
  };

  const handleBreadcrumbFolder = (id: number | null) => {
    if (!selection.confirmLeaveDirty(id === null ? [] : [id])) return;

    if (id === null) {
      selection.clearSelection();
      setEditingMetadata(false);
      return;
    }

    selection.expandFolder(id);
    selection.selectSingle(id);
    setEditingMetadata(false);
    setActionError(null);
  };

  const handleRefresh = async () => {
    setRefreshError(null);

    try {
      await indexFileTree({ variables: { apply: true } });
      await refetch();
    } catch (err) {
      setRefreshError(err);
    }
  };

  const handleCreate = async (kind: "file" | "folder", name: string) => {
    const parentId = targetFolderId;
    const created =
      kind === "folder"
        ? await fileActions.createFolder({ parentId, name })
        : await fileActions.createFile({ parentId, name, content: "" });

    await refetch();

    if (parentId !== null) selection.expandFolder(parentId);

    if (selection.confirmLeaveDirty([created.id])) {
      selection.selectSingle(created.id);
      setEditingMetadata(false);
      setActionError(null);
    }
  };

  const handleMetadataSave = async (values: {
    name: string;
    description: string;
    private?: boolean;
    root?: boolean;
    readOnly?: boolean;
  }) => {
    if (!selectedEntry) throw new Error("Select exactly one entry to edit.");

    const updated = await fileActions.updateEntry(selectedEntry.id, values);
    await refetch();
    selection.selectSingle(updated.id);
    setEditingMetadata(false);
  };

  const handleDelete = async () => {
    if (deleteTargets.length === 0) return;

    const results = await Promise.allSettled(
      deleteTargets.map((entry) =>
        fileActions.deleteEntry(entry.id, entry.kind === "folder"),
      ),
    );
    await refetch();

    const deletedIds = deleteTargets.flatMap((entry, index) =>
      results[index]?.status === "fulfilled" ? [entry.id] : [],
    );
    const failures = results.flatMap((result, index) =>
      result.status === "rejected"
        ? [
            `${deleteTargets[index]?.name ?? "entry"}: ${
              result.reason instanceof Error
                ? result.reason.message
                : String(result.reason)
            }`,
          ]
        : [],
    );

    selection.removeFromSelection(deletedIds);
    selection.setDirtyEntryId(null);
    setEditingMetadata(false);
    setActionError(null);

    if (failures.length > 0) {
      throw new Error(
        `${DELETE_ENTRY_FAILURE(failures.length, deleteTargets.length)} ${failures.join("; ")}`,
      );
    }
  };

  /**
   * Validates and moves entries as one best-effort batch, then refreshes once.
   * Destination and source permissions are checked on the client for a clear
   * message; the API repeats every check before touching the filesystem.
   */
  const performMove = async (
    sources: readonly FileEntry[],
    destinationId: number | null,
  ): Promise<void> => {
    const validation = validateMove({
      sources,
      destinationId,
      byId,
      viewerId,
    });

    if (validation.error) throw new Error(validation.error);
    if (validation.ids.length === 0) return;

    setMoving(true);
    setActionError(null);

    try {
      const result = await fileActions.moveEntries(
        validation.ids,
        destinationId,
      );
      await refetch();

      // Keep moved folders open so the user sees where they landed.
      if (destinationId !== null) selection.expandFolder(destinationId);
      for (const entry of result.moved) {
        if (entry.kind === "folder") selection.expandFolders([entry.id]);
      }

      if (result.failed.length > 0) {
        // The batch is best-effort: successful moves already happened, so the
        // dialog closes and the page reports exactly which entries failed.
        setActionError(
          new Error(
            summarizeMoveFailures(result.failed, validation.ids.length),
          ),
        );
      }
    } finally {
      setMoving(false);
      setDragOverId(null);
      setRootDragOver(false);
    }
  };

  const handleMoveSelected = async (destinationId: number | null) => {
    await performMove(selectedEntries, destinationId);
    setMoveOpen(false);
  };

  const handleSaveText = async (content: string) => {
    if (!selectedEntry) throw new Error("Select exactly one file to edit.");

    const updated = await fileActions.saveText(selectedEntry.id, content);
    await refetch();
    selection.selectSingle(updated.id);
  };

  const handleUpload = async (files: File[], parentId: number | null) => {
    if (files.length === 0 || uploading) return;

    setUploading(true);
    setActionError(null);

    try {
      const uploaded = await fileActions.uploadFiles(files, parentId);
      await refetch();

      if (parentId !== null) selection.expandFolder(parentId);

      const first = uploaded[0];
      if (first && selection.confirmLeaveDirty([first.id])) {
        selection.selectSingle(first.id);
        setEditingMetadata(false);
      }
    } catch (err) {
      // Some files may have landed before an error; refresh before showing it.
      await refetch().catch(() => undefined);
      setActionError(err);
    } finally {
      setUploading(false);
      setDragOverId(null);
      setRootDragOver(false);
    }
  };

  const handleRunnerUploaded = async (uploaded: FileEntry[]) => {
    await refetch();

    if (targetFolderId !== null) selection.expandFolder(targetFolderId);

    const first = uploaded[0];
    if (first && selection.confirmLeaveDirty([first.id])) {
      selection.selectSingle(first.id);
      setEditingMetadata(false);
      setActionError(null);
    }
  };

  /** External drops stay uploads (copies), never internal moves. */
  const handleUploadDrop = (
    dataTransfer: DataTransfer,
    parentId: number | null,
  ) => {
    const items = Array.from(dataTransfer.items);
    const hasDirectory = items.some((item) => {
      const entry = item.webkitGetAsEntry?.();
      return entry?.isDirectory === true;
    });

    if (hasDirectory) {
      setActionError(
        new Error("Folder upload is not supported yet. Drop files instead."),
      );
      return;
    }

    const files = Array.from(dataTransfer.files);
    if (files.length > 0) void handleUpload(files, parentId);
  };

  const handleDrop = (dataTransfer: DataTransfer, parentId: number | null) => {
    setDragOverId(null);
    setRootDragOver(false);

    if (moving) return;

    const draggedIds = readDraggedIds(dataTransfer);

    // `null` means an external file upload; an internal drag uses our custom
    // type even when the selection became stale.
    if (draggedIds === null) {
      handleUploadDrop(dataTransfer, parentId);
      return;
    }

    const sources = draggedIds.flatMap((id) => {
      const entry = byId.get(id);
      return entry ? [entry] : [];
    });

    if (sources.length === 0) {
      setActionError(new Error("The dragged entries are no longer available."));
      return;
    }

    void performMove(sources, parentId).catch((err: unknown) => {
      setActionError(err);
    });
  };

  const handleDragStartEntry = (id: number): number[] => {
    if (!selectedIds.has(id)) {
      if (!selection.confirmLeaveDirty([id])) return [];

      selection.selectSingle(id);
      setEditingMetadata(false);
      setActionError(null);
      return [id];
    }

    return topLevelEntries(selectedEntries).map((entry) => entry.id);
  };

  const handleDragEnd = () => {
    setDragOverId(null);
    setRootDragOver(false);
  };

  const handleInvalidDrop = () => {
    setDragOverId(null);
    setRootDragOver(false);
    setActionError(
      new Error(
        "Drop entries onto a folder row or the tree root. File rows are not move targets.",
      ),
    );
  };

  const handlePreviewDirtyChange = (dirty: boolean) => {
    selection.setDirtyEntryId(dirty ? (selectedEntry?.id ?? null) : null);
  };

  return {
    entries,
    tree,
    selectedEntry,
    selectedEntries,
    selectedIds,
    selectedCount,
    primaryEntry,
    ancestors,
    loading,
    loadingEntries: loading && entries.length === 0,
    error,
    refetch,
    liveNotice,
    refreshError,
    actionError,
    refreshing,
    uploading,
    moving,
    expandedIds: selection.expandedIds,
    dragOverId,
    rootDragOver,
    editingMetadata,
    createKind,
    setCreateKind,
    deleteOpen,
    setDeleteOpen,
    deleteTargets,
    moveOpen,
    setMoveOpen,
    moveFolderOptions,
    moveDefaultDestinationId,
    lockedSelection,
    targetFolderId,
    targetFolderLabel,
    handleSelect,
    handleToggle: selection.toggleFolder,
    handleBreadcrumbFolder,
    handleRefresh,
    handleCreate,
    handleMetadataSave,
    handleDelete,
    handleMoveSelected,
    handleSaveText,
    handleUpload,
    handleRunnerUploaded,
    handleDrop,
    handleDragStartEntry,
    handleDragEnd,
    handleInvalidDrop,
    handlePreviewDirtyChange,
    clearSelection: selection.clearSelection,
    startEditingMetadata: () => {
      if (selectedCount !== 1) return;
      setEditingMetadata(true);
      setActionError(null);
    },
    cancelEditingMetadata: () => setEditingMetadata(false),
    setDragOverId,
    setRootDragOver,
  };
}
