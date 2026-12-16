/**
 * A model-graded judge. Metrics call this interface instead of a concrete
 * model, so unit tests can run deterministically and future providers (for
 * example official Python RAGAS) can reuse the same contract.
 */
export interface JudgeRequest {
  /** Metric identifier, e.g. "factualCorrectness" or "goalAccuracy". */
  metric: string;
  /** What the judge must decide, in imperative language. */
  instruction: string;
  /** Reference answer, goal, or fact list. */
  reference: string;
  /** Candidate output under evaluation. */
  candidate: string;
  /** Optional extra context (original input, tool trace, etc.). */
  context?: string;
}

export interface JudgeVerdict {
  /** Normalized score in [0, 1]. */
  score: number;
  reason?: string;
}

export interface MetricJudge {
  /** Model name, recorded with every run. */
  readonly model: string;
  score(request: JudgeRequest): Promise<JudgeVerdict>;
}

/** Parses the judge's JSON reply defensively. Exported for unit tests. */
export function parseJudgeVerdict(text: string): JudgeVerdict {
  const trimmed = text.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(unfenced);
  } catch {
    const match = unfenced.match(/\{[\s\S]*\}/);
    if (!match) {
      const numeric = Number.parseFloat(unfenced);
      if (Number.isFinite(numeric)) {
        return { score: clamp(numeric > 1 ? numeric / 100 : numeric) };
      }
      throw new Error(`judge did not return JSON: ${trimmed.slice(0, 200)}`);
    }
    parsed = JSON.parse(match[0]);
  }

  if (typeof parsed === "number")
    return { score: clamp(parsed > 1 ? parsed / 100 : parsed) };
  if (!parsed || typeof parsed !== "object") {
    throw new Error("judge returned an unexpected verdict shape");
  }

  const record = parsed as Record<string, unknown>;
  const raw = record.score ?? record.value ?? record.verdict;
  const numeric =
    typeof raw === "number"
      ? raw
      : typeof raw === "string"
        ? Number.parseFloat(raw)
        : Number.NaN;

  if (!Number.isFinite(numeric)) {
    throw new Error("judge verdict has no numeric score");
  }

  const reason =
    typeof record.reason === "string"
      ? record.reason
      : typeof record.explanation === "string"
        ? record.explanation
        : undefined;

  return { score: clamp(numeric > 1 ? numeric / 100 : numeric), reason };
}

function clamp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Builds the judge prompt. Low temperature and a strict JSON contract keep
 * repeated runs as stable as the model allows.
 */
export function buildJudgePrompt(request: JudgeRequest): string {
  return [
    "You are an impartial evaluation judge. Score the candidate from 0 to 1.",
    "0 means completely wrong or missing; 1 means fully correct and complete.",
    "Return ONLY a JSON object with this shape:",
    '{"score": <number between 0 and 1>, "reason": "<one short sentence>"}',
    "",
    `Metric: ${request.metric}`,
    `Task: ${request.instruction}`,
    "",
    "Reference:",
    request.reference || "(none)",
    "",
    "Candidate:",
    request.candidate || "(empty)",
    ...(request.context ? ["", "Additional context:", request.context] : []),
  ].join("\n");
}
