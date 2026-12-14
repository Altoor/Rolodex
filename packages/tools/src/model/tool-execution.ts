import type { ToolStateEntry, ToolStateEntryInput } from "./tool-state";

/** One option shown when a tool asks the user to confirm a decision. */
export interface ToolAskOption {
  /** Stable id returned by the answer mutation. */
  id: string;
  label: string;
  description?: string;
  /** Replacement queued state when this option is chosen. */
  nextState?: string;
  /**
   * When set, one child step is queued per state instead of one next step.
   * Used to confirm a multi-task split.
   */
  nextStates?: string[];
  /** Tool-state entry appended when this option is chosen. */
  toolStateAppend?: ToolStateEntryInput;
}

/**
 * A tool-initiated question. The queue parks the step as `awaiting_input`
 * instead of completing it, and resumes through the normal answer path.
 */
export interface ToolAsk {
  prompt: string;
  options: ToolAskOption[];
  choiceType?: "list" | "dropdown" | "yesNo";
  acceptLabel?: string;
  recommendedOptionId?: string | null;
}

export interface ToolExecution {
  /** Arbitrary JSON stored as `queuedTasks.result.output`. */
  output: unknown;
  /** Short human-readable description shown in the queue UI. */
  summary: string;

  /** Append entries to the next step's toolState. */
  toolStateAppend?: ToolStateEntryInput | ToolStateEntryInput[];

  /** Replace the whole toolState (used by filter_tool_state). */
  toolState?: ToolStateEntry[];

  /** Replacement state. Only append_state/set_state should set this. */
  nextState?: string;

  /** Clear toolState after applying the above. Defaults to false. */
  clearToolState?: boolean;

  /**
   * Append `output` to the next toolState. Defaults to the task's
   * `toolConfig.appendState` flag.
   */
  appendOutput?: boolean;

  /** Used when context.outputType === "foreach". */
  foreach?: {
    items: ToolStateEntryInput[];
    /**
     * Optional per-item replacement state, aligned with `items`. Children
     * receive `itemStates[index]` instead of the shared next state.
     */
    itemStates?: (string | null)[];
    /** Optional per-fan-out next task override. */
    nextTaskId?: number | null;
  };

  /** Optional explicit next task; otherwise the queue uses fallbackTaskId. */
  nextTaskId?: number | null;

  /**
   * Conditional tools (currently `if`) use this instead of `nextTaskId`.
   * The processor maps "true"/"false" to task.onTrueTaskId/onFalseTaskId.
   */
  branch?: "true" | "false";

  /**
   * Human-readable branch that fired (for example a switch case label). It is
   * stored on the task result so the run view can show which output was used.
   */
  branchLabel?: string;

  /** If set, the next queued step inherits this generation model. */
  nextModel?: string | null;
  /** If set, the next queued step inherits this decision model. */
  nextDecisionModel?: string | null;

  /**
   * Ends the run when the step completes, even if the task has a fallback
   * task. Used by the `end_flow` tool.
   */
  endFlow?: boolean;

  /**
   * Ask the user before continuing. The queue parks the step and resumes it
   * through the normal pending-choice path.
   */
  ask?: ToolAsk;
}
