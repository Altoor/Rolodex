import { RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "#components/ui/card";
import { Button } from "#components/ui/button";
import { StatTile } from "../atoms/stat-tile";
import { RecentRunRow } from "../molecules/recent-run-row";
import type { EvaluationStatsView } from "../evaluation-types";

interface EvaluationStatsPanelProps {
  stats?: EvaluationStatsView | null;
  onRefresh: () => void;
}

export function EvaluationStatsPanel({
  stats,
  onRefresh,
}: EvaluationStatsPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>At a glance</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-sm">
          <StatTile label="Evaluations" value={stats?.totalEvaluations ?? 0} />
          <StatTile
            label="Scheduled"
            value={stats?.scheduledEvaluations ?? 0}
          />
          <StatTile label="Runs" value={stats?.totalRuns ?? 0} />
          <StatTile
            label="Pass rate"
            value={`${Math.round((stats?.passRate ?? 0) * 100)}%`}
          />
          <StatTile
            label="Average score"
            value={`${Math.round((stats?.averageScore ?? 0) * 100)}%`}
          />
          <StatTile label="Failed runs" value={stats?.failedRuns ?? 0} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent runs</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {(stats?.recentRuns ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No runs yet. Verify an evaluation to populate this list.
            </p>
          ) : (
            (stats?.recentRuns ?? []).map((run) => (
              <RecentRunRow key={run.id} run={run} />
            ))
          )}
          <Button variant="ghost" size="sm" onClick={onRefresh}>
            <RefreshCw />
            Refresh stats
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
