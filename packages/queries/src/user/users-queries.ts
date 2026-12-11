import { gql } from "../__generated__";

/**
 * Accounts that can be assigned work. Deliberately limited to id and name so
 * the same directory can back pickers and tool prompts without exposing email.
 */
export const GET_USERS = gql(/* GraphQL */ `
  query GetUsers {
    users {
      id
      name
    }
  }
`);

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
