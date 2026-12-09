"use client";

import { ErrorState } from "#components/feedback/error-state";
import { useStandardFlowUpdates } from "./hooks/use-standard-flow-updates";
import { StandardFlowUpdatesCard } from "./components/standard-flow-updates-card";
import { StandardFlowReviewDialog } from "./components/standard-flow-review-dialog";

/**
 * Standard-flow update surface for the task queue. Data and actions come from
 * `useStandardFlowUpdates`; the card and review dialog only render them.
 */
export function StandardFlowUpdates() {
  const {
    loading,
    error,
    refetch,
    updates,
    pendingId,
    actionError,
    review,
    setReview,
    reset,
    keep,
  } = useStandardFlowUpdates();

  if (loading && updates.length === 0) return null;

  if (error) {
    return (
      <ErrorState
        title="Could not check standard flow updates"
        error={error}
        onRetry={() => void refetch()}
      />
    );
  }

  if (updates.length === 0 && !actionError) return null;

  return (
    <>
      <StandardFlowUpdatesCard
        updates={updates}
        pendingId={pendingId}
        actionError={actionError}
        onReview={(update) =>
          setReview({
            subflowId: update.subflowId,
            version: update.availableVersion,
            name: update.name,
          })
        }
        onKeep={(subflowId, version) => void keep(subflowId, version)}
        onReset={(subflowId, version) => void reset(subflowId, version)}
      />

      <StandardFlowReviewDialog
        review={review}
        onClose={() => setReview(null)}
        onReset={(subflowId, version) => void reset(subflowId, version)}
        onKeep={(subflowId, version) => void keep(subflowId, version)}
        pending={pendingId != null}
      />
    </>
  );
}
