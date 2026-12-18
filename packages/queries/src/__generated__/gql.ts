/* eslint-disable */
import * as types from "./graphql";
import { TypedDocumentNode as DocumentNode } from "@graphql-typed-document-node/core";

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
  "\n  query ApiEndpoints {\n    apiEndpoints {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n": typeof types.ApiEndpointsDocument;
  "\n  query ApiRequests($endpointId: ID!, $limit: Int) {\n    apiRequests(endpointId: $endpointId, limit: $limit) {\n      id\n      endpointId\n      runId\n      createdAt\n      status\n    }\n  }\n": typeof types.ApiRequestsDocument;
  "\n  mutation CreateApiEndpoint(\n    $name: String!\n    $taskId: Int!\n    $description: String\n    $stateField: String\n    $slug: String\n  ) {\n    createApiEndpoint(\n      name: $name\n      taskId: $taskId\n      description: $description\n      stateField: $stateField\n      slug: $slug\n    ) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n": typeof types.CreateApiEndpointDocument;
  "\n  mutation UpdateApiEndpoint(\n    $id: ID!\n    $name: String\n    $description: String\n    $taskId: Int\n    $stateField: String\n    $enabled: Boolean\n    $slug: String\n  ) {\n    updateApiEndpoint(\n      id: $id\n      name: $name\n      description: $description\n      taskId: $taskId\n      stateField: $stateField\n      enabled: $enabled\n      slug: $slug\n    ) {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n": typeof types.UpdateApiEndpointDocument;
  "\n  mutation RotateApiEndpointKey($id: ID!) {\n    rotateApiEndpointKey(id: $id) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n": typeof types.RotateApiEndpointKeyDocument;
  "\n  mutation DeleteApiEndpoint($id: ID!) {\n    deleteApiEndpoint(id: $id)\n  }\n": typeof types.DeleteApiEndpointDocument;
  "\n  query StandardApiKey {\n    standardApiKey {\n      keyPrefix\n      keyLastFour\n      createdAt\n      updatedAt\n    }\n  }\n": typeof types.StandardApiKeyDocument;
  "\n  mutation RotateStandardApiKey {\n    rotateStandardApiKey {\n      standardApiKey {\n        keyPrefix\n        keyLastFour\n        createdAt\n        updatedAt\n      }\n      apiKey\n    }\n  }\n": typeof types.RotateStandardApiKeyDocument;
  "\n  mutation createSystemOneChoiceDescision(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $name: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    createDecision(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n": typeof types.CreateSystemOneChoiceDescisionDocument;
  "\n  mutation updateSystemOneChoiceDescision(\n    $id: Int!\n    $decisionPremise: String\n    $instruction: String\n    $type: DecisionType\n    $name: String\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    updateDecision(\n      id: $id\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n": typeof types.UpdateSystemOneChoiceDescisionDocument;
  "\n  mutation deleteSystemOneChoiceDescision($id: Int!) {\n    deleteDecision(id: $id)\n  }\n": typeof types.DeleteSystemOneChoiceDescisionDocument;
  "\n  query systemOneChoiceQuery(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $state: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    systemOnePrompt(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      state: $state\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      answer\n      model\n    }\n  }\n": typeof types.SystemOneChoiceQueryDocument;
  "\n  query Decisions {\n    decisions {\n      type\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n": typeof types.DecisionsDocument;
  "\n  query Decision($id: Int!) {\n    getDecision(id: $id) {\n      type\n      options\n      optionDescriptions\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n": typeof types.DecisionDocument;
  "\n  mutation CreateEvaluation(\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    createEvaluation(\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n": typeof types.CreateEvaluationDocument;
  "\n  mutation UpdateEvaluation(\n    $id: Int!\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    updateEvaluation(\n      id: $id\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n": typeof types.UpdateEvaluationDocument;
  "\n  mutation DeleteEvaluation($id: Int!) {\n    deleteEvaluation(id: $id)\n  }\n": typeof types.DeleteEvaluationDocument;
  "\n  mutation CreateEvaluationAttachment(\n    $evaluationId: Int!\n    $name: String!\n    $content: String!\n    $contentType: String\n  ) {\n    createEvaluationAttachment(\n      evaluationId: $evaluationId\n      name: $name\n      content: $content\n      contentType: $contentType\n    ) {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n  }\n": typeof types.CreateEvaluationAttachmentDocument;
  "\n  mutation DeleteEvaluationAttachment($id: Int!) {\n    deleteEvaluationAttachment(id: $id)\n  }\n": typeof types.DeleteEvaluationAttachmentDocument;
  "\n  mutation SetEvaluationAutoRun(\n    $id: Int!\n    $enabled: Boolean!\n    $frequency: String\n    $hour: Int\n    $weekday: Int\n  ) {\n    setEvaluationAutoRun(\n      id: $id\n      enabled: $enabled\n      frequency: $frequency\n      hour: $hour\n      weekday: $weekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n": typeof types.SetEvaluationAutoRunDocument;
  "\n  mutation RunEvaluation($id: Int!, $mode: String) {\n    runEvaluation(id: $id, mode: $mode) {\n      ...EvaluationRunFields\n    }\n  }\n": typeof types.RunEvaluationDocument;
  "\n  mutation RunAllEvaluations($mode: String) {\n    runAllEvaluations(mode: $mode) {\n      runs {\n        ...EvaluationRunFields\n      }\n      errors\n    }\n  }\n": typeof types.RunAllEvaluationsDocument;
  "\n  mutation BuildSubflowFromDescription(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    buildSubflowFromDescription(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      name\n      key\n      description\n      definition\n      preview\n      testInput\n      expected\n      passed\n      score\n      output\n      toolCalls\n      steps\n      metrics\n      warnings\n      error\n      generationModel\n      decisionModel\n      judgeModel\n      attempt\n    }\n  }\n": typeof types.BuildSubflowFromDescriptionDocument;
  "\n  mutation StartSubflowBuild(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    startSubflowBuild(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n": typeof types.StartSubflowBuildDocument;
  "\n  mutation ContinueSubflowBuild($jobId: String!, $extraAttempts: Int) {\n    continueSubflowBuild(jobId: $jobId, extraAttempts: $extraAttempts) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n": typeof types.ContinueSubflowBuildDocument;
  "\n  mutation SaveGeneratedSubflow(\n    $name: String!\n    $key: String\n    $description: String\n    $definition: JSON!\n  ) {\n    saveGeneratedSubflow(\n      name: $name\n      key: $key\n      description: $description\n      definition: $definition\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n": typeof types.SaveGeneratedSubflowDocument;
  "\n  fragment EvaluationFields on Evaluation {\n    id\n    name\n    description\n    targetKind\n    targetKey\n    targetName\n    targetVersion\n    state\n    toolConfig\n    fileIds\n    todos\n    attachments {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n    expected\n    generationModel\n    decisionModel\n    judgeModel\n    passThreshold\n    autoRunEnabled\n    autoRunFrequency\n    autoRunHour\n    autoRunWeekday\n    autoRunNextAt\n    lastRunId\n    lastRunAt\n    createdAt\n    updatedAt\n    lastRun {\n      id\n      status\n      summary\n      finishedAt\n    }\n  }\n": typeof types.EvaluationFieldsFragmentDoc;
  "\n  fragment EvaluationRunFields on EvaluationRun {\n    id\n    evaluationId\n    dataset\n    targetKind\n    targetKey\n    targetVersion\n    generationModel\n    judgeModel\n    metricProvider\n    status\n    summary\n    error\n    startedAt\n    finishedAt\n    cases {\n      id\n      runId\n      caseId\n      caseName\n      passed\n      metrics\n      actual\n      expected\n      error\n      latencyMs\n    }\n  }\n": typeof types.EvaluationRunFieldsFragmentDoc;
  "\n  query GetEvaluations {\n    evaluations {\n      ...EvaluationFields\n    }\n  }\n": typeof types.GetEvaluationsDocument;
  "\n  query GetEvaluationTargets {\n    evaluationTargets {\n      targetKind\n      key\n      name\n      description\n      targetVersion\n      options\n    }\n  }\n": typeof types.GetEvaluationTargetsDocument;
  "\n  query GetEvaluationFiles {\n    evaluationFiles {\n      id\n      name\n      path\n      fileType\n    }\n  }\n": typeof types.GetEvaluationFilesDocument;
  "\n  query GetEvaluationStats {\n    evaluationStats {\n      totalEvaluations\n      scheduledEvaluations\n      totalRuns\n      completedRuns\n      failedRuns\n      passRate\n      averageScore\n      lastRunAt\n      recentRuns {\n        id\n        evaluationId\n        status\n        summary\n        error\n        startedAt\n        finishedAt\n      }\n    }\n  }\n": typeof types.GetEvaluationStatsDocument;
  "\n  query GetEvaluationRuns($evaluationId: Int!, $limit: Int) {\n    evaluationRuns(evaluationId: $evaluationId, limit: $limit) {\n      ...EvaluationRunFields\n    }\n  }\n": typeof types.GetEvaluationRunsDocument;
  "\n  subscription SubflowBuildEvent($jobId: String!) {\n    subflowBuildEvent(jobId: $jobId) {\n      jobId\n      sequence\n      kind\n      message\n      attempt\n      maxAttempts\n      thinking\n      detail\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n    }\n  }\n": typeof types.SubflowBuildEventDocument;
  "\n  mutation CreateFileEntry(\n    $kind: FileEntryKind!\n    $parentId: Int\n    $name: String!\n    $description: String\n    $content: String\n    $private: Boolean\n    $root: Boolean\n  ) {\n    createFileEntry(\n      kind: $kind\n      parentId: $parentId\n      name: $name\n      description: $description\n      content: $content\n      private: $private\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n": typeof types.CreateFileEntryDocument;
  "\n  mutation UpdateFileEntry(\n    $id: Int!\n    $name: String\n    $description: String\n    $parentId: Int\n    $private: Boolean\n    $root: Boolean\n  ) {\n    updateFileEntry(\n      id: $id\n      name: $name\n      description: $description\n      parentId: $parentId\n      private: $private\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n": typeof types.UpdateFileEntryDocument;
  "\n  mutation DeleteFileEntry($id: Int!, $recursive: Boolean = false) {\n    deleteFileEntry(id: $id, recursive: $recursive)\n  }\n": typeof types.DeleteFileEntryDocument;
  "\n  mutation WriteFileText($id: Int!, $content: String!) {\n    writeFileText(id: $id, content: $content) {\n      ...FileEntryFields\n    }\n  }\n": typeof types.WriteFileTextDocument;
  "\n  mutation UploadFiles($files: [File!]!, $parentId: Int) {\n    uploadFiles(files: $files, parentId: $parentId) {\n      ...FileEntryFields\n    }\n  }\n": typeof types.UploadFilesDocument;
  "\n  mutation IndexFileTree($path: String, $apply: Boolean) {\n    indexFileTree(path: $path, apply: $apply)\n  }\n": typeof types.IndexFileTreeDocument;
  "\n  fragment FileEntryFields on FileEntry {\n    id\n    parentId\n    kind\n    name\n    description\n    path\n    ownerId\n    private\n    readOnly\n    root\n    fileType\n    mimeType\n    size\n    contentHash\n    lastEditedAt\n    filesystemModifiedAt\n    createdAt\n    updatedAt\n    deletedAt\n  }\n": typeof types.FileEntryFieldsFragmentDoc;
  "\n  query GetFileEntries($parentId: Int, $includeDeleted: Boolean = false) {\n    fileEntries(parentId: $parentId, includeDeleted: $includeDeleted) {\n      ...FileEntryFields\n    }\n  }\n": typeof types.GetFileEntriesDocument;
  "\n  query GetFileEntry($id: Int!) {\n    getFileEntry(id: $id) {\n      ...FileEntryFields\n    }\n  }\n": typeof types.GetFileEntryDocument;
  "\n  query GetFileText($id: Int!, $maxBytes: Int) {\n    getFileText(id: $id, maxBytes: $maxBytes)\n  }\n": typeof types.GetFileTextDocument;
  "\n  query CreateFileViewToken($id: Int!) {\n    createFileViewToken(id: $id) {\n      url\n      expiresAt\n    }\n  }\n": typeof types.CreateFileViewTokenDocument;
  "\n  subscription FileEntryEvent {\n    fileEntryEvent {\n      type\n      id\n      parentId\n      path\n      at\n    }\n  }\n": typeof types.FileEntryEventDocument;
  "\n  mutation UpdateModelDescription($name: String!, $description: String!) {\n    updateModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n": typeof types.UpdateModelDescriptionDocument;
  "\n  mutation CreateModelDescription($name: String!, $description: String) {\n    createModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n": typeof types.CreateModelDescriptionDocument;
  "\n  query GetModels {\n    models {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n": typeof types.GetModelsDocument;
  "\n  query GetInstalledModels {\n    installedModels {\n      name\n      description\n      pulled\n    }\n  }\n": typeof types.GetInstalledModelsDocument;
  "\n  subscription PullModel($name: String!) {\n    installModel(name: $name) {\n      completed\n      digest\n      status\n      total\n    }\n  }\n": typeof types.PullModelDocument;
  "\n  mutation UpdateAppSettings(\n    $ollamaBaseUrl: String\n    $transcriberBackend: TranscriberBackend\n    $whisperApiUrl: String\n    $whisperModel: String\n    $maxParallelTasks: Int\n    $ollamaKeepAlive: String\n    $preloadModels: Boolean\n    $warmModelsOnStartup: Boolean\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateAppSettings(\n      ollamaBaseUrl: $ollamaBaseUrl\n      transcriberBackend: $transcriberBackend\n      whisperApiUrl: $whisperApiUrl\n      whisperModel: $whisperModel\n      maxParallelTasks: $maxParallelTasks\n      ollamaKeepAlive: $ollamaKeepAlive\n      preloadModels: $preloadModels\n      warmModelsOnStartup: $warmModelsOnStartup\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n": typeof types.UpdateAppSettingsDocument;
  "\n  query AppSettings {\n    appSettings {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n": typeof types.AppSettingsDocument;
  "\n  mutation SyncStandardFlows {\n    syncStandardFlows {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n": typeof types.SyncStandardFlowsDocument;
  "\n  mutation ResetSubflowToStandard($subflowId: Int!, $version: Int) {\n    resetSubflowToStandard(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n": typeof types.ResetSubflowToStandardDocument;
  "\n  mutation KeepMyStandardFlow($subflowId: Int!, $version: Int) {\n    keepMyStandardFlow(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n": typeof types.KeepMyStandardFlowDocument;
  "\n  mutation RestoreStandardFlow($sourceKey: String!) {\n    restoreStandardFlow(sourceKey: $sourceKey) {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n": typeof types.RestoreStandardFlowDocument;
  "\n  mutation PublishStandardFlowFromSubflow(\n    $subflowId: Int!\n    $key: String\n    $name: String\n    $description: String\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowFromSubflow(\n      subflowId: $subflowId\n      key: $key\n      name: $name\n      description: $description\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      filePath\n      fileWarning\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n": typeof types.PublishStandardFlowFromSubflowDocument;
  "\n  mutation PublishStandardFlowVersion(\n    $key: String!\n    $name: String\n    $description: String\n    $kind: String\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowVersion(\n      key: $key\n      name: $name\n      description: $description\n      kind: $kind\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n": typeof types.PublishStandardFlowVersionDocument;
  "\n  query StandardFlowUpdates {\n    standardFlowUpdates {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      availableVersion\n      customized\n      dismissed\n      needsReview\n    }\n  }\n": typeof types.StandardFlowUpdatesDocument;
  "\n  query StandardFlowReview($subflowId: Int!, $version: Int) {\n    standardFlowReview(subflowId: $subflowId, version: $version) {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      targetVersion\n      customized\n      changes\n      currentContent\n      standardContent\n    }\n  }\n": typeof types.StandardFlowReviewDocument;
  "\n  query StandardFlows {\n    standardFlows {\n      key\n      name\n      description\n      kind\n      versionCount\n      updatedAt\n      latestVersion {\n        id\n        version\n        name\n        contentHash\n        notes\n        publishedAt\n      }\n    }\n  }\n": typeof types.StandardFlowsDocument;
  "\n  query StandardFlowVersions($key: String!) {\n    standardFlowVersions(key: $key) {\n      id\n      version\n      name\n      contentHash\n      notes\n      publishedAt\n    }\n  }\n": typeof types.StandardFlowVersionsDocument;
  "\n  mutation CreateSubflow(\n    $key: String!\n    $name: String!\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n  ) {\n    createSubflow(\n      key: $key\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n": typeof types.CreateSubflowDocument;
  "\n  mutation UpdateSubflow(\n    $id: Int!\n    $name: String\n    $definition: JSON\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $key: String\n  ) {\n    updateSubflow(\n      id: $id\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      key: $key\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n": typeof types.UpdateSubflowDocument;
  "\n  mutation DeleteSubflow($id: Int!) {\n    deleteSubflow(id: $id)\n  }\n": typeof types.DeleteSubflowDocument;
  "\n  mutation DissolveSubflow($id: Int!) {\n    dissolveSubflow(id: $id)\n  }\n": typeof types.DissolveSubflowDocument;
  "\n  mutation CloneSubflow($id: Int!) {\n    cloneSubflow(id: $id) {\n      id\n      name\n      key\n      version\n    }\n  }\n": typeof types.CloneSubflowDocument;
  "\n  mutation ExportSubflow($id: Int!) {\n    exportSubflow(id: $id)\n  }\n": typeof types.ExportSubflowDocument;
  "\n  mutation ImportSubflow($file: JSON!) {\n    importSubflow(file: $file) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n": typeof types.ImportSubflowDocument;
  "\n  mutation CreateSubflowInstance(\n    $subflowId: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createSubflowInstance(\n      subflowId: $subflowId\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n": typeof types.CreateSubflowInstanceDocument;
  "\n  mutation CreateStandardSubflowInstance(\n    $sourceKey: String!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createStandardSubflowInstance(\n      sourceKey: $sourceKey\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n": typeof types.CreateStandardSubflowInstanceDocument;
  "\n  mutation DeleteSubflowInstance($id: Int!) {\n    deleteSubflowInstance(id: $id)\n  }\n": typeof types.DeleteSubflowInstanceDocument;
  "\n  mutation UpdateSubflowInstance(\n    $id: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    updateSubflowInstance(\n      id: $id\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      name\n      positionX\n      positionY\n    }\n  }\n": typeof types.UpdateSubflowInstanceDocument;
  "\n  mutation ForkSubflow($id: Int!, $name: String) {\n    forkSubflow(id: $id, name: $name) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n": typeof types.ForkSubflowDocument;
  "\n  query GetSubflows {\n    subflows {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n": typeof types.GetSubflowsDocument;
  "\n  query GetSubflow($id: Int!) {\n    subflow(id: $id) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      createdAt\n      updatedAt\n    }\n  }\n": typeof types.GetSubflowDocument;
  "\n  query SubflowDefinition($id: Int!) {\n    subflowDefinition(id: $id)\n  }\n": typeof types.SubflowDefinitionDocument;
  "\n  query GetSubflowInstances {\n    subflowInstances {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n      createdAt\n      updatedAt\n    }\n  }\n": typeof types.GetSubflowInstancesDocument;
  "\n  mutation CreateTask(\n    $name: String!\n    $type: TaskType!\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    createTask(\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n": typeof types.CreateTaskDocument;
  "\n  mutation UpdateTask(\n    $id: Int!\n    $name: String\n    $type: TaskType\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    updateTask(\n      id: $id\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n": typeof types.UpdateTaskDocument;
  "\n  mutation DeleteTask($id: Int!) {\n    deleteTask(id: $id)\n  }\n": typeof types.DeleteTaskDocument;
  "\n  mutation CreateTaskResult(\n    $type: DecisionType!\n    $taskId: Int!\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    createTaskResult(\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n": typeof types.CreateTaskResultDocument;
  "\n  mutation UpdateTaskResult(\n    $id: Int!\n    $type: DecisionType\n    $taskId: Int\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    updateTaskResult(\n      id: $id\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n": typeof types.UpdateTaskResultDocument;
  "\n  mutation DeleteTaskResult($id: Int!) {\n    deleteTaskResult(id: $id)\n  }\n": typeof types.DeleteTaskResultDocument;
  "\n  mutation CreateUserDecisionOption(\n    $taskId: Int!\n    $kind: UserDecisionOptionKind!\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    createUserDecisionOption(\n      taskId: $taskId\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n": typeof types.CreateUserDecisionOptionDocument;
  "\n  mutation UpdateUserDecisionOption(\n    $id: Int!\n    $kind: UserDecisionOptionKind\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    updateUserDecisionOption(\n      id: $id\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n": typeof types.UpdateUserDecisionOptionDocument;
  "\n  mutation DeleteUserDecisionOption($id: Int!) {\n    deleteUserDecisionOption(id: $id)\n  }\n": typeof types.DeleteUserDecisionOptionDocument;
  "\n  mutation AnswerUserDecision($queuedTaskId: Int!, $optionId: String!) {\n    answerUserDecision(queuedTaskId: $queuedTaskId, optionId: $optionId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n": typeof types.AnswerUserDecisionDocument;
  "\n  mutation DismissQueuedTask($id: Int!) {\n    dismissQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n": typeof types.DismissQueuedTaskDocument;
  "\n  mutation RetryQueuedTask($id: Int!) {\n    retryQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n": typeof types.RetryQueuedTaskDocument;
  "\n  mutation CreateQueuedTask(\n    $taskId: Int\n    $state: String!\n    $fileIds: [Int!]\n    $folderIds: [Int!]\n  ) {\n    createQueuedTask(\n      taskId: $taskId\n      state: $state\n      fileIds: $fileIds\n      folderIds: $folderIds\n    ) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n": typeof types.CreateQueuedTaskDocument;
  "\n  query GetTasks {\n    tasks {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        resultTaskId\n        scoreThreshold\n        type\n        taskId\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n": typeof types.GetTasksDocument;
  "\n  query GetTask($id: Int!) {\n    getTask(id: $id) {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        type\n        taskId\n        scoreThreshold\n        resultTaskId\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n": typeof types.GetTaskDocument;
  "\n  query QueuedTask($runId: String) {\n    queuedTask(runId: $runId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n": typeof types.QueuedTaskDocument;
  "\n  query ActiveQueuedTasks {\n    activeQueuedTasks {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n": typeof types.ActiveQueuedTasksDocument;
  "\n  query StandardRunHistory($limit: Int, $offset: Int) {\n    standardRunHistory(limit: $limit, offset: $offset) {\n      id\n      status\n      state\n      startTaskId\n      createdAt\n      updatedAt\n      steps {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        forkGroupId\n        forkIndex\n        isJoin\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n": typeof types.StandardRunHistoryDocument;
  "\n  subscription QueuedTaskEvent {\n    queuedTaskEvent {\n      message\n      queuedTask {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n": typeof types.QueuedTaskEventDocument;
  "\n  query ExportTasks($taskIds: [Int!]) {\n    exportTasks(taskIds: $taskIds)\n  }\n": typeof types.ExportTasksDocument;
  "\n  mutation ImportTasks(\n    $data: JSON!\n    $reuseExisting: Boolean\n    $subflowId: Int\n  ) {\n    importTasks(\n      data: $data\n      reuseExisting: $reuseExisting\n      subflowId: $subflowId\n    )\n  }\n": typeof types.ImportTasksDocument;
  "\n  mutation CreateCategory($name: String!) {\n    createCategory(name: $name) {\n      ...CategoryFields\n    }\n  }\n": typeof types.CreateCategoryDocument;
  "\n  mutation DeleteCategory($id: Int!) {\n    deleteCategory(id: $id)\n  }\n": typeof types.DeleteCategoryDocument;
  "\n  mutation CreateTodo(\n    $name: String!\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    createTodo(\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n": typeof types.CreateTodoDocument;
  "\n  mutation UpdateTodo(\n    $id: Int!\n    $name: String\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    updateTodo(\n      id: $id\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n": typeof types.UpdateTodoDocument;
  "\n  mutation MarkTodoDone($id: Int!, $done: Boolean!) {\n    markTodoDone(id: $id, done: $done) {\n      ...TodoFields\n    }\n  }\n": typeof types.MarkTodoDoneDocument;
  "\n  mutation DeleteTodo($id: Int!) {\n    deleteTodo(id: $id)\n  }\n": typeof types.DeleteTodoDocument;
  "\n  mutation ArchiveTodo($id: Int!, $archived: Boolean) {\n    archiveTodo(id: $id, archived: $archived) {\n      ...TodoFields\n    }\n  }\n": typeof types.ArchiveTodoDocument;
  "\n  fragment CategoryFields on Category {\n    id\n    name\n    ownerId\n    createdAt\n    updatedAt\n  }\n": typeof types.CategoryFieldsFragmentDoc;
  "\n  fragment TodoFields on Todo {\n    id\n    name\n    description\n    done\n    doByDate\n    createdAt\n    archivedAt\n    archived\n    authorId\n    actorId\n    categories {\n      id\n      name\n    }\n  }\n": typeof types.TodoFieldsFragmentDoc;
  "\n  query GetTodos(\n    $includeArchived: Boolean = false\n    $category: String\n    $categories: [String!]\n  ) {\n    getTodos(\n      includeArchived: $includeArchived\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n": typeof types.GetTodosDocument;
  "\n  query GetCategories {\n    getCategories {\n      ...CategoryFields\n    }\n  }\n": typeof types.GetCategoriesDocument;
  "\n  mutation TestTool(\n    $key: String!\n    $state: String!\n    $toolConfig: JSON\n    $model: String\n    $decisionModel: String\n    $toolState: JSON\n    $outputType: String\n  ) {\n    testTool(\n      key: $key\n      state: $state\n      toolConfig: $toolConfig\n      model: $model\n      decisionModel: $decisionModel\n      toolState: $toolState\n      outputType: $outputType\n    ) {\n      output\n      summary\n      state\n      toolState\n    }\n  }\n": typeof types.TestToolDocument;
  "\n  query GetTools {\n    tools {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n": typeof types.GetToolsDocument;
  "\n  query GetTool($key: String!) {\n    getTool(key: $key) {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n": typeof types.GetToolDocument;
  "\n  query AdminUsers {\n    adminUsers {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n": typeof types.AdminUsersDocument;
  "\n  mutation SetUserAdmin($id: Int!, $isAdmin: Boolean!) {\n    setUserAdmin(id: $id, isAdmin: $isAdmin) {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n": typeof types.SetUserAdminDocument;
  "\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password)\n  }\n": typeof types.LoginDocument;
  "\n  mutation MyMutation($email: String!, $name: String!, $password: String!) {\n    createUser(email: $email, name: $name, password: $password)\n  }\n": typeof types.MyMutationDocument;
  "\n  mutation UpdateUserSettings(\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateUserSettings(\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      userId\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n    }\n  }\n": typeof types.UpdateUserSettingsDocument;
  "\n  query GetUsers {\n    users {\n      id\n      name\n    }\n  }\n": typeof types.GetUsersDocument;
  "\n  query GetMe {\n    me {\n      email\n      id\n      name\n      isAdmin\n      settings {\n        defaultTaskId\n        defaultModelName\n        defaultDecisionModelName\n        defaultVisionModelName\n        defaultOcrModelName\n      }\n    }\n  }\n": typeof types.GetMeDocument;
};
const documents: Documents = {
  "\n  query ApiEndpoints {\n    apiEndpoints {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n":
    types.ApiEndpointsDocument,
  "\n  query ApiRequests($endpointId: ID!, $limit: Int) {\n    apiRequests(endpointId: $endpointId, limit: $limit) {\n      id\n      endpointId\n      runId\n      createdAt\n      status\n    }\n  }\n":
    types.ApiRequestsDocument,
  "\n  mutation CreateApiEndpoint(\n    $name: String!\n    $taskId: Int!\n    $description: String\n    $stateField: String\n    $slug: String\n  ) {\n    createApiEndpoint(\n      name: $name\n      taskId: $taskId\n      description: $description\n      stateField: $stateField\n      slug: $slug\n    ) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n":
    types.CreateApiEndpointDocument,
  "\n  mutation UpdateApiEndpoint(\n    $id: ID!\n    $name: String\n    $description: String\n    $taskId: Int\n    $stateField: String\n    $enabled: Boolean\n    $slug: String\n  ) {\n    updateApiEndpoint(\n      id: $id\n      name: $name\n      description: $description\n      taskId: $taskId\n      stateField: $stateField\n      enabled: $enabled\n      slug: $slug\n    ) {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n":
    types.UpdateApiEndpointDocument,
  "\n  mutation RotateApiEndpointKey($id: ID!) {\n    rotateApiEndpointKey(id: $id) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n":
    types.RotateApiEndpointKeyDocument,
  "\n  mutation DeleteApiEndpoint($id: ID!) {\n    deleteApiEndpoint(id: $id)\n  }\n":
    types.DeleteApiEndpointDocument,
  "\n  query StandardApiKey {\n    standardApiKey {\n      keyPrefix\n      keyLastFour\n      createdAt\n      updatedAt\n    }\n  }\n":
    types.StandardApiKeyDocument,
  "\n  mutation RotateStandardApiKey {\n    rotateStandardApiKey {\n      standardApiKey {\n        keyPrefix\n        keyLastFour\n        createdAt\n        updatedAt\n      }\n      apiKey\n    }\n  }\n":
    types.RotateStandardApiKeyDocument,
  "\n  mutation createSystemOneChoiceDescision(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $name: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    createDecision(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n":
    types.CreateSystemOneChoiceDescisionDocument,
  "\n  mutation updateSystemOneChoiceDescision(\n    $id: Int!\n    $decisionPremise: String\n    $instruction: String\n    $type: DecisionType\n    $name: String\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    updateDecision(\n      id: $id\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n":
    types.UpdateSystemOneChoiceDescisionDocument,
  "\n  mutation deleteSystemOneChoiceDescision($id: Int!) {\n    deleteDecision(id: $id)\n  }\n":
    types.DeleteSystemOneChoiceDescisionDocument,
  "\n  query systemOneChoiceQuery(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $state: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    systemOnePrompt(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      state: $state\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      answer\n      model\n    }\n  }\n":
    types.SystemOneChoiceQueryDocument,
  "\n  query Decisions {\n    decisions {\n      type\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n":
    types.DecisionsDocument,
  "\n  query Decision($id: Int!) {\n    getDecision(id: $id) {\n      type\n      options\n      optionDescriptions\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n":
    types.DecisionDocument,
  "\n  mutation CreateEvaluation(\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    createEvaluation(\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n":
    types.CreateEvaluationDocument,
  "\n  mutation UpdateEvaluation(\n    $id: Int!\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    updateEvaluation(\n      id: $id\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n":
    types.UpdateEvaluationDocument,
  "\n  mutation DeleteEvaluation($id: Int!) {\n    deleteEvaluation(id: $id)\n  }\n":
    types.DeleteEvaluationDocument,
  "\n  mutation CreateEvaluationAttachment(\n    $evaluationId: Int!\n    $name: String!\n    $content: String!\n    $contentType: String\n  ) {\n    createEvaluationAttachment(\n      evaluationId: $evaluationId\n      name: $name\n      content: $content\n      contentType: $contentType\n    ) {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n  }\n":
    types.CreateEvaluationAttachmentDocument,
  "\n  mutation DeleteEvaluationAttachment($id: Int!) {\n    deleteEvaluationAttachment(id: $id)\n  }\n":
    types.DeleteEvaluationAttachmentDocument,
  "\n  mutation SetEvaluationAutoRun(\n    $id: Int!\n    $enabled: Boolean!\n    $frequency: String\n    $hour: Int\n    $weekday: Int\n  ) {\n    setEvaluationAutoRun(\n      id: $id\n      enabled: $enabled\n      frequency: $frequency\n      hour: $hour\n      weekday: $weekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n":
    types.SetEvaluationAutoRunDocument,
  "\n  mutation RunEvaluation($id: Int!, $mode: String) {\n    runEvaluation(id: $id, mode: $mode) {\n      ...EvaluationRunFields\n    }\n  }\n":
    types.RunEvaluationDocument,
  "\n  mutation RunAllEvaluations($mode: String) {\n    runAllEvaluations(mode: $mode) {\n      runs {\n        ...EvaluationRunFields\n      }\n      errors\n    }\n  }\n":
    types.RunAllEvaluationsDocument,
  "\n  mutation BuildSubflowFromDescription(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    buildSubflowFromDescription(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      name\n      key\n      description\n      definition\n      preview\n      testInput\n      expected\n      passed\n      score\n      output\n      toolCalls\n      steps\n      metrics\n      warnings\n      error\n      generationModel\n      decisionModel\n      judgeModel\n      attempt\n    }\n  }\n":
    types.BuildSubflowFromDescriptionDocument,
  "\n  mutation StartSubflowBuild(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    startSubflowBuild(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n":
    types.StartSubflowBuildDocument,
  "\n  mutation ContinueSubflowBuild($jobId: String!, $extraAttempts: Int) {\n    continueSubflowBuild(jobId: $jobId, extraAttempts: $extraAttempts) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n":
    types.ContinueSubflowBuildDocument,
  "\n  mutation SaveGeneratedSubflow(\n    $name: String!\n    $key: String\n    $description: String\n    $definition: JSON!\n  ) {\n    saveGeneratedSubflow(\n      name: $name\n      key: $key\n      description: $description\n      definition: $definition\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n":
    types.SaveGeneratedSubflowDocument,
  "\n  fragment EvaluationFields on Evaluation {\n    id\n    name\n    description\n    targetKind\n    targetKey\n    targetName\n    targetVersion\n    state\n    toolConfig\n    fileIds\n    todos\n    attachments {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n    expected\n    generationModel\n    decisionModel\n    judgeModel\n    passThreshold\n    autoRunEnabled\n    autoRunFrequency\n    autoRunHour\n    autoRunWeekday\n    autoRunNextAt\n    lastRunId\n    lastRunAt\n    createdAt\n    updatedAt\n    lastRun {\n      id\n      status\n      summary\n      finishedAt\n    }\n  }\n":
    types.EvaluationFieldsFragmentDoc,
  "\n  fragment EvaluationRunFields on EvaluationRun {\n    id\n    evaluationId\n    dataset\n    targetKind\n    targetKey\n    targetVersion\n    generationModel\n    judgeModel\n    metricProvider\n    status\n    summary\n    error\n    startedAt\n    finishedAt\n    cases {\n      id\n      runId\n      caseId\n      caseName\n      passed\n      metrics\n      actual\n      expected\n      error\n      latencyMs\n    }\n  }\n":
    types.EvaluationRunFieldsFragmentDoc,
  "\n  query GetEvaluations {\n    evaluations {\n      ...EvaluationFields\n    }\n  }\n":
    types.GetEvaluationsDocument,
  "\n  query GetEvaluationTargets {\n    evaluationTargets {\n      targetKind\n      key\n      name\n      description\n      targetVersion\n      options\n    }\n  }\n":
    types.GetEvaluationTargetsDocument,
  "\n  query GetEvaluationFiles {\n    evaluationFiles {\n      id\n      name\n      path\n      fileType\n    }\n  }\n":
    types.GetEvaluationFilesDocument,
  "\n  query GetEvaluationStats {\n    evaluationStats {\n      totalEvaluations\n      scheduledEvaluations\n      totalRuns\n      completedRuns\n      failedRuns\n      passRate\n      averageScore\n      lastRunAt\n      recentRuns {\n        id\n        evaluationId\n        status\n        summary\n        error\n        startedAt\n        finishedAt\n      }\n    }\n  }\n":
    types.GetEvaluationStatsDocument,
  "\n  query GetEvaluationRuns($evaluationId: Int!, $limit: Int) {\n    evaluationRuns(evaluationId: $evaluationId, limit: $limit) {\n      ...EvaluationRunFields\n    }\n  }\n":
    types.GetEvaluationRunsDocument,
  "\n  subscription SubflowBuildEvent($jobId: String!) {\n    subflowBuildEvent(jobId: $jobId) {\n      jobId\n      sequence\n      kind\n      message\n      attempt\n      maxAttempts\n      thinking\n      detail\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n    }\n  }\n":
    types.SubflowBuildEventDocument,
  "\n  mutation CreateFileEntry(\n    $kind: FileEntryKind!\n    $parentId: Int\n    $name: String!\n    $description: String\n    $content: String\n    $private: Boolean\n    $root: Boolean\n  ) {\n    createFileEntry(\n      kind: $kind\n      parentId: $parentId\n      name: $name\n      description: $description\n      content: $content\n      private: $private\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n":
    types.CreateFileEntryDocument,
  "\n  mutation UpdateFileEntry(\n    $id: Int!\n    $name: String\n    $description: String\n    $parentId: Int\n    $private: Boolean\n    $root: Boolean\n  ) {\n    updateFileEntry(\n      id: $id\n      name: $name\n      description: $description\n      parentId: $parentId\n      private: $private\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n":
    types.UpdateFileEntryDocument,
  "\n  mutation DeleteFileEntry($id: Int!, $recursive: Boolean = false) {\n    deleteFileEntry(id: $id, recursive: $recursive)\n  }\n":
    types.DeleteFileEntryDocument,
  "\n  mutation WriteFileText($id: Int!, $content: String!) {\n    writeFileText(id: $id, content: $content) {\n      ...FileEntryFields\n    }\n  }\n":
    types.WriteFileTextDocument,
  "\n  mutation UploadFiles($files: [File!]!, $parentId: Int) {\n    uploadFiles(files: $files, parentId: $parentId) {\n      ...FileEntryFields\n    }\n  }\n":
    types.UploadFilesDocument,
  "\n  mutation IndexFileTree($path: String, $apply: Boolean) {\n    indexFileTree(path: $path, apply: $apply)\n  }\n":
    types.IndexFileTreeDocument,
  "\n  fragment FileEntryFields on FileEntry {\n    id\n    parentId\n    kind\n    name\n    description\n    path\n    ownerId\n    private\n    readOnly\n    root\n    fileType\n    mimeType\n    size\n    contentHash\n    lastEditedAt\n    filesystemModifiedAt\n    createdAt\n    updatedAt\n    deletedAt\n  }\n":
    types.FileEntryFieldsFragmentDoc,
  "\n  query GetFileEntries($parentId: Int, $includeDeleted: Boolean = false) {\n    fileEntries(parentId: $parentId, includeDeleted: $includeDeleted) {\n      ...FileEntryFields\n    }\n  }\n":
    types.GetFileEntriesDocument,
  "\n  query GetFileEntry($id: Int!) {\n    getFileEntry(id: $id) {\n      ...FileEntryFields\n    }\n  }\n":
    types.GetFileEntryDocument,
  "\n  query GetFileText($id: Int!, $maxBytes: Int) {\n    getFileText(id: $id, maxBytes: $maxBytes)\n  }\n":
    types.GetFileTextDocument,
  "\n  query CreateFileViewToken($id: Int!) {\n    createFileViewToken(id: $id) {\n      url\n      expiresAt\n    }\n  }\n":
    types.CreateFileViewTokenDocument,
  "\n  subscription FileEntryEvent {\n    fileEntryEvent {\n      type\n      id\n      parentId\n      path\n      at\n    }\n  }\n":
    types.FileEntryEventDocument,
  "\n  mutation UpdateModelDescription($name: String!, $description: String!) {\n    updateModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n":
    types.UpdateModelDescriptionDocument,
  "\n  mutation CreateModelDescription($name: String!, $description: String) {\n    createModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n":
    types.CreateModelDescriptionDocument,
  "\n  query GetModels {\n    models {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n":
    types.GetModelsDocument,
  "\n  query GetInstalledModels {\n    installedModels {\n      name\n      description\n      pulled\n    }\n  }\n":
    types.GetInstalledModelsDocument,
  "\n  subscription PullModel($name: String!) {\n    installModel(name: $name) {\n      completed\n      digest\n      status\n      total\n    }\n  }\n":
    types.PullModelDocument,
  "\n  mutation UpdateAppSettings(\n    $ollamaBaseUrl: String\n    $transcriberBackend: TranscriberBackend\n    $whisperApiUrl: String\n    $whisperModel: String\n    $maxParallelTasks: Int\n    $ollamaKeepAlive: String\n    $preloadModels: Boolean\n    $warmModelsOnStartup: Boolean\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateAppSettings(\n      ollamaBaseUrl: $ollamaBaseUrl\n      transcriberBackend: $transcriberBackend\n      whisperApiUrl: $whisperApiUrl\n      whisperModel: $whisperModel\n      maxParallelTasks: $maxParallelTasks\n      ollamaKeepAlive: $ollamaKeepAlive\n      preloadModels: $preloadModels\n      warmModelsOnStartup: $warmModelsOnStartup\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n":
    types.UpdateAppSettingsDocument,
  "\n  query AppSettings {\n    appSettings {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n":
    types.AppSettingsDocument,
  "\n  mutation SyncStandardFlows {\n    syncStandardFlows {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n":
    types.SyncStandardFlowsDocument,
  "\n  mutation ResetSubflowToStandard($subflowId: Int!, $version: Int) {\n    resetSubflowToStandard(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n":
    types.ResetSubflowToStandardDocument,
  "\n  mutation KeepMyStandardFlow($subflowId: Int!, $version: Int) {\n    keepMyStandardFlow(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n":
    types.KeepMyStandardFlowDocument,
  "\n  mutation RestoreStandardFlow($sourceKey: String!) {\n    restoreStandardFlow(sourceKey: $sourceKey) {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n":
    types.RestoreStandardFlowDocument,
  "\n  mutation PublishStandardFlowFromSubflow(\n    $subflowId: Int!\n    $key: String\n    $name: String\n    $description: String\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowFromSubflow(\n      subflowId: $subflowId\n      key: $key\n      name: $name\n      description: $description\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      filePath\n      fileWarning\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n":
    types.PublishStandardFlowFromSubflowDocument,
  "\n  mutation PublishStandardFlowVersion(\n    $key: String!\n    $name: String\n    $description: String\n    $kind: String\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowVersion(\n      key: $key\n      name: $name\n      description: $description\n      kind: $kind\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n":
    types.PublishStandardFlowVersionDocument,
  "\n  query StandardFlowUpdates {\n    standardFlowUpdates {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      availableVersion\n      customized\n      dismissed\n      needsReview\n    }\n  }\n":
    types.StandardFlowUpdatesDocument,
  "\n  query StandardFlowReview($subflowId: Int!, $version: Int) {\n    standardFlowReview(subflowId: $subflowId, version: $version) {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      targetVersion\n      customized\n      changes\n      currentContent\n      standardContent\n    }\n  }\n":
    types.StandardFlowReviewDocument,
  "\n  query StandardFlows {\n    standardFlows {\n      key\n      name\n      description\n      kind\n      versionCount\n      updatedAt\n      latestVersion {\n        id\n        version\n        name\n        contentHash\n        notes\n        publishedAt\n      }\n    }\n  }\n":
    types.StandardFlowsDocument,
  "\n  query StandardFlowVersions($key: String!) {\n    standardFlowVersions(key: $key) {\n      id\n      version\n      name\n      contentHash\n      notes\n      publishedAt\n    }\n  }\n":
    types.StandardFlowVersionsDocument,
  "\n  mutation CreateSubflow(\n    $key: String!\n    $name: String!\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n  ) {\n    createSubflow(\n      key: $key\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n":
    types.CreateSubflowDocument,
  "\n  mutation UpdateSubflow(\n    $id: Int!\n    $name: String\n    $definition: JSON\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $key: String\n  ) {\n    updateSubflow(\n      id: $id\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      key: $key\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n":
    types.UpdateSubflowDocument,
  "\n  mutation DeleteSubflow($id: Int!) {\n    deleteSubflow(id: $id)\n  }\n":
    types.DeleteSubflowDocument,
  "\n  mutation DissolveSubflow($id: Int!) {\n    dissolveSubflow(id: $id)\n  }\n":
    types.DissolveSubflowDocument,
  "\n  mutation CloneSubflow($id: Int!) {\n    cloneSubflow(id: $id) {\n      id\n      name\n      key\n      version\n    }\n  }\n":
    types.CloneSubflowDocument,
  "\n  mutation ExportSubflow($id: Int!) {\n    exportSubflow(id: $id)\n  }\n":
    types.ExportSubflowDocument,
  "\n  mutation ImportSubflow($file: JSON!) {\n    importSubflow(file: $file) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n":
    types.ImportSubflowDocument,
  "\n  mutation CreateSubflowInstance(\n    $subflowId: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createSubflowInstance(\n      subflowId: $subflowId\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n":
    types.CreateSubflowInstanceDocument,
  "\n  mutation CreateStandardSubflowInstance(\n    $sourceKey: String!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createStandardSubflowInstance(\n      sourceKey: $sourceKey\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n":
    types.CreateStandardSubflowInstanceDocument,
  "\n  mutation DeleteSubflowInstance($id: Int!) {\n    deleteSubflowInstance(id: $id)\n  }\n":
    types.DeleteSubflowInstanceDocument,
  "\n  mutation UpdateSubflowInstance(\n    $id: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    updateSubflowInstance(\n      id: $id\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      name\n      positionX\n      positionY\n    }\n  }\n":
    types.UpdateSubflowInstanceDocument,
  "\n  mutation ForkSubflow($id: Int!, $name: String) {\n    forkSubflow(id: $id, name: $name) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n":
    types.ForkSubflowDocument,
  "\n  query GetSubflows {\n    subflows {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n":
    types.GetSubflowsDocument,
  "\n  query GetSubflow($id: Int!) {\n    subflow(id: $id) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      createdAt\n      updatedAt\n    }\n  }\n":
    types.GetSubflowDocument,
  "\n  query SubflowDefinition($id: Int!) {\n    subflowDefinition(id: $id)\n  }\n":
    types.SubflowDefinitionDocument,
  "\n  query GetSubflowInstances {\n    subflowInstances {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n      createdAt\n      updatedAt\n    }\n  }\n":
    types.GetSubflowInstancesDocument,
  "\n  mutation CreateTask(\n    $name: String!\n    $type: TaskType!\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    createTask(\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n":
    types.CreateTaskDocument,
  "\n  mutation UpdateTask(\n    $id: Int!\n    $name: String\n    $type: TaskType\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    updateTask(\n      id: $id\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n":
    types.UpdateTaskDocument,
  "\n  mutation DeleteTask($id: Int!) {\n    deleteTask(id: $id)\n  }\n":
    types.DeleteTaskDocument,
  "\n  mutation CreateTaskResult(\n    $type: DecisionType!\n    $taskId: Int!\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    createTaskResult(\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n":
    types.CreateTaskResultDocument,
  "\n  mutation UpdateTaskResult(\n    $id: Int!\n    $type: DecisionType\n    $taskId: Int\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    updateTaskResult(\n      id: $id\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n":
    types.UpdateTaskResultDocument,
  "\n  mutation DeleteTaskResult($id: Int!) {\n    deleteTaskResult(id: $id)\n  }\n":
    types.DeleteTaskResultDocument,
  "\n  mutation CreateUserDecisionOption(\n    $taskId: Int!\n    $kind: UserDecisionOptionKind!\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    createUserDecisionOption(\n      taskId: $taskId\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n":
    types.CreateUserDecisionOptionDocument,
  "\n  mutation UpdateUserDecisionOption(\n    $id: Int!\n    $kind: UserDecisionOptionKind\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    updateUserDecisionOption(\n      id: $id\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n":
    types.UpdateUserDecisionOptionDocument,
  "\n  mutation DeleteUserDecisionOption($id: Int!) {\n    deleteUserDecisionOption(id: $id)\n  }\n":
    types.DeleteUserDecisionOptionDocument,
  "\n  mutation AnswerUserDecision($queuedTaskId: Int!, $optionId: String!) {\n    answerUserDecision(queuedTaskId: $queuedTaskId, optionId: $optionId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n":
    types.AnswerUserDecisionDocument,
  "\n  mutation DismissQueuedTask($id: Int!) {\n    dismissQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n":
    types.DismissQueuedTaskDocument,
  "\n  mutation RetryQueuedTask($id: Int!) {\n    retryQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n":
    types.RetryQueuedTaskDocument,
  "\n  mutation CreateQueuedTask(\n    $taskId: Int\n    $state: String!\n    $fileIds: [Int!]\n    $folderIds: [Int!]\n  ) {\n    createQueuedTask(\n      taskId: $taskId\n      state: $state\n      fileIds: $fileIds\n      folderIds: $folderIds\n    ) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n":
    types.CreateQueuedTaskDocument,
  "\n  query GetTasks {\n    tasks {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        resultTaskId\n        scoreThreshold\n        type\n        taskId\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n":
    types.GetTasksDocument,
  "\n  query GetTask($id: Int!) {\n    getTask(id: $id) {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        type\n        taskId\n        scoreThreshold\n        resultTaskId\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n":
    types.GetTaskDocument,
  "\n  query QueuedTask($runId: String) {\n    queuedTask(runId: $runId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n":
    types.QueuedTaskDocument,
  "\n  query ActiveQueuedTasks {\n    activeQueuedTasks {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n":
    types.ActiveQueuedTasksDocument,
  "\n  query StandardRunHistory($limit: Int, $offset: Int) {\n    standardRunHistory(limit: $limit, offset: $offset) {\n      id\n      status\n      state\n      startTaskId\n      createdAt\n      updatedAt\n      steps {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        forkGroupId\n        forkIndex\n        isJoin\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n":
    types.StandardRunHistoryDocument,
  "\n  subscription QueuedTaskEvent {\n    queuedTaskEvent {\n      message\n      queuedTask {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n":
    types.QueuedTaskEventDocument,
  "\n  query ExportTasks($taskIds: [Int!]) {\n    exportTasks(taskIds: $taskIds)\n  }\n":
    types.ExportTasksDocument,
  "\n  mutation ImportTasks(\n    $data: JSON!\n    $reuseExisting: Boolean\n    $subflowId: Int\n  ) {\n    importTasks(\n      data: $data\n      reuseExisting: $reuseExisting\n      subflowId: $subflowId\n    )\n  }\n":
    types.ImportTasksDocument,
  "\n  mutation CreateCategory($name: String!) {\n    createCategory(name: $name) {\n      ...CategoryFields\n    }\n  }\n":
    types.CreateCategoryDocument,
  "\n  mutation DeleteCategory($id: Int!) {\n    deleteCategory(id: $id)\n  }\n":
    types.DeleteCategoryDocument,
  "\n  mutation CreateTodo(\n    $name: String!\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    createTodo(\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n":
    types.CreateTodoDocument,
  "\n  mutation UpdateTodo(\n    $id: Int!\n    $name: String\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    updateTodo(\n      id: $id\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n":
    types.UpdateTodoDocument,
  "\n  mutation MarkTodoDone($id: Int!, $done: Boolean!) {\n    markTodoDone(id: $id, done: $done) {\n      ...TodoFields\n    }\n  }\n":
    types.MarkTodoDoneDocument,
  "\n  mutation DeleteTodo($id: Int!) {\n    deleteTodo(id: $id)\n  }\n":
    types.DeleteTodoDocument,
  "\n  mutation ArchiveTodo($id: Int!, $archived: Boolean) {\n    archiveTodo(id: $id, archived: $archived) {\n      ...TodoFields\n    }\n  }\n":
    types.ArchiveTodoDocument,
  "\n  fragment CategoryFields on Category {\n    id\n    name\n    ownerId\n    createdAt\n    updatedAt\n  }\n":
    types.CategoryFieldsFragmentDoc,
  "\n  fragment TodoFields on Todo {\n    id\n    name\n    description\n    done\n    doByDate\n    createdAt\n    archivedAt\n    archived\n    authorId\n    actorId\n    categories {\n      id\n      name\n    }\n  }\n":
    types.TodoFieldsFragmentDoc,
  "\n  query GetTodos(\n    $includeArchived: Boolean = false\n    $category: String\n    $categories: [String!]\n  ) {\n    getTodos(\n      includeArchived: $includeArchived\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n":
    types.GetTodosDocument,
  "\n  query GetCategories {\n    getCategories {\n      ...CategoryFields\n    }\n  }\n":
    types.GetCategoriesDocument,
  "\n  mutation TestTool(\n    $key: String!\n    $state: String!\n    $toolConfig: JSON\n    $model: String\n    $decisionModel: String\n    $toolState: JSON\n    $outputType: String\n  ) {\n    testTool(\n      key: $key\n      state: $state\n      toolConfig: $toolConfig\n      model: $model\n      decisionModel: $decisionModel\n      toolState: $toolState\n      outputType: $outputType\n    ) {\n      output\n      summary\n      state\n      toolState\n    }\n  }\n":
    types.TestToolDocument,
  "\n  query GetTools {\n    tools {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n":
    types.GetToolsDocument,
  "\n  query GetTool($key: String!) {\n    getTool(key: $key) {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n":
    types.GetToolDocument,
  "\n  query AdminUsers {\n    adminUsers {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n":
    types.AdminUsersDocument,
  "\n  mutation SetUserAdmin($id: Int!, $isAdmin: Boolean!) {\n    setUserAdmin(id: $id, isAdmin: $isAdmin) {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n":
    types.SetUserAdminDocument,
  "\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password)\n  }\n":
    types.LoginDocument,
  "\n  mutation MyMutation($email: String!, $name: String!, $password: String!) {\n    createUser(email: $email, name: $name, password: $password)\n  }\n":
    types.MyMutationDocument,
  "\n  mutation UpdateUserSettings(\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateUserSettings(\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      userId\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n    }\n  }\n":
    types.UpdateUserSettingsDocument,
  "\n  query GetUsers {\n    users {\n      id\n      name\n    }\n  }\n":
    types.GetUsersDocument,
  "\n  query GetMe {\n    me {\n      email\n      id\n      name\n      isAdmin\n      settings {\n        defaultTaskId\n        defaultModelName\n        defaultDecisionModelName\n        defaultVisionModelName\n        defaultOcrModelName\n      }\n    }\n  }\n":
    types.GetMeDocument,
};

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = gql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function gql(source: string): unknown;

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query ApiEndpoints {\n    apiEndpoints {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n",
): (typeof documents)["\n  query ApiEndpoints {\n    apiEndpoints {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query ApiRequests($endpointId: ID!, $limit: Int) {\n    apiRequests(endpointId: $endpointId, limit: $limit) {\n      id\n      endpointId\n      runId\n      createdAt\n      status\n    }\n  }\n",
): (typeof documents)["\n  query ApiRequests($endpointId: ID!, $limit: Int) {\n    apiRequests(endpointId: $endpointId, limit: $limit) {\n      id\n      endpointId\n      runId\n      createdAt\n      status\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateApiEndpoint(\n    $name: String!\n    $taskId: Int!\n    $description: String\n    $stateField: String\n    $slug: String\n  ) {\n    createApiEndpoint(\n      name: $name\n      taskId: $taskId\n      description: $description\n      stateField: $stateField\n      slug: $slug\n    ) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateApiEndpoint(\n    $name: String!\n    $taskId: Int!\n    $description: String\n    $stateField: String\n    $slug: String\n  ) {\n    createApiEndpoint(\n      name: $name\n      taskId: $taskId\n      description: $description\n      stateField: $stateField\n      slug: $slug\n    ) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateApiEndpoint(\n    $id: ID!\n    $name: String\n    $description: String\n    $taskId: Int\n    $stateField: String\n    $enabled: Boolean\n    $slug: String\n  ) {\n    updateApiEndpoint(\n      id: $id\n      name: $name\n      description: $description\n      taskId: $taskId\n      stateField: $stateField\n      enabled: $enabled\n      slug: $slug\n    ) {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateApiEndpoint(\n    $id: ID!\n    $name: String\n    $description: String\n    $taskId: Int\n    $stateField: String\n    $enabled: Boolean\n    $slug: String\n  ) {\n    updateApiEndpoint(\n      id: $id\n      name: $name\n      description: $description\n      taskId: $taskId\n      stateField: $stateField\n      enabled: $enabled\n      slug: $slug\n    ) {\n      id\n      name\n      description\n      slug\n      taskId\n      keyPrefix\n      keyLastFour\n      stateField\n      enabled\n      createdAt\n      updatedAt\n      task {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation RotateApiEndpointKey($id: ID!) {\n    rotateApiEndpointKey(id: $id) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n",
): (typeof documents)["\n  mutation RotateApiEndpointKey($id: ID!) {\n    rotateApiEndpointKey(id: $id) {\n      endpoint {\n        id\n        name\n        description\n        slug\n        taskId\n        keyPrefix\n        keyLastFour\n        stateField\n        enabled\n        createdAt\n        updatedAt\n        task {\n          id\n          name\n        }\n      }\n      apiKey\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteApiEndpoint($id: ID!) {\n    deleteApiEndpoint(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteApiEndpoint($id: ID!) {\n    deleteApiEndpoint(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query StandardApiKey {\n    standardApiKey {\n      keyPrefix\n      keyLastFour\n      createdAt\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  query StandardApiKey {\n    standardApiKey {\n      keyPrefix\n      keyLastFour\n      createdAt\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation RotateStandardApiKey {\n    rotateStandardApiKey {\n      standardApiKey {\n        keyPrefix\n        keyLastFour\n        createdAt\n        updatedAt\n      }\n      apiKey\n    }\n  }\n",
): (typeof documents)["\n  mutation RotateStandardApiKey {\n    rotateStandardApiKey {\n      standardApiKey {\n        keyPrefix\n        keyLastFour\n        createdAt\n        updatedAt\n      }\n      apiKey\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation createSystemOneChoiceDescision(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $name: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    createDecision(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n",
): (typeof documents)["\n  mutation createSystemOneChoiceDescision(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $name: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    createDecision(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation updateSystemOneChoiceDescision(\n    $id: Int!\n    $decisionPremise: String\n    $instruction: String\n    $type: DecisionType\n    $name: String\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    updateDecision(\n      id: $id\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n",
): (typeof documents)["\n  mutation updateSystemOneChoiceDescision(\n    $id: Int!\n    $decisionPremise: String\n    $instruction: String\n    $type: DecisionType\n    $name: String\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    updateDecision(\n      id: $id\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      name: $name\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      id\n      decisionPremise\n      instruction\n      name\n      optionDescriptions\n      options\n      type\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation deleteSystemOneChoiceDescision($id: Int!) {\n    deleteDecision(id: $id)\n  }\n",
): (typeof documents)["\n  mutation deleteSystemOneChoiceDescision($id: Int!) {\n    deleteDecision(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query systemOneChoiceQuery(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $state: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    systemOnePrompt(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      state: $state\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      answer\n      model\n    }\n  }\n",
): (typeof documents)["\n  query systemOneChoiceQuery(\n    $decisionPremise: String!\n    $instruction: String!\n    $type: DecisionType!\n    $state: String!\n    $options: [String!]\n    $optionDescriptions: [String!]\n  ) {\n    systemOnePrompt(\n      decisionPremise: $decisionPremise\n      instruction: $instruction\n      type: $type\n      state: $state\n      options: $options\n      optionDescriptions: $optionDescriptions\n    ) {\n      answer\n      model\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query Decisions {\n    decisions {\n      type\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n",
): (typeof documents)["\n  query Decisions {\n    decisions {\n      type\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query Decision($id: Int!) {\n    getDecision(id: $id) {\n      type\n      options\n      optionDescriptions\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n",
): (typeof documents)["\n  query Decision($id: Int!) {\n    getDecision(id: $id) {\n      type\n      options\n      optionDescriptions\n      name\n      instruction\n      id\n      decisionPremise\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateEvaluation(\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    createEvaluation(\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateEvaluation(\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    createEvaluation(\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateEvaluation(\n    $id: Int!\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    updateEvaluation(\n      id: $id\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateEvaluation(\n    $id: Int!\n    $name: String!\n    $description: String\n    $targetKind: String!\n    $targetKey: String!\n    $targetName: String\n    $targetVersion: Int\n    $state: String\n    $toolConfig: JSON\n    $fileIds: [Int!]\n    $todos: JSON\n    $expected: JSON\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n    $autoRunEnabled: Boolean\n    $autoRunFrequency: String\n    $autoRunHour: Int\n    $autoRunWeekday: Int\n  ) {\n    updateEvaluation(\n      id: $id\n      name: $name\n      description: $description\n      targetKind: $targetKind\n      targetKey: $targetKey\n      targetName: $targetName\n      targetVersion: $targetVersion\n      state: $state\n      toolConfig: $toolConfig\n      fileIds: $fileIds\n      todos: $todos\n      expected: $expected\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n      autoRunEnabled: $autoRunEnabled\n      autoRunFrequency: $autoRunFrequency\n      autoRunHour: $autoRunHour\n      autoRunWeekday: $autoRunWeekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteEvaluation($id: Int!) {\n    deleteEvaluation(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteEvaluation($id: Int!) {\n    deleteEvaluation(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateEvaluationAttachment(\n    $evaluationId: Int!\n    $name: String!\n    $content: String!\n    $contentType: String\n  ) {\n    createEvaluationAttachment(\n      evaluationId: $evaluationId\n      name: $name\n      content: $content\n      contentType: $contentType\n    ) {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateEvaluationAttachment(\n    $evaluationId: Int!\n    $name: String!\n    $content: String!\n    $contentType: String\n  ) {\n    createEvaluationAttachment(\n      evaluationId: $evaluationId\n      name: $name\n      content: $content\n      contentType: $contentType\n    ) {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteEvaluationAttachment($id: Int!) {\n    deleteEvaluationAttachment(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteEvaluationAttachment($id: Int!) {\n    deleteEvaluationAttachment(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation SetEvaluationAutoRun(\n    $id: Int!\n    $enabled: Boolean!\n    $frequency: String\n    $hour: Int\n    $weekday: Int\n  ) {\n    setEvaluationAutoRun(\n      id: $id\n      enabled: $enabled\n      frequency: $frequency\n      hour: $hour\n      weekday: $weekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n",
): (typeof documents)["\n  mutation SetEvaluationAutoRun(\n    $id: Int!\n    $enabled: Boolean!\n    $frequency: String\n    $hour: Int\n    $weekday: Int\n  ) {\n    setEvaluationAutoRun(\n      id: $id\n      enabled: $enabled\n      frequency: $frequency\n      hour: $hour\n      weekday: $weekday\n    ) {\n      ...EvaluationFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation RunEvaluation($id: Int!, $mode: String) {\n    runEvaluation(id: $id, mode: $mode) {\n      ...EvaluationRunFields\n    }\n  }\n",
): (typeof documents)["\n  mutation RunEvaluation($id: Int!, $mode: String) {\n    runEvaluation(id: $id, mode: $mode) {\n      ...EvaluationRunFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation RunAllEvaluations($mode: String) {\n    runAllEvaluations(mode: $mode) {\n      runs {\n        ...EvaluationRunFields\n      }\n      errors\n    }\n  }\n",
): (typeof documents)["\n  mutation RunAllEvaluations($mode: String) {\n    runAllEvaluations(mode: $mode) {\n      runs {\n        ...EvaluationRunFields\n      }\n      errors\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation BuildSubflowFromDescription(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    buildSubflowFromDescription(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      name\n      key\n      description\n      definition\n      preview\n      testInput\n      expected\n      passed\n      score\n      output\n      toolCalls\n      steps\n      metrics\n      warnings\n      error\n      generationModel\n      decisionModel\n      judgeModel\n      attempt\n    }\n  }\n",
): (typeof documents)["\n  mutation BuildSubflowFromDescription(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    buildSubflowFromDescription(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      name\n      key\n      description\n      definition\n      preview\n      testInput\n      expected\n      passed\n      score\n      output\n      toolCalls\n      steps\n      metrics\n      warnings\n      error\n      generationModel\n      decisionModel\n      judgeModel\n      attempt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation StartSubflowBuild(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    startSubflowBuild(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation StartSubflowBuild(\n    $description: String!\n    $exampleInput: String\n    $generationModel: String\n    $decisionModel: String\n    $judgeModel: String\n    $passThreshold: Float\n  ) {\n    startSubflowBuild(\n      description: $description\n      exampleInput: $exampleInput\n      generationModel: $generationModel\n      decisionModel: $decisionModel\n      judgeModel: $judgeModel\n      passThreshold: $passThreshold\n    ) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ContinueSubflowBuild($jobId: String!, $extraAttempts: Int) {\n    continueSubflowBuild(jobId: $jobId, extraAttempts: $extraAttempts) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation ContinueSubflowBuild($jobId: String!, $extraAttempts: Int) {\n    continueSubflowBuild(jobId: $jobId, extraAttempts: $extraAttempts) {\n      id\n      status\n      attemptsUsed\n      maxAttempts\n      error\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n      history {\n        attempt\n        createdAt\n        model\n        thinking\n        passed\n        score\n        validationErrors\n        toolCalls\n        metrics\n        error\n        feedback\n        definition\n        preview\n        testInput\n        expected\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation SaveGeneratedSubflow(\n    $name: String!\n    $key: String\n    $description: String\n    $definition: JSON!\n  ) {\n    saveGeneratedSubflow(\n      name: $name\n      key: $key\n      description: $description\n      definition: $definition\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  mutation SaveGeneratedSubflow(\n    $name: String!\n    $key: String\n    $description: String\n    $definition: JSON!\n  ) {\n    saveGeneratedSubflow(\n      name: $name\n      key: $key\n      description: $description\n      definition: $definition\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  fragment EvaluationFields on Evaluation {\n    id\n    name\n    description\n    targetKind\n    targetKey\n    targetName\n    targetVersion\n    state\n    toolConfig\n    fileIds\n    todos\n    attachments {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n    expected\n    generationModel\n    decisionModel\n    judgeModel\n    passThreshold\n    autoRunEnabled\n    autoRunFrequency\n    autoRunHour\n    autoRunWeekday\n    autoRunNextAt\n    lastRunId\n    lastRunAt\n    createdAt\n    updatedAt\n    lastRun {\n      id\n      status\n      summary\n      finishedAt\n    }\n  }\n",
): (typeof documents)["\n  fragment EvaluationFields on Evaluation {\n    id\n    name\n    description\n    targetKind\n    targetKey\n    targetName\n    targetVersion\n    state\n    toolConfig\n    fileIds\n    todos\n    attachments {\n      id\n      name\n      contentType\n      size\n      createdAt\n    }\n    expected\n    generationModel\n    decisionModel\n    judgeModel\n    passThreshold\n    autoRunEnabled\n    autoRunFrequency\n    autoRunHour\n    autoRunWeekday\n    autoRunNextAt\n    lastRunId\n    lastRunAt\n    createdAt\n    updatedAt\n    lastRun {\n      id\n      status\n      summary\n      finishedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  fragment EvaluationRunFields on EvaluationRun {\n    id\n    evaluationId\n    dataset\n    targetKind\n    targetKey\n    targetVersion\n    generationModel\n    judgeModel\n    metricProvider\n    status\n    summary\n    error\n    startedAt\n    finishedAt\n    cases {\n      id\n      runId\n      caseId\n      caseName\n      passed\n      metrics\n      actual\n      expected\n      error\n      latencyMs\n    }\n  }\n",
): (typeof documents)["\n  fragment EvaluationRunFields on EvaluationRun {\n    id\n    evaluationId\n    dataset\n    targetKind\n    targetKey\n    targetVersion\n    generationModel\n    judgeModel\n    metricProvider\n    status\n    summary\n    error\n    startedAt\n    finishedAt\n    cases {\n      id\n      runId\n      caseId\n      caseName\n      passed\n      metrics\n      actual\n      expected\n      error\n      latencyMs\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetEvaluations {\n    evaluations {\n      ...EvaluationFields\n    }\n  }\n",
): (typeof documents)["\n  query GetEvaluations {\n    evaluations {\n      ...EvaluationFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetEvaluationTargets {\n    evaluationTargets {\n      targetKind\n      key\n      name\n      description\n      targetVersion\n      options\n    }\n  }\n",
): (typeof documents)["\n  query GetEvaluationTargets {\n    evaluationTargets {\n      targetKind\n      key\n      name\n      description\n      targetVersion\n      options\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetEvaluationFiles {\n    evaluationFiles {\n      id\n      name\n      path\n      fileType\n    }\n  }\n",
): (typeof documents)["\n  query GetEvaluationFiles {\n    evaluationFiles {\n      id\n      name\n      path\n      fileType\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetEvaluationStats {\n    evaluationStats {\n      totalEvaluations\n      scheduledEvaluations\n      totalRuns\n      completedRuns\n      failedRuns\n      passRate\n      averageScore\n      lastRunAt\n      recentRuns {\n        id\n        evaluationId\n        status\n        summary\n        error\n        startedAt\n        finishedAt\n      }\n    }\n  }\n",
): (typeof documents)["\n  query GetEvaluationStats {\n    evaluationStats {\n      totalEvaluations\n      scheduledEvaluations\n      totalRuns\n      completedRuns\n      failedRuns\n      passRate\n      averageScore\n      lastRunAt\n      recentRuns {\n        id\n        evaluationId\n        status\n        summary\n        error\n        startedAt\n        finishedAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetEvaluationRuns($evaluationId: Int!, $limit: Int) {\n    evaluationRuns(evaluationId: $evaluationId, limit: $limit) {\n      ...EvaluationRunFields\n    }\n  }\n",
): (typeof documents)["\n  query GetEvaluationRuns($evaluationId: Int!, $limit: Int) {\n    evaluationRuns(evaluationId: $evaluationId, limit: $limit) {\n      ...EvaluationRunFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  subscription SubflowBuildEvent($jobId: String!) {\n    subflowBuildEvent(jobId: $jobId) {\n      jobId\n      sequence\n      kind\n      message\n      attempt\n      maxAttempts\n      thinking\n      detail\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n    }\n  }\n",
): (typeof documents)["\n  subscription SubflowBuildEvent($jobId: String!) {\n    subflowBuildEvent(jobId: $jobId) {\n      jobId\n      sequence\n      kind\n      message\n      attempt\n      maxAttempts\n      thinking\n      detail\n      createdAt\n      result {\n        name\n        key\n        description\n        definition\n        preview\n        testInput\n        expected\n        passed\n        score\n        output\n        toolCalls\n        steps\n        metrics\n        warnings\n        error\n        generationModel\n        decisionModel\n        judgeModel\n        attempt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateFileEntry(\n    $kind: FileEntryKind!\n    $parentId: Int\n    $name: String!\n    $description: String\n    $content: String\n    $private: Boolean\n    $root: Boolean\n  ) {\n    createFileEntry(\n      kind: $kind\n      parentId: $parentId\n      name: $name\n      description: $description\n      content: $content\n      private: $private\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateFileEntry(\n    $kind: FileEntryKind!\n    $parentId: Int\n    $name: String!\n    $description: String\n    $content: String\n    $private: Boolean\n    $root: Boolean\n  ) {\n    createFileEntry(\n      kind: $kind\n      parentId: $parentId\n      name: $name\n      description: $description\n      content: $content\n      private: $private\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateFileEntry(\n    $id: Int!\n    $name: String\n    $description: String\n    $parentId: Int\n    $private: Boolean\n    $readOnly: Boolean\n    $root: Boolean\n  ) {\n    updateFileEntry(\n      id: $id\n      name: $name\n      description: $description\n      parentId: $parentId\n      private: $private\n      readOnly: $readOnly\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateFileEntry(\n    $id: Int!\n    $name: String\n    $description: String\n    $parentId: Int\n    $private: Boolean\n    $readOnly: Boolean\n    $root: Boolean\n  ) {\n    updateFileEntry(\n      id: $id\n      name: $name\n      description: $description\n      parentId: $parentId\n      private: $private\n      readOnly: $readOnly\n      root: $root\n    ) {\n      ...FileEntryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation MoveFileEntries($ids: [Int!]!, $parentId: Int) {\n    moveFileEntries(ids: $ids, parentId: $parentId) {\n      destination {\n        ...FileEntryFields\n      }\n      moved {\n        ...FileEntryFields\n      }\n      unchanged {\n        ...FileEntryFields\n      }\n      failed {\n        id\n        path\n        message\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation MoveFileEntries($ids: [Int!]!, $parentId: Int) {\n    moveFileEntries(ids: $ids, parentId: $parentId) {\n      destination {\n        ...FileEntryFields\n      }\n      moved {\n        ...FileEntryFields\n      }\n      unchanged {\n        ...FileEntryFields\n      }\n      failed {\n        id\n        path\n        message\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteFileEntry($id: Int!, $recursive: Boolean = false) {\n    deleteFileEntry(id: $id, recursive: $recursive)\n  }\n",
): (typeof documents)["\n  mutation DeleteFileEntry($id: Int!, $recursive: Boolean = false) {\n    deleteFileEntry(id: $id, recursive: $recursive)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation WriteFileText($id: Int!, $content: String!) {\n    writeFileText(id: $id, content: $content) {\n      ...FileEntryFields\n    }\n  }\n",
): (typeof documents)["\n  mutation WriteFileText($id: Int!, $content: String!) {\n    writeFileText(id: $id, content: $content) {\n      ...FileEntryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UploadFiles($files: [File!]!, $parentId: Int) {\n    uploadFiles(files: $files, parentId: $parentId) {\n      ...FileEntryFields\n    }\n  }\n",
): (typeof documents)["\n  mutation UploadFiles($files: [File!]!, $parentId: Int) {\n    uploadFiles(files: $files, parentId: $parentId) {\n      ...FileEntryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation IndexFileTree($path: String, $apply: Boolean) {\n    indexFileTree(path: $path, apply: $apply)\n  }\n",
): (typeof documents)["\n  mutation IndexFileTree($path: String, $apply: Boolean) {\n    indexFileTree(path: $path, apply: $apply)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  fragment FileEntryFields on FileEntry {\n    id\n    parentId\n    kind\n    name\n    description\n    path\n    ownerId\n    private\n    readOnly\n    root\n    fileType\n    mimeType\n    size\n    contentHash\n    lastEditedAt\n    filesystemModifiedAt\n    createdAt\n    updatedAt\n    deletedAt\n  }\n",
): (typeof documents)["\n  fragment FileEntryFields on FileEntry {\n    id\n    parentId\n    kind\n    name\n    description\n    path\n    ownerId\n    private\n    readOnly\n    root\n    fileType\n    mimeType\n    size\n    contentHash\n    lastEditedAt\n    filesystemModifiedAt\n    createdAt\n    updatedAt\n    deletedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetFileEntries($parentId: Int, $includeDeleted: Boolean = false) {\n    fileEntries(parentId: $parentId, includeDeleted: $includeDeleted) {\n      ...FileEntryFields\n    }\n  }\n",
): (typeof documents)["\n  query GetFileEntries($parentId: Int, $includeDeleted: Boolean = false) {\n    fileEntries(parentId: $parentId, includeDeleted: $includeDeleted) {\n      ...FileEntryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetFileEntry($id: Int!) {\n    getFileEntry(id: $id) {\n      ...FileEntryFields\n    }\n  }\n",
): (typeof documents)["\n  query GetFileEntry($id: Int!) {\n    getFileEntry(id: $id) {\n      ...FileEntryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetFileText($id: Int!, $maxBytes: Int) {\n    getFileText(id: $id, maxBytes: $maxBytes)\n  }\n",
): (typeof documents)["\n  query GetFileText($id: Int!, $maxBytes: Int) {\n    getFileText(id: $id, maxBytes: $maxBytes)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query CreateFileViewToken($id: Int!) {\n    createFileViewToken(id: $id) {\n      url\n      expiresAt\n    }\n  }\n",
): (typeof documents)["\n  query CreateFileViewToken($id: Int!) {\n    createFileViewToken(id: $id) {\n      url\n      expiresAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  subscription FileEntryEvent {\n    fileEntryEvent {\n      type\n      id\n      parentId\n      path\n      at\n    }\n  }\n",
): (typeof documents)["\n  subscription FileEntryEvent {\n    fileEntryEvent {\n      type\n      id\n      parentId\n      path\n      at\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateModelDescription($name: String!, $description: String!) {\n    updateModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateModelDescription($name: String!, $description: String!) {\n    updateModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateModelDescription($name: String!, $description: String) {\n    createModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateModelDescription($name: String!, $description: String) {\n    createModel(name: $name, description: $description) {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetModels {\n    models {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n",
): (typeof documents)["\n  query GetModels {\n    models {\n      size\n      name\n      description\n      model\n      capabilities\n      pulled\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetInstalledModels {\n    installedModels {\n      name\n      description\n      pulled\n    }\n  }\n",
): (typeof documents)["\n  query GetInstalledModels {\n    installedModels {\n      name\n      description\n      pulled\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  subscription PullModel($name: String!) {\n    installModel(name: $name) {\n      completed\n      digest\n      status\n      total\n    }\n  }\n",
): (typeof documents)["\n  subscription PullModel($name: String!) {\n    installModel(name: $name) {\n      completed\n      digest\n      status\n      total\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateAppSettings(\n    $ollamaBaseUrl: String\n    $transcriberBackend: TranscriberBackend\n    $whisperApiUrl: String\n    $whisperModel: String\n    $maxParallelTasks: Int\n    $ollamaKeepAlive: String\n    $preloadModels: Boolean\n    $warmModelsOnStartup: Boolean\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateAppSettings(\n      ollamaBaseUrl: $ollamaBaseUrl\n      transcriberBackend: $transcriberBackend\n      whisperApiUrl: $whisperApiUrl\n      whisperModel: $whisperModel\n      maxParallelTasks: $maxParallelTasks\n      ollamaKeepAlive: $ollamaKeepAlive\n      preloadModels: $preloadModels\n      warmModelsOnStartup: $warmModelsOnStartup\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateAppSettings(\n    $ollamaBaseUrl: String\n    $transcriberBackend: TranscriberBackend\n    $whisperApiUrl: String\n    $whisperModel: String\n    $maxParallelTasks: Int\n    $ollamaKeepAlive: String\n    $preloadModels: Boolean\n    $warmModelsOnStartup: Boolean\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateAppSettings(\n      ollamaBaseUrl: $ollamaBaseUrl\n      transcriberBackend: $transcriberBackend\n      whisperApiUrl: $whisperApiUrl\n      whisperModel: $whisperModel\n      maxParallelTasks: $maxParallelTasks\n      ollamaKeepAlive: $ollamaKeepAlive\n      preloadModels: $preloadModels\n      warmModelsOnStartup: $warmModelsOnStartup\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query AppSettings {\n    appSettings {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  query AppSettings {\n    appSettings {\n      ollamaBaseUrl\n      transcriberBackend\n      whisperApiUrl\n      whisperModel\n      maxParallelTasks\n      ollamaKeepAlive\n      preloadModels\n      warmModelsOnStartup\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation SyncStandardFlows {\n    syncStandardFlows {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n",
): (typeof documents)["\n  mutation SyncStandardFlows {\n    syncStandardFlows {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ResetSubflowToStandard($subflowId: Int!, $version: Int) {\n    resetSubflowToStandard(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n",
): (typeof documents)["\n  mutation ResetSubflowToStandard($subflowId: Int!, $version: Int) {\n    resetSubflowToStandard(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation KeepMyStandardFlow($subflowId: Int!, $version: Int) {\n    keepMyStandardFlow(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n",
): (typeof documents)["\n  mutation KeepMyStandardFlow($subflowId: Int!, $version: Int) {\n    keepMyStandardFlow(subflowId: $subflowId, version: $version) {\n      id\n      name\n      key\n      version\n      sourceKey\n      sourceVersion\n      customized\n      dismissedVersion\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation RestoreStandardFlow($sourceKey: String!) {\n    restoreStandardFlow(sourceKey: $sourceKey) {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n",
): (typeof documents)["\n  mutation RestoreStandardFlow($sourceKey: String!) {\n    restoreStandardFlow(sourceKey: $sourceKey) {\n      added\n      updated\n      skippedCustomized\n      upToDate\n      conflicts\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation PublishStandardFlowFromSubflow(\n    $subflowId: Int!\n    $key: String\n    $name: String\n    $description: String\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowFromSubflow(\n      subflowId: $subflowId\n      key: $key\n      name: $name\n      description: $description\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      filePath\n      fileWarning\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n",
): (typeof documents)["\n  mutation PublishStandardFlowFromSubflow(\n    $subflowId: Int!\n    $key: String\n    $name: String\n    $description: String\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowFromSubflow(\n      subflowId: $subflowId\n      key: $key\n      name: $name\n      description: $description\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      filePath\n      fileWarning\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation PublishStandardFlowVersion(\n    $key: String!\n    $name: String\n    $description: String\n    $kind: String\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowVersion(\n      key: $key\n      name: $name\n      description: $description\n      kind: $kind\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n",
): (typeof documents)["\n  mutation PublishStandardFlowVersion(\n    $key: String!\n    $name: String\n    $description: String\n    $kind: String\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $notes: String\n    $applyToUsers: Boolean\n  ) {\n    publishStandardFlowVersion(\n      key: $key\n      name: $name\n      description: $description\n      kind: $kind\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      notes: $notes\n      applyToUsers: $applyToUsers\n    ) {\n      created\n      flow {\n        key\n        name\n        versionCount\n        latestVersion {\n          id\n          version\n          contentHash\n        }\n      }\n      version {\n        id\n        version\n        contentHash\n      }\n      applied\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query StandardFlowUpdates {\n    standardFlowUpdates {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      availableVersion\n      customized\n      dismissed\n      needsReview\n    }\n  }\n",
): (typeof documents)["\n  query StandardFlowUpdates {\n    standardFlowUpdates {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      availableVersion\n      customized\n      dismissed\n      needsReview\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query StandardFlowReview($subflowId: Int!, $version: Int) {\n    standardFlowReview(subflowId: $subflowId, version: $version) {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      targetVersion\n      customized\n      changes\n      currentContent\n      standardContent\n    }\n  }\n",
): (typeof documents)["\n  query StandardFlowReview($subflowId: Int!, $version: Int) {\n    standardFlowReview(subflowId: $subflowId, version: $version) {\n      subflowId\n      sourceKey\n      name\n      currentVersion\n      targetVersion\n      customized\n      changes\n      currentContent\n      standardContent\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query StandardFlows {\n    standardFlows {\n      key\n      name\n      description\n      kind\n      versionCount\n      updatedAt\n      latestVersion {\n        id\n        version\n        name\n        contentHash\n        notes\n        publishedAt\n      }\n    }\n  }\n",
): (typeof documents)["\n  query StandardFlows {\n    standardFlows {\n      key\n      name\n      description\n      kind\n      versionCount\n      updatedAt\n      latestVersion {\n        id\n        version\n        name\n        contentHash\n        notes\n        publishedAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query StandardFlowVersions($key: String!) {\n    standardFlowVersions(key: $key) {\n      id\n      version\n      name\n      contentHash\n      notes\n      publishedAt\n    }\n  }\n",
): (typeof documents)["\n  query StandardFlowVersions($key: String!) {\n    standardFlowVersions(key: $key) {\n      id\n      version\n      name\n      contentHash\n      notes\n      publishedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateSubflow(\n    $key: String!\n    $name: String!\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n  ) {\n    createSubflow(\n      key: $key\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateSubflow(\n    $key: String!\n    $name: String!\n    $definition: JSON!\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n  ) {\n    createSubflow(\n      key: $key\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateSubflow(\n    $id: Int!\n    $name: String\n    $definition: JSON\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $key: String\n  ) {\n    updateSubflow(\n      id: $id\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      key: $key\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateSubflow(\n    $id: Int!\n    $name: String\n    $definition: JSON\n    $inputMappings: JSON\n    $outputMappings: JSON\n    $maxDepth: Int\n    $key: String\n  ) {\n    updateSubflow(\n      id: $id\n      name: $name\n      definition: $definition\n      inputMappings: $inputMappings\n      outputMappings: $outputMappings\n      maxDepth: $maxDepth\n      key: $key\n    ) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteSubflow($id: Int!) {\n    deleteSubflow(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteSubflow($id: Int!) {\n    deleteSubflow(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DissolveSubflow($id: Int!) {\n    dissolveSubflow(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DissolveSubflow($id: Int!) {\n    dissolveSubflow(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CloneSubflow($id: Int!) {\n    cloneSubflow(id: $id) {\n      id\n      name\n      key\n      version\n    }\n  }\n",
): (typeof documents)["\n  mutation CloneSubflow($id: Int!) {\n    cloneSubflow(id: $id) {\n      id\n      name\n      key\n      version\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ExportSubflow($id: Int!) {\n    exportSubflow(id: $id)\n  }\n",
): (typeof documents)["\n  mutation ExportSubflow($id: Int!) {\n    exportSubflow(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ImportSubflow($file: JSON!) {\n    importSubflow(file: $file) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n",
): (typeof documents)["\n  mutation ImportSubflow($file: JSON!) {\n    importSubflow(file: $file) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateSubflowInstance(\n    $subflowId: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createSubflowInstance(\n      subflowId: $subflowId\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateSubflowInstance(\n    $subflowId: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createSubflowInstance(\n      subflowId: $subflowId\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateStandardSubflowInstance(\n    $sourceKey: String!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createStandardSubflowInstance(\n      sourceKey: $sourceKey\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateStandardSubflowInstance(\n    $sourceKey: String!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    createStandardSubflowInstance(\n      sourceKey: $sourceKey\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteSubflowInstance($id: Int!) {\n    deleteSubflowInstance(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteSubflowInstance($id: Int!) {\n    deleteSubflowInstance(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateSubflowInstance(\n    $id: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    updateSubflowInstance(\n      id: $id\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      name\n      positionX\n      positionY\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateSubflowInstance(\n    $id: Int!\n    $name: String\n    $positionX: Float\n    $positionY: Float\n  ) {\n    updateSubflowInstance(\n      id: $id\n      name: $name\n      positionX: $positionX\n      positionY: $positionY\n    ) {\n      id\n      name\n      positionX\n      positionY\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ForkSubflow($id: Int!, $name: String) {\n    forkSubflow(id: $id, name: $name) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n",
): (typeof documents)["\n  mutation ForkSubflow($id: Int!, $name: String) {\n    forkSubflow(id: $id, name: $name) {\n      id\n      name\n      key\n      version\n      definition\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetSubflows {\n    subflows {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  query GetSubflows {\n    subflows {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      sourceKey\n      customized\n      createdAt\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetSubflow($id: Int!) {\n    subflow(id: $id) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      createdAt\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  query GetSubflow($id: Int!) {\n    subflow(id: $id) {\n      id\n      name\n      key\n      version\n      definition\n      inputMappings\n      outputMappings\n      maxDepth\n      createdAt\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query SubflowDefinition($id: Int!) {\n    subflowDefinition(id: $id)\n  }\n",
): (typeof documents)["\n  query SubflowDefinition($id: Int!) {\n    subflowDefinition(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetSubflowInstances {\n    subflowInstances {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n      createdAt\n      updatedAt\n    }\n  }\n",
): (typeof documents)["\n  query GetSubflowInstances {\n    subflowInstances {\n      id\n      subflowId\n      name\n      positionX\n      positionY\n      entryTaskId\n      entryTemplateTaskId\n      exits\n      createdAt\n      updatedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateTask(\n    $name: String!\n    $type: TaskType!\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    createTask(\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateTask(\n    $name: String!\n    $type: TaskType!\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    createTask(\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateTask(\n    $id: Int!\n    $name: String\n    $type: TaskType\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    updateTask(\n      id: $id\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateTask(\n    $id: Int!\n    $name: String\n    $type: TaskType\n    $decisionId: Int\n    $fallbackTaskId: Int\n    $toolKey: String\n    $toolConfig: JSON\n    $toolOutputType: ToolOutputType\n    $onTrueTaskId: Int\n    $onFalseTaskId: Int\n    $joinTaskId: Int\n    $model: String\n    $decisionModel: String\n    $decisionStateConfig: JSON\n    $forceUserDecideIfNoMatch: Boolean\n    $userDecisionType: UserDecisionType\n    $userDecisionConfig: JSON\n    $canRunInParallel: Boolean\n    $prioritize: Boolean\n  ) {\n    updateTask(\n      id: $id\n      name: $name\n      type: $type\n      decisionId: $decisionId\n      fallbackTaskId: $fallbackTaskId\n      toolKey: $toolKey\n      toolConfig: $toolConfig\n      toolOutputType: $toolOutputType\n      onTrueTaskId: $onTrueTaskId\n      onFalseTaskId: $onFalseTaskId\n      joinTaskId: $joinTaskId\n      model: $model\n      decisionModel: $decisionModel\n      decisionStateConfig: $decisionStateConfig\n      forceUserDecideIfNoMatch: $forceUserDecideIfNoMatch\n      userDecisionType: $userDecisionType\n      userDecisionConfig: $userDecisionConfig\n      canRunInParallel: $canRunInParallel\n      prioritize: $prioritize\n    ) {\n      id\n      name\n      type\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteTask($id: Int!) {\n    deleteTask(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteTask($id: Int!) {\n    deleteTask(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateTaskResult(\n    $type: DecisionType!\n    $taskId: Int!\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    createTaskResult(\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateTaskResult(\n    $type: DecisionType!\n    $taskId: Int!\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    createTaskResult(\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateTaskResult(\n    $id: Int!\n    $type: DecisionType\n    $taskId: Int\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    updateTaskResult(\n      id: $id\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateTaskResult(\n    $id: Int!\n    $type: DecisionType\n    $taskId: Int\n    $confidenceThreshold: Float\n    $probabilityThreshold: Float\n    $scoreThreshold: Float\n    $resultTaskId: Int\n    $option: String\n  ) {\n    updateTaskResult(\n      id: $id\n      type: $type\n      taskId: $taskId\n      confidenceThreshold: $confidenceThreshold\n      probabilityThreshold: $probabilityThreshold\n      scoreThreshold: $scoreThreshold\n      resultTaskId: $resultTaskId\n      option: $option\n    ) {\n      confidenceThreshold\n      id\n      option\n      probabilityThreshold\n      resultTaskId\n      scoreThreshold\n      taskId\n      type\n      appendState\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteTaskResult($id: Int!) {\n    deleteTaskResult(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteTaskResult($id: Int!) {\n    deleteTaskResult(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateUserDecisionOption(\n    $taskId: Int!\n    $kind: UserDecisionOptionKind!\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    createUserDecisionOption(\n      taskId: $taskId\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateUserDecisionOption(\n    $taskId: Int!\n    $kind: UserDecisionOptionKind!\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    createUserDecisionOption(\n      taskId: $taskId\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateUserDecisionOption(\n    $id: Int!\n    $kind: UserDecisionOptionKind\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    updateUserDecisionOption(\n      id: $id\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateUserDecisionOption(\n    $id: Int!\n    $kind: UserDecisionOptionKind\n    $label: String\n    $description: String\n    $value: String\n    $selector: JSON\n    $labelPath: String\n    $descriptionPath: String\n    $valuePath: String\n    $resultTaskId: Int\n    $appendState: Boolean\n    $sortOrder: Int\n  ) {\n    updateUserDecisionOption(\n      id: $id\n      kind: $kind\n      label: $label\n      description: $description\n      value: $value\n      selector: $selector\n      labelPath: $labelPath\n      descriptionPath: $descriptionPath\n      valuePath: $valuePath\n      resultTaskId: $resultTaskId\n      appendState: $appendState\n      sortOrder: $sortOrder\n    ) {\n      id\n      taskId\n      kind\n      label\n      description\n      value\n      selector\n      labelPath\n      descriptionPath\n      valuePath\n      resultTaskId\n      appendState\n      sortOrder\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteUserDecisionOption($id: Int!) {\n    deleteUserDecisionOption(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteUserDecisionOption($id: Int!) {\n    deleteUserDecisionOption(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation AnswerUserDecision($queuedTaskId: Int!, $optionId: String!) {\n    answerUserDecision(queuedTaskId: $queuedTaskId, optionId: $optionId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation AnswerUserDecision($queuedTaskId: Int!, $optionId: String!) {\n    answerUserDecision(queuedTaskId: $queuedTaskId, optionId: $optionId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DismissQueuedTask($id: Int!) {\n    dismissQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation DismissQueuedTask($id: Int!) {\n    dismissQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation RetryQueuedTask($id: Int!) {\n    retryQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation RetryQueuedTask($id: Int!) {\n    retryQueuedTask(id: $id) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateQueuedTask(\n    $taskId: Int\n    $state: String!\n    $fileIds: [Int!]\n    $folderIds: [Int!]\n  ) {\n    createQueuedTask(\n      taskId: $taskId\n      state: $state\n      fileIds: $fileIds\n      folderIds: $folderIds\n    ) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateQueuedTask(\n    $taskId: Int\n    $state: String!\n    $fileIds: [Int!]\n    $folderIds: [Int!]\n  ) {\n    createQueuedTask(\n      taskId: $taskId\n      state: $state\n      fileIds: $fileIds\n      folderIds: $folderIds\n    ) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetTasks {\n    tasks {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        resultTaskId\n        scoreThreshold\n        type\n        taskId\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n",
): (typeof documents)["\n  query GetTasks {\n    tasks {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        resultTaskId\n        scoreThreshold\n        type\n        taskId\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetTask($id: Int!) {\n    getTask(id: $id) {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        type\n        taskId\n        scoreThreshold\n        resultTaskId\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n",
): (typeof documents)["\n  query GetTask($id: Int!) {\n    getTask(id: $id) {\n      id\n      name\n      type\n      fallbackTaskId\n      toolKey\n      toolConfig\n      toolOutputType\n      onTrueTaskId\n      onFalseTaskId\n      joinTaskId\n      model\n      decisionModel\n      decisionStateConfig\n      forceUserDecideIfNoMatch\n      userDecisionType\n      userDecisionConfig\n      canRunInParallel\n      prioritize\n      subflowInstanceId\n      subflowBoundaryRole\n      subflowBoundaryExitId\n      tool {\n        key\n        name\n        description\n        usesModel\n        outputTypes\n        foreachOutputDescription\n      }\n      taskResults {\n        type\n        taskId\n        scoreThreshold\n        resultTaskId\n        confidenceThreshold\n        id\n        option\n        probabilityThreshold\n        appendState\n      }\n      userDecisionOptions {\n        id\n        taskId\n        kind\n        label\n        description\n        value\n        selector\n        labelPath\n        descriptionPath\n        valuePath\n        resultTaskId\n        appendState\n        sortOrder\n      }\n      decision {\n        id\n        options\n        type\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query QueuedTask($runId: String) {\n    queuedTask(runId: $runId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n",
): (typeof documents)["\n  query QueuedTask($runId: String) {\n    queuedTask(runId: $runId) {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query ActiveQueuedTasks {\n    activeQueuedTasks {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n",
): (typeof documents)["\n  query ActiveQueuedTasks {\n    activeQueuedTasks {\n      id\n      taskId\n      state\n      toolState\n      parentQueuedTaskId\n      forkGroupId\n      forkIndex\n      isJoin\n      depth\n      status\n      runId\n      queued_by\n      queued_at\n      result\n      pendingChoice\n      model\n      decisionModel\n      task {\n        id\n        name\n        type\n        toolKey\n        toolConfig\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query StandardRunHistory($limit: Int, $offset: Int) {\n    standardRunHistory(limit: $limit, offset: $offset) {\n      id\n      status\n      state\n      startTaskId\n      createdAt\n      updatedAt\n      steps {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        forkGroupId\n        forkIndex\n        isJoin\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n",
): (typeof documents)["\n  query StandardRunHistory($limit: Int, $offset: Int) {\n    standardRunHistory(limit: $limit, offset: $offset) {\n      id\n      status\n      state\n      startTaskId\n      createdAt\n      updatedAt\n      steps {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        forkGroupId\n        forkIndex\n        isJoin\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  subscription QueuedTaskEvent {\n    queuedTaskEvent {\n      message\n      queuedTask {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n",
): (typeof documents)["\n  subscription QueuedTaskEvent {\n    queuedTaskEvent {\n      message\n      queuedTask {\n        id\n        taskId\n        state\n        toolState\n        parentQueuedTaskId\n        depth\n        status\n        runId\n        queued_by\n        queued_at\n        result\n        pendingChoice\n        model\n        decisionModel\n        task {\n          id\n          name\n          type\n          toolKey\n          toolConfig\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query ExportTasks($taskIds: [Int!]) {\n    exportTasks(taskIds: $taskIds)\n  }\n",
): (typeof documents)["\n  query ExportTasks($taskIds: [Int!]) {\n    exportTasks(taskIds: $taskIds)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ImportTasks(\n    $data: JSON!\n    $reuseExisting: Boolean\n    $subflowId: Int\n  ) {\n    importTasks(\n      data: $data\n      reuseExisting: $reuseExisting\n      subflowId: $subflowId\n    )\n  }\n",
): (typeof documents)["\n  mutation ImportTasks(\n    $data: JSON!\n    $reuseExisting: Boolean\n    $subflowId: Int\n  ) {\n    importTasks(\n      data: $data\n      reuseExisting: $reuseExisting\n      subflowId: $subflowId\n    )\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateCategory($name: String!) {\n    createCategory(name: $name) {\n      ...CategoryFields\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateCategory($name: String!) {\n    createCategory(name: $name) {\n      ...CategoryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteCategory($id: Int!) {\n    deleteCategory(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteCategory($id: Int!) {\n    deleteCategory(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation CreateTodo(\n    $name: String!\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    createTodo(\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n",
): (typeof documents)["\n  mutation CreateTodo(\n    $name: String!\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    createTodo(\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateTodo(\n    $id: Int!\n    $name: String\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    updateTodo(\n      id: $id\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateTodo(\n    $id: Int!\n    $name: String\n    $description: String\n    $doByDate: DateTime\n    $actor_id: Int\n    $category: String\n    $categories: [String!]\n  ) {\n    updateTodo(\n      id: $id\n      name: $name\n      description: $description\n      doByDate: $doByDate\n      actor_id: $actor_id\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation MarkTodoDone($id: Int!, $done: Boolean!) {\n    markTodoDone(id: $id, done: $done) {\n      ...TodoFields\n    }\n  }\n",
): (typeof documents)["\n  mutation MarkTodoDone($id: Int!, $done: Boolean!) {\n    markTodoDone(id: $id, done: $done) {\n      ...TodoFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation DeleteTodo($id: Int!) {\n    deleteTodo(id: $id)\n  }\n",
): (typeof documents)["\n  mutation DeleteTodo($id: Int!) {\n    deleteTodo(id: $id)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation ArchiveTodo($id: Int!, $archived: Boolean) {\n    archiveTodo(id: $id, archived: $archived) {\n      ...TodoFields\n    }\n  }\n",
): (typeof documents)["\n  mutation ArchiveTodo($id: Int!, $archived: Boolean) {\n    archiveTodo(id: $id, archived: $archived) {\n      ...TodoFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  fragment CategoryFields on Category {\n    id\n    name\n    ownerId\n    createdAt\n    updatedAt\n  }\n",
): (typeof documents)["\n  fragment CategoryFields on Category {\n    id\n    name\n    ownerId\n    createdAt\n    updatedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  fragment TodoFields on Todo {\n    id\n    name\n    description\n    done\n    doByDate\n    createdAt\n    archivedAt\n    archived\n    authorId\n    actorId\n    categories {\n      id\n      name\n    }\n  }\n",
): (typeof documents)["\n  fragment TodoFields on Todo {\n    id\n    name\n    description\n    done\n    doByDate\n    createdAt\n    archivedAt\n    archived\n    authorId\n    actorId\n    categories {\n      id\n      name\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetTodos(\n    $includeArchived: Boolean = false\n    $category: String\n    $categories: [String!]\n  ) {\n    getTodos(\n      includeArchived: $includeArchived\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n",
): (typeof documents)["\n  query GetTodos(\n    $includeArchived: Boolean = false\n    $category: String\n    $categories: [String!]\n  ) {\n    getTodos(\n      includeArchived: $includeArchived\n      category: $category\n      categories: $categories\n    ) {\n      ...TodoFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetCategories {\n    getCategories {\n      ...CategoryFields\n    }\n  }\n",
): (typeof documents)["\n  query GetCategories {\n    getCategories {\n      ...CategoryFields\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation TestTool(\n    $key: String!\n    $state: String!\n    $toolConfig: JSON\n    $model: String\n    $decisionModel: String\n    $toolState: JSON\n    $outputType: String\n  ) {\n    testTool(\n      key: $key\n      state: $state\n      toolConfig: $toolConfig\n      model: $model\n      decisionModel: $decisionModel\n      toolState: $toolState\n      outputType: $outputType\n    ) {\n      output\n      summary\n      state\n      toolState\n    }\n  }\n",
): (typeof documents)["\n  mutation TestTool(\n    $key: String!\n    $state: String!\n    $toolConfig: JSON\n    $model: String\n    $decisionModel: String\n    $toolState: JSON\n    $outputType: String\n  ) {\n    testTool(\n      key: $key\n      state: $state\n      toolConfig: $toolConfig\n      model: $model\n      decisionModel: $decisionModel\n      toolState: $toolState\n      outputType: $outputType\n    ) {\n      output\n      summary\n      state\n      toolState\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetTools {\n    tools {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n",
): (typeof documents)["\n  query GetTools {\n    tools {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetTool($key: String!) {\n    getTool(key: $key) {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n",
): (typeof documents)["\n  query GetTool($key: String!) {\n    getTool(key: $key) {\n      key\n      name\n      description\n      category\n      inputMode\n      inputSchema\n      outputDescription\n      usesModel\n      outputTypes\n      foreachOutputDescription\n      exampleConfig\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query AdminUsers {\n    adminUsers {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n",
): (typeof documents)["\n  query AdminUsers {\n    adminUsers {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation SetUserAdmin($id: Int!, $isAdmin: Boolean!) {\n    setUserAdmin(id: $id, isAdmin: $isAdmin) {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n",
): (typeof documents)["\n  mutation SetUserAdmin($id: Int!, $isAdmin: Boolean!) {\n    setUserAdmin(id: $id, isAdmin: $isAdmin) {\n      id\n      name\n      email\n      isAdmin\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password)\n  }\n",
): (typeof documents)["\n  mutation Login($email: String!, $password: String!) {\n    login(email: $email, password: $password)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation MyMutation($email: String!, $name: String!, $password: String!) {\n    createUser(email: $email, name: $name, password: $password)\n  }\n",
): (typeof documents)["\n  mutation MyMutation($email: String!, $name: String!, $password: String!) {\n    createUser(email: $email, name: $name, password: $password)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  mutation UpdateUserSettings(\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateUserSettings(\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      userId\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n    }\n  }\n",
): (typeof documents)["\n  mutation UpdateUserSettings(\n    $defaultTaskId: Int\n    $defaultModelName: String\n    $defaultDecisionModelName: String\n    $defaultVisionModelName: String\n    $defaultOcrModelName: String\n  ) {\n    updateUserSettings(\n      defaultTaskId: $defaultTaskId\n      defaultModelName: $defaultModelName\n      defaultDecisionModelName: $defaultDecisionModelName\n      defaultVisionModelName: $defaultVisionModelName\n      defaultOcrModelName: $defaultOcrModelName\n    ) {\n      userId\n      defaultTaskId\n      defaultModelName\n      defaultDecisionModelName\n      defaultVisionModelName\n      defaultOcrModelName\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetUsers {\n    users {\n      id\n      name\n    }\n  }\n",
): (typeof documents)["\n  query GetUsers {\n    users {\n      id\n      name\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(
  source: "\n  query GetMe {\n    me {\n      email\n      id\n      name\n      isAdmin\n      settings {\n        defaultTaskId\n        defaultModelName\n        defaultDecisionModelName\n        defaultVisionModelName\n        defaultOcrModelName\n      }\n    }\n  }\n",
): (typeof documents)["\n  query GetMe {\n    me {\n      email\n      id\n      name\n      isAdmin\n      settings {\n        defaultTaskId\n        defaultModelName\n        defaultDecisionModelName\n        defaultVisionModelName\n        defaultOcrModelName\n      }\n    }\n  }\n"];

export function gql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> =
  TDocumentNode extends DocumentNode<infer TType, any> ? TType : never;
