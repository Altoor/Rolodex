import { describe, expect, it } from "vitest";
import { computeNewOptions } from "./task-result-branch-sync";

// ---------------------------------------------------------------------------
// computeNewOptions  –  pure logic
// ---------------------------------------------------------------------------

describe("computeNewOptions", () => {
  it("returns all options when no branches exist yet", () => {
    const newOptions = computeNewOptions(["A", "B", "C"], []);
    expect(newOptions).toEqual(["A", "B", "C"]);
  });

  it("returns only options without branches", () => {
    const newOptions = computeNewOptions(["A", "B", "C"], ["A", "B"]);
    expect(newOptions).toEqual(["C"]);
  });

  it("handles an empty decision", () => {
    expect(computeNewOptions([], ["A"])).toEqual([]);
    expect(computeNewOptions([], [])).toEqual([]);
  });

  it("skips null entries", () => {
    const newOptions = computeNewOptions(["A", null, "B"], ["A"]);
    expect(newOptions).toEqual(["B"]);
  });

  it("preserves the original order of new options", () => {
    const newOptions = computeNewOptions(
      ["alpha", "beta", "gamma", "delta"],
      ["beta"],
    );
    expect(newOptions).toEqual(["alpha", "gamma", "delta"]);
  });

  it("returns everything when existing branches do not match", () => {
    // Existing branches with different option names don't match decision options.
    const newOptions = computeNewOptions(["A", "B"], ["X", "Y"]);
    expect(newOptions).toEqual(["A", "B"]);
  });
});
