import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../../model";

const { runPrompt, loadUserDirectory } = vi.hoisted(() => ({
  runPrompt: vi.fn(),
  loadUserDirectory: vi.fn(),
}));

vi.mock("./runPrompt", () => ({ runPrompt }));
vi.mock("../../user/services/user-directory", () => ({
  loadUserDirectory,
}));

import { promptTool } from "./tool";

function context(config: Record<string, unknown> = {}): ToolRunContext {
  return {
    userId: 7,
    runId: "run",
    taskId: 1,
    queuedTaskId: 1,
    state: "remind Maria to pick up the trash",
    toolState: [],
    outputType: "normal",
    config,
    model: "test:model",
    decisionModel: null,
  };
}

describe("prompt user directory", () => {
  beforeEach(() => {
    runPrompt.mockReset();
    loadUserDirectory.mockReset();
    runPrompt.mockResolvedValue({
      text: "ok",
      thinking: null,
      model: "test:model",
    });
    loadUserDirectory.mockResolvedValue({
      users: [
        { id: 7, name: "Alice" },
        { id: 2, name: "Maria" },
      ],
      caller: { id: 7, name: "Alice" },
      truncated: false,
    });
  });

  it("leaves the system prompt unchanged without includeUsers", async () => {
    await promptTool.execute(context({ system: "Be brief." }));

    expect(loadUserDirectory).not.toHaveBeenCalled();
    expect(runPrompt.mock.calls[0]?.[0]).toMatchObject({
      system: "Be brief.",
    });
  });

  it("adds the user directory and caller identity when enabled", async () => {
    await promptTool.execute(context({ includeUsers: true }));

    expect(loadUserDirectory).toHaveBeenCalledWith(7);
    const system = runPrompt.mock.calls[0]?.[0]?.system as string;
    expect(system).toContain("Known users (id: display name):");
    expect(system).toContain("7: Alice");
    expect(system).toContain("2: Maria");
    expect(system).toContain("You are Alice, id 7.");
  });

  it("combines with the current-time context", async () => {
    await promptTool.execute(
      context({
        system: "Be brief.",
        includeUsers: true,
        includeCurrentTime: true,
        timeZone: "UTC",
      }),
    );

    const system = runPrompt.mock.calls[0]?.[0]?.system as string;
    expect(system.startsWith("Be brief.")).toBe(true);
    expect(system).toContain("Current date and time:");
    expect(system).toContain("Known users (id: display name):");
  });

  it("does not query the directory when only includeCurrentTime is set", async () => {
    await promptTool.execute(
      context({ includeCurrentTime: true, timeZone: "UTC" }),
    );

    expect(loadUserDirectory).not.toHaveBeenCalled();
    expect(runPrompt.mock.calls[0]?.[0]?.system).toContain(
      "Current date and time:",
    );
  });
});
