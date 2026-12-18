import { ToolInputError } from "../../model";

export type RefineClarity = "clear" | "unclear" | "ambiguous";

export interface RefineResponse {
  clarity: RefineClarity;
  /** Confidence that the interpretation/rewrite matches the user's intent. */
  confidence: number;
  refined: string;
  multipleTasks: boolean;
  /** Self-contained task states; one entry for a single task. */
  tasks: string[];
  /** Confidence that the split into several tasks is correct. */
  taskConfidence: number;
  reason: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function clamp01(value: unknown, fallback: number): number {
  const number =
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(1, Math.max(0, number));
}

/** Removes a Markdown fence that a model occasionally adds around JSON. */
export function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced?.[1]?.trim() ?? trimmed;
}

function normaliseTasks(values: unknown[], maxTasks: number): string[] {
  const seen = new Set<string>();
  const tasks: string[] = [];

  for (const value of values) {
    const text = asText(value);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tasks.push(text);
    if (tasks.length >= maxTasks) break;
  }

  return tasks;
}

/**
 * Parses the refiner's JSON response. Invalid model output fails loudly with
 * the raw text so the queue shows a useful message instead of a vague error.
 */
export function parseRefineResponse(
  text: string,
  originalState: string,
  maxTasks = 10,
): RefineResponse {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFence(text));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new ToolInputError(
      `refine_prompt received invalid JSON (${message}). Raw output:\n${text}`,
    );
  }

  if (!isRecord(parsed)) {
    throw new ToolInputError(
      `refine_prompt expected a JSON object. Raw output:\n${text}`,
    );
  }

  const clarityInput = asText(parsed.clarity)?.toLowerCase();
  const clarity: RefineClarity =
    clarityInput === "clear" || clarityInput === "unclear" || clarityInput === "ambiguous"
      ? clarityInput
      : "unclear";

  const refined = asText(parsed.refined) ?? originalState;
  const confidence = clamp01(parsed.confidence, 0);
  const taskConfidence = clamp01(
    parsed.taskConfidence,
    typeof parsed.multipleTasks === "boolean" ? confidence : 0,
  );

  const taskValues = Array.isArray(parsed.tasks) ? parsed.tasks : [];
  const tasks = normaliseTasks(
    taskValues.length > 0 ? taskValues : [refined],
    Math.max(1, Math.min(10, Math.trunc(maxTasks))),
  );

  return {
    clarity,
    confidence,
    refined,
    multipleTasks:
      typeof parsed.multipleTasks === "boolean"
        ? parsed.multipleTasks
        : tasks.length > 1,
    tasks,
    taskConfidence,
    reason: asText(parsed.reason) ?? "",
  };
}
