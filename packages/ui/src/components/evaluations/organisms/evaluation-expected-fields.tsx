import { Field, FieldLabel } from "#components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Textarea } from "#components/ui/textarea";
import type { EvaluationFormState } from "../evaluation-types";

interface EvaluationExpectedFieldsProps {
  form: EvaluationFormState;
  selectedTargetOptions: string[] | null;
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
}

export function EvaluationExpectedFields({
  form,
  selectedTargetOptions,
  onChange,
}: EvaluationExpectedFieldsProps) {
  if (form.targetKind === "prompt") {
    return (
      <div className="grid gap-3">
        <Field>
          <FieldLabel htmlFor="expected-output">
            Expected answer (optional)
          </FieldLabel>
          <Textarea
            id="expected-output"
            value={form.expectedOutput}
            onChange={(event) => onChange("expectedOutput", event.target.value)}
            rows={2}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="expected-contains">
              Required substrings
            </FieldLabel>
            <Textarea
              id="expected-contains"
              value={form.expectedContains}
              onChange={(event) =>
                onChange("expectedContains", event.target.value)
              }
              placeholder="One per line"
              rows={3}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="expected-facts">
              Required facts for the judge
            </FieldLabel>
            <Textarea
              id="expected-facts"
              value={form.expectedFacts}
              onChange={(event) =>
                onChange("expectedFacts", event.target.value)
              }
              placeholder="One per line"
              rows={3}
            />
          </Field>
        </div>
      </div>
    );
  }

  if (form.targetKind === "decision") {
    return (
      <Field>
        <FieldLabel>Expected option</FieldLabel>
        <Select
          value={form.expectedOption}
          onValueChange={(value) => onChange("expectedOption", value ?? "")}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose the expected option" />
          </SelectTrigger>
          <SelectContent>
            {(selectedTargetOptions ?? []).map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    );
  }

  return (
    <div className="grid gap-3">
      <Field>
        <FieldLabel htmlFor="expected-goal">Goal for the judge</FieldLabel>
        <Textarea
          id="expected-goal"
          value={form.expectedGoal}
          onChange={(event) => onChange("expectedGoal", event.target.value)}
          placeholder="A natural-language description of the successful end state."
          rows={2}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="expected-final-contains">
          Final state must contain
        </FieldLabel>
        <Textarea
          id="expected-final-contains"
          value={form.expectedFinalContains}
          onChange={(event) =>
            onChange("expectedFinalContains", event.target.value)
          }
          placeholder="One per line"
          rows={2}
        />
      </Field>
    </div>
  );
}
