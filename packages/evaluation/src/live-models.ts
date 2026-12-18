import type { SystemOneQuestion } from "ollama";
import { DEFAULT_MODEL, getOllamaClient, getOllamaKeepAlive } from "@repo/ai";
import type { DecisionChooser, TextGenerator } from "./flow-agent";
import type { DecisionDefinition } from "./types";

export function resolveGenerationModel(
  explicit?: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return explicit?.trim() || env.EVAL_GENERATION_MODEL?.trim() || DEFAULT_MODEL;
}

/** Generation-model wrapper used by prompt and flow evaluation. */
export async function createOllamaTextGenerator(
  model: string,
): Promise<TextGenerator> {
  const client = await getOllamaClient();
  const keepAlive = await getOllamaKeepAlive();

  return {
    model,
    async generate({ prompt, system, model: override }) {
      const response = await client.generate({
        model: override?.trim() || model,
        prompt,
        ...(system ? { system } : {}),
        ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
      });
      return response.response ?? "";
    },
  };
}

function toQuestion(decision: DecisionDefinition): SystemOneQuestion {
  const instructions = decision.instruction;
  if (decision.type === "choice") {
    if (!decision.options?.length) {
      throw new Error("choice decision has no options");
    }
    const descriptions = decision.optionDescriptions ?? [];
    return {
      type: "choice",
      instructions,
      criteria: Object.fromEntries(
        decision.options.map((option, index) => [
          option,
          descriptions[index] ?? "",
        ]),
      ),
    };
  }
  if (decision.type === "score") {
    if (!decision.options?.length) {
      throw new Error("score decision has no criteria");
    }
    return { type: "score", instructions, criteria: decision.options };
  }
  return { type: "noul", instructions };
}

/**
 * Decision chooser backed by System One, mirroring the runtime decision step
 * but without touching the queue or database.
 */
export async function createOllamaDecisionChooser(
  defaultModel: string,
): Promise<DecisionChooser> {
  const client = await getOllamaClient();
  const keepAlive = await getOllamaKeepAlive();

  return {
    async choose({ decision, state, model }) {
      const selected = model?.trim() || defaultModel;
      const response = await client.systemone({
        model: selected,
        state,
        questions: {
          [decision.decisionPremise]: toQuestion(decision),
        },
        ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
      });

      const answer = response.answers[decision.decisionPremise];
      if (!answer) return null;
      if (answer.type === "choice") return answer.choice;
      if (answer.type === "score") return String(answer.score);
      return null;
    },
  };
}
