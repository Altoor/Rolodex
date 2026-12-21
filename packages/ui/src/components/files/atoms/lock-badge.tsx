import { ShieldCheck } from "lucide-react";
import type { FileEntry } from "../types";

/**
 * A lock icon shown next to read-only entries.  The badge is invisible when
 * the entry is not read-only.
 */
export function LockBadge({ entry }: { entry: FileEntry }) {
  if (!entry.readOnly) return null;

  return (
    <span
      className="flex shrink-0 items-center text-muted-foreground"
      title="Read-only; only its owner can change it"
      role="img"
      aria-label="Read-only"
    >
      <ShieldCheck className="size-3.5" aria-hidden="true" />
    </span>
  );
}
