"use client";

import { useQuery } from "@apollo/client/react";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import { useMemo } from "react";
import type { PickerNoneOption, PickerTaskLike } from "./picker-types";
import { buildTaskPickerGroups } from "./picker-utils";
import { EntityPicker } from "./entityPicker";

interface TaskPickerProps {
  label: string;
  value: string | null | undefined;
  tasks: PickerTaskLike[];
  onChange: (value: string) => void;
  scope?: string;
  title?: string;
  description?: string;
  placeholder?: string;
  noneOption?: PickerNoneOption;
  triggerId?: string;
  triggerClassName?: string;
  disabled?: boolean;
  loading?: boolean;
  /**
   * Hide input markers. Target pickers use this because an input is an
   * entry-only start point and cannot receive a branch edge.
   */
  excludeInputs?: boolean;
  createNewLabel?: string;
  onCreateNew?: () => void;
}

/**
 * Task picker with input markers pinned first, subflows and their tasks next,
 * and tasks that are not encapsulated in a trailing "Tasks" group. All
 * non-input groups are collapsible.
 */
export function TaskPicker({
  label,
  value,
  tasks,
  onChange,
  scope = "tasks",
  title,
  description,
  placeholder = "Choose a task",
  noneOption,
  triggerId,
  triggerClassName,
  disabled,
  loading,
  excludeInputs = false,
  createNewLabel = "Create new task",
  onCreateNew,
}: TaskPickerProps) {
  const { data: subflowsData, loading: subflowsLoading } = useQuery(SUBFLOWS);

  const groups = useMemo(
    () =>
      buildTaskPickerGroups(
        // Boundary rows route a placed subflow and are not real choices.
        tasks.filter(
          (task) =>
            (task as { subflowInstanceId?: number | null })
              .subflowInstanceId == null &&
            (!excludeInputs || task.type !== "input"),
        ),
        (subflowsData?.subflows ?? []).flatMap((subflow) =>
          subflow != null && subflow.id != null
            ? [
                {
                  id: subflow.id,
                  name: subflow.name,
                  key: subflow.key,
                  version: subflow.version,
                  definition: subflow.definition,
                },
              ]
            : [],
        ),
      ),
    [tasks, subflowsData, excludeInputs],
  );

  return (
    <EntityPicker
      label={label}
      value={value}
      groups={groups}
      onChange={onChange}
      scope={scope}
      title={title ?? "Choose a task"}
      description={
        description ??
        (excludeInputs
          ? "Expand a subflow or the task list to see more choices."
          : "Inputs stay at the top. Expand a subflow or the task list to see more choices.")
      }
      placeholder={placeholder}
      noneOption={noneOption}
      triggerId={triggerId}
      triggerClassName={triggerClassName}
      disabled={disabled}
      loading={loading || (subflowsLoading && tasks.length === 0)}
      emptyMessage="No matching tasks."
      createNewLabel={createNewLabel}
      onCreateNew={onCreateNew}
    />
  );
}

export default TaskPicker;
