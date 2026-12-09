"use client";

import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { Spinner } from "#components/ui/spinner";
import type { StandardFlowUpdateItem } from "../standard-flow-types";

interface StandardFlowUpdateRowProps {
  update: StandardFlowUpdateItem;
  pending: boolean;
  onReview: (update: StandardFlowUpdateItem) => void;
  onKeep: (subflowId: number, version: number) => void;
  onReset: (subflowId: number, version: number) => void;
}

/** One available standard version with its review/keep/reset actions. */
export function StandardFlowUpdateRow({
  update,
  pending,
  onReview,
  onKeep,
  onReset,
}: StandardFlowUpdateRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium">{update.name}</p>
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
          onClick={() => onReview(update)}
        >
          Review changes
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => onKeep(update.subflowId, update.availableVersion)}
        >
          Keep mine
        </Button>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => onReset(update.subflowId, update.availableVersion)}
        >
          {pending ? <Spinner /> : null}
          Reset to standard
        </Button>
      </div>
    </div>
  );
}
