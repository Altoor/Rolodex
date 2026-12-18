import { describe, expect, it } from "vitest";
import { DatasetValidationError, parseDataset } from "./dataset";

const valid = {
  name: "demo",
  target: { kind: "prompt", key: "demo-prompt" },
  cases: [{ id: "one", input: "hello", expected: { output: "hi" } }],
};

describe("parseDataset", () => {
  it("accepts a valid dataset", () => {
    const dataset = parseDataset(valid);
    expect(dataset.name).toBe("demo");
    expect(dataset.target).toMatchObject({
      kind: "prompt",
      key: "demo-prompt",
    });
    expect(dataset.cases).toHaveLength(1);
  });

  it("rejects unknown target kinds", () => {
    expect(() =>
      parseDataset({ ...valid, target: { kind: "rag", key: "x" } }),
    ).toThrow(DatasetValidationError);
  });

  it("rejects duplicate case ids", () => {
    expect(() =>
      parseDataset({
        ...valid,
        cases: [valid.cases[0], valid.cases[0]],
      }),
    ).toThrow(/duplicate case id/);
  });

  it("rejects an empty case list", () => {
    expect(() => parseDataset({ ...valid, cases: [] })).toThrow(/non-empty/);
  });

  it("keeps optional inline definitions", () => {
    const dataset = parseDataset({
      ...valid,
      target: {
        kind: "flow",
        key: "flow",
        version: 2,
        flow: { tasks: [{ id: 1, name: "one", type: "tool" }] },
      },
    });
    expect(dataset.target.version).toBe(2);
    expect(dataset.target.flow?.tasks).toHaveLength(1);
  });
});
