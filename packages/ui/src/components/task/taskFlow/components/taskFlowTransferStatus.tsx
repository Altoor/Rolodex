interface TaskFlowTransferStatusProps {
  exporting: boolean;
  importing: boolean;
  error: string | null;
  notice: string | null;
}

/** Inline status line for task export/import feedback. */
export function TaskFlowTransferStatus({
  exporting,
  importing,
  error,
  notice,
}: TaskFlowTransferStatusProps) {
  if (exporting) {
    return <p className="text-xs text-muted-foreground">Preparing tasks…</p>;
  }
  if (importing) {
    return <p className="text-xs text-muted-foreground">Pasting tasks…</p>;
  }
  if (error) {
    return <p className="text-xs text-destructive">{error}</p>;
  }
  if (notice) {
    return <p className="text-xs text-muted-foreground">{notice}</p>;
  }
  return null;
}
