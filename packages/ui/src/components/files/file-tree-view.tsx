"use client";

import { useMemo, type DragEvent, type KeyboardEvent } from "react";
import {
  File,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Folder,
} from "lucide-react";
import {
  FileTree,
  FileTreeFile,
  FileTreeFolder,
} from "#components/ui/file-tree";
import { FolderBadges } from "./atoms/folder-badges";
import { LockBadge } from "./atoms/lock-badge";
import { FileDownloadButton } from "./file-download-button";
import { hasInternalFileDrag, writeDraggedIds } from "./file-drag";
import { flattenVisibleTree, type FileEntry, type FileTreeNode } from "./types";

export interface FileSelectModifiers {
  /** Shift+click selects the contiguous visible range from the anchor. */
  range: boolean;
  /** Cmd/Ctrl+click toggles one entry without moving the anchor. */
  toggle: boolean;
}

interface FileTreeViewProps {
  nodes: FileTreeNode[];
  selectedIds: ReadonlySet<number>;
  expandedIds: ReadonlySet<number>;
  onSelect: (entry: FileTreeNode, modifiers: FileSelectModifiers) => void;
  onToggle: (id: number, open: boolean) => void;
  /** Starts a drag; returns the ids to move (selection or the dragged row). */
  onDragStart: (id: number) => number[];
  onDragEnd: () => void;
  /** Unified drop handler: internal move or external upload. */
  onDrop: (dataTransfer: DataTransfer, targetFolderId: number | null) => void;
  /** A drop on a file row is invalid and must not bubble to the tree root. */
  onInvalidDrop: () => void;
  dragOverId?: number | null;
  onFolderDragOver?: (id: number) => void;
  onFolderDragLeave?: (id: number) => void;
}

function FileEntryIcon({ entry }: { entry: FileEntry }) {
  if (entry.kind === "folder") {
    return <Folder className="size-4" />;
  }

  switch (entry.fileType) {
    case "image":
      return <FileImage className="size-4" />;
    case "audio":
      return <FileAudio className="size-4" />;
    case "video":
      return <FileVideo className="size-4" />;
    case "plaintext":
    case "text":
      return <FileText className="size-4" />;
    default:
      return <File className="size-4" />;
  }
}

function flattenNodes(nodes: FileTreeNode[]): FileTreeNode[] {
  return nodes.flatMap((node) => [node, ...flattenNodes(node.children)]);
}

function focusRow(id: number) {
  requestAnimationFrame(() => {
    const row = document.querySelector<HTMLElement>(
      `[data-file-tree-value="${id}"]`,
    );
    row?.focus();
  });
}

export function FileTreeView({
  nodes,
  selectedIds,
  expandedIds,
  onSelect,
  onToggle,
  onDragStart,
  onDragEnd,
  onDrop,
  onInvalidDrop,
  dragOverId,
  onFolderDragOver,
  onFolderDragLeave,
}: FileTreeViewProps) {
  const entriesById = useMemo(() => {
    const map = new Map<number, FileTreeNode>();
    for (const node of flattenNodes(nodes)) map.set(node.id, node);
    return map;
  }, [nodes]);

  const visibleIds = useMemo(
    () => flattenVisibleTree(nodes, expandedIds).map((node) => node.id),
    [nodes, expandedIds],
  );

  const selectedValues = useMemo(
    () => new Set([...selectedIds].map((id) => String(id))),
    [selectedIds],
  );

  const handleSelect = (
    entry: FileTreeNode,
    event: React.MouseEvent<HTMLElement>,
  ) => {
    onSelect(entry, {
      range: event.shiftKey,
      toggle: event.metaKey || event.ctrlKey,
    });
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    entry: FileTreeNode,
  ) => {
    const index = visibleIds.indexOf(entry.id);

    // Expand/collapse is separate from selection: left/right or the chevron
    // change the folder, while Enter/Space/click only select it.
    if (
      entry.kind === "folder" &&
      (event.key === "ArrowRight" || event.key === "ArrowLeft")
    ) {
      event.preventDefault();
      onToggle(entry.id, event.key === "ArrowRight");
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      const nextId = visibleIds[index + offset];
      if (nextId === undefined) return;

      const next = entriesById.get(nextId);
      if (!next) return;

      onSelect(next, { range: event.shiftKey, toggle: false });
      focusRow(nextId);
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const nextId =
        event.key === "Home"
          ? visibleIds[0]
          : visibleIds[visibleIds.length - 1];
      if (nextId === undefined) return;

      const next = entriesById.get(nextId);
      if (!next) return;

      onSelect(next, { range: event.shiftKey, toggle: false });
      focusRow(nextId);
      return;
    }

    if (event.key === " " && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      onSelect(entry, { range: false, toggle: true });
    }
  };

  const handleDragStart = (
    event: DragEvent<HTMLButtonElement>,
    entry: FileTreeNode,
  ) => {
    const ids = onDragStart(entry.id);
    if (ids.length === 0) {
      event.preventDefault();
      return;
    }

    writeDraggedIds(event.dataTransfer, ids);
    event.dataTransfer.setDragImage(
      event.currentTarget,
      event.currentTarget.offsetWidth / 2,
      16,
    );
  };

  const renderNode = (node: FileTreeNode) => {
    const icon = <FileEntryIcon entry={node} />;
    const value = String(node.id);
    const dragProps = {
      draggable: true,
      onDragStart: (event: DragEvent<HTMLButtonElement>) =>
        handleDragStart(event, node),
      onDragEnd,
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) =>
        handleKeyDown(event, node),
      className: "cursor-grab active:cursor-grabbing",
    };

    if (node.kind === "folder") {
      return (
        <FileTreeFolder
          key={node.id}
          name={node.name}
          value={value}
          icon={icon}
          actions={
            node.private || node.readOnly || node.root ? (
              <FolderBadges entry={node} />
            ) : (
              <LockBadge entry={node} />
            )
          }
          open={expandedIds.has(node.id)}
          onOpenChange={(open) => onToggle(node.id, open)}
          dropTarget={dragOverId === node.id}
          onDragOver={(event) => {
            const internal = hasInternalFileDrag(event.dataTransfer);
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = internal ? "move" : "copy";
            onFolderDragOver?.(node.id);
          }}
          onDragLeave={(event) => {
            event.stopPropagation();
            if (
              event.relatedTarget instanceof Node &&
              event.currentTarget.contains(event.relatedTarget)
            ) {
              return;
            }
            onFolderDragLeave?.(node.id);
          }}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onFolderDragLeave?.(node.id);
            onDrop(event.dataTransfer, node.id);
          }}
          {...dragProps}
        >
          {node.children.map(renderNode)}
        </FileTreeFolder>
      );
    }

    return (
      <FileTreeFile
        key={node.id}
        name={node.name}
        value={value}
        icon={icon}
        actions={
          <div className="flex items-center gap-1">
            <LockBadge entry={node} />
            <FileDownloadButton
              entry={node}
              iconOnly
              variant="ghost"
              size="icon-xs"
            />
          </div>
        }
        onDragOver={(event) => {
          // Files are not move targets. Stop the event so it cannot fall
          // through to the tree-root drop handler.
          event.preventDefault();
          event.stopPropagation();
          event.dataTransfer.dropEffect = "none";
        }}
        onDragLeave={(event) => {
          event.stopPropagation();
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onInvalidDrop();
        }}
        {...dragProps}
      />
    );
  };

  return (
    <FileTree
      selectedValues={selectedValues}
      onSelect={(value, event) => {
        const entry = entriesById.get(Number(value));
        if (entry) handleSelect(entry, event);
      }}
      aria-label="Files"
    >
      {nodes.map(renderNode)}
    </FileTree>
  );
}
