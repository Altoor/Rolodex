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
import { Label } from "#components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import type { FileEntry } from "./types";

export interface MoveFolderOption {
  entry: FileEntry;
  disabledReason: string | null;
}

interface FileMoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedEntries: readonly FileEntry[];
  folders: readonly MoveFolderOption[];
  defaultDestinationId: number | null;
  onMove: (destinationId: number | null) => Promise<void>;
}

const ROOT_VALUE = "root";

export function FileMoveDialog({
  open,
  onOpenChange,
  selectedEntries,
  folders,
  defaultDestinationId,
  onMove,
}: FileMoveDialogProps) {
  const [destination, setDestination] = useState<string>(
    defaultDestinationId === null ? ROOT_VALUE : String(defaultDestinationId),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const handleMove = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await onMove(destination === ROOT_VALUE ? null : Number(destination));
      onOpenChange(false);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Move {selectedEntries.length}{" "}
            {selectedEntries.length === 1 ? "entry" : "entries"}
          </DialogTitle>
          <DialogDescription>
            Choose a destination folder. Entries already in that folder are
            skipped. Read-only folders and folders inside the selection cannot
            be used.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="move-destination">Destination</Label>
          <Select
            value={destination}
            onValueChange={(value) => {
              if (value !== null) setDestination(value);
            }}
            disabled={submitting}
          >
            <SelectTrigger id="move-destination" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ROOT_VALUE}>Tree root</SelectItem>
              {folders.map(({ entry, disabledReason }) => (
                <SelectItem
                  key={entry.id}
                  value={String(entry.id)}
                  disabled={disabledReason !== null}
                >
                  {entry.path}
                  {disabledReason ? ` — ${disabledReason}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error ? (
          <ErrorState title="Could not move the entries" error={error} />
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
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              void handleMove();
            }}
            disabled={submitting}
          >
            {submitting ? "Moving…" : "Move"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
