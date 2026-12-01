import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeNewOptions } from "./task-result-branch-sync";

// ---------------------------------------------------------------------------
// Mocked database + createTaskResult imports for syncResultBranches.
// vi.mock is hoisted, so all shared fns are created with vi.hoisted.
// ---------------------------------------------------------------------------

const { findFirst, selectWhere, select, createTaskResult } = vi.hoisted(() => {
  const selectWhere = vi.fn();
  const selectFrom = vi.fn(() => ({ where: selectWhere }));
  const select = vi.fn(() => ({ from: selectFrom }));
  const findFirst = vi.fn();
  const createTaskResult = vi.fn();
  return { findFirst, selectWhere, select, createTaskResult };
});

vi.mock("@repo/db", () => ({
  db: {
    query: { decisions: { findFirst } },
    select,
  },
  decisions: {},
  taskResults: { option: "option", taskId: "taskId" },
}));

vi.mock("../task-result/task-result-service", () => ({
  createTaskResult,
}));

import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_PROBABILITY_THRESHOLD,
  syncResultBranches,
} from "./task-result-branch-sync-db";

// ---------------------------------------------------------------------------
// Deleting a choice option — pure option diff
// ---------------------------------------------------------------------------

describe("computeNewOptions — deleting a choice option", () => {
  it("creates nothing when an option is removed from the decision", () => {
    // Decision used to be [A, B, C]; B was deleted, leaving [A, C].
    // Existing branches still contain B's now-orphaned branch.
    expect(computeNewOptions(["A", "C"], ["A", "B", "C"])).toEqual([]);
  });

  it("never re-creates a branch for a deleted option", () => {
    // B is no longer in the decision, so it can never be selected again.
    const newOptions = computeNewOptions(["A", "C"], ["A"]);
    expect(newOptions).toEqual(["C"]);
    expect(newOptions).not.toContain("B");
  });

  it("creates nothing when every option is deleted", () => {
    expect(computeNewOptions([], ["A", "B"])).toEqual([]);
  });

  it("still creates branches for options that survive the delete", () => {
    // [A, B, C] → delete B → [A, C]; only C is missing locally.
    expect(computeNewOptions(["A", "C"], ["A"])).toEqual(["C"]);
  });
});

// ---------------------------------------------------------------------------
// Deleting a choice option — syncResultBranches against a mocked DB
// ---------------------------------------------------------------------------

describe("syncResultBranches — deleting a choice option", () => {
  beforeEach(() => {
    findFirst.mockReset();
    selectWhere.mockReset();
    createTaskResult.mockReset();
  });

  it("leaves the orphaned branch in place and creates nothing", async () => {
    // B was deleted from the decision; its branch is still persisted and is
    // intentionally left untouched by the add-only sync.
    findFirst.mockResolvedValue({
      id: 1,
      type: "choice",
      options: ["A", "C"],
    });
    selectWhere.mockResolvedValue([
      { option: "A" },
      { option: "B" },
      { option: "C" },
    ]);

    const created = await syncResultBranches(7, 42, 1);

    expect(created).toEqual([]);
    expect(createTaskResult).not.toHaveBeenCalled();
  });

  it("only adds branches for new options, never for removed ones", async () => {
    // A single edit removes B and adds D: [A, B, C] → [A, C, D].
    findFirst.mockResolvedValue({
      id: 1,
      type: "choice",
      options: ["A", "C", "D"],
    });
    selectWhere.mockResolvedValue([
      { option: "A" },
      { option: "B" },
      { option: "C" },
    ]);
    createTaskResult.mockResolvedValue({ id: 99, option: "D" });

    const created = await syncResultBranches(7, 42, 1);

    expect(createTaskResult).toHaveBeenCalledTimes(1);
    expect(createTaskResult).toHaveBeenCalledWith(7, {
      taskId: 42,
      type: "choice",
      option: "D",
      probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
      confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      resultTaskId: null,
    });
    expect(createTaskResult).not.toHaveBeenCalledWith(
      7,
      expect.objectContaining({ option: "B" }),
    );
    expect(created).toHaveLength(1);
  });

  it("creates nothing when every option has been deleted", async () => {
    findFirst.mockResolvedValue({ id: 1, type: "choice", options: [] });

    const created = await syncResultBranches(7, 42, 1);

    expect(created).toEqual([]);
    expect(createTaskResult).not.toHaveBeenCalled();
    // The branch lookup is skipped entirely once the decision is empty.
    expect(selectWhere).not.toHaveBeenCalled();
  });

  it("returns nothing when the referenced decision no longer exists", async () => {
    findFirst.mockResolvedValue(undefined);

    const created = await syncResultBranches(7, 42, 1);

    expect(created).toEqual([]);
    expect(createTaskResult).not.toHaveBeenCalled();
  });
});
