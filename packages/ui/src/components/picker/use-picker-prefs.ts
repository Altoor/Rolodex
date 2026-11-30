"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PickerItem, PickerRef, PickerScopeState } from "./picker-types";
import { pickerItemKey } from "./picker-utils";

const STORAGE_KEY = "rolodex.picker.prefs.v1";
const RECENT_LIMIT = 6;

const EMPTY_SCOPE: PickerScopeState = { favorites: [], recent: [] };

type PickerStore = Record<string, PickerScopeState>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isPickerRef = (value: unknown): value is PickerRef => {
  if (!isRecord(value)) return false;

  return (
    typeof value.value === "string" &&
    (value.kind === "task" ||
      value.kind === "subflow" ||
      value.kind === "decision") &&
    typeof value.name === "string" &&
    typeof value.typeLabel === "string"
  );
};

const isScopeState = (value: unknown): value is PickerScopeState => {
  if (!isRecord(value)) return false;

  return (
    Array.isArray(value.favorites) &&
    value.favorites.every(isPickerRef) &&
    Array.isArray(value.recent) &&
    value.recent.every(isPickerRef)
  );
};

const readStore = (): PickerStore => {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).flatMap(([scope, value]) =>
        isScopeState(value) ? [[scope, value]] : [],
      ),
    );
  } catch {
    return {};
  }
};

const toPickerRef = (item: PickerItem): PickerRef => ({
  value: item.value,
  kind: item.kind,
  name: item.name,
  typeLabel: item.typeLabel,
});

const withoutItem = (refs: PickerRef[], item: PickerItem): PickerRef[] => {
  const key = pickerItemKey(item);
  return refs.filter((ref) => pickerItemKey(ref) !== key);
};

/**
 * Stores the user's recent and favorite picker entries in local storage.
 * Selection values are scoped (e.g. "tasks" or "decisions") so the same
 * favorites can be shown from every picker of that kind.
 */
export function usePickerPrefs(scope: string) {
  const [store, setStore] = useState<PickerStore>(readStore);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Local storage can be full or disabled; favorites are best-effort.
    }
  }, [store]);

  const scopeState = store[scope] ?? EMPTY_SCOPE;

  const updateScope = useCallback(
    (updater: (current: PickerScopeState) => PickerScopeState) => {
      setStore((current) => {
        // Another picker may have written favorites since this hook mounted, so
        // merge the latest storage value before applying this update.
        const stored = readStore();
        const base = stored[scope] ?? current[scope] ?? EMPTY_SCOPE;

        return {
          ...current,
          ...stored,
          [scope]: updater(base),
        };
      });
    },
    [scope],
  );

  const remember = useCallback(
    (item: PickerItem) => {
      updateScope((current) => {
        const next = toPickerRef(item);
        return {
          ...current,
          recent: [next, ...withoutItem(current.recent, item)].slice(
            0,
            RECENT_LIMIT,
          ),
        };
      });
    },
    [updateScope],
  );

  const toggleFavorite = useCallback(
    (item: PickerItem) => {
      updateScope((current) => {
        const key = pickerItemKey(item);
        const isFavorite = current.favorites.some(
          (ref) => pickerItemKey(ref) === key,
        );

        return {
          ...current,
          favorites: isFavorite
            ? withoutItem(current.favorites, item)
            : [toPickerRef(item), ...withoutItem(current.favorites, item)],
        };
      });
    },
    [updateScope],
  );

  const favoriteKeys = useMemo(
    () => new Set(scopeState.favorites.map((ref) => pickerItemKey(ref))),
    [scopeState.favorites],
  );

  const isFavorite = useCallback(
    (item: PickerItem) => favoriteKeys.has(pickerItemKey(item)),
    [favoriteKeys],
  );

  return {
    favorites: scopeState.favorites,
    recent: scopeState.recent,
    isFavorite,
    remember,
    toggleFavorite,
  };
}
