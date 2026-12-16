import { describe, expect, it } from "vitest";
import type { CaseExecutor } from "./executors";
import { createNativeMetricProvider } from "./provider";
import { createStaticJudge } from "./ollama-judge";
import { runEvaluation, summarize } from "./runner";
import type { EvalDataset } from "./types";

const dataset: EvalDataset = {
  name: "unit",
  target: { kind: "prompt", key: "unit-prompt" },
  cases: [
    {
      id: "ok",
      input: "hello",
      expected: { output: "hello world", contains: ["hello", "world"] },
    },
    {
      id: "wrong",
      input: "bye",
      expected: { output: "goodbye", contains: ["goodbye"] },
    },
  ],
};

describe("runEvaluation", () => {
  it("scores cases and aggregates per-metric averages", async () => {
    const executor: CaseExecutor = {
      async run(testCase) {
        return {
          output: testCase.id === "ok" ? "Hello WORLD" : "something else",
        };
      },
    };

    const judge = createStaticJudge({});
    const result = await runEvaluation({
      dataset,
      executor,
      metricProvider: createNativeMetricProvider(judge),
      judgeModel: judge.model,
      generationModel: "test-model",
    });

    expect(result.summary.caseCount).toBe(2);
    expect(result.summary.passedCount).toBe(1);
    expect(result.results[0]?.passed).toBe(true);
    expect(result.results[1]?.passed).toBe(false);
    expect(
      result.summary.metricAverages.find((m) => m.metric === "contains"),
    ).toMatchObject({
      average: 0.5,
      count: 2,
    });
    expect(result.summary.overallScore).toBeCloseTo(0.5);
  });

  it("turns executor errors into failed case results", async () => {
    const executor: CaseExecutor = {
      async run(testCase) {
        if (testCase.id === "wrong") throw new Error("model unavailable");
        return { output: "hello world" };
      },
    };

    const judge = createStaticJudge({});
    const result = await runEvaluation({
      dataset,
      executor,
      metricProvider: createNativeMetricProvider(judge),
      judgeModel: judge.model,
      generationModel: "test-model",
    });

    expect(result.results[1]?.passed).toBe(false);
    expect(result.results[1]?.error).toBe("model unavailable");
    expect(result.summary.passedCount).toBe(1);
  });

  it("fails a case when no metric applies", async () => {
    const result = await runEvaluation({
      dataset: {
        name: "empty-expectation",
        target: { kind: "prompt", key: "p" },
        cases: [{ id: "none", input: "x" }],
      },
      executor: { run: async () => ({ output: "x" }) },
      metricProvider: createNativeMetricProvider(createStaticJudge({})),
      judgeModel: "static",
      generationModel: "test",
    });

    expect(result.results[0]?.passed).toBe(false);
    expect(result.results[0]?.error).toContain("no native metrics apply");
  });
});

describe("summarize", () => {
  it("returns zeroes for an empty run", () => {
    expect(summarize([])).toEqual({
      overallScore: 0,
      metricAverages: [],
      passedCount: 0,
      caseCount: 0,
    });
  });
});
