import { describe, expect, it } from "vitest";
import { parseBuild } from "./subflow-builder";

const input = {
  description: "Answer the user's question with a short reply.",
};

function rawDefinition(tasks: unknown[], test: unknown = undefined) {
  return {
    name: "Answer question",
    key: "answer-question",
    description: "Answers a question.",
    test: test ?? {
      input: "What is the capital of Denmark?",
      expected: { toolCalls: ["prompt"], goal: "Answer Copenhagen." },
    },
    definition: {
      tasks,
      decisions: [],
    },
  };
}

describe("parseBuild", () => {
  it("folds a bare tool key used as a task type into a tool task", () => {
    const parsed = parseBuild(
      rawDefinition([
        { key: "ask", name: "Ask", type: "prompt", fallbackTaskId: "end" },
        { key: "end", name: "End", type: "end_flow" },
      ]),
      input,
    );

    const tasks = parsed.definition.tasks as Array<Record<string, unknown>>;
    expect(tasks[0]).toMatchObject({
      type: "tool",
      toolKey: "prompt",
      fallbackTaskId: "end",
    });
    expect(tasks[1]).toMatchObject({ type: "tool", toolKey: "end_flow" });
    expect(parsed.definition.entryTaskId).toBe("ask");
    expect(parsed.definition.exits).toEqual([
      { id: "out", name: "Out", sourceTaskId: "end", sourceHandle: null },
    ]);
  });

  it("maps the legacy textPrompt type to the prompt tool", () => {
    const parsed = parseBuild(
      rawDefinition([
        { key: "ask", name: "Ask", type: "textPrompt" },
      ]),
      input,
    );

    const tasks = parsed.definition.tasks as Array<Record<string, unknown>>;
    expect(tasks[0]).toMatchObject({ type: "tool", toolKey: "prompt" });
  });

  it("prefers an explicit example input over the model's test input", () => {
    const parsed = parseBuild(rawDefinition([{ key: "ask", type: "prompt" }]), {
      ...input,
      exampleInput: "  Use this request  ",
    });

    expect(parsed.test.input).toBe("Use this request");
  });

  it("rejects a definition with no tasks", () => {
    expect(() => parseBuild(rawDefinition([]), input)).toThrow(
      /definition.tasks must not be empty/,
    );
  });
});
