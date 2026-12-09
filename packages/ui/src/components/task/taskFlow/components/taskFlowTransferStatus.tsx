interface TaskFlowTransferStatusProps {
  exporting: boolean;
  importing: boolean;
  busy?: boolean;
  busyLabel?: string;
  error: string | null;
  notice: string | null;
}

/** Inline status line for task export/import feedback. */
export function TaskFlowTransferStatus({
  exporting,
  importing,
  busy = false,
  busyLabel = "Working…",
  error,
  notice,
}: TaskFlowTransferStatusProps) {
  if (exporting) {
    return <p className="text-xs text-muted-foreground">Preparing tasks…</p>;
  }
  if (importing) {
    return <p className="text-xs text-muted-foreground">Pasting tasks…</p>;
  }
  if (busy) {
    return <p className="text-xs text-muted-foreground">{busyLabel}</p>;
  }
  if (error) {
    return <p className="text-xs text-destructive">{error}</p>;
  }
  if (notice) {
    return <p className="text-xs text-muted-foreground">{notice}</p>;
  }
  return null;
}
