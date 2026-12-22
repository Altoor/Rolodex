import fs from "node:fs/promises";
import path from "node:path";
import {
  EVAL_TARGET_KINDS,
  type EvalCase,
  type EvalDataset,
  type EvalTargetKind,
} from "./types";

export class DatasetValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatasetValidationError";
  }
}

function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new DatasetValidationError(`${where} must be an object`);
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new DatasetValidationError(`${where} must be a non-empty string`);
  }
  return value;
}

/** Parses and validates one dataset JSON document. Exported for tests. */
export function parseDataset(input: unknown): EvalDataset {
  const root = asRecord(input, "dataset");
  const name = readString(root.name, "dataset.name");
  const target = asRecord(root.target, "dataset.target");
  const kind = readString(target.kind, "dataset.target.kind") as EvalTargetKind;
  if (!EVAL_TARGET_KINDS.includes(kind)) {
    throw new DatasetValidationError(
      `dataset.target.kind must be one of ${EVAL_TARGET_KINDS.join(", ")}`,
    );
  }
  const key = readString(target.key, `dataset.target.key`);
  const version = target.version == null ? undefined : Number(target.version);
  if (version !== undefined && !Number.isInteger(version)) {
    throw new DatasetValidationError(
      "dataset.target.version must be an integer",
    );
  }

  if (!Array.isArray(root.cases) || root.cases.length === 0) {
    throw new DatasetValidationError("dataset.cases must be a non-empty array");
  }

  const seen = new Set<string>();
  const cases: EvalCase[] = root.cases.map((raw, index) => {
    const record = asRecord(raw, `dataset.cases[${index}]`);
    const id = readString(record.id, `dataset.cases[${index}].id`);
    if (seen.has(id)) {
      throw new DatasetValidationError(`duplicate case id "${id}"`);
    }
    seen.add(id);

    return {
      id,
      name: typeof record.name === "string" ? record.name : undefined,
      input: readString(record.input, `dataset.cases[${index}].input`),
      prompt: typeof record.prompt === "string" ? record.prompt : undefined,
      expected:
        record.expected && typeof record.expected === "object"
          ? (record.expected as EvalCase["expected"])
          : undefined,
      script:
        record.script && typeof record.script === "object"
          ? (record.script as EvalCase["script"])
          : undefined,
      metadata:
        record.metadata && typeof record.metadata === "object"
          ? (record.metadata as Record<string, unknown>)
          : undefined,
    };
  });

  return {
    name,
    description:
      typeof root.description === "string" ? root.description : undefined,
    target: {
      kind,
      key,
      version,
      flow:
        target.flow && typeof target.flow === "object"
          ? (target.flow as EvalDataset["target"]["flow"])
          : undefined,
      decision:
        target.decision && typeof target.decision === "object"
          ? (target.decision as EvalDataset["target"]["decision"])
          : undefined,
    },
    cases,
  };
}

export async function loadDatasetFile(filePath: string): Promise<EvalDataset> {
  const raw = await fs.readFile(filePath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new DatasetValidationError(
      `${filePath}: invalid JSON (${err instanceof Error ? err.message : String(err)})`,
    );
  }
  return parseDataset(parsed);
}

/**
 * Loads a single dataset file or every `*.json` dataset in a directory.
 * Directory order is sorted so runs and stored scores are reproducible.
 */
export async function loadDatasets(targetPath: string): Promise<EvalDataset[]> {
  const resolved = path.resolve(targetPath);
  const stat = await fs.stat(resolved).catch(() => null);
  if (!stat) {
    throw new DatasetValidationError(`dataset path not found: ${resolved}`);
  }

  if (stat.isFile()) return [await loadDatasetFile(resolved)];

  const entries = await fs.readdir(resolved, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => path.join(resolved, entry.name))
    .sort();

  if (files.length === 0) {
    throw new DatasetValidationError(`no *.json datasets in ${resolved}`);
  }

  return Promise.all(files.map(loadDatasetFile));
}
