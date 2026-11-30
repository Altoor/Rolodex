import { db, todos } from "@repo/db";
import {
  mergeToolInput,
  readBoolean,
  readString,
  requireNonEmptyString,
} from "../../utils";
import type { Tool, ToolDefinition } from "../../model";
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
    },
    required: ["name"],
  },
  outputDescription:
    "The created todo. Set `appendState` to append it as `todo` for later tasks.",
  exampleConfig: {
    name: "Review tax documents",
    description: "Check the receipts and file the return.",
    doByDate: "2026-11-20T17:00:00+01:00",
    done: false,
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

    const [todo] = await db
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

    if (!todo) {
      throw new Error("failed to create todo");
    }

    await saveTodoWithEmbedding(todo);

    return {
      output: {
        todo: await toToolTodo(todo, actor.name),
        ...(warnings.length > 0 ? { warnings } : {}),
      },
      summary: doByDate
        ? `Created todo "${name}" for ${actor.name} (due ${doByDate.toISOString()})`
        : `Created todo "${name}" for ${actor.name}`,
    };
  },
};
