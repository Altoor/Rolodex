import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../model";

const { runPrompt, scoreRewrite, getModelForUser, getDecisionModelForUser } =
  vi.hoisted(() => ({
    runPrompt: vi.fn(),
    scoreRewrite: vi.fn(),
    getModelForUser: vi.fn(),
    getDecisionModelForUser: vi.fn(),
  }));

vi.mock("../prompt/prompt/runPrompt", () => ({ runPrompt }));
vi.mock("./scoring", () => ({ scoreRewrite }));
vi.mock("@repo/ai", () => ({ getModelForUser, getDecisionModelForUser }));

import { refinePromptTool } from "./refinePrompt";

const rewritten =
  "Mark the following todo (reminder) as done: 'Check in with Kristian'.";

function generated(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    clarity: "unclear",
    confidence: 0.85,
    refined: rewritten,
    multipleTasks: false,
    tasks: [rewritten],
    taskConfidence: 0.8,
    reason: "The matched todo makes the intent explicit.",
    ...overrides,
  });
}

function context(
  config: Record<string, unknown> | null = {},
  overrides: Partial<ToolRunContext> = {},
): ToolRunContext {
  return {
    userId: 7,
    runId: "run",
    taskId: 1,
    queuedTaskId: 1,
    state: "I've talked to kristian",
    toolState: [
      {
        todos: [
          {
            id: 22,
            name: "Check in with Kristian",
            description: "Reach out to Kristian.",
          },
        ],
      },
    ],
    outputType: "normal",
    config,
    model: "gen:model",
    decisionModel: "dec:model",
    ...overrides,
  };
}

describe("refinePromptTool", () => {
  beforeEach(() => {
    runPrompt.mockReset();
    scoreRewrite.mockReset();
    getModelForUser.mockReset();
    getDecisionModelForUser.mockReset();
    getModelForUser.mockResolvedValue("user:model");
    getDecisionModelForUser.mockResolvedValue("user:decision");
    runPrompt.mockResolvedValue({
      text: generated(),
      thinking: null,
      model: "gen:model",
    });
  });

  it("passes a clear state through unchanged", async () => {
    runPrompt.mockResolvedValue({
      text: generated({
        clarity: "clear",
        refined: "I've talked to kristian",
        tasks: ["I've talked to kristian"],
      }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(context());

    expect(execution.nextState).toBe("I've talked to kristian");
    expect(execution.output).toMatchObject({
      status: "success",
      method: "passthrough",
      changed: false,
    });
  });

  it("rewrites a high-confidence ambiguous state", async () => {
    const execution = await refinePromptTool.execute(context());

    expect(execution.nextState).toBe(rewritten);
    expect(execution.output).toMatchObject({
      status: "success",
      method: "refined",
      changed: true,
      confidence: 0.85,
    });
    expect(execution.toolStateAppend).toMatchObject({ refine_prompt: {} });
  });

  it("uses the inherited generation and decision models", async () => {
    runPrompt.mockResolvedValue({
      text: generated({ confidence: 0.55 }),
      model: "gen:model",
    });
    scoreRewrite.mockResolvedValue({
      normalized: 0.9,
      confidence: 0.8,
      raw: 2.7,
    });

    const execution = await refinePromptTool.execute(context());

    expect(runPrompt.mock.calls[0]?.[0]).toMatchObject({ model: "gen:model" });
    expect(scoreRewrite).toHaveBeenCalledOnce();
    expect(scoreRewrite.mock.calls[0]?.[0]).toMatchObject({
      model: "dec:model",
      original: "I've talked to kristian",
    });
    expect(execution.output).toMatchObject({ method: "scored" });
  });

  it("asks without a score test when confidence is low", async () => {
    runPrompt.mockResolvedValue({
      text: generated({ confidence: 0.2 }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(context());

    expect(scoreRewrite).not.toHaveBeenCalled();
    expect(execution.ask?.options.map((option) => option.id)).toEqual([
      "refined",
      "original",
    ]);
    expect(execution.ask?.options[0]).toMatchObject({
      nextState: rewritten,
      toolStateAppend: { refine_prompt: {} },
    });
    expect(execution.output).toMatchObject({
      status: "requires_user_input",
      method: "needs_input",
    });
  });

  it("asks when a medium-confidence score fails", async () => {
    runPrompt.mockResolvedValue({
      text: generated({ confidence: 0.55 }),
      model: "gen:model",
    });
    scoreRewrite.mockResolvedValue({
      normalized: 0.2,
      confidence: 0.8,
      raw: 0.6,
    });

    const execution = await refinePromptTool.execute(context());

    expect(scoreRewrite).toHaveBeenCalledOnce();
    expect(execution.ask).toBeDefined();
    expect(execution.output).toMatchObject({ method: "needs_input" });
  });

  it("splits multiple tasks when the task confidence is high", async () => {
    const tasks = [
      "Mark the todo 'Check in with Kristian' as done.",
      "Mark the todo 'Talk to Kasper' as done.",
    ];
    runPrompt.mockResolvedValue({
      text: generated({
        multipleTasks: true,
        tasks,
        taskConfidence: 0.9,
      }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(
      context({}, { outputType: "foreach", state: "I've talked to kristian and Casper" }),
    );

    expect(execution.foreach?.itemStates).toEqual(tasks);
    expect(execution.foreach?.items).toHaveLength(2);
    expect(execution.output).toMatchObject({ method: "split" });
  });

  it("splits high-confidence tasks without asking when multipleTasks is false", async () => {
    const tasks = [
      "Mark the todo 'Check in with Kristian' as done.",
      "Mark the todo 'Talk to Kasper' as done.",
    ];
    runPrompt.mockResolvedValue({
      text: generated({
        multipleTasks: false,
        tasks,
        taskConfidence: 0.9,
      }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(
      context(
        {},
        { outputType: "foreach", state: "I've talked to kristian and Casper" },
      ),
    );

    expect(execution.ask).toBeUndefined();
    expect(execution.foreach?.itemStates).toEqual(tasks);
    expect(execution.output).toMatchObject({ method: "split" });
  });

  it("refuses to split when the task is not configured for foreach", async () => {
    runPrompt.mockResolvedValue({
      text: generated({
        multipleTasks: true,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.9,
      }),
      model: "gen:model",
    });

    await expect(
      refinePromptTool.execute(context({}, { state: "A and B" })),
    ).rejects.toThrow(/not configured for foreach/);
  });

  it("asks instead of splitting when the split is uncertain", async () => {
    runPrompt.mockResolvedValue({
      text: generated({
        multipleTasks: true,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.5,
      }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(
      context({}, { outputType: "foreach", state: "A and B" }),
    );

    expect(execution.foreach).toBeUndefined();
    expect(execution.ask?.options.map((option) => option.id)).toEqual([
      "split",
      "single",
    ]);
  });

  it("keeps one task when allowSplit is false", async () => {
    runPrompt.mockResolvedValue({
      text: generated({
        multipleTasks: true,
        tasks: ["Task A", "Task B"],
        taskConfidence: 0.9,
      }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(
      context({ allowSplit: false }, { state: "A and B" }),
    );

    expect(execution.foreach).toBeUndefined();
    expect(execution.nextState).toBe(rewritten);
  });

  it("returns a plain single result under foreach output when not splitting", async () => {
    const execution = await refinePromptTool.execute(
      context({}, { outputType: "foreach", state: "I've talked to kristian" }),
    );

    expect(execution.foreach).toBeUndefined();
    expect(execution.nextState).toBe(rewritten);
    expect(execution.output).toMatchObject({ method: "refined" });
  });

  it("rejects an invalid threshold range", async () => {
    await expect(
      refinePromptTool.execute(context({ certaintyScore: 1.4 })),
    ).rejects.toThrow(/"certaintyScore" must be between 0 and 1/);
    await expect(
      refinePromptTool.execute(
        context({ askThreshold: 0.9, certaintyScore: 0.5 }),
      ),
    ).rejects.toThrow(/"askThreshold" must be less than or equal/);
    expect(runPrompt).not.toHaveBeenCalled();
  });

  it("does not let stale toolState override config thresholds", async () => {
    runPrompt.mockResolvedValue({
      text: generated({ confidence: 0.2 }),
      model: "gen:model",
    });

    const execution = await refinePromptTool.execute(
      context({}, { toolState: [{ certaintyScore: 0 }] }),
    );

    // The default 0.7 still applies, so a 0.2 interpretation asks.
    expect(execution.ask).toBeDefined();
  });

  it("uses the user model when the task has none", async () => {
    await refinePromptTool.execute(
      context({}, { model: null, decisionModel: null }),
    );
    expect(runPrompt.mock.calls[0]?.[0]).toMatchObject({
      model: "user:model",
    });
  });
});
