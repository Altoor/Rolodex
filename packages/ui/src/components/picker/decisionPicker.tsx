"use client";

import { useQuery } from "@apollo/client/react";
import { DECISIONS } from "@repo/queries/decisions/decision-queries";
import { useMemo } from "react";
import { buildDecisionPickerGroups } from "./picker-utils";
import { EntityPicker } from "./entityPicker";

interface DecisionPickerProps {
  selectedDecisionId: number | undefined;
  onSelect: (decisionId: number | undefined) => void;
  scope?: string;
  label?: string;
  title?: string;
  description?: string;
  placeholder?: string;
  triggerId?: string;
  triggerClassName?: string;
  disabled?: boolean;
}

/** Searchable decision picker backed by the same modal as tasks and flows. */
export function DecisionPicker({
  selectedDecisionId,
  onSelect,
  scope = "decisions",
  label = "Decision",
  title = "Choose a decision",
  description = "Search decisions or create a new one. Recently used and favorite decisions stay at the top.",
  placeholder = "Choose a decision",
  triggerId,
  triggerClassName,
  disabled,
}: DecisionPickerProps) {
  const { data, loading, error } = useQuery(DECISIONS);

  const groups = useMemo(
    () =>
      buildDecisionPickerGroups(
        (data?.decisions ?? []).filter(
          (decision): decision is NonNullable<typeof decision> =>
            decision != null,
        ),
      ),
    [data],
  );

  return (
    <EntityPicker
      label={label}
      value={
        selectedDecisionId != null ? String(selectedDecisionId) : undefined
      }
      groups={groups}
      onChange={(value) => onSelect(Number(value))}
      scope={scope}
      title={title}
      description={description}
      placeholder={placeholder}
      triggerId={triggerId}
      triggerClassName={triggerClassName}
      disabled={disabled}
      loading={loading}
      error={error}
      emptyMessage="No matching decisions."
      createNewLabel="Create new decision"
      onCreateNew={() => onSelect(undefined)}
    />
  );
}

export default DecisionPicker;
