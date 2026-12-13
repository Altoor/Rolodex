"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  Position,
  ReactFlow,
  Handle,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import { useMemo } from "react";
import { computePositions } from "../task/taskFlow/services/layout";
import type { FlowTask } from "../task/taskFlow/taskFlowTypes";

interface PreviewTaskResult {
  option?: string | null;
  resultTaskId?: number | null;
}

interface PreviewUserDecisionOption {
  label?: string | null;
  value?: string | null;
  resultTaskId?: number | null;
}

interface PreviewTask extends Record<string, unknown> {
  id: number;
  name?: string;
  type?: string;
  toolKey?: string | null;
  toolOutputType?: string | null;
  fallbackTaskId?: number | null;
  onTrueTaskId?: number | null;
  onFalseTaskId?: number | null;
  joinTaskId?: number | null;
  taskResults?: PreviewTaskResult[];
  userDecisionOptions?: PreviewUserDecisionOption[];
  toolConfig?: unknown;
}

type PreviewNodeData = {
  label: string;
  name: string;
  detail: string | null;
} & Record<string, unknown>;

type PreviewNode = Node<PreviewNodeData, "preview">;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** A read-only miniature of the task-flow canvas for a generated subflow. */
function PreviewFlowNode({ data }: NodeProps<PreviewNode>) {
  return (
    <div className="min-w-44 rounded-lg border bg-card p-2 text-card-foreground shadow-sm">
      <Handle type="target" position={Position.Left} />
      <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
        {data.label}
      </p>
      <p className="text-xs font-medium">{data.name}</p>
      {data.detail ? (
        <p className="text-[10px] text-muted-foreground">{data.detail}</p>
      ) : null}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes: NodeTypes = { preview: PreviewFlowNode };

function switchTargets(config: unknown): Array<{
  target: number;
  label: string;
}> {
  const record = asRecord(config);
  if (!record) return [];
  const targets: Array<{ target: number; label: string }> = [];
  const cases = Array.isArray(record.cases) ? record.cases : [];
  for (const value of cases) {
    const entry = asRecord(value);
    const target = asNumber(entry?.nextTaskId);
    if (target == null) continue;
    targets.push({
      target,
      label: asString(entry?.label) ?? asString(entry?.id) ?? "Case",
    });
  }
  const fallback = asNumber(record.defaultTaskId);
  if (fallback != null) targets.push({ target: fallback, label: "Default" });
  return targets;
}

function buildPreviewTasks(definition: Record<string, unknown>): PreviewTask[] {
  const tasks = Array.isArray(definition.tasks) ? definition.tasks : [];
  return tasks
    .map(asRecord)
    .filter((task): task is Record<string, unknown> => task != null)
    .map((task, index) => ({
      ...task,
      id: asNumber(task.id) ?? index + 1,
      taskResults: Array.isArray(task.taskResults)
        ? (task.taskResults as PreviewTaskResult[])
        : [],
      userDecisionOptions: Array.isArray(task.userDecisionOptions)
        ? (task.userDecisionOptions as PreviewUserDecisionOption[])
        : [],
    }));
}

function buildPreviewEdges(tasks: PreviewTask[]): Edge[] {
  const ids = new Set(tasks.map((task) => task.id));
  const edges: Edge[] = [];

  const push = (
    source: number,
    target: number | null | undefined,
    label?: string | null,
    dashed = false,
  ) => {
    if (target == null || target === source || !ids.has(target)) return;
    edges.push({
      id: `preview-${source}-${target}-${edges.length}`,
      source: String(source),
      target: String(target),
      ...(label ? { label } : {}),
      animated: false,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: dashed ? { strokeDasharray: "5 5" } : undefined,
      labelStyle: { fontSize: 10 },
    });
  };

  for (const task of tasks) {
    for (const result of task.taskResults ?? []) {
      push(task.id, result.resultTaskId, result.option ?? null);
    }
    for (const option of task.userDecisionOptions ?? []) {
      push(task.id, option.resultTaskId, option.label ?? option.value ?? null);
    }

    if (task.toolKey === "if") {
      push(task.id, task.onTrueTaskId, "True");
      push(task.id, task.onFalseTaskId, "False");
    } else if (task.toolKey === "switch") {
      for (const entry of switchTargets(task.toolConfig)) {
        push(task.id, entry.target, entry.label);
      }
    } else if (task.type !== "userDecision") {
      push(
        task.id,
        task.fallbackTaskId,
        task.toolOutputType === "foreach" ? "Per item" : "Next",
        true,
      );
    }

    if (task.toolOutputType === "foreach") {
      push(task.id, task.joinTaskId, "After all", true);
    }
  }

  return edges;
}

export function SubflowFlowPreview({
  definition,
  className,
}: {
  definition: unknown;
  className?: string;
}) {
  const record = asRecord(definition);

  const { nodes, edges } = useMemo(() => {
    if (!record) return { nodes: [] as PreviewNode[], edges: [] as Edge[] };
    const tasks = buildPreviewTasks(record);
    if (tasks.length === 0) {
      return { nodes: [] as PreviewNode[], edges: [] as Edge[] };
    }

    const entryId =
      asNumber(record.entryTaskId) ?? tasks[0]?.id ?? undefined;
    const positions = computePositions(
      tasks as unknown as FlowTask[],
      entryId,
    );

    const nodes: PreviewNode[] = tasks.map((task) => {
      const type =
        task.type === "tool"
          ? "Tool"
          : task.type === "decision"
            ? "Decision"
            : task.type === "userDecision"
              ? "User decision"
              : String(task.type ?? "Task");
      const detail =
        task.type === "tool"
          ? asString(task.toolKey)
          : task.taskResults?.length
            ? task.taskResults
                .map((result) => asString(result.option))
                .filter(Boolean)
                .join(" / ")
            : null;

      return {
        id: String(task.id),
        type: "preview",
        position: positions.get(task.id) ?? { x: 0, y: 0 },
        data: {
          label: type,
          name: asString(task.name) ?? `Task ${task.id}`,
          detail: detail || null,
        },
      };
    });

    return { nodes, edges: buildPreviewEdges(tasks) };
  }, [record]);

  if (nodes.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
        No tasks to preview yet.
      </p>
    );
  }

  return (
    <div
      className={
        className ??
        "h-80 w-full overflow-hidden rounded-lg border bg-background"
      }
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag
        zoomOnScroll={false}
        minZoom={0.1}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
