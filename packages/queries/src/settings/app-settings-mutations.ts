import { gql } from "../__generated__";

export const UPDATE_APP_SETTINGS = gql(/* GraphQL */ `
  mutation UpdateAppSettings(
    $ollamaBaseUrl: String
    $transcriberBackend: TranscriberBackend
    $whisperApiUrl: String
    $whisperModel: String
    $maxParallelTasks: Int
    $ollamaKeepAlive: String
    $preloadModels: Boolean
    $warmModelsOnStartup: Boolean
    $defaultTaskId: Int
    $defaultModelName: String
    $defaultDecisionModelName: String
    $defaultVisionModelName: String
    $defaultOcrModelName: String
  ) {
    updateAppSettings(
      ollamaBaseUrl: $ollamaBaseUrl
      transcriberBackend: $transcriberBackend
      whisperApiUrl: $whisperApiUrl
      whisperModel: $whisperModel
      maxParallelTasks: $maxParallelTasks
      ollamaKeepAlive: $ollamaKeepAlive
      preloadModels: $preloadModels
      warmModelsOnStartup: $warmModelsOnStartup
      defaultTaskId: $defaultTaskId
      defaultModelName: $defaultModelName
      defaultDecisionModelName: $defaultDecisionModelName
      defaultVisionModelName: $defaultVisionModelName
      defaultOcrModelName: $defaultOcrModelName
    ) {
      ollamaBaseUrl
      transcriberBackend
      whisperApiUrl
      whisperModel
      maxParallelTasks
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
