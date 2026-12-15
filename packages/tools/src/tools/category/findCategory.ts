import type { Tool, ToolDefinition } from "../../model";
import { ToolNoMatchError } from "../../model";
import { mergeToolInput, readBoolean } from "../../utils";
import { findCategoryMatches, type CategoryCandidate } from "./services/search";

function withoutScore(candidate: CategoryCandidate) {
  const copy: CategoryCandidate & { score?: number } = { ...candidate };
  Reflect.deleteProperty(copy, "score");
  return copy;
}

const definition: ToolDefinition = {
  key: "find_category",
  name: "Find category",
  description:
    "Find one of the user's todo categories by name, with a decision-model fallback. Add the returned category to create_todo/update_todo's `categories` list.",
  category: "todo",
  usesModel: true,
  modelRoles: ["decision"],
  inputMode: "json",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Search text. Defaults to the queued task's state.",
      },
      id: {
        type: "number",
        description: "Optional direct category id.",
      },
      limit: {
        type: "number",
        description: "Number of candidates to return. Defaults to 5.",
        default: 5,
      },
      minimumConfidence: {
        type: "number",
        description:
          "Minimum decision-model confidence (0..1) required for a fallback match. Defaults to 0.",
        default: 0,
      },
      decisionModel: {
        type: "string",
        description:
          "Optional decision model used by the fallback selector. Defaults to the task/inherited decision model, then the user's default decision model.",
      },
      allowEmpty: {
        type: "boolean",
        description:
          "Return an empty result with `matched: false` instead of failing when nothing matches. Defaults to false.",
        default: false,
      },
    },
  },
  outputDescription:
    "The best matching category, its score, and the candidate categories. Appended to toolState as `{ category }`; use it in create_todo/update_todo's `categories` list.",
  exampleConfig: {
    query: "work",
    limit: 5,
  },
  llmExposed: true,
  risk: "read",
};

export const findCategoryTool: Tool = {
  definition,

  async execute(context) {
    const allowEmpty =
      readBoolean(mergeToolInput(context), "allowEmpty") ?? false;

    try {
      const { category, candidates } = await findCategoryMatches(context);
      const result = withoutScore(category);

      return {
        output: {
          category: result,
          score: category.score,
          candidates,
          matched: true,
        },
        summary: `Found category "${category.name}"`,
        toolStateAppend: { category: result, matched: true },
      };
    } catch (err) {
      if (!allowEmpty || !(err instanceof ToolNoMatchError)) throw err;

      return {
        output: {
          category: null,
          score: null,
          candidates: [],
          matched: false,
          warning: err.message,
        },
        summary: err.message,
        toolStateAppend: { category: null, matched: false },
      };
    }
  },
};
