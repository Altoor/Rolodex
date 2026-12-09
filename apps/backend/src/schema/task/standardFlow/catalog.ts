import type { StandardFileEntry } from "../subflow/subflow-transfer/standard-file";

export type StandardFlowKind = "subflow" | "flow";

export interface StandardCatalogVersion {
  /** Monotonic version, starting at 1. Never reuse a version number. */
  version: number;
  name: string;
  definition: unknown;
  inputMappings?: unknown[];
  outputMappings?: unknown[];
  maxDepth?: number;
  notes?: string;
}

export interface StandardCatalogEntry {
  /** Stable identity. Existing seeded copies are matched by this key. */
  key: string;
  name: string;
  description: string;
  kind: StandardFlowKind;
  /** Ordered; the highest version is the current standard. */
  versions: StandardCatalogVersion[];
}

/**
 * Converts a repository file into the catalog shape used by seeding. A file
 * carries the current standard version; older immutable versions stay in the
 * database for provenance.
 */
export function standardFileToCatalogEntry(
  entry: StandardFileEntry,
): StandardCatalogEntry {
  return {
    key: entry.key,
    name: entry.name,
    description: entry.description,
    kind: entry.kind,
    versions: [
      {
        version: entry.version,
        name: entry.content.name,
        definition: entry.content.definition,
        inputMappings: entry.content.inputMappings as unknown[],
        outputMappings: entry.content.outputMappings as unknown[],
        maxDepth: entry.content.maxDepth,
        notes: entry.notes,
      },
    ],
  };
}

/** Catalog entries in a safe seed order: referenced subflows before parents. */
export function orderCatalogByReferences(
  entries: StandardCatalogEntry[],
): StandardCatalogEntry[] {
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  const ordered: StandardCatalogEntry[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (entry: StandardCatalogEntry) => {
    if (visited.has(entry.key)) return;
    if (visiting.has(entry.key)) {
      throw new Error(
        `Standard flow catalog has a cycle involving "${entry.key}"`,
      );
    }

    visiting.add(entry.key);
    for (const ref of referencesInEntry(entry)) {
      const dependency = byKey.get(ref);
      if (dependency) visit(dependency);
    }
    visiting.delete(entry.key);
    visited.add(entry.key);
    ordered.push(entry);
  };

  for (const entry of entries) visit(entry);
  return ordered;
}

/** Stable catalog keys referenced by an entry's current definition. */
export function referencesInEntry(entry: StandardCatalogEntry): string[] {
  const latest = [...entry.versions].sort((a, b) => b.version - a.version)[0];
  if (!latest) return [];
  return referencesInDefinition(latest.definition);
}

/** Stable catalog keys referenced by a stored definition. */
export function referencesInDefinition(definition: unknown): string[] {
  if (definition == null || typeof definition !== "object") return [];

  const keys = new Set<string>();
  const obj = definition as Record<string, unknown>;
  const refs = obj.subflowRefs;
  if (Array.isArray(refs)) {
    for (const ref of refs) {
      if (ref != null && typeof ref === "object") {
        const key = (ref as Record<string, unknown>).key;
        if (typeof key === "string" && key.trim()) keys.add(key.trim());
      }
    }
  }

  const tasks = obj.tasks;
  if (Array.isArray(tasks)) {
    for (const task of tasks) {
      if (task != null && typeof task === "object") {
        const key = (task as Record<string, unknown>).subflowKey;
        if (typeof key === "string" && key.trim()) keys.add(key.trim());
      }
    }
  }

  return [...keys];
}
