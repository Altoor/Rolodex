import { describe, expect, it } from "vitest";
import type { FlowTask } from "../taskFlowTypes";
import type {
  SubflowDefinition,
  SubflowNestedTask,
  SubflowRow,
} from "../subflowTypes";
import {
  buildCollapsedEdges,
  buildTaskToSubflowMap,
  getSubflowEntryTaskId,
  getSubflowExitTaskId,
  parseSubflowNodeId,
  subflowNodeId,
} from "./subflowGraph";

function task(id: number, overrides: Partial<FlowTask> = {}): FlowTask {
  return {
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
    forceUserDecideIfNoMatch: false,
    userDecisionType: null,
    userDecisionConfig: null,
    userDecisionOptions: [],
    ...overrides,
  } as FlowTask;
}

function nestedTask(
  id: number,
  overrides: Partial<SubflowNestedTask> = {},
): SubflowNestedTask {
  return {
    id,
    name: `Task ${id}`,
    type: "tool",
    decisionId: null,
    fallbackTaskId: null,
    toolKey: null,
    toolConfig: null,
    toolOutputType: "normal",
    onTrueTaskId: null,
    onFalseTaskId: null,
    joinTaskId: null,
    model: null,
    decisionModel: null,
    decisionStateConfig: null,
    forceUserDecideIfNoMatch: false,
    canRunInParallel: false,
    prioritize: false,
    userDecisionType: "buttons",
    userDecisionConfig: null,
    taskResults: [],
    userDecisionOptions: [],
    ...overrides,
  };
}

function subflow(
  id: number,
  tasks: SubflowNestedTask[],
  overrides: Partial<SubflowRow> = {},
): SubflowRow {
  const definition: SubflowDefinition = {
    format: "rolodex-tasks",
    version: 1,
    tasks,
    decisions: [],
  };
  return {
    id,
    name: `Subflow ${id}`,
    key: `subflow-${id}`,
    version: 1,
    definition,
    inputMappings: [],
    outputMappings: [],
    maxDepth: 5,
    ...overrides,
  };
}

describe("subflow node ids", () => {
  it("round-trips a subflow id", () => {
    expect(subflowNodeId(12)).toBe("subflow:12");
    expect(parseSubflowNodeId("subflow:12")).toBe(12);
    expect(parseSubflowNodeId("42")).toBeNull();
    expect(parseSubflowNodeId("subflow:nope")).toBeNull();
  });
});

describe("buildTaskToSubflowMap", () => {
  it("maps every member task to its owning subflow", () => {
    const map = buildTaskToSubflowMap([
      subflow(1, [nestedTask(10), nestedTask(11)]),
      subflow(2, [nestedTask(20)]),
    ]);

    expect(map.get(10)).toBe(1);
    expect(map.get(11)).toBe(1);
    expect(map.get(20)).toBe(2);
    expect(map.has(30)).toBe(false);
  });
});

describe("getSubflowEntryTaskId", () => {
  it("returns the task nothing else in the subflow points at", () => {
    const definition = subflow(1, [
      nestedTask(11, { fallbackTaskId: 12 }),
      nestedTask(12, { fallbackTaskId: 13 }),
      nestedTask(13),
    ]).definition;

    expect(getSubflowEntryTaskId(definition)).toBe(11);
  });

  it("counts branch and result links as incoming", () => {
    const definition = subflow(1, [
      nestedTask(10, {
        toolKey: "if",
        onTrueTaskId: 11,
        onFalseTaskId: 11,
      }),
      nestedTask(11),
      nestedTask(12),
    ]).definition;

    expect(getSubflowEntryTaskId(definition)).toBe(10);
  });

  it("returns null for an empty definition", () => {
    expect(getSubflowEntryTaskId(null)).toBeNull();
    expect(getSubflowEntryTaskId(subflow(1, []).definition)).toBeNull();
  });
});

describe("getSubflowExitTaskId", () => {
  it("returns the task that points at nothing else inside the subflow", () => {
    const definition = subflow(1, [
      nestedTask(11, { fallbackTaskId: 12 }),
      nestedTask(12, { fallbackTaskId: 13 }),
      nestedTask(13),
    ]).definition;

    expect(getSubflowExitTaskId(definition)).toBe(13);
  });

  it("prefers an exit that can carry a fallback link", () => {
    const definition = subflow(1, [
      nestedTask(11, { toolKey: "if", onTrueTaskId: 12, onFalseTaskId: 12 }),
      nestedTask(12),
      nestedTask(13),
    ]).definition;

    expect(getSubflowExitTaskId(definition)).toBe(12);
  });
});

describe("buildCollapsedEdges", () => {
  it("hides internal edges and re-points boundary edges at the node", () => {
    const tasks = [
      task(1, { fallbackTaskId: 10 }),
      task(10, { fallbackTaskId: 11 }),
      task(11, { fallbackTaskId: 2 }),
      task(2),
    ];
    const map = new Map([
      [10, 100],
      [11, 100],
    ]);

    const edges = buildCollapsedEdges(tasks, map);

    expect(edges).toHaveLength(2);
    expect(edges[0]).toMatchObject({
      id: "e-fallback-1",
      source: "1",
      target: "subflow:100",
      targetHandle: "input",
    });
    expect(edges[1]).toMatchObject({
      id: "e-fallback-11",
      source: "subflow:100",
      sourceHandle: "output",
      target: "2",
    });
  });

  it("connects two different subflows through their boundary handles", () => {
    const tasks = [
      task(10, { fallbackTaskId: 20 }),
      task(20, { fallbackTaskId: 3 }),
      task(3),
    ];
    const map = new Map([
      [10, 100],
      [20, 200],
    ]);

    expect(buildCollapsedEdges(tasks, map)).toEqual([
      expect.objectContaining({
        source: "subflow:100",
        sourceHandle: "output",
        target: "subflow:200",
        targetHandle: "input",
        reconnectable: false,
      }),
      expect.objectContaining({
        source: "subflow:200",
        sourceHandle: "output",
        target: "3",
      }),
    ]);
  });

  it("keeps edges between top-level tasks untouched", () => {
    const tasks = [task(1, { fallbackTaskId: 2 }), task(2)];

    expect(buildCollapsedEdges(tasks, new Map())).toEqual([
      expect.objectContaining({ id: "e-fallback-1", source: "1", target: "2" }),
    ]);
  });
});
