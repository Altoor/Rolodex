import { gql } from "../__generated__";

export const CREATE_EVALUATION = gql(/* GraphQL */ `
  mutation CreateEvaluation(
    $name: String!
    $description: String
    $targetKind: String!
    $targetKey: String!
    $targetName: String
    $targetVersion: Int
    $state: String
    $toolConfig: JSON
    $fileIds: [Int!]
    $todos: JSON
    $expected: JSON
    $generationModel: String
    $decisionModel: String
    $judgeModel: String
    $passThreshold: Float
    $autoRunEnabled: Boolean
    $autoRunFrequency: String
    $autoRunHour: Int
    $autoRunWeekday: Int
  ) {
    createEvaluation(
      name: $name
      description: $description
      targetKind: $targetKind
      targetKey: $targetKey
      targetName: $targetName
      targetVersion: $targetVersion
      state: $state
      toolConfig: $toolConfig
      fileIds: $fileIds
      todos: $todos
      expected: $expected
      generationModel: $generationModel
      decisionModel: $decisionModel
      judgeModel: $judgeModel
      passThreshold: $passThreshold
      autoRunEnabled: $autoRunEnabled
      autoRunFrequency: $autoRunFrequency
      autoRunHour: $autoRunHour
      autoRunWeekday: $autoRunWeekday
    ) {
      ...EvaluationFields
    }
  }
`);

export const UPDATE_EVALUATION = gql(/* GraphQL */ `
  mutation UpdateEvaluation(
    $id: Int!
    $name: String!
    $description: String
    $targetKind: String!
    $targetKey: String!
    $targetName: String
    $targetVersion: Int
    $state: String
    $toolConfig: JSON
    $fileIds: [Int!]
    $todos: JSON
    $expected: JSON
    $generationModel: String
    $decisionModel: String
    $judgeModel: String
    $passThreshold: Float
    $autoRunEnabled: Boolean
    $autoRunFrequency: String
    $autoRunHour: Int
    $autoRunWeekday: Int
  ) {
    updateEvaluation(
      id: $id
      name: $name
      description: $description
      targetKind: $targetKind
      targetKey: $targetKey
      targetName: $targetName
      targetVersion: $targetVersion
      state: $state
      toolConfig: $toolConfig
      fileIds: $fileIds
      todos: $todos
      expected: $expected
      generationModel: $generationModel
      decisionModel: $decisionModel
      judgeModel: $judgeModel
      passThreshold: $passThreshold
      autoRunEnabled: $autoRunEnabled
      autoRunFrequency: $autoRunFrequency
      autoRunHour: $autoRunHour
      autoRunWeekday: $autoRunWeekday
    ) {
      ...EvaluationFields
    }
  }
`);

export const DELETE_EVALUATION = gql(/* GraphQL */ `
  mutation DeleteEvaluation($id: Int!) {
    deleteEvaluation(id: $id)
  }
`);

export const CREATE_EVALUATION_ATTACHMENT = gql(/* GraphQL */ `
  mutation CreateEvaluationAttachment(
    $evaluationId: Int!
    $name: String!
    $content: String!
    $contentType: String
  ) {
    createEvaluationAttachment(
      evaluationId: $evaluationId
      name: $name
      content: $content
      contentType: $contentType
    ) {
      id
      name
      contentType
      size
      createdAt
    }
  }
`);

export const DELETE_EVALUATION_ATTACHMENT = gql(/* GraphQL */ `
  mutation DeleteEvaluationAttachment($id: Int!) {
    deleteEvaluationAttachment(id: $id)
  }
`);

export const SET_EVALUATION_AUTO_RUN = gql(/* GraphQL */ `
  mutation SetEvaluationAutoRun(
    $id: Int!
    $enabled: Boolean!
    $frequency: String
    $hour: Int
    $weekday: Int
  ) {
    setEvaluationAutoRun(
      id: $id
      enabled: $enabled
      frequency: $frequency
      hour: $hour
      weekday: $weekday
    ) {
      ...EvaluationFields
    }
  }
`);

export const RUN_EVALUATION = gql(/* GraphQL */ `
  mutation RunEvaluation($id: Int!, $mode: String) {
    runEvaluation(id: $id, mode: $mode) {
      ...EvaluationRunFields
    }
  }
`);

export const RUN_ALL_EVALUATIONS = gql(/* GraphQL */ `
  mutation RunAllEvaluations($mode: String) {
    runAllEvaluations(mode: $mode) {
      runs {
        ...EvaluationRunFields
      }
      errors
    }
  }
`);
