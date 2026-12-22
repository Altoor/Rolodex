import { describe, expect, it } from "vitest";
import type { ToolAsk } from "@repo/tools";
import { pendingChoiceForAsk } from "./tool-step";

function ask(overrides: Partial<ToolAsk> = {}): ToolAsk {
  return {
    prompt: "Did you mean this?",
    options: [
      { id: "refined", label: "Yes", nextState: "Mark it done." },
      { id: "original", label: "Keep original", nextState: "I talked to him" },
    ],
    ...overrides,
  };
}

describe("pendingChoiceForAsk", () => {
  it("parks with a toolAsk choice and the refined state", () => {
    const choice = pendingChoiceForAsk({ id: 1 }, ask(), 20, {
      fanOut: false,
      joinTaskId: null,
    });

    expect(choice.kind).toBe("toolAsk");
    expect(choice.taskId).toBe(1);
    expect(choice.options[0]).toMatchObject({
      id: "refined",
      resultTaskId: 20,
      nextState: "Mark it done.",
    });
    expect(choice.options[0]?.nextStates).toBeUndefined();
  });

  it("appends the tool-state record when the tool supplies one", () => {
    const choice = pendingChoiceForAsk(
      { id: 1 },
      ask({
        options: [
          {
            id: "split",
            label: "Split",
            nextStates: ["Task A", "Task B"],
            toolStateAppend: { refine_prompt: { ok: true } },
          },
        ],
      }),
      20,
      { fanOut: true, joinTaskId: 30 },
    );

    expect(choice.options[0]).toMatchObject({
      nextStates: ["Task A", "Task B"],
      joinTaskId: 30,
      appendState: true,
      toolStateAppend: { refine_prompt: { ok: true } },
      value: { refine_prompt: { ok: true } },
    });
  });

  it("routes a single answer through the join fan-out", () => {
    const choice = pendingChoiceForAsk({ id: 1 }, ask(), 20, {
      fanOut: true,
      joinTaskId: 30,
    });

    // A foreach task with a barrier must create the fork lineage even when
    // the user keeps one task, otherwise the join row never releases.
    expect(choice.options[0]).toMatchObject({
      nextStates: ["Mark it done."],
      joinTaskId: 30,
    });
    expect(choice.options[0]?.nextState).toBeUndefined();
  });

  it("keeps a normal task on the no-fan-out path", () => {
    const choice = pendingChoiceForAsk({ id: 1 }, ask(), 20, {
      fanOut: false,
      joinTaskId: null,
    });

    expect(choice.options[0]?.joinTaskId).toBeUndefined();
    expect(choice.options[0]?.nextStates).toBeUndefined();
    expect(choice.options[0]?.nextState).toBe("Mark it done.");
  });
});
