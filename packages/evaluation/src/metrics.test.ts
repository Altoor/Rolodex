import { describe, expect, it } from "vitest";
import {
  containsScore,
  decisionAccuracyScore,
  exactMatchScore,
  factualCorrectnessScore,
  goalAccuracyScore,
  toolCallAccuracyScore,
  toolCallF1Score,
} from "./metrics";
import { createStaticJudge } from "./ollama-judge";

describe("exactMatchScore", () => {
  it("ignores case, surrounding punctuation, and whitespace", () => {
    expect(exactMatchScore("Hello world.", "  hello   WORLD  ")).toBe(1);
  });

  it("fails when wording differs", () => {
    expect(exactMatchScore("hello world", "goodbye world")).toBe(0);
  });
});

describe("containsScore", () => {
  it("scores the fraction of required substrings", () => {
    const score = containsScore(
      ["refund", "Friday", "missing"],
      "A refund was sent on Friday.",
    );
    expect(score.score).toBeCloseTo(2 / 3);
    expect(score.details).toEqual({ missing: ["missing"] });
  });

  it("is case-insensitive by default", () => {
    expect(containsScore(["friday"], "Sent on FRIDAY").score).toBe(1);
  });
});

describe("decisionAccuracyScore", () => {
  it("matches the chosen option", () => {
    expect(
      decisionAccuracyScore(
        { option: "Reply today" },
        { output: "Reply today", decisionOption: "reply TODAY" },
      ).score,
    ).toBe(1);
  });

  it("scores a wrong or missing choice as zero", () => {
    expect(
      decisionAccuracyScore(
        { option: "Reply today" },
        { output: "Handle later", decisionOption: "Handle later" },
      ).score,
    ).toBe(0);
    expect(
      decisionAccuracyScore({ option: "Reply today" }, { output: "" }).score,
    ).toBe(0);
  });
});

describe("tool call metrics", () => {
  it("rewards calls reproduced in order", () => {
    expect(
      toolCallAccuracyScore(["a", "b", "c"], ["a", "x", "c"]).score,
    ).toBeCloseTo(2 / 3);
    expect(toolCallAccuracyScore(["a", "b"], ["a", "b"]).score).toBe(1);
  });

  it("computes multiset F1 with extra and missing calls", () => {
    // expected 3, actual 3, matched 2 => precision 2/3, recall 2/3, F1 2/3.
    const score = toolCallF1Score(["a", "b", "c"], ["a", "b", "d"]);
    expect(score.score).toBeCloseTo(2 / 3);
    expect(score.details).toMatchObject({
      matched: 2,
      precision: 2 / 3,
      recall: 2 / 3,
    });
  });

  it("handles empty expectations", () => {
    expect(toolCallF1Score([], []).score).toBe(1);
    expect(toolCallF1Score([], ["a"]).score).toBe(0);
    expect(toolCallAccuracyScore([], ["a"]).score).toBe(1);
  });
});

describe("judge-backed metrics", () => {
  it("returns the judge verdict and reason", async () => {
    const judge = createStaticJudge({
      factualCorrectness: { score: 0.75, reason: "mostly consistent" },
      goalAccuracy: 1,
    });
    const factual = await factualCorrectnessScore(
      judge,
      "reference",
      "candidate",
    );
    expect(factual).toMatchObject({
      metric: "factualCorrectness",
      score: 0.75,
      reason: "mostly consistent",
    });

    const goal = await goalAccuracyScore(judge, "goal", "candidate");
    expect(goal.score).toBe(1);
  });

  it("clamps out-of-range judge scores", async () => {
    const judge = createStaticJudge({ goalAccuracy: 3 });
    const goal = await goalAccuracyScore(judge, "goal", "candidate");
    expect(goal.score).toBe(1);
  });
});
