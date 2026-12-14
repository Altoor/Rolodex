import { describe, expect, it } from "vitest";
import { buildRefineContext } from "./context";

describe("buildRefineContext", () => {
  it("reports when there is no tool state", () => {
    expect(buildRefineContext([], 100)).toEqual({
      text: "(no tool state)",
      entries: 0,
      truncated: false,
    });
  });

  it("serializes tool state", () => {
    const context = buildRefineContext(
      [{ todos: [{ name: "Check in with Kristian" }] }],
      10_000,
    );
    expect(context.truncated).toBe(false);
    expect(context.text).toContain("Check in with Kristian");
  });

  it("truncates large context with a visible marker", () => {
    const context = buildRefineContext([{ text: "x".repeat(1000) }], 100);
    expect(context.truncated).toBe(true);
    expect(context.text).toContain("context truncated at 100 characters");
    expect(context.entries).toBe(1);
  });
});
