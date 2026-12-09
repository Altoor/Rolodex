"use client";

import { ChevronDown, LogIn } from "lucide-react";
import { cn } from "cn";

interface PickerSectionHeaderProps {
  id: string;
  label: string;
  description?: string;
  count?: number;
  pinned?: boolean;
  collapsible?: boolean;
  collapsed: boolean;
  onToggle: () => void;
}

/** Heading for one picker section; collapsible groups get a toggle button. */
export function PickerSectionHeader({
  id,
  label,
  description,
  count,
  pinned,
  collapsible,
  collapsed,
  onToggle,
}: PickerSectionHeaderProps) {
  if (collapsible) {
    return (
      <button
        type="button"
        id={id}
        aria-expanded={!collapsed}
        onClick={onToggle}
        className="flex w-full items-center gap-1.5 rounded-md px-2 pt-2 pb-1 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            collapsed && "-rotate-90",
          )}
        />
        <span>{label}</span>
        {description ? (
          <span className="truncate font-normal">{description}</span>
        ) : null}
        <span className="ml-auto shrink-0 font-normal">{count}</span>
      </button>
    );
  }

  return (
    <div
      id={id}
      className={cn(
        "flex items-center gap-1.5 px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground",
        pinned && "text-emerald-700 dark:text-emerald-300",
      )}
    >
      {pinned ? (
        <LogIn className="size-3.5 shrink-0 text-emerald-600" />
      ) : null}
      <span>{label}</span>
      {description ? (
        <span className="font-normal">{description}</span>
      ) : null}
    </div>
  );
}
