// relations.ts
import * as schema from "../schema";
import { defineRelations } from "drizzle-orm";

export const relations = defineRelations(schema, (r) => ({
  users: {
    todos: r.many.todos(),
    todos_todo: r.many.todos(),
    categories: r.many.categories(),
    settings: r.one.userSettings({
      from: r.users.id,
      to: r.userSettings.userId,
    }),
  },

  categories: {
    owner: r.one.users({
      from: r.categories.ownerId,
      to: r.users.id,
    }),
    todos: r.many.todos({
      from: r.categories.id.through(r.todoCategories.categoryId),
      to: r.todos.id.through(r.todoCategories.todoId),
    }),
  },

  todoCategories: {
    todo: r.one.todos({
      from: r.todoCategories.todoId,
      to: r.todos.id,
    }),
    category: r.one.categories({
      from: r.todoCategories.categoryId,
      to: r.categories.id,
    }),
  },

  todos: {
    author: r.one.users({
      from: r.todos.authorId,
      to: r.users.id,
    }),
    categories: r.many.categories({
      from: r.todos.id.through(r.todoCategories.todoId),
      to: r.categories.id.through(r.todoCategories.categoryId),
    }),
  },

  fileEntries: {
    parent: r.one.fileEntries({
      from: r.fileEntries.parentId,
      to: r.fileEntries.id,
      alias: "parent",
    }),
    children: r.many.fileEntries({
      from: r.fileEntries.id,
      to: r.fileEntries.parentId,
      alias: "children",
    }),
  },

  decisions: {
    author: r.one.users({
      from: r.decisions.authorId,
      to: r.users.id,
    }),
  },

  runs: {
    user: r.one.users({
      from: r.runs.userId,
      to: r.users.id,
    }),
    startTask: r.one.tasks({
      from: r.runs.startTaskId,
      to: r.tasks.id,
    }),
    steps: r.many.queuedTasks(),
    attempts: r.many.stepAttempts(),
    traceEvents: r.many.traceEvents(),
  },

  apiEndpoints: {
    user: r.one.users({
      from: r.apiEndpoints.userId,
      to: r.users.id,
    }),
    task: r.one.tasks({
      from: r.apiEndpoints.taskId,
      to: r.tasks.id,
    }),
    requests: r.many.apiRequests(),
  },

  apiRequests: {
    endpoint: r.one.apiEndpoints({
      from: r.apiRequests.endpointId,
      to: r.apiEndpoints.id,
    }),
    user: r.one.users({
      from: r.apiRequests.userId,
      to: r.users.id,
    }),
    run: r.one.runs({
      from: r.apiRequests.runId,
      to: r.runs.id,
    }),
  },

  queuedTasks: {
    user: r.one.users({
      from: r.queuedTasks.queued_by,
      to: r.users.id,
    }),

    task: r.one.tasks({
      from: r.queuedTasks.taskId,
      to: r.tasks.id,
    }),

    run: r.one.runs({
      from: r.queuedTasks.runId,
      to: r.runs.id,
    }),

    attempts: r.many.stepAttempts(),
  },

  stepAttempts: {
    step: r.one.queuedTasks({
      from: r.stepAttempts.queuedTaskId,
      to: r.queuedTasks.id,
    }),
    run: r.one.runs({
      from: r.stepAttempts.runId,
      to: r.runs.id,
    }),
    traceEvents: r.many.traceEvents(),
  },

  traceEvents: {
    run: r.one.runs({
      from: r.traceEvents.runId,
      to: r.runs.id,
    }),
    attempt: r.one.stepAttempts({
      from: r.traceEvents.attemptId,
      to: r.stepAttempts.id,
    }),
  },

  tasks: {
    taskResults: r.many.taskResults(),
    userDecisionOptions: r.many.userDecisionOptions(),
    decision: r.one.decisions({
      from: r.tasks.decisionId,
      to: r.decisions.id,
    }),
    fallbackTask: r.one.tasks({
      from: r.tasks.fallbackTaskId,
      to: r.tasks.id,
      alias: "fallbackTask",
    }),
  },

  userDecisionOptions: {
    task: r.one.tasks({
      from: r.userDecisionOptions.taskId,
      to: r.tasks.id,
    }),

    resultTask: r.one.tasks({
      from: r.userDecisionOptions.resultTaskId,
      to: r.tasks.id,
      alias: "resultTask",
    }),
  },

  taskResults: {
    task: r.one.tasks({
      from: r.taskResults.taskId,
      to: r.tasks.id,
    }),

    resultTask: r.one.tasks({
      from: r.taskResults.resultTaskId,
      to: r.tasks.id,
      alias: "resultTask",
    }),
  },

  todos_todo: {
    actor: r.one.users({
      from: r.todos.actorId,
      to: r.users.id,
    }),
  },

  userSettings: {
    user: r.one.users({
      from: r.userSettings.userId,
      to: r.users.id,
    }),
    rootFolder: r.one.fileEntries({
      from: r.userSettings.rootFolderId,
      to: r.fileEntries.id,
    }),
    defaultTask: r.one.tasks({
      from: r.userSettings.defaultTaskId,
      to: r.tasks.id,
    }),
    defaultModel: r.one.models({
      from: r.userSettings.defaultModelName,
      to: r.models.name,
    }),
    defaultDecisionModel: r.one.models({
      from: r.userSettings.defaultDecisionModelName,
      to: r.models.name,
    }),
    defaultVisionModel: r.one.models({
      from: r.userSettings.defaultVisionModelName,
      to: r.models.name,
    }),
    defaultOcrModel: r.one.models({
      from: r.userSettings.defaultOcrModelName,
      to: r.models.name,
    }),
  },

  subflows: {
    owner: r.one.users({
      from: r.subflows.ownerId,
      to: r.users.id,
    }),
  },

  standardFlows: {
    versions: r.many.standardFlowVersions(),
  },

  standardFlowVersions: {
    standardFlow: r.one.standardFlows({
      from: r.standardFlowVersions.standardFlowId,
      to: r.standardFlows.id,
    }),
    publisher: r.one.users({
      from: r.standardFlowVersions.publishedBy,
      to: r.users.id,
    }),
  },

  standardFlowSuppressions: {
    owner: r.one.users({
      from: r.standardFlowSuppressions.ownerId,
      to: r.users.id,
    }),
  },

  evaluations: {
    author: r.one.users({
      from: r.evaluations.authorId,
      to: r.users.id,
    }),
    runs: r.many.evalRuns({
      from: r.evaluations.id,
      to: r.evalRuns.evaluationId,
    }),
    attachments: r.many.evaluationAttachments({
      from: r.evaluations.id,
      to: r.evaluationAttachments.evaluationId,
    }),
  },

  evaluationAttachments: {
    evaluation: r.one.evaluations({
      from: r.evaluationAttachments.evaluationId,
      to: r.evaluations.id,
    }),
  },

  evalRuns: {
    evaluation: r.one.evaluations({
      from: r.evalRuns.evaluationId,
      to: r.evaluations.id,
    }),
    cases: r.many.evalCaseResults(),
    scores: r.many.evalVersionScores(),
  },

  evalCaseResults: {
    run: r.one.evalRuns({
      from: r.evalCaseResults.runId,
      to: r.evalRuns.id,
    }),
  },

  evalVersionScores: {
    run: r.one.evalRuns({
      from: r.evalVersionScores.runId,
      to: r.evalRuns.id,
    }),
  },
}));
