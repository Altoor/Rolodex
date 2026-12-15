import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { graphProblems } from "../subflow/subflow-transfer/normalize";
import { parseStandardFile } from "../subflow/subflow-transfer/standard-file";

const standardsDir = fileURLToPath(
  new URL("../../../../../../standard-flows/", import.meta.url),
);
const files = readdirSync(standardsDir)
  .filter((name) => name.toLowerCase().endsWith(".json"))
  .sort();

/**
 * Shipped standards are user-editable, so their exact wiring changes often.
 * Keep only the structural invariant here: every file parses and no task
 * points at a task id that is missing from its definition.
 */
describe("shipped standard flows", () => {
  for (const file of files) {
    it(`${file} parses without dangling references`, () => {
      const raw = JSON.parse(readFileSync(join(standardsDir, file), "utf8"));
      const { content } = parseStandardFile(raw, join(standardsDir, file));
      expect(graphProblems(content.definition)).toEqual([]);
    });
  }
});
