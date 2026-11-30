"use client";

import { FolderInput, Trash2, X } from "lucide-react";
import { Button } from "#components/ui/button";
import type { FileEntry } from "./types";

interface FileMultiSelectionProps {
  entries: readonly FileEntry[];
  lockedEntries: readonly FileEntry[];
  moving: boolean;
  onMove: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export function FileMultiSelection({
  entries,
  lockedEntries,
  moving,
  onMove,
  onDelete,
  onClear,
}: FileMultiSelectionProps) {
  const folders = entries.filter((entry) => entry.kind === "folder").length;
  const files = entries.length - folders;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-medium">{entries.length} selected</h2>
        <p className="text-sm text-muted-foreground">
          {files > 0 ? `${files} file${files === 1 ? "" : "s"}` : null}
          {files > 0 && folders > 0 ? " and " : null}
          {folders > 0 ? `${folders} folder${folders === 1 ? "" : "s"}` : null}.
          Drag them onto a folder or the tree root, or use Move.
        </p>
      </div>

      <ul className="max-h-48 overflow-auto rounded-md border text-sm">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center justify-between gap-2 border-b px-2 py-1.5 last:border-b-0"
          >
            <span className="min-w-0 truncate">{entry.path}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {entry.kind}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">
        Preview and metadata editing are available when exactly one entry is
        selected. Shift+click selects a range; Cmd/Ctrl+click toggles one entry.
      </p>

      {lockedEntries.length > 0 ? (
        <p className="text-xs text-destructive" role="status">
          {lockedEntries.length}{" "}
          {lockedEntries.length === 1 ? "entry is" : "entries are"} read-only
          for you. Moving or deleting{" "}
          {lockedEntries.length === 1 ? "it" : "them"} will be rejected.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onMove}
          disabled={moving}
        >
          <FolderInput />
          {moving ? "Moving…" : "Move…"}
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onDelete}
          disabled={moving}
        >
          <Trash2 />
          Delete…
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          <X />
          Clear selection
        </Button>
      </div>
    </div>
  );
}
