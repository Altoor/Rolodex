import { describe, expect, it } from "vitest";
import type { TaskResultFormValues } from "../task-form";
import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_PROBABILITY_THRESHOLD,
  mirrorResultsToDecision,
  sameResultBranch,
} from "./task-builder-service";

const result = (
  overrides: Partial<TaskResultFormValues> = {},
): TaskResultFormValues => ({
  id: null,
  type: "choice",
  taskId: 7,
  scoreThreshold: null,
  resultTaskId: null,
  confidenceThreshold: null,
  option: null,
  probabilityThreshold: null,
  ...overrides,
});

describe("mirrorResultsToDecision", () => {
  it("keeps matching choice branches and adds missing defaults", () => {
    const existing = result({
      id: 3,
      option: "Keep",
      probabilityThreshold: 0.65,
      confidenceThreshold: 0.9,
      resultTaskId: 42,
    });

    const mirrored = mirrorResultsToDecision(
      { type: "choice", options: ["Keep", "Add"] },
      [existing, result({ id: 4, option: "Stale" })],
    );

    expect(mirrored).toHaveLength(2);
    expect(mirrored[0]).toMatchObject({
      id: 3,
      option: "Keep",
      probabilityThreshold: 0.65,
      confidenceThreshold: 0.9,
      resultTaskId: 42,
    });
    expect(mirrored[1]).toMatchObject({
      id: null,
      option: "Add",
      probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
      confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      resultTaskId: null,
    });
  });

  it("trims and de-duplicates choice options", () => {
    const mirrored = mirrorResultsToDecision(
      { type: "choice", options: [" Yes ", "Yes", "", "No"] },
      [],
    );

    expect(mirrored.map((entry) => entry.option)).toEqual(["Yes", "No"]);
  });

  it("defaults score and noul branches", () => {
    expect(mirrorResultsToDecision({ type: "score", options: [] }, [])).toEqual(
      [
        expect.objectContaining({
          type: "score",
          scoreThreshold: null,
          probabilityThreshold: null,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        }),
      ],
    );

    expect(mirrorResultsToDecision({ type: "noul", options: [] }, [])).toEqual([
      expect.objectContaining({
        type: "noul",
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      }),
    ]);
  });

  it("clears the branches when no decision is selected", () => {
    expect(mirrorResultsToDecision(null, [result({ option: "Keep" })])).toEqual(
      [],
    );
  });

  it("uses the given task id for newly-created branches", () => {
    const [branch] = mirrorResultsToDecision(
      { type: "noul", options: [] },
      [],
      99,
    );

    expect(branch?.taskId).toBe(99);
  });
});

describe("sameResultBranch", () => {
  it("matches non-choice branches by type", () => {
    expect(
      sameResultBranch(
        result({ type: "noul", option: null }),
        result({ type: "noul", option: "ignored" }),
      ),
    ).toBe(true);
  });

  it("matches choice branches by trimmed option", () => {
    expect(
      sameResultBranch(result({ option: " Yes " }), result({ option: "Yes" })),
    ).toBe(true);
    expect(
      sameResultBranch(result({ option: "Yes" }), result({ option: "No" })),
    ).toBe(false);
  });
});
