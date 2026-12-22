import { useCallback, useRef, useState } from "react";
import type { Edge, XYPosition } from "@xyflow/react";
import type { TaskType } from "@repo/queries/__generated__/graphql";
import type { FlowTask } from "../taskFlowTypes";
import type { SubflowChoice, SubflowNestedTask } from "../subflowTypes";

interface UseTaskFlowContextActionsArgs {
  tasks: FlowTask[];
  insertTaskOnEdge: (edge: Edge) => Promise<SubflowNestedTask | null>;
  addTaskAtPosition: (
    position: XYPosition,
    options?: { type?: TaskType; name?: string },
  ) => Promise<SubflowNestedTask | null>;
  handleCreateTask: () => Promise<SubflowNestedTask | null>;
  handleDeleteTasks: (taskIds: number[]) => void;
  createSubflow: (taskIds: number[], name: string) => void;
  copyTasks: (taskIds: number[]) => Promise<void>;
  exportTaskFile: (taskIds: number[]) => Promise<void>;
  pasteTasks: (position?: XYPosition) => Promise<void>;
  handleAddSubflowInstance: (
    subflowId: number,
    position: XYPosition,
  ) => Promise<unknown>;
  handleAddStandardSubflow: (
    sourceKey: string,
    position: XYPosition,
  ) => Promise<unknown>;
  closeContextMenu: () => void;
  onEdgesDelete: (edges: Edge[]) => void;
  addCreatedTaskToSubflow: (created: SubflowNestedTask | null) => void;
  /**
   * Where the toolbar's "New Task" button should place the node. Without it,
   * a task with no links falls into the off-flow grid below the chart.
   */
  getDefaultTaskPosition?: () => XYPosition | undefined;
}

/**
 * Callbacks invoked from the canvas context menu. Each closes the menu first
 * and delegates to the matching mutation, transfer, or template action.
 */
export function useTaskFlowContextActions({
  tasks,
  insertTaskOnEdge,
  addTaskAtPosition,
  handleCreateTask,
  handleDeleteTasks,
  createSubflow,
  copyTasks,
  exportTaskFile,
  pasteTasks,
  handleAddSubflowInstance,
  handleAddStandardSubflow,
  closeContextMenu,
  onEdgesDelete,
  addCreatedTaskToSubflow,
  getDefaultTaskPosition,
}: UseTaskFlowContextActionsArgs) {
  const addingSubflow = useRef(false);
  const [addingSubflowState, setAddingSubflowState] = useState(false);
  const [addSubflowError, setAddSubflowError] = useState<string | null>(null);

  const handleInsertOnEdge = useCallback(
    async (edge: Edge) => {
      closeContextMenu();
      const created = await insertTaskOnEdge(edge);
      addCreatedTaskToSubflow(created);
    },
    [addCreatedTaskToSubflow, closeContextMenu, insertTaskOnEdge],
  );

  const handleDeleteEdge = useCallback(
    (edge: Edge) => {
      closeContextMenu();
      onEdgesDelete([edge]);
    },
    [closeContextMenu, onEdgesDelete],
  );

  const handleAddAtPosition = useCallback(
    async (position: XYPosition) => {
      closeContextMenu();
      const created = await addTaskAtPosition(position);
      addCreatedTaskToSubflow(created);
    },
    [addCreatedTaskToSubflow, addTaskAtPosition, closeContextMenu],
  );

  const handleAddInputAtPosition = useCallback(
    async (position: XYPosition) => {
      closeContextMenu();
      const created = await addTaskAtPosition(position, {
        type: "input",
        name: `Input ${tasks.length + 1}`,
      });
      addCreatedTaskToSubflow(created);
    },
    [
      addCreatedTaskToSubflow,
      addTaskAtPosition,
      closeContextMenu,
      tasks.length,
    ],
  );

  const handleCreateTaskInContext = useCallback(async () => {
    const position = getDefaultTaskPosition?.();
    const created =
      position != null
        ? await addTaskAtPosition(position)
        : await handleCreateTask();
    addCreatedTaskToSubflow(created);
  }, [
    addCreatedTaskToSubflow,
    addTaskAtPosition,
    getDefaultTaskPosition,
    handleCreateTask,
  ]);

  const handleCopyTasks = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      void copyTasks(taskIds);
    },
    [closeContextMenu, copyTasks],
  );

  const handleExportTasks = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      void exportTaskFile(taskIds);
    },
    [closeContextMenu, exportTaskFile],
  );

  const handleDeleteTasksFromMenu = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      handleDeleteTasks(taskIds);
    },
    [closeContextMenu, handleDeleteTasks],
  );

  const handlePasteAtPosition = useCallback(
    (position: XYPosition) => {
      closeContextMenu();
      void pasteTasks(position);
    },
    [closeContextMenu, pasteTasks],
  );

  const handleEncapsulateIntoSubflow = useCallback(
    (taskIds: number[]) => {
      closeContextMenu();
      if (taskIds.length < 2) return;
      const name = window.prompt(
        `Name for the subflow containing ${taskIds.length} tasks:`,
        `Subflow ${taskIds.length}`,
      );
      if (!name) return;
      createSubflow(taskIds, name);
    },
    [closeContextMenu, createSubflow],
  );

  /** Places a selected library/catalog entry at the right-clicked point. */
  const handleAddSubflowAtPosition = useCallback(
    async (choice: SubflowChoice, position: XYPosition) => {
      closeContextMenu();
      // A double click used to fire two mutations and place two instances.
      if (addingSubflow.current) return;
      addingSubflow.current = true;
      setAddingSubflowState(true);
      setAddSubflowError(null);

      try {
        if (choice.subflowId != null) {
          await handleAddSubflowInstance(choice.subflowId, position);
        } else if (choice.sourceKey != null) {
          await handleAddStandardSubflow(choice.sourceKey, position);
        }
      } catch (err) {
        setAddSubflowError(err instanceof Error ? err.message : String(err));
      } finally {
        addingSubflow.current = false;
        setAddingSubflowState(false);
      }
    },
    [closeContextMenu, handleAddStandardSubflow, handleAddSubflowInstance],
  );

  return {
    handleInsertOnEdge,
    handleDeleteEdge,
    handleAddAtPosition,
    handleAddInputAtPosition,
    handleCreateTaskInContext,
    handleCopyTasks,
    handleExportTasks,
    handleDeleteTasksFromMenu,
    handlePasteAtPosition,
    handleEncapsulateIntoSubflow,
    handleAddSubflowAtPosition,
    addingSubflow: addingSubflowState,
    addSubflowError,
  };
}
