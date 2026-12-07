"use client";

import type { PickerGroup, PickerNoneOption } from "./picker-types";
import { useEntityPicker } from "./use-entity-picker";
import { PickerTrigger } from "./molecules/picker-trigger";
import { PickerDialog } from "./organisms/picker-dialog";

interface EntityPickerProps {
  /** Accessible name for the trigger and the picker list. */
  label: string;
  value: string | null | undefined;
  groups: PickerGroup[];
  onChange: (value: string) => void;
  /** Local-storage namespace for recent and favorite entries. */
  scope: string;
  title?: string;
  description?: string;
  placeholder?: string;
  noneOption?: PickerNoneOption;
  triggerId?: string;
  triggerClassName?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: unknown;
  emptyMessage?: string;
  createNewLabel?: string;
  onCreateNew?: () => void;
}

/**
 * Shared entity picker container. Interaction state comes from
 * `useEntityPicker`; the trigger and dialog only render the derived model.
 */
export function EntityPicker({
  label,
  value,
  groups,
  onChange,
  scope,
  title,
  description,
  placeholder = "Choose an item",
  noneOption,
  triggerId,
  triggerClassName,
  disabled = false,
  loading = false,
  error,
  emptyMessage = "No matches.",
  createNewLabel = "Create new",
  onCreateNew,
}: EntityPickerProps) {
  const picker = useEntityPicker({
    value,
    groups,
    scope,
    noneOption,
    onChange,
  });

  const triggerText =
    picker.currentNone && noneOption
      ? noneOption.label
      : picker.currentItem
        ? picker.currentItem.name
        : placeholder;
  const triggerMuted = !picker.currentNone && !picker.currentItem;

  return (
    <>
      <PickerTrigger
        id={triggerId}
        label={label}
        text={triggerText}
        muted={triggerMuted}
        item={picker.currentItem}
        className={triggerClassName}
        disabled={disabled}
        open={picker.open}
        onClick={() => picker.setOpenState(true)}
      />
      <PickerDialog
        picker={picker}
        label={label}
        title={title ?? label}
        description={description}
        error={error}
        loading={loading}
        emptyMessage={emptyMessage}
        createNewLabel={createNewLabel}
        onCreateNew={onCreateNew}
      />
    </>
  );
}

export default EntityPicker;
