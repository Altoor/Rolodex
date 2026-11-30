"use client";

import { ChevronDown, ChevronUp, FolderOpen } from "lucide-react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "#lib/utils";
import type { SubflowNode, SubflowNodeData } from "../subflowTypes";

const SubflowNodeView = ({ data, selected }: NodeProps<SubflowNode>) => {
  const { name, expanded, onToggle, onDelete, subflowId } = data;

  return (
    <div
      className={cn(
        "relative min-w-60 rounded-xl border bg-gradient-to-b from-primary/5 to-card p-4 text-card-foreground shadow-lg",
        "border-primary/30 dark:border-primary/20",
        selected && "ring-2 ring-primary/40 border-primary/60",
      )}
    >
      {/* Single input handle — all entry edges connect here */}
      <Handle type="target" position={Position.Left} id="input" />

      <div className="flex items-center gap-2">
        <FolderOpen className="size-4 text-primary" />
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Subflow
        </p>
      </div>

      <p className="mt-0.5 text-sm font-semibold">{name}</p>

      <div className="mt-2 flex items-center gap-2">
        <span className="text-[11px] text-muted-foreground">
          v{data.version}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="ml-auto flex size-5 items-center justify-center rounded text-muted-foreground hover:text-foreground"
          title={expanded ? "Collapse" : "Expand"}
          aria-label={expanded ? "Collapse subflow" : "Expand subflow"}
        >
          {expanded ? (
            <ChevronUp className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </button>
        {onDelete ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(subflowId);
            }}
            className="ml-1 text-muted-foreground hover:text-destructive"
            title="Delete subflow"
            aria-label="Delete subflow"
          >
            <ChevronUp className="size-4 sr-only" />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        ) : null}
      </div>

      {/* Entry and exit handles are shown when expanded */}
      {expanded ? (
        <>
          {/* Entry points on the left (target handles) */}
          <div className="mt-3 border-t pt-3">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">
              Entry points
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              (Connect parent edges to nested task inputs)
            </p>
          </div>

          {/* Exit points on the right (source handles) */}
          <div className="mt-3 border-t pt-3">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">
              Exit points
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              (Connect nested task outputs to parent edges)
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default SubflowNodeView;
