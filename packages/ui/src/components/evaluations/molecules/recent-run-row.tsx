import { Badge } from "#components/ui/badge";
import { formatDateTime, formatScore } from "../evaluation-utils";
import type { EvaluationStatsView } from "../evaluation-types";

type RecentRun = NonNullable<EvaluationStatsView["recentRuns"]>[number];

export function RecentRunRow({ run }: { run: RecentRun }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs">
      <div className="min-w-0">
        <p className="truncate font-medium">
          Run {run.id} · {run.status}
        </p>
        <p className="truncate text-muted-foreground">
          {formatDateTime(run.startedAt)}
        </p>
      </div>
      <Badge variant="secondary">{formatScore(run.summary)}</Badge>
    </div>
  );
}
