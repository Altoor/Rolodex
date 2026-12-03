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
  createNewLabel?: string;
  onCreateNew?: () => void;
}

/**
 * Task picker with subflows grouped first and their tasks underneath. Tasks
 * that are not encapsulated stay in a trailing "Tasks" group.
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
              .subflowInstanceId == null,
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
    [tasks, subflowsData],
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
        "Search tasks and subflows. Recently used and favorite tasks stay at the top."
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
