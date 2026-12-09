import type { Node } from "@xyflow/react";
import type { TaskFlowNode } from "./taskFlowTypes";

/** A named output of a subflow. */
export interface SubflowExit {
  /** Stable id, unique within the subflow definition. */
  id: string;
  name: string;
  /** Nested task whose output feeds this exit (null until wired). */
  sourceTaskId?: number | null;
  /** Source handle id on `sourceTaskId`; null uses the fallback link. */
  sourceHandle?: string | null;
}

/**
 * A subflow definition as returned by the API.
 *
 * `entryName`, `entryTaskId`, and `exits` are the boundary model. They are
 * optional so definitions created before boundary nodes keep working.
 */
export interface SubflowDefinition {
  format: string;
  version: number;
  tasks: SubflowNestedTask[];
  decisions: SubflowNestedDecision[];
  /** Name shown on the enter boundary node (defaults to "Enter"). */
  entryName?: string;
  /** Nested task that receives parent edges (defaults to the computed entry). */
  entryTaskId?: number | null;
  /** Named outputs of the subflow. */
  exits?: SubflowExit[];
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
  /** Catalog key when this row is a seeded/published standard. */
  sourceKey?: string | null;
  customized?: boolean;
}

/** One named output of a placed instance, bound to a real boundary task. */
export interface SubflowInstanceExit {
  id: string;
  name: string;
  sourceTaskId: number | null;
  sourceHandle: string | null;
  exitTaskId: number;
}

/**
 * A placement of a subflow template on the main flow. Several instances can
 * reference the same template; they share its task rows.
 */
export interface SubflowInstanceRow {
  id: number;
  subflowId: number;
  name: string;
  positionX: number;
  positionY: number;
  entryTaskId: number;
  entryTemplateTaskId: number;
  exits: SubflowInstanceExit[];
  createdAt?: string;
  updatedAt?: string;
}

/** One entry in the "Add subflow" menu. */
export interface SubflowChoice {
  /** Catalog key for standards, or the library key for a custom subflow. */
  key: string;
  name: string;
  /** Existing library row, when one is already available. */
  subflowId?: number;
  /** Set when the choice can be restored from the standard catalog. */
  sourceKey?: string;
}

export type SubflowNodeData = {
  subflowId: number;
  /** Set when this node represents one placement of the template. */
  instanceId?: number;
  name: string;
  key: string;
  version: number;
  /** Named outputs; when empty the node has no outgoing handles. */
  exits?: SubflowExit[];
  /** Rename the subflow container. */
  onRename?: (name: string) => void;
  /** Enter the subflow view (also triggered by double-click). */
  onOpen?: () => void;
  /** Dissolve the subflow, returning its tasks to the parent flow. */
  onDissolve?: (subflowId: number) => void;
  /** Remove one placement without touching the shared template. */
  onRemoveInstance?: (instanceId: number) => void;
} & Record<string, unknown>;

export type SubflowNode = Node<SubflowNodeData, "subflow">;

/** Boundary nodes shown while editing a subflow's internal chart. */
export type SubflowBoundaryRole = "enter" | "exit";

export type SubflowBoundaryNodeData = {
  role: SubflowBoundaryRole;
  name: string;
  subflowId: number;
  /** Set for exit nodes. */
  exitId?: string;
  onRename?: (name: string) => void;
  onDelete?: () => void;
} & Record<string, unknown>;

export type SubflowBoundaryNode = Node<
  SubflowBoundaryNodeData,
  "subflowBoundary"
>;

/**
 * Handles on a collapsed subflow node. Incoming edges from the parent flow
 * attach to its entry task; each exit is an output handle.
 */
export const SUBFLOW_INPUT_HANDLE_ID = "input";
/** Legacy single output, used until the subflow declares named exits. */
export const SUBFLOW_OUTPUT_HANDLE_ID = "output";
/** Enter boundary node's source handle. */
export const SUBFLOW_ENTER_HANDLE_ID = "output";
/** Prefix for a named exit's handle on the collapsed node. */
export const SUBFLOW_EXIT_HANDLE_PREFIX = "exit:";

export function subflowExitHandleId(exitId: string): string {
  return `${SUBFLOW_EXIT_HANDLE_PREFIX}${exitId}`;
}

export function parseSubflowExitHandle(
  handleId: string | null | undefined,
): string | null {
  if (!handleId?.startsWith(SUBFLOW_EXIT_HANDLE_PREFIX)) return null;
  const exitId = handleId.slice(SUBFLOW_EXIT_HANDLE_PREFIX.length);
  return exitId.length > 0 ? exitId : null;
}

const SUBFLOW_BOUNDARY_PREFIX = "boundary:";

export function subflowBoundaryNodeId(
  subflowId: number,
  key: string,
): string {
  return `${SUBFLOW_BOUNDARY_PREFIX}${subflowId}:${key}`;
}

export function parseSubflowBoundaryNodeId(
  nodeId: string,
): { subflowId: number; key: string } | null {
  if (!nodeId.startsWith(SUBFLOW_BOUNDARY_PREFIX)) return null;
  const rest = nodeId.slice(SUBFLOW_BOUNDARY_PREFIX.length);
  const separator = rest.indexOf(":");
  if (separator < 0) return null;
  const subflowId = Number(rest.slice(0, separator));
  const key = rest.slice(separator + 1);
  if (!Number.isFinite(subflowId) || key.length === 0) return null;
  return { subflowId, key };
}

/** A task node, a collapsed subflow node, or a boundary node. */
export type CanvasNode =
  | TaskFlowNode
  | SubflowNode
  | SubflowBoundaryNode;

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
export function isSubflowNode(node: CanvasNode): node is SubflowNode {
  return node.type === "subflow";
}

/** True when a node is an enter/exit boundary node inside a subflow. */
export function isBoundaryNode(
  node: CanvasNode,
): node is SubflowBoundaryNode {
  return node.type === "subflowBoundary";
}

/** True when a node is a regular task inside a subflow. */
export function isSubflowChildNode(node: CanvasNode): node is TaskFlowNode {
  return node.type === "taskFlow" && getParentSubflowId(node) != null;
}

/** True when a node is a top-level task (not inside a subflow). */
export function isTopLevelNode(node: CanvasNode): boolean {
  return node.type === "taskFlow" && getParentSubflowId(node) == null;
}
