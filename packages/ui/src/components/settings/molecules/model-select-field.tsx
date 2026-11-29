"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "#components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";

export interface ModelOption {
  name: string;
}

interface ModelSelectFieldProps {
  id: string;
  label: string;
  value: string;
  noneValue: string;
  noneLabel: string;
  placeholder: string;
  description: React.ReactNode;
  models: readonly ModelOption[];
  loading?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/**
 * One model picker: label, select, installed models and the "use the default"
 * option. Extracted so the app and user settings forms cannot drift apart.
 */
export function ModelSelectField({
  id,
  label,
  value,
  noneValue,
  noneLabel,
  placeholder,
  description,
  models,
  loading,
  disabled,
  onChange,
}: ModelSelectFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value}
        onValueChange={(next) => onChange(next ?? noneValue)}
        disabled={loading || disabled}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={noneValue}>{noneLabel}</SelectItem>
            {models.map((model) => (
              <SelectItem key={model.name} value={model.name}>
                {model.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <FieldDescription>{description}</FieldDescription>
    </Field>
  );
}
