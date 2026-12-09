"use client";

import { useQuery } from "@apollo/client/react";
import { STANDARD_FLOW_REVIEW } from "@repo/queries/tasks/standard-flow-queries";
import { Button } from "#components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import { ErrorState } from "#components/feedback/error-state";
import { Spinner } from "#components/ui/spinner";
import type {
  StandardFlowChange,
  StandardFlowReviewTarget,
} from "../standard-flow-types";
import { StandardFlowReviewContent } from "./standard-flow-review-content";

interface StandardFlowReviewDialogProps {
  review: StandardFlowReviewTarget | null;
  onClose: () => void;
  onReset: (subflowId: number, version: number) => void;
  onKeep: (subflowId: number, version: number) => void;
  pending: boolean;
}

/** Loads and shows the diff between the shared copy and the published standard. */
export function StandardFlowReviewDialog({
  review,
  onClose,
  onReset,
  onKeep,
  pending,
}: StandardFlowReviewDialogProps) {
  const { data, loading, error } = useQuery(STANDARD_FLOW_REVIEW, {
    variables: {
      subflowId: review?.subflowId ?? 0,
      version: review?.version,
    },
    skip: review == null,
    fetchPolicy: "network-only",
  });

  const content = data?.standardFlowReview;
  const changes = (content?.changes ?? []) as StandardFlowChange[];

  return (
    <Dialog open={review != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review {review?.name ?? "standard flow"}</DialogTitle>
          <DialogDescription>
            These are the changes the standard would apply to the shared copy.
            Reset replaces it; Keep mine dismisses this version and leaves the
            current copy untouched.
          </DialogDescription>
        </DialogHeader>

        {loading ? <Spinner /> : null}
        {error ? (
          <ErrorState title="Could not load the review" error={error} />
        ) : null}

        {!loading && content ? (
          <StandardFlowReviewContent
            targetVersion={content.targetVersion}
            currentVersion={content.currentVersion}
            customized={content.customized}
            changes={changes}
            standardContent={content.standardContent}
          />
        ) : null}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {review ? (
            <>
              <Button
                variant="outline"
                disabled={pending}
                onClick={() => onKeep(review.subflowId, review.version)}
              >
                Keep mine
              </Button>
              <Button
                disabled={pending}
                onClick={() => onReset(review.subflowId, review.version)}
              >
                Reset to standard
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
