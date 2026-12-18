import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "#components/ui/card";
import { EmptyState } from "#components/feedback/empty-state";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";

interface EvaluationListCardProps {
  loading: boolean;
  error?: unknown;
  empty: boolean;
  children: ReactNode;
}

export function EvaluationListCard({
  loading,
  error,
  empty,
  children,
}: EvaluationListCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Saved evaluations</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {loading ? (
          <LoadingState label="Loading evaluations…" />
        ) : error ? (
          <ErrorState title="Could not load evaluations" error={error} />
        ) : empty ? (
          <EmptyState
            title="No evaluations yet"
            description="Create one from an existing prompt task, decision, or standard flow."
          />
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
