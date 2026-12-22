import type { Tool, ToolDefinition } from "../../model";
import { ToolNoMatchError } from "../../model";
import { mergeToolInput, readBoolean } from "../../utils";
import { findTodoMatches, type TodoCandidate } from "./services/search";

const definition: ToolDefinition = {
  key: "find_todos",
  name: "Find todos",
  description:
    "Find a list of the user's todos by name/description using vector similarity, with lexical and decision-model fallbacks.",
  category: "todo",
  usesModel: true,
  modelRoles: ["decision", "embedding"],
  inputMode: "json",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Search text. Defaults to the queued task's state.",
      },
      limit: {
        type: "number",
        description: "Number of candidates to return. Defaults to 15.",
        default: 15,
      },
      minimumScore: {
        type: "number",
        description:
          "Minimum vector similarity score (0..1) accepted without asking the decision model. Defaults to 0.",
        default: 0,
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
      categories: {
        type: "array",
        items: {
          type: "string",
          description: "Category name or find_category result.",
        },
        description:
          "Only match todos in any of these category names. `find_category` output is also accepted.",
      },
      category: {
        type: "string",
        description:
          "Only match todos in this category name. Added to `categories` when both are supplied. `find_category` output is also accepted.",
      },
      includeArchived: {
        type: "boolean",
        description: "Include archived todos. Defaults to false.",
        default: false,
      },
      includeDone: {
        type: "boolean",
        description: "Include todos marked as 'Done'. Defaults to false.",
        default: false,
      },
      allowEmpty: {
        type: "boolean",
        description:
          "Return an empty list with `matched: false` instead of failing when nothing matches. Defaults to false.",
        default: false,
      },
    },
  },
  outputDescription:
    'The best matching todos, their similarity score, and the candidate todos. Appended to toolState as `{ todos: [...] }`; use filter_tool_state or if with `path: "todos"` to act on individual todos.',
  outputTypes: ["normal", "foreach"],
  foreachOutputDescription:
    "Enqueue one queued task per matching todo, with only that todo in each child's toolState.",
  exampleConfig: {
    query: "pick up Johnny",
    limit: 15,
  },
  llmExposed: true,
  risk: "read",
};

export const findTodosTool: Tool = {
  definition,

  async execute(context) {
    const allowEmpty =
      readBoolean(mergeToolInput(context), "allowEmpty") ?? false;

    let candidates: TodoCandidate[];

    try {
      ({ candidates } = await findTodoMatches(context));
    } catch (err) {
      if (!allowEmpty || !(err instanceof ToolNoMatchError)) throw err;

      const empty = {
        output: {
          todos: [],
          candidates: [],
          matched: false,
          warning: err.message,
        },
        summary: err.message,
        toolStateAppend: { todos: [], matched: false },
      };

      if (context.outputType === "foreach") {
        return { ...empty, foreach: { items: [] } };
      }

      return empty;
    }

    if (context.outputType === "foreach") {
      return {
        output: { todos: candidates, matched: true },
        summary: `Found ${candidates.length} todos`,
        foreach: {
          items: candidates.map((todo) => ({ todo })),
        },
      };
    }

    return {
      output: {
        todos: candidates,
        matched: true,
      },
      summary: `Found ${candidates.length} todos`,
      toolStateAppend: { todos: candidates, matched: true },
    };
  },
};
