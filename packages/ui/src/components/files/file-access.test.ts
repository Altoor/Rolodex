import { describe, expect, it } from "vitest";
import {
  isEntryWritable,
  nearestReadOnlyLock,
  summarizeMoveFailures,
  topLevelEntries,
  validateMove,
} from "./file-access";
import type { FileEntry } from "./types";

interface EntryOptions {
  id: number;
  name: string;
  kind?: "file" | "folder";
  parentId?: number | null;
  path?: string;
  ownerId?: number | null;
  readOnly?: boolean;
  private?: boolean;
}

function entry({
  id,
  name,
  kind = "file",
  parentId = null,
  path,
  ownerId = null,
  readOnly = false,
  private: isPrivate = false,
}: EntryOptions): FileEntry {
  return {
    id,
    parentId,
    kind,
    name,
    description: "",
    path: path ?? (parentId === null ? name : name),
    ownerId,
    private: isPrivate,
    readOnly,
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
  };
}

const docs = entry({ id: 10, name: "docs", kind: "folder", path: "docs" });
const a = entry({ id: 11, name: "a.txt", parentId: 10, path: "docs/a.txt" });
const locked = entry({
  id: 12,
  name: "locked",
  kind: "folder",
  path: "locked",
  ownerId: 1,
  readOnly: true,
});
const insideLocked = entry({
  id: 13,
  name: "b.txt",
  parentId: 12,
  path: "locked/b.txt",
  ownerId: 1,
});
const dest = entry({ id: 20, name: "dest", kind: "folder", path: "dest" });
const existing = entry({
  id: 21,
  name: "existing.txt",
  parentId: 20,
  path: "dest/existing.txt",
});
const collisionDest = entry({
  id: 50,
  name: "collision",
  kind: "folder",
  path: "collision",
});
const collisionA = entry({
  id: 51,
  name: "a.txt",
  parentId: 50,
  path: "collision/a.txt",
});
const other = entry({
  id: 30,
  name: "other",
  kind: "folder",
  path: "other",
  ownerId: 2,
  readOnly: true,
});
const nested = entry({
  id: 40,
  name: "sub",
  kind: "folder",
  parentId: 10,
  path: "docs/sub",
});

const byId = new Map<number, FileEntry>(
  [
    docs,
    a,
    locked,
    insideLocked,
    dest,
    existing,
    other,
    nested,
    collisionDest,
    collisionA,
  ].map((item) => [item.id, item]),
);

describe("read-only inheritance on the client", () => {
  it("uses the nearest lock for a non-owner", () => {
    expect(nearestReadOnlyLock(insideLocked, byId, 2)?.id).toBe(12);
    expect(isEntryWritable(insideLocked, byId, 2)).toBe(false);
  });

  it("lets the owner bypass their own lock", () => {
    expect(nearestReadOnlyLock(insideLocked, byId, 1)).toBeNull();
    expect(isEntryWritable(insideLocked, byId, 1)).toBe(true);
  });

  it("blocks a read-only destination", () => {
    const result = validateMove({
      sources: [a],
      destinationId: 30,
      byId,
      viewerId: 1,
    });
    expect(result.error).toContain("read-only");
    expect(result.ids).toEqual([]);
  });
});

describe("move validation", () => {
  it("accepts a valid move", () => {
    const result = validateMove({
      sources: [a],
      destinationId: 20,
      byId,
      viewerId: 1,
    });
    expect(result.error).toBeNull();
    expect(result.ids).toEqual([11]);
  });

  it("skips no-op moves to the same parent", () => {
    const result = validateMove({
      sources: [a],
      destinationId: 10,
      byId,
      viewerId: 1,
    });
    expect(result.error).toBeNull();
    expect(result.ids).toEqual([]);
    expect(result.unchangedIds).toEqual([11]);
  });

  it("rejects dropping a folder onto itself", () => {
    const result = validateMove({
      sources: [docs],
      destinationId: 10,
      byId,
      viewerId: 1,
    });
    expect(result.error).toContain("inside itself");
  });

  it("rejects a destination inside a selected folder", () => {
    const result = validateMove({
      sources: [docs],
      destinationId: 40,
      byId,
      viewerId: 1,
    });
    expect(result.error).toContain("inside a selected folder");
  });

  it("rejects a file row as a destination", () => {
    const result = validateMove({
      sources: [docs],
      destinationId: 11,
      byId,
      viewerId: 1,
    });
    expect(result.error).toContain("folder or the tree root");
  });

  it("rejects a name collision in the destination", () => {
    const result = validateMove({
      sources: [a],
      destinationId: 50,
      byId,
      viewerId: 1,
    });
    expect(result.error).toContain("already exists");
  });

  it("rejects a read-only source for a non-owner", () => {
    const result = validateMove({
      sources: [insideLocked],
      destinationId: 20,
      byId,
      viewerId: 2,
    });
    expect(result.error).toContain("read-only");
  });

  it("deduplicates a selected folder and its selected child", () => {
    const result = validateMove({
      sources: [docs, a],
      destinationId: 20,
      byId,
      viewerId: 1,
    });
    expect(result.error).toBeNull();
    expect(result.ids).toEqual([10]);
  });

  it("supports a root destination", () => {
    const result = validateMove({
      sources: [a],
      destinationId: null,
      byId,
      viewerId: 1,
    });
    expect(result.error).toBeNull();
    expect(result.ids).toEqual([11]);
  });
});

describe("topLevelEntries", () => {
  it("keeps the folder and drops its selected descendants", () => {
    expect(topLevelEntries([a, docs]).map((item) => item.id)).toEqual([10]);
  });

  it("keeps unrelated entries", () => {
    expect(topLevelEntries([a, dest]).map((item) => item.id)).toEqual([11, 20]);
  });
});

describe("partial failure summary", () => {
  it("names the failed paths", () => {
    expect(
      summarizeMoveFailures(
        [
          { path: "docs/a.txt", message: "already exists" },
          { path: "docs/b.txt", message: "read-only" },
        ],
        3,
      ),
    ).toBe(
      "2 of 3 entries could not be moved: docs/a.txt: already exists; docs/b.txt: read-only",
    );
  });
});
