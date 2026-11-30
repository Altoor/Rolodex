import { describe, expect, it } from "vitest";
import {
  BUILT_IN_STANDARD_FLOWS,
  orderCatalogByReferences,
  referencesInEntry,
  type StandardCatalogEntry,
} from "./catalog";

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
  it("uses stable, unique keys", () => {
    const keys = BUILT_IN_STANDARD_FLOWS.map((flow) => flow.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain("standard-quick-summary");
  });

  it("gives every entry a monotonically increasing version list", () => {
    for (const flow of BUILT_IN_STANDARD_FLOWS) {
      const versions = flow.versions.map((version) => version.version);
      expect(versions).toEqual([...versions].sort((a, b) => a - b));
      expect(new Set(versions).size).toBe(versions.length);
    }
  });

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

  it("references a real catalog key from the reviewed-summary sample", () => {
    const summary = BUILT_IN_STANDARD_FLOWS.find(
      (flow) => flow.key === "standard-reviewed-summary",
    );
    expect(summary).toBeDefined();
    expect(referencesInEntry(summary!)).toContain("standard-quick-summary");
  });
});
