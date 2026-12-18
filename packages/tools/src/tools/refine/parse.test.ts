import { describe, expect, it } from "vitest";
import { ToolInputError } from "../../model";
import { parseRefineResponse, stripJsonFence } from "./parse";

const valid = {
  clarity: "unclear",
  confidence: 0.62,
  refined: "Mark the todo as done.",
  multipleTasks: false,
  tasks: ["Mark the todo as done."],
  taskConfidence: 0.6,
  reason: "The todo match is clear.",
};

describe("stripJsonFence", () => {
  it("unwraps a json code fence", () => {
    expect(stripJsonFence('```json\n{"ok":true}\n```')).toBe('{"ok":true}');
  });

  it("leaves plain text alone", () => {
    expect(stripJsonFence('{"ok":true}')).toBe('{"ok":true}');
  });
});

describe("parseRefineResponse", () => {
  it("parses a valid response", () => {
    expect(parseRefineResponse(JSON.stringify(valid), "I talked to Kristian"))
      .toMatchObject({
        clarity: "unclear",
        confidence: 0.62,
        refined: "Mark the todo as done.",
        multipleTasks: false,
        tasks: ["Mark the todo as done."],
        taskConfidence: 0.6,
      });
  });

  it("accepts fenced JSON and clamps confidence", () => {
    const parsed = parseRefineResponse(
      `\`\`\`json\n${JSON.stringify({ ...valid, confidence: 4 })}\n\`\`\``,
      "state",
    );
    expect(parsed.confidence).toBe(1);
  });

  it("dedupes tasks and respects maxTasks", () => {
    const parsed = parseRefineResponse(
      JSON.stringify({
        ...valid,
        multipleTasks: true,
        tasks: ["A", "A", "B", "C"],
      }),
      "state",
      2,
    );
    expect(parsed.tasks).toEqual(["A", "B"]);
  });

  it("falls back to the original when refined is missing", () => {
    const rest: Record<string, unknown> = { ...valid };
    delete rest.refined;
    const parsed = parseRefineResponse(JSON.stringify(rest), "original state");
    expect(parsed.refined).toBe("original state");
  });

  it("fails loudly on invalid JSON", () => {
    expect(() => parseRefineResponse("not json", "state")).toThrow(
      ToolInputError,
    );
    expect(() => parseRefineResponse("not json", "state")).toThrow(
      /Raw output:\nnot json/,
    );
  });

  it("requires a JSON object", () => {
    expect(() => parseRefineResponse("[]", "state")).toThrow(
      /expected a JSON object/,
    );
  });
});
