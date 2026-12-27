import { describe, expect, it } from "vitest";
import type { QueuedRow } from "../../types";
import { planForeach } from "./enqueue-foreach";

function row(overrides: Partial<QueuedRow> = {}): QueuedRow {
  return {
    id: 10,
    taskId: 1,
    subflowInstanceId: null,
    state: "input",
    toolState: [],
    parentQueuedTaskId: null,
    forkGroupId: null,
    forkIndex: null,
    isJoin: false,
    depth: 0,
    status: "running",
    runId: "00000000-0000-0000-0000-000000000001",
    result: null,
    pendingChoice: null,
    queued_at: new Date("2026-01-01T00:00:00Z"),
    queued_by: 1,
    model: null,
    decisionModel: null,
    ...overrides,
  };
}

describe("planForeach", () => {
  it("creates per-item branches plus one waiting join row", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row(),
      execution: {
        output: null,
        summary: "",
        foreach: { items: [{ a: 1 }, { a: 2 }] },
      },
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
      joinTaskId: 30,
    });

    expect(plan.failureNote).toBeUndefined();
    expect(plan.nextTaskId).toBe(20);
    expect(plan.nextSteps).toHaveLength(3);

    const [first, second, join] = plan.nextSteps;
    expect(first).toMatchObject({
      taskId: 20,
      forkIndex: 0,
      isJoin: false,
    });
    expect(second).toMatchObject({ taskId: 20, forkIndex: 1, isJoin: false });
    expect(first!.forkGroupId).toBe(plan.forkGroupId);
    expect(second!.forkGroupId).toBe(plan.forkGroupId);

    expect(join).toMatchObject({
      taskId: 30,
      status: "waiting",
      isJoin: true,
      forkIndex: null,
      forkGroupId: plan.forkGroupId,
    });
    expect(join!.toolState).toEqual([]);
  });

  it("queues the join immediately when the foreach has no items", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row(),
      execution: { output: null, summary: "", foreach: { items: [] } },
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [{ seed: true }],
      joinTaskId: 30,
    });

    expect(plan.nextSteps).toHaveLength(1);
    expect(plan.nextSteps[0]).toMatchObject({
      taskId: 30,
      status: "queued",
      isJoin: true,
      toolState: [{ seed: true }],
    });
  });

  it("uses per-item states when the tool supplies them", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row(),
      execution: {
        output: null,
        summary: "",
        foreach: {
          items: [{ refine_task: { state: "A" } }, { refine_task: { state: "B" } }],
          itemStates: ["Task A", "Task B"],
        },
      },
      nextTaskId: 20,
      nextState: "A and B",
      nextToolState: [],
    });

    expect(plan.nextSteps.map((step) => step.state)).toEqual([
      "Task A",
      "Task B",
    ]);
    expect(plan.nextSteps.map((step) => step.toolState)).toEqual([
      [{ refine_task: { state: "A" } }],
      [{ refine_task: { state: "B" } }],
    ]);
  });

  it("keeps the old no-join fan-out free of fork lineage", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row(),
      execution: { output: null, summary: "", foreach: { items: [{ a: 1 }] } },
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
    });

    expect(plan.nextSteps).toHaveLength(1);
    expect(plan.nextSteps[0]!.forkGroupId).toBeUndefined();
    expect(plan.nextSteps[0]!.forkIndex).toBeUndefined();
  });

  it("rejects nested fan-outs inside an active barrier", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row({ forkGroupId: "00000000-0000-0000-0000-000000000002" }),
      execution: { output: null, summary: "", foreach: { items: [{ a: 1 }] } },
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
      joinTaskId: 30,
    });

    expect(plan.nextSteps).toEqual([]);
    expect(plan.failureNote).toMatch(/cannot be nested/);
  });

  it("continues once when a foreach-configured tool returns a plain result", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row({ subflowInstanceId: null }),
      execution: {
        output: null,
        summary: "",
        nextState: "Refined single task",
      },
      nextTaskId: 20,
      nextState: "Refined single task",
      nextToolState: [{ refine_prompt: { ok: true } }],
      subflowInstanceId: 9,
    });

    expect(plan.failureNote).toBeUndefined();
    expect(plan.note).toBeUndefined();
    expect(plan.itemCount).toBeUndefined();
    expect(plan.forkGroupId).toBeUndefined();
    expect(plan.nextTaskId).toBe(20);
    expect(plan.nextSteps).toEqual([
      expect.objectContaining({
        taskId: 20,
        subflowInstanceId: 9,
        state: "Refined single task",
        toolState: [{ refine_prompt: { ok: true } }],
      }),
    ]);
    expect(plan.nextSteps[0]!.forkGroupId).toBeUndefined();
  });

  it("leaves an empty no-join foreach for the caller to exit or stop", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row(),
      execution: { output: null, summary: "", foreach: { items: [] } },
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
    });

    expect(plan.itemCount).toBe(0);
    expect(plan.failureNote).toBeUndefined();
    expect(plan.note).toBeUndefined();
    expect(plan.nextTaskId).toBeNull();
    expect(plan.nextSteps).toEqual([]);
  });

  it("uses the configured max chain depth for the depth guard", () => {
    const execution = {
      output: null,
      summary: "",
      foreach: { items: [{ a: 1 }] },
    };

    const allowed = planForeach({
      row: row({ depth: 25 }),
      execution,
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
      maxChainDepth: 50,
    });
    expect(allowed.note).toBeUndefined();
    expect(allowed.nextSteps).toHaveLength(1);

    const stopped = planForeach({
      row: row({ depth: 10 }),
      execution,
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
      maxChainDepth: 10,
    });
    expect(stopped.note).toBe("max chain depth (10) reached — run stopped");
    expect(stopped.nextTaskId).toBeNull();
    expect(stopped.nextSteps).toEqual([]);
  });

  it("uses resolved instance scopes for branches and the join", () => {
    const plan = planForeach({
      maxChainDepth: 50,
      row: row({ subflowInstanceId: 1 }),
      execution: { output: null, summary: "", foreach: { items: [{ a: 1 }] } },
      nextTaskId: 20,
      nextState: "input",
      nextToolState: [],
      joinTaskId: 30,
      subflowInstanceId: 7,
      joinSubflowInstanceId: 8,
    });

    expect(plan.nextSteps.map((step) => step.subflowInstanceId)).toEqual([
      7,
      8,
    ]);
    expect(plan.nextSteps.map((step) => step.taskId)).toEqual([20, 30]);
  });
});
