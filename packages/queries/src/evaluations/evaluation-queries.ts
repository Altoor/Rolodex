import { gql } from "../__generated__";

export const EVALUATION_FIELDS = gql(/* GraphQL */ `
  fragment EvaluationFields on Evaluation {
    id
    name
    description
    targetKind
    targetKey
    targetName
    targetVersion
    state
    toolConfig
    fileIds
    todos
    attachments {
      id
      name
      contentType
      size
      createdAt
    }
    expected
    generationModel
    decisionModel
    judgeModel
    passThreshold
    autoRunEnabled
    autoRunFrequency
    autoRunHour
    autoRunWeekday
    autoRunNextAt
    lastRunId
    lastRunAt
    createdAt
    updatedAt
    lastRun {
      id
      status
      summary
      finishedAt
    }
  }
`);

export const EVALUATION_RUN_FIELDS = gql(/* GraphQL */ `
  fragment EvaluationRunFields on EvaluationRun {
    id
    evaluationId
    dataset
    targetKind
    targetKey
    targetVersion
    generationModel
    judgeModel
    metricProvider
    status
    summary
    error
    startedAt
    finishedAt
    cases {
      id
      runId
      caseId
      caseName
      passed
      metrics
      actual
      expected
      error
      latencyMs
    }
  }
`);

export const EVALUATIONS = gql(/* GraphQL */ `
  query GetEvaluations {
    evaluations {
      ...EvaluationFields
    }
  }
`);

export const EVALUATION_TARGETS = gql(/* GraphQL */ `
  query GetEvaluationTargets {
    evaluationTargets {
      targetKind
      key
      name
      description
      targetVersion
      options
    }
  }
`);

export const EVALUATION_FILES = gql(/* GraphQL */ `
  query GetEvaluationFiles {
    evaluationFiles {
      id
      name
      path
      fileType
    }
  }
`);

export const EVALUATION_STATS = gql(/* GraphQL */ `
  query GetEvaluationStats {
    evaluationStats {
      totalEvaluations
      scheduledEvaluations
      totalRuns
      completedRuns
      failedRuns
      passRate
      averageScore
      lastRunAt
      recentRuns {
        id
        evaluationId
        status
        summary
        error
        startedAt
        finishedAt
      }
    }
  }
`);

export const EVALUATION_RUNS = gql(/* GraphQL */ `
  query GetEvaluationRuns($evaluationId: Int!, $limit: Int) {
    evaluationRuns(evaluationId: $evaluationId, limit: $limit) {
      ...EvaluationRunFields
    }
  }
`);
