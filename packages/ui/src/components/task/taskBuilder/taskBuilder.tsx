"use client";

import { useMemo, useRef, useState } from "react";
import { ErrorState } from "#components/feedback/error-state";
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { MODELS } from "@repo/queries/model/model-queries";
import { TASKS, GET_TASK } from "@repo/queries/tasks/task-queries";
import { TOOLS } from "@repo/queries/tools/tool-queries";
import {
  CREATE_TASK,
  UPDATE_TASKRESULT,
  UPDATE_TASK,
} from "@repo/queries/tasks/task-mutations";
import { GET_DECISION } from "@repo/queries/decisions/decision-queries";
import type { DecisionType } from "@repo/queries/__generated__/graphql";
import { inferToolStatePaths } from "#lib/toolStatePaths";
import { useLoadedEntity } from "#hooks/useLoadedEntity";
import { useSaveEntity } from "#hooks/useSaveEntity";
import TaskCard from "../taskCard/taskCard";
import {
  emptyTaskFormValues,
  taskToFormValues,
  type TaskFormValues,
} from "../task-form";
import {
  buildTaskResultVariables,
  buildTaskVariables,
  mirrorResultsToDecision,
  sameResultBranch,
  toBranchTaskOptions,
  toModelNames,
} from "./task-builder-service";
import { buildTaskSnapshot } from "./build-task-snapshot";
import TaskDecisionSection from "./components/taskDecisionSection";
import TaskBuilderAssistant from "./components/taskBuilderAssistant";
import UserDecisionSection from "./components/userDecisionSection";

interface TaskBuilderProps {
  selectedTaskId: number | undefined;
  onSelectTaskId: (taskId: number) => void;
}

const TaskBuilder = ({ selectedTaskId }: TaskBuilderProps) => {
  const methods = useForm<TaskFormValues>({
    defaultValues: emptyTaskFormValues,
  });
  const { control, getValues, reset, setValue } = methods;
  const type = useWatch({ control, name: "type" });
  const { fields } = useFieldArray({
    control,
    name: "taskResults",
  });

  const [selectedDecisionId, setSelectedDecisionId] = useState<
    number | undefined
  >(undefined);
  const [createdTaskId, setCreatedTaskId] = useState<number | undefined>(
    undefined,
  );
  const [assistantOpen, setAssistantOpen] = useState(false);
  // Remember the decision the server has, so selecting a different one can
  // preview its result branches before the task is saved.
  const loadedDecisionIdRef = useRef<number | undefined>(undefined);
  const taskId = selectedTaskId ?? createdTaskId;

  const { data: toolsData } = useQuery(TOOLS);
  const { data: modelsData } = useQuery(MODELS);
  const { data: tasksData, refetch: refetchTasks } = useQuery(TASKS);

  const tools = toolsData?.tools ?? [];
  const branchTasks = useMemo(
    () => toBranchTaskOptions(tasksData?.tasks),
    [tasksData],
  );
  const models = useMemo(() => toModelNames(modelsData?.models), [modelsData]);
  const pathSuggestions = useMemo(
    () => inferToolStatePaths(tasksData?.tasks, taskId),
    [tasksData, taskId],
  );

  const [getTask, { error: loadError }] = useLazyQuery(GET_TASK, {
    // Result branches are synced on the server during saves, so always read
    // the task back from the API rather than trusting a stale cache entry.
    fetchPolicy: "network-only",
  });
  const [getDecision] = useLazyQuery(GET_DECISION);

  /** Pulls the task (and its auto-synced result branches) straight from the API. */
  const reloadTaskResults = async (id: number) => {
    const task = (await getTask({ variables: { id } })).data?.getTask;
    if (!task) return;

    const values = taskToFormValues(task);
    setValue("taskResults", values.taskResults);
    setValue("decision", values.decision);
  };

  useLoadedEntity({
    id: selectedTaskId,
    load: async (id) => (await getTask({ variables: { id } })).data?.getTask,
    onLoaded: (task) => {
      if (!task) {
        reset(emptyTaskFormValues);
        setSelectedDecisionId(undefined);
        loadedDecisionIdRef.current = undefined;
        return;
      }

      reset(taskToFormValues(task));
      setSelectedDecisionId(task.decision?.id ?? undefined);
      loadedDecisionIdRef.current = task.decision?.id ?? undefined;
    },
  });

  useLoadedEntity({
    id: selectedDecisionId,
    load: async (id) =>
      (await getDecision({ variables: { id } })).data?.getDecision,
    onLoaded: (decision) => {
      if (!decision) {
        setValue("decision", null);
        // Clearing the picker removes the branches immediately. A task loaded
        // without a decision keeps its (empty) server results as-is.
        if (selectedDecisionId !== loadedDecisionIdRef.current) {
          setValue("taskResults", []);
        }
        return;
      }

      const selectedDecision = {
        id: decision.id ?? selectedDecisionId ?? 0,
        type: (decision.type as DecisionType | null) ?? "noul",
        options: decision.options ?? [],
      };

      setValue("decision", selectedDecision);

      // Selecting a different decision previews its result branches right
      // away; the server performs the same sync when the task is saved.
      if (selectedDecisionId !== loadedDecisionIdRef.current) {
        setValue(
          "taskResults",
          mirrorResultsToDecision(
            selectedDecision,
            getValues("taskResults"),
            taskId ?? null,
          ),
        );
      }
    },
  });

  const [createTask, { error: createError, loading: creatingTask }] =
    useMutation(CREATE_TASK, { refetchQueries: [TASKS] });
  const [updateTask, { error: updateError, loading: updatingTask }] =
    useMutation(UPDATE_TASK, { refetchQueries: [TASKS] });
  const [updateTaskResult, { error: updateResultError }] = useMutation(
    UPDATE_TASKRESULT,
    { refetchQueries: [TASKS] },
  );

  /**
   * Persists threshold edits for the result branches the server just synced.
   *
   * Branches are matched by id while it is still present, then by type/option
   * because the server may have replaced or created them while applying a
   * decision change. The result-task wiring stays whatever the canvas stored.
   */
  const persistResultEdits = async (id: number, values: TaskFormValues) => {
    const task = (await getTask({ variables: { id } })).data?.getTask;
    if (!task) return;

    const serverResults = taskToFormValues(task).taskResults;

    for (const serverResult of serverResults) {
      if (serverResult.id == null) continue;

      // Prefer the id while it still exists on the server; fall back to the
      // type/option identity when the sync replaced the branch.
      const formResult =
        values.taskResults.find((result) => result.id === serverResult.id) ??
        values.taskResults.find((result) =>
          sameResultBranch(result, serverResult),
        );
      if (!formResult) continue;

      const changed =
        formResult.type !== serverResult.type ||
        (formResult.option ?? null) !== (serverResult.option ?? null) ||
        formResult.scoreThreshold !== serverResult.scoreThreshold ||
        formResult.probabilityThreshold !== serverResult.probabilityThreshold ||
        formResult.confidenceThreshold !== serverResult.confidenceThreshold;

      if (!changed) continue;

      await updateTaskResult({
        variables: {
          ...buildTaskResultVariables(formResult, id),
          id: serverResult.id,
          resultTaskId: serverResult.resultTaskId,
        },
      });
    }

    await reloadTaskResults(id);
  };

  const saveTask = useSaveEntity({
    form: methods,
    id: taskId,
    toVariables: (values) => buildTaskVariables(values, selectedDecisionId),
    create: (variables) => createTask({ variables }),
    update: (variables) => updateTask({ variables }),
    onCreated: async (data, values) => {
      const createdId = data?.createTask?.id;
      if (createdId == null) return;

      setCreatedTaskId(createdId);
      loadedDecisionIdRef.current = selectedDecisionId;

      // The backend creates the decision's result branches on save. Apply any
      // form edits, then reload them so they show up in the builder.
      await persistResultEdits(createdId, values);
    },
    onUpdated: async (_data, values) => {
      loadedDecisionIdRef.current = selectedDecisionId;

      if (taskId === undefined) return;

      await persistResultEdits(taskId, values);
    },
    onBuildError: (error) => {
      methods.setError("toolConfigText", {
        message: error instanceof Error ? error.message : String(error),
      });
    },
  });

  const error = loadError ?? createError ?? updateError ?? updateResultError;

  // Editing the shared decision re-syncs every referencing task on the server;
  // pull this task's branches and the canvas back into sync.
  const handleDecisionUpdated = async () => {
    if (taskId === undefined) return;
    await reloadTaskResults(taskId);
    await refetchTasks();
  };

  return (
    <FormProvider {...methods}>
      <div className="flex flex-col gap-2">
        {error ? (
          <ErrorState title="Task operation failed" error={error} />
        ) : null}
        {assistantOpen ? (
          <TaskBuilderAssistant
            taskId={taskId}
            getSnapshot={() =>
              buildTaskSnapshot(getValues(), selectedDecisionId)
            }
            onStarted={(nextTaskId) => {
              if (nextTaskId != null && taskId === undefined) {
                setCreatedTaskId(nextTaskId);
              }
            }}
            onClose={() => setAssistantOpen(false)}
          />
        ) : null}
        <TaskCard
          resultFields={fields}
          tools={tools}
          tasks={branchTasks}
          models={models}
          save={saveTask}
          saving={creatingTask || updatingTask}
          canEditResults={taskId !== undefined}
          pathSuggestions={pathSuggestions}
          onAssist={() => setAssistantOpen((open) => !open)}
          assistOpen={assistantOpen}
        />
        <TaskDecisionSection
          type={type}
          selectedDecisionId={selectedDecisionId}
          onSelectDecision={setSelectedDecisionId}
          onDecisionUpdated={handleDecisionUpdated}
        />
        {type === "userDecision" ? (
          <UserDecisionSection
            taskId={taskId}
            tasks={branchTasks}
            pathSuggestions={pathSuggestions}
          />
        ) : null}
      </div>
    </FormProvider>
  );
};

export default TaskBuilder;
