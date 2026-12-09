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

  it("warns about missing task references", () => {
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
    expect(result).toContain(
      'Task "Task A" references unknown task id 99.',
    );
  });
});
