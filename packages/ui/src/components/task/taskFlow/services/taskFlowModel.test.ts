import { describe, expect, it } from "vitest";
import type { FlowTask, TaskFlowNode } from "../taskFlowTypes";
import type {
  SubflowBoundaryNode,
  SubflowInstanceRow,
  SubflowNode,
  SubflowRow,
} from "../subflowTypes";
import {
  buildSubflowChoices,
  combineCanvasNodes,
  resolveRootSelection,
  resolveSubflowExitTarget,
  resolveSubflowTargetTaskId,
  selectGraphTasks,
} from "./taskFlowModel";

function task(id: number): FlowTask {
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
  } as FlowTask;
}

function subflow(
  id: number,
  key: string,
  name: string,
  overrides: Partial<SubflowRow> = {},
): SubflowRow {
  return {
    id,
    key,
    name,
    version: 1,
    definition: {
      format: "rolodex-tasks",
      version: 1,
      tasks: [],
      decisions: [],
    },
    inputMappings: [],
    outputMappings: [],
    maxDepth: 5,
    ...overrides,
  };
}

function instance(
  id: number,
  subflowId: number,
  overrides: Partial<SubflowInstanceRow> = {},
): SubflowInstanceRow {
  return {
    id,
    subflowId,
    name: `Instance ${id}`,
    positionX: 0,
    positionY: 0,
    entryTaskId: 100 + id,
    entryTemplateTaskId: 1,
    exits: [],
    ...overrides,
  };
}

describe("buildSubflowChoices", () => {
  it("merges library rows with catalog-only standards and sorts by name", () => {
    const choices = buildSubflowChoices(
      [
        subflow(1, "email", "Email flow"),
        subflow(2, "library-a", "Alpha flow", { sourceKey: "alpha" }),
      ],
      [
        { key: "email", name: "Email standard" },
        { key: "zeta", name: "Zeta standard" },
      ],
    );

    expect(choices).toEqual([
      {
        key: "alpha",
        name: "Alpha flow",
        subflowId: 2,
        sourceKey: "alpha",
      },
      { key: "email", name: "Email flow", subflowId: 1 },
      { key: "zeta", name: "Zeta standard", sourceKey: "zeta" },
    ]);
  });
});

describe("selectGraphTasks", () => {
  const tasks = [task(1), task(2), task(3)];

  it("hides subflow members and boundary rows in the main flow", () => {
    const result = selectGraphTasks({
      tasks,
      activeSubflow: null,
      memberTaskIds: new Set([1]),
      boundaryIds: new Set([3]),
      taskToSubflow: new Map([[1, 10]]),
    });

    expect(result.map((entry) => entry.id)).toEqual([2]);
  });

  it("shows only member tasks while a subflow is open", () => {
    const result = selectGraphTasks({
      tasks,
      activeSubflow: subflow(10, "flow", "Flow"),
      memberTaskIds: new Set([1, 2]),
      boundaryIds: new Set([3]),
      taskToSubflow: new Map([
        [1, 10],
        [2, 10],
      ]),
    });

    expect(result.map((entry) => entry.id)).toEqual([1, 2]);
  });
});

describe("resolveRootSelection", () => {
  const graphTasks = [task(1), task(2)];

  it("keeps a valid root task", () => {
    expect(resolveRootSelection(2, 1, graphTasks).effectiveRootId).toBe(2);
  });

  it("falls back to the saved default task, then the first task", () => {
    expect(resolveRootSelection(99, 1, graphTasks).effectiveRootId).toBe(1);
    expect(resolveRootSelection(99, 98, graphTasks).effectiveRootId).toBe(1);
  });

  it("anchors an open subflow chart at its declared entry", () => {
    // graphTasks[0] is not necessarily the entry; the subflow definition wins.
    expect(
      resolveRootSelection(undefined, 98, graphTasks, 2).effectiveRootId,
    ).toBe(2);
  });

  it("still lets an explicit first-task pick win over the subflow entry", () => {
    expect(
      resolveRootSelection(1, undefined, graphTasks, 2).effectiveRootId,
    ).toBe(1);
  });

  it("ignores a preferred task that is not in the graph", () => {
    expect(
      resolveRootSelection(undefined, 1, graphTasks, 99).effectiveRootId,
    ).toBe(1);
  });
});

describe("combineCanvasNodes", () => {
  const taskNodes = [{ id: "1" }] as TaskFlowNode[];
  const subflowNodes = [{ id: "subflow:1" }] as SubflowNode[];
  const boundaryNodes = [{ id: "boundary:1:enter" }] as SubflowBoundaryNode[];

  it("shows subflow nodes on the main flow", () => {
    expect(
      combineCanvasNodes(null, taskNodes, boundaryNodes, subflowNodes),
    ).toEqual([...taskNodes, ...subflowNodes]);
  });

  it("shows boundary nodes while editing a subflow", () => {
    expect(
      combineCanvasNodes(
        subflow(1, "flow", "Flow"),
        taskNodes,
        boundaryNodes,
        subflowNodes,
      ),
    ).toEqual([...taskNodes, ...boundaryNodes]);
  });
});

describe("subflow target resolution", () => {
  const instances = [
    instance(5, 12, {
      entryTaskId: 205,
      exits: [
        {
          id: "out",
          name: "Out",
          sourceTaskId: 206,
          sourceHandle: null,
          exitTaskId: 305,
        },
      ],
    }),
  ];

  it("resolves instance and template entry tasks", () => {
    expect(
      resolveSubflowTargetTaskId(
        "subflow-instance:5",
        instances,
        new Map([[12, 105]]),
      ),
    ).toBe(205);
    expect(
      resolveSubflowTargetTaskId("subflow:12", instances, new Map([[12, 105]])),
    ).toBe(105);
    expect(
      resolveSubflowTargetTaskId("task:7", instances, new Map()),
    ).toBeNull();
  });

  it("resolves instance exits to their boundary task", () => {
    expect(
      resolveSubflowExitTarget("subflow-instance:5", "exit:out", instances, []),
    ).toEqual({ taskId: 305, sourceHandle: null });
  });

  it("resolves template exits from the shared definition", () => {
    const flow = subflow(12, "flow", "Flow", {
      definition: {
        format: "rolodex-tasks",
        version: 1,
        tasks: [],
        decisions: [],
        exits: [{ id: "out", name: "Out", sourceTaskId: 206 }],
      },
    });

    expect(
      resolveSubflowExitTarget("subflow:12", "exit:out", [], [flow]),
    ).toEqual({ taskId: 206, sourceHandle: null });
  });

  it("returns null for unknown exits", () => {
    expect(
      resolveSubflowExitTarget(
        "subflow-instance:5",
        "exit:missing",
        instances,
        [],
      ),
    ).toBeNull();
    expect(
      resolveSubflowExitTarget("subflow:12", "exit:out", [], []),
    ).toBeNull();
  });
});
