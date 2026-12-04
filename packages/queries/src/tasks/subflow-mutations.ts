import { gql } from "../__generated__";

export const CREATE_SUBFLOW = gql(/* GraphQL */ `
  mutation CreateSubflow(
    $key: String!
    $name: String!
    $definition: JSON!
    $inputMappings: JSON
    $outputMappings: JSON
    $maxDepth: Int
  ) {
    createSubflow(
      key: $key
      name: $name
      definition: $definition
      inputMappings: $inputMappings
      outputMappings: $outputMappings
      maxDepth: $maxDepth
    ) {
      id
      name
      key
      version
      definition
      inputMappings
      outputMappings
      maxDepth
    }
  }
`);

export const UPDATE_SUBFLOW = gql(/* GraphQL */ `
  mutation UpdateSubflow(
    $id: Int!
    $name: String
    $definition: JSON
    $inputMappings: JSON
    $outputMappings: JSON
    $maxDepth: Int
    $key: String
  ) {
    updateSubflow(
      id: $id
      name: $name
      definition: $definition
      inputMappings: $inputMappings
      outputMappings: $outputMappings
      maxDepth: $maxDepth
      key: $key
    ) {
      id
      name
      key
      version
      definition
      inputMappings
      outputMappings
      maxDepth
    }
  }
`);

export const DELETE_SUBFLOW = gql(/* GraphQL */ `
  mutation DeleteSubflow($id: Int!) {
    deleteSubflow(id: $id)
  }
`);

export const DISSOLVE_SUBFLOW = gql(/* GraphQL */ `
  mutation DissolveSubflow($id: Int!) {
    dissolveSubflow(id: $id)
  }
`);

export const CLONE_SUBFLOW = gql(/* GraphQL */ `
  mutation CloneSubflow($id: Int!) {
    cloneSubflow(id: $id) {
      id
      name
      key
      version
    }
  }
`);

export const EXPORT_SUBFLOW = gql(/* GraphQL */ `
  mutation ExportSubflow($id: Int!) {
    exportSubflow(id: $id)
  }
`);

export const IMPORT_SUBFLOW = gql(/* GraphQL */ `
  mutation ImportSubflow($file: JSON!) {
    importSubflow(file: $file) {
      id
      name
      key
      version
      definition
    }
  }
`);

export const CREATE_SUBFLOW_INSTANCE = gql(/* GraphQL */ `
  mutation CreateSubflowInstance(
    $subflowId: Int!
    $name: String
    $positionX: Float
    $positionY: Float
  ) {
    createSubflowInstance(
      subflowId: $subflowId
      name: $name
      positionX: $positionX
      positionY: $positionY
    ) {
      id
      subflowId
      name
      positionX
      positionY
      entryTaskId
      entryTemplateTaskId
      exits
    }
  }
`);

export const CREATE_STANDARD_SUBFLOW_INSTANCE = gql(/* GraphQL */ `
  mutation CreateStandardSubflowInstance(
    $sourceKey: String!
    $name: String
    $positionX: Float
    $positionY: Float
  ) {
    createStandardSubflowInstance(
      sourceKey: $sourceKey
      name: $name
      positionX: $positionX
      positionY: $positionY
    ) {
      id
      subflowId
      name
      positionX
      positionY
      entryTaskId
      entryTemplateTaskId
      exits
    }
  }
`);

export const DELETE_SUBFLOW_INSTANCE = gql(/* GraphQL */ `
  mutation DeleteSubflowInstance($id: Int!) {
    deleteSubflowInstance(id: $id)
  }
`);

export const UPDATE_SUBFLOW_INSTANCE = gql(/* GraphQL */ `
  mutation UpdateSubflowInstance(
    $id: Int!
    $name: String
    $positionX: Float
    $positionY: Float
  ) {
    updateSubflowInstance(
      id: $id
      name: $name
      positionX: $positionX
      positionY: $positionY
    ) {
      id
      name
      positionX
      positionY
    }
  }
`);

export const FORK_SUBFLOW = gql(/* GraphQL */ `
  mutation ForkSubflow($id: Int!, $name: String) {
    forkSubflow(id: $id, name: $name) {
      id
      name
      key
      version
      definition
    }
  }
`);
