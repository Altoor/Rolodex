/** Targets the offline harness can score. */
export type EvalTargetKind = "prompt" | "decision" | "flow";

export const EVAL_TARGET_KINDS: readonly EvalTargetKind[] = [
  "prompt",
  "decision",
  "flow",
];

export type EvalRunStatus = "running" | "completed" | "failed";

/** One metric score for a single case. Scores are always normalized to 0..1. */
export interface MetricScore {
  /** Metric identifier, e.g. "exactMatch", "toolCallF1", "goalAccuracy". */
  metric: string;
  /** Normalized score in [0, 1]. */
  score: number;
  /** Optional human-readable explanation, usually from the judge. */
  reason?: string;
  /** Metric-specific evidence (matched calls, missing calls, etc.). */
  details?: unknown;
}

/** What an executor produced for one case. */
export interface CaseActual {
  /** Final text output (prompt answer, decision answer, or flow state). */
  output: string;
  /** Chosen option for decision cases. */
  decisionOption?: string | null;
  /** Tool keys invoked while running a flow, in order. */
  toolCalls?: string[];
  /** Decision answers made while running a flow. */
  decisionAnswers?: Record<string, string>;
  /** Per-step trace for debugging and future trajectory metrics. */
  steps?: FlowStep[];
  /** Notes about real tool results and simulated mutations. */
  warnings?: string[];
  latencyMs?: number;
}

export interface PromptExpected {
  /** Exact expected output (case/whitespace normalized). */
  output?: string;
  /** Every substring that must appear in the output. */
  contains?: string[];
  /** Facts a judge should verify against the output. */
  facts?: string[];
  /** Treat `contains` case-sensitively. Defaults to false. */
  caseSensitive?: boolean;
}

export interface DecisionExpected {
  /** Expected chosen option. */
  option: string;
  /** Optional explanation the judge can use if exact matching fails. */
  rationale?: string;
}

export interface FlowExpected {
  /** Expected tool keys, in order. */
  toolCalls?: string[];
  /** Natural-language description of the successful end state. */
  goal?: string;
  /** Every substring the final state must contain. */
  finalContains?: string[];
}

export interface FlowStep {
  taskId: number;
  taskName: string;
  taskType: string;
  toolKey?: string;
  output?: string;
  decisionOption?: string;
  nextTaskId?: number | null;
}

/**
 * A deterministic script for one case. Used by offline fixtures and unit
 * tests. When absent, live executors call the configured generation model.
 */
export interface CaseScript {
  /** Prompt/tool output keyed by task name (flows) or "output" (prompt). */
  responses?: Record<string, string>;
  /** Decision answers keyed by task name. */
  decisions?: Record<string, string>;
  /** User-decision answers keyed by task name. */
  userDecisions?: Record<string, string>;
  /** Fallback output for any unscripted prompt/tool task. */
  defaultResponse?: string;
}

export interface EvalCase {
  id: string;
  name?: string;
  /** Raw run input (the chain state). */
  input: string;
  /** Optional prompt template for prompt-target cases. */
  prompt?: string;
  expected?: PromptExpected | DecisionExpected | FlowExpected;
  /** Deterministic script for offline runs. */
  script?: CaseScript;
  metadata?: Record<string, unknown>;
}

export interface EvalTarget {
  kind: EvalTargetKind;
  /** Prompt name, decision name, or standard-flow catalog key. */
  key: string;
  /** Flow/version number, when the dataset targets a published version. */
  version?: number;
  /** Optional inline flow definition; the CLI loads it from the catalog. */
  flow?: FlowDefinition;
  /** Optional inline decision definition for decision datasets. */
  decision?: DecisionDefinition;
}

export interface EvalDataset {
  name: string;
  description?: string;
  target: EvalTarget;
  cases: EvalCase[];
}

/** Minimal decision definition accepted by the live decision executor. */
export interface DecisionDefinition {
  type: "choice" | "score" | "noul";
  decisionPremise: string;
  instruction: string;
  options?: string[];
  optionDescriptions?: string[];
}

/** Only the fields the simulator needs from an exported flow definition. */
export interface FlowTaskResult {
  type?: string;
  option?: string | null;
  resultTaskId?: number | null;
  appendState?: boolean;
  scoreThreshold?: number | null;
  probabilityThreshold?: number | null;
  confidenceThreshold?: number | null;
}

export interface FlowUserDecisionOption {
  label?: string | null;
  value?: string | null;
  resultTaskId?: number | null;
  appendState?: boolean;
  sortOrder?: number;
}

export interface FlowTask {
  id: number;
  name: string;
  type: "decision" | "textPrompt" | "tool" | "userDecision" | string;
  decisionId?: number | null;
  fallbackTaskId?: number | null;
  toolKey?: string | null;
  toolConfig?: Record<string, unknown> | null;
  toolOutputType?: string;
  onTrueTaskId?: number | null;
  onFalseTaskId?: number | null;
  joinTaskId?: number | null;
  taskResults?: FlowTaskResult[];
  userDecisionOptions?: FlowUserDecisionOption[];
  [key: string]: unknown;
}

export interface FlowDefinition {
  format?: string;
  version?: number;
  tasks: FlowTask[];
  decisions?: Array<DecisionDefinition & { id?: number; name?: string }>;
  [key: string]: unknown;
}

export interface EvalCaseResult {
  caseId: string;
  caseName: string;
  passed: boolean;
  metrics: MetricScore[];
  actual: CaseActual;
  expected: unknown;
  error?: string;
}

export interface MetricAverage {
  metric: string;
  average: number;
  count: number;
}

export interface EvalSummary {
  overallScore: number;
  metricAverages: MetricAverage[];
  passedCount: number;
  caseCount: number;
}

export interface EvalRunResult {
  dataset: string;
  targetKind: EvalTargetKind;
  targetKey: string;
  targetVersion: number | null;
  generationModel: string;
  judgeModel: string;
  metricProvider: string;
  results: EvalCaseResult[];
  summary: EvalSummary;
}

/** A persisted score row used to compare candidate and standard versions. */
export interface VersionScore {
  targetKind: EvalTargetKind;
  targetKey: string;
  targetVersion: number | null;
  dataset: string;
  metricProvider: string;
  scores: Record<string, number>;
  overallScore: number;
  caseCount: number;
  passedCount: number;
  createdAt: string;
}

export interface VersionComparison {
  targetKey: string;
  dataset: string;
  candidate: VersionScore | null;
  standard: VersionScore | null;
  /** Positive means the candidate scored higher than the standard. */
  delta: number | null;
  /** Per-metric candidate minus standard. */
  metricDeltas: Record<string, number>;
  recommendation: "promote" | "keep-standard" | "insufficient-data";
}
