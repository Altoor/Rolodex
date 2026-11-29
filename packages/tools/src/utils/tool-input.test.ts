import { describe, expect, it } from "vitest";
import type { ToolRunContext } from "../model/tool-context";
import { mergeToolInput, readString } from "./tool-input";

function context(overrides: Partial<ToolRunContext> = {}): ToolRunContext {
  return {
    userId: 1,
    runId: "run",
    taskId: 1,
    queuedTaskId: 1,
    state: "",
    toolState: [],
    outputType: "normal",
    config: {},
    model: null,
    decisionModel: null,
    ...overrides,
  };
}

describe("mergeToolInput", () => {
  it("lets runtime values override config defaults", () => {
    const input = mergeToolInput(
      context({
        config: { folderName: "default" },
        toolState: [{ folderName: "from-state" }],
      }),
    );

    expect(readString(input, "folderName")).toBe("from-state");
  });

  it("treats an explicit null config value as unset", () => {
    // A task may set `folderName: null` to mean "do not create a folder", even
    // though an earlier step left folderName in toolState.
    const input = mergeToolInput(
      context({
        config: { parentId: "{{folder.id}}", folderName: null },
        toolState: [
          { folderName: "recipes", folderDescription: "Recipe page 2" },
          { folder: { id: 512, relativePath: "test/recipes" } },
        ],
      }),
    );

    expect(readString(input, "folderName")).toBeUndefined();
    expect(input.parentId).toBe(512);
  });

  it("still resolves config templates from runtime values", () => {
    const input = mergeToolInput(
      context({
        config: { name: "{{folderName}}" },
        toolState: [{ folderName: "recipes" }],
      }),
    );

    expect(readString(input, "name")).toBe("recipes");
  });
});
