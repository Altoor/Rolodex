import { describe, expect, it } from "vitest";
import { normalizeFileDefinition, slotFromKey } from "./normalize";

function task(overrides: Record<string, unknown> = {}) {
  return {
    name: "Task",
    type: "tool",
    decisionId: null,
    fallbackTaskId: null,
    onTrueTaskId: null,
    onFalseTaskId: null,
    joinTaskId: null,
    toolKey: null,
    toolConfig: null,
    taskResults: [],
    userDecisionOptions: [],
    ...overrides,
  };
}

function decision(overrides: Record<string, unknown> = {}) {
  return {
    name: "Decision",
    type: "choice",
    decisionPremise: "Task",
    instruction: "What?",
    options: ["a", "b"],
    optionDescriptions: ["", ""],
    ...overrides,
  };
}

describe("normalizeFileDefinition", () => {
  it("resolves a v2 key graph to internal slots", () => {
    const { definition, warnings } = normalizeFileDefinition({
      format: "rolodex-subflow",
      version: 2,
      name: "Keyed",
      key: "keyed",
      definitionVersion: 1,
      tasks: [
        task({
          key: "start",
          slot: 10,
          name: "Start",
          type: "decision",
          decisionId: "pick",
          taskResults: [{ type: "choice", option: "a", resultTaskId: "left" }],
        }),
        task({
          key: "left",
          slot: 11,
          name: "Left",
          fallbackTaskId: "end",
        }),
        task({ key: "end", slot: 12, name: "End" }),
      ],
      decisions: [decision({ key: "pick", slot: 1 })],
    });

    const tasks = definition.tasks as Array<Record<string, unknown>>;
    expect(tasks.map((entry) => entry.id)).toEqual([10, 11, 12]);
    expect(tasks[0]!.decisionId).toBe(1);
    expect((tasks[0]!.taskResults as Array<Record<string, unknown>>)[0]!.resultTaskId).toBe(11);
    expect(tasks[1]!.fallbackTaskId).toBe(12);

    const decisions = definition.decisions as Array<Record<string, unknown>>;
    expect(decisions[0]!.id).toBe(1);
    expect(decisions[0]!.key).toBe("pick");
    expect(warnings).toEqual([]);
  });

  it("keeps legacy v1 files working and remaps embedded decisions", () => {
    const { definition } = normalizeFileDefinition({
      format: "rolodex-subflow",
      version: 1,
      name: "Legacy",
      key: "legacy",
      definitionVersion: 1,
      tasks: [
        task({
          id: 27,
          name: "Intent",
          type: "decision",
          decisionId: 10,
          taskResults: [{ type: "choice", option: "a", resultTaskId: 30 }],
        }),
        task({ id: 30, name: "Archive", fallbackTaskId: 31 }),
        task({ id: 31, name: "Done" }),
      ],
      decisions: [decision({ id: 10, name: "Intent" })],
    });

    const tasks = definition.tasks as Array<Record<string, unknown>>;
    expect(tasks.map((entry) => entry.id)).toEqual([27, 30, 31]);
    expect(tasks[0]!.decisionId).toBe(1);
    expect((tasks[0]!.taskResults as Array<Record<string, unknown>>)[0]!.resultTaskId).toBe(30);

    const decisions = definition.decisions as Array<Record<string, unknown>>;
    expect(decisions[0]!.id).toBe(1);
    expect(decisions[0]!.name).toBe("Intent");
  });

  it("clears and warns on an unknown string reference", () => {
    const { definition, warnings } = normalizeFileDefinition({
      format: "rolodex-subflow",
      version: 2,
      name: "Broken",
      key: "broken",
      definitionVersion: 1,
      tasks: [
        task({ key: "start", slot: 1, fallbackTaskId: "missing" }),
      ],
      decisions: [],
    });

    expect((definition.tasks as Array<Record<string, unknown>>)[0]!.fallbackTaskId).toBeNull();
    expect(warnings.some((entry) => entry.includes("missing"))).toBe(true);
  });

  it("rejects duplicate keys", () => {
    expect(() =>
      normalizeFileDefinition({
        format: "rolodex-subflow",
        version: 2,
        name: "Duplicate",
        key: "duplicate",
        definitionVersion: 1,
        tasks: [
          task({ key: "same", slot: 1 }),
          task({ key: "same", slot: 2 }),
        ],
        decisions: [],
      }),
    ).toThrow(/Duplicate task key/);
  });

  it("derives deterministic slots when a v2 file omits them", () => {
    const file = {
      format: "rolodex-subflow",
      version: 2,
      name: "No slots",
      key: "no-slots",
      definitionVersion: 1,
      tasks: [
        task({ key: "alpha", fallbackTaskId: "beta" }),
        task({ key: "beta" }),
      ],
      decisions: [],
    };

    const first = normalizeFileDefinition(file).definition.tasks as Array<
      Record<string, unknown>
    >;
    const second = normalizeFileDefinition(file).definition.tasks as Array<
      Record<string, unknown>
    >;
    expect(first.map((entry) => entry.id)).toEqual(second.map((entry) => entry.id));
    expect(first[0]!.fallbackTaskId).toBe(first[1]!.id);
    expect(first[0]!.slot).toBe(slotFromKey("alpha"));
  });

  it("remaps switch targets and boundary references", () => {
    const { definition } = normalizeFileDefinition({
      format: "rolodex-subflow",
      version: 2,
      name: "Boundaries",
      key: "boundaries",
      definitionVersion: 1,
      tasks: [
        task({
          key: "switch",
          slot: 5,
          toolKey: "switch",
          toolConfig: {
            cases: [{ match: "a", nextTaskId: "yes" }],
            defaultTaskId: "no",
          },
        }),
        task({ key: "yes", slot: 6 }),
        task({ key: "no", slot: 7 }),
      ],
      decisions: [],
      entryTaskId: "switch",
      exits: [{ id: "done", name: "Done", sourceTaskId: "no" }],
      inputMappings: [{ subflowTaskId: "switch" }],
      outputMappings: [{ subflowTaskId: "yes" }],
    });

    const tasks = definition.tasks as Array<Record<string, unknown>>;
    expect(tasks[0]!.toolConfig).toEqual({
      cases: [{ match: "a", nextTaskId: 6 }],
      defaultTaskId: 7,
    });
    expect(definition.entryTaskId).toBe(5);
    expect(definition.exits).toEqual([
      { id: "done", name: "Done", sourceTaskId: 7, sourceHandle: null },
    ]);
    expect(definition.inputMappings).toEqual([{ subflowTaskId: 5 }]);
    expect(definition.outputMappings).toEqual([{ subflowTaskId: 6 }]);
  });
});
