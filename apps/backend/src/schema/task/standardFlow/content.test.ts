import { describe, expect, it } from "vitest";
import {
  flowContentHash,
  materializeStandardDefinition,
  resolveSubflowRefs,
  seededDecisionId,
  seededTaskId,
  seededTaskIdForSource,
  stableStringify,
  summariseFlowChanges,
  type FlowContent,
} from "./content";

function content(overrides: Partial<FlowContent> = {}): FlowContent {
  return {
    key: "standard-demo",
    name: "Demo",
    definition: {
      format: "rolodex-tasks",
      version: 1,
      tasks: [
        {
          id: 1,
          name: "First",
          type: "tool",
          fallbackTaskId: 2,
          taskResults: [{ resultTaskId: 2 }],
        },
        { id: 2, name: "Second", type: "tool" },
      ],
      decisions: [],
    },
    inputMappings: [],
    outputMappings: [],
    maxDepth: 5,
    ...overrides,
  };
}

const refs = new Map([["standard-child", { id: 42, version: 3 }]]);
const resolve = (key: string) => refs.get(key) ?? null;

describe("stableStringify", () => {
  it("sorts object keys so equivalent values hash the same", () => {
    expect(stableStringify({ b: 2, a: 1 })).toBe(
      stableStringify({ a: 1, b: 2 }),
    );
  });

  it("keeps array order significant", () => {
    expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]));
  });
});

describe("flowContentHash", () => {
  it("is independent of the local key", () => {
    expect(flowContentHash(content({ key: "one" }))).toBe(
      flowContentHash(content({ key: "two" })),
    );
  });

  it("changes when editable content changes", () => {
    expect(flowContentHash(content())).not.toBe(
      flowContentHash(content({ name: "Renamed" })),
    );
  });
});

describe("summariseFlowChanges", () => {
  it("reports a renamed flow and task-level additions/removals", () => {
    const current = content({
      name: "Mine",
      definition: {
        format: "rolodex-tasks",
        version: 1,
        tasks: [
          { id: 1, name: "First", type: "tool" },
          { id: 99, name: "Mine only", type: "tool" },
        ],
      },
    });
    const standard = content({
      name: "Standard",
      definition: {
        format: "rolodex-tasks",
        version: 1,
        tasks: [
          { id: 1, name: "First", type: "tool" },
          { id: 2, name: "New standard task", type: "tool" },
        ],
      },
    });

    const changes = summariseFlowChanges(current, standard);
    expect(changes.map((change) => change.label)).toEqual(
      expect.arrayContaining([
        "Name changed",
        'Task "Mine only" removed by the standard',
        'Task "New standard task" added by the standard',
      ]),
    );
  });

  it("returns no changes for equal content", () => {
    expect(summariseFlowChanges(content(), content())).toEqual([]);
  });
});

describe("resolveSubflowRefs", () => {
  it("rewrites catalog references to the user's seeded copy", () => {
    const result = resolveSubflowRefs(
      {
        tasks: [{ id: 1, subflowKey: "standard-child", name: "Child" }],
        subflowRefs: [{ key: "standard-child", version: 2 }],
      },
      resolve,
    );

    expect(result.definition).toMatchObject({
      subflowRefs: [
        {
          key: "standard-child",
          version: 2,
          subflowId: 42,
          resolvedVersion: 3,
        },
      ],
      tasks: [{ subflowId: 42, subflowVersion: 3 }],
    });
  });

  it("leaves an unresolved reference explicit instead of guessing an id", () => {
    const result = resolveSubflowRefs(
      { subflowRefs: [{ key: "missing" }] },
      resolve,
    );

    expect(result.definition).toMatchObject({
      subflowRefs: [{ key: "missing", subflowId: null, resolvedVersion: null }],
    });
  });
});

describe("materializeStandardDefinition", () => {
  it("uses collision-free negative task ids scoped to the seeded subflow", () => {
    const result = materializeStandardDefinition(
      content().definition,
      7,
      resolve,
    );

    const tasks = (
      result.definition as { tasks: Array<Record<string, unknown>> }
    ).tasks;
    expect(tasks[0]?.id).toBe(seededTaskId(7, 0));
    expect(tasks[1]?.id).toBe(seededTaskId(7, 1));
    expect(tasks[0]?.fallbackTaskId).toBe(seededTaskId(7, 1));
    expect(
      (tasks[0]?.taskResults as Array<Record<string, unknown>>)[0]
        ?.resultTaskId,
    ).toBe(seededTaskId(7, 1));
  });

  it("gives the same definition different ids for different copies", () => {
    const first = materializeStandardDefinition(
      content().definition,
      1,
      resolve,
    );
    const second = materializeStandardDefinition(
      content().definition,
      2,
      resolve,
    );

    expect(first.definition).not.toEqual(second.definition);
  });

  it("does not remap external ids that are not in the definition", () => {
    const result = materializeStandardDefinition(
      {
        tasks: [
          {
            id: 1,
            name: "Branch",
            onTrueTaskId: 999,
            fallbackTaskId: 1,
          },
        ],
      },
      3,
      resolve,
    );

    const task = (
      result.definition as { tasks: Array<Record<string, unknown>> }
    ).tasks[0];
    expect(task?.onTrueTaskId).toBeNull();
    expect(task?.fallbackTaskId).toBe(seededTaskId(3, 0));
  });

  it("remaps embedded decisions away from real decision ids", () => {
    const result = materializeStandardDefinition(
      {
        tasks: [{ id: 1, name: "Choose", decisionId: 12 }],
        decisions: [{ id: 12, name: "Embedded decision" }],
      },
      4,
      resolve,
    );

    const definition = result.definition as {
      tasks: Array<Record<string, unknown>>;
      decisions: Array<Record<string, unknown>>;
    };
    expect(definition.tasks[0]?.decisionId).toBe(seededDecisionId(4, 0));
    expect(definition.decisions[0]?.id).toBe(seededDecisionId(4, 0));
  });

  it("keeps a task's id stable when catalog versions reorder it", () => {
    const first = materializeStandardDefinition(
      {
        tasks: [
          { id: 27, name: "First" },
          { id: 28, name: "Second" },
        ],
      },
      5,
      resolve,
      { stableSourceIds: true },
    );
    const reordered = materializeStandardDefinition(
      {
        tasks: [
          { id: 28, name: "Second" },
          { id: 27, name: "First" },
        ],
      },
      5,
      resolve,
      { stableSourceIds: true },
    );

    const firstTasks = (
      first.definition as { tasks: Array<Record<string, unknown>> }
    ).tasks;
    const reorderedTasks = (
      reordered.definition as { tasks: Array<Record<string, unknown>> }
    ).tasks;
    expect(firstTasks[0]?.id).toBe(seededTaskIdForSource(5, 27));
    expect(reorderedTasks[1]?.id).toBe(seededTaskIdForSource(5, 27));
    expect(firstTasks[0]?.id).toBe(reorderedTasks[1]?.id);
  });

  it("remaps switch config targets while materializing", () => {
    const result = materializeStandardDefinition(
      {
        tasks: [
          { id: 27, name: "Target" },
          {
            id: 28,
            name: "Branch",
            toolKey: "switch",
            toolConfig: {
              path: null,
              quantifier: "some",
              cases: [
                {
                  id: "a",
                  label: "A",
                  when: { all: [] },
                  nextTaskId: 27,
                },
              ],
              defaultTaskId: 27,
            },
          },
        ],
      },
      6,
      resolve,
      { stableSourceIds: true },
    );

    const branch = (
      result.definition as { tasks: Array<Record<string, unknown>> }
    ).tasks[1];
    const config = branch?.toolConfig as {
      cases: Array<{ nextTaskId: number | null }>;
      defaultTaskId: number | null;
    };
    expect(config.cases[0]?.nextTaskId).toBe(seededTaskIdForSource(6, 27));
    expect(config.defaultTaskId).toBe(seededTaskIdForSource(6, 27));
  });
});

describe("portable key metadata", () => {
  it("does not change the content hash", () => {
    const base: FlowContent = {
      key: "x",
      name: "X",
      definition: {
        format: "rolodex-tasks",
        version: 1,
        tasks: [{ id: 1, name: "A", type: "tool" }],
        decisions: [{ id: 1, name: "D" }],
      },
      inputMappings: [],
      outputMappings: [],
      maxDepth: 5,
    };
    const keyed: FlowContent = {
      ...base,
      definition: {
        format: "rolodex-tasks",
        version: 1,
        tasks: [
          { id: 1, name: "A", type: "tool", key: "a", slot: 1 },
        ],
        decisions: [{ id: 1, name: "D", key: "d", slot: 1 }],
      },
    };

    expect(flowContentHash(keyed)).toBe(flowContentHash(base));
  });

  it("derives seeded decision ids from the slot, not array order", () => {
    const result = materializeStandardDefinition(
      {
        tasks: [
          { id: 5, name: "Decision", type: "decision", decisionId: 2 },
        ],
        decisions: [
          { id: 2, slot: 2, name: "Second" },
          { id: 1, slot: 1, name: "First" },
        ],
      },
      3,
      () => null,
      { stableSourceIds: true },
    );
    const definition = result.definition as {
      tasks: Array<Record<string, unknown>>;
      decisions: Array<Record<string, unknown>>;
    };

    expect(definition.decisions[0]?.id).toBe(-(3 * 100_000 + 50_000 + 2));
    expect(definition.decisions[1]?.id).toBe(-(3 * 100_000 + 50_000 + 1));
    expect(definition.tasks[0]?.decisionId).toBe(
      -(3 * 100_000 + 50_000 + 2),
    );
  });
});
