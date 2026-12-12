import { EmptyState } from "#components/feedback/empty-state";
import { LoadingState } from "#components/feedback/loading-state";
import { Card, CardContent } from "#components/ui/card";
import { Separator } from "#components/ui/separator";
import { FileMetadataEditor } from "./file-metadata-editor";
import { FileMetadata } from "./file-metadata";
import { FileMultiSelection } from "./file-multi-selection";
import { FilePreview } from "./file-preview";
import { FilePreviewHeader } from "./file-preview-header";
import type { FileEntry } from "./types";

interface FilePreviewCardProps {
  entry: FileEntry | undefined;
  selectedEntries: readonly FileEntry[];
  lockedEntries: readonly FileEntry[];
  ancestors: FileEntry[];
  entryCount: number;
  loading: boolean;
  moving: boolean;
  editingMetadata: boolean;
  onSelectFolder: (id: number | null) => void;
  onEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onMove: () => void;
  onClearSelection: () => void;
  onSaveMetadata: (values: {
    name: string;
    description: string;
    private?: boolean;
    root?: boolean;
  }) => Promise<void>;
  onSaveText: (content: string) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
}

export function FilePreviewCard({
  entry,
  selectedEntries,
  lockedEntries,
  ancestors,
  entryCount,
  loading,
  moving,
  editingMetadata,
  onSelectFolder,
  onEdit,
  onCancelEdit,
  onDelete,
  onMove,
  onClearSelection,
  onSaveMetadata,
  onSaveText,
  onDirtyChange,
}: FilePreviewCardProps) {
  const isEntryLocked = entry
    ? lockedEntries.some((locked) => locked.id === entry.id)
    : false;

  return (
    <Card className="min-h-[28rem]">
      <CardContent className="flex flex-col gap-4">
        {loading ? (
          <LoadingState label="Loading files…" />
        ) : selectedEntries.length > 1 ? (
          <FileMultiSelection
            entries={selectedEntries}
            lockedEntries={lockedEntries}
            moving={moving}
            onMove={onMove}
            onDelete={onDelete}
            onClear={onClearSelection}
          />
        ) : entry ? (
          <>
            {editingMetadata ? (
              <FileMetadataEditor
                entry={entry}
                onSave={onSaveMetadata}
                onCancel={onCancelEdit}
              />
            ) : (
              <FilePreviewHeader
                entry={entry}
                ancestors={ancestors}
                locked={isEntryLocked}
                onSelectFolder={onSelectFolder}
                onEdit={onEdit}
                onDelete={onDelete}
                onMove={onMove}
              />
            )}
            <Separator />
            <FilePreview
              key={entry.id}
              entry={entry}
              onSaveText={isEntryLocked ? undefined : onSaveText}
              onDirtyChange={onDirtyChange}
            />
            <Separator />
            <FileMetadata entry={entry} />
          </>
        ) : (
          <EmptyState
            title={entryCount === 0 ? "No files yet" : "Select a file"}
            description={
              entryCount === 0
                ? "Create a folder or file, upload a file, or drop files here."
                : "Choose a file from the tree to preview and edit it."
            }
          />
        )}
      </CardContent>
    </Card>
  );
}
