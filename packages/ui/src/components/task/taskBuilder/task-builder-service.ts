import type {
  DecisionType,
  GetModelsQuery,
  GetTasksQuery,
} from "@repo/queries/__generated__/graphql";
import {
  NO_BRANCH_TASK,
  USE_USER_DEFAULT_MODEL,
  type TaskDecisionFormValue,
  type TaskFormValues,
  type TaskResultFormValues,
  type UserDecisionOptionFormValues,
} from "../task-form";

/** Defaults the backend applies to auto-created result branches. */
export const DEFAULT_PROBABILITY_THRESHOLD = 0.8;
export const DEFAULT_CONFIDENCE_THRESHOLD = 0.5;

export interface BranchTaskOption {
  id: number;
  name: string;
  type?: string | null;
}

export const parseBranchTaskId = (value: string): number | null => {
  if (!value || value === NO_BRANCH_TASK) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** Parses the optional toolConfig textarea. Throws on invalid JSON. */
export function parseToolConfigText(
  text: string,
): Record<string, unknown> | null {
  if (!text.trim()) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : String(err), {
      cause: err,
    });
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("toolConfig must be a JSON object");
  }

  return parsed as Record<string, unknown>;
}

/** Parses an optional dynamic-option selector JSON text. */
export function parseSelectorText(
  text: string,
): Record<string, unknown> | null {
  if (!text.trim()) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : String(err), {
      cause: err,
    });
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("selector must be a JSON object");
  }

  return parsed as Record<string, unknown>;
}

/** Builds the create/update task mutation variables from form values. */
export function buildTaskVariables(
  values: TaskFormValues,
  selectedDecisionId: number | undefined,
) {
  const isIfTool = values.type === "tool" && values.toolKey === "if";
  const isForeach =
    values.type === "tool" && values.toolOutputType === "foreach";

  return {
    name: values.name,
    type: values.type,
    decisionId: values.type === "decision" ? selectedDecisionId : undefined,
    toolKey: values.type === "tool" ? values.toolKey : null,
    toolConfig: parseToolConfigText(
      values.type === "tool" ? values.toolConfigText : "",
    ),
    toolOutputType:
      values.type === "tool" ? values.toolOutputType : ("normal" as const),
    onTrueTaskId: isIfTool ? parseBranchTaskId(values.onTrueTaskId) : null,
    onFalseTaskId: isIfTool ? parseBranchTaskId(values.onFalseTaskId) : null,
    joinTaskId: isForeach ? parseBranchTaskId(values.joinTaskId) : null,
    model: values.model === USE_USER_DEFAULT_MODEL ? null : values.model,
    decisionModel:
      values.decisionModel === USE_USER_DEFAULT_MODEL
        ? null
        : values.decisionModel,
    decisionStateConfig:
      values.type === "decision"
        ? {
            mode: values.decisionStateMode,
            paths: values.decisionStatePaths
              .map((entry) => entry.path.trim())
              .filter(Boolean),
          }
        : undefined,
    forceUserDecideIfNoMatch:
      values.type === "decision" ? values.forceUserDecideIfNoMatch : undefined,
    userDecisionType:
      values.type === "userDecision" ? values.userDecisionType : undefined,
    userDecisionConfig:
      values.type === "userDecision" ? values.userDecisionConfig : undefined,
    canRunInParallel: values.canRunInParallel,
    prioritize: values.prioritize,
  };
}

/** Builds a create/update user-decision option mutation payload. */
export function buildUserDecisionOptionVariables(
  option: UserDecisionOptionFormValues,
  taskId: number,
) {
  return {
    taskId,
    kind: option.kind,
    label: option.kind === "static" ? option.label || option.value : null,
    description: option.description || null,
    value: option.value || null,
    selector:
      option.kind === "dynamic" ? parseSelectorText(option.selectorText) : null,
    labelPath: option.labelPath || null,
    descriptionPath: option.descriptionPath || null,
    valuePath: option.valuePath || null,
    resultTaskId: option.resultTaskId ?? null,
    appendState: option.appendState,
    sortOrder: Number.isFinite(option.sortOrder) ? option.sortOrder : 0,
  };
}

/** Builds the create/update TaskResult mutation variables. */
export function buildTaskResultVariables(
  result: TaskResultFormValues,
  taskId: number,
) {
  return {
    type: result.type,
    taskId,
    confidenceThreshold: result.confidenceThreshold ?? null,
    probabilityThreshold: result.probabilityThreshold ?? null,
    scoreThreshold: result.scoreThreshold ?? null,
    resultTaskId: result.resultTaskId ?? null,
    option: result.option ?? null,
  };
}

const resultKey = (
  result: Pick<TaskResultFormValues, "type" | "option">,
): string =>
  result.type === "choice"
    ? `choice:${result.option?.trim() ?? ""}`
    : result.type;

interface DesiredResultBranch {
  type: DecisionType;
  option: string | null;
  scoreThreshold: number | null;
  probabilityThreshold: number | null;
  confidenceThreshold: number | null;
}

/** The branches a decision should produce, using the backend's defaults. */
function desiredResultBranches(
  decision: Pick<TaskDecisionFormValue, "type" | "options">,
): DesiredResultBranch[] {
  switch (decision.type) {
    case "choice": {
      const seen = new Set<string>();
      const branches: DesiredResultBranch[] = [];

      for (const raw of decision.options) {
        const option = raw?.trim();
        if (!option || seen.has(option)) continue;
        seen.add(option);
        branches.push({
          type: "choice",
          option,
          scoreThreshold: null,
          probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        });
      }

      return branches;
    }
    case "score":
      return [
        {
          type: "score",
          option: null,
          scoreThreshold: null,
          probabilityThreshold: null,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        },
      ];
    case "noul":
      return [
        {
          type: "noul",
          option: null,
          scoreThreshold: null,
          probabilityThreshold: DEFAULT_PROBABILITY_THRESHOLD,
          confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
        },
      ];
  }
}

/**
 * Mirrors a decision's outputs onto the form's result branches.
 *
 * Branches that still match (same type, and same option for choice decisions)
 * keep their ids and customized thresholds; stale branches disappear and
 * missing branches are added with the backend's defaults. This is the client
 * counterpart of the server-side sync, so the builder reflects a newly
 * selected decision before the task is saved.
 */
/** Whether two results describe the same decision output. */
export function sameResultBranch(
  a: Pick<TaskResultFormValues, "type" | "option">,
  b: Pick<TaskResultFormValues, "type" | "option">,
): boolean {
  return resultKey(a) === resultKey(b);
}

export function mirrorResultsToDecision(
  decision: Pick<TaskDecisionFormValue, "type" | "options"> | null,
  current: TaskResultFormValues[],
  taskId: number | null = current[0]?.taskId ?? null,
): TaskResultFormValues[] {
  if (!decision) return [];

  const unmatched = [...current];

  return desiredResultBranches(decision).map((branch) => {
    const index = unmatched.findIndex(
      (result) => resultKey(result) === resultKey(branch),
    );

    if (index >= 0) {
      const [match] = unmatched.splice(index, 1);
      if (match) return match;
    }

    return {
      id: null,
      type: branch.type,
      taskId,
      scoreThreshold: branch.scoreThreshold,
      resultTaskId: null,
      confidenceThreshold: branch.confidenceThreshold,
      option: branch.option,
      probabilityThreshold: branch.probabilityThreshold,
    };
  });
}

export function toBranchTaskOptions(
  tasks: GetTasksQuery["tasks"] | undefined,
): BranchTaskOption[] {
  return (tasks ?? []).flatMap((task) =>
    task?.id != null
      ? [{ id: task.id, name: task.name ?? "Untitled task", type: task.type }]
      : [],
  );
}

export function toModelNames(
  models: GetModelsQuery["models"] | undefined,
): string[] {
  return (models ?? []).flatMap((model) =>
    model.pulled && model.name ? [model.name] : [],
  );
}
