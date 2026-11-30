import { describe, expect, it } from "vitest";
import {
  canWriteFileEntry,
  isPathHidden,
  isPathVisibleToViewer,
  nearestPrivateAncestor,
  nearestReadOnlyAncestor,
  redactScanWarnings,
  type PrivateFolder,
} from "./access";

function folder(
  relativePath: string,
  ownerId: number | null,
): PrivateFolder {
  return { relativePath, ownerId, deletedAt: null };
}

// ---------------------------------------------------------------------------
// Read-only helpers (tests)
// ---------------------------------------------------------------------------

function lock(
  relativePath: string,
  ownerId: number | null,
): {
  relativePath: string;
  ownerId: number | null;
  isReadOnly: boolean;
  deletedAt: Date | null;
} {
  return { relativePath, ownerId, isReadOnly: true, deletedAt: null };
}

describe("nearestReadOnlyAncestor", () => {
  it("returns the folder itself when it is read-only", () => {
    expect(
      nearestReadOnlyAncestor("locked", [lock("locked", 1)], 2),
    ).toEqual({ relativePath: "locked", ownerId: 1 });
  });

  it("returns the closest read-only ancestor", () => {
    const locks = [
      lock("outer", 1),
      lock("outer/inner", 2),
    ];
    expect(
      nearestReadOnlyAncestor("outer/inner/file.txt", locks, 1)
        ?.relativePath,
    ).toBe("outer/inner");
  });

  it("returns the owner's own lock as null (owner bypasses)", () => {
    const locks = [lock("locked", 1)];
    expect(nearestReadOnlyAncestor("locked", locks, 1)).toBeNull();
  });

  it("ignores siblings that only share a name prefix", () => {
    expect(
      nearestReadOnlyAncestor("locked-ab/file.txt", [lock("locked", 1)], 2),
    ).toBeNull();
  });

  it("returns null when there is no read-only ancestor", () => {
    expect(nearestReadOnlyAncestor("public/file.txt", [], 2)).toBeNull();
  });
});

describe("canWriteFileEntry", () => {
  it("allows owner to write to their read-only entry", () => {
    const locks = [lock("locked", 1)];
    expect(canWriteFileEntry("locked", locks, 1)).toBe(true);
    expect(canWriteFileEntry("locked/file.txt", locks, 1)).toBe(true);
  });

  it("blocks non-owner from writing under read-only folder", () => {
    const locks = [lock("locked", 1)];
    expect(canWriteFileEntry("locked", locks, 2)).toBe(false);
    expect(canWriteFileEntry("locked/file.txt", locks, 2)).toBe(false);
  });

  it("allows writing when entry is not locked", () => {
    const locks: Array<{ relativePath: string; ownerId: number | null; isReadOnly: boolean; deletedAt: Date | null }> = [];
    expect(canWriteFileEntry("public/file.txt", locks, 2)).toBe(true);
  });

  it("admin has no override", () => {
    const locks = [lock("locked", 1)];
    // Even if viewer 3 is an admin, they cannot write.
    expect(canWriteFileEntry("locked", locks, 3)).toBe(false);
    expect(canWriteFileEntry("locked/file.txt", locks, 3)).toBe(false);
  });

  it("nearest ancestor governs", () => {
    const locks = [
      lock("outer", 1),
      lock("outer/inner", 2),
    ];
    // Viewer 2 is the owner of "outer/inner", so they can write there.
    expect(canWriteFileEntry("outer/inner", locks, 2)).toBe(true);
    // Viewer 2 cannot write to "outer" (owned by user 1).
    expect(canWriteFileEntry("outer", locks, 2)).toBe(false);
    // Viewer 1 cannot write into "outer/inner" (owned by user 2).
    expect(canWriteFileEntry("outer/inner/file.txt", locks, 1)).toBe(false);
  });

  it("null-owner locks are not treated as read-only barriers", () => {
    // An entry with isReadOnly=true but no ownerId should not block writes.
    const locks = [lock("locked", null)];
    expect(canWriteFileEntry("locked", locks, 2)).toBe(true);
  });

  it("file entries can be locked too", () => {
    const locks = [lock("locked/file.txt", 1)];
    expect(canWriteFileEntry("locked/file.txt", locks, 1)).toBe(true);
    expect(canWriteFileEntry("locked/file.txt", locks, 2)).toBe(false);
    // Parent folder write is unaffected.
    expect(canWriteFileEntry("locked", locks, 2)).toBe(true);
  });
});

describe("nearestPrivateAncestor", () => {
  it("returns the folder itself when it is private", () => {
    expect(
      nearestPrivateAncestor("private-a", [folder("private-a", 1)])
        ?.relativePath,
    ).toBe("private-a");
  });

  it("returns the closest private ancestor", () => {
    expect(
      nearestPrivateAncestor("outer/inner/notes.txt", [
        folder("outer", 1),
        folder("outer/inner", 2),
      ])?.relativePath,
    ).toBe("outer/inner");
  });

  it("ignores siblings that only share a name prefix", () => {
    expect(
      nearestPrivateAncestor("private-ab/notes.txt", [folder("private-a", 1)]),
    ).toBeNull();
  });
});

describe("isPathVisibleToViewer", () => {
  it("hides a foreign private folder and its descendants", () => {
    const folders = [folder("private-a", 1)];

    expect(isPathVisibleToViewer("private-a", folders, 2)).toBe(false);
    expect(isPathVisibleToViewer("private-a/notes.txt", folders, 2)).toBe(
      false,
    );
  });

  it("shows the owner their own private folder", () => {
    expect(
      isPathVisibleToViewer("private-a/notes.txt", [folder("private-a", 1)], 1),
    ).toBe(true);
  });

  it("lets the nearest owner win inside another user's private folder", () => {
    const folders = [folder("shared", 1), folder("shared/secret", 2)];

    // User 2 owns the inner folder, so it stays visible to them even though
    // user 1 owns the outer folder.
    expect(isPathVisibleToViewer("shared/secret/file.txt", folders, 2)).toBe(
      true,
    );
    expect(isPathVisibleToViewer("shared/secret/file.txt", folders, 1)).toBe(
      false,
    );
    expect(isPathVisibleToViewer("shared/other.txt", folders, 2)).toBe(false);
  });

  it("never exposes internal workspace paths", () => {
    expect(isPathVisibleToViewer(".trials/run/attempt/x.txt", [], 1)).toBe(
      false,
    );
    expect(isPathVisibleToViewer(".tmp/upload.txt", [], 1)).toBe(false);
  });
});

describe("isPathHidden", () => {
  it("hides the private folder itself", () => {
    expect(isPathHidden("private-a", ["private-a"])).toBe(true);
  });

  it("hides descendants of a private folder", () => {
    expect(isPathHidden("private-a/notes/today.txt", ["private-a"])).toBe(true);
  });

  it("does not hide siblings that only share a name prefix", () => {
    expect(isPathHidden("private-ab/notes.txt", ["private-a"])).toBe(false);
  });

  it("does not hide unrelated paths", () => {
    expect(isPathHidden("public/notes.txt", ["private-a"])).toBe(false);
  });
});

describe("redactScanWarnings", () => {
  it("drops warnings that mention a hidden private path", () => {
    expect(
      redactScanWarnings(
        [
          'Could not update "private-a/notes.txt": permission denied',
          'Could not add "public/notes.txt": disk full',
        ],
        ["private-a"],
      ),
    ).toEqual(['Could not add "public/notes.txt": disk full']);
  });

  it("drops warnings that mention internal workspace paths", () => {
    expect(
      redactScanWarnings(
        ["Could not read .trials/run/attempt/copy.txt", "ok"],
        [],
      ),
    ).toEqual(["ok"]);
  });

  it("keeps warnings that do not reference a hidden path", () => {
    expect(redactScanWarnings(["ok"], ["private-a"])).toEqual(["ok"]);
  });
});
