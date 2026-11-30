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
