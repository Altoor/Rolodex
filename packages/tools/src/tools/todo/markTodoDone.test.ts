import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../model";

const dbMocks = vi.hoisted(() => {
  const returning = vi.fn();
  const where = vi.fn(() => ({ returning }));
  const set = vi.fn(() => ({ where }));
  const update = vi.fn(() => ({ set }));

  return { returning, where, set, update };
});

vi.mock("@repo/db", () => ({
  db: { update: dbMocks.update },
  todos: { id: "todos.id" },
  users: {},
}));

vi.mock("@repo/ai", () => ({
  todoEmbeddingText: () => "",
  tryEmbedText: async () => null,
}));

vi.mock("drizzle-orm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("drizzle-orm")>();
  return { ...actual, eq: () => ({}) };
});

const todoServices = vi.hoisted(() => ({
  resolveTodoId: vi.fn(),
  toToolTodo: vi.fn(),
}));

vi.mock("./services/todo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./services/todo")>();
  return { ...actual, ...todoServices };
});

vi.mock("../category/services/category", () => ({
  loadCategoriesForTodo: vi.fn(async () => []),
  toToolCategory: (category: unknown) => category,
}));

import { markTodoDoneTool } from "./markTodoDone";

const todo = {
  id: 22,
  name: "Check in with Nat",
  description: "Reach out to Nat",
  done: true,
  doByDate: null,
  createdAt: null,
  archivedAt: null,
  authorId: 1,
  actorId: 1,
  actorName: "Alice",
  categories: [],
};

function context(toolState: unknown[] = []): ToolRunContext {
  return {
    userId: 1,
    runId: "run",
    taskId: 1,
    queuedTaskId: 1,
    state: "I checked in with Nat",
    toolState,
    outputType: "normal",
    config: {},
    model: null,
    decisionModel: null,
  };
}

describe("mark_todo_done tool state", () => {
  beforeEach(() => {
    todoServices.resolveTodoId.mockReset();
    todoServices.toToolTodo.mockReset();
    dbMocks.returning.mockReset();

    todoServices.resolveTodoId.mockResolvedValue({ id: todo.id });
    todoServices.toToolTodo.mockResolvedValue(todo);
    dbMocks.returning.mockResolvedValue([
      {
        id: todo.id,
        name: todo.name,
        description: todo.description,
        done: true,
        doByDate: null,
        createdAt: null,
        archivedAt: null,
        authorId: 1,
        actorId: 1,
      },
    ]);
  });

  it("replaces the find_todo snapshot so the follow-up display is current", async () => {
    const staleTodo = { ...todo, done: false };
    const execution = await markTodoDoneTool.execute(
      context([{ todo: staleTodo, matched: true }]),
    );

    expect(execution.output).toEqual({ todo });
    expect(execution.toolState).toEqual([{ todo, matched: true }]);
  });

  it("updates the matching item inside a find_todos array", async () => {
    const other = { ...todo, id: 99, name: "Other" };
    const staleTodo = { ...todo, done: false };
    const execution = await markTodoDoneTool.execute(
      context([
        { todos: [staleTodo, other], matched: true },
        { text: "unrelated" },
      ]),
    );

    expect(execution.toolState).toEqual([
      { todos: [todo, other], matched: true },
      { text: "unrelated" },
    ]);
  });

  it("appends the updated todo when no snapshot exists", async () => {
    const execution = await markTodoDoneTool.execute(context());

    expect(execution.toolState).toEqual([{ todo, matched: true }]);
  });
});
