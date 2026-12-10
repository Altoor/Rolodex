import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { graphProblems } from "../subflow/subflow-transfer/normalize";
import { parseStandardFile } from "../subflow/subflow-transfer/standard-file";

const standardsDir = fileURLToPath(
  new URL("../../../../../../standard-flows/", import.meta.url),
);
const files = readdirSync(standardsDir)
  .filter((name) => name.toLowerCase().endsWith(".json"))
  .sort();

type DefinitionTask = Record<string, unknown> & { id: number };

function definitionOf(file: string) {
  const raw = JSON.parse(readFileSync(join(standardsDir, file), "utf8"));
  const entry = parseStandardFile(raw, join(standardsDir, file));
  return {
    raw,
    definition: entry.content.definition as Record<string, unknown> & {
      tasks: DefinitionTask[];
      decisions?: Array<Record<string, unknown>>;
      entryTaskId?: number;
    },
  };
}

function inboundTaskIds(
  definition: Record<string, unknown> & { tasks: DefinitionTask[] },
): Set<number> {
  const inbound = new Set<number>();
  for (const task of definition.tasks) {
    for (const field of [
      "fallbackTaskId",
      "onTrueTaskId",
      "onFalseTaskId",
      "joinTaskId",
    ]) {
      const value = task[field];
      if (typeof value === "number") inbound.add(value);
    }
    for (const entry of (task.taskResults as unknown[]) ?? []) {
      const value = (entry as Record<string, unknown>)?.resultTaskId;
      if (typeof value === "number") inbound.add(value);
    }
    for (const entry of (task.userDecisionOptions as unknown[]) ?? []) {
      const value = (entry as Record<string, unknown>)?.resultTaskId;
      if (typeof value === "number") inbound.add(value);
    }
  }
  return inbound;
}

function reachableFrom(
  definition: Record<string, unknown> & { tasks: DefinitionTask[] },
  entry: number,
): Set<number> {
  const byId = new Map(definition.tasks.map((task) => [task.id, task]));
  const seen = new Set<number>();
  const walk = (id: number) => {
    if (seen.has(id) || !byId.has(id)) return;
    seen.add(id);
    const task = byId.get(id)!;
    for (const field of [
      "fallbackTaskId",
      "onTrueTaskId",
      "onFalseTaskId",
      "joinTaskId",
    ]) {
      const value = task[field];
      if (typeof value === "number") walk(value);
    }
    for (const entry of (task.taskResults as unknown[]) ?? []) {
      const value = (entry as Record<string, unknown>)?.resultTaskId;
      if (typeof value === "number") walk(value);
    }
    for (const entry of (task.userDecisionOptions as unknown[]) ?? []) {
      const value = (entry as Record<string, unknown>)?.resultTaskId;
      if (typeof value === "number") walk(value);
    }
  };
  walk(entry);
  return seen;
}

describe("shipped standard flows", () => {
  it("contains at least the todo and audio flows", () => {
    expect(files).toContain("todo-flow.json");
    expect(files).toContain("audio-state.json");
  });

  for (const file of files) {
    describe(file, () => {
      it("uses portable v2 keys with unique keys and slots", () => {
        const { raw } = definitionOf(file);
        expect(raw.version).toBe(2);

        const keys = new Set<string>();
        const slots = new Set<number>();
        for (const task of raw.tasks as Array<Record<string, unknown>>) {
          expect(typeof task.key).toBe("string");
          expect(typeof task.slot).toBe("number");
          expect(keys.has(task.key as string)).toBe(false);
          expect(slots.has(task.slot as number)).toBe(false);
          keys.add(task.key as string);
          slots.add(task.slot as number);
        }

        const decisionKeys = new Set<string>();
        for (const decision of (raw.decisions ?? []) as Array<
          Record<string, unknown>
        >) {
          expect(typeof decision.key).toBe("string");
          expect(decisionKeys.has(decision.key as string)).toBe(false);
          decisionKeys.add(decision.key as string);
        }
      });

      it("has no dangling references", () => {
        const { definition } = definitionOf(file);
        expect(graphProblems(definition)).toEqual([]);
      });

      it("keeps the todo update branch wired to update_todo", () => {
        if (file !== "todo-flow.json") return;
        const { definition } = definitionOf(file);
        const tasks = definition.tasks;
        const byId = new Map(tasks.map((task) => [task.id, task]));
        const intent = tasks.find(
          (task) => task.key === "determine-todo-management-intent",
        );
        const update = (
          intent?.taskResults as Array<Record<string, unknown>>
        )?.find((result) => result.option === "Update Task Details");
        expect(update).toBeDefined();

        const chain: string[] = [];
        let next =
          typeof update?.resultTaskId === "number"
            ? byId.get(update.resultTaskId)
            : undefined;
        while (next) {
          chain.push(String(next.name));
          next =
            typeof next.fallbackTaskId === "number"
              ? byId.get(next.fallbackTaskId)
              : undefined;
        }

        expect(chain).toEqual([
          "find_todo",
          "Write todo details",
          "find categories",
          "update_todo_details",
          "display_todo",
        ]);
      });

      it("has exactly one entry and every task is reachable", () => {
        const { definition } = definitionOf(file);
        const inbound = inboundTaskIds(definition);
        const roots = definition.tasks.filter((task) => !inbound.has(task.id));
        const entry = definition.entryTaskId ?? roots[0]?.id;

        expect(entry).toBeTypeOf("number");
        if (definition.entryTaskId == null) {
          expect(roots).toHaveLength(1);
        }

        const reachable = reachableFrom(definition, entry as number);
        const unreachable = definition.tasks
          .filter((task) => !reachable.has(task.id))
          .map((task) => `${String(task.id)} ${String(task.name ?? "")}`);
        expect(unreachable).toEqual([]);
      });
    });
  }
});
