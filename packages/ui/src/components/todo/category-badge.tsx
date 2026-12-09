"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import type { DragEvent } from "react";
import { categoryHueStyle } from "#lib/categoryColors";
import type { TodoCategory } from "./types";

/** Custom MIME type so category drags cannot be mistaken for path drags. */
export const CATEGORY_DRAG_TYPE = "application/x-todo-category";

const BADGE_CLASS =
  "inline-flex h-6 max-w-full items-center gap-1 truncate rounded-md border px-2 text-xs font-medium transition-colors border-[hsl(var(--category-hue)_60%_70%)] bg-[hsl(var(--category-hue)_80%_93%)] text-[hsl(var(--category-hue)_65%_30%)] dark:border-[hsl(var(--category-hue)_55%_45%)] dark:bg-[hsl(var(--category-hue)_45%_20%)] dark:text-[hsl(var(--category-hue)_85%_78%)]";

const INTERACTIVE_CLASS =
  "cursor-pointer hover:border-[hsl(var(--category-hue)_55%_55%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const DRAGGABLE_CLASS = "cursor-grab active:cursor-grabbing";

interface CategoryBadgeProps {
  category: TodoCategory;
  count?: number;
  selected?: boolean;
  draggable?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
  title?: string;
}

export function CategoryBadge({
  category,
  count,
  selected = false,
  draggable = false,
  onClick,
  onRemove,
  className,
  title,
}: CategoryBadgeProps) {
  // A badge with its own remove button cannot itself be a button (nested
  // buttons are invalid), so only click-to-select badges become buttons.
  const interactive = Boolean(onClick) && !onRemove;
  const content = (
    <>
      <span className="min-w-0 truncate">{category.name}</span>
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
          aria-label={`Delete ${category.name}`}
          title={`Delete ${category.name}`}
          className="-mr-0.5 ml-0.5 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm opacity-70 hover:bg-black/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:hover:bg-white/20"
        >
          <X className="size-3" />
        </button>
      ) : null}
    </>
  );

  const shared = {
    style: categoryHueStyle(category),
    title:
      title ??
      (onClick
        ? `Add ${category.name}, or drag it into another field.`
        : draggable
          ? `Drag ${category.name} into a todo.`
          : category.name),
    className: cn(
      BADGE_CLASS,
      interactive && INTERACTIVE_CLASS,
      draggable && DRAGGABLE_CLASS,
      selected &&
        "ring-2 ring-[hsl(var(--category-hue)_55%_55%)] ring-offset-1 ring-offset-background",
      className,
    ),
    onDragStart: draggable
      ? (event: DragEvent<HTMLElement>) => {
          event.dataTransfer.setData(CATEGORY_DRAG_TYPE, String(category.id));
          event.dataTransfer.setData("text/plain", category.name);
          event.dataTransfer.effectAllowed = "copy";
        }
      : undefined,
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
