/** The kind of entity that can be chosen from the shared picker. */
export type PickerKind = "task" | "subflow" | "decision";

/** A selectable entry in the picker. */
export interface PickerItem {
  /** Serialized id used by the consuming form or component. */
  value: string;
  kind: PickerKind;
  /** Sub-type used by the type filter, e.g. a task type or decision type. */
  type: string;
  typeLabel: string;
  name: string;
  description?: string;
  groupId?: string;
  groupLabel?: string;
  /** Renders the item with stronger emphasis (used for flow inputs). */
  emphasized?: boolean;
}

/** A labelled group of picker entries. */
export interface PickerGroup {
  id: string;
  label: string;
  description?: string;
  items: PickerItem[];
  /** Pinned groups stay above the rest and are never collapsed. */
  pinned?: boolean;
  /** Collapsible groups start closed and expand on demand. */
  collapsible?: boolean;
}

/** An optional "none" choice rendered above the grouped entries. */
export interface PickerNoneOption {
  value: string;
  label: string;
  description?: string;
}

export interface PickerTaskLike {
  id: number;
  name: string | null;
  type?: string | null;
}

export interface PickerSubflowLike {
  id: number;
  name: string | null;
  key?: string | null;
  version?: number | null;
  definition?: unknown;
}

export interface PickerDecisionLike {
  id: number | null;
  name: string | null;
  type: string | null;
  instruction?: string | null;
  decisionPremise?: string | null;
}

/** A serialized reference kept in local storage for favorites and recents. */
export interface PickerRef {
  value: string;
  kind: PickerKind;
  name: string;
  typeLabel: string;
}

export interface PickerScopeState {
  favorites: PickerRef[];
  recent: PickerRef[];
}
