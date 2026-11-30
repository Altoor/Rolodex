import { eq } from "drizzle-orm";
import { db, todos } from "@repo/db";
import { mergeToolInput, readBoolean, readString } from "../../utils";
import { ToolInputError, type Tool, type ToolDefinition } from "../../model";
import { parseTodoDateTimeLenient, todoDateWarning } from "./services/date";
import { canManageTodo } from "./services/permissions";
import { resolveOptionalActor } from "./services/actor";
import {
  resolveTodoId,
  saveTodoWithEmbedding,
  toToolTodo,
} from "./services/todo";

function readDateInput(input: Record<string, unknown>): string | undefined {
  return (
    readString(input, "doByDate") ??
    readString(input, "date") ??
    readString(input, "dueDate")
  );
}

const definition: ToolDefinition = {
  key: "update_todo",
  name: "Update todo",
  description:
    "Update a todo from explicit name, description, do-by date, done, and optional assignee values. Only provided fields change; only the author may reassign.",
  category: "todo",
  usesModel: true,
  modelRoles: ["embedding"],
  inputMode: "json",
  inputSchema: {
    type: "object",
    properties: {
      id: {
        type: "number",
        description:
          "Todo id. Can be supplied here or by a find_todo task in toolState.",
      },
      name: {
        type: "string",
        description: "New todo name. Omit to keep the current name.",
      },
      description: {
        type: "string",
        description:
          "New todo description. Omit to keep the current description; use an empty string to clear it.",
      },
      doByDate: {
        type: "string",
        description:
          "New do-by timestamp as an ISO 8601 date-time. Omit to keep the current value; use an empty string to clear it. `date` and `dueDate` are accepted aliases.",
      },
      done: {
        type: "boolean",
        description: "New done flag. Omit to keep the current value.",
      },
      actorId: {
        type: "number",
        description:
          "Optional new assignee user id. Only the author may reassign. Omit to keep the current assignee.",
      },
      actorName: {
        type: "string",
        description:
          "Optional new assignee display name, resolved case-insensitively. Only the author may reassign. Use `actorId` instead when display names repeat; ambiguous or unknown names fail instead of keeping the current assignee.",
      },
      decisionModel: {
        type: "string",
        description:
          "Optional decision model used to select the todo when no id is supplied. Defaults to the user's default decision model.",
      },
    },
  },
  outputDescription:
    "The updated todo. Set `appendState` to append it as `todo` for later tasks.",
  exampleConfig: {
    description: "Updated description.",
    done: false,
  },
};

export const updateTodoTool: Tool = {
  definition,

  async execute(context) {
    const todo = await resolveTodoId(context);
    const input = mergeToolInput(context);

    const suppliedName = readString(input, "name");
    if (suppliedName !== undefined && !suppliedName.trim()) {
      throw new ToolInputError(`"name" cannot be empty`);
    }

    const name = suppliedName?.trim();
    const description = readString(input, "description")?.trim();
    const dateInput = readDateInput(input);
    const parsedDate =
      dateInput !== undefined ? parseTodoDateTimeLenient(dateInput) : undefined;
    const doByDate = parsedDate?.invalid ? undefined : parsedDate?.date;
    const done = readBoolean(input, "done");
    const actor = await resolveOptionalActor(input);

    const warnings: string[] = [];
    if (parsedDate?.invalid && dateInput !== undefined) {
      const warning = todoDateWarning(
        dateInput,
        "not an ISO 8601 date-time; the existing due date was kept",
      );
      console.warn(`[update_todo] ${warning}`);
      warnings.push(warning);
    }

    // An actor may only toggle done. Everything else belongs to the author.
    if (
      !canManageTodo(todo, context.userId) &&
      (name !== undefined ||
        description !== undefined ||
        doByDate !== undefined ||
        actor !== undefined)
    ) {
      throw new ToolInputError(
        "only the todo's author can change its name, description, due date, or assignee; an actor may only mark it done",
      );
    }

    if (
      name === undefined &&
      description === undefined &&
      doByDate === undefined &&
      done === undefined &&
      actor === undefined
    ) {
      if (warnings.length > 0) {
        const [current] = await db
          .select()
          .from(todos)
          .where(eq(todos.id, todo.id))
          .limit(1);

        if (!current) {
          throw new ToolInputError(`todo ${todo.id} not found`);
        }

        return {
          output: { todo: await toToolTodo(current), warnings },
          summary: `Kept todo "${current.name}" unchanged (invalid doByDate ignored)`,
        };
      }

      throw new ToolInputError(
        "update_todo requires at least one of name, description, doByDate, done, actorId, or actorName",
      );
    }

    const [updated] = await db
      .update(todos)
      .set({
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(doByDate !== undefined ? { doByDate } : {}),
        ...(done !== undefined ? { done } : {}),
        ...(actor !== undefined ? { actorId: actor.id } : {}),
      })
      .where(eq(todos.id, todo.id))
      .returning();

    if (!updated) {
      throw new ToolInputError(`todo ${todo.id} not found`);
    }

    if (name !== undefined || description !== undefined) {
      await saveTodoWithEmbedding(updated);
    }

    return {
      output: {
        todo: await toToolTodo(updated, actor?.name),
        ...(warnings.length > 0 ? { warnings } : {}),
      },
      summary: `Updated todo "${updated.name}"`,
    };
  },
};
