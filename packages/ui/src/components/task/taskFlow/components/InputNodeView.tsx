"use client";

import { useRef, useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { LogIn, X } from "lucide-react";
import { cn } from "#lib/utils";
import { FALLBACK_HANDLE_ID, type TaskFlowNodeData } from "../taskFlowTypes";

interface InputNodeViewProps {
  data: TaskFlowNodeData;
  selected?: boolean;
}

/**
 * Entry-only marker: it has a single outgoing link and no incoming handle.
 * Runs started from it begin at the linked task.
 */
const InputNodeView = ({ data, selected }: InputNodeViewProps) => {
  const { name, taskId, onTaskRename, onTaskDelete } = data;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const cancelled = useRef(false);

  const startEditing = () => {
    cancelled.current = false;
    setDraft(name);
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const next = draft.trim();
    if (next.length > 0 && next !== name) onTaskRename?.(taskId, next);
  };

  return (
    <div
      className={cn(
        "relative min-w-44 rounded-lg border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-card-foreground shadow-sm",
        selected && "ring-2 ring-emerald-500/40",
      )}
    >
      <Handle type="source" position={Position.Right} id={FALLBACK_HANDLE_ID} />

      <button
        type="button"
        className="nodrag nopan absolute right-2 top-2 text-muted-foreground hover:text-destructive"
        title="Delete input"
        aria-label="Delete input"
        onClick={(event) => {
          event.stopPropagation();
          onTaskDelete?.(taskId);
        }}
      >
        <X className="size-4" />
      </button>

      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <LogIn className="size-3.5 text-emerald-600" />
        Input
      </div>

      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            } else if (event.key === "Escape") {
              cancelled.current = true;
              event.currentTarget.blur();
            }
          }}
          className="nodrag nopan mt-0.5 w-full rounded border border-input bg-background px-1 py-0.5 text-sm outline-hidden focus:ring-2 focus:ring-ring"
        />
      ) : (
        <button
          type="button"
          onDoubleClick={(event) => {
            event.stopPropagation();
            startEditing();
          }}
          className="mt-0.5 block w-full truncate text-left text-sm font-semibold hover:text-emerald-700 dark:hover:text-emerald-300"
          title="Double-click to rename"
        >
          {name}
        </button>
      )}
    </div>
  );
};

export default InputNodeView;
