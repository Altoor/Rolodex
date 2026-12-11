import {
  mkdir,
  readdir,
  readFile,
  rename,
  stat,
  writeFile,
} from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import type { FlowContent } from "../../standardFlow/content";
import {
  FORMAT,
  VERSION,
  definitionFromFile,
  isSubflowDefinition,
  type SubflowDefinitionFile,
} from "./types";

/** A standard flow parsed from `standard-flows/<key>.json`. */
export interface StandardFileEntry {
  key: string;
  name: string;
  description: string;
  kind: "subflow" | "flow";
  version: number;
  notes: string;
  path: string;
  content: FlowContent;
}

/**
 * Publishing can only persist a file in a writable checkout. Deployed images
 * are immutable, so default to read-only in production and let operators opt
 * in with `STANDARD_FLOWS_WRITABLE=1`.
 */
export function standardFlowsWritable(): boolean {
  const flag = process.env.STANDARD_FLOWS_WRITABLE;
  if (flag != null && flag.trim()) {
    return flag !== "0" && flag.toLowerCase() !== "false";
  }
  return process.env.NODE_ENV !== "production";
}

/** Default location: `<repo>/standard-flows`, next to `apps/`. */
export function configuredStandardFlowsDir(): string {
  const configured = process.env.STANDARD_FLOWS_DIR;
  if (configured && configured.trim()) return resolve(configured);
  return resolve(process.cwd(), "../../standard-flows");
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Finds the standards directory. Supports running from `apps/backend` (the
 * container and `pnpm --filter backend` case) and from the repository root.
 */
export async function resolveStandardFlowsDir(): Promise<string | null> {
  const candidates = [
    configuredStandardFlowsDir(),
    resolve(process.cwd(), "standard-flows"),
  ];
  for (const candidate of candidates) {
    if (await isDirectory(candidate)) return candidate;
  }
  return null;
}

function normaliseKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Converts a standard file into the content shape used for hashing and
 * seeding. Shared with user import so a file means the same thing everywhere.
 */
export function standardFileToContent(
  file: SubflowDefinitionFile,
  key?: string,
): FlowContent {
  const contentKey = normaliseKey(key ?? file.key ?? file.name ?? "");
  if (!contentKey) {
    throw new Error("Standard flow file has no usable key");
  }

  const maxDepth =
    typeof file.maxDepth === "number" && file.maxDepth > 0 ? file.maxDepth : 5;

  // Read mappings from the normalized definition so portable key references
  // become the numeric slots the runtime stores and executes.
  const definition = definitionFromFile(file);

  return {
    key: contentKey,
    name: file.name?.trim() || contentKey,
    definition,
    inputMappings: Array.isArray(definition.inputMappings)
      ? definition.inputMappings
      : [],
    outputMappings: Array.isArray(definition.outputMappings)
      ? definition.outputMappings
      : [],
    maxDepth,
  };
}

/**
 * Parses one repository file. The filename is the canonical key so git diffs
 * and catalog identity cannot drift apart.
 */
export function parseStandardFile(
  raw: unknown,
  filePath: string,
): StandardFileEntry {
  if (!isSubflowDefinition(raw)) {
    throw new Error(
      `${filePath}: expected a ${FORMAT} v${VERSION} file with a tasks array`,
    );
  }

  const file = raw as SubflowDefinitionFile;
  const fileKey = normaliseKey(basename(filePath, ".json"));
  const declaredKey = normaliseKey(file.key ?? "");
  if (declaredKey && declaredKey !== fileKey) {
    throw new Error(
      `${filePath}: key "${file.key}" does not match the file name "${fileKey}"`,
    );
  }

  const version = file.definitionVersion;
  if (!Number.isInteger(version) || version < 1) {
    throw new Error(
      `${filePath}: definitionVersion must be a positive integer`,
    );
  }

  const content = standardFileToContent(file, fileKey);

  return {
    key: fileKey,
    name: content.name,
    description: file.description?.trim() ?? "",
    kind: file.kind === "flow" ? "flow" : "subflow",
    version,
    notes: file.notes?.trim() ?? "",
    path: filePath,
    content,
  };
}

/**
 * Reads every `*.json` file in the standards directory. Returns `null` when the
 * directory does not exist so callers can avoid treating a misconfiguration as
 * "all standards were deleted".
 */
export async function readStandardFlowFiles(
  dir?: string,
  errors?: string[],
): Promise<StandardFileEntry[] | null> {
  const root = dir ? resolve(dir) : await resolveStandardFlowsDir();
  if (!root) return null;
  if (!(await isDirectory(root))) return null;

  const entries: StandardFileEntry[] = [];
  const seen = new Map<string, string>();
  const files = (await readdir(root))
    .filter((name) => name.toLowerCase().endsWith(".json"))
    .sort();

  for (const name of files) {
    const filePath = join(root, name);
    try {
      const text = await readFile(filePath, "utf8");
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        throw new Error(
          `${filePath}: invalid JSON (${err instanceof Error ? err.message : String(err)})`,
        );
      }

      const entry = parseStandardFile(parsed, filePath);
      const existing = seen.get(entry.key);
      if (existing) {
        throw new Error(
          `${filePath}: duplicate standard key "${entry.key}" (also in ${existing})`,
        );
      }
      seen.set(entry.key, filePath);
      entries.push(entry);
    } catch (err) {
      // Startup sync collects bad files as conflicts so one broken standard
      // cannot block every other flow. Explicit reads (tests, API) still throw.
      if (errors == null) throw err;
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  return entries;
}

/**
 * Writes a standard file atomically. Publishing from a development checkout
 * updates `standard-flows/<key>.json` so the change can be committed and
 * shipped through git.
 */
export async function writeStandardFlowFile(
  file: SubflowDefinitionFile,
  dir?: string,
): Promise<string> {
  const key = normaliseKey(file.key ?? "");
  if (!key) throw new Error("Cannot write a standard flow without a key");

  const root = dir
    ? resolve(dir)
    : ((await resolveStandardFlowsDir()) ?? configuredStandardFlowsDir());
  await mkdir(root, { recursive: true });

  const path = join(root, `${key}.json`);
  const body = `${JSON.stringify({ ...file, key }, null, 2)}\n`;
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, body, "utf8");
  await rename(temp, path);
  return path;
}
