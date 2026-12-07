"use client";

import { ChevronRight, FolderOpen, Pencil, Ungroup } from "lucide-react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "#lib/utils";
import {
  SUBFLOW_INPUT_HANDLE_ID,
  subflowExitHandleId,
  type SubflowNode,
} from "../subflowTypes";

const SubflowNodeView = ({ data, selected }: NodeProps<SubflowNode>) => {
  const {
    name,
    version,
    exits = [],
    onOpen,
    onRename,
    onDissolve,
    onRemoveInstance,
    instanceId,
    subflowId,
  } = data;

  const rename = () => {
    if (typeof window === "undefined" || !onRename) return;
    const next = window.prompt("Rename subflow:", name);
    if (next != null) onRename(next);
  };

  return (
    <div
      className={cn(
        "relative min-w-60 rounded-xl border bg-gradient-to-b from-primary/5 to-card p-4 text-card-foreground shadow-lg",
        "border-primary/30 dark:border-primary/20",
        selected && "ring-2 ring-primary/40 border-primary/60",
      )}
    >
      {/* Incoming edges from the parent flow enter the subflow's entry task. */}
      <Handle
        type="target"
        position={Position.Left}
        id={SUBFLOW_INPUT_HANDLE_ID}
      />

      <div className="flex items-center gap-2">
        <FolderOpen className="size-4 text-primary" />
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Subflow
        </p>
      </div>

      <div className="mt-0.5 flex items-start gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen?.();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          className="flex min-w-0 flex-1 items-center gap-1 text-left text-sm font-semibold hover:text-primary"
          title="Open subflow"
        >
          <span className="truncate">{name}</span>
          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            rename();
          }}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          title="Rename subflow"
          aria-label="Rename subflow"
        >
          <Pencil className="size-3.5" />
        </button>
      </div>

      {exits.length > 0 ? (
        <div className="mt-2 space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Outputs
          </p>
          {exits.map((exit) => (
            <div
              key={exit.id}
              className="relative flex items-center justify-between rounded bg-background/70 px-2 py-0.5 text-[11px]"
            >
              <span className="truncate">{exit.name}</span>
              <Handle
                type="source"
                position={Position.Right}
                id={subflowExitHandleId(exit.id)}
                className="!size-2.5"
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-muted-foreground">
          No outputs yet — open it to add an exit.
        </p>
      )}

      <div className="mt-2 flex items-center gap-2">
        <span className="text-[11px] text-muted-foreground">v{version}</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (instanceId != null && onRemoveInstance) {
              if (
                window.confirm(
                  "Remove this instance from the flow? The shared subflow and its tasks are kept.",
                )
              ) {
                onRemoveInstance(instanceId);
              }
            } else {
              onDissolve?.(subflowId);
            }
          }}
          className="ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          title={
            instanceId != null
              ? "Remove this instance (the shared subflow is kept)"
              : "Dissolve subflow and return its tasks to this flow"
          }
          aria-label={
            instanceId != null ? "Remove subflow instance" : "Dissolve subflow"
          }
        >
          <Ungroup className="size-3.5" />
          {instanceId != null ? "Remove" : "Dissolve"}
        </button>
      </div>
    </div>
  );
};

export default SubflowNodeView;
