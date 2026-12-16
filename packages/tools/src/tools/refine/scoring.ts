import type { SystemOneScoreAnswer } from "ollama";
import {
  getDecisionModelForUser,
  getOllamaClient,
  getOllamaKeepAlive,
} from "@repo/ai";

/** Ordered from worst to best; index / (length - 1) is the normalised score. */
export const REWRITE_SCORE_CRITERIA = [
  "The rewrite is less clear or less accurate than the original, or changes the user's meaning.",
  "The rewrite is about as clear and accurate as the original.",
  "The rewrite is clearer or more accurate, but it changes the user's meaning.",
  "The rewrite is clearly clearer and more accurate while preserving the user's meaning.",
];

export interface RewriteScore {
  /** answer.score normalised to 0..1. */
  normalized: number;
  /** Decision-model confidence in the score. */
  confidence: number;
  /** Raw zero-based score. */
  raw: number;
}

export interface ScoreRewriteInput {
  original: string;
  refined: string;
  context: string;
  /** Explicit decision model, then the run's inherited model. */
  model?: string | null;
  userId: number;
}

function asScoreAnswer(value: unknown): SystemOneScoreAnswer | null {
  if (
    value != null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (value as Record<string, unknown>).type === "score"
  ) {
    return value as SystemOneScoreAnswer;
  }
  return null;
}

/**
 * Asks the decision model whether the rewrite brings more understanding and
 * is more accurate than the original. Returns null when the model is missing
 * or the call fails, so the caller can ask the user instead of guessing.
 */
export async function scoreRewrite(
  input: ScoreRewriteInput,
): Promise<RewriteScore | null> {
  const model =
    input.model?.trim() || (await getDecisionModelForUser(input.userId));
  if (!model.trim()) return null;

  const state = [
    `Original user state:\n${input.original}`,
    `Proposed rewrite:\n${input.refined}`,
    `Tool state:\n${input.context}`,
  ].join("\n\n");

  try {
    const keepAlive = await getOllamaKeepAlive();
    const response = await (
      await getOllamaClient()
    ).systemone({
      model,
      state,
      questions: {
        rewrite: {
          type: "score",
          instructions:
            "Score whether the proposed rewrite is clearer and more accurate than the original user state while preserving the user's meaning.",
          criteria: REWRITE_SCORE_CRITERIA,
        },
      },
      ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
    });

    const answer = asScoreAnswer(response.answers.rewrite);
    if (!answer) return null;

    const max = REWRITE_SCORE_CRITERIA.length - 1;
    return {
      normalized: max > 0 ? Math.min(1, Math.max(0, answer.score / max)) : 0,
      confidence: Number.isFinite(answer.confidence) ? answer.confidence : 0,
      raw: answer.score,
    };
  } catch {
    // A failed score test must not invent confidence. The caller asks.
    return null;
  }
}
