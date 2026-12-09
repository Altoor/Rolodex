"use client";

import { Ban, ListChecks, LogIn, Scale, Workflow } from "lucide-react";
import { cn } from "cn";
import type { PickerOption } from "../picker-sections";

/** The semantic icon shown for one picker option. */
export function PickerOptionIcon({ option }: { option: PickerOption }) {
  const Icon = option.isNone
    ? Ban
    : option.item?.type === "input"
      ? LogIn
      : option.item?.kind === "subflow"
        ? Workflow
        : option.item?.kind === "decision"
          ? Scale
          : ListChecks;

  return (
    <Icon
      className={cn(
        "size-4 shrink-0",
        option.emphasized ? "text-emerald-600" : "text-muted-foreground",
      )}
    />
  );
}
