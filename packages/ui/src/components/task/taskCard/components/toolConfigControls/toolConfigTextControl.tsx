"use client";

import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import { Textarea } from "#components/ui/textarea";
import { useId } from "react";

interface ToolConfigTextControlProps {
  name: string;
  value?: string;
  description?: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

/** One schema-driven free-form string config setting (multiline). */
export function ToolConfigTextControl({
  name,
  value,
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
      <Textarea
        id={id}
        value={value ?? ""}
        placeholder="Tool default"
        className="min-h-24 font-mono text-xs"
        onChange={(event) => {
          const next = event.target.value;
          if (next.trim()) {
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
