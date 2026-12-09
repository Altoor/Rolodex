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
  CREATE_TASKRESULT,
  CREATE_TASK,
  DELETE_TASKRESULT,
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
  const { fields, append, remove } = useFieldArray({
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
  // Remember what the server currently has, so a save only reloads results
  // when the decision or task type actually changed.
  const loadedDecisionIdRef = useRef<number | undefined>(undefined);
  const loadedTypeRef = useRef<string | undefined>(undefined);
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
    const task = (
      await getTask({ variables: { id } })
    ).data?.getTask;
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
        loadedTypeRef.current = undefined;
        return;
      }

      reset(taskToFormValues(task));
      setSelectedDecisionId(task.decision?.id ?? undefined);
      loadedDecisionIdRef.current = task.decision?.id ?? undefined;
      loadedTypeRef.current = task.type ?? undefined;
    },
  });

  useLoadedEntity({
    id: selectedDecisionId,
    load: async (id) =>
      (await getDecision({ variables: { id } })).data?.getDecision,
    onLoaded: (decision) => {
      if (!decision) {
        setValue("decision", null);
        return;
      }

      setValue("decision", {
        id: decision.id ?? selectedDecisionId ?? 0,
        type: (decision.type as DecisionType | null) ?? "noul",
        options: decision.options ?? [],
      });
    },
  });

  const [createTask, { error: createError, loading: creatingTask }] =
    useMutation(CREATE_TASK, { refetchQueries: [TASKS] });
  const [updateTask, { error: updateError, loading: updatingTask }] =
    useMutation(UPDATE_TASK, { refetchQueries: [TASKS] });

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
      loadedTypeRef.current = values.type;

      // The backend creates the decision's result branches on save. Reload
      // them so they show up immediately instead of only after a page refresh.
      const task = (
        await getTask({ variables: { id: createdId } })
      ).data?.getTask;

      if (task) {
        setValue("taskResults", taskToFormValues(task).taskResults);
        return;
      }

      setValue(
        "taskResults",
        values.taskResults.map((result) => ({
          ...result,
          taskId: createdId,
        })),
      );
    },
    onUpdated: async (_data, values) => {
      const decisionChanged = selectedDecisionId !== loadedDecisionIdRef.current;
      const typeChanged = values.type !== loadedTypeRef.current;

      loadedDecisionIdRef.current = selectedDecisionId;
      loadedTypeRef.current = values.type;

      // Saving unrelated fields must not discard unsaved result edits, so
      // only reload when the decision or task type changed.
      if (!decisionChanged && !typeChanged) return;
      if (taskId === undefined) return;

      await reloadTaskResults(taskId);
    },
    onBuildError: (error) => {
      methods.setError("toolConfigText", {
        message: error instanceof Error ? error.message : String(error),
      });
    },
  });

  const [createTaskResult, { error: createResultError }] = useMutation(
    CREATE_TASKRESULT,
    { refetchQueries: [TASKS] },
  );
  const [updateTaskResult, { error: updateResultError }] = useMutation(
    UPDATE_TASKRESULT,
    { refetchQueries: [TASKS] },
  );
  const [deleteTaskResult, { error: deleteResultError }] = useMutation(
    DELETE_TASKRESULT,
    { refetchQueries: [TASKS] },
  );

  const addTaskResult = () => {
    const decision = getValues("decision");

    append({
      id: null,
      type: decision?.type ?? "noul",
      taskId: taskId ?? null,
      scoreThreshold: null,
      resultTaskId: null,
      confidenceThreshold: null,
      option: decision?.options[0] ?? null,
      probabilityThreshold: null,
    });
  };

  const saveTaskResult = async (index: number) => {
    if (taskId === undefined) return;

    const result = getValues(`taskResults.${index}`);
    const variables = buildTaskResultVariables(result, taskId);

    if (result.id != null) {
      await updateTaskResult({
        variables: { ...variables, id: result.id },
      });
      return;
    }

    const { data } = await createTaskResult({ variables });
    const createdId = data?.createTaskResult?.id;

    if (createdId != null) {
      setValue(`taskResults.${index}.id`, createdId);
    }
  };

  const deleteTaskResultAt = async (index: number) => {
    const result = getValues(`taskResults.${index}`);

    if (result.id != null) {
      await deleteTaskResult({ variables: { id: result.id } });
    }

    remove(index);
  };

  const error =
    loadError ??
    createError ??
    updateError ??
    createResultError ??
    updateResultError ??
    deleteResultError;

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
          onAddResult={addTaskResult}
          onSaveResult={saveTaskResult}
          onDeleteResult={deleteTaskResultAt}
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
