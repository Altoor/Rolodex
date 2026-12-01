export const FORMAT = "rolodex-subflow";
export const VERSION = 1;

/** The subflow definition embeds tasks in this shape. */
export interface SubflowDefinitionFile {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  /** Name of the subflow. */
  name: string;
  /** Stable key for the subflow. */
  key: string;
  /** Version of the definition. */
  definitionVersion: number;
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
  if (typeof data !== "object" || data == null || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  return (
    obj.format === FORMAT &&
    typeof obj.version === "number" &&
    Array.isArray(obj.tasks)
  );
}
