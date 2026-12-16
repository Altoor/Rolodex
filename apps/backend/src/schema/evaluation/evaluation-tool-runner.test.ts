import { afterEach, describe, expect, it, vi } from "vitest";
import { getTool, ToolNoMatchError } from "@repo/tools";
import type { FlowTask } from "@repo/evaluation";
import { createEvaluationToolRunner } from "./evaluation-tool-runner";

function task(
  toolKey: string,
  toolConfig: Record<string, unknown> = {},
): FlowTask {
  return { id: 1, name: toolKey, type: "tool", toolKey, toolConfig };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createEvaluationToolRunner", () => {
  it("runs getter tools against the owner's real data", async () => {
    const findTodos = getTool("find_todos");
    if (!findTodos) throw new Error("find_todos is not registered");
    const execute = vi.spyOn(findTodos, "execute").mockResolvedValue({
      output: { todos: [{ id: 7, name: "Buy milk" }], matched: true },
      summary: 'Found 1 todo matching "milk"',
      toolStateAppend: { todos: [{ id: 7, name: "Buy milk" }], matched: true },
    });

    const runner = createEvaluationToolRunner({ userId: 42 });
    const execution = await runner.run({
      task: task("find_todos", { query: "milk" }),
      state: "find my milk todo",
      toolState: [],
    });

    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0]?.[0]).toMatchObject({
      userId: 42,
      state: "find my milk todo",
      config: { query: "milk" },
    });
    expect(execution.output).toMatchObject({
      todos: [{ id: 7, name: "Buy milk" }],
    });
    expect(execution.warnings ?? []).toEqual([]);
  });

  it("never executes mutating tools", async () => {
    const createTodo = getTool("create_todo");
    if (!createTodo) throw new Error("create_todo is not registered");
    const execute = vi.spyOn(createTodo, "execute");

    const runner = createEvaluationToolRunner({ userId: 42 });
    const execution = await runner.run({
      task: task("create_todo", { name: "Simulated task" }),
      state: "",
      toolState: [],
    });

    expect(execute).not.toHaveBeenCalled();
    expect(execution.output).toMatchObject({ simulated: true });
    expect(execution.warnings?.join(" ")).toMatch(
      /did not change real data/i,
    );
  });

  it("folds simulated creates into later finder results", async () => {
    const findTodos = getTool("find_todos");
    if (!findTodos) throw new Error("find_todos is not registered");
    vi.spyOn(findTodos, "execute").mockResolvedValue({
      output: { todos: [{ id: 1, name: "Real todo" }], matched: true },
      summary: "Found 1 todo",
      toolStateAppend: { todos: [{ id: 1, name: "Real todo" }], matched: true },
    });

    const runner = createEvaluationToolRunner({ userId: 42 });
    await runner.run({
      task: task("create_todo", { name: "New simulated todo" }),
      state: "",
      toolState: [],
    });
    const found = await runner.run({
      task: task("find_todos", { query: "todo" }),
      state: "",
      toolState: [],
    });

    const todos = (found.output as { todos: Array<{ name: string }> }).todos;
    expect(todos.map((todo) => todo.name)).toEqual([
      "Real todo",
      "New simulated todo",
    ]);
  });

  it("runs scan_files in read-only mode", async () => {
    const scanFiles = getTool("scan_files");
    if (!scanFiles) throw new Error("scan_files is not registered");
    const execute = vi.spyOn(scanFiles, "execute").mockResolvedValue({
      output: { changes: [], counts: {} },
      summary: "Scanned 0 files",
    });

    const runner = createEvaluationToolRunner({ userId: 42 });
    const execution = await runner.run({
      task: task("scan_files", { apply: true }),
      state: "",
      toolState: [],
    });

    expect(execute.mock.calls[0]?.[0]).toMatchObject({
      config: { apply: false },
    });
    expect(execution.warnings?.join(" ")).toMatch(/apply=false/i);
  });

  it("resolves a tool-initiated question to its recommended option", async () => {
    const refine = getTool("refine_prompt");
    if (!refine) throw new Error("refine_prompt is not registered");
    vi.spyOn(refine, "execute").mockResolvedValue({
      output: { status: "requires_user_input" },
      summary: "Confirm the refined state",
      ask: {
        prompt: 'Did you mean "Mark it done"?',
        recommendedOptionId: "refined",
        options: [
          {
            id: "refined",
            label: "Yes",
            nextState: "Mark the todo as done.",
          },
          { id: "original", label: "Keep original", nextState: "I've talked to him" },
        ],
      },
    });

    const runner = createEvaluationToolRunner({ userId: 42 });
    const execution = await runner.run({
      task: task("refine_prompt"),
      state: "I've talked to him",
      toolState: [],
    });

    expect(execution.nextState).toBe("Mark the todo as done.");
    expect(execution.ask).toBeUndefined();
    expect(execution.warnings?.join(" ")).toMatch(/auto-answered/i);
  });

  it("appends an empty result when a finder finds nothing", async () => {
    const findTodo = getTool("find_todo");
    if (!findTodo) throw new Error("find_todo is not registered");
    vi.spyOn(findTodo, "execute").mockRejectedValue(
      new ToolNoMatchError("no matching todo found"),
    );

    const runner = createEvaluationToolRunner({ userId: 42 });
    const execution = await runner.run({
      task: task("find_todo", { name: "missing" }),
      state: "",
      toolState: [],
    });

    expect(execution.output).toMatchObject({ matched: false });
    expect(execution.toolStateAppend).toMatchObject({
      todo: null,
      matched: false,
    });
  });
});
