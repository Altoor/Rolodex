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
