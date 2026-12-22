import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const temporaryRoots: string[] = [];

async function loadStorage(root: string) {
  temporaryRoots.push(root);
  vi.stubEnv("FILES_ROOT", root);
  vi.resetModules();
  const paths = await import("./paths");
  const storage = await import("./storage");
  return { FilesystemError: paths.FilesystemError, moveEntry: storage.moveEntry };
}

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.resetModules();
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      fs.rm(root, { recursive: true, force: true }),
    ),
  );
});

describe("moveEntry", () => {
  it("moves a file to a new path", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "rolodex-storage-"));
    await fs.mkdir(path.join(root, "dest"));
    await fs.writeFile(path.join(root, "source.txt"), "hello");

    const { moveEntry } = await loadStorage(root);
    await moveEntry("source.txt", "dest/moved.txt");

    await expect(fs.readFile(path.join(root, "dest", "moved.txt"), "utf8"))
      .resolves.toBe("hello");
    await expect(fs.stat(path.join(root, "source.txt"))).rejects.toThrow();
  });

  it("reports a missing source file as missing on disk", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "rolodex-storage-"));
    await fs.mkdir(path.join(root, "dest"));

    const { FilesystemError, moveEntry } = await loadStorage(root);

    await expect(moveEntry("recording.weba", "dest/recording.weba"))
      .rejects.toBeInstanceOf(FilesystemError);
    await expect(moveEntry("recording.weba", "dest/recording.weba"))
      .rejects.toThrow('"recording.weba" is missing on disk');
  });

  it("rejects an existing destination with a clear collision message", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "rolodex-storage-"));
    await fs.writeFile(path.join(root, "source.txt"), "hello");
    await fs.writeFile(path.join(root, "taken.txt"), "other");

    const { moveEntry } = await loadStorage(root);

    await expect(moveEntry("source.txt", "taken.txt")).rejects.toThrow(
      '"taken.txt" already exists',
    );
  });
});
