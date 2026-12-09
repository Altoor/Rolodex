import type { FlowTask } from "../taskFlowTypes";
import type { SubflowDefinition, SubflowNestedTask } from "../subflowTypes";
import {
  getSubflowEntryTaskId,
  getSubflowExitTaskId,
} from "./subflowGraph";

/** Slug-like key used when encapsulating tasks into a new template. */
export function subflowKeyFromName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Builds the initial definition for a new subflow from the selected canvas
 * tasks, including its entry task and a single default exit.
 */
export function buildSubflowDraft(
  tasks: FlowTask[],
  taskIds: number[],
): SubflowDefinition {
  const nestedTasks: SubflowNestedTask[] = tasks
    .filter((task) => taskIds.includes(task.id))
    .map(
      (task) =>
        ({
          id: task.id,
          name: task.name,
          type: task.type,
          decisionId: task.decision?.id ?? null,
          fallbackTaskId: task.fallbackTaskId,
          toolKey: task.toolKey,
          toolConfig: task.toolConfig,
          toolOutputType: task.toolOutputType,
          onTrueTaskId: task.onTrueTaskId,
          onFalseTaskId: task.onFalseTaskId,
          joinTaskId: task.joinTaskId,
          model: task.model,
          decisionModel: task.decisionModel,
          decisionStateConfig: task.decisionStateConfig,
          forceUserDecideIfNoMatch: task.forceUserDecideIfNoMatch,
          canRunInParallel: task.canRunInParallel,
          prioritize: task.prioritize,
          userDecisionType: task.userDecisionType,
          userDecisionConfig: task.userDecisionConfig,
          taskResults: task.taskResults,
          userDecisionOptions: task.userDecisionOptions,
        }) as SubflowNestedTask,
    );

  const draft: SubflowDefinition = {
    format: "rolodex-tasks",
    version: 1,
    tasks: nestedTasks,
    decisions: [],
    entryName: "Enter",
  };
  draft.entryTaskId = getSubflowEntryTaskId(draft);

  // Start with one output wired to the natural exit so the collapsed node can
  // be connected immediately; users can add more exits.
  const exitTaskId = getSubflowExitTaskId(draft);
  draft.exits =
    exitTaskId != null
      ? [
          {
            id: "out",
            name: "Out",
            sourceTaskId: exitTaskId,
            sourceHandle: null,
          },
        ]
      : [];

  return draft;
}
