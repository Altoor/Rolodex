import { FolderRoot, Lock } from "lucide-react";
import type { FileEntry } from "../types";

/** Badges shown at the far right of a folder row. */
export function FolderBadges({ entry }: { entry: FileEntry }) {
  if (!entry.private && !entry.root) return null;

  return (
    <>
      {entry.private ? (
        <span
          className="flex shrink-0 items-center text-muted-foreground"
          title="Private folder"
          role="img"
          aria-label="Private folder"
        >
          <Lock className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
      {entry.root ? (
        <span
          className="flex shrink-0 items-center text-muted-foreground"
          title="Root folder"
          role="img"
          aria-label="Root folder"
        >
          <FolderRoot className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </>
  );
}
