"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import { STANDARD_FLOW_UPDATES } from "@repo/queries/tasks/standard-flow-queries";
import {
  KEEP_MY_STANDARD_FLOW,
  RESET_SUBFLOW_TO_STANDARD,
} from "@repo/queries/tasks/standard-flow-mutations";
import type { StandardFlowReviewTarget } from "../standard-flow-types";
import { pendingStandardFlowUpdates } from "../standard-flow-updates-model";

/**
 * Loads pending standard-flow updates and owns the sync/reset/keep actions.
 * Rendering stays in the card and review dialog.
 */
export function useStandardFlowUpdates() {
  const { data, loading, error, refetch } = useQuery(STANDARD_FLOW_UPDATES, {
    fetchPolicy: "cache-and-network",
  });
  const [resetToStandard] = useMutation(RESET_SUBFLOW_TO_STANDARD, {
    refetchQueries: [STANDARD_FLOW_UPDATES, SUBFLOWS],
  });
  const [keepMine] = useMutation(KEEP_MY_STANDARD_FLOW, {
    refetchQueries: [STANDARD_FLOW_UPDATES, SUBFLOWS],
  });

  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [review, setReview] = useState<StandardFlowReviewTarget | null>(null);

  // Catalog seeding is an admin/startup concern. Every user opening the queue
  // used to run an installation-wide sync, which is both wasteful and raced
  // with the backend's own startup sync.
  const updates = pendingStandardFlowUpdates(data?.standardFlowUpdates);

  const runAction = async (
    subflowId: number,
    action: () => Promise<unknown>,
  ) => {
    setPendingId(subflowId);
    setActionError(null);
    try {
      await action();
      setReview(null);
      await refetch();
    } catch (err) {
      setActionError(err);
    } finally {
      setPendingId(null);
    }
  };

  const reset = (subflowId: number, version: number) =>
    runAction(subflowId, () =>
      resetToStandard({ variables: { subflowId, version } }),
    );

  const keep = (subflowId: number, version: number) =>
    runAction(subflowId, () => keepMine({ variables: { subflowId, version } }));

  return {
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
  };
}
