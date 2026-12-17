import { describe, expect, it } from "vitest";
import {
  buildRefineQuestion,
  decideRefinement,
  type RefineThresholds,
} from "./decision";
import type { RefineResponse } from "./parse";

const thresholds: RefineThresholds = {
  certaintyScore: 0.7,
  askThreshold: 0.4,
  minimumScore: 0.6,
  allowSplit: true,
  maxTasks: 4,
};

function response(overrides: Partial<RefineResponse> = {}): RefineResponse {
  return {
    clarity: "unclear",
    confidence: 0.8,
    refined: "Mark the following todo as done: 'Check in with Kristian'.",
    multipleTasks: false,
    tasks: ["Mark the following todo as done: 'Check in with Kristian'."],
    taskConfidence: 0.8,
    reason: "The matched todo makes the intent explicit.",
    ...overrides,
  };
}

describe("decideRefinement", () => {
  it("passes an already clear state through", () => {
    const original = "Create a todo called Buy milk";
    const decision = decideRefinement({
      response: response({
        clarity: "clear",
        refined: original,
        tasks: [original],
      }),
      originalState: original,
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("passthrough");
    expect(decision.refined).toBe(original);
  });

  it("accepts a high-confidence rewrite", () => {
    const decision = decideRefinement({
      response: response(),
      originalState: "I've talked to kristian",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("refine");
    expect(decision.refined).toContain("Check in with Kristian");
  });

  it("asks when confidence is low", () => {
    const decision = decideRefinement({
      response: response({ confidence: 0.2 }),
      originalState: "I've talked to kristian",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("ask");
    expect(decision.askReason).toBe("low-confidence");
  });

  it("accepts a medium-confidence rewrite when the score passes", () => {
    const decision = decideRefinement({
      response: response({ confidence: 0.55 }),
      originalState: "I've talked to kristian",
      thresholds,
      score: { normalized: 0.8, confidence: 0.8, raw: 2.4 },
    });

    expect(decision.mode).toBe("refine");
    expect(decision.clarityScore).toBe(0.8);
  });

  it("asks when the medium-confidence score fails", () => {
    const decision = decideRefinement({
      response: response({ confidence: 0.55 }),
      originalState: "I've talked to kristian",
      thresholds,
      score: { normalized: 0.3, confidence: 0.8, raw: 0.9 },
    });

    expect(decision.mode).toBe("ask");
    expect(decision.askReason).toBe("medium-score");
  });

  it("asks when a medium-confidence score could not run", () => {
    const decision = decideRefinement({
      response: response({ confidence: 0.55 }),
      originalState: "I've talked to kristian",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("ask");
    expect(decision.askReason).toBe("medium-score");
  });

  it("uses the explicit task when a vague state is mislabelled clear", () => {
    const decision = decideRefinement({
      response: response({
        clarity: "clear",
        confidence: 1,
        refined: "I've talked to kristian",
        tasks: ["Mark the todo 'Check in with Kristian' as done."],
      }),
      originalState: "I've talked to kristian",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("refine");
    expect(decision.refined).toContain("Check in with Kristian");
  });

  it("treats an unchanged rewrite as a passthrough", () => {
    const original = "I've talked to kristian";
    const decision = decideRefinement({
      response: response({
        confidence: 0.9,
        refined: original,
        tasks: [original],
      }),
      originalState: original,
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("passthrough");
  });

  it("splits when the task confidence is high", () => {
    const tasks = [
      "Mark the todo 'Check in with Kristian' as done.",
      "Mark the todo 'Talk to Kasper' as done.",
    ];
    const decision = decideRefinement({
      response: response({
        multipleTasks: true,
        tasks,
        taskConfidence: 0.9,
      }),
      originalState: "I've talked to kristian and Casper",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("split");
    expect(decision.tasks).toEqual(tasks);
  });

  it("asks when several tasks are suspected but not confirmed", () => {
    const decision = decideRefinement({
      response: response({
        multipleTasks: true,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.5,
      }),
      originalState: "A and B",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("ask");
    expect(decision.askReason).toBe("multiple-tasks");
  });

  it("splits several task strings with high confidence even when multipleTasks is false", () => {
    const decision = decideRefinement({
      response: response({
        multipleTasks: false,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.9,
      }),
      originalState: "A and B",
      thresholds,
      score: null,
    });

    expect(decision.mode).toBe("split");
    expect(decision.tasks).toEqual(["Task A", "Task B"]);
  });

  it("keeps one state when splitting is disabled", () => {
    const decision = decideRefinement({
      response: response({
        multipleTasks: true,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.9,
      }),
      originalState: "A and B",
      thresholds: { ...thresholds, allowSplit: false },
      score: null,
    });

    expect(decision.mode).toBe("refine");
    expect(decision.tasks).toEqual(["Task A", "Task B"]);
  });
});

describe("buildRefineQuestion", () => {
  it("offers the refined state and keeping the original", () => {
    const decision = decideRefinement({
      response: response({ confidence: 0.2 }),
      originalState: "I've talked to kristian",
      thresholds,
      score: null,
    });
    const question = buildRefineQuestion(decision, "I've talked to kristian");

    expect(question?.options.map((option) => option.id)).toEqual([
      "refined",
      "original",
    ]);
    expect(question?.options[0]?.nextState).toContain("Kristian");
    expect(question?.options[1]?.nextState).toBe("I've talked to kristian");
  });

  it("offers split and single-task options", () => {
    const decision = decideRefinement({
      response: response({
        multipleTasks: true,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.5,
      }),
      originalState: "A and B",
      thresholds,
      score: null,
    });
    const question = buildRefineQuestion(decision, "A and B");

    expect(question?.options.find((option) => option.id === "split"))
      .toMatchObject({ nextStates: ["Task A", "Task B"] });
    expect(question?.options.find((option) => option.id === "single"))
      .toMatchObject({ nextState: decision.refined });
  });
});
