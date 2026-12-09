"use client";

import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import type { ToolStatePathSuggestion } from "#lib/toolStatePaths";
import { useId } from "react";
import { PathTextControl } from "../../../toolStatePaths/pathTextControl";

interface ToolConfigTextControlProps {
  name: string;
  value?: string;
  suggestions: ToolStatePathSuggestion[];
  description?: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

/**
 * One schema-driven free-form string config setting. Uses the path-aware text
 * control so earlier tool-state badges can be inserted as `{{path}}`.
 */
export function ToolConfigTextControl({
  name,
  value,
  suggestions,
  description,
  onChange,
  onClear,
}: ToolConfigTextControlProps) {
  const id = useId();

  return (
    <Field className="sm:col-span-2">
      <FieldLabel htmlFor={id} className="font-mono text-sm">
        {name}
      </FieldLabel>
      <PathTextControl
        id={id}
        value={value ?? ""}
        suggestions={suggestions}
        textarea
        placeholder="Tool default"
        className="min-h-24 font-mono text-xs"
        wrapInTemplate="always"
        onChange={(next) => {
          if (next.length > 0) {
            onChange(next);
          } else {
            onClear();
          }
        }}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  );
}
