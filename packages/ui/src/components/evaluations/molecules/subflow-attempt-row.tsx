import { Badge } from "#components/ui/badge";
import { Spinner } from "#components/ui/spinner";
import { WarningBox } from "../atoms/warning-box";
import type { SubflowAttemptView } from "../subflow-build-model";

interface SubflowAttemptRowProps {
  attempt: SubflowAttemptView;
  active: boolean;
}

export function SubflowAttemptRow({ attempt, active }: SubflowAttemptRowProps) {
  const badge = attempt.passed
    ? { label: "pass", variant: "default" as const }
    : attempt.status === "invalid"
      ? { label: "invalid", variant: "destructive" as const }
      : attempt.score != null
        ? { label: "fail", variant: "destructive" as const }
        : { label: attempt.status, variant: "secondary" as const };

  return (
    <details open={active} className="rounded-md border bg-background/60 p-2">
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-xs">
        <span className="font-medium">Attempt {attempt.attempt}</span>
        <Badge variant={badge.variant}>{badge.label}</Badge>
        {attempt.score != null ? (
          <Badge variant="secondary">{Math.round(attempt.score * 100)}%</Badge>
        ) : null}
        {attempt.toolCalls.length > 0 ? (
          <span className="truncate text-muted-foreground">
            {attempt.toolCalls.join(" → ")}
          </span>
        ) : null}
        {active ? <Spinner /> : null}
      </summary>

      <div className="mt-2 flex flex-col gap-2">
        {attempt.thinking ? (
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Thinking
            </p>
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-[11px] leading-relaxed">
              {attempt.thinking}
            </pre>
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            No thinking stream for this attempt.
          </p>
        )}

        {attempt.output ? (
          <details>
            <summary className="cursor-pointer text-[11px] text-muted-foreground">
              Draft JSON
            </summary>
            <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-[11px]">
              {attempt.output}
            </pre>
          </details>
        ) : null}

        {attempt.validationErrors.length > 0 ? (
          <div className="rounded border border-destructive/40 bg-destructive/5 p-2 text-[11px] text-destructive">
            {attempt.validationErrors.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        ) : null}

        {attempt.feedback ? (
          <WarningBox className="rounded border p-2 text-[11px] whitespace-pre-wrap">
            {attempt.feedback}
          </WarningBox>
        ) : null}

        {attempt.metrics ? (
          <details>
            <summary className="cursor-pointer text-[11px] text-muted-foreground">
              Metrics
            </summary>
            <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-[11px]">
              {JSON.stringify(attempt.metrics, null, 2)}
            </pre>
          </details>
        ) : null}
      </div>
    </details>
  );
}
