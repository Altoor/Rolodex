export type TargetKind = "prompt" | "decision" | "flow";
export type AutoRunFrequency = "hourly" | "daily" | "weekly";

export interface AttachmentDraft {
  id?: number;
  name: string;
  contentType: string;
  size: number;
  /** Present only until a new evaluation has been saved. */
  content?: string;
}

export interface TodoDraft {
  name: string;
  description: string;
  done: boolean;
  doByDate: string;
}

export interface EvaluationFormState {
  id?: number;
  name: string;
  description: string;
  targetKind: TargetKind;
  targetKey: string;
  targetVersion: string;
  state: string;
  toolConfig: string;
  fileIds: number[];
  attachments: AttachmentDraft[];
  todos: TodoDraft[];
  expectedOutput: string;
  expectedContains: string;
  expectedFacts: string;
  expectedOption: string;
  expectedToolCalls: string;
  expectedGoal: string;
  expectedFinalContains: string;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: string;
}

/** The persisted evaluation fields the editor reads. */
export interface EvaluationRecord {
  id: number | null;
  name: string | null;
  description: string | null;
  targetKind: string | null;
  targetKey: string | null;
  targetVersion: number | null;
  state: string | null;
  toolConfig: unknown;
  fileIds: number[] | null;
  todos?: unknown;
  attachments?: Array<{
    id: number | null;
    name: string | null;
    contentType: string | null;
    size: number | null;
  }> | null;
  expected: unknown;
  generationModel: string | null;
  decisionModel: string | null;
  judgeModel: string | null;
  passThreshold: number | null;
}

export interface EvaluationTargetOption {
  targetKind: string;
  key: string;
  name: string;
  targetVersion: number | null;
  options?: string[] | null;
}

export interface EvaluationFileOption {
  id: number;
  name: string;
  path: string;
  fileType?: string | null;
}

export interface AutoRunTarget {
  id: number;
  name: string;
  enabled: boolean;
  frequency: AutoRunFrequency;
  hour: number;
  weekday: number;
}

export interface RunCaseView {
  caseId: string;
  caseName: string;
  passed: boolean;
  error?: string | null;
  metrics: unknown;
}

export interface RunResultView {
  summary: unknown;
  cases: RunCaseView[];
}

export interface EvaluationStatsView {
  totalEvaluations?: number | null;
  scheduledEvaluations?: number | null;
  totalRuns?: number | null;
  passRate?: number | null;
  averageScore?: number | null;
  failedRuns?: number | null;
  recentRuns?: Array<{
    id: number | null;
    status: string | null;
    startedAt: unknown;
    summary: unknown;
  }> | null;
}
