/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  | T
  | {
      [P in keyof T]?: P extends " $fragmentName" | "__typename" ? T[P] : never;
    };
import { TypedDocumentNode as DocumentNode } from "@graphql-typed-document-node/core";
export type ApiRequestStatus =
  "awaiting_input" | "cancelled" | "completed" | "failed" | "running";

export type DecisionType = "choice" | "noul" | "score";

export type FileEntryKind = "file" | "folder";

export type FileType =
  "audio" | "image" | "other" | "plaintext" | "text" | "video";

export type QueuedTaskStatus =
  "awaiting_input" | "completed" | "failed" | "queued" | "running" | "waiting";

export type StandardRunStatus =
  "cancelled" | "completed" | "failed" | "running";

export type TaskType =
  "decision" | "input" | "textPrompt" | "tool" | "userDecision";

export type ToolOutputType = "foreach" | "normal";

export type TranscriberBackend = "faster_whisper" | "whisper_cpp";

export type UserDecisionOptionKind = "dynamic" | "static";

export type UserDecisionType = "dropdown" | "list" | "yesNo";

export type ApiEndpointsQueryVariables = Exact<{ [key: string]: never }>;

export type ApiEndpointsQuery = {
  apiEndpoints: Array<{
    id: string | null;
    name: string | null;
    description: string | null;
    slug: string | null;
    taskId: number | null;
    keyPrefix: string | null;
    keyLastFour: string | null;
    stateField: string | null;
    enabled: boolean | null;
    createdAt: unknown;
    updatedAt: unknown;
    task: { id: number | null; name: string | null } | null;
  }> | null;
};

export type ApiRequestsQueryVariables = Exact<{
  endpointId: string | number;
  limit?: number | null | undefined;
}>;

export type ApiRequestsQuery = {
  apiRequests: Array<{
    id: string | null;
    endpointId: string | null;
    runId: string | null;
    createdAt: unknown;
    status: ApiRequestStatus | null;
  }> | null;
};

export type CreateApiEndpointMutationVariables = Exact<{
  name: string;
  taskId: number;
  description?: string | null | undefined;
  stateField?: string | null | undefined;
  slug?: string | null | undefined;
}>;

export type CreateApiEndpointMutation = {
  createApiEndpoint: {
    apiKey: string | null;
    endpoint: {
      id: string | null;
      name: string | null;
      description: string | null;
      slug: string | null;
      taskId: number | null;
      keyPrefix: string | null;
      keyLastFour: string | null;
      stateField: string | null;
      enabled: boolean | null;
      createdAt: unknown;
      updatedAt: unknown;
      task: { id: number | null; name: string | null } | null;
    } | null;
  } | null;
};

export type UpdateApiEndpointMutationVariables = Exact<{
  id: string | number;
  name?: string | null | undefined;
  description?: string | null | undefined;
  taskId?: number | null | undefined;
  stateField?: string | null | undefined;
  enabled?: boolean | null | undefined;
  slug?: string | null | undefined;
}>;

export type UpdateApiEndpointMutation = {
  updateApiEndpoint: {
    id: string | null;
    name: string | null;
    description: string | null;
    slug: string | null;
    taskId: number | null;
    keyPrefix: string | null;
    keyLastFour: string | null;
    stateField: string | null;
    enabled: boolean | null;
    createdAt: unknown;
    updatedAt: unknown;
    task: { id: number | null; name: string | null } | null;
  } | null;
};

export type RotateApiEndpointKeyMutationVariables = Exact<{
  id: string | number;
}>;

export type RotateApiEndpointKeyMutation = {
  rotateApiEndpointKey: {
    apiKey: string | null;
    endpoint: {
      id: string | null;
      name: string | null;
      description: string | null;
      slug: string | null;
      taskId: number | null;
      keyPrefix: string | null;
      keyLastFour: string | null;
      stateField: string | null;
      enabled: boolean | null;
      createdAt: unknown;
      updatedAt: unknown;
      task: { id: number | null; name: string | null } | null;
    } | null;
  } | null;
};

export type DeleteApiEndpointMutationVariables = Exact<{
  id: string | number;
}>;

export type DeleteApiEndpointMutation = { deleteApiEndpoint: boolean | null };

export type StandardApiKeyQueryVariables = Exact<{ [key: string]: never }>;

export type StandardApiKeyQuery = {
  standardApiKey: {
    keyPrefix: string | null;
    keyLastFour: string | null;
    createdAt: unknown;
    updatedAt: unknown;
  } | null;
};

export type RotateStandardApiKeyMutationVariables = Exact<{
  [key: string]: never;
}>;

export type RotateStandardApiKeyMutation = {
  rotateStandardApiKey: {
    apiKey: string | null;
    standardApiKey: {
      keyPrefix: string | null;
      keyLastFour: string | null;
      createdAt: unknown;
      updatedAt: unknown;
    } | null;
  } | null;
};

export type CreateSystemOneChoiceDescisionMutationVariables = Exact<{
  decisionPremise: string;
  instruction: string;
  type: DecisionType;
  name: string;
  options?: Array<string> | string | null | undefined;
  optionDescriptions?: Array<string> | string | null | undefined;
}>;

export type CreateSystemOneChoiceDescisionMutation = {
  createDecision: {
    id: number | null;
    decisionPremise: string | null;
    instruction: string | null;
    name: string | null;
    optionDescriptions: Array<string> | null;
    options: Array<string> | null;
    type: string | null;
  } | null;
};

export type UpdateSystemOneChoiceDescisionMutationVariables = Exact<{
  id: number;
  decisionPremise?: string | null | undefined;
  instruction?: string | null | undefined;
  type?: DecisionType | null | undefined;
  name?: string | null | undefined;
  options?: Array<string> | string | null | undefined;
  optionDescriptions?: Array<string> | string | null | undefined;
}>;

export type UpdateSystemOneChoiceDescisionMutation = {
  updateDecision: {
    id: number | null;
    decisionPremise: string | null;
    instruction: string | null;
    name: string | null;
    optionDescriptions: Array<string> | null;
    options: Array<string> | null;
    type: string | null;
  } | null;
};

export type DeleteSystemOneChoiceDescisionMutationVariables = Exact<{
  id: number;
}>;

export type DeleteSystemOneChoiceDescisionMutation = {
  deleteDecision: string | null;
};

export type SystemOneChoiceQueryQueryVariables = Exact<{
  decisionPremise: string;
  instruction: string;
  type: DecisionType;
  state: string;
  options?: Array<string> | string | null | undefined;
  optionDescriptions?: Array<string> | string | null | undefined;
}>;

export type SystemOneChoiceQueryQuery = {
  systemOnePrompt: { answer: unknown; model: string | null } | null;
};

export type DecisionsQueryVariables = Exact<{ [key: string]: never }>;

export type DecisionsQuery = {
  decisions: Array<{
    type: string | null;
    name: string | null;
    instruction: string | null;
    id: number | null;
    decisionPremise: string | null;
  }> | null;
};

export type DecisionQueryVariables = Exact<{
  id: number;
}>;

export type DecisionQuery = {
  getDecision: {
    type: string | null;
    options: Array<string> | null;
    optionDescriptions: Array<string> | null;
    name: string | null;
    instruction: string | null;
    id: number | null;
    decisionPremise: string | null;
  } | null;
};

export type CreateEvaluationMutationVariables = Exact<{
  name: string;
  description?: string | null | undefined;
  targetKind: string;
  targetKey: string;
  targetName?: string | null | undefined;
  targetVersion?: number | null | undefined;
  state?: string | null | undefined;
  toolConfig?: unknown;
  fileIds?: Array<number> | number | null | undefined;
  todos?: unknown;
  expected?: unknown;
  generationModel?: string | null | undefined;
  decisionModel?: string | null | undefined;
  judgeModel?: string | null | undefined;
  passThreshold?: number | null | undefined;
  autoRunEnabled?: boolean | null | undefined;
  autoRunFrequency?: string | null | undefined;
  autoRunHour?: number | null | undefined;
  autoRunWeekday?: number | null | undefined;
}>;

export type CreateEvaluationMutation = {
  createEvaluation: {
    id: number | null;
    name: string | null;
    description: string | null;
    targetKind: string | null;
    targetKey: string | null;
    targetName: string | null;
    targetVersion: number | null;
    state: string | null;
    toolConfig: unknown;
    fileIds: Array<number> | null;
    todos: unknown;
    expected: unknown;
    generationModel: string | null;
    decisionModel: string | null;
    judgeModel: string | null;
    passThreshold: number | null;
    autoRunEnabled: boolean | null;
    autoRunFrequency: string | null;
    autoRunHour: number | null;
    autoRunWeekday: number | null;
    autoRunNextAt: unknown;
    lastRunId: number | null;
    lastRunAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    attachments: Array<{
      id: number | null;
      name: string | null;
      contentType: string | null;
      size: number | null;
      createdAt: unknown;
    }> | null;
    lastRun: {
      id: number | null;
      status: string | null;
      summary: unknown;
      finishedAt: unknown;
    } | null;
  } | null;
};

export type UpdateEvaluationMutationVariables = Exact<{
  id: number;
  name: string;
  description?: string | null | undefined;
  targetKind: string;
  targetKey: string;
  targetName?: string | null | undefined;
  targetVersion?: number | null | undefined;
  state?: string | null | undefined;
  toolConfig?: unknown;
  fileIds?: Array<number> | number | null | undefined;
  todos?: unknown;
  expected?: unknown;
  generationModel?: string | null | undefined;
  decisionModel?: string | null | undefined;
  judgeModel?: string | null | undefined;
  passThreshold?: number | null | undefined;
  autoRunEnabled?: boolean | null | undefined;
  autoRunFrequency?: string | null | undefined;
  autoRunHour?: number | null | undefined;
  autoRunWeekday?: number | null | undefined;
}>;

export type UpdateEvaluationMutation = {
  updateEvaluation: {
    id: number | null;
    name: string | null;
    description: string | null;
    targetKind: string | null;
    targetKey: string | null;
    targetName: string | null;
    targetVersion: number | null;
    state: string | null;
    toolConfig: unknown;
    fileIds: Array<number> | null;
    todos: unknown;
    expected: unknown;
    generationModel: string | null;
    decisionModel: string | null;
    judgeModel: string | null;
    passThreshold: number | null;
    autoRunEnabled: boolean | null;
    autoRunFrequency: string | null;
    autoRunHour: number | null;
    autoRunWeekday: number | null;
    autoRunNextAt: unknown;
    lastRunId: number | null;
    lastRunAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    attachments: Array<{
      id: number | null;
      name: string | null;
      contentType: string | null;
      size: number | null;
      createdAt: unknown;
    }> | null;
    lastRun: {
      id: number | null;
      status: string | null;
      summary: unknown;
      finishedAt: unknown;
    } | null;
  } | null;
};

export type DeleteEvaluationMutationVariables = Exact<{
  id: number;
}>;

export type DeleteEvaluationMutation = { deleteEvaluation: boolean | null };

export type CreateEvaluationAttachmentMutationVariables = Exact<{
  evaluationId: number;
  name: string;
  content: string;
  contentType?: string | null | undefined;
}>;

export type CreateEvaluationAttachmentMutation = {
  createEvaluationAttachment: {
    id: number | null;
    name: string | null;
    contentType: string | null;
    size: number | null;
    createdAt: unknown;
  } | null;
};

export type DeleteEvaluationAttachmentMutationVariables = Exact<{
  id: number;
}>;

export type DeleteEvaluationAttachmentMutation = {
  deleteEvaluationAttachment: boolean | null;
};

export type SetEvaluationAutoRunMutationVariables = Exact<{
  id: number;
  enabled: boolean;
  frequency?: string | null | undefined;
  hour?: number | null | undefined;
  weekday?: number | null | undefined;
}>;

export type SetEvaluationAutoRunMutation = {
  setEvaluationAutoRun: {
    id: number | null;
    name: string | null;
    description: string | null;
    targetKind: string | null;
    targetKey: string | null;
    targetName: string | null;
    targetVersion: number | null;
    state: string | null;
    toolConfig: unknown;
    fileIds: Array<number> | null;
    todos: unknown;
    expected: unknown;
    generationModel: string | null;
    decisionModel: string | null;
    judgeModel: string | null;
    passThreshold: number | null;
    autoRunEnabled: boolean | null;
    autoRunFrequency: string | null;
    autoRunHour: number | null;
    autoRunWeekday: number | null;
    autoRunNextAt: unknown;
    lastRunId: number | null;
    lastRunAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    attachments: Array<{
      id: number | null;
      name: string | null;
      contentType: string | null;
      size: number | null;
      createdAt: unknown;
    }> | null;
    lastRun: {
      id: number | null;
      status: string | null;
      summary: unknown;
      finishedAt: unknown;
    } | null;
  } | null;
};

export type RunEvaluationMutationVariables = Exact<{
  id: number;
  mode?: string | null | undefined;
}>;

export type RunEvaluationMutation = {
  runEvaluation: {
    id: number | null;
    evaluationId: number | null;
    dataset: string | null;
    targetKind: string | null;
    targetKey: string | null;
    targetVersion: number | null;
    generationModel: string | null;
    judgeModel: string | null;
    metricProvider: string | null;
    status: string | null;
    summary: unknown;
    error: string | null;
    startedAt: unknown;
    finishedAt: unknown;
    cases: Array<{
      id: number | null;
      runId: number | null;
      caseId: string | null;
      caseName: string | null;
      passed: boolean | null;
      metrics: unknown;
      actual: unknown;
      expected: unknown;
      error: string | null;
      latencyMs: number | null;
    }> | null;
  } | null;
};

export type RunAllEvaluationsMutationVariables = Exact<{
  mode?: string | null | undefined;
}>;

export type RunAllEvaluationsMutation = {
  runAllEvaluations: {
    errors: Array<string> | null;
    runs: Array<{
      id: number | null;
      evaluationId: number | null;
      dataset: string | null;
      targetKind: string | null;
      targetKey: string | null;
      targetVersion: number | null;
      generationModel: string | null;
      judgeModel: string | null;
      metricProvider: string | null;
      status: string | null;
      summary: unknown;
      error: string | null;
      startedAt: unknown;
      finishedAt: unknown;
      cases: Array<{
        id: number | null;
        runId: number | null;
        caseId: string | null;
        caseName: string | null;
        passed: boolean | null;
        metrics: unknown;
        actual: unknown;
        expected: unknown;
        error: string | null;
        latencyMs: number | null;
      }> | null;
    }> | null;
  } | null;
};

export type BuildSubflowFromDescriptionMutationVariables = Exact<{
  description: string;
  exampleInput?: string | null | undefined;
  generationModel?: string | null | undefined;
  decisionModel?: string | null | undefined;
  judgeModel?: string | null | undefined;
  passThreshold?: number | null | undefined;
}>;

export type BuildSubflowFromDescriptionMutation = {
  buildSubflowFromDescription: {
    name: string | null;
    key: string | null;
    description: string | null;
    definition: unknown;
    preview: unknown;
    testInput: string | null;
    expected: unknown;
    passed: boolean | null;
    score: number | null;
    output: string | null;
    toolCalls: Array<string> | null;
    steps: unknown;
    metrics: unknown;
    warnings: Array<string> | null;
    error: string | null;
    generationModel: string | null;
    decisionModel: string | null;
    judgeModel: string | null;
    attempt: number | null;
  } | null;
};

export type StartSubflowBuildMutationVariables = Exact<{
  description: string;
  exampleInput?: string | null | undefined;
  generationModel?: string | null | undefined;
  decisionModel?: string | null | undefined;
  judgeModel?: string | null | undefined;
  passThreshold?: number | null | undefined;
}>;

export type StartSubflowBuildMutation = {
  startSubflowBuild: {
    id: string | null;
    status: string | null;
    attemptsUsed: number | null;
    maxAttempts: number | null;
    error: string | null;
    createdAt: unknown;
    result: {
      name: string | null;
      key: string | null;
      description: string | null;
      definition: unknown;
      preview: unknown;
      testInput: string | null;
      expected: unknown;
      passed: boolean | null;
      score: number | null;
      output: string | null;
      toolCalls: Array<string> | null;
      steps: unknown;
      metrics: unknown;
      warnings: Array<string> | null;
      error: string | null;
      generationModel: string | null;
      decisionModel: string | null;
      judgeModel: string | null;
      attempt: number | null;
    } | null;
    history: Array<{
      attempt: number | null;
      createdAt: string | null;
      model: string | null;
      thinking: string | null;
      passed: boolean | null;
      score: number | null;
      validationErrors: Array<string> | null;
      toolCalls: Array<string> | null;
      metrics: unknown;
      error: string | null;
      feedback: string | null;
      definition: unknown;
      preview: unknown;
      testInput: string | null;
      expected: unknown;
    }> | null;
  } | null;
};

export type ContinueSubflowBuildMutationVariables = Exact<{
  jobId: string;
  extraAttempts?: number | null | undefined;
}>;

export type ContinueSubflowBuildMutation = {
  continueSubflowBuild: {
    id: string | null;
    status: string | null;
    attemptsUsed: number | null;
    maxAttempts: number | null;
    error: string | null;
    createdAt: unknown;
    result: {
      name: string | null;
      key: string | null;
      description: string | null;
      definition: unknown;
      preview: unknown;
      testInput: string | null;
      expected: unknown;
      passed: boolean | null;
      score: number | null;
      output: string | null;
      toolCalls: Array<string> | null;
      steps: unknown;
      metrics: unknown;
      warnings: Array<string> | null;
      error: string | null;
      generationModel: string | null;
      decisionModel: string | null;
      judgeModel: string | null;
      attempt: number | null;
    } | null;
    history: Array<{
      attempt: number | null;
      createdAt: string | null;
      model: string | null;
      thinking: string | null;
      passed: boolean | null;
      score: number | null;
      validationErrors: Array<string> | null;
      toolCalls: Array<string> | null;
      metrics: unknown;
      error: string | null;
      feedback: string | null;
      definition: unknown;
      preview: unknown;
      testInput: string | null;
      expected: unknown;
    }> | null;
  } | null;
};

export type SaveGeneratedSubflowMutationVariables = Exact<{
  name: string;
  key?: string | null | undefined;
  description?: string | null | undefined;
  definition: unknown;
}>;

export type SaveGeneratedSubflowMutation = {
  saveGeneratedSubflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
    inputMappings: unknown;
    outputMappings: unknown;
    maxDepth: number | null;
    sourceKey: string | null;
    customized: boolean | null;
    createdAt: unknown;
    updatedAt: unknown;
  } | null;
};

export type EvaluationFieldsFragment = {
  id: number | null;
  name: string | null;
  description: string | null;
  targetKind: string | null;
  targetKey: string | null;
  targetName: string | null;
  targetVersion: number | null;
  state: string | null;
  toolConfig: unknown;
  fileIds: Array<number> | null;
  todos: unknown;
  expected: unknown;
  generationModel: string | null;
  decisionModel: string | null;
  judgeModel: string | null;
  passThreshold: number | null;
  autoRunEnabled: boolean | null;
  autoRunFrequency: string | null;
  autoRunHour: number | null;
  autoRunWeekday: number | null;
  autoRunNextAt: unknown;
  lastRunId: number | null;
  lastRunAt: unknown;
  createdAt: unknown;
  updatedAt: unknown;
  attachments: Array<{
    id: number | null;
    name: string | null;
    contentType: string | null;
    size: number | null;
    createdAt: unknown;
  }> | null;
  lastRun: {
    id: number | null;
    status: string | null;
    summary: unknown;
    finishedAt: unknown;
  } | null;
};

export type EvaluationRunFieldsFragment = {
  id: number | null;
  evaluationId: number | null;
  dataset: string | null;
  targetKind: string | null;
  targetKey: string | null;
  targetVersion: number | null;
  generationModel: string | null;
  judgeModel: string | null;
  metricProvider: string | null;
  status: string | null;
  summary: unknown;
  error: string | null;
  startedAt: unknown;
  finishedAt: unknown;
  cases: Array<{
    id: number | null;
    runId: number | null;
    caseId: string | null;
    caseName: string | null;
    passed: boolean | null;
    metrics: unknown;
    actual: unknown;
    expected: unknown;
    error: string | null;
    latencyMs: number | null;
  }> | null;
};

export type GetEvaluationsQueryVariables = Exact<{ [key: string]: never }>;

export type GetEvaluationsQuery = {
  evaluations: Array<{
    id: number | null;
    name: string | null;
    description: string | null;
    targetKind: string | null;
    targetKey: string | null;
    targetName: string | null;
    targetVersion: number | null;
    state: string | null;
    toolConfig: unknown;
    fileIds: Array<number> | null;
    todos: unknown;
    expected: unknown;
    generationModel: string | null;
    decisionModel: string | null;
    judgeModel: string | null;
    passThreshold: number | null;
    autoRunEnabled: boolean | null;
    autoRunFrequency: string | null;
    autoRunHour: number | null;
    autoRunWeekday: number | null;
    autoRunNextAt: unknown;
    lastRunId: number | null;
    lastRunAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    attachments: Array<{
      id: number | null;
      name: string | null;
      contentType: string | null;
      size: number | null;
      createdAt: unknown;
    }> | null;
    lastRun: {
      id: number | null;
      status: string | null;
      summary: unknown;
      finishedAt: unknown;
    } | null;
  }> | null;
};

export type GetEvaluationTargetsQueryVariables = Exact<{
  [key: string]: never;
}>;

export type GetEvaluationTargetsQuery = {
  evaluationTargets: Array<{
    targetKind: string | null;
    key: string | null;
    name: string | null;
    description: string | null;
    targetVersion: number | null;
    options: Array<string> | null;
  }> | null;
};

export type GetEvaluationFilesQueryVariables = Exact<{ [key: string]: never }>;

export type GetEvaluationFilesQuery = {
  evaluationFiles: Array<{
    id: number | null;
    name: string | null;
    path: string | null;
    fileType: string | null;
  }> | null;
};

export type GetEvaluationStatsQueryVariables = Exact<{ [key: string]: never }>;

export type GetEvaluationStatsQuery = {
  evaluationStats: {
    totalEvaluations: number | null;
    scheduledEvaluations: number | null;
    totalRuns: number | null;
    completedRuns: number | null;
    failedRuns: number | null;
    passRate: number | null;
    averageScore: number | null;
    lastRunAt: unknown;
    recentRuns: Array<{
      id: number | null;
      evaluationId: number | null;
      status: string | null;
      summary: unknown;
      error: string | null;
      startedAt: unknown;
      finishedAt: unknown;
    }> | null;
  } | null;
};

export type GetEvaluationRunsQueryVariables = Exact<{
  evaluationId: number;
  limit?: number | null | undefined;
}>;

export type GetEvaluationRunsQuery = {
  evaluationRuns: Array<{
    id: number | null;
    evaluationId: number | null;
    dataset: string | null;
    targetKind: string | null;
    targetKey: string | null;
    targetVersion: number | null;
    generationModel: string | null;
    judgeModel: string | null;
    metricProvider: string | null;
    status: string | null;
    summary: unknown;
    error: string | null;
    startedAt: unknown;
    finishedAt: unknown;
    cases: Array<{
      id: number | null;
      runId: number | null;
      caseId: string | null;
      caseName: string | null;
      passed: boolean | null;
      metrics: unknown;
      actual: unknown;
      expected: unknown;
      error: string | null;
      latencyMs: number | null;
    }> | null;
  }> | null;
};

export type SubflowBuildEventSubscriptionVariables = Exact<{
  jobId: string;
}>;

export type SubflowBuildEventSubscription = {
  subflowBuildEvent: {
    jobId: string | null;
    sequence: number | null;
    kind: string | null;
    message: string | null;
    attempt: number | null;
    maxAttempts: number | null;
    thinking: string | null;
    detail: unknown;
    createdAt: unknown;
    result: {
      name: string | null;
      key: string | null;
      description: string | null;
      definition: unknown;
      preview: unknown;
      testInput: string | null;
      expected: unknown;
      passed: boolean | null;
      score: number | null;
      output: string | null;
      toolCalls: Array<string> | null;
      steps: unknown;
      metrics: unknown;
      warnings: Array<string> | null;
      error: string | null;
      generationModel: string | null;
      decisionModel: string | null;
      judgeModel: string | null;
      attempt: number | null;
    } | null;
  } | null;
};

export type CreateFileEntryMutationVariables = Exact<{
  kind: FileEntryKind;
  parentId?: number | null | undefined;
  name: string;
  description?: string | null | undefined;
  content?: string | null | undefined;
  private?: boolean | null | undefined;
  readOnly?: boolean | null | undefined;
  root?: boolean | null | undefined;
}>;

export type CreateFileEntryMutation = {
  createFileEntry: {
    id: number | null;
    parentId: number | null;
    kind: FileEntryKind | null;
    name: string | null;
    description: string | null;
    path: string | null;
    ownerId: number | null;
    private: boolean | null;
    readOnly: boolean | null;
    root: boolean | null;
    fileType: FileType | null;
    mimeType: string | null;
    size: number | null;
    contentHash: string | null;
    lastEditedAt: unknown;
    filesystemModifiedAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    deletedAt: unknown;
  } | null;
};

export type UpdateFileEntryMutationVariables = Exact<{
  id: number;
  name?: string | null | undefined;
  description?: string | null | undefined;
  parentId?: number | null | undefined;
  private?: boolean | null | undefined;
  readOnly?: boolean | null | undefined;
  root?: boolean | null | undefined;
}>;

export type UpdateFileEntryMutation = {
  updateFileEntry: {
    id: number | null;
    parentId: number | null;
    kind: FileEntryKind | null;
    name: string | null;
    description: string | null;
    path: string | null;
    ownerId: number | null;
    private: boolean | null;
    readOnly: boolean | null;
    root: boolean | null;
    fileType: FileType | null;
    mimeType: string | null;
    size: number | null;
    contentHash: string | null;
    lastEditedAt: unknown;
    filesystemModifiedAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    deletedAt: unknown;
  } | null;
};

export type MoveFileEntriesMutationVariables = Exact<{
  ids: Array<number> | number;
  parentId?: number | null | undefined;
}>;

export type MoveFileEntriesMutation = {
  moveFileEntries: {
    destination: {
      id: number | null;
      parentId: number | null;
      kind: FileEntryKind | null;
      name: string | null;
      description: string | null;
      path: string | null;
      ownerId: number | null;
      private: boolean | null;
      readOnly: boolean | null;
      root: boolean | null;
      fileType: FileType | null;
      mimeType: string | null;
      size: number | null;
      contentHash: string | null;
      lastEditedAt: unknown;
      filesystemModifiedAt: unknown;
      createdAt: unknown;
      updatedAt: unknown;
      deletedAt: unknown;
    } | null;
    moved: Array<{
      id: number | null;
      parentId: number | null;
      kind: FileEntryKind | null;
      name: string | null;
      description: string | null;
      path: string | null;
      ownerId: number | null;
      private: boolean | null;
      readOnly: boolean | null;
      root: boolean | null;
      fileType: FileType | null;
      mimeType: string | null;
      size: number | null;
      contentHash: string | null;
      lastEditedAt: unknown;
      filesystemModifiedAt: unknown;
      createdAt: unknown;
      updatedAt: unknown;
      deletedAt: unknown;
    }> | null;
    unchanged: Array<{
      id: number | null;
      parentId: number | null;
      kind: FileEntryKind | null;
      name: string | null;
      description: string | null;
      path: string | null;
      ownerId: number | null;
      private: boolean | null;
      readOnly: boolean | null;
      root: boolean | null;
      fileType: FileType | null;
      mimeType: string | null;
      size: number | null;
      contentHash: string | null;
      lastEditedAt: unknown;
      filesystemModifiedAt: unknown;
      createdAt: unknown;
      updatedAt: unknown;
      deletedAt: unknown;
    }> | null;
    failed: Array<{
      id: number | null;
      path: string | null;
      message: string | null;
    }> | null;
  } | null;
};

export type DeleteFileEntryMutationVariables = Exact<{
  id: number;
  recursive?: boolean | null | undefined;
}>;

export type DeleteFileEntryMutation = { deleteFileEntry: string | null };

export type WriteFileTextMutationVariables = Exact<{
  id: number;
  content: string;
}>;

export type WriteFileTextMutation = {
  writeFileText: {
    id: number | null;
    parentId: number | null;
    kind: FileEntryKind | null;
    name: string | null;
    description: string | null;
    path: string | null;
    ownerId: number | null;
    private: boolean | null;
    readOnly: boolean | null;
    root: boolean | null;
    fileType: FileType | null;
    mimeType: string | null;
    size: number | null;
    contentHash: string | null;
    lastEditedAt: unknown;
    filesystemModifiedAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    deletedAt: unknown;
  } | null;
};

export type UploadFilesMutationVariables = Exact<{
  files: Array<File> | File;
  parentId?: number | null | undefined;
}>;

export type UploadFilesMutation = {
  uploadFiles: Array<{
    id: number | null;
    parentId: number | null;
    kind: FileEntryKind | null;
    name: string | null;
    description: string | null;
    path: string | null;
    ownerId: number | null;
    private: boolean | null;
    readOnly: boolean | null;
    root: boolean | null;
    fileType: FileType | null;
    mimeType: string | null;
    size: number | null;
    contentHash: string | null;
    lastEditedAt: unknown;
    filesystemModifiedAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    deletedAt: unknown;
  }> | null;
};

export type IndexFileTreeMutationVariables = Exact<{
  path?: string | null | undefined;
  apply?: boolean | null | undefined;
}>;

export type IndexFileTreeMutation = { indexFileTree: unknown };

export type FileEntryFieldsFragment = {
  id: number | null;
  parentId: number | null;
  kind: FileEntryKind | null;
  name: string | null;
  description: string | null;
  path: string | null;
  ownerId: number | null;
  private: boolean | null;
  readOnly: boolean | null;
  root: boolean | null;
  fileType: FileType | null;
  mimeType: string | null;
  size: number | null;
  contentHash: string | null;
  lastEditedAt: unknown;
  filesystemModifiedAt: unknown;
  createdAt: unknown;
  updatedAt: unknown;
  deletedAt: unknown;
};

export type GetFileEntriesQueryVariables = Exact<{
  parentId?: number | null | undefined;
  includeDeleted?: boolean | null | undefined;
}>;

export type GetFileEntriesQuery = {
  fileEntries: Array<{
    id: number | null;
    parentId: number | null;
    kind: FileEntryKind | null;
    name: string | null;
    description: string | null;
    path: string | null;
    ownerId: number | null;
    private: boolean | null;
    readOnly: boolean | null;
    root: boolean | null;
    fileType: FileType | null;
    mimeType: string | null;
    size: number | null;
    contentHash: string | null;
    lastEditedAt: unknown;
    filesystemModifiedAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    deletedAt: unknown;
  }> | null;
};

export type GetFileEntryQueryVariables = Exact<{
  id: number;
}>;

export type GetFileEntryQuery = {
  getFileEntry: {
    id: number | null;
    parentId: number | null;
    kind: FileEntryKind | null;
    name: string | null;
    description: string | null;
    path: string | null;
    ownerId: number | null;
    private: boolean | null;
    readOnly: boolean | null;
    root: boolean | null;
    fileType: FileType | null;
    mimeType: string | null;
    size: number | null;
    contentHash: string | null;
    lastEditedAt: unknown;
    filesystemModifiedAt: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    deletedAt: unknown;
  } | null;
};

export type GetFileTextQueryVariables = Exact<{
  id: number;
  maxBytes?: number | null | undefined;
}>;

export type GetFileTextQuery = { getFileText: string | null };

export type CreateFileViewTokenQueryVariables = Exact<{
  id: number;
}>;

export type CreateFileViewTokenQuery = {
  createFileViewToken: { url: string | null; expiresAt: unknown } | null;
};

export type FileEntryEventSubscriptionVariables = Exact<{
  [key: string]: never;
}>;

export type FileEntryEventSubscription = {
  fileEntryEvent: {
    type: string | null;
    id: number | null;
    parentId: number | null;
    path: string | null;
    at: string | null;
  } | null;
};

export type UpdateModelDescriptionMutationVariables = Exact<{
  name: string;
  description: string;
}>;

export type UpdateModelDescriptionMutation = {
  updateModel: {
    size: unknown;
    name: string | null;
    description: string | null;
    model: string | null;
    capabilities: Array<string> | null;
    pulled: boolean | null;
  } | null;
};

export type CreateModelDescriptionMutationVariables = Exact<{
  name: string;
  description?: string | null | undefined;
}>;

export type CreateModelDescriptionMutation = {
  createModel: {
    size: unknown;
    name: string | null;
    description: string | null;
    model: string | null;
    capabilities: Array<string> | null;
    pulled: boolean | null;
  } | null;
};

export type GetModelsQueryVariables = Exact<{ [key: string]: never }>;

export type GetModelsQuery = {
  models: Array<{
    size: unknown;
    name: string | null;
    description: string | null;
    model: string | null;
    capabilities: Array<string> | null;
    pulled: boolean | null;
  }> | null;
};

export type GetInstalledModelsQueryVariables = Exact<{ [key: string]: never }>;

export type GetInstalledModelsQuery = {
  installedModels: Array<{
    name: string | null;
    description: string | null;
    pulled: boolean | null;
  }> | null;
};

export type PullModelSubscriptionVariables = Exact<{
  name: string;
}>;

export type PullModelSubscription = {
  installModel: {
    completed: unknown;
    digest: string | null;
    status: string | null;
    total: unknown;
  } | null;
};

export type UpdateAppSettingsMutationVariables = Exact<{
  ollamaBaseUrl?: string | null | undefined;
  transcriberBackend?: TranscriberBackend | null | undefined;
  whisperApiUrl?: string | null | undefined;
  whisperModel?: string | null | undefined;
  maxParallelTasks?: number | null | undefined;
  ollamaKeepAlive?: string | null | undefined;
  preloadModels?: boolean | null | undefined;
  warmModelsOnStartup?: boolean | null | undefined;
  defaultTaskId?: number | null | undefined;
  defaultModelName?: string | null | undefined;
  defaultDecisionModelName?: string | null | undefined;
  defaultVisionModelName?: string | null | undefined;
  defaultOcrModelName?: string | null | undefined;
}>;

export type UpdateAppSettingsMutation = {
  updateAppSettings: {
    ollamaBaseUrl: string | null;
    transcriberBackend: TranscriberBackend | null;
    whisperApiUrl: string | null;
    whisperModel: string | null;
    maxParallelTasks: number | null;
    ollamaKeepAlive: string | null;
    preloadModels: boolean | null;
    warmModelsOnStartup: boolean | null;
    defaultTaskId: number | null;
    defaultModelName: string | null;
    defaultDecisionModelName: string | null;
    defaultVisionModelName: string | null;
    defaultOcrModelName: string | null;
    updatedAt: unknown;
  } | null;
};

export type AppSettingsQueryVariables = Exact<{ [key: string]: never }>;

export type AppSettingsQuery = {
  appSettings: {
    ollamaBaseUrl: string | null;
    transcriberBackend: TranscriberBackend | null;
    whisperApiUrl: string | null;
    whisperModel: string | null;
    maxParallelTasks: number | null;
    ollamaKeepAlive: string | null;
    preloadModels: boolean | null;
    warmModelsOnStartup: boolean | null;
    defaultTaskId: number | null;
    defaultModelName: string | null;
    defaultDecisionModelName: string | null;
    defaultVisionModelName: string | null;
    defaultOcrModelName: string | null;
    updatedAt: unknown;
  } | null;
};

export type SyncStandardFlowsMutationVariables = Exact<{
  [key: string]: never;
}>;

export type SyncStandardFlowsMutation = {
  syncStandardFlows: {
    added: number | null;
    updated: number | null;
    skippedCustomized: number | null;
    upToDate: number | null;
    conflicts: Array<string> | null;
  } | null;
};

export type ResetSubflowToStandardMutationVariables = Exact<{
  subflowId: number;
  version?: number | null | undefined;
}>;

export type ResetSubflowToStandardMutation = {
  resetSubflowToStandard: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
    inputMappings: unknown;
    outputMappings: unknown;
    maxDepth: number | null;
    sourceKey: string | null;
    sourceVersion: number | null;
    customized: boolean | null;
    dismissedVersion: number | null;
  } | null;
};

export type KeepMyStandardFlowMutationVariables = Exact<{
  subflowId: number;
  version?: number | null | undefined;
}>;

export type KeepMyStandardFlowMutation = {
  keepMyStandardFlow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    sourceKey: string | null;
    sourceVersion: number | null;
    customized: boolean | null;
    dismissedVersion: number | null;
  } | null;
};

export type RestoreStandardFlowMutationVariables = Exact<{
  sourceKey: string;
}>;

export type RestoreStandardFlowMutation = {
  restoreStandardFlow: {
    added: number | null;
    updated: number | null;
    skippedCustomized: number | null;
    upToDate: number | null;
    conflicts: Array<string> | null;
  } | null;
};

export type PublishStandardFlowFromSubflowMutationVariables = Exact<{
  subflowId: number;
  key?: string | null | undefined;
  name?: string | null | undefined;
  description?: string | null | undefined;
  notes?: string | null | undefined;
  applyToUsers?: boolean | null | undefined;
}>;

export type PublishStandardFlowFromSubflowMutation = {
  publishStandardFlowFromSubflow: {
    created: boolean | null;
    filePath: string | null;
    fileWarning: string | null;
    applied: unknown;
    flow: {
      key: string | null;
      name: string | null;
      versionCount: number | null;
      latestVersion: {
        id: number | null;
        version: number | null;
        contentHash: string | null;
      };
    };
    version: {
      id: number | null;
      version: number | null;
      contentHash: string | null;
    };
  } | null;
};

export type PublishStandardFlowVersionMutationVariables = Exact<{
  key: string;
  name?: string | null | undefined;
  description?: string | null | undefined;
  kind?: string | null | undefined;
  definition: unknown;
  inputMappings?: unknown;
  outputMappings?: unknown;
  maxDepth?: number | null | undefined;
  notes?: string | null | undefined;
  applyToUsers?: boolean | null | undefined;
}>;

export type PublishStandardFlowVersionMutation = {
  publishStandardFlowVersion: {
    created: boolean | null;
    applied: unknown;
    flow: {
      key: string | null;
      name: string | null;
      versionCount: number | null;
      latestVersion: {
        id: number | null;
        version: number | null;
        contentHash: string | null;
      };
    };
    version: {
      id: number | null;
      version: number | null;
      contentHash: string | null;
    };
  } | null;
};

export type StandardFlowUpdatesQueryVariables = Exact<{ [key: string]: never }>;

export type StandardFlowUpdatesQuery = {
  standardFlowUpdates: Array<{
    subflowId: number | null;
    sourceKey: string | null;
    name: string | null;
    currentVersion: number | null;
    availableVersion: number | null;
    customized: boolean | null;
    dismissed: boolean | null;
    needsReview: boolean | null;
  }> | null;
};

export type StandardFlowReviewQueryVariables = Exact<{
  subflowId: number;
  version?: number | null | undefined;
}>;

export type StandardFlowReviewQuery = {
  standardFlowReview: {
    subflowId: number | null;
    sourceKey: string | null;
    name: string | null;
    currentVersion: number | null;
    targetVersion: number | null;
    customized: boolean | null;
    changes: unknown;
    currentContent: unknown;
    standardContent: unknown;
  } | null;
};

export type StandardFlowsQueryVariables = Exact<{ [key: string]: never }>;

export type StandardFlowsQuery = {
  standardFlows: Array<{
    key: string | null;
    name: string | null;
    description: string | null;
    kind: string | null;
    versionCount: number | null;
    updatedAt: unknown;
    latestVersion: {
      id: number | null;
      version: number | null;
      name: string | null;
      contentHash: string | null;
      notes: string | null;
      publishedAt: unknown;
    };
  }> | null;
};

export type StandardFlowVersionsQueryVariables = Exact<{
  key: string;
}>;

export type StandardFlowVersionsQuery = {
  standardFlowVersions: Array<{
    id: number | null;
    version: number | null;
    name: string | null;
    contentHash: string | null;
    notes: string | null;
    publishedAt: unknown;
  }> | null;
};

export type CreateSubflowMutationVariables = Exact<{
  key: string;
  name: string;
  definition: unknown;
  inputMappings?: unknown;
  outputMappings?: unknown;
  maxDepth?: number | null | undefined;
}>;

export type CreateSubflowMutation = {
  createSubflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
    inputMappings: unknown;
    outputMappings: unknown;
    maxDepth: number | null;
  } | null;
};

export type UpdateSubflowMutationVariables = Exact<{
  id: number;
  name?: string | null | undefined;
  definition?: unknown;
  inputMappings?: unknown;
  outputMappings?: unknown;
  maxDepth?: number | null | undefined;
  key?: string | null | undefined;
}>;

export type UpdateSubflowMutation = {
  updateSubflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
    inputMappings: unknown;
    outputMappings: unknown;
    maxDepth: number | null;
  } | null;
};

export type DeleteSubflowMutationVariables = Exact<{
  id: number;
}>;

export type DeleteSubflowMutation = { deleteSubflow: string | null };

export type DissolveSubflowMutationVariables = Exact<{
  id: number;
}>;

export type DissolveSubflowMutation = { dissolveSubflow: string | null };

export type CloneSubflowMutationVariables = Exact<{
  id: number;
}>;

export type CloneSubflowMutation = {
  cloneSubflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
  } | null;
};

export type ExportSubflowMutationVariables = Exact<{
  id: number;
}>;

export type ExportSubflowMutation = { exportSubflow: unknown };

export type ImportSubflowMutationVariables = Exact<{
  file: unknown;
}>;

export type ImportSubflowMutation = {
  importSubflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
  } | null;
};

export type CreateSubflowInstanceMutationVariables = Exact<{
  subflowId: number;
  name?: string | null | undefined;
  positionX?: number | null | undefined;
  positionY?: number | null | undefined;
}>;

export type CreateSubflowInstanceMutation = {
  createSubflowInstance: {
    id: number | null;
    subflowId: number | null;
    name: string | null;
    positionX: number | null;
    positionY: number | null;
    entryTaskId: number | null;
    entryTemplateTaskId: number | null;
    exits: unknown;
  } | null;
};

export type CreateStandardSubflowInstanceMutationVariables = Exact<{
  sourceKey: string;
  name?: string | null | undefined;
  positionX?: number | null | undefined;
  positionY?: number | null | undefined;
}>;

export type CreateStandardSubflowInstanceMutation = {
  createStandardSubflowInstance: {
    id: number | null;
    subflowId: number | null;
    name: string | null;
    positionX: number | null;
    positionY: number | null;
    entryTaskId: number | null;
    entryTemplateTaskId: number | null;
    exits: unknown;
  } | null;
};

export type DeleteSubflowInstanceMutationVariables = Exact<{
  id: number;
}>;

export type DeleteSubflowInstanceMutation = {
  deleteSubflowInstance: string | null;
};

export type UpdateSubflowInstanceMutationVariables = Exact<{
  id: number;
  name?: string | null | undefined;
  positionX?: number | null | undefined;
  positionY?: number | null | undefined;
}>;

export type UpdateSubflowInstanceMutation = {
  updateSubflowInstance: {
    id: number | null;
    name: string | null;
    positionX: number | null;
    positionY: number | null;
  } | null;
};

export type ForkSubflowMutationVariables = Exact<{
  id: number;
  name?: string | null | undefined;
}>;

export type ForkSubflowMutation = {
  forkSubflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
  } | null;
};

export type GetSubflowsQueryVariables = Exact<{ [key: string]: never }>;

export type GetSubflowsQuery = {
  subflows: Array<{
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
    inputMappings: unknown;
    outputMappings: unknown;
    maxDepth: number | null;
    sourceKey: string | null;
    customized: boolean | null;
    createdAt: unknown;
    updatedAt: unknown;
  }> | null;
};

export type GetSubflowQueryVariables = Exact<{
  id: number;
}>;

export type GetSubflowQuery = {
  subflow: {
    id: number | null;
    name: string | null;
    key: string | null;
    version: number | null;
    definition: unknown;
    inputMappings: unknown;
    outputMappings: unknown;
    maxDepth: number | null;
    createdAt: unknown;
    updatedAt: unknown;
  } | null;
};

export type SubflowDefinitionQueryVariables = Exact<{
  id: number;
}>;

export type SubflowDefinitionQuery = { subflowDefinition: unknown };

export type GetSubflowInstancesQueryVariables = Exact<{ [key: string]: never }>;

export type GetSubflowInstancesQuery = {
  subflowInstances: Array<{
    id: number | null;
    subflowId: number | null;
    name: string | null;
    positionX: number | null;
    positionY: number | null;
    entryTaskId: number | null;
    entryTemplateTaskId: number | null;
    exits: unknown;
    createdAt: unknown;
    updatedAt: unknown;
  }> | null;
};

export type CreateTaskMutationVariables = Exact<{
  name: string;
  type: TaskType;
  decisionId?: number | null | undefined;
  fallbackTaskId?: number | null | undefined;
  toolKey?: string | null | undefined;
  toolConfig?: unknown;
  toolOutputType?: ToolOutputType | null | undefined;
  onTrueTaskId?: number | null | undefined;
  onFalseTaskId?: number | null | undefined;
  joinTaskId?: number | null | undefined;
  model?: string | null | undefined;
  decisionModel?: string | null | undefined;
  decisionStateConfig?: unknown;
  forceUserDecideIfNoMatch?: boolean | null | undefined;
  userDecisionType?: UserDecisionType | null | undefined;
  userDecisionConfig?: unknown;
  canRunInParallel?: boolean | null | undefined;
  prioritize?: boolean | null | undefined;
}>;

export type CreateTaskMutation = {
  createTask: {
    id: number | null;
    name: string | null;
    type: string | null;
    toolKey: string | null;
    toolConfig: unknown;
    toolOutputType: ToolOutputType | null;
    onTrueTaskId: number | null;
    onFalseTaskId: number | null;
    joinTaskId: number | null;
    model: string | null;
    decisionModel: string | null;
    decisionStateConfig: unknown;
    forceUserDecideIfNoMatch: boolean | null;
    userDecisionType: UserDecisionType | null;
    userDecisionConfig: unknown;
    canRunInParallel: boolean | null;
    prioritize: boolean | null;
    userDecisionOptions: Array<{
      id: number | null;
      taskId: number | null;
      kind: UserDecisionOptionKind | null;
      label: string | null;
      description: string | null;
      value: string | null;
      selector: unknown;
      labelPath: string | null;
      descriptionPath: string | null;
      valuePath: string | null;
      resultTaskId: number | null;
      appendState: boolean | null;
      sortOrder: number | null;
    }> | null;
    tool: {
      key: string | null;
      name: string | null;
      description: string | null;
      usesModel: boolean | null;
      outputTypes: Array<string> | null;
      foreachOutputDescription: string | null;
    } | null;
    decision: {
      id: number | null;
      options: Array<string> | null;
      type: string | null;
    } | null;
  } | null;
};

export type UpdateTaskMutationVariables = Exact<{
  id: number;
  name?: string | null | undefined;
  type?: TaskType | null | undefined;
  decisionId?: number | null | undefined;
  fallbackTaskId?: number | null | undefined;
  toolKey?: string | null | undefined;
  toolConfig?: unknown;
  toolOutputType?: ToolOutputType | null | undefined;
  onTrueTaskId?: number | null | undefined;
  onFalseTaskId?: number | null | undefined;
  joinTaskId?: number | null | undefined;
  model?: string | null | undefined;
  decisionModel?: string | null | undefined;
  decisionStateConfig?: unknown;
  forceUserDecideIfNoMatch?: boolean | null | undefined;
  userDecisionType?: UserDecisionType | null | undefined;
  userDecisionConfig?: unknown;
  canRunInParallel?: boolean | null | undefined;
  prioritize?: boolean | null | undefined;
}>;

export type UpdateTaskMutation = {
  updateTask: {
    id: number | null;
    name: string | null;
    type: string | null;
    toolKey: string | null;
    toolConfig: unknown;
    toolOutputType: ToolOutputType | null;
    onTrueTaskId: number | null;
    onFalseTaskId: number | null;
    joinTaskId: number | null;
    model: string | null;
    decisionModel: string | null;
    decisionStateConfig: unknown;
    forceUserDecideIfNoMatch: boolean | null;
    userDecisionType: UserDecisionType | null;
    userDecisionConfig: unknown;
    canRunInParallel: boolean | null;
    prioritize: boolean | null;
    userDecisionOptions: Array<{
      id: number | null;
      taskId: number | null;
      kind: UserDecisionOptionKind | null;
      label: string | null;
      description: string | null;
      value: string | null;
      selector: unknown;
      labelPath: string | null;
      descriptionPath: string | null;
      valuePath: string | null;
      resultTaskId: number | null;
      appendState: boolean | null;
      sortOrder: number | null;
    }> | null;
    tool: {
      key: string | null;
      name: string | null;
      description: string | null;
      usesModel: boolean | null;
      outputTypes: Array<string> | null;
      foreachOutputDescription: string | null;
    } | null;
    decision: {
      id: number | null;
      options: Array<string> | null;
      type: string | null;
    } | null;
  } | null;
};

export type DeleteTaskMutationVariables = Exact<{
  id: number;
}>;

export type DeleteTaskMutation = { deleteTask: string | null };

export type CreateTaskResultMutationVariables = Exact<{
  type: DecisionType;
  taskId: number;
  confidenceThreshold?: number | null | undefined;
  probabilityThreshold?: number | null | undefined;
  scoreThreshold?: number | null | undefined;
  resultTaskId?: number | null | undefined;
  option?: string | null | undefined;
}>;

export type CreateTaskResultMutation = {
  createTaskResult: {
    confidenceThreshold: number | null;
    id: number | null;
    option: string | null;
    probabilityThreshold: number | null;
    resultTaskId: number | null;
    scoreThreshold: number | null;
    taskId: number | null;
    type: string | null;
    appendState: boolean | null;
  } | null;
};

export type UpdateTaskResultMutationVariables = Exact<{
  id: number;
  type?: DecisionType | null | undefined;
  taskId?: number | null | undefined;
  confidenceThreshold?: number | null | undefined;
  probabilityThreshold?: number | null | undefined;
  scoreThreshold?: number | null | undefined;
  resultTaskId?: number | null | undefined;
  option?: string | null | undefined;
}>;

export type UpdateTaskResultMutation = {
  updateTaskResult: {
    confidenceThreshold: number | null;
    id: number | null;
    option: string | null;
    probabilityThreshold: number | null;
    resultTaskId: number | null;
    scoreThreshold: number | null;
    taskId: number | null;
    type: string | null;
    appendState: boolean | null;
  } | null;
};

export type DeleteTaskResultMutationVariables = Exact<{
  id: number;
}>;

export type DeleteTaskResultMutation = { deleteTaskResult: string | null };

export type CreateUserDecisionOptionMutationVariables = Exact<{
  taskId: number;
  kind: UserDecisionOptionKind;
  label?: string | null | undefined;
  description?: string | null | undefined;
  value?: string | null | undefined;
  selector?: unknown;
  labelPath?: string | null | undefined;
  descriptionPath?: string | null | undefined;
  valuePath?: string | null | undefined;
  resultTaskId?: number | null | undefined;
  appendState?: boolean | null | undefined;
  sortOrder?: number | null | undefined;
}>;

export type CreateUserDecisionOptionMutation = {
  createUserDecisionOption: {
    id: number | null;
    taskId: number | null;
    kind: UserDecisionOptionKind | null;
    label: string | null;
    description: string | null;
    value: string | null;
    selector: unknown;
    labelPath: string | null;
    descriptionPath: string | null;
    valuePath: string | null;
    resultTaskId: number | null;
    appendState: boolean | null;
    sortOrder: number | null;
  } | null;
};

export type UpdateUserDecisionOptionMutationVariables = Exact<{
  id: number;
  kind?: UserDecisionOptionKind | null | undefined;
  label?: string | null | undefined;
  description?: string | null | undefined;
  value?: string | null | undefined;
  selector?: unknown;
  labelPath?: string | null | undefined;
  descriptionPath?: string | null | undefined;
  valuePath?: string | null | undefined;
  resultTaskId?: number | null | undefined;
  appendState?: boolean | null | undefined;
  sortOrder?: number | null | undefined;
}>;

export type UpdateUserDecisionOptionMutation = {
  updateUserDecisionOption: {
    id: number | null;
    taskId: number | null;
    kind: UserDecisionOptionKind | null;
    label: string | null;
    description: string | null;
    value: string | null;
    selector: unknown;
    labelPath: string | null;
    descriptionPath: string | null;
    valuePath: string | null;
    resultTaskId: number | null;
    appendState: boolean | null;
    sortOrder: number | null;
  } | null;
};

export type DeleteUserDecisionOptionMutationVariables = Exact<{
  id: number;
}>;

export type DeleteUserDecisionOptionMutation = {
  deleteUserDecisionOption: string | null;
};

export type AnswerUserDecisionMutationVariables = Exact<{
  queuedTaskId: number;
  optionId: string;
}>;

export type AnswerUserDecisionMutation = {
  answerUserDecision: {
    id: number | null;
    taskId: number | null;
    state: string | null;
    toolState: unknown;
    parentQueuedTaskId: number | null;
    depth: number | null;
    status: QueuedTaskStatus | null;
    runId: string | null;
    queued_by: number | null;
    queued_at: unknown;
    result: unknown;
    pendingChoice: unknown;
    model: string | null;
    decisionModel: string | null;
    task: {
      id: number | null;
      name: string | null;
      type: string | null;
      toolKey: string | null;
      toolConfig: unknown;
    } | null;
  } | null;
};

export type DismissQueuedTaskMutationVariables = Exact<{
  id: number;
}>;

export type DismissQueuedTaskMutation = {
  dismissQueuedTask: Array<{
    id: number | null;
    taskId: number | null;
    state: string | null;
    toolState: unknown;
    parentQueuedTaskId: number | null;
    depth: number | null;
    status: QueuedTaskStatus | null;
    runId: string | null;
    queued_by: number | null;
    queued_at: unknown;
    result: unknown;
    pendingChoice: unknown;
    model: string | null;
    decisionModel: string | null;
    task: {
      id: number | null;
      name: string | null;
      type: string | null;
      toolKey: string | null;
      toolConfig: unknown;
    } | null;
  }> | null;
};

export type RetryQueuedTaskMutationVariables = Exact<{
  id: number;
}>;

export type RetryQueuedTaskMutation = {
  retryQueuedTask: {
    id: number | null;
    taskId: number | null;
    state: string | null;
    toolState: unknown;
    parentQueuedTaskId: number | null;
    depth: number | null;
    status: QueuedTaskStatus | null;
    runId: string | null;
    queued_by: number | null;
    queued_at: unknown;
    result: unknown;
    pendingChoice: unknown;
    model: string | null;
    decisionModel: string | null;
    task: {
      id: number | null;
      name: string | null;
      type: string | null;
      toolKey: string | null;
      toolConfig: unknown;
    } | null;
  } | null;
};

export type CreateQueuedTaskMutationVariables = Exact<{
  taskId?: number | null | undefined;
  state: string;
  fileIds?: Array<number> | number | null | undefined;
  folderIds?: Array<number> | number | null | undefined;
}>;

export type CreateQueuedTaskMutation = {
  createQueuedTask: {
    id: number | null;
    taskId: number | null;
    state: string | null;
    toolState: unknown;
    parentQueuedTaskId: number | null;
    depth: number | null;
    status: QueuedTaskStatus | null;
    runId: string | null;
    queued_by: number | null;
    queued_at: unknown;
    result: unknown;
    pendingChoice: unknown;
    model: string | null;
    decisionModel: string | null;
    task: {
      id: number | null;
      name: string | null;
      type: string | null;
      toolKey: string | null;
      toolConfig: unknown;
    } | null;
  } | null;
};

export type GetTasksQueryVariables = Exact<{ [key: string]: never }>;

export type GetTasksQuery = {
  tasks: Array<{
    id: number | null;
    name: string | null;
    type: string | null;
    fallbackTaskId: number | null;
    toolKey: string | null;
    toolConfig: unknown;
    toolOutputType: ToolOutputType | null;
    onTrueTaskId: number | null;
    onFalseTaskId: number | null;
    joinTaskId: number | null;
    model: string | null;
    decisionModel: string | null;
    decisionStateConfig: unknown;
    forceUserDecideIfNoMatch: boolean | null;
    userDecisionType: UserDecisionType | null;
    userDecisionConfig: unknown;
    canRunInParallel: boolean | null;
    prioritize: boolean | null;
    subflowInstanceId: number | null;
    subflowBoundaryRole: string | null;
    subflowBoundaryExitId: string | null;
    tool: {
      key: string | null;
      name: string | null;
      description: string | null;
      usesModel: boolean | null;
      outputTypes: Array<string> | null;
      foreachOutputDescription: string | null;
    } | null;
    taskResults: Array<{
      confidenceThreshold: number | null;
      id: number | null;
      option: string | null;
      probabilityThreshold: number | null;
      resultTaskId: number | null;
      scoreThreshold: number | null;
      type: string | null;
      taskId: number | null;
      appendState: boolean | null;
    }> | null;
    userDecisionOptions: Array<{
      id: number | null;
      taskId: number | null;
      kind: UserDecisionOptionKind | null;
      label: string | null;
      description: string | null;
      value: string | null;
      selector: unknown;
      labelPath: string | null;
      descriptionPath: string | null;
      valuePath: string | null;
      resultTaskId: number | null;
      appendState: boolean | null;
      sortOrder: number | null;
    }> | null;
    decision: {
      id: number | null;
      options: Array<string> | null;
      type: string | null;
    } | null;
  }> | null;
};

export type GetTaskQueryVariables = Exact<{
  id: number;
}>;

export type GetTaskQuery = {
  getTask: {
    id: number | null;
    name: string | null;
    type: string | null;
    fallbackTaskId: number | null;
    toolKey: string | null;
    toolConfig: unknown;
    toolOutputType: ToolOutputType | null;
    onTrueTaskId: number | null;
    onFalseTaskId: number | null;
    joinTaskId: number | null;
    model: string | null;
    decisionModel: string | null;
    decisionStateConfig: unknown;
    forceUserDecideIfNoMatch: boolean | null;
    userDecisionType: UserDecisionType | null;
    userDecisionConfig: unknown;
    canRunInParallel: boolean | null;
    prioritize: boolean | null;
    subflowInstanceId: number | null;
    subflowBoundaryRole: string | null;
    subflowBoundaryExitId: string | null;
    tool: {
      key: string | null;
      name: string | null;
      description: string | null;
      usesModel: boolean | null;
      outputTypes: Array<string> | null;
      foreachOutputDescription: string | null;
    } | null;
    taskResults: Array<{
      type: string | null;
      taskId: number | null;
      scoreThreshold: number | null;
      resultTaskId: number | null;
      confidenceThreshold: number | null;
      id: number | null;
      option: string | null;
      probabilityThreshold: number | null;
      appendState: boolean | null;
    }> | null;
    userDecisionOptions: Array<{
      id: number | null;
      taskId: number | null;
      kind: UserDecisionOptionKind | null;
      label: string | null;
      description: string | null;
      value: string | null;
      selector: unknown;
      labelPath: string | null;
      descriptionPath: string | null;
      valuePath: string | null;
      resultTaskId: number | null;
      appendState: boolean | null;
      sortOrder: number | null;
    }> | null;
    decision: {
      id: number | null;
      options: Array<string> | null;
      type: string | null;
    } | null;
  } | null;
};

export type QueuedTaskQueryVariables = Exact<{
  runId?: string | null | undefined;
}>;

export type QueuedTaskQuery = {
  queuedTask: Array<{
    id: number | null;
    taskId: number | null;
    state: string | null;
    toolState: unknown;
    parentQueuedTaskId: number | null;
    forkGroupId: string | null;
    forkIndex: number | null;
    isJoin: boolean | null;
    depth: number | null;
    status: QueuedTaskStatus | null;
    runId: string | null;
    queued_by: number | null;
    queued_at: unknown;
    result: unknown;
    pendingChoice: unknown;
    model: string | null;
    decisionModel: string | null;
    task: {
      id: number | null;
      name: string | null;
      type: string | null;
      toolKey: string | null;
      toolConfig: unknown;
    } | null;
  }> | null;
};

export type ActiveQueuedTasksQueryVariables = Exact<{ [key: string]: never }>;

export type ActiveQueuedTasksQuery = {
  activeQueuedTasks: Array<{
    id: number | null;
    taskId: number | null;
    state: string | null;
    toolState: unknown;
    parentQueuedTaskId: number | null;
    forkGroupId: string | null;
    forkIndex: number | null;
    isJoin: boolean | null;
    depth: number | null;
    status: QueuedTaskStatus | null;
    runId: string | null;
    queued_by: number | null;
    queued_at: unknown;
    result: unknown;
    pendingChoice: unknown;
    model: string | null;
    decisionModel: string | null;
    task: {
      id: number | null;
      name: string | null;
      type: string | null;
      toolKey: string | null;
      toolConfig: unknown;
    } | null;
  }> | null;
};

export type StandardRunHistoryQueryVariables = Exact<{
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;

export type StandardRunHistoryQuery = {
  standardRunHistory: Array<{
    id: string | null;
    status: StandardRunStatus | null;
    state: string | null;
    startTaskId: number | null;
    createdAt: unknown;
    updatedAt: unknown;
    steps: Array<{
      id: number | null;
      taskId: number | null;
      state: string | null;
      toolState: unknown;
      parentQueuedTaskId: number | null;
      forkGroupId: string | null;
      forkIndex: number | null;
      isJoin: boolean | null;
      depth: number | null;
      status: QueuedTaskStatus | null;
      runId: string | null;
      queued_by: number | null;
      queued_at: unknown;
      result: unknown;
      pendingChoice: unknown;
      model: string | null;
      decisionModel: string | null;
      task: {
        id: number | null;
        name: string | null;
        type: string | null;
        toolKey: string | null;
        toolConfig: unknown;
      } | null;
    }> | null;
  }> | null;
};

export type QueuedTaskEventSubscriptionVariables = Exact<{
  [key: string]: never;
}>;

export type QueuedTaskEventSubscription = {
  queuedTaskEvent: {
    message: string | null;
    queuedTask: {
      id: number | null;
      taskId: number | null;
      state: string | null;
      toolState: unknown;
      parentQueuedTaskId: number | null;
      depth: number | null;
      status: QueuedTaskStatus | null;
      runId: string | null;
      queued_by: number | null;
      queued_at: unknown;
      result: unknown;
      pendingChoice: unknown;
      model: string | null;
      decisionModel: string | null;
      task: {
        id: number | null;
        name: string | null;
        type: string | null;
        toolKey: string | null;
        toolConfig: unknown;
      } | null;
    } | null;
  } | null;
};

export type ExportTasksQueryVariables = Exact<{
  taskIds?: Array<number> | number | null | undefined;
}>;

export type ExportTasksQuery = { exportTasks: unknown };

export type ImportTasksMutationVariables = Exact<{
  data: unknown;
  reuseExisting?: boolean | null | undefined;
  subflowId?: number | null | undefined;
}>;

export type ImportTasksMutation = { importTasks: unknown };

export type CreateCategoryMutationVariables = Exact<{
  name: string;
}>;

export type CreateCategoryMutation = {
  createCategory: {
    id: number | null;
    name: string | null;
    ownerId: number | null;
    createdAt: unknown;
    updatedAt: unknown;
  } | null;
};

export type DeleteCategoryMutationVariables = Exact<{
  id: number;
}>;

export type DeleteCategoryMutation = { deleteCategory: string | null };

export type CreateTodoMutationVariables = Exact<{
  name: string;
  description?: string | null | undefined;
  doByDate?: unknown;
  actor_id?: number | null | undefined;
  category?: string | null | undefined;
  categories?: Array<string> | string | null | undefined;
}>;

export type CreateTodoMutation = {
  createTodo: {
    id: number | null;
    name: string | null;
    description: string | null;
    done: boolean | null;
    doByDate: unknown;
    createdAt: unknown;
    archivedAt: unknown;
    archived: boolean | null;
    authorId: number | null;
    actorId: number | null;
    categories: Array<{ id: number | null; name: string | null }> | null;
  } | null;
};

export type UpdateTodoMutationVariables = Exact<{
  id: number;
  name?: string | null | undefined;
  description?: string | null | undefined;
  doByDate?: unknown;
  actor_id?: number | null | undefined;
  category?: string | null | undefined;
  categories?: Array<string> | string | null | undefined;
}>;

export type UpdateTodoMutation = {
  updateTodo: {
    id: number | null;
    name: string | null;
    description: string | null;
    done: boolean | null;
    doByDate: unknown;
    createdAt: unknown;
    archivedAt: unknown;
    archived: boolean | null;
    authorId: number | null;
    actorId: number | null;
    categories: Array<{ id: number | null; name: string | null }> | null;
  } | null;
};

export type MarkTodoDoneMutationVariables = Exact<{
  id: number;
  done: boolean;
}>;

export type MarkTodoDoneMutation = {
  markTodoDone: {
    id: number | null;
    name: string | null;
    description: string | null;
    done: boolean | null;
    doByDate: unknown;
    createdAt: unknown;
    archivedAt: unknown;
    archived: boolean | null;
    authorId: number | null;
    actorId: number | null;
    categories: Array<{ id: number | null; name: string | null }> | null;
  } | null;
};

export type DeleteTodoMutationVariables = Exact<{
  id: number;
}>;

export type DeleteTodoMutation = { deleteTodo: string | null };

export type ArchiveTodoMutationVariables = Exact<{
  id: number;
  archived?: boolean | null | undefined;
}>;

export type ArchiveTodoMutation = {
  archiveTodo: {
    id: number | null;
    name: string | null;
    description: string | null;
    done: boolean | null;
    doByDate: unknown;
    createdAt: unknown;
    archivedAt: unknown;
    archived: boolean | null;
    authorId: number | null;
    actorId: number | null;
    categories: Array<{ id: number | null; name: string | null }> | null;
  } | null;
};

export type CategoryFieldsFragment = {
  id: number | null;
  name: string | null;
  ownerId: number | null;
  createdAt: unknown;
  updatedAt: unknown;
};

export type TodoFieldsFragment = {
  id: number | null;
  name: string | null;
  description: string | null;
  done: boolean | null;
  doByDate: unknown;
  createdAt: unknown;
  archivedAt: unknown;
  archived: boolean | null;
  authorId: number | null;
  actorId: number | null;
  categories: Array<{ id: number | null; name: string | null }> | null;
};

export type GetTodosQueryVariables = Exact<{
  includeArchived?: boolean | null | undefined;
  category?: string | null | undefined;
  categories?: Array<string> | string | null | undefined;
}>;

export type GetTodosQuery = {
  getTodos: Array<{
    id: number | null;
    name: string | null;
    description: string | null;
    done: boolean | null;
    doByDate: unknown;
    createdAt: unknown;
    archivedAt: unknown;
    archived: boolean | null;
    authorId: number | null;
    actorId: number | null;
    categories: Array<{ id: number | null; name: string | null }> | null;
  }> | null;
};

export type GetCategoriesQueryVariables = Exact<{ [key: string]: never }>;

export type GetCategoriesQuery = {
  getCategories: Array<{
    id: number | null;
    name: string | null;
    ownerId: number | null;
    createdAt: unknown;
    updatedAt: unknown;
  }> | null;
};

export type TestToolMutationVariables = Exact<{
  key: string;
  state: string;
  toolConfig?: unknown;
  model?: string | null | undefined;
  decisionModel?: string | null | undefined;
  toolState?: unknown;
  outputType?: string | null | undefined;
}>;

export type TestToolMutation = {
  testTool: {
    output: unknown;
    summary: string | null;
    state: string | null;
    toolState: unknown;
  } | null;
};

export type GetToolsQueryVariables = Exact<{ [key: string]: never }>;

export type GetToolsQuery = {
  tools: Array<{
    key: string | null;
    name: string | null;
    description: string | null;
    category: string | null;
    inputMode: string | null;
    inputSchema: unknown;
    outputDescription: string | null;
    usesModel: boolean | null;
    outputTypes: Array<string> | null;
    foreachOutputDescription: string | null;
    exampleConfig: unknown;
  }> | null;
};

export type GetToolQueryVariables = Exact<{
  key: string;
}>;

export type GetToolQuery = {
  getTool: {
    key: string | null;
    name: string | null;
    description: string | null;
    category: string | null;
    inputMode: string | null;
    inputSchema: unknown;
    outputDescription: string | null;
    usesModel: boolean | null;
    outputTypes: Array<string> | null;
    foreachOutputDescription: string | null;
    exampleConfig: unknown;
  } | null;
};

export type AdminUsersQueryVariables = Exact<{ [key: string]: never }>;

export type AdminUsersQuery = {
  adminUsers: Array<{
    id: number | null;
    name: string | null;
    email: string | null;
    isAdmin: boolean | null;
  }> | null;
};

export type SetUserAdminMutationVariables = Exact<{
  id: number;
  isAdmin: boolean;
}>;

export type SetUserAdminMutation = {
  setUserAdmin: {
    id: number | null;
    name: string | null;
    email: string | null;
    isAdmin: boolean | null;
  } | null;
};

export type LoginMutationVariables = Exact<{
  email: string;
  password: string;
}>;

export type LoginMutation = { login: string | null };

export type MyMutationMutationVariables = Exact<{
  email: string;
  name: string;
  password: string;
}>;

export type MyMutationMutation = { createUser: string | null };

export type UpdateUserSettingsMutationVariables = Exact<{
  defaultTaskId?: number | null | undefined;
  defaultModelName?: string | null | undefined;
  defaultDecisionModelName?: string | null | undefined;
  defaultVisionModelName?: string | null | undefined;
  defaultOcrModelName?: string | null | undefined;
}>;

export type UpdateUserSettingsMutation = {
  updateUserSettings: {
    userId: number | null;
    defaultTaskId: number | null;
    defaultModelName: string | null;
    defaultDecisionModelName: string | null;
    defaultVisionModelName: string | null;
    defaultOcrModelName: string | null;
  } | null;
};

export type GetUsersQueryVariables = Exact<{ [key: string]: never }>;

export type GetUsersQuery = {
  users: Array<{ id: number | null; name: string | null }> | null;
};

export type GetMeQueryVariables = Exact<{ [key: string]: never }>;

export type GetMeQuery = {
  me: {
    email: string | null;
    id: number | null;
    name: string | null;
    isAdmin: boolean | null;
    settings: {
      defaultTaskId: number | null;
      defaultModelName: string | null;
      defaultDecisionModelName: string | null;
      defaultVisionModelName: string | null;
      defaultOcrModelName: string | null;
    } | null;
  } | null;
};

export const EvaluationFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Evaluation" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetName" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "state" } },
          { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
          { kind: "Field", name: { kind: "Name", value: "fileIds" } },
          { kind: "Field", name: { kind: "Name", value: "todos" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "attachments" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentType" } },
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
              ],
            },
          },
          { kind: "Field", name: { kind: "Name", value: "expected" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "decisionModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "passThreshold" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunEnabled" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunFrequency" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunHour" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunWeekday" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunNextAt" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunId" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunAt" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "lastRun" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "summary" } },
                { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<EvaluationFieldsFragment, unknown>;
export const EvaluationRunFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationRunFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "EvaluationRun" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "evaluationId" } },
          { kind: "Field", name: { kind: "Name", value: "dataset" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "metricProvider" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "summary" } },
          { kind: "Field", name: { kind: "Name", value: "error" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "cases" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "caseId" } },
                { kind: "Field", name: { kind: "Name", value: "caseName" } },
                { kind: "Field", name: { kind: "Name", value: "passed" } },
                { kind: "Field", name: { kind: "Name", value: "metrics" } },
                { kind: "Field", name: { kind: "Name", value: "actual" } },
                { kind: "Field", name: { kind: "Name", value: "expected" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "latencyMs" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<EvaluationRunFieldsFragment, unknown>;
export const FileEntryFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<FileEntryFieldsFragment, unknown>;
export const CategoryFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "CategoryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Category" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<CategoryFieldsFragment, unknown>;
export const TodoFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "TodoFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Todo" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "done" } },
          { kind: "Field", name: { kind: "Name", value: "doByDate" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "archivedAt" } },
          { kind: "Field", name: { kind: "Name", value: "archived" } },
          { kind: "Field", name: { kind: "Name", value: "authorId" } },
          { kind: "Field", name: { kind: "Name", value: "actorId" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "categories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<TodoFieldsFragment, unknown>;
export const ApiEndpointsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "ApiEndpoints" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "apiEndpoints" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "slug" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "keyPrefix" } },
                { kind: "Field", name: { kind: "Name", value: "keyLastFour" } },
                { kind: "Field", name: { kind: "Name", value: "stateField" } },
                { kind: "Field", name: { kind: "Name", value: "enabled" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ApiEndpointsQuery, ApiEndpointsQueryVariables>;
export const ApiRequestsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "ApiRequests" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "endpointId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "limit" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "apiRequests" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "endpointId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "endpointId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "limit" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "limit" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "endpointId" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ApiRequestsQuery, ApiRequestsQueryVariables>;
export const CreateApiEndpointDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateApiEndpoint" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "stateField" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "slug" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createApiEndpoint" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "stateField" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "stateField" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "slug" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "slug" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "endpoint" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "slug" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "keyPrefix" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "keyLastFour" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "stateField" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "enabled" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "createdAt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "updatedAt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "task" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "name" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                { kind: "Field", name: { kind: "Name", value: "apiKey" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateApiEndpointMutation,
  CreateApiEndpointMutationVariables
>;
export const UpdateApiEndpointDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateApiEndpoint" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "stateField" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "enabled" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "slug" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateApiEndpoint" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "stateField" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "stateField" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "enabled" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "enabled" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "slug" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "slug" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "slug" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "keyPrefix" } },
                { kind: "Field", name: { kind: "Name", value: "keyLastFour" } },
                { kind: "Field", name: { kind: "Name", value: "stateField" } },
                { kind: "Field", name: { kind: "Name", value: "enabled" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateApiEndpointMutation,
  UpdateApiEndpointMutationVariables
>;
export const RotateApiEndpointKeyDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RotateApiEndpointKey" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "rotateApiEndpointKey" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "endpoint" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "slug" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "keyPrefix" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "keyLastFour" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "stateField" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "enabled" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "createdAt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "updatedAt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "task" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "name" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                { kind: "Field", name: { kind: "Name", value: "apiKey" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RotateApiEndpointKeyMutation,
  RotateApiEndpointKeyMutationVariables
>;
export const DeleteApiEndpointDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteApiEndpoint" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteApiEndpoint" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteApiEndpointMutation,
  DeleteApiEndpointMutationVariables
>;
export const StandardApiKeyDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "StandardApiKey" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "standardApiKey" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "keyPrefix" } },
                { kind: "Field", name: { kind: "Name", value: "keyLastFour" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<StandardApiKeyQuery, StandardApiKeyQueryVariables>;
export const RotateStandardApiKeyDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RotateStandardApiKey" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "rotateStandardApiKey" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "standardApiKey" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "keyPrefix" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "keyLastFour" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "createdAt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "updatedAt" },
                      },
                    ],
                  },
                },
                { kind: "Field", name: { kind: "Name", value: "apiKey" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RotateStandardApiKeyMutation,
  RotateStandardApiKeyMutationVariables
>;
export const CreateSystemOneChoiceDescisionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "createSystemOneChoiceDescision" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionPremise" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "instruction" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "DecisionType" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "options" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "optionDescriptions" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createDecision" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionPremise" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionPremise" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "instruction" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "instruction" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "options" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "options" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "optionDescriptions" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "optionDescriptions" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionPremise" },
                },
                { kind: "Field", name: { kind: "Name", value: "instruction" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "optionDescriptions" },
                },
                { kind: "Field", name: { kind: "Name", value: "options" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateSystemOneChoiceDescisionMutation,
  CreateSystemOneChoiceDescisionMutationVariables
>;
export const UpdateSystemOneChoiceDescisionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "updateSystemOneChoiceDescision" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionPremise" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "instruction" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "DecisionType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "options" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "optionDescriptions" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateDecision" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionPremise" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionPremise" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "instruction" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "instruction" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "options" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "options" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "optionDescriptions" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "optionDescriptions" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionPremise" },
                },
                { kind: "Field", name: { kind: "Name", value: "instruction" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "optionDescriptions" },
                },
                { kind: "Field", name: { kind: "Name", value: "options" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateSystemOneChoiceDescisionMutation,
  UpdateSystemOneChoiceDescisionMutationVariables
>;
export const DeleteSystemOneChoiceDescisionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "deleteSystemOneChoiceDescision" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteDecision" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteSystemOneChoiceDescisionMutation,
  DeleteSystemOneChoiceDescisionMutationVariables
>;
export const SystemOneChoiceQueryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "systemOneChoiceQuery" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionPremise" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "instruction" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "DecisionType" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "state" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "options" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "optionDescriptions" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "systemOnePrompt" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionPremise" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionPremise" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "instruction" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "instruction" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "state" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "state" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "options" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "options" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "optionDescriptions" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "optionDescriptions" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "answer" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SystemOneChoiceQueryQuery,
  SystemOneChoiceQueryQueryVariables
>;
export const DecisionsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "Decisions" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "decisions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "instruction" } },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionPremise" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DecisionsQuery, DecisionsQueryVariables>;
export const DecisionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "Decision" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getDecision" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "options" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "optionDescriptions" },
                },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "instruction" } },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionPremise" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DecisionQuery, DecisionQueryVariables>;
export const CreateEvaluationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateEvaluation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetKind" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetKey" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetVersion" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "state" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "fileIds" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "todos" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "expected" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "generationModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "judgeModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "passThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunEnabled" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunFrequency" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunHour" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunWeekday" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createEvaluation" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetKind" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetKind" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetKey" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetVersion" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetVersion" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "state" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "state" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "fileIds" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "fileIds" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "todos" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "todos" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "expected" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "expected" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "generationModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "generationModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "judgeModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "judgeModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "passThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "passThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunEnabled" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunEnabled" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunFrequency" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunFrequency" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunHour" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunHour" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunWeekday" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunWeekday" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "EvaluationFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Evaluation" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetName" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "state" } },
          { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
          { kind: "Field", name: { kind: "Name", value: "fileIds" } },
          { kind: "Field", name: { kind: "Name", value: "todos" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "attachments" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentType" } },
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
              ],
            },
          },
          { kind: "Field", name: { kind: "Name", value: "expected" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "decisionModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "passThreshold" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunEnabled" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunFrequency" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunHour" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunWeekday" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunNextAt" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunId" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunAt" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "lastRun" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "summary" } },
                { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateEvaluationMutation,
  CreateEvaluationMutationVariables
>;
export const UpdateEvaluationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateEvaluation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetKind" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetKey" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "targetVersion" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "state" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "fileIds" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "todos" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "expected" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "generationModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "judgeModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "passThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunEnabled" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunFrequency" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunHour" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "autoRunWeekday" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateEvaluation" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetKind" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetKind" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetKey" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "targetVersion" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "targetVersion" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "state" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "state" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "fileIds" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "fileIds" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "todos" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "todos" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "expected" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "expected" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "generationModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "generationModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "judgeModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "judgeModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "passThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "passThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunEnabled" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunEnabled" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunFrequency" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunFrequency" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunHour" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunHour" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "autoRunWeekday" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "autoRunWeekday" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "EvaluationFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Evaluation" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetName" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "state" } },
          { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
          { kind: "Field", name: { kind: "Name", value: "fileIds" } },
          { kind: "Field", name: { kind: "Name", value: "todos" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "attachments" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentType" } },
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
              ],
            },
          },
          { kind: "Field", name: { kind: "Name", value: "expected" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "decisionModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "passThreshold" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunEnabled" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunFrequency" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunHour" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunWeekday" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunNextAt" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunId" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunAt" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "lastRun" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "summary" } },
                { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateEvaluationMutation,
  UpdateEvaluationMutationVariables
>;
export const DeleteEvaluationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteEvaluation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteEvaluation" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteEvaluationMutation,
  DeleteEvaluationMutationVariables
>;
export const CreateEvaluationAttachmentDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateEvaluationAttachment" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "evaluationId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "content" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "contentType" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createEvaluationAttachment" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "evaluationId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "evaluationId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "content" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "content" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "contentType" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "contentType" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentType" } },
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateEvaluationAttachmentMutation,
  CreateEvaluationAttachmentMutationVariables
>;
export const DeleteEvaluationAttachmentDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteEvaluationAttachment" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteEvaluationAttachment" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteEvaluationAttachmentMutation,
  DeleteEvaluationAttachmentMutationVariables
>;
export const SetEvaluationAutoRunDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "SetEvaluationAutoRun" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "enabled" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "Boolean" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "frequency" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "hour" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "weekday" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "setEvaluationAutoRun" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "enabled" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "enabled" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "frequency" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "frequency" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "hour" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "hour" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "weekday" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "weekday" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "EvaluationFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Evaluation" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetName" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "state" } },
          { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
          { kind: "Field", name: { kind: "Name", value: "fileIds" } },
          { kind: "Field", name: { kind: "Name", value: "todos" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "attachments" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentType" } },
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
              ],
            },
          },
          { kind: "Field", name: { kind: "Name", value: "expected" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "decisionModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "passThreshold" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunEnabled" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunFrequency" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunHour" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunWeekday" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunNextAt" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunId" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunAt" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "lastRun" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "summary" } },
                { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SetEvaluationAutoRunMutation,
  SetEvaluationAutoRunMutationVariables
>;
export const RunEvaluationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RunEvaluation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "mode" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "runEvaluation" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "mode" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "mode" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "EvaluationRunFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationRunFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "EvaluationRun" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "evaluationId" } },
          { kind: "Field", name: { kind: "Name", value: "dataset" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "metricProvider" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "summary" } },
          { kind: "Field", name: { kind: "Name", value: "error" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "cases" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "caseId" } },
                { kind: "Field", name: { kind: "Name", value: "caseName" } },
                { kind: "Field", name: { kind: "Name", value: "passed" } },
                { kind: "Field", name: { kind: "Name", value: "metrics" } },
                { kind: "Field", name: { kind: "Name", value: "actual" } },
                { kind: "Field", name: { kind: "Name", value: "expected" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "latencyMs" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RunEvaluationMutation,
  RunEvaluationMutationVariables
>;
export const RunAllEvaluationsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RunAllEvaluations" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "mode" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "runAllEvaluations" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "mode" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "mode" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "runs" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "EvaluationRunFields" },
                      },
                    ],
                  },
                },
                { kind: "Field", name: { kind: "Name", value: "errors" } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationRunFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "EvaluationRun" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "evaluationId" } },
          { kind: "Field", name: { kind: "Name", value: "dataset" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "metricProvider" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "summary" } },
          { kind: "Field", name: { kind: "Name", value: "error" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "cases" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "caseId" } },
                { kind: "Field", name: { kind: "Name", value: "caseName" } },
                { kind: "Field", name: { kind: "Name", value: "passed" } },
                { kind: "Field", name: { kind: "Name", value: "metrics" } },
                { kind: "Field", name: { kind: "Name", value: "actual" } },
                { kind: "Field", name: { kind: "Name", value: "expected" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "latencyMs" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RunAllEvaluationsMutation,
  RunAllEvaluationsMutationVariables
>;
export const BuildSubflowFromDescriptionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "BuildSubflowFromDescription" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "exampleInput" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "generationModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "judgeModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "passThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "buildSubflowFromDescription" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "exampleInput" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "exampleInput" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "generationModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "generationModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "judgeModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "judgeModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "passThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "passThreshold" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                { kind: "Field", name: { kind: "Name", value: "preview" } },
                { kind: "Field", name: { kind: "Name", value: "testInput" } },
                { kind: "Field", name: { kind: "Name", value: "expected" } },
                { kind: "Field", name: { kind: "Name", value: "passed" } },
                { kind: "Field", name: { kind: "Name", value: "score" } },
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "toolCalls" } },
                { kind: "Field", name: { kind: "Name", value: "steps" } },
                { kind: "Field", name: { kind: "Name", value: "metrics" } },
                { kind: "Field", name: { kind: "Name", value: "warnings" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "generationModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
                { kind: "Field", name: { kind: "Name", value: "attempt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  BuildSubflowFromDescriptionMutation,
  BuildSubflowFromDescriptionMutationVariables
>;
export const StartSubflowBuildDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "StartSubflowBuild" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "exampleInput" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "generationModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "judgeModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "passThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "startSubflowBuild" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "exampleInput" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "exampleInput" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "generationModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "generationModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "judgeModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "judgeModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "passThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "passThreshold" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "attemptsUsed" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxAttempts" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "result" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "definition" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "preview" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "testInput" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "expected" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "passed" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "score" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "output" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolCalls" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "steps" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "metrics" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "warnings" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "error" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "generationModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "decisionModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "judgeModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "attempt" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "history" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "attempt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "createdAt" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "model" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "thinking" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "passed" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "score" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "validationErrors" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolCalls" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "metrics" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "error" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "feedback" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "definition" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "preview" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "testInput" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "expected" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  StartSubflowBuildMutation,
  StartSubflowBuildMutationVariables
>;
export const ContinueSubflowBuildDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ContinueSubflowBuild" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "jobId" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "extraAttempts" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "continueSubflowBuild" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "jobId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "jobId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "extraAttempts" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "extraAttempts" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "attemptsUsed" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxAttempts" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "result" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "definition" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "preview" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "testInput" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "expected" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "passed" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "score" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "output" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolCalls" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "steps" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "metrics" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "warnings" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "error" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "generationModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "decisionModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "judgeModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "attempt" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "history" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "attempt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "createdAt" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "model" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "thinking" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "passed" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "score" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "validationErrors" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolCalls" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "metrics" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "error" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "feedback" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "definition" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "preview" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "testInput" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "expected" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ContinueSubflowBuildMutation,
  ContinueSubflowBuildMutationVariables
>;
export const SaveGeneratedSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "SaveGeneratedSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "definition" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "saveGeneratedSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "definition" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "definition" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "inputMappings" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputMappings" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxDepth" } },
                { kind: "Field", name: { kind: "Name", value: "sourceKey" } },
                { kind: "Field", name: { kind: "Name", value: "customized" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SaveGeneratedSubflowMutation,
  SaveGeneratedSubflowMutationVariables
>;
export const GetEvaluationsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetEvaluations" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "evaluations" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "EvaluationFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Evaluation" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetName" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "state" } },
          { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
          { kind: "Field", name: { kind: "Name", value: "fileIds" } },
          { kind: "Field", name: { kind: "Name", value: "todos" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "attachments" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentType" } },
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
              ],
            },
          },
          { kind: "Field", name: { kind: "Name", value: "expected" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "decisionModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "passThreshold" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunEnabled" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunFrequency" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunHour" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunWeekday" } },
          { kind: "Field", name: { kind: "Name", value: "autoRunNextAt" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunId" } },
          { kind: "Field", name: { kind: "Name", value: "lastRunAt" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "lastRun" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "summary" } },
                { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetEvaluationsQuery, GetEvaluationsQueryVariables>;
export const GetEvaluationTargetsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetEvaluationTargets" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "evaluationTargets" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "targetKind" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetVersion" },
                },
                { kind: "Field", name: { kind: "Name", value: "options" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  GetEvaluationTargetsQuery,
  GetEvaluationTargetsQueryVariables
>;
export const GetEvaluationFilesDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetEvaluationFiles" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "evaluationFiles" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "path" } },
                { kind: "Field", name: { kind: "Name", value: "fileType" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  GetEvaluationFilesQuery,
  GetEvaluationFilesQueryVariables
>;
export const GetEvaluationStatsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetEvaluationStats" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "evaluationStats" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "totalEvaluations" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "scheduledEvaluations" },
                },
                { kind: "Field", name: { kind: "Name", value: "totalRuns" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "completedRuns" },
                },
                { kind: "Field", name: { kind: "Name", value: "failedRuns" } },
                { kind: "Field", name: { kind: "Name", value: "passRate" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "averageScore" },
                },
                { kind: "Field", name: { kind: "Name", value: "lastRunAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "recentRuns" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "evaluationId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "status" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "summary" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "error" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "startedAt" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "finishedAt" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  GetEvaluationStatsQuery,
  GetEvaluationStatsQueryVariables
>;
export const GetEvaluationRunsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetEvaluationRuns" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "evaluationId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "limit" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "evaluationRuns" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "evaluationId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "evaluationId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "limit" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "limit" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "EvaluationRunFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "EvaluationRunFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "EvaluationRun" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "evaluationId" } },
          { kind: "Field", name: { kind: "Name", value: "dataset" } },
          { kind: "Field", name: { kind: "Name", value: "targetKind" } },
          { kind: "Field", name: { kind: "Name", value: "targetKey" } },
          { kind: "Field", name: { kind: "Name", value: "targetVersion" } },
          { kind: "Field", name: { kind: "Name", value: "generationModel" } },
          { kind: "Field", name: { kind: "Name", value: "judgeModel" } },
          { kind: "Field", name: { kind: "Name", value: "metricProvider" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "summary" } },
          { kind: "Field", name: { kind: "Name", value: "error" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "finishedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "cases" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "caseId" } },
                { kind: "Field", name: { kind: "Name", value: "caseName" } },
                { kind: "Field", name: { kind: "Name", value: "passed" } },
                { kind: "Field", name: { kind: "Name", value: "metrics" } },
                { kind: "Field", name: { kind: "Name", value: "actual" } },
                { kind: "Field", name: { kind: "Name", value: "expected" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "latencyMs" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  GetEvaluationRunsQuery,
  GetEvaluationRunsQueryVariables
>;
export const SubflowBuildEventDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "subscription",
      name: { kind: "Name", value: "SubflowBuildEvent" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "jobId" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "subflowBuildEvent" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "jobId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "jobId" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "jobId" } },
                { kind: "Field", name: { kind: "Name", value: "sequence" } },
                { kind: "Field", name: { kind: "Name", value: "kind" } },
                { kind: "Field", name: { kind: "Name", value: "message" } },
                { kind: "Field", name: { kind: "Name", value: "attempt" } },
                { kind: "Field", name: { kind: "Name", value: "maxAttempts" } },
                { kind: "Field", name: { kind: "Name", value: "thinking" } },
                { kind: "Field", name: { kind: "Name", value: "detail" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "result" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "definition" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "preview" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "testInput" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "expected" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "passed" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "score" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "output" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolCalls" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "steps" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "metrics" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "warnings" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "error" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "generationModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "decisionModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "judgeModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "attempt" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SubflowBuildEventSubscription,
  SubflowBuildEventSubscriptionVariables
>;
export const CreateFileEntryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateFileEntry" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "kind" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "FileEntryKind" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "parentId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "content" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "private" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "root" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createFileEntry" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "kind" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "kind" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "parentId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "parentId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "content" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "content" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "private" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "private" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "root" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "root" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "FileEntryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateFileEntryMutation,
  CreateFileEntryMutationVariables
>;
export const UpdateFileEntryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateFileEntry" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "parentId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "private" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "root" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateFileEntry" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "parentId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "parentId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "private" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "private" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "root" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "root" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "FileEntryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateFileEntryMutation,
  UpdateFileEntryMutationVariables
>;
export const DeleteFileEntryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteFileEntry" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "recursive" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
          defaultValue: { kind: "BooleanValue", value: false },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteFileEntry" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "recursive" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "recursive" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteFileEntryMutation,
  DeleteFileEntryMutationVariables
>;
export const WriteFileTextDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "WriteFileText" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "content" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "writeFileText" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "content" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "content" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "FileEntryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "readOnly" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  WriteFileTextMutation,
  WriteFileTextMutationVariables
>;
export const UploadFilesDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UploadFiles" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "files" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "ListType",
              type: {
                kind: "NonNullType",
                type: {
                  kind: "NamedType",
                  name: { kind: "Name", value: "File" },
                },
              },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "parentId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "uploadFiles" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "files" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "files" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "parentId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "parentId" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "FileEntryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "readOnly" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<UploadFilesMutation, UploadFilesMutationVariables>;
export const IndexFileTreeDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "IndexFileTree" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "path" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "apply" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "indexFileTree" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "path" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "path" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "apply" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "apply" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  IndexFileTreeMutation,
  IndexFileTreeMutationVariables
>;
export const GetFileEntriesDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetFileEntries" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "parentId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "includeDeleted" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
          defaultValue: { kind: "BooleanValue", value: false },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "fileEntries" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "parentId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "parentId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "includeDeleted" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "includeDeleted" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "FileEntryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "readOnly" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetFileEntriesQuery, GetFileEntriesQueryVariables>;
export const GetFileEntryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetFileEntry" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getFileEntry" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "FileEntryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "FileEntryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "FileEntry" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "parentId" } },
          { kind: "Field", name: { kind: "Name", value: "kind" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "path" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "private" } },
          { kind: "Field", name: { kind: "Name", value: "readOnly" } },
          { kind: "Field", name: { kind: "Name", value: "root" } },
          { kind: "Field", name: { kind: "Name", value: "fileType" } },
          { kind: "Field", name: { kind: "Name", value: "mimeType" } },
          { kind: "Field", name: { kind: "Name", value: "size" } },
          { kind: "Field", name: { kind: "Name", value: "contentHash" } },
          { kind: "Field", name: { kind: "Name", value: "lastEditedAt" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "filesystemModifiedAt" },
          },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "deletedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetFileEntryQuery, GetFileEntryQueryVariables>;
export const GetFileTextDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetFileText" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "maxBytes" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getFileText" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "maxBytes" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "maxBytes" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetFileTextQuery, GetFileTextQueryVariables>;
export const CreateFileViewTokenDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "CreateFileViewToken" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createFileViewToken" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "url" } },
                { kind: "Field", name: { kind: "Name", value: "expiresAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateFileViewTokenQuery,
  CreateFileViewTokenQueryVariables
>;
export const FileEntryEventDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "subscription",
      name: { kind: "Name", value: "FileEntryEvent" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "fileEntryEvent" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "parentId" } },
                { kind: "Field", name: { kind: "Name", value: "path" } },
                { kind: "Field", name: { kind: "Name", value: "at" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  FileEntryEventSubscription,
  FileEntryEventSubscriptionVariables
>;
export const UpdateModelDescriptionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateModelDescription" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateModel" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "capabilities" },
                },
                { kind: "Field", name: { kind: "Name", value: "pulled" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateModelDescriptionMutation,
  UpdateModelDescriptionMutationVariables
>;
export const CreateModelDescriptionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateModelDescription" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createModel" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "capabilities" },
                },
                { kind: "Field", name: { kind: "Name", value: "pulled" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateModelDescriptionMutation,
  CreateModelDescriptionMutationVariables
>;
export const GetModelsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetModels" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "models" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "size" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "capabilities" },
                },
                { kind: "Field", name: { kind: "Name", value: "pulled" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetModelsQuery, GetModelsQueryVariables>;
export const GetInstalledModelsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetInstalledModels" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "installedModels" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "pulled" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  GetInstalledModelsQuery,
  GetInstalledModelsQueryVariables
>;
export const PullModelDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "subscription",
      name: { kind: "Name", value: "PullModel" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "installModel" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "completed" } },
                { kind: "Field", name: { kind: "Name", value: "digest" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "total" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  PullModelSubscription,
  PullModelSubscriptionVariables
>;
export const UpdateAppSettingsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateAppSettings" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "ollamaBaseUrl" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "transcriberBackend" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "TranscriberBackend" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "whisperApiUrl" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "whisperModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "maxParallelTasks" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "ollamaKeepAlive" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "preloadModels" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "warmModelsOnStartup" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultDecisionModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultVisionModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultOcrModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateAppSettings" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "ollamaBaseUrl" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "ollamaBaseUrl" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "transcriberBackend" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "transcriberBackend" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "whisperApiUrl" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "whisperApiUrl" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "whisperModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "whisperModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "maxParallelTasks" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "maxParallelTasks" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "ollamaKeepAlive" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "ollamaKeepAlive" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "preloadModels" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "preloadModels" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "warmModelsOnStartup" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "warmModelsOnStartup" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultModelName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultDecisionModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultDecisionModelName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultVisionModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultVisionModelName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultOcrModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultOcrModelName" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "ollamaBaseUrl" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "transcriberBackend" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "whisperApiUrl" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "whisperModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "maxParallelTasks" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "ollamaKeepAlive" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "preloadModels" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "warmModelsOnStartup" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultDecisionModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultVisionModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultOcrModelName" },
                },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateAppSettingsMutation,
  UpdateAppSettingsMutationVariables
>;
export const AppSettingsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "AppSettings" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "appSettings" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "ollamaBaseUrl" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "transcriberBackend" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "whisperApiUrl" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "whisperModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "maxParallelTasks" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "ollamaKeepAlive" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "preloadModels" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "warmModelsOnStartup" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultDecisionModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultVisionModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultOcrModelName" },
                },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<AppSettingsQuery, AppSettingsQueryVariables>;
export const SyncStandardFlowsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "SyncStandardFlows" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "syncStandardFlows" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "added" } },
                { kind: "Field", name: { kind: "Name", value: "updated" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "skippedCustomized" },
                },
                { kind: "Field", name: { kind: "Name", value: "upToDate" } },
                { kind: "Field", name: { kind: "Name", value: "conflicts" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SyncStandardFlowsMutation,
  SyncStandardFlowsMutationVariables
>;
export const ResetSubflowToStandardDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ResetSubflowToStandard" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "subflowId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "version" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "resetSubflowToStandard" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "subflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "subflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "version" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "version" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "inputMappings" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputMappings" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxDepth" } },
                { kind: "Field", name: { kind: "Name", value: "sourceKey" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceVersion" },
                },
                { kind: "Field", name: { kind: "Name", value: "customized" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "dismissedVersion" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ResetSubflowToStandardMutation,
  ResetSubflowToStandardMutationVariables
>;
export const KeepMyStandardFlowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "KeepMyStandardFlow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "subflowId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "version" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "keepMyStandardFlow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "subflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "subflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "version" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "version" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "sourceKey" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceVersion" },
                },
                { kind: "Field", name: { kind: "Name", value: "customized" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "dismissedVersion" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  KeepMyStandardFlowMutation,
  KeepMyStandardFlowMutationVariables
>;
export const RestoreStandardFlowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RestoreStandardFlow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "sourceKey" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "restoreStandardFlow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "sourceKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "sourceKey" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "added" } },
                { kind: "Field", name: { kind: "Name", value: "updated" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "skippedCustomized" },
                },
                { kind: "Field", name: { kind: "Name", value: "upToDate" } },
                { kind: "Field", name: { kind: "Name", value: "conflicts" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RestoreStandardFlowMutation,
  RestoreStandardFlowMutationVariables
>;
export const PublishStandardFlowFromSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "PublishStandardFlowFromSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "subflowId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "notes" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "applyToUsers" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "publishStandardFlowFromSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "subflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "subflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "notes" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "notes" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "applyToUsers" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "applyToUsers" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "created" } },
                { kind: "Field", name: { kind: "Name", value: "filePath" } },
                { kind: "Field", name: { kind: "Name", value: "fileWarning" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "flow" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "versionCount" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "latestVersion" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "version" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "contentHash" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "version" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "version" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "contentHash" },
                      },
                    ],
                  },
                },
                { kind: "Field", name: { kind: "Name", value: "applied" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  PublishStandardFlowFromSubflowMutation,
  PublishStandardFlowFromSubflowMutationVariables
>;
export const PublishStandardFlowVersionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "PublishStandardFlowVersion" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "kind" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "definition" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "inputMappings" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "outputMappings" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "maxDepth" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "notes" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "applyToUsers" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "publishStandardFlowVersion" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "kind" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "kind" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "definition" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "definition" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "inputMappings" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "inputMappings" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "outputMappings" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "outputMappings" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "maxDepth" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "maxDepth" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "notes" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "notes" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "applyToUsers" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "applyToUsers" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "created" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "flow" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "versionCount" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "latestVersion" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "version" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "contentHash" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "version" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "version" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "contentHash" },
                      },
                    ],
                  },
                },
                { kind: "Field", name: { kind: "Name", value: "applied" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  PublishStandardFlowVersionMutation,
  PublishStandardFlowVersionMutationVariables
>;
export const StandardFlowUpdatesDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "StandardFlowUpdates" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "standardFlowUpdates" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "subflowId" } },
                { kind: "Field", name: { kind: "Name", value: "sourceKey" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "currentVersion" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "availableVersion" },
                },
                { kind: "Field", name: { kind: "Name", value: "customized" } },
                { kind: "Field", name: { kind: "Name", value: "dismissed" } },
                { kind: "Field", name: { kind: "Name", value: "needsReview" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  StandardFlowUpdatesQuery,
  StandardFlowUpdatesQueryVariables
>;
export const StandardFlowReviewDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "StandardFlowReview" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "subflowId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "version" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "standardFlowReview" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "subflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "subflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "version" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "version" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "subflowId" } },
                { kind: "Field", name: { kind: "Name", value: "sourceKey" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "currentVersion" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetVersion" },
                },
                { kind: "Field", name: { kind: "Name", value: "customized" } },
                { kind: "Field", name: { kind: "Name", value: "changes" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "currentContent" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "standardContent" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  StandardFlowReviewQuery,
  StandardFlowReviewQueryVariables
>;
export const StandardFlowsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "StandardFlows" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "standardFlows" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "kind" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "versionCount" },
                },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "latestVersion" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "version" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "contentHash" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "notes" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "publishedAt" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<StandardFlowsQuery, StandardFlowsQueryVariables>;
export const StandardFlowVersionsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "StandardFlowVersions" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "standardFlowVersions" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "contentHash" } },
                { kind: "Field", name: { kind: "Name", value: "notes" } },
                { kind: "Field", name: { kind: "Name", value: "publishedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  StandardFlowVersionsQuery,
  StandardFlowVersionsQueryVariables
>;
export const CreateSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "definition" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "inputMappings" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "outputMappings" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "maxDepth" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "definition" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "definition" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "inputMappings" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "inputMappings" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "outputMappings" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "outputMappings" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "maxDepth" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "maxDepth" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "inputMappings" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputMappings" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxDepth" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateSubflowMutation,
  CreateSubflowMutationVariables
>;
export const UpdateSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "definition" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "inputMappings" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "outputMappings" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "maxDepth" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "definition" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "definition" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "inputMappings" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "inputMappings" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "outputMappings" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "outputMappings" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "maxDepth" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "maxDepth" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "inputMappings" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputMappings" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxDepth" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateSubflowMutation,
  UpdateSubflowMutationVariables
>;
export const DeleteSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteSubflowMutation,
  DeleteSubflowMutationVariables
>;
export const DissolveSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DissolveSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "dissolveSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DissolveSubflowMutation,
  DissolveSubflowMutationVariables
>;
export const CloneSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CloneSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "cloneSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CloneSubflowMutation,
  CloneSubflowMutationVariables
>;
export const ExportSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ExportSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "exportSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ExportSubflowMutation,
  ExportSubflowMutationVariables
>;
export const ImportSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ImportSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "file" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "importSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "file" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "file" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ImportSubflowMutation,
  ImportSubflowMutationVariables
>;
export const CreateSubflowInstanceDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateSubflowInstance" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "subflowId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "positionX" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "positionY" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createSubflowInstance" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "subflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "subflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "positionX" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "positionX" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "positionY" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "positionY" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "subflowId" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "positionX" } },
                { kind: "Field", name: { kind: "Name", value: "positionY" } },
                { kind: "Field", name: { kind: "Name", value: "entryTaskId" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "entryTemplateTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "exits" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateSubflowInstanceMutation,
  CreateSubflowInstanceMutationVariables
>;
export const CreateStandardSubflowInstanceDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateStandardSubflowInstance" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "sourceKey" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "positionX" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "positionY" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createStandardSubflowInstance" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "sourceKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "sourceKey" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "positionX" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "positionX" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "positionY" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "positionY" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "subflowId" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "positionX" } },
                { kind: "Field", name: { kind: "Name", value: "positionY" } },
                { kind: "Field", name: { kind: "Name", value: "entryTaskId" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "entryTemplateTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "exits" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateStandardSubflowInstanceMutation,
  CreateStandardSubflowInstanceMutationVariables
>;
export const DeleteSubflowInstanceDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteSubflowInstance" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteSubflowInstance" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteSubflowInstanceMutation,
  DeleteSubflowInstanceMutationVariables
>;
export const UpdateSubflowInstanceDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateSubflowInstance" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "positionX" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "positionY" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateSubflowInstance" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "positionX" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "positionX" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "positionY" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "positionY" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "positionX" } },
                { kind: "Field", name: { kind: "Name", value: "positionY" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateSubflowInstanceMutation,
  UpdateSubflowInstanceMutationVariables
>;
export const ForkSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ForkSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "forkSubflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ForkSubflowMutation, ForkSubflowMutationVariables>;
export const GetSubflowsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetSubflows" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "subflows" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "inputMappings" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputMappings" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxDepth" } },
                { kind: "Field", name: { kind: "Name", value: "sourceKey" } },
                { kind: "Field", name: { kind: "Name", value: "customized" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetSubflowsQuery, GetSubflowsQueryVariables>;
export const GetSubflowDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetSubflow" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "subflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "version" } },
                { kind: "Field", name: { kind: "Name", value: "definition" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "inputMappings" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputMappings" },
                },
                { kind: "Field", name: { kind: "Name", value: "maxDepth" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetSubflowQuery, GetSubflowQueryVariables>;
export const SubflowDefinitionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "SubflowDefinition" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "subflowDefinition" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SubflowDefinitionQuery,
  SubflowDefinitionQueryVariables
>;
export const GetSubflowInstancesDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetSubflowInstances" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "subflowInstances" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "subflowId" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "positionX" } },
                { kind: "Field", name: { kind: "Name", value: "positionY" } },
                { kind: "Field", name: { kind: "Name", value: "entryTaskId" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "entryTemplateTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "exits" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  GetSubflowInstancesQuery,
  GetSubflowInstancesQueryVariables
>;
export const CreateTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "TaskType" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "fallbackTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolKey" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolOutputType" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "ToolOutputType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "onTrueTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "onFalseTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "joinTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "model" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionStateConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "userDecisionType" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "UserDecisionType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "userDecisionConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "canRunInParallel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "prioritize" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "fallbackTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "fallbackTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolKey" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolOutputType" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolOutputType" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "onTrueTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "onTrueTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "onFalseTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "onFalseTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "joinTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "joinTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "model" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "model" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionStateConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionStateConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "userDecisionType" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "userDecisionType" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "userDecisionConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "userDecisionConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "canRunInParallel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "canRunInParallel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "prioritize" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "prioritize" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "toolKey" } },
                { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "toolOutputType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onTrueTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onFalseTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "joinTaskId" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionStateConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "canRunInParallel" },
                },
                { kind: "Field", name: { kind: "Name", value: "prioritize" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionOptions" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "kind" } },
                      { kind: "Field", name: { kind: "Name", value: "label" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "value" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "selector" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "labelPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "descriptionPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "valuePath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "resultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "appendState" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "sortOrder" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "tool" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "usesModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "outputTypes" },
                      },
                      {
                        kind: "Field",
                        name: {
                          kind: "Name",
                          value: "foreachOutputDescription",
                        },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decision" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "options" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<CreateTaskMutation, CreateTaskMutationVariables>;
export const UpdateTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "TaskType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "fallbackTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolKey" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolOutputType" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "ToolOutputType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "onTrueTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "onFalseTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "joinTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "model" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionStateConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "userDecisionType" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "UserDecisionType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "userDecisionConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "canRunInParallel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "prioritize" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "fallbackTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "fallbackTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolKey" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolOutputType" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolOutputType" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "onTrueTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "onTrueTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "onFalseTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "onFalseTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "joinTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "joinTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "model" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "model" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionStateConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionStateConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "userDecisionType" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "userDecisionType" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "userDecisionConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "userDecisionConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "canRunInParallel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "canRunInParallel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "prioritize" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "prioritize" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "toolKey" } },
                { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "toolOutputType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onTrueTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onFalseTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "joinTaskId" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionStateConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "canRunInParallel" },
                },
                { kind: "Field", name: { kind: "Name", value: "prioritize" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionOptions" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "kind" } },
                      { kind: "Field", name: { kind: "Name", value: "label" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "value" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "selector" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "labelPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "descriptionPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "valuePath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "resultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "appendState" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "sortOrder" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "tool" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "usesModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "outputTypes" },
                      },
                      {
                        kind: "Field",
                        name: {
                          kind: "Name",
                          value: "foreachOutputDescription",
                        },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decision" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "options" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<UpdateTaskMutation, UpdateTaskMutationVariables>;
export const DeleteTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DeleteTaskMutation, DeleteTaskMutationVariables>;
export const CreateTaskResultDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateTaskResult" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "DecisionType" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "confidenceThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "probabilityThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "scoreThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "resultTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "option" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createTaskResult" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "confidenceThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "confidenceThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "probabilityThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "probabilityThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "scoreThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "scoreThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "resultTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "resultTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "option" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "option" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "confidenceThreshold" },
                },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "option" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "probabilityThreshold" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "resultTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "scoreThreshold" },
                },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "appendState" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateTaskResultMutation,
  CreateTaskResultMutationVariables
>;
export const UpdateTaskResultDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateTaskResult" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "type" } },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "DecisionType" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "confidenceThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "probabilityThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "scoreThreshold" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Float" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "resultTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "option" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateTaskResult" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "type" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "type" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "confidenceThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "confidenceThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "probabilityThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "probabilityThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "scoreThreshold" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "scoreThreshold" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "resultTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "resultTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "option" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "option" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "confidenceThreshold" },
                },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "option" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "probabilityThreshold" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "resultTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "scoreThreshold" },
                },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "appendState" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateTaskResultMutation,
  UpdateTaskResultMutationVariables
>;
export const DeleteTaskResultDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteTaskResult" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteTaskResult" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteTaskResultMutation,
  DeleteTaskResultMutationVariables
>;
export const CreateUserDecisionOptionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateUserDecisionOption" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "kind" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "UserDecisionOptionKind" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "label" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "value" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "selector" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "labelPath" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "descriptionPath" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "valuePath" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "resultTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "appendState" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "sortOrder" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createUserDecisionOption" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "kind" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "kind" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "label" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "label" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "value" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "value" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "selector" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "selector" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "labelPath" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "labelPath" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "descriptionPath" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "descriptionPath" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "valuePath" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "valuePath" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "resultTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "resultTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "appendState" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "appendState" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "sortOrder" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "sortOrder" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "kind" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "value" } },
                { kind: "Field", name: { kind: "Name", value: "selector" } },
                { kind: "Field", name: { kind: "Name", value: "labelPath" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "descriptionPath" },
                },
                { kind: "Field", name: { kind: "Name", value: "valuePath" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "resultTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "appendState" } },
                { kind: "Field", name: { kind: "Name", value: "sortOrder" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateUserDecisionOptionMutation,
  CreateUserDecisionOptionMutationVariables
>;
export const UpdateUserDecisionOptionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateUserDecisionOption" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "kind" } },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "UserDecisionOptionKind" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "label" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "value" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "selector" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "labelPath" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "descriptionPath" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "valuePath" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "resultTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "appendState" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "sortOrder" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateUserDecisionOption" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "kind" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "kind" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "label" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "label" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "value" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "value" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "selector" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "selector" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "labelPath" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "labelPath" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "descriptionPath" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "descriptionPath" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "valuePath" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "valuePath" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "resultTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "resultTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "appendState" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "appendState" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "sortOrder" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "sortOrder" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "kind" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "value" } },
                { kind: "Field", name: { kind: "Name", value: "selector" } },
                { kind: "Field", name: { kind: "Name", value: "labelPath" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "descriptionPath" },
                },
                { kind: "Field", name: { kind: "Name", value: "valuePath" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "resultTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "appendState" } },
                { kind: "Field", name: { kind: "Name", value: "sortOrder" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateUserDecisionOptionMutation,
  UpdateUserDecisionOptionMutationVariables
>;
export const DeleteUserDecisionOptionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteUserDecisionOption" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteUserDecisionOption" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteUserDecisionOptionMutation,
  DeleteUserDecisionOptionMutationVariables
>;
export const AnswerUserDecisionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "AnswerUserDecision" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "queuedTaskId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "optionId" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "answerUserDecision" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "queuedTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "queuedTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "optionId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "optionId" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "parentQueuedTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "depth" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "queued_by" } },
                { kind: "Field", name: { kind: "Name", value: "queued_at" } },
                { kind: "Field", name: { kind: "Name", value: "result" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pendingChoice" },
                },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolKey" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolConfig" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  AnswerUserDecisionMutation,
  AnswerUserDecisionMutationVariables
>;
export const DismissQueuedTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DismissQueuedTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "dismissQueuedTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "parentQueuedTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "depth" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "queued_by" } },
                { kind: "Field", name: { kind: "Name", value: "queued_at" } },
                { kind: "Field", name: { kind: "Name", value: "result" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pendingChoice" },
                },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolKey" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolConfig" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DismissQueuedTaskMutation,
  DismissQueuedTaskMutationVariables
>;
export const RetryQueuedTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RetryQueuedTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "retryQueuedTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "parentQueuedTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "depth" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "queued_by" } },
                { kind: "Field", name: { kind: "Name", value: "queued_at" } },
                { kind: "Field", name: { kind: "Name", value: "result" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pendingChoice" },
                },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolKey" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolConfig" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RetryQueuedTaskMutation,
  RetryQueuedTaskMutationVariables
>;
export const CreateQueuedTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateQueuedTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "state" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "fileIds" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "folderIds" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createQueuedTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "state" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "state" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "fileIds" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "fileIds" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "folderIds" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "folderIds" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "parentQueuedTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "depth" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "queued_by" } },
                { kind: "Field", name: { kind: "Name", value: "queued_at" } },
                { kind: "Field", name: { kind: "Name", value: "result" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pendingChoice" },
                },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolKey" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolConfig" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateQueuedTaskMutation,
  CreateQueuedTaskMutationVariables
>;
export const GetTasksDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetTasks" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "tasks" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "fallbackTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "toolKey" } },
                { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "toolOutputType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onTrueTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onFalseTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "joinTaskId" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionStateConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "canRunInParallel" },
                },
                { kind: "Field", name: { kind: "Name", value: "prioritize" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "subflowInstanceId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "subflowBoundaryRole" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "subflowBoundaryExitId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "tool" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "usesModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "outputTypes" },
                      },
                      {
                        kind: "Field",
                        name: {
                          kind: "Name",
                          value: "foreachOutputDescription",
                        },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "taskResults" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "confidenceThreshold" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "option" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "probabilityThreshold" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "resultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "scoreThreshold" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "appendState" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionOptions" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "kind" } },
                      { kind: "Field", name: { kind: "Name", value: "label" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "value" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "selector" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "labelPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "descriptionPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "valuePath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "resultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "appendState" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "sortOrder" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decision" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "options" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetTasksQuery, GetTasksQueryVariables>;
export const GetTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "fallbackTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "toolKey" } },
                { kind: "Field", name: { kind: "Name", value: "toolConfig" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "toolOutputType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onTrueTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "onFalseTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "joinTaskId" } },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionStateConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "forceUserDecideIfNoMatch" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionType" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionConfig" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "canRunInParallel" },
                },
                { kind: "Field", name: { kind: "Name", value: "prioritize" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "subflowInstanceId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "subflowBoundaryRole" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "subflowBoundaryExitId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "tool" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "key" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "usesModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "outputTypes" },
                      },
                      {
                        kind: "Field",
                        name: {
                          kind: "Name",
                          value: "foreachOutputDescription",
                        },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "taskResults" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "scoreThreshold" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "resultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "confidenceThreshold" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "option" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "probabilityThreshold" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "appendState" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "userDecisionOptions" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "kind" } },
                      { kind: "Field", name: { kind: "Name", value: "label" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "description" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "value" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "selector" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "labelPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "descriptionPath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "valuePath" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "resultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "appendState" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "sortOrder" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decision" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "options" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetTaskQuery, GetTaskQueryVariables>;
export const QueuedTaskDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "QueuedTask" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "runId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "queuedTask" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "runId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "runId" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "parentQueuedTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "forkGroupId" } },
                { kind: "Field", name: { kind: "Name", value: "forkIndex" } },
                { kind: "Field", name: { kind: "Name", value: "isJoin" } },
                { kind: "Field", name: { kind: "Name", value: "depth" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "queued_by" } },
                { kind: "Field", name: { kind: "Name", value: "queued_at" } },
                { kind: "Field", name: { kind: "Name", value: "result" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pendingChoice" },
                },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolKey" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolConfig" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<QueuedTaskQuery, QueuedTaskQueryVariables>;
export const ActiveQueuedTasksDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "ActiveQueuedTasks" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "activeQueuedTasks" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "taskId" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "parentQueuedTaskId" },
                },
                { kind: "Field", name: { kind: "Name", value: "forkGroupId" } },
                { kind: "Field", name: { kind: "Name", value: "forkIndex" } },
                { kind: "Field", name: { kind: "Name", value: "isJoin" } },
                { kind: "Field", name: { kind: "Name", value: "depth" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "runId" } },
                { kind: "Field", name: { kind: "Name", value: "queued_by" } },
                { kind: "Field", name: { kind: "Name", value: "queued_at" } },
                { kind: "Field", name: { kind: "Name", value: "result" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pendingChoice" },
                },
                { kind: "Field", name: { kind: "Name", value: "model" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "decisionModel" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "task" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "name" } },
                      { kind: "Field", name: { kind: "Name", value: "type" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolKey" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolConfig" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ActiveQueuedTasksQuery,
  ActiveQueuedTasksQueryVariables
>;
export const StandardRunHistoryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "StandardRunHistory" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "limit" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "offset" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "standardRunHistory" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "limit" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "limit" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "offset" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "offset" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "startTaskId" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "steps" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "state" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolState" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "parentQueuedTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "forkGroupId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "forkIndex" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "isJoin" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "depth" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "status" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "runId" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "queued_by" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "queued_at" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "result" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "pendingChoice" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "model" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "decisionModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "task" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "name" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "type" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "toolKey" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "toolConfig" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  StandardRunHistoryQuery,
  StandardRunHistoryQueryVariables
>;
export const QueuedTaskEventDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "subscription",
      name: { kind: "Name", value: "QueuedTaskEvent" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "queuedTaskEvent" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "message" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "queuedTask" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "taskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "state" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "toolState" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "parentQueuedTaskId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "depth" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "status" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "runId" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "queued_by" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "queued_at" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "result" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "pendingChoice" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "model" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "decisionModel" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "task" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "name" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "type" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "toolKey" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "toolConfig" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  QueuedTaskEventSubscription,
  QueuedTaskEventSubscriptionVariables
>;
export const ExportTasksDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "ExportTasks" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "taskIds" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "exportTasks" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "taskIds" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "taskIds" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ExportTasksQuery, ExportTasksQueryVariables>;
export const ImportTasksDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ImportTasks" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "data" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "reuseExisting" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "subflowId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "importTasks" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "data" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "data" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "reuseExisting" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "reuseExisting" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "subflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "subflowId" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ImportTasksMutation, ImportTasksMutationVariables>;
export const CreateCategoryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateCategory" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createCategory" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "CategoryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "CategoryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Category" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateCategoryMutation,
  CreateCategoryMutationVariables
>;
export const DeleteCategoryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteCategory" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteCategory" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteCategoryMutation,
  DeleteCategoryMutationVariables
>;
export const CreateTodoDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateTodo" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "doByDate" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "DateTime" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "actor_id" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "category" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "categories" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createTodo" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "doByDate" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "doByDate" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "actor_id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "actor_id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "category" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "category" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "categories" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "categories" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "TodoFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "TodoFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Todo" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "done" } },
          { kind: "Field", name: { kind: "Name", value: "doByDate" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "archivedAt" } },
          { kind: "Field", name: { kind: "Name", value: "archived" } },
          { kind: "Field", name: { kind: "Name", value: "authorId" } },
          { kind: "Field", name: { kind: "Name", value: "actorId" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "categories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<CreateTodoMutation, CreateTodoMutationVariables>;
export const UpdateTodoDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateTodo" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "doByDate" },
          },
          type: {
            kind: "NamedType",
            name: { kind: "Name", value: "DateTime" },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "actor_id" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "category" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "categories" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateTodo" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "doByDate" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "doByDate" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "actor_id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "actor_id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "category" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "category" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "categories" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "categories" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "TodoFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "TodoFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Todo" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "done" } },
          { kind: "Field", name: { kind: "Name", value: "doByDate" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "archivedAt" } },
          { kind: "Field", name: { kind: "Name", value: "archived" } },
          { kind: "Field", name: { kind: "Name", value: "authorId" } },
          { kind: "Field", name: { kind: "Name", value: "actorId" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "categories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<UpdateTodoMutation, UpdateTodoMutationVariables>;
export const MarkTodoDoneDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "MarkTodoDone" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "done" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "Boolean" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "markTodoDone" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "done" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "done" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "TodoFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "TodoFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Todo" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "done" } },
          { kind: "Field", name: { kind: "Name", value: "doByDate" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "archivedAt" } },
          { kind: "Field", name: { kind: "Name", value: "archived" } },
          { kind: "Field", name: { kind: "Name", value: "authorId" } },
          { kind: "Field", name: { kind: "Name", value: "actorId" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "categories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  MarkTodoDoneMutation,
  MarkTodoDoneMutationVariables
>;
export const DeleteTodoDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteTodo" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteTodo" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DeleteTodoMutation, DeleteTodoMutationVariables>;
export const ArchiveTodoDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ArchiveTodo" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "archived" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "archiveTodo" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "archived" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "archived" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "TodoFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "TodoFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Todo" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "done" } },
          { kind: "Field", name: { kind: "Name", value: "doByDate" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "archivedAt" } },
          { kind: "Field", name: { kind: "Name", value: "archived" } },
          { kind: "Field", name: { kind: "Name", value: "authorId" } },
          { kind: "Field", name: { kind: "Name", value: "actorId" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "categories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ArchiveTodoMutation, ArchiveTodoMutationVariables>;
export const GetTodosDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetTodos" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "includeArchived" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Boolean" } },
          defaultValue: { kind: "BooleanValue", value: false },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "category" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "categories" },
          },
          type: {
            kind: "ListType",
            type: {
              kind: "NonNullType",
              type: {
                kind: "NamedType",
                name: { kind: "Name", value: "String" },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getTodos" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "includeArchived" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "includeArchived" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "category" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "category" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "categories" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "categories" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "TodoFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "TodoFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Todo" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "done" } },
          { kind: "Field", name: { kind: "Name", value: "doByDate" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "archivedAt" } },
          { kind: "Field", name: { kind: "Name", value: "archived" } },
          { kind: "Field", name: { kind: "Name", value: "authorId" } },
          { kind: "Field", name: { kind: "Name", value: "actorId" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "categories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetTodosQuery, GetTodosQueryVariables>;
export const GetCategoriesDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetCategories" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getCategories" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "CategoryFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "CategoryFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Category" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "ownerId" } },
          { kind: "Field", name: { kind: "Name", value: "createdAt" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetCategoriesQuery, GetCategoriesQueryVariables>;
export const TestToolDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "TestTool" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "state" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolConfig" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "model" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "decisionModel" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "toolState" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "outputType" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "testTool" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "state" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "state" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolConfig" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolConfig" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "model" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "model" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "decisionModel" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "decisionModel" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "toolState" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "toolState" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "outputType" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "outputType" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "summary" } },
                { kind: "Field", name: { kind: "Name", value: "state" } },
                { kind: "Field", name: { kind: "Name", value: "toolState" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<TestToolMutation, TestToolMutationVariables>;
export const GetToolsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetTools" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "tools" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "category" } },
                { kind: "Field", name: { kind: "Name", value: "inputMode" } },
                { kind: "Field", name: { kind: "Name", value: "inputSchema" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputDescription" },
                },
                { kind: "Field", name: { kind: "Name", value: "usesModel" } },
                { kind: "Field", name: { kind: "Name", value: "outputTypes" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "foreachOutputDescription" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "exampleConfig" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetToolsQuery, GetToolsQueryVariables>;
export const GetToolDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetTool" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "key" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "getTool" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "key" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "key" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "key" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "description" } },
                { kind: "Field", name: { kind: "Name", value: "category" } },
                { kind: "Field", name: { kind: "Name", value: "inputMode" } },
                { kind: "Field", name: { kind: "Name", value: "inputSchema" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "outputDescription" },
                },
                { kind: "Field", name: { kind: "Name", value: "usesModel" } },
                { kind: "Field", name: { kind: "Name", value: "outputTypes" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "foreachOutputDescription" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "exampleConfig" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetToolQuery, GetToolQueryVariables>;
export const AdminUsersDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "AdminUsers" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "adminUsers" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "email" } },
                { kind: "Field", name: { kind: "Name", value: "isAdmin" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<AdminUsersQuery, AdminUsersQueryVariables>;
export const SetUserAdminDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "SetUserAdmin" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "isAdmin" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "Boolean" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "setUserAdmin" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "isAdmin" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "isAdmin" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "email" } },
                { kind: "Field", name: { kind: "Name", value: "isAdmin" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SetUserAdminMutation,
  SetUserAdminMutationVariables
>;
export const LoginDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Login" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "email" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "password" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "login" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "email" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "email" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "password" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "password" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<LoginMutation, LoginMutationVariables>;
export const MyMutationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "MyMutation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "email" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "password" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createUser" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "email" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "email" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "password" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "password" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<MyMutationMutation, MyMutationMutationVariables>;
export const UpdateUserSettingsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "UpdateUserSettings" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultTaskId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultDecisionModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultVisionModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "defaultOcrModelName" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateUserSettings" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultTaskId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultTaskId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultModelName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultDecisionModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultDecisionModelName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultVisionModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultVisionModelName" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "defaultOcrModelName" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "defaultOcrModelName" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "userId" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultTaskId" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultDecisionModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultVisionModelName" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "defaultOcrModelName" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateUserSettingsMutation,
  UpdateUserSettingsMutationVariables
>;
export const GetUsersDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetUsers" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "users" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetUsersQuery, GetUsersQueryVariables>;
export const GetMeDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetMe" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "me" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "email" } },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "name" } },
                { kind: "Field", name: { kind: "Name", value: "isAdmin" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "settings" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "defaultTaskId" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "defaultModelName" },
                      },
                      {
                        kind: "Field",
                        name: {
                          kind: "Name",
                          value: "defaultDecisionModelName",
                        },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "defaultVisionModelName" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "defaultOcrModelName" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetMeQuery, GetMeQueryVariables>;
