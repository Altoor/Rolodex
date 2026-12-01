import { gql } from "../__generated__";

export const SUBFLOWS = gql(/* GraphQL */ `
  query GetSubflows {
    subflows {
      id
      name
      key
      version
      definition
      inputMappings
      outputMappings
      maxDepth
      createdAt
      updatedAt
    }
  }
`);

export const SUBFLOW = gql(/* GraphQL */ `
  query GetSubflow($id: Int!) {
    subflow(id: $id) {
      id
      name
      key
      version
      definition
      inputMappings
      outputMappings
      maxDepth
      createdAt
      updatedAt
    }
  }
`);

export const SUBFLOW_DEFINITION = gql(/* GraphQL */ `
  query SubflowDefinition($id: Int!) {
    subflowDefinition(id: $id)
  }
`);
