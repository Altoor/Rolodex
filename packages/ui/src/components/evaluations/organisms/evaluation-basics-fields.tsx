import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import { Input } from "#components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Textarea } from "#components/ui/textarea";
import type {
  EvaluationFormState,
  EvaluationTargetOption,
  TargetKind,
} from "../evaluation-types";

interface EvaluationBasicsFieldsProps {
  form: EvaluationFormState;
  targetsForKind: EvaluationTargetOption[];
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
}

export function EvaluationBasicsFields({
  form,
  targetsForKind,
  onChange,
}: EvaluationBasicsFieldsProps) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="evaluation-name">Name</FieldLabel>
          <Input
            id="evaluation-name"
            value={form.name}
            onChange={(event) => onChange("name", event.target.value)}
            placeholder="e.g. Todo flow keeps a short summary"
          />
        </Field>
        <Field>
          <FieldLabel>Target kind</FieldLabel>
          <Select
            value={form.targetKind}
            onValueChange={(value) => {
              onChange("targetKind", (value ?? "flow") as TargetKind);
              onChange("targetKey", "");
              onChange("targetVersion", "");
              onChange("expectedOption", "");
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="prompt">Prompt task</SelectItem>
              <SelectItem value="decision">Decision</SelectItem>
              <SelectItem value="flow">Standard flow</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field>
        <FieldLabel>Existing target</FieldLabel>
        <Select
          value={form.targetKey}
          onValueChange={(value) => {
            const key = value ?? "";
            onChange("targetKey", key);
            const selected = targetsForKind.find(
              (target) => target.key === key,
            );
            onChange(
              "targetVersion",
              selected?.targetVersion?.toString() ?? "",
            );
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose an existing prompt, decision, or flow" />
          </SelectTrigger>
          <SelectContent>
            {targetsForKind.length === 0 ? (
              <SelectItem value="__none" disabled>
                Nothing available
              </SelectItem>
            ) : (
              targetsForKind.map((target) => (
                <SelectItem key={target.key} value={target.key}>
                  {target.name}
                  {target.targetVersion ? ` (v${target.targetVersion})` : ""}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        <FieldDescription>
          Only existing rows can be evaluated. The page never creates or edits
          the target.
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor="evaluation-state">Input state</FieldLabel>
        <Textarea
          id="evaluation-state"
          value={form.state}
          onChange={(event) => onChange("state", event.target.value)}
          placeholder="The state passed into the prompt or flow."
          rows={3}
        />
      </Field>
    </>
  );
}
