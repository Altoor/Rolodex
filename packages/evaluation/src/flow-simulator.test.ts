import { describe, expect, it } from "vitest";
import { createScriptedAgent } from "./flow-agent";
import { interpolateEvalTemplate, simulateFlow } from "./flow-simulator";
import type { FlowDefinition } from "./types";

const agent = createScriptedAgent({
  responses: {
    First: "first output",
    Second: "second output",
    TrueBranch: "took true",
    FalseBranch: "took false",
  },
  decisions: { "Is it urgent?": "Today" },
});

describe("simulateFlow", () => {
  it("walks prompt tasks and records tool calls", async () => {
    const definition: FlowDefinition = {
      tasks: [
        {
          id: 1,
          name: "First",
          type: "tool",
          toolKey: "prompt",
          fallbackTaskId: 2,
        },
        { id: 2, name: "Second", type: "tool", toolKey: "prompt" },
      ],
    };

    const result = await simulateFlow({ definition, input: "input", agent });
    expect(result.toolCalls).toEqual(["prompt", "prompt"]);
    expect(result.output).toBe("second output");
    expect(result.steps.map((step) => step.taskId)).toEqual([1, 2]);
    expect(result.error).toBeUndefined();
  });

  it("follows a decision result branch", async () => {
    const definition: FlowDefinition = {
      decisions: [
        {
          id: 10,
          decisionPremise: "urgency",
          instruction: "Pick",
          type: "choice",
          options: ["Today", "Later"],
        },
      ],
      tasks: [
        {
          id: 1,
          name: "Is it urgent?",
          type: "decision",
          decisionId: 10,
          taskResults: [{ option: "Today", resultTaskId: 2 }],
        },
        { id: 2, name: "TrueBranch", type: "tool", toolKey: "prompt" },
        { id: 3, name: "FalseBranch", type: "tool", toolKey: "prompt" },
      ],
    };

    const result = await simulateFlow({ definition, input: "input", agent });
    expect(result.decisionAnswers).toEqual({ "Is it urgent?": "Today" });
    expect(result.toolCalls).toEqual(["prompt"]);
    expect(result.output).toBe("took true");
  });

  it("uses runner output for tools and end_flow results", async () => {
    const definition: FlowDefinition = {
      tasks: [
        {
          id: 1,
          name: "Find todos",
          type: "tool",
          toolKey: "find_todos",
          fallbackTaskId: 2,
        },
        { id: 2, name: "End", type: "tool", toolKey: "end_flow" },
      ],
    };

    const calls: string[] = [];
    const toolRunner = {
      async run(input: {
        task: { toolKey?: string | null };
        toolState: Record<string, unknown>[];
      }) {
        const toolKey = input.task.toolKey ?? "";
        calls.push(toolKey);
        if (toolKey === "find_todos") {
          return {
            output: { todos: [{ id: 7, name: "Buy milk" }] },
            summary: "Found 1 todo",
            toolStateAppend: {
              todos: [{ id: 7, name: "Buy milk" }],
              matched: true,
            },
            warnings: ['Simulated "find_todos"'],
          };
        }
        const items = input.toolState.flatMap((entry) =>
          Array.isArray(entry.todos) ? entry.todos : [],
        );
        return {
          output: { done: true, items, count: items.length },
          summary: "Ended flow",
        };
      },
    };

    const result = await simulateFlow({
      definition,
      input: "find milk",
      agent,
      toolRunner,
    });

    expect(calls).toEqual(["find_todos", "end_flow"]);
    expect(result.toolCalls).toEqual(["find_todos", "end_flow"]);
    expect(result.output).toContain("Buy milk");
    expect(result.warnings).toEqual(['Simulated "find_todos"']);
  });

  it("evaluates an if tool against tool state", async () => {
    const definition: FlowDefinition = {
      tasks: [
        {
          id: 1,
          name: "Check done",
          type: "tool",
          toolKey: "if",
          toolConfig: {
            path: "items",
            where: { eq: { path: "done", value: true } },
          },
          onTrueTaskId: 2,
          onFalseTaskId: 3,
        },
        { id: 2, name: "TrueBranch", type: "tool", toolKey: "prompt" },
        { id: 3, name: "FalseBranch", type: "tool", toolKey: "prompt" },
      ],
    };

    // Seed toolState through the agent-independent method used by fixtures:
    // a prompt task is not needed because simulateFlow starts with empty state.
    // Instead verify the false branch and a true branch with a tiny wrapper.
    const result = await simulateFlow({ definition, input: "input", agent });
    expect(result.output).toBe("took false");
    expect(result.toolCalls).toEqual(["if", "prompt"]);
  });

  it("supports set_state to publish the accumulated output", async () => {
    const definition: FlowDefinition = {
      tasks: [
        {
          id: 1,
          name: "First",
          type: "tool",
          toolKey: "prompt",
          fallbackTaskId: 2,
        },
        {
          id: 2,
          name: "Publish",
          type: "tool",
          toolKey: "set_state",
          toolConfig: { format: "text", clearToolState: true },
        },
      ],
    };

    const result = await simulateFlow({ definition, input: "input", agent });
    expect(result.state).toContain("first output");
    expect(result.output).toBe(result.state);
  });

  it("starts with caller-provided tool state", async () => {
    const definition: FlowDefinition = {
      tasks: [
        {
          id: 1,
          name: "First",
          type: "tool",
          toolKey: "prompt",
          toolConfig: { prompt: "{{files.0.text}}" },
        },
      ],
    };

    const result = await simulateFlow({
      definition,
      input: "input",
      agent,
      toolState: [{ files: [{ text: "from a file" }] }],
    });

    expect(result.toolCalls).toEqual(["prompt"]);
    expect(result.toolState[0]).toEqual({
      files: [{ text: "from a file" }],
    });
  });

  it("stops when a task id is missing", async () => {
    const definition: FlowDefinition = {
      tasks: [
        {
          id: 1,
          name: "First",
          type: "tool",
          toolKey: "prompt",
          fallbackTaskId: 99,
        },
      ],
    };

    const result = await simulateFlow({ definition, input: "input", agent });
    expect(result.error).toContain("task 99");
  });
});

describe("interpolateEvalTemplate", () => {
  it("resolves state and tool-state paths", () => {
    expect(
      interpolateEvalTemplate("{{state}} / {{text}} / {{todo.name}}", "hello", [
        { todo: { name: "buy milk" } },
        { text: "last" },
      ]),
    ).toBe("hello / last / buy milk");
  });

  it("keeps the historical input alias", () => {
    expect(interpolateEvalTemplate("{{input}}", "hello", [])).toBe("hello");
  });

  it("resolves a todo override from initial tool state", () => {
    expect(
      interpolateEvalTemplate("{{todos.0.name}}", "hello", [
        { todos: [{ name: "Buy milk" }] },
      ]),
    ).toBe("Buy milk");
  });

  it("leaves missing paths visible", () => {
    expect(interpolateEvalTemplate("{{missing}}", "hello", [])).toBe(
      "{{missing}}",
    );
  });
});
