import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  parseStandardFile,
  readStandardFlowFiles,
  standardFileToContent,
  writeStandardFlowFile,
} from "./standard-file";
import { definitionFromFile, type SubflowDefinitionFile } from "./types";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "rolodex-standards-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function sampleFile(
  overrides: Partial<SubflowDefinitionFile> = {},
): SubflowDefinitionFile {
  return {
    format: "rolodex-subflow",
    version: 1,
    name: "Sample flow",
    key: "sample-flow",
    definitionVersion: 2,
    description: "A sample",
    kind: "flow",
    notes: "Second version",
    maxDepth: 4,
    tasks: [
      {
        id: 1,
        name: "Only task",
        type: "tool",
        decisionId: null,
        fallbackTaskId: null,
        toolKey: "prompt",
        toolConfig: { prompt: "Hello" },
        toolOutputType: "normal",
        onTrueTaskId: null,
        onFalseTaskId: null,
        joinTaskId: null,
        model: null,
        decisionModel: null,
        decisionStateConfig: null,
        forceUserDecideIfNoMatch: true,
        canRunInParallel: false,
        prioritize: false,
        userDecisionType: "list",
        userDecisionConfig: null,
        taskResults: [],
        userDecisionOptions: [],
      },
    ],
    decisions: [],
    inputMappings: [],
    outputMappings: [],
    subflowRefs: [{ key: "sample-child", version: 1 }],
    ...overrides,
  };
}

describe("standard flow files", () => {
  it("returns null when the directory does not exist", async () => {
    await expect(
      readStandardFlowFiles(join(dir, "missing")),
    ).resolves.toBeNull();
  });

  it("reads a file and derives its key from the file name", async () => {
    const file = sampleFile();
    await writeFile(join(dir, "sample-flow.json"), JSON.stringify(file));

    const entries = await readStandardFlowFiles(dir);
    expect(entries).not.toBeNull();
    expect(entries).toHaveLength(1);

    const entry = entries![0]!;
    expect(entry.key).toBe("sample-flow");
    expect(entry.version).toBe(2);
    expect(entry.kind).toBe("flow");
    expect(entry.notes).toBe("Second version");
    expect(entry.content.maxDepth).toBe(4);
    expect(definitionFromFile(file)).toMatchObject({
      format: "rolodex-tasks",
      subflowRefs: [{ key: "sample-child", version: 1 }],
    });
  });

  it("rejects a declared key that does not match the file name", async () => {
    await writeFile(
      join(dir, "sample-flow.json"),
      JSON.stringify(sampleFile({ key: "other-flow" })),
    );

    await expect(readStandardFlowFiles(dir)).rejects.toThrow(
      /does not match the file name/,
    );
  });

  it("rejects an invalid definition version", () => {
    expect(() =>
      parseStandardFile(
        sampleFile({ definitionVersion: 0 }),
        "sample-flow.json",
      ),
    ).toThrow(/definitionVersion/);
  });

  it("rejects invalid JSON with the file path in the error", async () => {
    await writeFile(join(dir, "sample-flow.json"), "{not json");

    await expect(readStandardFlowFiles(dir)).rejects.toThrow(/invalid JSON/);
  });

  it("writes a file that can be read back unchanged", async () => {
    const file = sampleFile();
    const path = await writeStandardFlowFile(file, dir);
    expect(path).toBe(join(dir, "sample-flow.json"));

    const entries = await readStandardFlowFiles(dir);
    expect(entries![0]?.version).toBe(2);
    expect(entries![0]?.content.definition).toMatchObject({
      tasks: [{ id: 1, name: "Only task" }],
    });
  });

  it("gives identical files identical content", () => {
    const file = sampleFile();
    expect(standardFileToContent(file)).toEqual(
      standardFileToContent(file, "sample-flow"),
    );
  });

  it("parses every committed standard flow in the repository", async () => {
    const repoDir = resolve(process.cwd(), "standard-flows");
    const entries = await readStandardFlowFiles(repoDir);
    expect(entries).not.toBeNull();
    for (const entry of entries!) {
      expect(entry.key).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(entry.version).toBeGreaterThan(0);
      expect(Array.isArray(entry.content.definition)).toBe(false);
      expect(entry.content.name.length).toBeGreaterThan(0);
    }
  });

  it("normalizes key-based mappings to internal slots", () => {
    const baseTask = sampleFile().tasks[0] as unknown as Record<
      string,
      unknown
    >;
    const { id: _id, ...rest } = baseTask;
    const file = sampleFile({
      version: 2,
      tasks: [
        { ...rest, key: "start", slot: 7 },
      ] as unknown as SubflowDefinitionFile["tasks"],
      inputMappings: [{ subflowTaskId: "start" }],
      outputMappings: [{ subflowTaskId: "start" }],
    });

    const content = standardFileToContent(file);
    expect(content.inputMappings).toEqual([{ subflowTaskId: 7 }]);
    expect(content.outputMappings).toEqual([{ subflowTaskId: 7 }]);
  });

  it("keeps entry and exit metadata when reading a file", async () => {
    const file = sampleFile({
      entryTaskId: 1,
      entryName: "Start",
      exits: [{ id: "out", name: "Out", sourceTaskId: 1 }],
    });
    await writeFile(join(dir, "sample-flow.json"), JSON.stringify(file));

    const content = standardFileToContent(file);
    expect(content.definition).toMatchObject({
      entryTaskId: 1,
      entryName: "Start",
      exits: [{ id: "out", name: "Out", sourceTaskId: 1 }],
    });
  });
});
