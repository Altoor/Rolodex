import { describe, expect, it } from "vitest";
import { canWriteFileEntry } from "./access";

type ReadOnlyLock = {
  relativePath: string;
  ownerId: number | null;
  isReadOnly: boolean;
  deletedAt: Date | null;
};

function lock(
  relativePath: string,
  ownerId: number | null,
): ReadOnlyLock {
  return { relativePath, ownerId, isReadOnly: true, deletedAt: null };
}

// ---------------------------------------------------------------------------
// Inheritance: read-only folder locks subtree
// ---------------------------------------------------------------------------

describe("read-only inheritance", () => {
  it("locks the folder itself for non-owners", () => {
    const locks: ReadOnlyLock[] = [lock("notes", 1)];
    expect(canWriteFileEntry("notes", locks, 2)).toBe(false);
  });

  it("locks descendants of a read-only folder", () => {
    const locks: ReadOnlyLock[] = [lock("notes", 1)];
    expect(canWriteFileEntry("notes/meeting.txt", locks, 2)).toBe(false);
    expect(canWriteFileEntry("notes/deep/nested/file.md", locks, 2)).toBe(
      false,
    );
  });

  it("does not lock siblings", () => {
    const locks: ReadOnlyLock[] = [lock("notes", 1)];
    expect(canWriteFileEntry("tasks", locks, 2)).toBe(true);
  });

  it("allows the owner to write anywhere in the subtree", () => {
    const locks: ReadOnlyLock[] = [lock("notes", 1)];
    expect(canWriteFileEntry("notes", locks, 1)).toBe(true);
    expect(canWriteFileEntry("notes/meeting.txt", locks, 1)).toBe(true);
    expect(canWriteFileEntry("notes/deep/nested/file.md", locks, 1)).toBe(
      true,
    );
  });

  it("blocks non-owner writes to any descendant", () => {
    const locks: ReadOnlyLock[] = [lock("notes", 1)];
    expect(canWriteFileEntry("notes", locks, 2)).toBe(false);
    expect(canWriteFileEntry("notes/meeting.txt", locks, 2)).toBe(false);
    expect(canWriteFileEntry("notes/deep/nested/file.md", locks, 2)).toBe(
      false,
    );
  });
});

describe("multiple read-only locks", () => {
  it("nearest ancestor governs", () => {
    const locks: ReadOnlyLock[] = [
      lock("shared", 1),
      lock("shared/private", 2),
    ];
    // Viewer 2 is the owner of inner lock.
    expect(canWriteFileEntry("shared/private/file.txt", locks, 2)).toBe(
      true,
    );
    // Viewer 1 cannot write into shared/private.
    expect(canWriteFileEntry("shared/private/file.txt", locks, 1)).toBe(
      false,
    );
    // Viewer 2 cannot write to shared.
    expect(canWriteFileEntry("shared", locks, 2)).toBe(false);
    // Viewer 1 can write to shared/private's sibling.
    expect(canWriteFileEntry("shared/other", locks, 1)).toBe(true);
  });

  it("admin has no override", () => {
    const locks: ReadOnlyLock[] = [lock("notes", 1)];
    // Even admin (user 99) cannot write.
    expect(canWriteFileEntry("notes", locks, 99)).toBe(false);
    expect(canWriteFileEntry("notes/file.txt", locks, 99)).toBe(false);
  });
});

describe("file-level read-only", () => {
  it("locks only the file itself", () => {
    const locks: ReadOnlyLock[] = [lock("notes/meeting.txt", 1)];
    expect(canWriteFileEntry("notes/meeting.txt", locks, 1)).toBe(true);
    expect(canWriteFileEntry("notes/meeting.txt", locks, 2)).toBe(false);
    // Parent folder is unaffected.
    expect(canWriteFileEntry("notes", locks, 2)).toBe(true);
    // Sibling files are unaffected.
    expect(canWriteFileEntry("notes/other.txt", locks, 2)).toBe(true);
  });
});

describe("public read-only (null owner)", () => {
  it("null owner does not lock the entry for anyone", () => {
    // isReadOnly with no ownerId means "publicly read-only" — nobody
    // should be blocked. This is by design: only explicit owners trigger
    // the lock.
    const locks: ReadOnlyLock[] = [lock("archive", null)];
    expect(canWriteFileEntry("archive", locks, 2)).toBe(true);
    expect(canWriteFileEntry("archive/file.txt", locks, 2)).toBe(true);
  });
});

describe("private and read-only are independent", () => {
  it("private does not affect read-only enforcement", () => {
    // Privacy controls visibility; read-only controls write access.
    // A private folder's owner who also sets it read-only should still
    // be able to write.
    const locks: ReadOnlyLock[] = [lock("private-notes", 1)];
    expect(canWriteFileEntry("private-notes", locks, 1)).toBe(true);
    // Other users can't even see it (privacy), but if they could,
    // the read-only lock would also block writes.
    expect(canWriteFileEntry("private-notes", locks, 2)).toBe(false);
  });
});

describe("moving/renaming locked subtree", () => {
  it("blocks moving a read-only folder", () => {
    const locks: ReadOnlyLock[] = [lock("locked", 1)];
    expect(canWriteFileEntry("locked", locks, 2)).toBe(false);
    // A move is a write operation on the source.
  });

  it("allows owner to move their read-only folder", () => {
    const locks: ReadOnlyLock[] = [lock("locked", 1)];
    expect(canWriteFileEntry("locked", locks, 1)).toBe(true);
  });
});
