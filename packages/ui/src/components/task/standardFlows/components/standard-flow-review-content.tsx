"use client";

import { Badge } from "#components/ui/badge";
import type { StandardFlowChange } from "../standard-flow-types";

interface StandardFlowReviewContentProps {
  targetVersion?: number | null;
  currentVersion?: number | null;
  customized?: boolean | null;
  changes: StandardFlowChange[];
  standardContent: unknown;
}

/** Version badges, the change list, and the collapsible standard definition. */
export function StandardFlowReviewContent({
  targetVersion,
  currentVersion,
  customized,
  changes,
  standardContent,
}: StandardFlowReviewContentProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">Standard v{targetVersion}</Badge>
        <Badge variant="outline">
          Library copy v{currentVersion ?? "?"}
        </Badge>
        {customized ? <Badge variant="secondary">Customized</Badge> : null}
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
          {JSON.stringify(standardContent, null, 2)}
        </pre>
      </details>
    </div>
  );
}
