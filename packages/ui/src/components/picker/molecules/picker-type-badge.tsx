"use client";

import { Badge } from "#components/ui/badge";
import { cn } from "cn";

interface PickerTypeBadgeProps {
  label?: string;
  emphasized?: boolean;
}

/** The item subtype chip shared by the trigger and option rows. */
export function PickerTypeBadge({
  label,
  emphasized,
}: PickerTypeBadgeProps) {
  if (!label) return null;

  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0",
        emphasized &&
          "border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
      )}
    >
      {label}
    </Badge>
  );
}
