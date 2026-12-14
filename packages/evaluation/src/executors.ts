import {
  createScriptedAgent,
  type DecisionChooser,
  type FlowAgent,
  type TextGenerator,
} from "./flow-agent";
import {
  interpolateEvalTemplate,
  simulateFlow,
  type FlowToolRunner,
} from "./flow-simulator";
import type {
  CaseActual,
  DecisionDefinition,
  EvalCase,
  FlowDefinition,
} from "./types";

/** Runs one golden case and returns the normalized actual output. */
export interface CaseExecutor {
  run(testCase: EvalCase): Promise<CaseActual>;
}

export interface PromptExecutorOptions {
  /** Initial tool state available to `{{path}}` placeholders. */
  toolState?: Record<string, unknown>[];
  /** Optional system prompt from the target's tool config. */
  system?: string;
  /** Optional generation model override from the target's tool config. */
  model?: string;
}

/** Prompt-target executor using a model under test. */
export function createPromptExecutor(
  generator: TextGenerator,
  options: PromptExecutorOptions = {},
): CaseExecutor {
  return {
    async run(testCase) {
      const template = testCase.prompt ?? "{{input}}";
      const prompt = interpolateEvalTemplate(
        template,
        testCase.input,
        options.toolState ?? [],
      );
      const started = Date.now();
      const output = await generator.generate({
        prompt,
        system: options.system,
        model: options.model,
      });
      return { output, latencyMs: Date.now() - started };
    },
  };
}

/** Decision-target executor using System One via a chooser. */
export function createDecisionExecutor(
  chooser: DecisionChooser,
  decision: DecisionDefinition,
): CaseExecutor {
  return {
    async run(testCase) {
      const started = Date.now();
      const option = await chooser.choose({
        decision,
        state: testCase.input,
      });
      return {
        output: option ?? "",
        decisionOption: option,
        latencyMs: Date.now() - started,
      };
    },
  };
}

export interface FlowExecutorOptions {
  definition: FlowDefinition;
  /** A live or scripted agent for each case. */
  agentFor?: (testCase: EvalCase) => FlowAgent | Promise<FlowAgent>;
  /** Force the deterministic scripted agent, ignoring any live model. */
  offline?: boolean;
  maxSteps?: number;
  /** Initial tool state, for example files materialized by the UI. */
  toolState?: Record<string, unknown>[];
  /**
   * Executes real getter tools and simulates mutations. Omit for offline
   * scripted fixtures.
   */
  toolRunner?: FlowToolRunner;
}

/**
 * Flow-target executor. Live mode walks the graph with the configured model;
 * offline mode uses each case's `script`, so fixtures and tests never call a
 * model.
 */
export function createFlowExecutor(options: FlowExecutorOptions): CaseExecutor {
  return {
    async run(testCase) {
      const agent =
        options.offline || testCase.script
          ? createScriptedAgent(testCase.script ?? {})
          : options.agentFor
            ? await options.agentFor(testCase)
            : createScriptedAgent(testCase.script ?? {});

      const started = Date.now();
      const result = await simulateFlow({
        definition: options.definition,
        input: testCase.input,
        agent,
        maxSteps: options.maxSteps,
        toolState: options.toolState,
        userDecisionAnswers: testCase.script?.userDecisions,
        toolRunner: options.toolRunner,
      });

      return {
        output: result.output,
        toolCalls: result.toolCalls,
        decisionAnswers: result.decisionAnswers,
        steps: result.steps,
        warnings: result.warnings,
        latencyMs: Date.now() - started,
      };
    },
  };
}

/** Fully deterministic executor for tests and `--offline` prompt runs. */
export function createScriptedCaseExecutor(
  defaultResponse = "[scripted]",
): CaseExecutor {
  return {
    async run(testCase) {
      const response =
        testCase.script?.responses?.output ??
        testCase.script?.responses?.[testCase.id] ??
        testCase.script?.defaultResponse ??
        defaultResponse;
      return { output: response, decisionOption: response };
    },
  };
}
