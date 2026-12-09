"use client";

import { Search } from "lucide-react";
import { Input } from "#components/ui/input";
import type { KeyboardEvent } from "react";

interface PickerSearchFieldProps {
  id: string;
  label: string;
  value: string;
  listboxId: string;
  activeOptionId?: string;
  open: boolean;
  onQueryChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/** Search input that drives the picker and carries the listbox a11y wiring. */
export function PickerSearchField({
  id,
  label,
  value,
  listboxId,
  activeOptionId,
  open,
  onQueryChange,
  onKeyDown,
}: PickerSearchFieldProps) {
  return (
    <>
      <label htmlFor={id} className="sr-only">
        Search {label.toLowerCase()}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          value={value}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={`Search ${label.toLowerCase()}…`}
          className="pl-8"
          autoFocus
        />
      </div>
    </>
  );
}
