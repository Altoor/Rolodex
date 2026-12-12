import { cn } from "cn";
import { EmptyState } from "#components/feedback/empty-state";
import { LoadingState } from "#components/feedback/loading-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { FileTreeView, type FileSelectModifiers } from "./file-tree-view";
import { FilesToolbar } from "./files-toolbar";
import { hasInternalFileDrag } from "./file-drag";
import type { FileTreeNode } from "./types";

interface FileTreeCardProps {
  tree: FileTreeNode[];
  entryCount: number;
  loading: boolean;
  selectedIds: ReadonlySet<number>;
  expandedIds: ReadonlySet<number>;
  dragOverId: number | null;
  rootDragOver: boolean;
  uploading: boolean;
  refreshing: boolean;
  onSelect: (entry: FileTreeNode, modifiers: FileSelectModifiers) => void;
  onToggle: (id: number, open: boolean) => void;
  onDrop: (dataTransfer: DataTransfer, parentId: number | null) => void;
  onInvalidDrop: () => void;
  onDragStartEntry: (id: number) => number[];
  onDragEnd: () => void;
  onDragOverFolder: (id: number) => void;
  onDragLeaveFolder: (id: number) => void;
  onRootDragOver: () => void;
  onRootDragLeave: () => void;
  onCreateFolder: () => void;
  onCreateFile: () => void;
  onUpload: (files: File[]) => void;
  onRefresh: () => void;
}

export function FileTreeCard({
  tree,
  entryCount,
  loading,
  selectedIds,
  expandedIds,
  dragOverId,
  rootDragOver,
  uploading,
  refreshing,
  onSelect,
  onToggle,
  onDrop,
  onInvalidDrop,
  onDragStartEntry,
  onDragEnd,
  onDragOverFolder,
  onDragLeaveFolder,
  onRootDragOver,
  onRootDragLeave,
  onCreateFolder,
  onCreateFile,
  onUpload,
  onRefresh,
}: FileTreeCardProps) {
  return (
    <Card className="lg:sticky lg:top-4 lg:self-start">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>File tree</CardTitle>
          <FilesToolbar
            uploading={uploading}
            refreshing={refreshing}
            onCreateFolder={onCreateFolder}
            onCreateFile={onCreateFile}
            onUpload={onUpload}
            onRefresh={onRefresh}
          />
        </div>
        <CardDescription>
          Click to select, Shift+click for a range, and Cmd/Ctrl+click to
          toggle. Drag selected entries onto a folder or the tree root to move
          them; dropping files from your computer uploads copies. Refresh
          indexes the files/ directory.
        </CardDescription>
      </CardHeader>
      <CardContent
        className={cn(
          "max-h-[65vh] overflow-auto rounded-lg transition-colors",
          rootDragOver && "bg-primary/5 ring-2 ring-primary/40",
        )}
        onDragOver={(event) => {
          const internal = hasInternalFileDrag(event.dataTransfer);
          event.preventDefault();
          event.dataTransfer.dropEffect = internal ? "move" : "copy";
          onRootDragOver();
        }}
        onDragLeave={(event) => {
          if (
            event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget)
          ) {
            return;
          }
          onRootDragLeave();
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onRootDragLeave();
          onDrop(event.dataTransfer, null);
        }}
      >
        {loading ? (
          <LoadingState label="Loading files…" />
        ) : entryCount === 0 ? (
          <EmptyState
            title="No files yet"
            description="Create a folder or file, upload a file, or drop files here."
          />
        ) : (
          <FileTreeView
            nodes={tree}
            selectedIds={selectedIds}
            expandedIds={expandedIds}
            onSelect={onSelect}
            onToggle={onToggle}
            onDragStart={onDragStartEntry}
            onDragEnd={onDragEnd}
            onDrop={onDrop}
            onInvalidDrop={onInvalidDrop}
            dragOverId={dragOverId}
            onFolderDragOver={onDragOverFolder}
            onFolderDragLeave={onDragLeaveFolder}
          />
        )}
      </CardContent>
    </Card>
  );
}
