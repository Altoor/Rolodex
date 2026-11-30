"use client";

import { useState } from "react";
import { ErrorState } from "#components/feedback/error-state";
import { Button } from "#components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import type { FileEntry } from "./types";

interface DeleteEntryDialogProps {
  entries: readonly FileEntry[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => Promise<void>;
}

export function DeleteEntryDialog({
  entries,
  open,
  onOpenChange,
  onDelete,
}: DeleteEntryDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (entries.length === 0) return null;

  const count = entries.length;
  const single = count === 1 ? entries[0] : null;
  const isFolder = single?.kind === "folder";
  const includesFolder = entries.some((entry) => entry.kind === "folder");

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);

    try {
      await onDelete();
      onOpenChange(false);
    } catch (err) {
      setError(err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {single
              ? `Delete ${isFolder ? "folder" : "file"}?`
              : `Delete ${count} entries?`}
          </DialogTitle>
          <DialogDescription>
            {single
              ? isFolder
                ? `This permanently deletes "${single.name}" and everything inside it. This cannot be undone.`
                : `This permanently deletes "${single.name}". This cannot be undone.`
              : `This permanently deletes the ${count} selected entries${
                  includesFolder
                    ? " and everything inside the selected folders"
                    : ""
                }. This cannot be undone.`}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <ErrorState title="Could not delete the entry" error={error} />
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(null);
              onOpenChange(false);
            }}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              void handleDelete();
            }}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
