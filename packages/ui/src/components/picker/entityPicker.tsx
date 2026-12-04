"use client";

import {
  Ban,
  Check,
  ChevronDown,
  ListChecks,
  LogIn,
  Plus,
  Scale,
  Search,
  Star,
  Workflow,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import { Input } from "#components/ui/input";
import { Spinner } from "#components/ui/spinner";
import { ErrorState } from "#components/feedback/error-state";
import { cn } from "cn";
import type { PickerGroup, PickerItem, PickerNoneOption } from "./picker-types";
import {
  filterPickerGroups,
  pickerItemKey,
  pickerItemMatches,
  pickerTypeFilters,
} from "./picker-utils";
import { usePickerPrefs } from "./use-picker-prefs";

interface EntityPickerProps {
  /** Accessible name for the trigger and the picker list. */
  label: string;
  value: string | null | undefined;
  groups: PickerGroup[];
  onChange: (value: string) => void;
  /** Local-storage namespace for recent and favorite entries. */
  scope: string;
  title?: string;
  description?: string;
  placeholder?: string;
  noneOption?: PickerNoneOption;
  triggerId?: string;
  triggerClassName?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: unknown;
  emptyMessage?: string;
  createNewLabel?: string;
  onCreateNew?: () => void;
}

interface PickerOption {
  key: string;
  value: string;
  name: string;
  description?: string;
  typeLabel?: string;
  item?: PickerItem;
  isNone?: boolean;
  emphasized?: boolean;
}

interface PickerSection {
  id: string;
  label: string;
  description?: string;
  options: PickerOption[];
  collapsible?: boolean;
  pinned?: boolean;
}

const itemOption = (item: PickerItem, prefix: string): PickerOption => ({
  key: `${prefix}:${pickerItemKey(item)}`,
  value: item.value,
  name: item.name,
  description: item.description,
  typeLabel: item.typeLabel,
  item,
  emphasized: item.emphasized,
});

const optionIcon = (option: PickerOption) => {
  if (option.isNone) return Ban;
  if (option.item?.type === "input") return LogIn;
  if (option.item?.kind === "subflow") return Workflow;
  if (option.item?.kind === "decision") return Scale;
  return ListChecks;
};

export function EntityPicker({
  label,
  value,
  groups,
  onChange,
  scope,
  title,
  description,
  placeholder = "Choose an item",
  noneOption,
  triggerId,
  triggerClassName,
  disabled = false,
  loading = false,
  error,
  emptyMessage = "No matches.",
  createNewLabel = "Create new",
  onCreateNew,
}: EntityPickerProps) {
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

  const sections = useMemo<PickerSection[]>(() => {
    const next: PickerSection[] = [];

    if (
      noneOption &&
      !favoritesOnly &&
      (typeFilter === "all" ||
        !query.trim() ||
        noneOption.label.toLowerCase().includes(query.trim().toLowerCase()) ||
        noneOption.description
          ?.toLowerCase()
          .includes(query.trim().toLowerCase()))
    ) {
      next.push({
        id: "none",
        label: "",
        options: [
          {
            key: "none",
            value: noneOption.value,
            name: noneOption.label,
            description: noneOption.description,
            isNone: true,
          },
        ],
      });
    }

    if (!favoritesOnly) {
      // Pinned groups (inputs) sit above the collapsible task groups.
      for (const group of filteredGroups.filter(
        (candidate) => candidate.pinned,
      )) {
        next.push({
          id: `group:${group.id}`,
          label: group.label,
          description: group.description,
          options: group.items.map((item) =>
            itemOption(item, `group:${group.id}`),
          ),
          collapsible: group.collapsible,
          pinned: group.pinned,
        });
      }
    }

    if (favoriteItems.length > 0) {
      next.push({
        id: "favorites",
        label: "Favorites",
        options: favoriteItems.map((item) => itemOption(item, "favorites")),
      });
    }

    if (favoritesOnly) return next;

    if (recentItems.length > 0) {
      next.push({
        id: "recent",
        label: "Recent",
        options: recentItems.map((item) => itemOption(item, "recent")),
      });
    }

    for (const group of filteredGroups.filter((candidate) => !candidate.pinned)) {
      next.push({
        id: `group:${group.id}`,
        label: group.label,
        description: group.description,
        options: group.items.map((item) =>
          itemOption(item, `group:${group.id}`),
        ),
        collapsible: group.collapsible,
        pinned: group.pinned,
      });
    }

    return next;
  }, [
    noneOption,
    favoritesOnly,
    typeFilter,
    query,
    favoriteItems,
    recentItems,
    filteredGroups,
  ]);

  // Search and type filters temporarily expand every matching group so results
  // are never hidden behind a collapsed accordion.
  const filtersActive = query.trim().length > 0 || typeFilter !== "all";

  const sectionCollapsed = useCallback(
    (section: PickerSection) =>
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
    (option: PickerOption) => {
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

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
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

  const triggerText =
    currentNone && noneOption
      ? noneOption.label
      : currentItem
        ? currentItem.name
        : placeholder;
  const triggerMuted = !currentNone && !currentItem;
  const resolvedTitle = title ?? label;

  return (
    <>
      <Button
        type="button"
        id={triggerId}
        variant="outline"
        className={cn(
          "w-full justify-between gap-2 text-left font-normal",
          triggerClassName,
        )}
        onClick={() => setOpenState(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${triggerText}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {currentItem ? (
            <Badge
              variant="outline"
              className={cn(
                "shrink-0",
                currentItem.emphasized &&
                  "border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
              )}
            >
              {currentItem.typeLabel}
            </Badge>
          ) : null}
          <span
            className={cn(
              "truncate",
              triggerMuted && "text-muted-foreground",
              currentItem?.emphasized &&
                "font-semibold text-emerald-700 dark:text-emerald-300",
            )}
          >
            {triggerText}
          </span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </Button>

      <Dialog open={open} onOpenChange={setOpenState}>
        <DialogContent
          className="max-w-2xl gap-3"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
        >
          <DialogHeader>
            <DialogTitle id={titleId}>{resolvedTitle}</DialogTitle>
            {description ? (
              <DialogDescription id={descriptionId}>
                {description}
              </DialogDescription>
            ) : null}
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <label htmlFor={searchId} className="sr-only">
              Search {label.toLowerCase()}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id={searchId}
                role="combobox"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={
                  flatOptions.length > 0
                    ? `${baseId}-option-${activeIndex}`
                    : undefined
                }
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onSearchKeyDown}
                placeholder={`Search ${label.toLowerCase()}…`}
                className="pl-8"
                autoFocus
              />
            </div>

            {typeFilters.length > 0 ? (
              <div
                className="flex flex-wrap gap-1"
                role="group"
                aria-label="Filter by type"
              >
                {typeFilters.map((filter) => (
                  <Button
                    key={filter.value}
                    type="button"
                    size="xs"
                    variant={
                      typeFilter === filter.value ? "secondary" : "ghost"
                    }
                    aria-pressed={typeFilter === filter.value}
                    onClick={() => {
                      setTypeFilter(filter.value);
                      setActiveIndex(0);
                    }}
                  >
                    {filter.label}
                  </Button>
                ))}
              </div>
            ) : null}

            <Button
              type="button"
              size="xs"
              variant={favoritesOnly ? "secondary" : "ghost"}
              className="w-fit"
              aria-pressed={favoritesOnly}
              onClick={() => {
                setFavoritesOnly((current) => !current);
                setActiveIndex(0);
              }}
            >
              <Star className={cn(favoritesOnly && "fill-current")} />
              Favorites
            </Button>

            {error ? (
              <ErrorState
                title={`Could not load ${label.toLowerCase()}`}
                error={error}
              />
            ) : loading ? (
              <div className="flex items-center justify-center p-6">
                <Spinner />
              </div>
            ) : (
              <div className="max-h-[55vh] overflow-y-auto rounded-lg border">
                {flatOptions.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">
                    {favoritesOnly
                      ? "No favorites yet. Star an item to find it here later."
                      : emptyMessage}
                  </p>
                ) : (
                  <ul
                    id={listboxId}
                    role="listbox"
                    aria-label={resolvedTitle}
                    className="flex flex-col p-1"
                  >
                    {sections.map((section) => {
                      const collapsed = sectionCollapsed(section);
                      const headerId = `${baseId}-${section.id}-label`;

                      return (
                        <li
                          key={section.id}
                          role="presentation"
                          className="flex flex-col"
                        >
                          {section.label ? (
                            section.collapsible ? (
                              <button
                                type="button"
                                id={headerId}
                                aria-expanded={!collapsed}
                                onClick={() => toggleSection(section.id)}
                                className="flex w-full items-center gap-1.5 rounded-md px-2 pt-2 pb-1 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
                              >
                                <ChevronDown
                                  className={cn(
                                    "size-3.5 shrink-0 transition-transform",
                                    collapsed && "-rotate-90",
                                  )}
                                />
                                <span>{section.label}</span>
                                {section.description ? (
                                  <span className="truncate font-normal">
                                    {section.description}
                                  </span>
                                ) : null}
                                <span className="ml-auto shrink-0 font-normal">
                                  {section.options.length}
                                </span>
                              </button>
                            ) : (
                              <div
                                id={headerId}
                                className={cn(
                                  "flex items-center gap-1.5 px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground",
                                  section.pinned &&
                                    "text-emerald-700 dark:text-emerald-300",
                                )}
                              >
                                {section.pinned ? (
                                  <LogIn className="size-3.5 shrink-0 text-emerald-600" />
                                ) : null}
                                <span>{section.label}</span>
                                {section.description ? (
                                  <span className="font-normal">
                                    {section.description}
                                  </span>
                                ) : null}
                              </div>
                            )
                          ) : null}
                          {collapsed ? null : (
                            <ul
                              role="group"
                              aria-labelledby={
                                section.label ? headerId : undefined
                              }
                              className="flex flex-col"
                            >
                              {section.options.map((option) => {
                                const index = flatOptions.indexOf(option);
                                const isActive = index === activeIndex;
                                const isSelected = option.value === value;
                                const Icon = optionIcon(option);
                                const favorite =
                                  option.item != null &&
                                  prefs.isFavorite(option.item);

                                return (
                                  <li
                                    key={option.key}
                                    id={`${baseId}-option-${index}`}
                                    role="option"
                                    aria-selected={isSelected}
                                    ref={(element) => {
                                      if (element) {
                                        optionRefs.current.set(index, element);
                                      } else {
                                        optionRefs.current.delete(index);
                                      }
                                    }}
                                    onMouseMove={() => setActiveIndex(index)}
                                    onClick={() => selectOption(option)}
                                    className={cn(
                                      "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                                      isActive &&
                                        "bg-accent text-accent-foreground",
                                    )}
                                  >
                                    <Icon
                                      className={cn(
                                        "size-4 shrink-0",
                                        option.emphasized
                                          ? "text-emerald-600"
                                          : "text-muted-foreground",
                                      )}
                                    />
                                    <span className="flex min-w-0 flex-1 flex-col">
                                      <span className="flex min-w-0 items-center gap-2">
                                        <span
                                          className={cn(
                                            "truncate font-medium",
                                            option.emphasized &&
                                              "font-semibold text-emerald-700 dark:text-emerald-300",
                                          )}
                                        >
                                          {option.name}
                                        </span>
                                        {option.typeLabel ? (
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "shrink-0",
                                              option.emphasized &&
                                                "border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
                                            )}
                                          >
                                            {option.typeLabel}
                                          </Badge>
                                        ) : null}
                                      </span>
                                      {option.description ? (
                                        <span className="truncate text-xs text-muted-foreground">
                                          {option.description}
                                        </span>
                                      ) : null}
                                    </span>
                                    {isSelected ? (
                                      <Check className="size-4 shrink-0 text-primary" />
                                    ) : null}
                                    {option.item ? (
                                      <button
                                        type="button"
                                        tabIndex={0}
                                        aria-label={
                                          favorite
                                            ? `Remove ${option.name} from favorites`
                                            : `Add ${option.name} to favorites`
                                        }
                                        aria-pressed={favorite}
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          prefs.toggleFavorite(option.item!);
                                        }}
                                        onKeyDown={(event) =>
                                          event.stopPropagation()
                                        }
                                        className="rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                                      >
                                        <Star
                                          className={cn(
                                            "size-3.5",
                                            favorite &&
                                              "fill-current text-primary",
                                          )}
                                        />
                                      </button>
                                    ) : null}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {onCreateNew ? (
              <Button
                type="button"
                variant="outline"
                className="justify-start"
                onClick={() => {
                  setOpenState(false);
                  onCreateNew();
                }}
              >
                <Plus />
                {createNewLabel}
              </Button>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default EntityPicker;
