"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { ErrorState } from "#components/feedback/error-state";
import type { StandardFlowUpdateItem } from "../standard-flow-types";
import { StandardFlowUpdateRow } from "./standard-flow-update-row";

interface StandardFlowUpdatesCardProps {
  updates: StandardFlowUpdateItem[];
  pendingId: number | null;
  actionError: unknown;
  onReview: (update: StandardFlowUpdateItem) => void;
  onKeep: (subflowId: number, version: number) => void;
  onReset: (subflowId: number, version: number) => void;
}

/** The card listing every standard flow that has a newer published version. */
export function StandardFlowUpdatesCard({
  updates,
  pendingId,
  actionError,
  onReview,
  onKeep,
  onReset,
}: StandardFlowUpdatesCardProps) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Standard flow updates</CardTitle>
        <CardDescription>
          Standard flows in the shared library have new versions. Customized
          copies are never overwritten automatically; review them and choose
          what to keep for everyone.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {actionError ? (
          <ErrorState
            title="Could not update the standard flow"
            error={actionError}
          />
        ) : null}

        {updates.map((update) => (
          <StandardFlowUpdateRow
            key={update.subflowId}
            update={update}
            pending={pendingId === update.subflowId}
            onReview={onReview}
            onKeep={onKeep}
            onReset={onReset}
          />
        ))}
      </CardContent>
    </Card>
  );
}
