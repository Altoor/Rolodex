import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_PROBABILITY_THRESHOLD,
  desiredResultBranches,
  planResultBranchSync,
} from "./task-result-branch-sync";

// ---------------------------------------------------------------------------
// desiredResultBranches — defaults per decision type
// ---------------------------------------------------------------------------

describe("desiredResultBranches", () => {
  it("creates one branch per choice option with the standard defaults", () => {
    expect(
      desiredResultBranches({ type: "choice", options: ["A", "B", "C"] }),
    ).toEqual([
      {
        type: "choice",
        option: "A",
        scoreThreshold: null,
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      },
      {
        type: "choice",
        option: "B",
        scoreThreshold: null,
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      },
      {
        type: "choice",
        option: "C",
        scoreThreshold: null,
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      },
    ]);
  });

  it("trims options, skips blanks, and collapses duplicates", () => {
    expect(
      desiredResultBranches({
        type: "choice",
        options: ["A", " A ", "", null, "B"],
      }).map((branch) => branch.option),
    ).toEqual(["A", "B"]);
  });

  it("creates one score branch with no score value and confidence 0.5", () => {
    expect(desiredResultBranches({ type: "score", options: ["ignored"] })).toEqual(
      [
        {
          type: "score",
          option: null,
          scoreThreshold: null,
          probabilityThreshold: null,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        },
      ],
    );
  });

  it("creates one noul branch with noul probability 0.8 and confidence 0.5", () => {
    expect(desiredResultBranches({ type: "noul", options: null })).toEqual([
      {
        type: "noul",
        option: null,
        scoreThreshold: null,
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      },
    ]);
  });

  it("returns nothing for an unknown type", () => {
    expect(desiredResultBranches({ type: "other", options: ["A"] })).toEqual([]);
  });

  it("returns nothing for a choice with no options", () => {
    expect(desiredResultBranches({ type: "choice", options: [] })).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// planResultBranchSync — add, keep, delete
// ---------------------------------------------------------------------------

describe("planResultBranchSync", () => {
  it("adds every branch when none exist", () => {
    const desired = desiredResultBranches({
      type: "choice",
      options: ["A", "B"],
    });

    expect(planResultBranchSync(desired, [])).toEqual({
      toAdd: desired,
      toDelete: [],
    });
  });

  it("keeps matching branches untouched and adds only missing options", () => {
    const desired = desiredResultBranches({
      type: "choice",
      options: ["A", "B", "C"],
    });

    const plan = planResultBranchSync(desired, [
      { id: 10, type: "choice", option: "A" },
      { id: 11, type: "choice", option: "C" },
    ]);

    expect(plan.toDelete).toEqual([]);
    expect(plan.toAdd.map((branch) => branch.option)).toEqual(["B"]);
  });

  it("deletes branches for options removed from the decision", () => {
    const desired = desiredResultBranches({
      type: "choice",
      options: ["A", "C"],
    });

    const plan = planResultBranchSync(desired, [
      { id: 10, type: "choice", option: "A" },
      { id: 11, type: "choice", option: "B" },
      { id: 12, type: "choice", option: "C" },
    ]);

    expect(plan.toAdd).toEqual([]);
    expect(plan.toDelete).toEqual([{ id: 11, type: "choice", option: "B" }]);
  });

  it("deletes every stale branch when the decision type changes", () => {
    const desired = desiredResultBranches({ type: "score" });

    const plan = planResultBranchSync(desired, [
      { id: 10, type: "choice", option: "A" },
      { id: 11, type: "choice", option: "B" },
    ]);

    expect(plan.toAdd.map((branch) => branch.type)).toEqual(["score"]);
    expect(plan.toDelete.map((branch) => branch.id)).toEqual([10, 11]);
  });

  it("keeps one score branch and deletes duplicates", () => {
    const desired = desiredResultBranches({ type: "score" });

    const plan = planResultBranchSync(desired, [
      { id: 10, type: "score", option: null },
      { id: 11, type: "score", option: null },
    ]);

    expect(plan.toAdd).toEqual([]);
    expect(plan.toDelete.map((branch) => branch.id)).toEqual([11]);
  });

  it("deletes everything when the decision is gone", () => {
    const plan = planResultBranchSync([], [
      { id: 10, type: "noul", option: null },
      { id: 11, type: "choice", option: "A" },
    ]);

    expect(plan.toAdd).toEqual([]);
    expect(plan.toDelete.map((branch) => branch.id)).toEqual([10, 11]);
  });
});
