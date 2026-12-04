import { describe, expect, it } from "vitest";
import type { CreateTaskMutation } from "@repo/queries/__generated__/graphql";
import { toNestedTask } from "./taskSnapshot";

type CreatedTask = NonNullable<CreateTaskMutation["createTask"]>;

const created = (overrides: Partial<CreatedTask> = {}): CreatedTask =>
  ({
    id: 12,
    name: "Draft task",
    type: "tool",
    toolKey: "fetch",
    toolOutputType: "normal",
    canRunInParallel: true,
    forceUserDecideIfNoMatch: true,
    prioritize: false,
    userDecisionType: "list",
    userDecisionOptions: [],
    ...overrides,
  }) as CreatedTask;

describe("toNestedTask", () => {
  it("maps a created task into a subflow member snapshot", () => {
    const nested = toNestedTask(created(), 7);

    expect(nested).toMatchObject({
      id: 12,
      name: "Draft task",
      type: "tool",
      fallbackTaskId: 7,
      toolKey: "fetch",
      taskResults: [],
    });
  });

  it("keeps only decision options with real ids", () => {
    const nested = toNestedTask(
      created({
        userDecisionOptions: [
          { id: 3, label: "Keep", resultTaskId: 8 },
          { id: null, label: "Drop", resultTaskId: null },
        ],
      }),
      null,
    );

    expect(nested?.userDecisionOptions).toEqual([
      { id: 3, label: "Keep", resultTaskId: 8 },
    ]);
  });

  it("returns null when the server did not return an id", () => {
    expect(toNestedTask(created({ id: null }), null)).toBeNull();
  });
});
