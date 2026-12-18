import { describe, expect, it } from "vitest";
import { extractRefineOutput } from "./refine-prompt-block";

describe("extractRefineOutput", () => {
  it("reads a normal refined output", () => {
    const view = extractRefineOutput({
      method: "refined",
      original: "I've talked to kristian",
      refined: "Mark the todo 'Check in with Kristian' as done.",
      changed: true,
      confidence: 0.9,
      clarityScore: null,
      reason: "Matched the todo.",
      tasks: [{ state: "Mark it done.", summary: "Mark it done." }],
      question: null,
    });

    expect(view).toMatchObject({
      method: "refined",
      original: "I've talked to kristian",
      changed: true,
      confidence: 0.9,
      questionPrompt: null,
    });
  });

  it("unwraps the toolState entry", () => {
    const view = extractRefineOutput({
      refine_prompt: {
        method: "needs_input",
        original: "A and B",
        refined: "Do A and B",
        changed: true,
        confidence: 0.3,
        clarityScore: 0.2,
        reason: "",
        tasks: ["Task A", "Task B"],
        question: { prompt: "One or two tasks?" },
      },
    });

    expect(view?.tasks).toEqual([
      { state: "Task A", summary: "Task A" },
      { state: "Task B", summary: "Task B" },
    ]);
    expect(view?.questionPrompt).toBe("One or two tasks?");
  });

  it("ignores unrelated shapes", () => {
    expect(extractRefineOutput(null)).toBeNull();
    expect(extractRefineOutput({ todos: [] })).toBeNull();
  });
});
