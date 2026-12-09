import { describe, expect, it } from "vitest";
import { pendingStandardFlowUpdates } from "./standard-flow-updates-model";

describe("pendingStandardFlowUpdates", () => {
  it("keeps only updates that need review and have a target version", () => {
    const updates = pendingStandardFlowUpdates([
      {
        needsReview: true,
        subflowId: 1,
        availableVersion: 3,
        currentVersion: 2,
        customized: false,
        name: "Email flow",
      },
      { needsReview: false, subflowId: 2, availableVersion: 4, name: "Old" },
      { needsReview: true, subflowId: null, availableVersion: 5 },
      { needsReview: true, subflowId: 3, availableVersion: null },
    ]);

    expect(updates).toEqual([
      {
        subflowId: 1,
        availableVersion: 3,
        currentVersion: 2,
        customized: false,
        name: "Email flow",
      },
    ]);
  });

  it("falls back to a readable name when the standard has none", () => {
    const [update] = pendingStandardFlowUpdates([
      { needsReview: true, subflowId: 7, availableVersion: 1 },
    ]);

    expect(update?.name).toBe("Standard flow");
    expect(update?.currentVersion).toBeUndefined();
  });

  it("handles a missing query result", () => {
    expect(pendingStandardFlowUpdates(null)).toEqual([]);
    expect(pendingStandardFlowUpdates(undefined)).toEqual([]);
  });
});
