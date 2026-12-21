import { eq } from "drizzle-orm";
import { db, todos } from "@repo/db";
import { mergeToolInput, readBoolean } from "../../utils";
import { ToolInputError, type Tool, type ToolDefinition } from "../../model";
import { loadCategoriesForTodo } from "../category/services/category";
import { canManageTodo } from "./services/permissions";
import {
  replaceTodoInToolState,
  resolveTodoId,
  toToolTodo,
} from "./services/todo";

const definition: ToolDefinition = {
  key: "archive_todo",
  name: "Archive todo",
  description:
    "Archive or restore a todo. The todo can be selected by id, by find_todo output, or inferred from state.",
  category: "todo",
  usesModel: true,
  inputMode: "json",
  inputSchema: {
    type: "object",
    properties: {
      id: {
        type: "number",
        description: "Optional todo id.",
      },
      archived: {
        type: "boolean",
        description: "True archives the todo, false restores it.",
        default: true,
      },
      decisionModel: {
        type: "string",
        description:
          "Optional decision model used to select the todo. Defaults to the user's default decision model.",
      },
    },
  },
  outputDescription: "The archived or restored todo.",
  exampleConfig: { id: 3, archived: true },
};

export const archiveTodoTool: Tool = {
  definition,

  async execute(context) {
    const archived = readBoolean(mergeToolInput(context), "archived") ?? true;
    const todo = await resolveTodoId(context, { includeArchived: true });

    if (!canManageTodo(todo, context.userId)) {
      throw new ToolInputError(
        "only the todo's author can archive or restore it",
      );
    }

    const [updated] = await db
      .update(todos)
      .set({ archivedAt: archived ? new Date() : null })
      .where(eq(todos.id, todo.id))
      .returning();

    if (!updated) {
      throw new ToolInputError(`todo ${todo.id} not found`);
    }

    const categories = await loadCategoriesForTodo(updated.id);
    const toolTodo = await toToolTodo(updated, { categories });

    return {
      output: { todo: toolTodo },
      summary: archived
        ? `Archived todo "${updated.name}"`
        : `Restored todo "${updated.name}"`,
      // Keep the find_todo snapshot in sync for a following display_todo.
      toolState: replaceTodoInToolState(context.toolState, toolTodo),
    };
  },
};
