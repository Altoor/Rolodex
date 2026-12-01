"use client";

import { useState } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { LogIn, LogOut, Trash2 } from "lucide-react";
import { cn } from "#lib/utils";
import {
  SUBFLOW_ENTER_HANDLE_ID,
  SUBFLOW_INPUT_HANDLE_ID,
  type SubflowBoundaryNode,
} from "../subflowTypes";

/**
 * The enter/exit boundary of a subflow, shown only while editing its internal
 * chart. Double-click (or Enter) renames the node.
 */
const SubflowBoundaryNodeView = ({
  data,
  selected,
}: NodeProps<SubflowBoundaryNode>) => {
  const { role, name, onRename, onDelete } = data;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);

  const startEditing = () => {
    setDraft(name);
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    const next = draft.trim();
    if (next.length > 0 && next !== name) onRename?.(next);
  };

  return (
    <div
      className={cn(
        "relative min-w-44 rounded-lg border bg-card px-3 py-2 text-card-foreground shadow-sm",
        role === "enter"
          ? "border-emerald-500/40 bg-emerald-500/5"
          : "border-primary/40 bg-primary/5",
        selected && "ring-2 ring-primary/40",
      )}
    >
      {role === "enter" ? (
        <Handle
          type="source"
          position={Position.Right}
          id={SUBFLOW_ENTER_HANDLE_ID}
        />
      ) : (
        <Handle
          type="target"
          position={Position.Left}
          id={SUBFLOW_INPUT_HANDLE_ID}
        />
      )}

      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {role === "enter" ? (
          <LogIn className="size-3.5 text-emerald-600" />
        ) : (
          <LogOut className="size-3.5 text-primary" />
        )}
        {role === "enter" ? "Enter" : "Exit"}

        {role === "exit" && onDelete ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            className="ml-auto rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="Remove exit node"
            aria-label="Remove exit node"
          >
            <Trash2 className="size-3.5" />
          </button>
        ) : null}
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
              setEditing(false);
            }
          }}
          className="mt-0.5 w-full rounded border border-input bg-background px-1 py-0.5 text-sm outline-hidden focus:ring-2 focus:ring-ring"
        />
      ) : (
        <button
          type="button"
          onDoubleClick={(event) => {
            event.stopPropagation();
            startEditing();
          }}
          onClick={(event) => event.stopPropagation()}
          className="mt-0.5 block w-full truncate text-left text-sm font-semibold hover:text-primary"
          title="Double-click to rename"
        >
          {name}
        </button>
      )}
    </div>
  );
};

export default SubflowBoundaryNodeView;
