import { describe, expect, it } from "vitest";
import {
  selectionRangeIds,
  toggleSelection,
  visibleSelectionIds,
} from "./file-selection-model";
import type { FileTreeNode } from "./types";

function node(
  id: number,
  name: string,
  kind: "file" | "folder" = "file",
  children: FileTreeNode[] = [],
): FileTreeNode {
  return {
    id,
    parentId: null,
    kind,
    name,
    description: "",
    path: name,
    ownerId: null,
    private: false,
    readOnly: false,
    root: false,
    fileType: kind === "folder" ? null : "text",
    mimeType: null,
    size: null,
    contentHash: null,
    lastEditedAt: null,
    filesystemModifiedAt: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    children,
  };
}

const tree = [
  node(1, "a"),
  node(2, "folder", "folder", [
    node(3, "b"),
    node(4, "nested", "folder", [node(5, "c")]),
  ]),
  node(6, "d"),
];

describe("visible selection order", () => {
  it("includes open folders and their children", () => {
    expect(visibleSelectionIds(tree, new Set([2, 4]))).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it("hides collapsed descendants", () => {
    expect(visibleSelectionIds(tree, new Set([2]))).toEqual([1, 2, 3, 4, 6]);
    expect(visibleSelectionIds(tree, new Set<number>())).toEqual([1, 2, 6]);
  });
});

describe("shift range selection", () => {
  const visible = [1, 2, 3, 4, 5, 6];

  it("selects the contiguous visible range forward", () => {
    expect(selectionRangeIds(2, 5, visible)).toEqual([2, 3, 4, 5]);
  });

  it("selects the same range in reverse", () => {
    expect(selectionRangeIds(5, 2, visible)).toEqual([2, 3, 4, 5]);
  });

  it("treats the clicked row as a single selection without an anchor", () => {
    expect(selectionRangeIds(null, 3, visible)).toEqual([3]);
  });

  it("falls back to the target when the anchor is hidden", () => {
    expect(selectionRangeIds(5, 3, [1, 2, 3, 6])).toEqual([3]);
  });

  it("does not include descendants of collapsed folders", () => {
    expect(selectionRangeIds(1, 3, [1, 2, 3, 6])).toEqual([1, 2, 3]);
  });
});

describe("cmd/ctrl toggle", () => {
  it("adds an id without clearing the rest", () => {
    expect([...toggleSelection(new Set([1, 2]), 3)].sort()).toEqual([1, 2, 3]);
  });

  it("removes an already selected id", () => {
    expect([...toggleSelection(new Set([1, 2, 3]), 2)].sort()).toEqual([1, 3]);
  });
});
