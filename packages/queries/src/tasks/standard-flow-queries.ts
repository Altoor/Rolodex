import { gql } from "../__generated__";

export const STANDARD_FLOW_UPDATES = gql(/* GraphQL */ `
  query StandardFlowUpdates {
    standardFlowUpdates {
      subflowId
      sourceKey
      name
      currentVersion
      availableVersion
      customized
      dismissed
      needsReview
    }
  }
`);

export const STANDARD_FLOW_REVIEW = gql(/* GraphQL */ `
  query StandardFlowReview($subflowId: Int!, $version: Int) {
    standardFlowReview(subflowId: $subflowId, version: $version) {
      subflowId
      sourceKey
      name
      currentVersion
      targetVersion
      customized
      changes
      currentContent
      standardContent
    }
  }
`);

export const STANDARD_FLOWS = gql(/* GraphQL */ `
  query StandardFlows {
    standardFlows {
      key
      name
      description
      kind
      versionCount
      updatedAt
      latestVersion {
        id
        version
        name
        contentHash
        notes
        publishedAt
      }
    }
  }
`);

export const STANDARD_FLOW_VERSIONS = gql(/* GraphQL */ `
  query StandardFlowVersions($key: String!) {
    standardFlowVersions(key: $key) {
      id
      version
      name
      contentHash
      notes
      publishedAt
    }
  }
`);
