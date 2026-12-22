import { Clock, Pencil, Play, Trash2 } from "lucide-react";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { Spinner } from "#components/ui/spinner";
import { formatScore, TARGET_KIND_LABEL } from "../evaluation-utils";
import type { TargetKind } from "../evaluation-types";

interface EvaluationListItemProps {
  name: string | null;
  targetKind: string | null;
  targetKey: string | null;
  targetName: string | null;
  lastRun: { status: string | null; summary: unknown } | null;
  autoRunEnabled: boolean | null;
  autoRunFrequency: string | null;
  running: boolean;
  runningAll: boolean;
  onVerify: (mode: "live" | "offline") => void;
  onScheduleAutoRun: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function EvaluationListItem({
  name,
  targetKind,
  targetKey,
  targetName,
  lastRun,
  autoRunEnabled,
  autoRunFrequency,
  running,
  runningAll,
  onVerify,
  onScheduleAutoRun,
  onEdit,
  onDelete,
}: EvaluationListItemProps) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border px-3 py-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">
            {name ?? "Untitled evaluation"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {TARGET_KIND_LABEL[(targetKind ?? "flow") as TargetKind] ??
              targetKind}
            {" · "}
            {targetName || targetKey || "unknown target"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{formatScore(lastRun?.summary)}</Badge>
          {lastRun ? (
            <Badge
              variant={
                lastRun.status === "failed"
                  ? "destructive"
                  : lastRun.status === "running"
                    ? "outline"
                    : "default"
              }
            >
              {lastRun.status}
            </Badge>
          ) : null}
          {autoRunEnabled ? (
            <Badge variant="outline">
              <Clock />
              {autoRunFrequency ?? "scheduled"}
            </Badge>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="sm"
          onClick={() => onVerify("live")}
          disabled={running || runningAll}
        >
          {running ? <Spinner /> : <Play />}
          Verify live
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onVerify("offline")}
          disabled={running || runningAll}
        >
          Dry run
        </Button>
        <Button size="sm" variant="ghost" onClick={onScheduleAutoRun}>
          <Clock />
          Auto-run
        </Button>
        <Button size="sm" variant="ghost" onClick={onEdit}>
          <Pencil />
          Edit
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete}>
          <Trash2 />
          Delete
        </Button>
      </div>
    </div>
  );
}
