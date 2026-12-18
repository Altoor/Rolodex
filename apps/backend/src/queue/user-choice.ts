import type { SystemOneAnswer } from "ollama";
import type { TaskResultRow } from "./types";

export type PendingChoiceKind =
  | "userDecision"
  | "decisionOutput"
  | "decisionTarget"
  | "toolAsk"
  | "nextStep";
export type PendingChoiceType = "yesNo" | "list" | "dropdown";
export type PendingChoiceOptionSource = "static" | "dynamic" | "decisionResult";

export interface PendingChoiceOption {
  id: string;
  label: string;
  description?: string;
  /** Value appended to toolState and stored on the answered step. */
  value: unknown;
  resultTaskId: number | null;
  appendState: boolean;
  source: PendingChoiceOptionSource;
  /**
   * The flow-graph source handle this option represents, e.g.
   * `udo:12` or `String(result.id)`. Used to pick the right subflow exit.
   */
  sourceHandle?: string | null;
  /** Replacement queued state when this option is chosen (tool asks). */
  nextState?: string;
  /** One child per state when the answer confirms a fan-out. */
  nextStates?: string[];
  /** Barrier task queued after a confirmed fan-out (foreach + join). */
  joinTaskId?: number | null;
  /** Explicit tool-state entry to append instead of `value`. */
  toolStateAppend?: unknown;
}

export interface PendingChoice {
  kind: PendingChoiceKind;
  taskId: number;
  prompt: string;
  choiceType: PendingChoiceType;
  acceptLabel: string;
  recommendedOptionId?: string | null;
  options: PendingChoiceOption[];
  createdAt: string;
}

/** The tool-state entry an answered option appends. */
export function choiceAppendValue(option: PendingChoiceOption): unknown {
  if (option.toolStateAppend !== undefined) return option.toolStateAppend;
  return option.source === "decisionResult"
    ? { decision: option.value }
    : option.value;
}

/**
 * Resolves the state(s) an answered option continues with. A `nextStates`
 * array means the answer confirmed a fan-out, so the caller queues one child
 * per state instead of one next step.
 */
export function choiceResumeStates(
  option: PendingChoiceOption,
  currentState: string,
): { nextState: string; fanOutStates: string[] } {
  const fanOutStates = Array.isArray(option.nextStates)
    ? option.nextStates.filter(
        (state): state is string =>
          typeof state === "string" && state.length > 0,
      )
    : [];

  return { nextState: option.nextState ?? currentState, fanOutStates };
}

/** Human-readable label for a decision result branch. */
export function decisionResultLabel(
  result: TaskResultRow,
  index: number,
  decisionType: string | null,
): string {
  const parts: string[] = [];

  if (decisionType === "score") {
    if (result.scoreThreshold != null) {
      parts.push(`Score ≥ ${result.scoreThreshold}`);
    }
  } else {
    parts.push(result.option ?? `Result ${index + 1}`);
    if (decisionType === "choice" && result.probabilityThreshold != null) {
      parts.push(`P ≥ ${result.probabilityThreshold}`);
    }
  }

  if (result.confidenceThreshold != null) {
    parts.push(`C ≥ ${result.confidenceThreshold}`);
  }

  return parts.length > 0 ? parts.join(" · ") : `Result ${index + 1}`;
}

/**
 * Produces the value a forced decision step appends when the user picks a
 * result that the model did not choose. Choice results override the chosen
 * option; score/noul results keep the model score and record the selection.
 */
export function decisionResultValue(
  result: TaskResultRow,
  answer: SystemOneAnswer | null,
): unknown {
  if (answer && answer.type === result.type) {
    if (answer.type === "choice" && result.option != null) {
      return { ...answer, choice: result.option, selectedResultId: result.id };
    }

    return { ...answer, selectedResultId: result.id };
  }

  // The user can pick an output that differs from the model's answer type;
  // record a value shaped like the selected result instead.
  if (result.type === "choice") {
    return {
      type: "choice",
      choice: result.option,
      selectedResultId: result.id,
    };
  }

  if (result.type === "score") {
    return {
      type: "score",
      score: result.scoreThreshold ?? 0,
      selectedResultId: result.id,
    };
  }

  return {
    type: "noul",
    noul: result.probabilityThreshold ?? result.confidenceThreshold ?? 0,
    selectedResultId: result.id,
  };
}
