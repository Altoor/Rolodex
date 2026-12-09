import { describe, expect, it } from "vitest";
import { buildPickerSections } from "./picker-sections";
import type { PickerGroup, PickerItem } from "./picker-types";

const item = (
  value: string,
  name: string,
  overrides: Partial<PickerItem> = {},
): PickerItem => ({
  value,
  kind: "task",
  type: "tool",
  typeLabel: "Tool",
  name,
  ...overrides,
});

const group = (
  id: string,
  label: string,
  items: PickerItem[],
  overrides: Partial<PickerGroup> = {},
): PickerGroup => ({
  id,
  label,
  items,
  ...overrides,
});

const base = {
  favoritesOnly: false,
  typeFilter: "all",
  query: "",
  favoriteItems: [],
  recentItems: [],
  filteredGroups: [],
};

describe("buildPickerSections", () => {
  it("renders the none option before every other section", () => {
    const sections = buildPickerSections({
      ...base,
      noneOption: { value: "none", label: "No task" },
      filteredGroups: [group("tasks", "Tasks", [item("1", "One")])],
    });

    expect(sections.map((section) => section.id)).toEqual(["none", "group:tasks"]);
    expect(sections[0]?.options[0]?.isNone).toBe(true);
  });

  it("hides the none option when a non-type search does not match it", () => {
    const sections = buildPickerSections({
      ...base,
      typeFilter: "tool",
      query: "alpha",
      noneOption: { value: "none", label: "No task", description: "Skip" },
    });

    expect(sections).toEqual([]);
  });

  it("keeps pinned groups above favorites, recents, and normal groups", () => {
    const favorite = item("1", "Favorite");
    const recent = item("2", "Recent");
    const sections = buildPickerSections({
      ...base,
      favoriteItems: [favorite],
      recentItems: [recent],
      filteredGroups: [
        group("tasks", "Tasks", [item("3", "Other")], { collapsible: true }),
        group("inputs", "Inputs", [item("4", "Start")], { pinned: true }),
      ],
    });

    expect(sections.map((section) => section.id)).toEqual([
      "group:inputs",
      "favorites",
      "recent",
      "group:tasks",
    ]);
  });

  it("shows only favorites when the favorites filter is active", () => {
    const sections = buildPickerSections({
      ...base,
      favoritesOnly: true,
      noneOption: { value: "none", label: "No task" },
      favoriteItems: [item("1", "Favorite")],
      recentItems: [item("2", "Recent")],
      filteredGroups: [group("tasks", "Tasks", [item("3", "Other")])],
    });

    expect(sections.map((section) => section.id)).toEqual(["favorites"]);
    expect(sections[0]?.options.map((option) => option.value)).toEqual(["1"]);
  });

  it("prefixes option keys with their section so duplicates stay unique", () => {
    const shared = item("1", "Shared");
    const sections = buildPickerSections({
      ...base,
      favoriteItems: [shared],
      recentItems: [shared],
      filteredGroups: [group("tasks", "Tasks", [shared])],
    });

    expect(sections.map((section) => section.options[0]?.key)).toEqual([
      "favorites:task:1",
      "recent:task:1",
      "group:tasks:task:1",
    ]);
  });
});
