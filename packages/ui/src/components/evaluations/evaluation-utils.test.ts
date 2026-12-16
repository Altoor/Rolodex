import { describe, expect, it } from "vitest";
import {
  buildExpected,
  formFromEvaluation,
  parseToolConfig,
} from "./evaluation-utils";
import type { EvaluationFormState } from "./evaluation-types";

const form = (
  overrides: Partial<EvaluationFormState> = {},
): EvaluationFormState => ({
  name: "",
  description: "",
  targetKind: "flow",
  targetKey: "",
  targetVersion: "",
  state: "",
  toolConfig: "",
  fileIds: [],
  attachments: [],
  todos: [],
  expectedOutput: "",
  expectedContains: "",
  expectedFacts: "",
  expectedOption: "",
  expectedToolCalls: "",
  expectedGoal: "",
  expectedFinalContains: "",
  generationModel: "",
  decisionModel: "",
  judgeModel: "",
  passThreshold: "0.5",
  ...overrides,
});

describe("buildExpected", () => {
  it("keeps only the fields that were filled in for a prompt", () => {
    expect(
      buildExpected(
        form({
          targetKind: "prompt",
          expectedOutput: "  Short answer  ",
          expectedContains: "alpha\nbeta",
        }),
      ),
    ).toEqual({ output: "Short answer", contains: ["alpha", "beta"] });
  });

  it("reads the expected option for a decision", () => {
    expect(
      buildExpected(form({ targetKind: "decision", expectedOption: "yes" })),
    ).toEqual({ option: "yes" });
  });

  it("parses comma-separated tool calls for a flow", () => {
    expect(
      buildExpected(
        form({
          expectedToolCalls: "find_todo, update_todo",
          expectedGoal: "Mark the todo done",
          expectedFinalContains: "done\nsummary",
        }),
      ),
    ).toEqual({
      toolCalls: ["find_todo", "update_todo"],
      goal: "Mark the todo done",
      finalContains: ["done", "summary"],
    });
  });
});

describe("formFromEvaluation", () => {
  it("converts strings, todos, and attachments back into form state", () => {
    const result = formFromEvaluation({
      id: 4,
      name: "Todo summary",
      description: "Keeps it short",
      targetKind: "prompt",
      targetKey: "create-todo",
      targetVersion: null,
      state: "{}",
      toolConfig: { system: "Be brief." },
      fileIds: [2],
      todos: [
        {
          name: "Write summary",
          description: "One line",
          done: true,
          doByDate: "2026-12-16T10:30:00Z",
        },
      ],
      attachments: [
        {
          id: 9,
          name: "notes.txt",
          contentType: "text/plain",
          size: 12,
        },
      ],
      expected: {
        output: "Done",
        contains: ["a", "b"],
        facts: ["c"],
      },
      generationModel: null,
      decisionModel: "decision-model",
      judgeModel: "judge-model",
      passThreshold: 0.7,
    });

    expect(result.id).toBe(4);
    expect(result.expectedContains).toBe("a\nb");
    expect(result.expectedFacts).toBe("c");
    expect(result.todos).toEqual([
      {
        name: "Write summary",
        description: "One line",
        done: true,
        doByDate: "2026-12-16T10:30",
      },
    ]);
    expect(result.attachments).toEqual([
      {
        id: 9,
        name: "notes.txt",
        contentType: "text/plain",
        size: 12,
      },
    ]);
    expect(result.toolConfig).toBe('{\n  "system": "Be brief."\n}');
    expect(result.passThreshold).toBe("0.7");
  });
});

describe("parseToolConfig", () => {
  it("treats an empty override as null", () => {
    expect(parseToolConfig("   ")).toEqual({ ok: true, value: null });
  });

  it("reports invalid JSON", () => {
    const result = parseToolConfig("{");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
  });
});
