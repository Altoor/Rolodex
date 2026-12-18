import { Button } from "#components/ui/button";
import { CheckboxField } from "#components/ui/checkbox-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "#components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { WEEKDAYS } from "../evaluation-utils";
import type { AutoRunFrequency, AutoRunTarget } from "../evaluation-types";

interface AutoRunScheduleDialogProps {
  target: AutoRunTarget | null;
  onChange: (target: AutoRunTarget) => void;
  onClose: () => void;
  onSave: () => void;
}

export function AutoRunScheduleDialog({
  target,
  onChange,
  onClose,
  onSave,
}: AutoRunScheduleDialogProps) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Auto-run schedule</DialogTitle>
          <DialogDescription>
            Auto-run is off by default and only applies to this evaluation.
            Choose a cadence; the backend scheduler claims due evaluations.
          </DialogDescription>
        </DialogHeader>
        {target ? (
          <FieldGroup>
            <CheckboxField
              label="Enable auto-run"
              checked={target.enabled}
              onCheckedChange={(enabled) => onChange({ ...target, enabled })}
            />
            <Field>
              <FieldLabel>Frequency</FieldLabel>
              <Select
                value={target.frequency}
                onValueChange={(value) =>
                  onChange({
                    ...target,
                    frequency: (value ?? "daily") as AutoRunFrequency,
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {target.frequency !== "hourly" ? (
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>Hour</FieldLabel>
                  <Select
                    value={String(target.hour)}
                    onValueChange={(value) =>
                      onChange({
                        ...target,
                        hour: Number(value ?? 3),
                      })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }, (_, hour) => (
                        <SelectItem key={hour} value={String(hour)}>
                          {String(hour).padStart(2, "0")}:00
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                {target.frequency === "weekly" ? (
                  <Field>
                    <FieldLabel>Weekday</FieldLabel>
                    <Select
                      value={String(target.weekday)}
                      onValueChange={(value) =>
                        onChange({
                          ...target,
                          weekday: Number(value ?? 1),
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WEEKDAYS.map((label, weekday) => (
                          <SelectItem key={label} value={String(weekday)}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                ) : null}
              </div>
            ) : null}
          </FieldGroup>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSave}>Save schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
