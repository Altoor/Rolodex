import { FolderRoot, Lock, ShieldCheck } from "lucide-react";
import type { FileEntry } from "../types";

/** Badges shown at the far right of a folder row. */
export function FolderBadges({ entry }: { entry: FileEntry }) {
  if (!entry.private && !entry.readOnly && !entry.root) return null;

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
      {entry.readOnly ? (
        <span
          className="flex shrink-0 items-center text-muted-foreground"
          title="Read-only folder"
          role="img"
          aria-label="Read-only"
        >
          <ShieldCheck className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
      {entry.root ? (
        <span
          className="flex shrink-0 items-center text-muted-foreground"
          title="Your search root"
          role="img"
          aria-label="Your search root"
        >
          <FolderRoot className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </>
  );
}
