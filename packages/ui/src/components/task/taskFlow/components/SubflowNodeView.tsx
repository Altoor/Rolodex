"use client";

import { ChevronRight, FolderOpen, Ungroup } from "lucide-react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "#lib/utils";
import {
  SUBFLOW_INPUT_HANDLE_ID,
  SUBFLOW_OUTPUT_HANDLE_ID,
  type SubflowNode,
} from "../subflowTypes";

const SubflowNodeView = ({ data, selected }: NodeProps<SubflowNode>) => {
  const { name, version, onOpen, onDissolve, subflowId } = data;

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

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen?.();
        }}
        onDoubleClick={(e) => e.stopPropagation()}
        className="mt-0.5 flex w-full items-center gap-1 text-left text-sm font-semibold hover:text-primary"
        title="Open subflow"
      >
        {name}
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
      </button>

      <div className="mt-2 flex items-center gap-2">
        <span className="text-[11px] text-muted-foreground">v{version}</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDissolve?.(subflowId);
          }}
          className="ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          title="Dissolve subflow and return its tasks to this flow"
          aria-label="Dissolve subflow"
        >
          <Ungroup className="size-3.5" />
          Dissolve
        </button>
      </div>

      {/* Outgoing edges leave from the subflow's exit task. */}
      <Handle
        type="source"
        position={Position.Right}
        id={SUBFLOW_OUTPUT_HANDLE_ID}
      />
    </div>
  );
};

export default SubflowNodeView;
