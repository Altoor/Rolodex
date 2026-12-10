import { beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mocked database + template refresh for the result-branch sync.
// vi.mock is hoisted, so every shared fn is created with vi.hoisted.
// ---------------------------------------------------------------------------

const {
  state,
  tables,
  findFirst,
  select,
  deleteFn,
  insert,
  refresh,
} = vi.hoisted(() => {
  const tables = {
    decisions: { name: "decisions" },
    tasks: { name: "tasks" },
    taskResults: { name: "taskResults" },
  };

  const state = {
    decisions: [] as Array<Record<string, unknown>>,
    tasks: [] as Array<Record<string, unknown>>,
    existing: [] as Array<Record<string, unknown>>,
    inserted: [] as Array<Record<string, unknown>>,
    decisionById: undefined as Record<string, unknown> | undefined,
    nextId: 100,
  };

  const thenable = (rows: Array<Record<string, unknown>>) => {
    const promise = Promise.resolve(rows) as Promise<
      Array<Record<string, unknown>>
    > & { limit: () => Promise<Array<Record<string, unknown>>> };
    promise.limit = async () => rows;
    return promise;
  };

  const select = vi.fn(() => ({
    from: vi.fn((table: { name: string }) => ({
      where: vi.fn(() => {
        if (table === tables.decisions) return thenable(state.decisions);
        if (table === tables.tasks) return thenable(state.tasks);
        return thenable(state.existing);
      }),
    })),
  }));

  const deleteFn = vi.fn(() => ({ where: vi.fn(async () => undefined) }));

  const insert = vi.fn(() => ({
    values: vi.fn((values: Record<string, unknown>) => {
      state.inserted.push(values);
      return {
        returning: vi.fn(async () => [{ id: state.nextId++, ...values }]),
      };
    }),
  }));

  const findFirst = vi.fn(async () => state.decisionById);
  const refresh = vi.fn(async () => undefined);

  return { state, tables, findFirst, select, deleteFn, insert, refresh };
});

vi.mock("@repo/db", () => ({
  db: {
    query: { decisions: { findFirst } },
    select,
    delete: deleteFn,
    insert,
  },
  decisions: tables.decisions,
  tasks: tables.tasks,
  taskResults: tables.taskResults,
}));

vi.mock("../subflow/template-tasks", () => ({
  refreshTemplateDefinitionForTask: refresh,
}));

import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_PROBABILITY_THRESHOLD,
  syncResultBranches,
  syncResultBranchesForDecision,
  syncResultBranchesForTask,
} from "./task-result-branch-sync-db";

function reset() {
  state.decisions = [];
  state.tasks = [];
  state.existing = [];
  state.inserted = [];
  state.decisionById = undefined;
  state.nextId = 100;
  findFirst.mockClear();
  select.mockClear();
  deleteFn.mockClear();
  insert.mockClear();
  refresh.mockClear();
}

describe("syncResultBranches", () => {
  beforeEach(reset);

  it("keeps matching choices, adds missing ones, and deletes removed ones", async () => {
    state.existing = [
      { id: 10, type: "choice", option: "A" },
      { id: 11, type: "choice", option: "B" },
    ];

    const result = await syncResultBranches(42, {
      type: "choice",
      options: ["A", "C"],
    });

    expect(result.deletedIds).toEqual([11]);
    expect(result.created).toHaveLength(1);
    expect(deleteFn).toHaveBeenCalledTimes(1);
    expect(state.inserted).toEqual([
      expect.objectContaining({
        taskId: 42,
        type: "choice",
        option: "C",
        scoreThreshold: null,
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        resultTaskId: null,
      }),
    ]);
    expect(refresh).toHaveBeenCalledWith(42);
  });

  it("replaces choice branches with one score branch when the type changes", async () => {
    state.existing = [
      { id: 10, type: "choice", option: "A" },
      { id: 11, type: "choice", option: "B" },
    ];

    const result = await syncResultBranches(42, { type: "score" });

    expect(result.deletedIds).toEqual([10, 11]);
    expect(state.inserted).toEqual([
      expect.objectContaining({
        type: "score",
        option: null,
        scoreThreshold: null,
        probabilityThreshold: null,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      }),
    ]);
  });

  it("creates a noul branch with noul probability 0.8 and confidence 0.5", async () => {
    await syncResultBranches(42, { type: "noul" });

    expect(state.inserted).toEqual([
      expect.objectContaining({
        type: "noul",
        scoreThreshold: null,
        probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
        confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
      }),
    ]);
  });

  it("does nothing when the branches already match", async () => {
    state.existing = [{ id: 10, type: "score", option: null }];

    const result = await syncResultBranches(42, { type: "score" });

    expect(result).toEqual({ created: [], deletedIds: [] });
    expect(deleteFn).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("clears every branch when the task no longer has a decision", async () => {
    state.existing = [
      { id: 10, type: "choice", option: "A" },
      { id: 11, type: "noul", option: null },
    ];

    const result = await syncResultBranches(42, null);

    expect(result.deletedIds).toEqual([10, 11]);
    expect(deleteFn).toHaveBeenCalledTimes(1);
    expect(state.inserted).toEqual([]);
  });
});

describe("syncResultBranchesForTask", () => {
  beforeEach(reset);

  it("loads the decision and creates its branches", async () => {
    state.decisionById = { id: 7, type: "choice", options: ["A", "B"] };

    await syncResultBranchesForTask(7, 42);

    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(state.inserted.map((row) => row.option)).toEqual(["A", "B"]);
  });

  it("clears branches when the decision id is null", async () => {
    state.existing = [{ id: 10, type: "choice", option: "A" }];

    await syncResultBranchesForTask(null, 42);

    expect(findFirst).not.toHaveBeenCalled();
    expect(deleteFn).toHaveBeenCalledTimes(1);
  });
});

describe("syncResultBranchesForDecision", () => {
  beforeEach(reset);

  it("re-syncs every decision task that references the edited decision", async () => {
    state.decisions = [{ id: 7, type: "choice", options: ["A", "B"] }];
    state.tasks = [{ id: 42 }];

    const summary = await syncResultBranchesForDecision(7);

    expect(summary).toEqual({ taskIds: [42], created: 2, deleted: 0 });
    expect(state.inserted.map((row) => row.taskId)).toEqual([42, 42]);
    expect(refresh).toHaveBeenCalledWith(42);
  });

  it("does nothing when the decision no longer exists", async () => {
    const summary = await syncResultBranchesForDecision(7);

    expect(summary).toEqual({ taskIds: [], created: 0, deleted: 0 });
    expect(insert).not.toHaveBeenCalled();
  });
});
