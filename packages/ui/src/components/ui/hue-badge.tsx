"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import type { DragEvent, ReactNode } from "react";
import { hueStyle } from "#lib/hue";

const BADGE_CLASS =
  "inline-flex h-6 max-w-full items-center gap-1 truncate rounded-md border px-2 text-xs font-medium transition-colors border-[hsl(var(--hue)_60%_70%)] bg-[hsl(var(--hue)_80%_93%)] text-[hsl(var(--hue)_65%_30%)] dark:border-[hsl(var(--hue)_55%_45%)] dark:bg-[hsl(var(--hue)_45%_20%)] dark:text-[hsl(var(--hue)_85%_78%)]";

const INTERACTIVE_CLASS =
  "cursor-pointer hover:border-[hsl(var(--hue)_55%_55%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const DRAGGABLE_CLASS = "cursor-grab active:cursor-grabbing";

export interface HueBadgeProps {
  /** Hue in degrees. Use the helpers in `#lib/hue` for stable values. */
  hue: number;
  children: ReactNode;
  count?: number;
  selected?: boolean;
  draggable?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  onDragStart?: (event: DragEvent<HTMLElement>) => void;
  className?: string;
  title?: string;
  removeLabel?: string;
}

/**
 * A coloured badge shared by feature areas. It is presentational: callers own
 * the hue, drag payload, and any side effects behind clicks or removal.
 */
export function HueBadge({
  hue,
  children,
  count,
  selected = false,
  draggable = false,
  onClick,
  onRemove,
  onDragStart,
  className,
  title,
  removeLabel = "Remove",
}: HueBadgeProps) {
  // A badge with its own remove button cannot itself be a button (nested
  // buttons are invalid), so only click-to-select badges become buttons.
  const interactive = Boolean(onClick) && !onRemove;
  const content = (
    <>
      <span className="min-w-0 truncate">{children}</span>
      {count !== undefined ? (
        <span className="shrink-0 rounded bg-black/10 px-1 text-[10px] leading-4 tabular-nums dark:bg-white/15">
          {count}
        </span>
      ) : null}
      {onRemove ? (
        <button
          type="button"
          draggable={false}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          aria-label={removeLabel}
          title={removeLabel}
          className="-mr-0.5 ml-0.5 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm opacity-70 hover:bg-black/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:hover:bg-white/20"
        >
          <X className="size-3" />
        </button>
      ) : null}
    </>
  );

  const shared = {
    style: hueStyle(hue),
    title,
    className: cn(
      BADGE_CLASS,
      interactive && INTERACTIVE_CLASS,
      draggable && DRAGGABLE_CLASS,
      selected &&
        "ring-2 ring-[hsl(var(--hue)_55%_55%)] ring-offset-1 ring-offset-background",
      className,
    ),
    onDragStart,
  };

  if (interactive) {
    return (
      <button type="button" draggable={draggable} onClick={onClick} {...shared}>
        {content}
      </button>
    );
  }

  return (
    <span draggable={draggable} {...shared}>
      {content}
    </span>
  );
}
