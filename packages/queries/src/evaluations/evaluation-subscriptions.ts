import { gql } from "../__generated__";

export const SUBFLOW_BUILD_EVENT = gql(/* GraphQL */ `
  subscription SubflowBuildEvent($jobId: String!) {
    subflowBuildEvent(jobId: $jobId) {
      jobId
      sequence
      kind
      message
      attempt
      maxAttempts
      thinking
      detail
      createdAt
      result {
        name
        key
        description
        definition
        preview
        testInput
        expected
        passed
        score
        output
        toolCalls
        steps
        metrics
        warnings
        error
        generationModel
        decisionModel
        judgeModel
        attempt
      }
    }
  }
`);
