import { describe, expect, it } from "vitest";
import { recommendPromotion } from "./compare";
import type { VersionScore } from "./types";

function score(overall: number, scores: Record<string, number>): VersionScore {
  return {
    targetKind: "flow",
    targetKey: "flow",
    targetVersion: 2,
    dataset: "demo",
    metricProvider: "native",
    scores,
    overallScore: overall,
    caseCount: 1,
    passedCount: 1,
    createdAt: new Date().toISOString(),
  };
}

describe("recommendPromotion", () => {
  it("recommends promotion when the candidate improves overall", () => {
    const result = recommendPromotion({
      candidate: score(0.9, { goalAccuracy: 0.9, toolCallF1: 0.9 }),
      standard: score(0.8, { goalAccuracy: 0.8, toolCallF1: 0.8 }),
    });
    expect(result.recommendation).toBe("promote");
    expect(result.delta).toBeCloseTo(0.1);
    expect(result.metricDeltas.goalAccuracy).toBeCloseTo(0.1);
    expect(result.metricDeltas.toolCallF1).toBeCloseTo(0.1);
  });

  it("keeps the standard when a shared metric regresses", () => {
    const result = recommendPromotion({
      candidate: score(0.85, { goalAccuracy: 1, toolCallF1: 0.7 }),
      standard: score(0.8, { goalAccuracy: 0.8, toolCallF1: 0.8 }),
    });
    expect(result.recommendation).toBe("keep-standard");
  });

  it("keeps the standard when improvement is within the noise threshold", () => {
    const result = recommendPromotion({
      candidate: score(0.805, { goalAccuracy: 0.805 }),
      standard: score(0.8, { goalAccuracy: 0.8 }),
    });
    expect(result.recommendation).toBe("keep-standard");
  });

  it("promotes a first version only when it is at least half correct", () => {
    expect(
      recommendPromotion({
        candidate: score(0.7, { goalAccuracy: 0.7 }),
        standard: null,
      }).recommendation,
    ).toBe("promote");
    expect(
      recommendPromotion({
        candidate: score(0.2, { goalAccuracy: 0.2 }),
        standard: null,
      }).recommendation,
    ).toBe("keep-standard");
  });

  it("reports insufficient data without a candidate", () => {
    expect(
      recommendPromotion({ candidate: null, standard: score(0.8, {}) })
        .recommendation,
    ).toBe("insufficient-data");
  });
});
