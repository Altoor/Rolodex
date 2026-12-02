"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import {
  STANDARD_FLOW_REVIEW,
  STANDARD_FLOW_UPDATES,
} from "@repo/queries/tasks/standard-flow-queries";
import {
  KEEP_MY_STANDARD_FLOW,
  RESET_SUBFLOW_TO_STANDARD,
  SYNC_STANDARD_FLOWS,
} from "@repo/queries/tasks/standard-flow-mutations";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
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

interface StandardFlowChange {
  label?: string;
  kind?: string;
}

export function StandardFlowUpdates() {
  const { data, loading, error, refetch } = useQuery(STANDARD_FLOW_UPDATES, {
    fetchPolicy: "cache-and-network",
  });
  const [syncStandardFlows] = useMutation(SYNC_STANDARD_FLOWS, {
    refetchQueries: [STANDARD_FLOW_UPDATES, SUBFLOWS],
  });
  const [resetToStandard] = useMutation(RESET_SUBFLOW_TO_STANDARD, {
    refetchQueries: [STANDARD_FLOW_UPDATES, SUBFLOWS],
  });
  const [keepMine] = useMutation(KEEP_MY_STANDARD_FLOW, {
    refetchQueries: [STANDARD_FLOW_UPDATES, SUBFLOWS],
  });

  const synced = useRef(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [review, setReview] = useState<{
    subflowId: number;
    version: number;
    name: string;
  } | null>(null);

  // Existing installations pick up newly published catalog entries on the
  // next visit; the mutation is idempotent and only touches safe copies.
  useEffect(() => {
    if (synced.current) return;
    synced.current = true;
    void syncStandardFlows()
      .then(() => refetch())
      .catch((err: unknown) => setActionError(err));
  }, [refetch, syncStandardFlows]);

  const updates = (data?.standardFlowUpdates ?? []).flatMap((update) => {
    if (
      !update.needsReview ||
      update.subflowId == null ||
      update.availableVersion == null
    ) {
      return [];
    }
    return [
      {
        ...update,
        subflowId: update.subflowId,
        availableVersion: update.availableVersion,
        name: update.name ?? "Standard flow",
      },
    ];
  });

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

  const reset = async (subflowId: number, version: number) => {
    setPendingId(subflowId);
    setActionError(null);
    try {
      await resetToStandard({ variables: { subflowId, version } });
      setReview(null);
      await refetch();
    } catch (err) {
      setActionError(err);
    } finally {
      setPendingId(null);
    }
  };

  const keep = async (subflowId: number, version: number) => {
    setPendingId(subflowId);
    setActionError(null);
    try {
      await keepMine({ variables: { subflowId, version } });
      setReview(null);
      await refetch();
    } catch (err) {
      setActionError(err);
    } finally {
      setPendingId(null);
    }
  };

  return (
    <>
      <Card size="sm">
        <CardHeader>
          <CardTitle>Standard flow updates</CardTitle>
          <CardDescription>
            Standard flows in the shared library have new versions.
            Customized copies are never overwritten automatically; review them
            and choose what to keep for everyone.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {actionError ? (
            <ErrorState
              title="Could not update the standard flow"
              error={actionError}
            />
          ) : null}

          {updates.map((update) => {
            const pending = pendingId === update.subflowId;
            return (
              <div
                key={update.subflowId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium">
                      {update.name}
                    </p>
                    {update.customized ? (
                      <Badge variant="secondary">Customized</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Standard v{update.availableVersion}
                    {update.currentVersion != null
                      ? ` · library copy is based on v${update.currentVersion}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      setReview({
                        subflowId: update.subflowId,
                        version: update.availableVersion,
                        name: update.name,
                      })
                    }
                  >
                    Review changes
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      void keep(update.subflowId, update.availableVersion)
                    }
                  >
                    Keep mine
                  </Button>
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      void reset(update.subflowId, update.availableVersion)
                    }
                  >
                    {pending ? <Spinner /> : null}
                    Reset to standard
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <ReviewDialog
        review={review}
        onClose={() => setReview(null)}
        onReset={(subflowId, version) => void reset(subflowId, version)}
        onKeep={(subflowId, version) => void keep(subflowId, version)}
        pending={pendingId != null}
      />
    </>
  );
}

function ReviewDialog({
  review,
  onClose,
  onReset,
  onKeep,
  pending,
}: {
  review: { subflowId: number; version: number; name: string } | null;
  onClose: () => void;
  onReset: (subflowId: number, version: number) => void;
  onKeep: (subflowId: number, version: number) => void;
  pending: boolean;
}) {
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
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">Standard v{content.targetVersion}</Badge>
              <Badge variant="outline">
                Library copy v{content.currentVersion ?? "?"}
              </Badge>
              {content.customized ? (
                <Badge variant="secondary">Customized</Badge>
              ) : null}
            </div>

            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No visible content differences were found.
              </p>
            ) : (
              <ul className="flex max-h-64 list-disc flex-col gap-1 overflow-y-auto pl-5 text-sm">
                {changes.map((change, index) => (
                  <li key={`${change.label ?? "change"}-${index}`}>
                    {change.label ?? "Flow content changed"}
                  </li>
                ))}
              </ul>
            )}

            <details className="rounded-lg border p-3 text-xs">
              <summary className="cursor-pointer font-medium">
                Standard definition
              </summary>
              <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap">
                {JSON.stringify(content.standardContent, null, 2)}
              </pre>
            </details>
          </div>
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
