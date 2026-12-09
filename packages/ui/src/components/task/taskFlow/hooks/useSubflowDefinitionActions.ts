import { useCallback } from "react";
import type { Connection } from "@xyflow/react";
import {
  parseSubflowBoundaryNodeId,
  type SubflowDefinition,
  type SubflowNestedTask,
  type SubflowRow,
} from "../subflowTypes";
import { getSubflowExits } from "../services/subflowGraph";

interface UseSubflowDefinitionActionsArgs {
  activeSubflow: SubflowRow | null;
  currentSubflowId: number | null;
  handleUpdateSubflow: (
    id: number,
    updates: { name?: string; definition?: SubflowDefinition },
  ) => void;
  handleRenameSubflow: (id: number, name: string) => void;
  handleForkSubflow: (
    id: number,
    name?: string,
  ) => Promise<{ id?: number | null } | null>;
  closeContextMenu: () => void;
  onConnect: (connection: Connection) => void;
  setActiveSubflowId: (id: number | null) => void;
}

/**
 * Edits the currently-open subflow definition (entry name, exits, boundary
 * wiring) and owns the active-subflow rename/fork actions.
 */
export function useSubflowDefinitionActions({
  activeSubflow,
  currentSubflowId,
  handleUpdateSubflow,
  handleRenameSubflow,
  handleForkSubflow,
  closeContextMenu,
  onConnect,
  setActiveSubflowId,
}: UseSubflowDefinitionActionsArgs) {
  /** Persists a change to the currently-open subflow's definition snapshot. */
  const updateActiveDefinition = useCallback(
    (updater: (definition: SubflowDefinition) => SubflowDefinition) => {
      if (!activeSubflow?.definition) return;
      handleUpdateSubflow(activeSubflow.id, {
        definition: updater(activeSubflow.definition),
      });
    },
    [activeSubflow, handleUpdateSubflow],
  );

  /**
   * A task created while viewing a subflow belongs to it: append its snapshot
   * to the definition so it stays visible instead of disappearing on refetch.
   */
  const addCreatedTaskToSubflow = useCallback(
    (created: SubflowNestedTask | null) => {
      if (!created || currentSubflowId == null) return;
      updateActiveDefinition((definition) => {
        if (definition.tasks.some((task) => task.id === created.id)) {
          return definition;
        }
        return { ...definition, tasks: [...definition.tasks, created] };
      });
    },
    [currentSubflowId, updateActiveDefinition],
  );

  const handleRenameEntry = useCallback(
    (name: string) => {
      const next = name.trim();
      if (next.length === 0) return;
      updateActiveDefinition((definition) => ({
        ...definition,
        entryName: next,
      }));
    },
    [updateActiveDefinition],
  );

  const handleRenameExit = useCallback(
    (exitId: string, name: string) => {
      const next = name.trim();
      if (next.length === 0) return;
      updateActiveDefinition((definition) => ({
        ...definition,
        exits: getSubflowExits(definition).map((exit) =>
          exit.id === exitId ? { ...exit, name: next } : exit,
        ),
      }));
    },
    [updateActiveDefinition],
  );

  const handleDeleteExit = useCallback(
    (exitId: string) => {
      updateActiveDefinition((definition) => ({
        ...definition,
        exits: getSubflowExits(definition).filter(
          (exit) => exit.id !== exitId,
        ),
      }));
    },
    [updateActiveDefinition],
  );

  const handleAddExit = useCallback(() => {
    closeContextMenu();
    updateActiveDefinition((definition) => {
      const exits = getSubflowExits(definition);
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? `exit-${crypto.randomUUID()}`
          : `exit-${Date.now().toString(36)}`;
      return {
        ...definition,
        exits: [
          ...exits,
          {
            id,
            name: `Exit ${exits.length + 1}`,
            sourceTaskId: null,
            sourceHandle: null,
          },
        ],
      };
    });
  }, [closeContextMenu, updateActiveDefinition]);

  /** Forks the active standard into an independent, editable copy. */
  const handleForkActiveSubflow = useCallback(async () => {
    if (!activeSubflow) return;
    const name =
      typeof window !== "undefined"
        ? window.prompt(
            "Name for the new independent subflow:",
            `${activeSubflow.name} (copy)`,
          )
        : null;
    if (name == null) return;
    const created = await handleForkSubflow(activeSubflow.id, name);
    if (created?.id != null) setActiveSubflowId(created.id);
  }, [activeSubflow, handleForkSubflow, setActiveSubflowId]);

  const handleRenameActiveSubflow = useCallback(() => {
    if (!activeSubflow || typeof window === "undefined") return;
    const next = window.prompt("Rename subflow:", activeSubflow.name);
    if (next != null) handleRenameSubflow(activeSubflow.id, next);
  }, [activeSubflow, handleRenameSubflow]);

  // Boundary wiring inside a subflow is stored on the definition rather than
  // on the parent tasks: enter -> task sets the entry, task -> exit sets the
  // exit's source.
  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!activeSubflow) {
        onConnect(connection);
        return;
      }

      const sourceBoundary = parseSubflowBoundaryNodeId(connection.source);
      const targetBoundary = parseSubflowBoundaryNodeId(connection.target);

      if (sourceBoundary == null && targetBoundary == null) {
        onConnect(connection);
        return;
      }

      if (sourceBoundary?.key === "enter" && targetBoundary == null) {
        const targetTaskId = Number(connection.target);
        if (!Number.isFinite(targetTaskId)) return;
        updateActiveDefinition((definition) => ({
          ...definition,
          entryTaskId: targetTaskId,
        }));
        return;
      }

      if (targetBoundary != null && sourceBoundary == null) {
        const sourceTaskId = Number(connection.source);
        if (!Number.isFinite(sourceTaskId)) return;
        const exitId = targetBoundary.key;
        updateActiveDefinition((definition) => ({
          ...definition,
          exits: getSubflowExits(definition).map((exit) =>
            exit.id === exitId
              ? {
                  ...exit,
                  sourceTaskId,
                  sourceHandle: connection.sourceHandle ?? null,
                }
              : exit,
          ),
        }));
      }
    },
    [activeSubflow, onConnect, updateActiveDefinition],
  );

  return {
    addCreatedTaskToSubflow,
    handleRenameEntry,
    handleRenameExit,
    handleDeleteExit,
    handleAddExit,
    handleForkActiveSubflow,
    handleRenameActiveSubflow,
    handleConnect,
  };
}
