import { describe, expect, it } from "vitest";
import {
  choiceAppendValue,
  choiceResumeStates,
  type PendingChoiceOption,
} from "./user-choice";

function option(
  overrides: Partial<PendingChoiceOption> = {},
): PendingChoiceOption {
  return {
    id: "refined",
    label: "Use the refined state",
    value: { refine_prompt: true },
    resultTaskId: 20,
    appendState: true,
    source: "dynamic",
    sourceHandle: "fallback",
    ...overrides,
  };
}

describe("choiceAppendValue", () => {
  it("prefers an explicit tool-state entry", () => {
    expect(
      choiceAppendValue(
        option({ toolStateAppend: { refine_prompt: { ok: true } } }),
      ),
    ).toEqual({ refine_prompt: { ok: true } });
  });

  it("keeps the decision-result wrapper for legacy options", () => {
    expect(
      choiceAppendValue(
        option({ source: "decisionResult", value: { type: "choice" } }),
      ),
    ).toEqual({ decision: { type: "choice" } });
  });

  it("falls back to the option value", () => {
    expect(choiceAppendValue(option({ value: "Task A" }))).toBe("Task A");
  });
});

describe("choiceResumeStates", () => {
  it("uses the current state when the option has no override", () => {
    expect(choiceResumeStates(option(), "original")).toEqual({
      nextState: "original",
      fanOutStates: [],
    });
  });

  it("uses an explicit next state", () => {
    expect(
      choiceResumeStates(option({ nextState: "Task A" }), "original"),
    ).toEqual({ nextState: "Task A", fanOutStates: [] });
  });

  it("returns fan-out states and ignores empty entries", () => {
    expect(
      choiceResumeStates(
        option({ nextStates: ["Task A", "", "Task B"] }),
        "original",
      ),
    ).toEqual({
      nextState: "original",
      fanOutStates: ["Task A", "Task B"],
    });
  });
});
