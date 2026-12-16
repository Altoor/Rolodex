import type { BlockComponentProps, BlockDefinition } from "../types";
import { RefineChange } from "./refine-change";
import { RefineConfidenceMeter } from "./refine-confidence";
import {
  RefineStatusBadge,
  type RefineMethod,
} from "./refine-status-badge";

interface RefineTaskView {
  state: string;
  summary: string;
}

interface RefineOutputView {
  method: RefineMethod;
  original: string;
  refined: string;
  changed: boolean;
  confidence: number;
  clarityScore: number | null;
  reason: string;
  tasks: RefineTaskView[];
  questionPrompt: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asMethod(value: unknown): RefineMethod {
  return value === "passthrough" ||
    value === "refined" ||
    value === "scored" ||
    value === "split" ||
    value === "needs_input"
    ? value
    : "refined";
}

function asTask(value: unknown): RefineTaskView | null {
  if (typeof value === "string" && value.trim()) {
    return { state: value, summary: value };
  }
  if (!isRecord(value) || typeof value.state !== "string") return null;
  return {
    state: value.state,
    summary:
      typeof value.summary === "string" && value.summary.trim()
        ? value.summary
        : value.state,
  };
}

/** Unwraps the tool output and tolerates older/partial shapes. */
export function extractRefineOutput(output: unknown): RefineOutputView | null {
  const source = isRecord(output) && isRecord(output.refine_prompt)
    ? output.refine_prompt
    : output;
  if (!isRecord(source) || typeof source.original !== "string") return null;

  const tasks = Array.isArray(source.tasks)
    ? source.tasks.flatMap((task) => {
        const parsed = asTask(task);
        return parsed ? [parsed] : [];
      })
    : [];
  const question = isRecord(source.question) ? source.question : null;

  return {
    method: asMethod(source.method),
    original: source.original,
    refined:
      typeof source.refined === "string" ? source.refined : source.original,
    changed: source.changed === true,
    confidence:
      typeof source.confidence === "number" ? source.confidence : 0,
    clarityScore:
      typeof source.clarityScore === "number" ? source.clarityScore : null,
    reason: typeof source.reason === "string" ? source.reason : "",
    tasks,
    questionPrompt:
      question && typeof question.prompt === "string" ? question.prompt : null,
  };
}

/** Organism: the read-only summary of one refine_prompt decision. */
export function RefinePromptBlock({ output }: BlockComponentProps) {
  const view = extractRefineOutput(output);
  if (!view) return null;

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 rounded-lg border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RefineStatusBadge method={view.method} />
        <span className="text-xs text-muted-foreground">
          {view.tasks.length > 1
            ? `${view.tasks.length} tasks`
            : view.changed
              ? "state rewritten"
              : "state unchanged"}
        </span>
      </div>

      <RefineChange
        original={view.original}
        refined={view.refined}
        changed={view.changed}
      />

      {view.reason ? (
        <p className="text-xs text-muted-foreground">{view.reason}</p>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <RefineConfidenceMeter label="Interpretation confidence" value={view.confidence} />
        {view.clarityScore !== null ? (
          <RefineConfidenceMeter
            label="Rewrite score"
            value={view.clarityScore}
          />
        ) : null}
      </div>

      {view.tasks.length > 1 ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            Split tasks
          </span>
          <ul className="flex list-decimal flex-col gap-1 pl-5 text-sm">
            {view.tasks.map((task, index) => (
              <li key={`${index}:${task.state}`} className="break-words">
                {task.state}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {view.questionPrompt ? (
        <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
          {view.questionPrompt}
        </p>
      ) : null}
    </div>
  );
}

export const refinePromptBlock: BlockDefinition = {
  id: "refine_prompt",
  match: ({ output, toolKey }) =>
    toolKey === "refine_prompt" ||
    (isRecord(output) && output.block === "refine_prompt"),
  Component: RefinePromptBlock,
};
