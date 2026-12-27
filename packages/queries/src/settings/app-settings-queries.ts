import { gql } from "../__generated__";

export const APP_SETTINGS = gql(/* GraphQL */ `
  query AppSettings {
    appSettings {
      ollamaBaseUrl
      transcriberBackend
      whisperApiUrl
      whisperModel
      maxParallelTasks
      maxChainDepth
      ollamaKeepAlive
      preloadModels
      warmModelsOnStartup
      defaultTaskId
      defaultModelName
      defaultDecisionModelName
      defaultVisionModelName
      defaultOcrModelName
      updatedAt
    }
  }
`);
