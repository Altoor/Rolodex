import { describe, expect, it } from "vitest";
import type { SubflowTask } from "../../subflow/subflow-transfer/types";
import { mergeTasksIntoSubflowDefinition } from "./subflow-target";

function task(id: number, name = `Task ${id}`): SubflowTask {
  return {
    id,
    name,
    type: "decision",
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
    forceUserDecideIfNoMatch: true,
    canRunInParallel: true,
    prioritize: false,
    userDecisionType: "list",
    userDecisionConfig: null,
    taskResults: [],
    userDecisionOptions: [],
  };
}

describe("mergeTasksIntoSubflowDefinition", () => {
  it("returns null when there are no tasks to add", () => {
    expect(mergeTasksIntoSubflowDefinition({ tasks: [task(1)] }, [])).toBeNull();
  });

  it("appends new tasks to the existing definition", () => {
    const merged = mergeTasksIntoSubflowDefinition(
      { format: "rolodex-tasks", version: 1, tasks: [task(1)], decisions: [] },
      [task(2), task(3)],
    );

    expect(merged).not.toBeNull();
    expect((merged?.tasks as SubflowTask[]).map((entry) => entry.id)).toEqual([
      1, 2, 3,
    ]);
  });

  it("keeps other definition fields intact", () => {
    const merged = mergeTasksIntoSubflowDefinition(
      {
        format: "rolodex-tasks",
        version: 1,
        tasks: [task(1)],
        decisions: [],
        entryTaskId: 1,
        exits: [{ id: "out", name: "Out", sourceTaskId: 1 }],
      },
      [task(2)],
    );

    expect(merged?.entryTaskId).toBe(1);
    expect(merged?.exits).toEqual([
      { id: "out", name: "Out", sourceTaskId: 1 },
    ]);
  });

  it("does not duplicate a task that is already a member", () => {
    const merged = mergeTasksIntoSubflowDefinition({ tasks: [task(1)] }, [
      task(1),
      task(2),
    ]);

    expect((merged?.tasks as SubflowTask[]).map((entry) => entry.id)).toEqual([
      1, 2,
    ]);
  });

  it("returns null when every task is already present", () => {
    expect(
      mergeTasksIntoSubflowDefinition({ tasks: [task(1), task(2)] }, [
        task(1),
        task(2),
      ]),
    ).toBeNull();
  });

  it("creates a minimal definition when the stored one is not an object", () => {
    const merged = mergeTasksIntoSubflowDefinition(null, [task(5)]);

    expect(merged).toEqual({
      format: "rolodex-tasks",
      version: 1,
      tasks: [task(5)],
      decisions: [],
    });
  });
});
