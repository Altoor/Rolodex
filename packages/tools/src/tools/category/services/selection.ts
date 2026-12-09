import type { SystemOneChoiceQuestion } from "ollama";
import { getOllamaClient, getOllamaKeepAlive } from "@repo/ai";
import { ToolInputError, ToolNoMatchError } from "../../../model";
import {
  assertMinimumConfidence,
  DEFAULT_MINIMUM_CONFIDENCE,
} from "../../search-thresholds";

interface SelectableCategory {
  id: number;
  name: string;
}

const NONE_OPTION = "none";
const CATEGORY_OPTION_PREFIX = "category:";

/**
 * Selects a category with the same System One decision model used by decision
 * tasks. Category ids are encoded in the choice keys, so the model returns an
 * id instead of free-form JSON.
 */
export async function selectCategoryWithDecision<T extends SelectableCategory>(
  userCategories: T[],
  request: string,
  model: string | null | undefined,
  minimumConfidence = DEFAULT_MINIMUM_CONFIDENCE,
): Promise<T> {
  if (userCategories.length === 0) {
    throw new ToolInputError("no categories found");
  }

  if (!model || !model.trim()) {
    throw new ToolInputError("category selection requires a model");
  }

  const premise = "category";
  const criteria: Record<string, string | null> = {};

  for (const category of userCategories) {
    criteria[`${CATEGORY_OPTION_PREFIX}${category.id}`] = category.name;
  }

  criteria[NONE_OPTION] = null;

  const question: SystemOneChoiceQuestion = {
    type: "choice",
    instructions: "Select the category that best matches the user's request.",
    criteria,
  };

  console.log("systemone:", {
    model,
    state: request,
    questions: { [premise]: question },
  });

  const keepAlive = await getOllamaKeepAlive();
  const response = await (
    await getOllamaClient()
  ).systemone({
    model,
    state: request,
    questions: { [premise]: question },
    ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
  });

  const answer = response.answers[premise];
  if (!answer || answer.type !== "choice") {
    throw new ToolInputError("category selection did not return a choice");
  }

  console.log("answer:", answer);

  if (answer.choice === NONE_OPTION) {
    throw new ToolNoMatchError("no matching category found");
  }

  assertMinimumConfidence(answer, minimumConfidence, "category");

  const id = Number(
    answer.choice.startsWith(CATEGORY_OPTION_PREFIX)
      ? answer.choice.slice(CATEGORY_OPTION_PREFIX.length)
      : answer.choice,
  );
  const selected = userCategories.find((category) => category.id === id);

  if (!selected) {
    throw new ToolInputError("could not determine which category to use");
  }

  return selected;
}
