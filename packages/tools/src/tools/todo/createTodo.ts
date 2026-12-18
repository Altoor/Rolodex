import { db, todoCategories, todos } from "@repo/db";
import {
  mergeToolInput,
  readBoolean,
  readString,
  requireNonEmptyString,
} from "../../utils";
import type { Tool, ToolDefinition } from "../../model";
import { resolveCategoriesInput } from "../category/services/resolve";
import { parseTodoDateTimeLenient, todoDateWarning } from "./services/date";
import { resolveTodoActor } from "./services/actor";
import { saveTodoWithEmbedding, toToolTodo } from "./services/todo";

function readDateInput(input: Record<string, unknown>): string | undefined {
  return (
    readString(input, "doByDate") ??
    readString(input, "date") ??
    readString(input, "dueDate")
  );
}

const definition: ToolDefinition = {
  key: "create_todo",
  name: "Create todo",
  description:
    "Create a todo from explicit name, description, do-by date, done, and optional assignee values. Values can come from toolConfig or from an earlier tool's toolState. The caller is always the author.",
  category: "todo",
  usesModel: true,
  modelRoles: ["embedding"],
  inputMode: "json",
  inputSchema: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Todo name.",
      },
      description: {
        type: "string",
        description: "Todo description. Defaults to an empty string.",
      },
      doByDate: {
        type: "string",
        description:
          "Optional do-by timestamp as an ISO 8601 date-time. Empty or omitted means no due date. `date` and `dueDate` are accepted aliases.",
      },
      done: {
        type: "boolean",
        description: "Whether the todo is already done. Defaults to false.",
      },
      actorId: {
        type: "number",
        description:
          "Optional assignee user id. Defaults to the caller. Use a prompt with `includeUsers: true` to discover ids.",
      },
      actorName: {
        type: "string",
        description:
          "Optional assignee display name, resolved case-insensitively. Use `actorId` instead when display names repeat; ambiguous or unknown names fail instead of falling back to the caller.",
      },
      categories: {
        type: "array",
        items: {
          type: "string",
          description: "Category name or find_category result.",
        },
        description:
          "Optional list of category names. Missing categories are created. `find_category` output is also accepted.",
      },
      category: {
        type: "string",
        description:
          "Optional single category name. Added to `categories` when both are supplied; created when it does not exist.",
      },
      categoryId: {
        type: "number",
        description:
          "Optional existing category id owned by the user. Added to `categories` when both are supplied.",
      },
    },
    required: ["name"],
  },
  outputDescription:
    "The created todo, including its categories. Set `appendState` to append it as `todo` for later tasks.",
  exampleConfig: {
    name: "Review tax documents",
    description: "Check the receipts and file the return.",
    doByDate: "2026-11-20T17:00:00+01:00",
    done: false,
    categories: ["Finance", "Admin"],
  },
};

export const createTodoTool: Tool = {
  definition,

  async execute(context) {
    const input = mergeToolInput(context);

    const name = requireNonEmptyString(
      readString(input, "name"),
      "name",
    ).trim();
    const description = readString(input, "description")?.trim() ?? "";
    const done = readBoolean(input, "done") ?? false;
    const dateInput = readDateInput(input);
    const parsedDate = parseTodoDateTimeLenient(dateInput);
    const doByDate = parsedDate.date;
    const categories =
      (await resolveCategoriesInput(context.userId, input)) ?? [];

    const warnings: string[] = [];
    if (parsedDate.invalid && dateInput !== undefined) {
      const warning = todoDateWarning(
        dateInput,
        "not an ISO 8601 date-time; the todo was created without a due date",
      );
      console.warn(`[create_todo] ${warning}`);
      warnings.push(warning);
    }

    // The caller is always the author; only the actor (assignee) may differ.
    const actor = await resolveTodoActor(input, context.userId);

    const todo = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(todos)
        .values({
          name,
          description,
          doByDate,
          done,
          authorId: context.userId,
          actorId: actor.id,
        })
        .returning();

      if (!created) {
        throw new Error("failed to create todo");
      }

      if (categories.length > 0) {
        await tx.insert(todoCategories).values(
          categories.map((category) => ({
            todoId: created.id,
            categoryId: category.id,
          })),
        );
      }

      return created;
    });

    await saveTodoWithEmbedding(todo);

    return {
      output: {
        todo: await toToolTodo(todo, { categories, actorName: actor.name }),
        ...(warnings.length > 0 ? { warnings } : {}),
      },
      summary: doByDate
        ? `Created todo "${name}" for ${actor.name} (due ${doByDate.toISOString()})`
        : `Created todo "${name}" for ${actor.name}`,
    };
  },
};
