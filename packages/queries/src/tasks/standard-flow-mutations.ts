import { gql } from "../__generated__";

export const SYNC_STANDARD_FLOWS = gql(/* GraphQL */ `
  mutation SyncStandardFlows {
    syncStandardFlows {
      added
      updated
      skippedCustomized
      upToDate
      conflicts
    }
  }
`);

export const RESET_SUBFLOW_TO_STANDARD = gql(/* GraphQL */ `
  mutation ResetSubflowToStandard($subflowId: Int!, $version: Int) {
    resetSubflowToStandard(subflowId: $subflowId, version: $version) {
      id
      name
      key
      version
      definition
      inputMappings
      outputMappings
      maxDepth
      sourceKey
      sourceVersion
      customized
      dismissedVersion
    }
  }
`);

export const KEEP_MY_STANDARD_FLOW = gql(/* GraphQL */ `
  mutation KeepMyStandardFlow($subflowId: Int!, $version: Int) {
    keepMyStandardFlow(subflowId: $subflowId, version: $version) {
      id
      name
      key
      version
      sourceKey
      sourceVersion
      customized
      dismissedVersion
    }
  }
`);

export const RESTORE_STANDARD_FLOW = gql(/* GraphQL */ `
  mutation RestoreStandardFlow($sourceKey: String!) {
    restoreStandardFlow(sourceKey: $sourceKey) {
      added
      updated
      skippedCustomized
      upToDate
      conflicts
    }
  }
`);

export const PUBLISH_STANDARD_FLOW_FROM_SUBFLOW = gql(/* GraphQL */ `
  mutation PublishStandardFlowFromSubflow(
    $subflowId: Int!
    $key: String
    $name: String
    $description: String
    $notes: String
    $applyToUsers: Boolean
  ) {
    publishStandardFlowFromSubflow(
      subflowId: $subflowId
      key: $key
      name: $name
      description: $description
      notes: $notes
      applyToUsers: $applyToUsers
    ) {
      created
      filePath
      fileWarning
      flow {
        key
        name
        versionCount
        latestVersion {
          id
          version
          contentHash
        }
      }
      version {
        id
        version
        contentHash
      }
      applied
    }
  }
`);

export const PUBLISH_STANDARD_FLOW_VERSION = gql(/* GraphQL */ `
  mutation PublishStandardFlowVersion(
    $key: String!
    $name: String
    $description: String
    $kind: String
    $definition: JSON!
    $inputMappings: JSON
    $outputMappings: JSON
    $maxDepth: Int
    $notes: String
    $applyToUsers: Boolean
  ) {
    publishStandardFlowVersion(
      key: $key
      name: $name
      description: $description
      kind: $kind
      definition: $definition
      inputMappings: $inputMappings
      outputMappings: $outputMappings
      maxDepth: $maxDepth
      notes: $notes
      applyToUsers: $applyToUsers
    ) {
      created
      flow {
        key
        name
        versionCount
        latestVersion {
          id
          version
          contentHash
        }
      }
      version {
        id
        version
        contentHash
      }
      applied
    }
  }
`);
