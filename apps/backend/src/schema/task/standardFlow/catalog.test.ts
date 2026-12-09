import { describe, expect, it } from "vitest";
import {
  orderCatalogByReferences,
  referencesInEntry,
  standardFileToCatalogEntry,
  type StandardCatalogEntry,
} from "./catalog";
import type { StandardFileEntry } from "../subflow/subflow-transfer/standard-file";

function entry(key: string, refs: string[] = []): StandardCatalogEntry {
  return {
    key,
    name: key,
    description: "",
    kind: "subflow",
    versions: [
      {
        version: 1,
        name: key,
        definition: {
          tasks: [],
          subflowRefs: refs.map((ref) => ({ key: ref, version: 1 })),
        },
      },
    ],
  };
}

describe("standard catalog", () => {
  it("orders referenced subflows before the flow that uses them", () => {
    const ordered = orderCatalogByReferences([
      entry("parent", ["child"]),
      entry("child"),
    ]);

    expect(ordered.map((item) => item.key)).toEqual(["child", "parent"]);
  });

  it("rejects reference cycles", () => {
    expect(() =>
      orderCatalogByReferences([entry("a", ["b"]), entry("b", ["a"])]),
    ).toThrow(/cycle/i);
  });

  it("finds task-level and top-level references", () => {
    expect(
      referencesInEntry({
        key: "x",
        name: "x",
        description: "",
        kind: "flow",
        versions: [
          {
            version: 1,
            name: "x",
            definition: {
              tasks: [{ id: 1, subflowKey: "task-ref" }],
              subflowRefs: [{ key: "top-ref" }],
            },
          },
        ],
      }),
    ).toEqual(["top-ref", "task-ref"]);
  });

  it("turns a repository file into one catalog version", () => {
    const file: StandardFileEntry = {
      key: "standard-sample",
      name: "Sample",
      description: "A sample",
      kind: "flow",
      version: 3,
      notes: "Third version",
      path: "/tmp/standard-sample.json",
      content: {
        key: "standard-sample",
        name: "Sample",
        definition: {
          format: "rolodex-tasks",
          version: 1,
          tasks: [{ id: 1, name: "Only task" }],
          decisions: [],
          subflowRefs: [{ key: "standard-child" }],
        },
        inputMappings: [],
        outputMappings: [],
        maxDepth: 4,
      },
    };

    const catalog = standardFileToCatalogEntry(file);
    expect(catalog.key).toBe("standard-sample");
    expect(catalog.kind).toBe("flow");
    expect(catalog.versions).toHaveLength(1);
    expect(catalog.versions[0]?.version).toBe(3);
    expect(catalog.versions[0]?.notes).toBe("Third version");
    expect(catalog.versions[0]?.maxDepth).toBe(4);
    expect(referencesInEntry(catalog)).toEqual(["standard-child"]);
  });
});
