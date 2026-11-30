import { gql } from "../__generated__";

export const ME = gql(/* GraphQL */ `
  query GetMe {
    me {
      email
      id
      name
      isAdmin
      settings {
        defaultTaskId
        autoImprovement
        defaultModelName
        defaultDecisionModelName
        defaultVisionModelName
        defaultOcrModelName
      }
    }
  }
`);
