import type { DecisionDefinition, FlowTask } from "./types";

/** Generates text for prompt/tool tasks during a flow run. */
export interface TextGenerator {
  readonly model: string;
  generate(input: {
    prompt: string;
    system?: string;
    model?: string;
  }): Promise<string>;
}

/** Chooses an option for a decision task during a flow run. */
export interface DecisionChooser {
  choose(input: {
    decision: DecisionDefinition;
    state: string;
    model?: string;
  }): Promise<string | null>;
}

export interface FlowAgent {
  runPrompt(input: {
    task: FlowTask;
    prompt: string;
    system?: string;
    state: string;
    toolState: Record<string, unknown>[];
  }): Promise<string>;
  runDecision(input: {
    task: FlowTask;
    decision: DecisionDefinition | null;
    state: string;
    toolState: Record<string, unknown>[];
  }): Promise<string | null>;
}

/** Deterministic agent backed by a fixture script; never calls a model. */
export function createScriptedAgent(script: {
  responses?: Record<string, string>;
  decisions?: Record<string, string>;
  userDecisions?: Record<string, string>;
  defaultResponse?: string;
}): FlowAgent {
  return {
    async runPrompt({ task }) {
      return (
        script.responses?.[task.name] ??
        script.defaultResponse ??
        `[scripted:${task.name}]`
      );
    },
    async runDecision({ task }) {
      return script.decisions?.[task.name] ?? null;
    },
  };
}

/** Live agent that uses the generation model for prompts and decisions. */
export function createLiveAgent(
  generator: TextGenerator,
  chooser: DecisionChooser,
): FlowAgent {
  return {
    async runPrompt({ task, prompt, system }) {
      const model =
        typeof task.model === "string" && task.model.trim()
          ? task.model
          : undefined;
      return generator.generate({
        prompt,
        system,
        model,
      });
    },
    async runDecision({ task, decision, state }) {
      if (!decision) return null;
      const model =
        typeof task.decisionModel === "string" && task.decisionModel.trim()
          ? task.decisionModel
          : undefined;
      return chooser.choose({ decision, state, model });
    },
  };
}
