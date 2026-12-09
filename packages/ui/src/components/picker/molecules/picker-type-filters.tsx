"use client";

import { Button } from "#components/ui/button";

interface PickerTypeFiltersProps {
  filters: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

/** "All types" plus one toggle per entity subtype present in the picker. */
export function PickerTypeFilters({
  filters,
  value,
  onChange,
}: PickerTypeFiltersProps) {
  if (filters.length === 0) return null;

  return (
    <div
      className="flex flex-wrap gap-1"
      role="group"
      aria-label="Filter by type"
    >
      {filters.map((filter) => (
        <Button
          key={filter.value}
          type="button"
          size="xs"
          variant={value === filter.value ? "secondary" : "ghost"}
          aria-pressed={value === filter.value}
          onClick={() => onChange(filter.value)}
        >
          {filter.label}
        </Button>
      ))}
    </div>
  );
}
