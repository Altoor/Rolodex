import { describe, expect, it } from "vitest";
import {
  exitTaskFor,
  pickExitContinuationTarget,
  type BoundaryExit,
} from "./subflow-boundary";

type InstanceLike = Parameters<typeof exitTaskFor>[0];

function instanceWith(exits: BoundaryExit[]): InstanceLike {
  return { exits } as unknown as InstanceLike;
}

describe("exitTaskFor", () => {
  it("uses the only exit for a source task", () => {
    const instance = instanceWith([
      { id: "only", sourceTaskId: 10, exitTaskId: 100 },
    ]);
    expect(exitTaskFor(instance, 10, "fallback")?.exitTaskId).toBe(100);
  });

  it("selects the exit matching the handle when several share a task", () => {
    const instance = instanceWith([
      { id: "yes", sourceTaskId: 10, sourceHandle: "true", exitTaskId: 100 },
      { id: "no", sourceTaskId: 10, sourceHandle: "false", exitTaskId: 101 },
    ]);

    expect(exitTaskFor(instance, 10, "false")?.exitTaskId).toBe(101);
    expect(exitTaskFor(instance, 10, "true")?.exitTaskId).toBe(100);
  });

  it("does not silently fall back when a handle was supplied", () => {
    const instance = instanceWith([
      { id: "yes", sourceTaskId: 10, sourceHandle: "true", exitTaskId: 100 },
      { id: "no", sourceTaskId: 10, sourceHandle: "false", exitTaskId: 101 },
    ]);

    expect(exitTaskFor(instance, 10, "switch:case:other")).toBeNull();
    expect(exitTaskFor(instance, 99, null)).toBeNull();
  });

  it("keeps the legacy first-exit behaviour when no handle exists", () => {
    const instance = instanceWith([
      { id: "yes", sourceTaskId: 10, sourceHandle: "true", exitTaskId: 100 },
      { id: "no", sourceTaskId: 10, sourceHandle: "false", exitTaskId: 101 },
    ]);

    expect(exitTaskFor(instance, 10, null)?.exitTaskId).toBe(100);
  });
});

describe("pickExitContinuationTarget", () => {
  it("uses a wired exit boundary for the parent continuation", () => {
    expect(pickExitContinuationTarget(100, 200, 300)).toBe(100);
  });

  it("keeps the template external target when the exit is unwired", () => {
    expect(pickExitContinuationTarget(100, null, 300)).toBe(300);
  });

  it("still leaves through the exit when the template has no target", () => {
    expect(pickExitContinuationTarget(100, null, null)).toBe(100);
  });
});
