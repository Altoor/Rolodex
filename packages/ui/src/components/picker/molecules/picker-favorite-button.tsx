"use client";

import { Star } from "lucide-react";
import { cn } from "cn";

interface PickerFavoriteButtonProps {
  name: string;
  favorite: boolean;
  onToggle: () => void;
}

/** Star toggle for one picker item; stops the row's select handler. */
export function PickerFavoriteButton({
  name,
  favorite,
  onToggle,
}: PickerFavoriteButtonProps) {
  return (
    <button
      type="button"
      tabIndex={0}
      aria-label={
        favorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`
      }
      aria-pressed={favorite}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      className="rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <Star
        className={cn("size-3.5", favorite && "fill-current text-primary")}
      />
    </button>
  );
}
