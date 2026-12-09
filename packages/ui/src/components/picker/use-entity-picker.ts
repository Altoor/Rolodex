"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { PickerGroup, PickerItem, PickerNoneOption } from "./picker-types";
import { buildPickerSections } from "./picker-sections";
import {
  filterPickerGroups,
  pickerItemKey,
  pickerItemMatches,
  pickerTypeFilters,
} from "./picker-utils";
import { usePickerPrefs } from "./use-picker-prefs";

export interface EntityPickerModelOptions {
  value: string | null | undefined;
  groups: PickerGroup[];
  scope: string;
  noneOption?: PickerNoneOption;
  onChange: (value: string) => void;
}

/**
 * Owns the shared picker's interaction state and derives the section model the
 * dialog renders. The view components stay presentational and receive this
 * model as props.
 */
export function useEntityPicker({
  value,
  groups,
  scope,
  noneOption,
  onChange,
}: EntityPickerModelOptions) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    () => new Set(),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const wasOpen = useRef(false);
  const optionRefs = useRef(new Map<number, HTMLLIElement>());
  const baseId = useId();
  const searchId = `${baseId}-search`;
  const listboxId = `${baseId}-listbox`;
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;

  const prefs = usePickerPrefs(scope);

  const allItems = useMemo(
    () =>
      groups.flatMap((group) =>
        group.items.map((item) => ({
          ...item,
          groupId: item.groupId ?? group.id,
          groupLabel: item.groupLabel ?? group.label,
        })),
      ),
    [groups],
  );

  const itemsByKey = useMemo(
    () => new Map(allItems.map((item) => [pickerItemKey(item), item])),
    [allItems],
  );

  const currentItem = useMemo(
    () => allItems.find((item) => item.value === value),
    [allItems, value],
  );
  const currentNone =
    noneOption != null && value != null && value === noneOption.value;

  const typeFilters = useMemo(() => pickerTypeFilters(groups), [groups]);
  const filteredGroups = useMemo(
    () => filterPickerGroups(groups, query, typeFilter),
    [groups, query, typeFilter],
  );

  const favoriteItems = useMemo(() => {
    const seen = new Set<string>();

    return prefs.favorites.flatMap((ref) => {
      const key = pickerItemKey(ref);
      if (seen.has(key)) return [];
      seen.add(key);

      const item = itemsByKey.get(key);
      if (
        !item ||
        (typeFilter !== "all" && item.type !== typeFilter) ||
        !pickerItemMatches(item, query)
      ) {
        return [];
      }

      return [item];
    });
  }, [prefs.favorites, itemsByKey, query, typeFilter]);

  const recentItems = useMemo(() => {
    const favoriteKeys = new Set(favoriteItems.map(pickerItemKey));
    const seen = new Set<string>();

    return prefs.recent.flatMap((ref) => {
      const key = pickerItemKey(ref);
      if (seen.has(key) || favoriteKeys.has(key)) return [];
      seen.add(key);

      const item = itemsByKey.get(key);
      if (
        !item ||
        (typeFilter !== "all" && item.type !== typeFilter) ||
        !pickerItemMatches(item, query)
      ) {
        return [];
      }

      return [item];
    });
  }, [favoriteItems, prefs.recent, itemsByKey, query, typeFilter]);

  const sections = useMemo(
    () =>
      buildPickerSections({
        noneOption,
        favoritesOnly,
        typeFilter,
        query,
        favoriteItems,
        recentItems,
        filteredGroups,
      }),
    [
      noneOption,
      favoritesOnly,
      typeFilter,
      query,
      favoriteItems,
      recentItems,
      filteredGroups,
    ],
  );

  // Search and type filters temporarily expand every matching group so results
  // are never hidden behind a collapsed accordion.
  const filtersActive = query.trim().length > 0 || typeFilter !== "all";

  const sectionCollapsed = useCallback(
    (section: (typeof sections)[number]) =>
      section.collapsible === true &&
      !filtersActive &&
      !expandedSections.has(section.id),
    [expandedSections, filtersActive],
  );

  const flatOptions = useMemo(
    () =>
      sections.flatMap((section) =>
        sectionCollapsed(section) ? [] : section.options,
      ),
    [sectionCollapsed, sections],
  );

  useEffect(() => {
    if (open && !wasOpen.current) {
      const selectedIndex = flatOptions.findIndex(
        (option) => option.value === value,
      );
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    }
    wasOpen.current = open;
  }, [flatOptions, open, value]);

  useEffect(() => {
    optionRefs.current.get(activeIndex)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const setOpenState = useCallback((next: boolean) => {
    setOpen(next);
    if (next) {
      setQuery("");
      setTypeFilter("all");
      setFavoritesOnly(false);
      setExpandedSections(new Set());
    }
  }, []);

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((current) => {
      const next = new Set(current);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
    setActiveIndex(0);
  }, []);

  const selectOption = useCallback(
    (option: { value: string; item?: PickerItem }) => {
      if (option.item) prefs.remember(option.item);
      onChange(option.value);
      setOpenState(false);
    },
    [onChange, prefs, setOpenState],
  );

  const selectActive = useCallback(() => {
    const option = flatOptions[activeIndex] ?? flatOptions[0];
    if (option) selectOption(option);
  }, [activeIndex, flatOptions, selectOption]);

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        flatOptions.length > 0 ? (current + 1) % flatOptions.length : 0,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) =>
        flatOptions.length > 0
          ? (current - 1 + flatOptions.length) % flatOptions.length
          : 0,
      );
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(flatOptions.length - 1, 0));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      selectActive();
    }
  };

  const updateQuery = useCallback((next: string) => {
    setQuery(next);
    setActiveIndex(0);
  }, []);

  const updateTypeFilter = useCallback((next: string) => {
    setTypeFilter(next);
    setActiveIndex(0);
  }, []);

  const toggleFavoritesOnly = useCallback(() => {
    setFavoritesOnly((current) => !current);
    setActiveIndex(0);
  }, []);

  const registerOptionRef = useCallback(
    (index: number, element: HTMLLIElement | null) => {
      if (element) {
        optionRefs.current.set(index, element);
      } else {
        optionRefs.current.delete(index);
      }
    },
    [],
  );

  return {
    open,
    setOpenState,
    value,
    query,
    updateQuery,
    typeFilter,
    updateTypeFilter,
    favoritesOnly,
    toggleFavoritesOnly,
    activeIndex,
    setActiveIndex,
    baseId,
    searchId,
    listboxId,
    titleId,
    descriptionId,
    sections,
    flatOptions,
    activeOptionId:
      flatOptions.length > 0
        ? `${baseId}-option-${activeIndex}`
        : undefined,
    sectionCollapsed,
    toggleSection,
    selectOption,
    onSearchKeyDown,
    registerOptionRef,
    currentItem,
    currentNone,
    typeFilters,
    prefs,
  };
}

export type EntityPickerModel = ReturnType<typeof useEntityPicker>;
