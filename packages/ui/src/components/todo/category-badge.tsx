"use client";

import { HueBadge } from "#components/ui/hue-badge";
import { categoryHue } from "#lib/categoryColors";
import type { DragEvent } from "react";
import type { TodoCategory } from "./types";

/** Custom MIME type so category drags cannot be mistaken for path drags. */
export const CATEGORY_DRAG_TYPE = "application/x-todo-category";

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
  return (
    <HueBadge
      hue={categoryHue(category)}
      count={count}
      selected={selected}
      draggable={draggable}
      onClick={onClick}
      onRemove={onRemove}
      removeLabel={`Delete ${category.name}`}
      className={className}
      title={
        title ??
        (onClick
          ? `Add ${category.name}, or drag it into another field.`
          : draggable
            ? `Drag ${category.name} into a todo.`
            : category.name)
      }
      onDragStart={
        draggable
          ? (event: DragEvent<HTMLElement>) => {
              event.dataTransfer.setData(
                CATEGORY_DRAG_TYPE,
                String(category.id),
              );
              event.dataTransfer.setData("text/plain", category.name);
              event.dataTransfer.effectAllowed = "copy";
            }
          : undefined
      }
    >
      {category.name}
    </HueBadge>
  );
}
