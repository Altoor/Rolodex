"use client";

import { Check } from "lucide-react";
import { cn } from "cn";
import type { PickerOption } from "../picker-sections";
import type { PickerItem } from "../picker-types";
import { PickerOptionIcon } from "../atoms/picker-option-icon";
import { PickerFavoriteButton } from "./picker-favorite-button";
import { PickerTypeBadge } from "./picker-type-badge";

interface PickerOptionRowProps {
  id: string;
  option: PickerOption;
  index: number;
  active: boolean;
  selected: boolean;
  favorite: boolean;
  onActivate: (index: number) => void;
  onSelect: (option: PickerOption) => void;
  onToggleFavorite: (item: PickerItem) => void;
  registerRef: (index: number, element: HTMLLIElement | null) => void;
}

/** One selectable row: icon, name, subtype, description, and favorite star. */
export function PickerOptionRow({
  id,
  option,
  index,
  active,
  selected,
  favorite,
  onActivate,
  onSelect,
  onToggleFavorite,
  registerRef,
}: PickerOptionRowProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      ref={(element) => registerRef(index, element)}
      onMouseMove={() => onActivate(index)}
      onClick={() => onSelect(option)}
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
        active && "bg-accent text-accent-foreground",
      )}
    >
      <PickerOptionIcon option={option} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "truncate font-medium",
              option.emphasized &&
                "font-semibold text-emerald-700 dark:text-emerald-300",
            )}
          >
            {option.name}
          </span>
          <PickerTypeBadge
            label={option.typeLabel}
            emphasized={option.emphasized}
          />
        </span>
        {option.description ? (
          <span className="truncate text-xs text-muted-foreground">
            {option.description}
          </span>
        ) : null}
      </span>
      {selected ? (
        <Check className="size-4 shrink-0 text-primary" />
      ) : null}
      {option.item ? (
        <PickerFavoriteButton
          name={option.name}
          favorite={favorite}
          onToggle={() => onToggleFavorite(option.item!)}
        />
      ) : null}
    </li>
  );
}
