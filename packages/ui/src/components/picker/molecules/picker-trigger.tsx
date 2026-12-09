"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "#components/ui/button";
import { cn } from "cn";
import type { PickerItem } from "../picker-types";
import { PickerTypeBadge } from "./picker-type-badge";

interface PickerTriggerProps {
  id?: string;
  label: string;
  text: string;
  muted: boolean;
  item?: PickerItem;
  className?: string;
  disabled: boolean;
  open: boolean;
  onClick: () => void;
}

/** Closed-state button that opens the picker dialog. */
export function PickerTrigger({
  id,
  label,
  text,
  muted,
  item,
  className,
  disabled,
  open,
  onClick,
}: PickerTriggerProps) {
  return (
    <Button
      type="button"
      id={id}
      variant="outline"
      className={cn(
        "w-full justify-between gap-2 text-left font-normal",
        className,
      )}
      onClick={onClick}
      disabled={disabled}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={`${label}: ${text}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        {item ? (
          <PickerTypeBadge label={item.typeLabel} emphasized={item.emphasized} />
        ) : null}
        <span
          className={cn(
            "truncate",
            muted && "text-muted-foreground",
            item?.emphasized &&
              "font-semibold text-emerald-700 dark:text-emerald-300",
          )}
        >
          {text}
        </span>
      </span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
    </Button>
  );
}
