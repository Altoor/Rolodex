import type { ComponentProps } from "react";
import { cn } from "cn";

/** Amber notice used for non-fatal build warnings and attempt feedback. */
export function WarningBox({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100",
        className,
      )}
      {...props}
    />
  );
}
