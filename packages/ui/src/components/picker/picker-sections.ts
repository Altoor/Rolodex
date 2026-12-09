import type { PickerGroup, PickerItem, PickerNoneOption } from "./picker-types";

/** One rendered choice, with favorites/recent/none provenance attached. */
export interface PickerOption {
  key: string;
  value: string;
  name: string;
  description?: string;
  typeLabel?: string;
  item?: PickerItem;
  isNone?: boolean;
  emphasized?: boolean;
}

/** A group of choices under a shared heading. */
export interface PickerSection {
  id: string;
  label: string;
  description?: string;
  options: PickerOption[];
  collapsible?: boolean;
  pinned?: boolean;
}

export interface BuildPickerSectionsInput {
  noneOption?: PickerNoneOption;
  favoritesOnly: boolean;
  typeFilter: string;
  query: string;
  favoriteItems: PickerItem[];
  recentItems: PickerItem[];
  filteredGroups: PickerGroup[];
}

const itemOption = (item: PickerItem, prefix: string): PickerOption => ({
  key: `${prefix}:${item.kind}:${item.value}`,
  value: item.value,
  name: item.name,
  description: item.description,
  typeLabel: item.typeLabel,
  item,
  emphasized: item.emphasized,
});

const groupSection = (group: PickerGroup): PickerSection => ({
  id: `group:${group.id}`,
  label: group.label,
  description: group.description,
  options: group.items.map((item) => itemOption(item, `group:${group.id}`)),
  collapsible: group.collapsible,
  pinned: group.pinned,
});

const noneMatches = (
  noneOption: PickerNoneOption,
  query: string,
  typeFilter: string,
) => {
  if (typeFilter === "all" || !query.trim()) return true;

  const normalized = query.trim().toLowerCase();
  return [noneOption.label, noneOption.description].some((value) =>
    value?.toLowerCase().includes(normalized),
  );
};

/**
 * Turns the picker's filtered data into the exact section/option model the
 * dialog renders. Kept pure so favorites, recents, pinned groups, and the
 * "none" choice can be tested without a DOM.
 */
export function buildPickerSections({
  noneOption,
  favoritesOnly,
  typeFilter,
  query,
  favoriteItems,
  recentItems,
  filteredGroups,
}: BuildPickerSectionsInput): PickerSection[] {
  const next: PickerSection[] = [];

  if (
    noneOption &&
    !favoritesOnly &&
    noneMatches(noneOption, query, typeFilter)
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
    for (const group of filteredGroups.filter((candidate) => candidate.pinned)) {
      next.push(groupSection(group));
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
    next.push(groupSection(group));
  }

  return next;
}
