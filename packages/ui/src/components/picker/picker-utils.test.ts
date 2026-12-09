import { describe, expect, it } from "vitest";
import {
  buildDecisionPickerGroups,
  buildTaskPickerGroups,
  filterPickerGroups,
  pickerTypeFilters,
  subflowTaskIds,
} from "./picker-utils";

const tasks = [
  { id: 1, name: "Extract text", type: "tool" },
  { id: 2, name: "Decide next step", type: "decision" },
  { id: 3, name: "Write summary", type: "textPrompt" },
];

describe("buildTaskPickerGroups", () => {
  it("lists subflows first with their tasks underneath", () => {
    const groups = buildTaskPickerGroups(tasks, [
      {
        id: 10,
        name: "Email flow",
        key: "email-flow",
        version: 2,
        definition: { tasks: [{ id: 2 }, { id: 1 }] },
      },
    ]);

    expect(groups.map((group) => group.label)).toEqual([
      "Subflow: Email flow",
      "Tasks",
    ]);
    expect(groups[0]?.items.map((item) => item.value)).toEqual(["2", "1"]);
    expect(groups[0]?.description).toBe("key: email-flow · v2 · 2 tasks");
    expect(groups[1]?.items.map((item) => item.value)).toEqual(["3"]);
  });

  it("omits subflow tasks from the trailing tasks group", () => {
    const groups = buildTaskPickerGroups(tasks, [
      {
        id: 10,
        name: "All tasks",
        definition: { tasks: [{ id: 1 }, { id: 2 }, { id: 3 }] },
      },
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.items).toHaveLength(3);
  });

  it("parses JSON subflow definitions and skips missing tasks", () => {
    const groups = buildTaskPickerGroups(tasks, [
      {
        id: 11,
        name: "Imported",
        definition: JSON.stringify({ tasks: [{ id: 99 }, { id: 3 }] }),
      },
    ]);

    expect(subflowTaskIds(JSON.stringify({ tasks: [{ id: 3 }] }))).toEqual([3]);
    expect(groups[0]?.items.map((item) => item.value)).toEqual(["3"]);
  });

  it("returns no groups when nothing matches", () => {
    expect(buildTaskPickerGroups([], [])).toEqual([]);
  });

  it("pins input markers first and omits them from subflow groups", () => {
    const groups = buildTaskPickerGroups(
      [
        ...tasks,
        { id: 4, name: "Start here", type: "input" },
        { id: 5, name: "Subflow entry", type: "input" },
      ],
      [
        {
          id: 10,
          name: "Email flow",
          definition: { tasks: [{ id: 5 }, { id: 2 }] },
        },
      ],
    );

    expect(groups.map((group) => group.label)).toEqual([
      "Inputs",
      "Subflow: Email flow",
      "Tasks",
    ]);
    expect(groups[0]).toMatchObject({ pinned: true });
    expect(groups[0]?.items.map((item) => item.value)).toEqual(["4", "5"]);
    expect(groups[0]?.items.every((item) => item.emphasized)).toBe(true);
    expect(groups[0]?.items[1]?.description).toBe(
      "Start point in Email flow",
    );
    expect(groups[1]?.items.map((item) => item.value)).toEqual(["2"]);
    expect(groups[2]?.items.map((item) => item.value)).toEqual(["1", "3"]);
  });

  it("marks non-input groups collapsible", () => {
    const groups = buildTaskPickerGroups(tasks, [
      {
        id: 10,
        name: "Email flow",
        definition: { tasks: [{ id: 2 }] },
      },
    ]);

    expect(groups.every((group) => group.collapsible)).toBe(true);
  });
});

describe("filterPickerGroups", () => {
  const groups = buildTaskPickerGroups(tasks, [
    {
      id: 10,
      name: "Email flow",
      definition: { tasks: [{ id: 2 }, { id: 1 }] },
    },
  ]);

  it("filters by item name", () => {
    const filtered = filterPickerGroups(groups, "summary", "all");

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.label).toBe("Tasks");
    expect(filtered[0]?.items.map((item) => item.name)).toEqual([
      "Write summary",
    ]);
  });

  it("keeps every item when the group label matches", () => {
    const filtered = filterPickerGroups(groups, "email flow", "all");

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.items).toHaveLength(2);
  });

  it("filters by type", () => {
    const filtered = filterPickerGroups(groups, "", "decision");

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.items.map((item) => item.value)).toEqual(["2"]);
  });
});

describe("pickerTypeFilters", () => {
  it("returns deduplicated type filters and an all option", () => {
    const groups = buildTaskPickerGroups(tasks, []);

    expect(pickerTypeFilters(groups)).toEqual([
      { value: "all", label: "All types" },
      { value: "tool", label: "Tool" },
      { value: "decision", label: "Decision" },
      { value: "textPrompt", label: "Text prompt" },
    ]);
  });

  it("hides filters when there is only one type", () => {
    const groups = buildDecisionPickerGroups([
      {
        id: 1,
        name: "Pick one",
        type: "choice",
        instruction: "Pick the best option",
      },
    ]);

    expect(pickerTypeFilters(groups)).toEqual([]);
  });
});

describe("buildDecisionPickerGroups", () => {
  it("builds decision items with type labels and descriptions", () => {
    const groups = buildDecisionPickerGroups([
      {
        id: 7,
        name: "Route request",
        type: "noul",
        instruction: "Route the request to the right queue",
      },
    ]);

    expect(groups[0]?.label).toBe("Decisions");
    expect(groups[0]?.items[0]).toMatchObject({
      value: "7",
      kind: "decision",
      typeLabel: "Noul",
      name: "Route request",
      description: "Route the request to the right queue",
    });
  });
});
