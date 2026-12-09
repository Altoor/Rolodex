import { describe, expect, it } from "vitest";
import type { FlowTask } from "../taskFlowTypes";
import { buildSubflowDraft, subflowKeyFromName } from "./subflowDraft";

const task = (id: number, overrides: Partial<FlowTask> = {}): FlowTask =>
  ({
    id,
    name: `Task ${id}`,
    type: "tool",
    fallbackTaskId: null,
    toolKey: null,
    toolConfig: null,
    toolOutputType: "normal",
    onTrueTaskId: null,
    onFalseTaskId: null,
    joinTaskId: null,
    model: null,
    decisionModel: null,
    taskResults: [],
    userDecisionOptions: [],
    ...overrides,
  }) as FlowTask;

describe("subflowKeyFromName", () => {
  it("slugifies the display name", () => {
    expect(subflowKeyFromName("  Email Follow-Up! ")).toBe("email-follow-up");
  });
});

describe("buildSubflowDraft", () => {
  it("takes the selected tasks in canvas order and wires entry plus one exit", () => {
    const tasks = [
      task(1, { fallbackTaskId: 2 }),
      task(2),
      task(3),
    ];

    const draft = buildSubflowDraft(tasks, [1, 2]);

    expect(draft.tasks.map((entry) => entry.id)).toEqual([1, 2]);
    expect(draft.entryTaskId).toBe(1);
    expect(draft.exits).toEqual([
      { id: "out", name: "Out", sourceTaskId: 2, sourceHandle: null },
    ]);
  });

  it("omits the exit when no natural exit task exists", () => {
    const draft = buildSubflowDraft([], []);

    expect(draft.tasks).toEqual([]);
    expect(draft.exits).toEqual([]);
  });
});
