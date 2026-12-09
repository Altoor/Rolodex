"use client";

import { Star } from "lucide-react";
import { Button } from "#components/ui/button";
import { cn } from "cn";

interface PickerFavoritesToggleProps {
  active: boolean;
  onToggle: () => void;
}

/** Narrows the dialog to the user's favorited entries. */
export function PickerFavoritesToggle({
  active,
  onToggle,
}: PickerFavoritesToggleProps) {
  return (
    <Button
      type="button"
      size="xs"
      variant={active ? "secondary" : "ghost"}
      className="w-fit"
      aria-pressed={active}
      onClick={onToggle}
    >
      <Star className={cn(active && "fill-current")} />
      Favorites
    </Button>
  );
}
