"use client";

import { useId } from "react";
import { Checkbox } from "#components/ui/checkbox";
import { Label } from "#components/ui/label";

interface CheckboxFieldProps {
  id?: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

/**
 * Checkbox + label + description, with a generated id when the caller does not
 * provide one. Keeps form field spacing and a11y wiring consistent.
 */
export function CheckboxField({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: CheckboxFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="flex items-start gap-2">
      <Checkbox
        id={fieldId}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next === true)}
        disabled={disabled}
      />
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={fieldId}>{label}</Label>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </div>
  );
}
