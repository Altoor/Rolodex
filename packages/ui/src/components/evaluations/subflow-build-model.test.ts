import { describe, expect, it } from "vitest";
import {
  attemptsFromEvents,
  type SubflowBuildEventView,
} from "./subflow-build-model";

function event(
  overrides: Partial<SubflowBuildEventView> &
    Pick<SubflowBuildEventView, "sequence" | "kind">,
): SubflowBuildEventView {
  return {
    message: "",
    attempt: 1,
    maxAttempts: 5,
    thinking: null,
    detail: null,
    result: null,
    ...overrides,
  };
}

describe("attemptsFromEvents", () => {
  it("groups thinking chunks by attempt in sequence order", () => {
    const attempts = attemptsFromEvents([
      event({
        sequence: 2,
        kind: "thinking",
        thinking: "second",
        detail: { output: '{"b":1}' },
      }),
      event({ sequence: 1, kind: "thinking", thinking: "first" }),
      event({ sequence: 3, kind: "generated" }),
    ]);

    expect(attempts).toHaveLength(1);
    expect(attempts[0]?.thinking).toBe("firstsecond");
    expect(attempts[0]?.output).toBe('{"b":1}');
    expect(attempts[0]?.status).toBe("validating");
  });

  it("records validation errors from the failure detail", () => {
    const attempts = attemptsFromEvents([
      event({
        sequence: 1,
        kind: "validation_failed",
        message: "fallback",
        detail: { errors: ["missing entry", "dangling link"] },
      }),
    ]);

    expect(attempts[0]?.status).toBe("invalid");
    expect(attempts[0]?.validationErrors).toEqual([
      "missing entry",
      "dangling link",
    ]);
  });

  it("records the score, metrics, and retry feedback", () => {
    const attempts = attemptsFromEvents([
      event({
        sequence: 1,
        kind: "scored",
        detail: {
          passed: true,
          score: 0.8,
          toolCalls: ["prompt", "save"],
          metrics: { goal: 0.8 },
          feedback: "good",
        },
      }),
      event({
        sequence: 2,
        kind: "retry",
        attempt: 2,
        detail: { feedback: "try again" },
      }),
    ]);

    expect(attempts[0]).toMatchObject({
      attempt: 1,
      status: "scored",
      passed: true,
      score: 0.8,
      toolCalls: ["prompt", "save"],
      metrics: { goal: 0.8 },
      feedback: "good",
    });
    expect(attempts[1]).toMatchObject({
      attempt: 2,
      status: "running",
      feedback: "try again",
    });
  });
});
