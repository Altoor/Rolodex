import { describe, expect, it } from "vitest";
import {
  isPathHidden,
  isPathVisibleToViewer,
  nearestPrivateAncestor,
  redactScanWarnings,
  type PrivateFolder,
} from "./access";

function folder(
  relativePath: string,
  ownerId: number | null,
): PrivateFolder {
  return { relativePath, ownerId, deletedAt: null };
}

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
