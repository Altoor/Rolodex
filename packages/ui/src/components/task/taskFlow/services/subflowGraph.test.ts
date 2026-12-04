import { describe, expect, it } from "vitest";
import type { FlowTask } from "../taskFlowTypes";
import type {
  SubflowDefinition,
  SubflowExit,
  SubflowInstanceRow,
  SubflowNestedTask,
  SubflowRow,
} from "../subflowTypes";
import {
  buildBoundaryEdges,
  buildCollapsedEdges,
  buildInstanceEdges,
  buildSubflowBoundaryNodes,
  buildSubflowInstanceNodes,
  buildTaskToSubflowMap,
  getSubflowEntryTaskId,
  getSubflowExitTaskId,
  getSubflowExits,
  parseSubflowInstanceNodeId,
  parseSubflowNodeId,
  resolveSubflowExit,
  subflowInstanceNodeId,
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

  it("prefers an explicit entry task", () => {
    const definition: SubflowDefinition = {
      ...subflow(1, [nestedTask(11), nestedTask(12)]).definition,
      entryTaskId: 12,
    };

    expect(getSubflowEntryTaskId(definition)).toBe(12);
  });

  it("ignores input markers as the entry task", () => {
    const definition = subflow(1, [
      nestedTask(9, { type: "input", fallbackTaskId: 11 }),
      nestedTask(11, { fallbackTaskId: 12 }),
      nestedTask(12),
    ]).definition;

    expect(getSubflowEntryTaskId(definition)).toBe(11);
  });

  it("ignores an explicit entry that points at an input marker", () => {
    const definition: SubflowDefinition = {
      ...subflow(1, [
        nestedTask(9, { type: "input", fallbackTaskId: 11 }),
        nestedTask(11, { fallbackTaskId: 12 }),
        nestedTask(12),
      ]).definition,
      entryTaskId: 9,
    };

    expect(getSubflowEntryTaskId(definition)).toBe(11);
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

  it("ignores input markers when choosing an exit", () => {
    const definition = subflow(1, [
      nestedTask(9, { type: "input" }),
      nestedTask(11, { fallbackTaskId: 12 }),
      nestedTask(12),
    ]).definition;

    expect(getSubflowExitTaskId(definition)).toBe(12);
  });
});

describe("getSubflowExits", () => {
  it("synthesises a legacy output for definitions without exits", () => {
    const definition = subflow(1, [
      nestedTask(11, { fallbackTaskId: 12 }),
      nestedTask(12),
    ]).definition;

    expect(getSubflowExits(definition)).toEqual([
      {
        id: "legacy-exit",
        name: "Out",
        sourceTaskId: 12,
        sourceHandle: null,
      },
    ]);
  });

  it("returns configured exits, including an empty list", () => {
    const exits: SubflowExit[] = [
      { id: "ok", name: "Success", sourceTaskId: 12, sourceHandle: "true" },
      { id: "fail", name: "Failure", sourceTaskId: 13, sourceHandle: null },
    ];
    const definition: SubflowDefinition = {
      ...subflow(1, [nestedTask(12), nestedTask(13)]).definition,
      exits,
    };

    expect(getSubflowExits(definition)).toEqual(exits);
    expect(
      getSubflowExits({ ...definition, exits: [] }),
    ).toEqual([]);
  });
});

describe("resolveSubflowExit", () => {
  it("finds an exit by handle id", () => {
    const definition: SubflowDefinition = {
      ...subflow(1, [nestedTask(12)]).definition,
      exits: [
        { id: "ok", name: "Success", sourceTaskId: 12, sourceHandle: null },
      ],
    };

    expect(resolveSubflowExit(definition, "ok")?.name).toBe("Success");
    expect(resolveSubflowExit(definition, "missing")).toBeNull();
    expect(resolveSubflowExit(definition, null)).toBeNull();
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

  it("uses the named exit handle that owns the source task", () => {
    const tasks = [
      task(10, { fallbackTaskId: 11 }),
      task(11, { fallbackTaskId: 2 }),
      task(2),
    ];
    const map = new Map([
      [10, 100],
      [11, 100],
    ]);
    const exits = new Map<number, SubflowExit[]>([
      [
        100,
        [
          { id: "first", name: "First", sourceTaskId: 10, sourceHandle: null },
          { id: "second", name: "Second", sourceTaskId: 11, sourceHandle: null },
        ],
      ],
    ]);

    const edges = buildCollapsedEdges(tasks, map, exits);

    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({
      source: "subflow:100",
      sourceHandle: "exit:second",
      target: "2",
    });
  });

  it("drops outgoing edges when the subflow has no exits", () => {
    const tasks = [task(10, { fallbackTaskId: 2 }), task(2)];
    const map = new Map([[10, 100]]);
    const exits = new Map<number, SubflowExit[]>([[100, []]]);

    expect(buildCollapsedEdges(tasks, map, exits)).toEqual([]);
  });
});

describe("subflow boundary", () => {
  const definition: SubflowDefinition = {
    format: "rolodex-tasks",
    version: 1,
    tasks: [nestedTask(11), nestedTask(12)],
    decisions: [],
    entryTaskId: 11,
    entryName: "Start",
    exits: [
      { id: "ok", name: "Success", sourceTaskId: 12, sourceHandle: null },
    ],
  };

  it("builds an enter node and one node per exit", () => {
    const nodes = buildSubflowBoundaryNodes(
      7,
      definition,
      new Map([
        [11, { x: 400, y: 100 }],
        [12, { x: 800, y: 300 }],
      ]),
      {
        onRenameEntry: () => {},
        onRenameExit: () => {},
        onDeleteExit: () => {},
      },
    );

    expect(nodes.map((node) => node.id)).toEqual([
      "boundary:7:enter",
      "boundary:7:ok",
    ]);
    expect(nodes[0]).toMatchObject({
      position: { x: 60, y: 100 },
      data: { role: "enter", name: "Start" },
    });
    expect(nodes[1]).toMatchObject({
      position: { x: 1120, y: 300 },
      data: { role: "exit", name: "Success", exitId: "ok" },
    });
  });

  it("builds boundary edges from the wired entry and exit tasks", () => {
    const edges = buildBoundaryEdges(7, definition, 11, definition.exits ?? []);

    expect(edges).toEqual([
      expect.objectContaining({
        id: "boundary-enter-7",
        source: "boundary:7:enter",
        target: "11",
        deletable: false,
      }),
      expect.objectContaining({
        id: "boundary-exit-7-ok",
        source: "12",
        target: "boundary:7:ok",
        deletable: false,
      }),
    ]);
  });

  it("omits the enter edge when there is no entry task", () => {
    expect(buildBoundaryEdges(7, definition, null, [])).toEqual([]);
  });
});

describe("subflow instances", () => {
  const template = subflow(100, [nestedTask(10, { fallbackTaskId: 11 }), nestedTask(11)], {
    definition: {
      format: "rolodex-tasks",
      version: 1,
      tasks: [nestedTask(10, { fallbackTaskId: 11 }), nestedTask(11)],
      decisions: [],
      entryTaskId: 10,
      exits: [
        { id: "out", name: "Out", sourceTaskId: 11, sourceHandle: null },
      ],
    },
  });

  function instance(
    id: number,
    entryTaskId: number,
    exitTaskId: number,
  ): SubflowInstanceRow {
    return {
      id,
      subflowId: 100,
      name: `Placement ${id}`,
      positionX: id * 100,
      positionY: id * 50,
      entryTaskId,
      entryTemplateTaskId: 10,
      exits: [
        {
          id: "out",
          name: "Out",
          sourceTaskId: 11,
          sourceHandle: null,
          exitTaskId,
        },
      ],
    };
  }

  it("round-trips an instance node id", () => {
    expect(subflowInstanceNodeId(5)).toBe("subflow-instance:5");
    expect(parseSubflowInstanceNodeId("subflow-instance:5")).toBe(5);
    expect(parseSubflowInstanceNodeId("subflow:5")).toBeNull();
  });

  it("renders one node per placement of the same template", () => {
    const nodes = buildSubflowInstanceNodes(
      [template],
      [instance(1, 50, 60), instance(2, 51, 61)],
      { onOpen: () => {} },
    );

    expect(nodes.map((node) => node.id)).toEqual([
      "subflow-instance:1",
      "subflow-instance:2",
    ]);
    expect(nodes[0]).toMatchObject({
      position: { x: 100, y: 50 },
      data: {
        subflowId: 100,
        instanceId: 1,
        name: "Placement 1",
        exits: [{ id: "out", name: "Out", sourceTaskId: 11 }],
      },
    });
  });

  it("re-points parent edges at each instance's boundary rows", () => {
    const tasks = [
      task(1, { fallbackTaskId: 50 }),
      task(50),
      task(10, { fallbackTaskId: 11 }),
      task(11),
      task(60, { fallbackTaskId: 2 }),
      task(2),
      task(3, { fallbackTaskId: 51 }),
      task(51),
      task(61, { fallbackTaskId: 4 }),
      task(4),
    ];
    const map = new Map([
      [10, 100],
      [11, 100],
    ]);

    const edges = buildInstanceEdges(tasks, map, new Map(), [
      instance(1, 50, 60),
      instance(2, 51, 61),
    ]);

    expect(edges).toEqual([
      expect.objectContaining({
        source: "1",
        target: "subflow-instance:1",
        targetHandle: "input",
      }),
      expect.objectContaining({
        source: "subflow-instance:1",
        sourceHandle: "exit:out",
        target: "2",
      }),
      expect.objectContaining({
        source: "3",
        target: "subflow-instance:2",
        targetHandle: "input",
      }),
      expect.objectContaining({
        source: "subflow-instance:2",
        sourceHandle: "exit:out",
        target: "4",
      }),
    ]);
    expect(edges.some((edge) => edge.source === "subflow:100")).toBe(false);
  });

  it("keeps legacy collapsed nodes for templates without placements", () => {
    const tasks = [
      task(10, { fallbackTaskId: 2 }),
      task(11),
      task(2),
    ];
    const map = new Map([
      [10, 100],
      [11, 100],
    ]);
    const exits = new Map<number, SubflowExit[]>([
      [100, [{ id: "out", name: "Out", sourceTaskId: 10, sourceHandle: null }]],
    ]);

    const edges = buildInstanceEdges(tasks, map, exits, []);

    expect(edges).toEqual([
      expect.objectContaining({
        source: "subflow:100",
        sourceHandle: "exit:out",
        target: "2",
      }),
    ]);
  });
});
