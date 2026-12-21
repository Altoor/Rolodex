import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { and, desc, eq } from "drizzle-orm";
import {
  db,
  decisions as decisionsTable,
  standardFlowVersions,
  standardFlows,
} from "@repo/db";
import { DEFAULT_DECISION_MODEL } from "@repo/ai";
import {
  compareCandidateToStandard,
  createDecisionExecutor,
  createFlowExecutor,
  createHeuristicJudge,
  createLiveAgent,
  createNativeMetricProvider,
  createOllamaDecisionChooser,
  createOllamaJudge,
  createOllamaTextGenerator,
  createPromptExecutor,
  createScriptedCaseExecutor,
  judgeModelWarning,
  listLatestVersionScores,
  loadDatasets,
  resolveGenerationModel,
  resolveJudgeModel,
  runEvaluation,
  saveEvalRun,
  type CaseExecutor,
  type DecisionDefinition,
  type EvalDataset,
  type FlowDefinition,
  type MetricProvider,
  type VersionComparison,
} from "@repo/evaluation";

interface CliOptions {
  datasetPath: string;
  kind?: "prompt" | "decision" | "flow";
  key?: string;
  judgeModel?: string;
  generationModel?: string;
  decisionModel?: string;
  offline: boolean;
  record: boolean;
  failOnRegression: boolean;
  minImprovement: number;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    datasetPath: "",
    offline: false,
    record: true,
    failOnRegression: false,
    minImprovement: 0.01,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      const next = argv[index + 1];
      if (!next || next.startsWith("--"))
        throw new Error(`${arg} needs a value`);
      index += 1;
      return next;
    };

    switch (arg) {
      case "--":
        break;
      case "--dataset":
        options.datasetPath = value();
        break;
      case "--kind": {
        const kind = value();
        if (kind !== "prompt" && kind !== "decision" && kind !== "flow") {
          throw new Error("--kind must be prompt, decision, or flow");
        }
        options.kind = kind;
        break;
      }
      case "--key":
        options.key = value();
        break;
      case "--judge":
        options.judgeModel = value();
        break;
      case "--model":
        options.generationModel = value();
        break;
      case "--decision-model":
        options.decisionModel = value();
        break;
      case "--min-improvement":
        options.minImprovement = Number(value());
        break;
      case "--offline":
        options.offline = true;
        break;
      case "--no-record":
        options.record = false;
        break;
      case "--fail-on-regression":
        options.failOnRegression = true;
        break;
      case "--help":
        printHelp();
        process.exit(0);
        break;
      default:
        throw new Error(`unknown argument: ${arg}`);
    }
  }

  if (!Number.isFinite(options.minImprovement)) {
    throw new Error("--min-improvement must be a number");
  }
  return options;
}

function printHelp(): void {
  console.log(`Usage: pnpm --filter backend eval -- [options]

Runs golden datasets against prompts, decisions, or standard flows.

Options:
  --dataset <path>         Dataset JSON file or directory (default evaluation/datasets)
  --kind <kind>            Only run prompt, decision, or flow datasets
  --key <key>              Only run datasets for this target key
  --judge <model>          Dedicated judge model (default EVAL_JUDGE_MODEL)
  --model <model>          Generation model under test (default EVAL_GENERATION_MODEL)
  --decision-model <m>     Decision model for flow decision tasks
  --offline                Use fixture scripts and a deterministic heuristic judge
  --no-record              Do not persist runs or scores
  --fail-on-regression     Exit non-zero when a candidate does not beat its standard
  --min-improvement <n>    Required overall improvement to recommend promotion`);
}

/**
 * The script runs with apps/backend as its cwd under pnpm. Resolve the default
 * fixture directory against the repository root, and user-supplied relative
 * paths against the directory the command was invoked from.
 */
function resolveDatasetPath(input: string): string {
  if (input) {
    return path.isAbsolute(input)
      ? input
      : path.resolve(process.env.INIT_CWD ?? process.cwd(), input);
  }
  return fileURLToPath(
    new URL("../../../../evaluation/datasets", import.meta.url),
  );
}

async function loadFlowDefinition(
  dataset: EvalDataset,
): Promise<FlowDefinition> {
  if (dataset.target.flow) return dataset.target.flow;

  const [flow] = await db
    .select()
    .from(standardFlows)
    .where(eq(standardFlows.key, dataset.target.key))
    .limit(1);
  if (!flow) {
    throw new Error(`standard flow "${dataset.target.key}" not found`);
  }

  const [version] = dataset.target.version
    ? await db
        .select()
        .from(standardFlowVersions)
        .where(
          and(
            eq(standardFlowVersions.standardFlowId, flow.id),
            eq(standardFlowVersions.version, dataset.target.version),
          ),
        )
        .limit(1)
    : await db
        .select()
        .from(standardFlowVersions)
        .where(eq(standardFlowVersions.standardFlowId, flow.id))
        .orderBy(desc(standardFlowVersions.version))
        .limit(1);

  if (!version) {
    throw new Error(
      `standard flow "${dataset.target.key}" version ${dataset.target.version ?? "(latest)"} not found`,
    );
  }

  return version.definition as FlowDefinition;
}

async function loadDecisionDefinition(
  dataset: EvalDataset,
): Promise<DecisionDefinition> {
  if (dataset.target.decision) return dataset.target.decision;

  const [row] = await db
    .select()
    .from(decisionsTable)
    .where(eq(decisionsTable.name, dataset.target.key))
    .limit(1);
  if (!row) {
    throw new Error(`decision "${dataset.target.key}" not found`);
  }
  return {
    type: row.type,
    decisionPremise: row.decisionPremise,
    instruction: row.instruction,
    options: row.options ?? undefined,
    optionDescriptions: row.optionDescriptions ?? undefined,
  };
}

async function buildExecutor(input: {
  dataset: EvalDataset;
  options: CliOptions;
  generator: Awaited<ReturnType<typeof createOllamaTextGenerator>> | null;
  chooser: Awaited<ReturnType<typeof createOllamaDecisionChooser>> | null;
}): Promise<CaseExecutor> {
  const { dataset, options } = input;

  if (options.offline) {
    if (dataset.target.kind === "flow") {
      return createFlowExecutor({
        definition: await loadFlowDefinition(dataset),
        offline: true,
      });
    }
    return createScriptedCaseExecutor();
  }

  if (!input.generator)
    throw new Error("live generation model was not created");

  switch (dataset.target.kind) {
    case "prompt":
      return createPromptExecutor(input.generator);
    case "decision":
      if (!input.chooser) throw new Error("decision chooser was not created");
      return createDecisionExecutor(
        input.chooser,
        await loadDecisionDefinition(dataset),
      );
    case "flow": {
      if (!input.chooser) throw new Error("decision chooser was not created");
      const definition = await loadFlowDefinition(dataset);
      return createFlowExecutor({
        definition,
        agentFor: () => createLiveAgent(input.generator!, input.chooser!),
      });
    }
  }
}

function printRun(result: Awaited<ReturnType<typeof runEvaluation>>): void {
  console.log(
    `\n${result.dataset} — ${result.targetKind} "${result.targetKey}"${
      result.targetVersion != null ? ` v${result.targetVersion}` : ""
    }`,
  );
  console.log(
    `  model: ${result.generationModel}  judge: ${result.judgeModel}  provider: ${result.metricProvider}`,
  );
  for (const item of result.results) {
    console.log(
      `  ${item.passed ? "PASS" : "FAIL"} ${item.caseId}` +
        (item.error ? ` — ${item.error}` : ""),
    );
    for (const metric of item.metrics) {
      console.log(
        `      ${metric.metric}: ${metric.score.toFixed(3)}${
          metric.reason ? ` (${metric.reason})` : ""
        }`,
      );
    }
  }
  console.log(
    `  overall ${result.summary.overallScore.toFixed(3)} (${result.summary.passedCount}/${result.summary.caseCount} passed)`,
  );
  for (const average of result.summary.metricAverages) {
    console.log(`      ${average.metric}: ${average.average.toFixed(3)}`);
  }
}

function printComparison(comparison: VersionComparison): void {
  console.log(
    `\nComparison for ${comparison.targetKey} (${comparison.dataset}): ${comparison.recommendation}`,
  );
  if (comparison.candidate) {
    console.log(
      `  candidate v${comparison.candidate.targetVersion}: ${comparison.candidate.overallScore.toFixed(3)}`,
    );
  }
  if (comparison.standard) {
    console.log(
      `  standard  v${comparison.standard.targetVersion}: ${comparison.standard.overallScore.toFixed(3)}`,
    );
  }
  if (comparison.delta != null) {
    console.log(`  delta: ${comparison.delta.toFixed(3)}`);
  }
  for (const [metric, delta] of Object.entries(comparison.metricDeltas)) {
    console.log(`      ${metric}: ${delta >= 0 ? "+" : ""}${delta.toFixed(3)}`);
  }
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const datasets = await loadDatasets(resolveDatasetPath(options.datasetPath));
  const selected = datasets.filter(
    (dataset) =>
      (!options.kind || dataset.target.kind === options.kind) &&
      (!options.key || dataset.target.key === options.key),
  );

  if (selected.length === 0) {
    throw new Error(
      `no datasets matched${options.kind ? ` kind=${options.kind}` : ""}${
        options.key ? ` key=${options.key}` : ""
      }`,
    );
  }

  const generationModel = resolveGenerationModel(options.generationModel);
  const judgeModel = options.offline
    ? "heuristic-judge"
    : resolveJudgeModel(options.judgeModel);
  const decisionModel =
    options.decisionModel?.trim() ||
    process.env.EVAL_DECISION_MODEL?.trim() ||
    DEFAULT_DECISION_MODEL;

  const judge = options.offline
    ? createHeuristicJudge()
    : await createOllamaJudge({ model: judgeModel });
  const judgeWarning = judgeModelWarning(judgeModel, generationModel);
  if (judgeWarning && !options.offline)
    console.warn(`warning: ${judgeWarning}`);
  const provider: MetricProvider = createNativeMetricProvider(judge);
  const generator = options.offline
    ? null
    : await createOllamaTextGenerator(generationModel);
  const chooser = options.offline
    ? null
    : await createOllamaDecisionChooser(decisionModel);

  const comparisons: VersionComparison[] = [];

  for (const dataset of selected) {
    const executor = await buildExecutor({
      dataset,
      options,
      generator,
      chooser,
    });

    const result = await runEvaluation({
      dataset,
      executor,
      metricProvider: provider,
      judgeModel,
      generationModel,
    });
    printRun(result);

    if (options.record) {
      const stored = await saveEvalRun({ run: result });
      console.log(`  stored run ${stored.id}`);
    }

    if (dataset.target.kind === "flow" && dataset.target.version != null) {
      const scores = await listLatestVersionScores({
        targetKind: "flow",
        targetKey: dataset.target.key,
        dataset: dataset.name,
      });
      const baseline = scores.find(
        (score) =>
          score.targetVersion != null &&
          score.targetVersion < (dataset.target.version ?? 0),
      );
      if (baseline?.targetVersion != null) {
        const comparison = await compareCandidateToStandard({
          targetKind: "flow",
          targetKey: dataset.target.key,
          dataset: dataset.name,
          candidateVersion: dataset.target.version,
          standardVersion: baseline.targetVersion,
          minImprovement: options.minImprovement,
        });
        printComparison(comparison);
        comparisons.push(comparison);
      }
    }
  }

  const regression = comparisons.some(
    (comparison) => comparison.recommendation !== "promote",
  );
  if (options.failOnRegression && regression) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
