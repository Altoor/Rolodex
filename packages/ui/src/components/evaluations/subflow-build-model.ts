export interface SubflowBuildView {
  name: string;
  key: string;
  description: string;
  definition: unknown;
  preview: unknown;
  testInput: string;
  expected: unknown;
  passed: boolean;
  score: number;
  output: string;
  toolCalls: string[];
  steps: unknown;
  metrics: unknown;
  warnings: string[];
  error?: string | null;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  attempt: number;
}

export interface SubflowBuildEventView {
  sequence: number;
  kind: string;
  message: string;
  attempt: number | null;
  maxAttempts: number;
  thinking: string | null;
  detail: unknown;
  result: SubflowBuildView | null;
}

export interface SubflowAttemptView {
  attempt: number;
  status: "running" | "validating" | "scored" | "invalid";
  thinking: string;
  output: string;
  validationErrors: string[];
  passed: boolean | null;
  score: number | null;
  toolCalls: string[];
  metrics: unknown;
  feedback: string | null;
}

export function eventDetail(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/** Rebuilds the attempt view from the ordered, deduplicated event stream. */
export function attemptsFromEvents(
  events: SubflowBuildEventView[],
): SubflowAttemptView[] {
  const byAttempt = new Map<number, SubflowAttemptView>();

  const ensure = (attempt: number): SubflowAttemptView => {
    const existing = byAttempt.get(attempt);
    if (existing) return existing;
    const created: SubflowAttemptView = {
      attempt,
      status: "running",
      thinking: "",
      output: "",
      validationErrors: [],
      passed: null,
      score: null,
      toolCalls: [],
      metrics: null,
      feedback: null,
    };
    byAttempt.set(attempt, created);
    return created;
  };

  for (const event of [...events].sort((a, b) => a.sequence - b.sequence)) {
    if (event.attempt == null) continue;
    const attempt = ensure(event.attempt);
    const detail = eventDetail(event.detail);

    if (event.kind === "thinking") {
      attempt.thinking += event.thinking ?? "";
      if (typeof detail.output === "string") {
        attempt.output += detail.output;
      }
    } else if (event.kind === "generated") {
      attempt.status = "validating";
    } else if (event.kind === "validation_failed") {
      attempt.status = "invalid";
      const errors = stringList(detail.errors);
      attempt.validationErrors = errors.length > 0 ? errors : [event.message];
    } else if (event.kind === "validation_passed") {
      attempt.status = "validating";
    } else if (event.kind === "scored") {
      attempt.status = "scored";
      attempt.passed = detail.passed === true;
      attempt.score = typeof detail.score === "number" ? detail.score : null;
      attempt.toolCalls = stringList(detail.toolCalls);
      attempt.metrics = detail.metrics ?? null;
      attempt.feedback =
        typeof detail.feedback === "string" ? detail.feedback : null;
    } else if (event.kind === "retry") {
      attempt.feedback =
        typeof detail.feedback === "string" ? detail.feedback : event.message;
    }
  }

  return [...byAttempt.values()].sort((a, b) => a.attempt - b.attempt);
}
