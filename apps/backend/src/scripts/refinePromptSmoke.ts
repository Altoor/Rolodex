import { getTool, type ToolStateEntry } from "@repo/tools";

const tool = getTool("refine_prompt");
if (!tool) throw new Error("refine_prompt is not registered");

const todos: ToolStateEntry[] = [
  {
    todos: [
      {
        id: 23,
        name: "Check in with Kristian",
        description: "Reach out to Kristian to perform the necessary check-in.",
        done: false,
        doByDate: "2026-12-10T00:00:00.000Z",
        categories: [{ id: 7, name: "work" }],
      },
      {
        id: 24,
        name: "Talk to Kasper",
        description: "Catch up with Kasper about the project.",
        done: false,
        doByDate: "2026-12-12T00:00:00.000Z",
        categories: [{ id: 7, name: "work" }],
      },
    ],
  },
];

const cases = [
  { state: "I've talked to kristian", outputType: "normal" as const },
  {
    state: "I've talked to kristian and Casper",
    outputType: "foreach" as const,
  },
];

for (const item of cases) {
  const execution = await tool.execute({
    userId: 1,
    runId: "smoke",
    taskId: 1,
    queuedTaskId: 1,
    state: item.state,
    toolState: todos,
    outputType: item.outputType,
    config: { certaintyScore: 0.7, askThreshold: 0.4, minimumScore: 0.6 },
    model: "gemma4:e2b",
    decisionModel: "tev1:0.8b",
  });

  console.log("\n=== state:", item.state, "===");
  console.log("summary:", execution.summary);
  console.log("nextState:", execution.nextState);
  console.log("itemStates:", JSON.stringify(execution.foreach?.itemStates));
  console.log("output:", JSON.stringify(execution.output, null, 2));
  console.log("ask:", JSON.stringify(execution.ask, null, 2));
}

process.exit(0);
