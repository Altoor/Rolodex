import { describe, expect, it } from "vitest";
import { validateSubflowDefinition } from "./subflow-service";

describe("validateSubflowDefinition", () => {
  it("rejects null", () => {
    expect(validateSubflowDefinition(null)).toEqual([
      "Subflow definition must be a JSON object.",
    ]);
  });

  it("rejects arrays", () => {
    expect(validateSubflowDefinition([])).toEqual([
      "Subflow definition must be a JSON object.",
    ]);
  });

  it("rejects missing tasks array", () => {
    expect(validateSubflowDefinition({ format: "rolodex-tasks" })).toEqual([
      "Subflow definition is missing tasks array.",
    ]);
  });

  it("accepts valid definition", () => {
    const result = validateSubflowDefinition({
      format: "rolodex-tasks",
      tasks: [
        { id: 1, name: "Task A", type: "decision", decisionId: null },
        { id: 2, name: "Task B", type: "decision", decisionId: null },
      ],
    });
    expect(result).toEqual([]);
  });

  it("allows links to tasks outside the definition", () => {
    // Inline subflows continue into the parent flow, so a member may link to
    // a task that is not part of the subflow's own membership.
    const result = validateSubflowDefinition({
      format: "rolodex-tasks",
      tasks: [
        {
          id: 1,
          name: "Task A",
          type: "decision",
          decisionId: null,
          fallbackTaskId: 99,
        },
      ],
    });
    expect(result).toEqual([]);
  });

  it("warns about references that are not task ids", () => {
    const result = validateSubflowDefinition({
      format: "rolodex-tasks",
      tasks: [
        {
          id: 1,
          name: "Task A",
          type: "decision",
          decisionId: null,
          fallbackTaskId: "task-a-next",
        },
      ],
    });
    expect(result).toContain(
      'Task "Task A" has an invalid task id task-a-next.',
    );
  });
});
