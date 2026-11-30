import { DEFAULT_MODEL } from "@repo/ai";
import {
  buildJudgePrompt,
  parseJudgeVerdict,
  type JudgeVerdict,
  type MetricJudge,
  type JudgeRequest,
} from "./judge";

/**
 * A dedicated judge model is required. It should be stronger than the model
 * under test; `EVAL_JUDGE_MODEL` keeps it out of the generation path.
 */
export const DEFAULT_EVAL_JUDGE_MODEL = "llama3.1:8b";

export interface EvalJudgeConfig {
  /** Judge model name. Defaults to `EVAL_JUDGE_MODEL` or the built-in default. */
  model?: string;
  /** Generation model under test, used to warn about accidental reuse. */
  generationModel?: string;
}

export interface OllamaJudgeOptions extends EvalJudgeConfig {
  /** Injectable for tests; defaults to the configured Ollama client. */
  client?: {
    generate: (input: {
      model: string;
      prompt: string;
      format?: unknown;
      options?: Record<string, unknown>;
      keep_alive?: string | number;
    }) => Promise<{ response: string }>;
  };
  keepAlive?: string | number;
}

export function resolveJudgeModel(
  explicit?: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return (
    explicit?.trim() || env.EVAL_JUDGE_MODEL?.trim() || DEFAULT_EVAL_JUDGE_MODEL
  );
}

/** True when the same model is used for generation and judging. */
export function judgeReusesGenerationModel(
  judgeModel: string,
  generationModel: string,
): boolean {
  return judgeModel.trim() === generationModel.trim();
}

export function judgeModelWarning(
  judgeModel: string,
  generationModel: string = DEFAULT_MODEL,
): string | null {
  if (!judgeReusesGenerationModel(judgeModel, generationModel)) return null;
  return `Judge model "${judgeModel}" is the same as the generation model. A separate judge is recommended for unbiased scores.`;
}

/**
 * Creates a deterministic Ollama-backed judge. Temperature 0 and a fixed seed
 * are best-effort: Ollama models are not fully deterministic, which is why
 * every verdict is stored with the run.
 */
export async function createOllamaJudge(
  options: OllamaJudgeOptions = {},
): Promise<MetricJudge> {
  const model = resolveJudgeModel(options.model);
  const client =
    options.client ??
    (await (async () => {
      const { getOllamaClient } = await import("@repo/ai");
      return getOllamaClient();
    })());
  const keepAlive =
    options.keepAlive ??
    (await (async () => {
      const { getOllamaKeepAlive } = await import("@repo/ai");
      return getOllamaKeepAlive();
    })());

  return {
    model,
    async score(request: JudgeRequest): Promise<JudgeVerdict> {
      const response = await client.generate({
        model,
        prompt: buildJudgePrompt(request),
        format: "json",
        options: { temperature: 0, seed: 42, top_p: 1 },
        ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
      });

      return parseJudgeVerdict(response.response ?? "");
    },
  };
}

/** Deterministic judge for offline fixtures and tests. */
export function createStaticJudge(
  verdicts: Record<string, number | JudgeVerdict>,
  model = "static-judge",
): MetricJudge {
  return {
    model,
    async score(request) {
      const verdict = verdicts[request.metric] ?? 0;
      return typeof verdict === "number" ? { score: verdict } : verdict;
    },
  };
}

/**
 * Deterministic lexical stand-in used by `--offline` smoke runs. It is NOT a
 * substitute for the model judge; it exists so fixtures can exercise the
 * harness end-to-end without an LLM.
 */
export function createHeuristicJudge(model = "heuristic-judge"): MetricJudge {
  return {
    model,
    async score(request) {
      const reference = new Set(
        request.reference
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((token) => token.length > 2),
      );
      const candidate = new Set(
        request.candidate
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((token) => token.length > 2),
      );
      if (reference.size === 0) return { score: candidate.size > 0 ? 0 : 1 };
      let overlap = 0;
      for (const token of reference) if (candidate.has(token)) overlap += 1;
      return {
        score: overlap / reference.size,
        reason: "Offline heuristic token recall (not a model judge).",
      };
    },
  };
}
