import { describe, expect, it } from "vitest";
import type { FlowTask } from "../taskFlowTypes";
import type { SubflowNestedTask, SubflowRow } from "../subflowTypes";
import {
  getTaskSubflowId,
  partitionSelectedTasks,
  topLevelTasks,
} from "./subflowMembership";

const nestedTask = (id: number): SubflowNestedTask =>
  ({ id }) as SubflowNestedTask;

const subflow = (id: number, taskIds: number[]): SubflowRow =>
  ({
    id,
    name: `Subflow ${id}`,
    key: `subflow-${id}`,
    version: 1,
    definition: {
      format: "rolodex-tasks",
      version: 1,
      tasks: taskIds.map(nestedTask),
      decisions: [],
    },
    inputMappings: [],
    outputMappings: [],
    maxDepth: 5,
  }) as SubflowRow;

const task = (id: number): FlowTask => ({ id, name: `Task ${id}` }) as FlowTask;

describe("getTaskSubflowId", () => {
  it("finds the owning subflow and skips null rows", () => {
    const subflows = [null, subflow(1, [10, 11]), subflow(2, [20])];

    expect(getTaskSubflowId(subflows, 10)).toBe(1);
    expect(getTaskSubflowId(subflows, 20)).toBe(2);
    expect(getTaskSubflowId(subflows, 30)).toBeNull();
  });
});

describe("topLevelTasks", () => {
  it("keeps only tasks outside every subflow", () => {
    const tasks = [task(10), task(11), task(20), task(30)];
    const result = topLevelTasks(
      [subflow(1, [10, 11]), subflow(2, [20])],
      tasks,
    );

    expect(result.map((entry) => entry.id)).toEqual([30]);
  });
});

describe("partitionSelectedTasks", () => {
  it("splits selected ids into member and parent-flow sets", () => {
    const result = partitionSelectedTasks(
      new Set([10, 30, 40]),
      (id) => (id === 10 ? 1 : null),
    );

    expect([...result.inSubflow]).toEqual([10]);
    expect([...result.notInSubflow]).toEqual([30, 40]);
  });
});
