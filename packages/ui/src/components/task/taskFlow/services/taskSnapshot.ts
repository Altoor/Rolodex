import type { CreateTaskMutation } from "@repo/queries/__generated__/graphql";
import type { SubflowNestedTask } from "../subflowTypes";

/**
 * Converts a freshly-created task into the snapshot stored inside a subflow
 * definition, so a task created inside a subflow becomes a member immediately.
 */
export function toNestedTask(
  created: NonNullable<CreateTaskMutation["createTask"]>,
  fallbackTaskId: number | null,
): SubflowNestedTask | null {
  if (created.id == null) return null;
  return {
    id: created.id,
    name: created.name ?? "Untitled task",
    type: created.type ?? "decision",
    decisionId: created.decision?.id ?? null,
    fallbackTaskId,
    toolKey: created.toolKey ?? null,
    toolConfig: created.toolConfig ?? null,
    toolOutputType: created.toolOutputType ?? "normal",
    onTrueTaskId: created.onTrueTaskId ?? null,
    onFalseTaskId: created.onFalseTaskId ?? null,
    joinTaskId: created.joinTaskId ?? null,
    model: created.model ?? null,
    decisionModel: created.decisionModel ?? null,
    decisionStateConfig: created.decisionStateConfig ?? null,
    forceUserDecideIfNoMatch: created.forceUserDecideIfNoMatch ?? false,
    canRunInParallel: created.canRunInParallel ?? false,
    prioritize: created.prioritize ?? false,
    userDecisionType: created.userDecisionType ?? "buttons",
    userDecisionConfig: created.userDecisionConfig ?? null,
    taskResults: [],
    userDecisionOptions: (created.userDecisionOptions ?? [])
      .filter(
        (option): option is typeof option & { id: number } =>
          option.id != null,
      )
      .map((option) => ({
        id: option.id,
        label: option.label ?? null,
        resultTaskId: option.resultTaskId ?? null,
      })),
  };
}
