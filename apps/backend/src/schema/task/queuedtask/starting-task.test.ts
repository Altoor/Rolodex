import { describe, expect, it } from "vitest";
import { resolveStartingTaskId } from "./starting-task";

describe("resolveStartingTaskId", () => {
  it("prefers an explicitly requested task", () => {
    expect(resolveStartingTaskId(3, 2, 1)).toBe(3);
  });

  it("uses the user's default when no task is requested", () => {
    expect(resolveStartingTaskId(null, 2, 1)).toBe(2);
    expect(resolveStartingTaskId(undefined, 2, 1)).toBe(2);
  });

  it("falls back to the installation default", () => {
    expect(resolveStartingTaskId(null, null, 1)).toBe(1);
    expect(resolveStartingTaskId(undefined, undefined, 1)).toBe(1);
  });

  it("returns null when nothing is configured", () => {
    expect(resolveStartingTaskId(null, null, null)).toBeNull();
    expect(resolveStartingTaskId(undefined, undefined, undefined)).toBeNull();
  });
});
