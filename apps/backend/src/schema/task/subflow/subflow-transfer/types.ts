export const FORMAT = "rolodex-subflow";
export const VERSION = 1;

/** Stable reference to another subflow by catalog key, never by database id. */
export interface SubflowReference {
  key: string;
  version?: number;
}

/**
 * The subflow file format. It is used both for user-facing import/export and
 * for repository-managed standard flows (`standard-flows/<key>.json`). The
 * optional fields are only meaningful for standard files; user exports leave
 * them out.
 */
export interface SubflowDefinitionFile {
  format: typeof FORMAT;
  version: number;
  /** Omitted from repository files so their diffs stay stable. */
  exportedAt?: string;
  /** Name of the subflow. */
  name: string;
  /** Stable key for the subflow. */
  key: string;
  /**
   * Version of the definition. For standard files this is the immutable
   * catalog version that will be seeded.
   */
  definitionVersion: number;
  description?: string;
  kind?: "subflow" | "flow";
  notes?: string;
  /** The nested task graph. */
  tasks: SubflowTask[];
  /** Optional decisions referenced by the nested tasks. */
  decisions?: Array<{
    id: number;
    name: string;
    type: string;
    decisionPremise: string;
    instruction: string;
    options: string[] | null;
    optionDescriptions: string[] | null;
  }>;
  /** Input mappings: which parent task connects to which subflow task. */
  inputMappings?: Array<{
    subflowTaskId: number;
    sourceTaskId?: number;
    sourceKind?: string;
    sourceHandle?: string;
  }>;
  /** Output mappings: which subflow task connects to which parent task. */
  outputMappings?: Array<{
    subflowTaskId: number;
    targetTaskId?: number;
    targetField?: string;
    targetHandle?: string;
  }>;
  /** Maximum nesting depth when this flow is used as a subflow. */
  maxDepth?: number;
  /** Explicit entry task for the subflow, when one is configured. */
  entryTaskId?: number | null;
  /** Optional label for the entry point. */
  entryName?: string;
  /** Named exit points, including the template task each one follows. */
  exits?: SubflowExitDefinition[];
  /** Catalog subflows referenced by this flow, by stable key. */
  subflowRefs?: SubflowReference[];
}

export interface SubflowExitDefinition {
  id: string;
  name: string;
  /** Task inside the definition whose output feeds this exit. */
  sourceTaskId: number;
  sourceHandle?: string | null;
}

/** A task as it appears inside a subflow definition. */
export interface SubflowTask {
  id: number;
  name: string;
  type: string;
  decisionId: number | null;
  fallbackTaskId: number | null;
  toolKey: string | null;
  toolConfig: unknown;
  toolOutputType: string;
  onTrueTaskId: number | null;
  onFalseTaskId: number | null;
  joinTaskId: number | null;
  model: string | null;
  decisionModel: string | null;
  decisionStateConfig: unknown;
  forceUserDecideIfNoMatch: boolean;
  canRunInParallel: boolean;
  prioritize: boolean;
  userDecisionType: string;
  userDecisionConfig: unknown;
  /** Set when this task embeds another subflow by stable key. */
  subflowKey?: string | null;
  subflowVersion?: number | null;
  taskResults: Array<{
    type: string;
    option: string | null;
    scoreThreshold: number | null;
    probabilityThreshold: number | null;
    confidenceThreshold: number | null;
    resultTaskId: number | null;
    appendState: boolean;
  }>;
  userDecisionOptions: Array<{
    kind: string;
    label: string | null;
    description: string | null;
    value: string | null;
    selector: unknown;
    labelPath: string | null;
    descriptionPath: string | null;
    valuePath: string | null;
    resultTaskId: number | null;
    appendState: boolean;
    sortOrder: number;
  }>;
}

/** Import results for a subflow file. */
export interface ImportSubflowResult {
  subflowId: number;
  tasksCreated: number;
  warnings: string[];
}

/** Options for importing a subflow. */
export interface ImportSubflowOptions {
  reuseExisting?: boolean;
}

/** Extracts the nested task graph from a subflow definition file. */
export function getSubflowTasks(file: SubflowDefinitionFile): SubflowTask[] {
  return file.tasks ?? [];
}

/** Returns true if a value looks like a valid subflow definition. */
export function isSubflowDefinition(data: unknown): boolean {
  if (typeof data !== "object" || data == null || Array.isArray(data))
    return false;
  const obj = data as Record<string, unknown>;
  return (
    obj.format === FORMAT &&
    typeof obj.version === "number" &&
    Array.isArray(obj.tasks)
  );
}

/**
 * Converts a transfer file into the definition shape stored on the subflow
 * row. Kept in one place so standard seeding and user import cannot drift.
 */
export function definitionFromFile(
  file: SubflowDefinitionFile,
): Record<string, unknown> {
  const definition: Record<string, unknown> = {
    format: "rolodex-tasks",
    version: 1,
    tasks: file.tasks ?? [],
    decisions: file.decisions ?? [],
  };

  if (Array.isArray(file.subflowRefs) && file.subflowRefs.length > 0) {
    definition.subflowRefs = file.subflowRefs;
  }

  if (typeof file.entryTaskId === "number") {
    definition.entryTaskId = file.entryTaskId;
  }
  if (typeof file.entryName === "string" && file.entryName.trim()) {
    definition.entryName = file.entryName.trim();
  }
  if (Array.isArray(file.exits) && file.exits.length > 0) {
    definition.exits = file.exits;
  }

  return definition;
}

/** Extracts standard references from a stored definition. */
export function subflowRefsFromDefinition(
  definition: unknown,
): SubflowReference[] {
  if (definition == null || typeof definition !== "object") return [];
  const refs = (definition as Record<string, unknown>).subflowRefs;
  if (!Array.isArray(refs)) return [];

  const result: SubflowReference[] = [];
  for (const ref of refs) {
    if (ref == null || typeof ref !== "object") continue;
    const row = ref as Record<string, unknown>;
    if (typeof row.key !== "string" || !row.key.trim()) continue;
    result.push({
      key: row.key.trim(),
      ...(typeof row.version === "number" ? { version: row.version } : {}),
    });
  }
  return result;
}
