export type StandardFlowKind = "subflow" | "flow";

export interface StandardCatalogVersion {
  /** Monotonic version, starting at 1. Never reuse a version number. */
  version: number;
  name: string;
  definition: unknown;
  inputMappings?: unknown[];
  outputMappings?: unknown[];
  maxDepth?: number;
  notes?: string;
}

export interface StandardCatalogEntry {
  /** Stable identity. Existing seeded copies are matched by this key. */
  key: string;
  name: string;
  description: string;
  kind: StandardFlowKind;
  /** Ordered; the highest version is the current standard. */
  versions: StandardCatalogVersion[];
}

interface TaskSeed {
  id: number;
  name: string;
  type: "decision" | "textPrompt" | "tool" | "userDecision";
  [key: string]: unknown;
}

/** Fills the fields the task builder expects with safe defaults. */
export function standardTask(task: TaskSeed): Record<string, unknown> {
  return {
    decisionId: null,
    fallbackTaskId: null,
    toolKey: null,
    toolConfig: null,
    toolOutputType: "normal",
    onTrueTaskId: null,
    onFalseTaskId: null,
    joinTaskId: null,
    model: null,
    decisionModel: null,
    decisionStateConfig: null,
    forceUserDecideIfNoMatch: true,
    canRunInParallel: true,
    prioritize: false,
    userDecisionType: "list",
    userDecisionConfig: null,
    taskResults: [],
    userDecisionOptions: [],
    ...task,
  };
}

function promptTask(
  id: number,
  name: string,
  prompt: string,
  fallbackTaskId: number | null = null,
): Record<string, unknown> {
  return standardTask({
    id,
    name,
    type: "tool",
    toolKey: "prompt",
    toolConfig: { prompt, useToolState: true },
    fallbackTaskId,
    canRunInParallel: false,
  });
}

const quickSummaryTasksV1 = [
  promptTask(
    1,
    "Summarise the text",
    "Summarise the following text in three short bullet points:\n\n{{state}}",
    2,
  ),
  promptTask(
    2,
    "Polish the summary",
    "Rewrite this summary for clarity and keep it under 80 words:\n\n{{text}}",
  ),
];

const quickSummaryTasksV2 = [
  promptTask(
    1,
    "Summarise the text",
    "Summarise the following text in three short bullet points. Preserve names, dates, and amounts exactly:\n\n{{state}}",
    2,
  ),
  promptTask(
    2,
    "Check for missing details",
    'List any important names, dates, amounts, or decisions the summary omits. Reply "none" when nothing is missing.\n\n{{text}}',
    3,
  ),
  promptTask(
    3,
    "Polish the summary",
    "Rewrite this summary for clarity and keep it under 80 words:\n\n{{text}}",
  ),
];

const inboxTriageTasks = [
  standardTask({
    id: 1,
    name: "Is this message urgent?",
    type: "userDecision",
    userDecisionType: "yesNo",
    userDecisionConfig: {
      question: "Does this message need a reply today?",
    },
    canRunInParallel: true,
    userDecisionOptions: [
      {
        kind: "static",
        label: "Yes, reply today",
        description: "Draft a short reply now.",
        value: "yes",
        selector: null,
        labelPath: null,
        descriptionPath: null,
        valuePath: null,
        resultTaskId: 2,
        appendState: false,
        sortOrder: 0,
      },
      {
        kind: "static",
        label: "No, handle later",
        description: "Suggest a quiet follow-up.",
        value: "no",
        selector: null,
        labelPath: null,
        descriptionPath: null,
        valuePath: null,
        resultTaskId: 3,
        appendState: false,
        sortOrder: 1,
      },
    ],
  }),
  promptTask(
    2,
    "Draft an urgent reply",
    "Draft a concise, friendly reply to this message:\n\n{{state}}",
  ),
  promptTask(
    3,
    "Suggest a quiet follow-up",
    "Suggest one low-pressure follow-up for this message:\n\n{{state}}",
  ),
];

const reviewedSummaryTasks = [
  promptTask(
    1,
    "Review the summary",
    "Review this summary and call out anything that sounds inaccurate:\n\n{{state}}",
  ),
];

export const BUILT_IN_STANDARD_FLOWS: StandardCatalogEntry[] = [
  {
    key: "standard-quick-summary",
    name: "Quick summary",
    description:
      "Turn a block of text into a short, clear summary. Useful as a reusable building block inside larger flows.",
    kind: "subflow",
    versions: [
      {
        version: 1,
        name: "Quick summary",
        definition: {
          format: "rolodex-tasks",
          version: 1,
          tasks: quickSummaryTasksV1,
          decisions: [],
        },
        notes: "Initial three-bullet summary.",
      },
      {
        version: 2,
        name: "Quick summary",
        definition: {
          format: "rolodex-tasks",
          version: 1,
          tasks: quickSummaryTasksV2,
          decisions: [],
        },
        notes:
          "Preserve names, dates, and amounts, and add a missing-details check.",
      },
    ],
  },
  {
    key: "standard-inbox-triage",
    name: "Inbox triage",
    description:
      "Ask whether a message is urgent, then draft a reply or suggest a quiet follow-up.",
    kind: "subflow",
    versions: [
      {
        version: 1,
        name: "Inbox triage",
        definition: {
          format: "rolodex-tasks",
          version: 1,
          tasks: inboxTriageTasks,
          decisions: [],
        },
        notes: "Initial urgency triage.",
      },
    ],
  },
  {
    key: "standard-reviewed-summary",
    name: "Reviewed summary",
    description:
      "A standard flow that composes the Quick summary subflow and adds a review step. It references the subflow by stable key, not by database id.",
    kind: "flow",
    versions: [
      {
        version: 1,
        name: "Reviewed summary",
        definition: {
          format: "rolodex-tasks",
          version: 1,
          tasks: reviewedSummaryTasks,
          decisions: [],
          subflowRefs: [{ key: "standard-quick-summary", version: 1 }],
        },
        notes: "Compose the quick summary building block.",
      },
    ],
  },
];

/** Catalog entries in a safe seed order: referenced subflows before parents. */
export function orderCatalogByReferences(
  entries: StandardCatalogEntry[],
): StandardCatalogEntry[] {
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  const ordered: StandardCatalogEntry[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (entry: StandardCatalogEntry) => {
    if (visited.has(entry.key)) return;
    if (visiting.has(entry.key)) {
      throw new Error(
        `Standard flow catalog has a cycle involving "${entry.key}"`,
      );
    }

    visiting.add(entry.key);
    for (const ref of referencesInEntry(entry)) {
      const dependency = byKey.get(ref);
      if (dependency) visit(dependency);
    }
    visiting.delete(entry.key);
    visited.add(entry.key);
    ordered.push(entry);
  };

  for (const entry of entries) visit(entry);
  return ordered;
}

/** Stable catalog keys referenced by an entry's current definition. */
export function referencesInEntry(entry: StandardCatalogEntry): string[] {
  const latest = [...entry.versions].sort((a, b) => b.version - a.version)[0];
  if (!latest) return [];

  const keys = new Set<string>();
  const definition = latest.definition;
  if (definition != null && typeof definition === "object") {
    const obj = definition as Record<string, unknown>;
    const refs = obj.subflowRefs;
    if (Array.isArray(refs)) {
      for (const ref of refs) {
        if (ref != null && typeof ref === "object") {
          const key = (ref as Record<string, unknown>).key;
          if (typeof key === "string" && key.trim()) keys.add(key.trim());
        }
      }
    }

    const tasks = obj.tasks;
    if (Array.isArray(tasks)) {
      for (const task of tasks) {
        if (task != null && typeof task === "object") {
          const key = (task as Record<string, unknown>).subflowKey;
          if (typeof key === "string" && key.trim()) keys.add(key.trim());
        }
      }
    }
  }

  return [...keys];
}
