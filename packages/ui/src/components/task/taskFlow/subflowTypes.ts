import type { Node } from "@xyflow/react";
import type { TaskFlowNode } from "./taskFlowTypes";

/**
 * A subflow definition as returned by the API.
 */
export interface SubflowDefinition {
  format: string;
  version: number;
  tasks: SubflowNestedTask[];
  decisions: SubflowNestedDecision[];
}

export interface SubflowNestedTask {
  id: number;
  name: string;
  type: string;
  decisionId: number | null;
  fallbackTaskId: number | null;
  toolKey: string | null;
  toolConfig: unknown;
  toolOutputType: string;
  onTrueTaskId: number | null;
  onFalseTaskId: number | null;
  joinTaskId: number | null;
  model: string | null;
  decisionModel: string | null;
  decisionStateConfig: unknown;
  forceUserDecideIfNoMatch: boolean;
  canRunInParallel: boolean;
  prioritize: boolean;
  userDecisionType: string;
  userDecisionConfig: unknown;
  taskResults?: Array<{
    type: string;
    option: string | null;
    resultTaskId: number | null;
    id: number;
  }>;
  userDecisionOptions?: Array<{
    id: number;
    label: string | null;
    resultTaskId: number | null;
  }>;
}

export interface SubflowNestedDecision {
  id: number;
  name: string;
  type: string;
  decisionPremise: string;
  instruction: string;
  options: string[] | null;
  optionDescriptions: string[] | null;
}

export interface SubflowRow {
  id: number;
  name: string;
  key: string;
  version: number;
  definition: SubflowDefinition | null;
  inputMappings: unknown[];
  outputMappings: unknown[];
  maxDepth: number;
}

export type SubflowNodeData = {
  subflowId: number;
  name: string;
  key: string;
  version: number;
  /** Enter the subflow view (also triggered by double-click). */
  onOpen?: () => void;
  /** Dissolve the subflow, returning its tasks to the parent flow. */
  onDissolve?: (subflowId: number) => void;
} & Record<string, unknown>;

export type SubflowNode = Node<SubflowNodeData, "subflow">;

/**
 * Handles on a collapsed subflow node. Incoming edges from the parent flow
 * attach to its entry task; outgoing edges come from its exit task.
 */
export const SUBFLOW_INPUT_HANDLE_ID = "input";
export const SUBFLOW_OUTPUT_HANDLE_ID = "output";

/** A task node or a subflow node displayed on the canvas. */
export type CanvasNode = TaskFlowNode | SubflowNode;

/**
 * When a subflow is expanded, its nested tasks appear as TaskFlowNode objects
 * with a special `parentSubflowId` in the data.
 */
export const SUBFLOW_TASK_DATA_KEY = "__subflowParentId";

/** Extracts the parent subflow ID from a nested task's data. */
export function getParentSubflowId(
  node: TaskFlowNode | SubflowNode,
): number | null {
  const raw = (node.data as Record<string, unknown>)[SUBFLOW_TASK_DATA_KEY];
  return typeof raw === "number" ? raw : null;
}

/** True when a node is a subflow (not a regular task). */
export function isSubflowNode(
  node: CanvasNode,
): node is SubflowNode {
  return node.type === "subflow";
}

/** True when a node is a regular task inside a subflow. */
export function isSubflowChildNode(
  node: CanvasNode,
): node is TaskFlowNode {
  return node.type === "taskFlow" && getParentSubflowId(node) != null;
}

/** True when a node is a top-level task (not inside a subflow). */
export function isTopLevelNode(
  node: CanvasNode,
): boolean {
  return node.type === "taskFlow" && getParentSubflowId(node) == null;
}
