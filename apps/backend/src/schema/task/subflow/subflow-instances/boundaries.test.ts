import { describe, expect, it } from "vitest";
import {
  pickInboundEntryTarget,
  planEntryRetarget,
  retargetSwitchConfig,
} from "./boundaries";
import type { InstanceRow } from "./types";

function definition(entryTaskId: number | undefined, taskIds: number[]) {
  return {
    format: "rolodex-tasks",
    version: 1,
    ...(entryTaskId != null ? { entryTaskId } : {}),
    tasks: taskIds.map((id) => ({ id, name: `Task ${id}`, type: "tool" })),
    decisions: [],
  };
}

function instance(entryTaskId: number): Pick<InstanceRow, "entryTaskId"> {
  return { entryTaskId };
}

describe("pickInboundEntryTarget", () => {
  it("uses the template entry for an inline subflow", () => {
    expect(pickInboundEntryTarget(349, [])).toBe(349);
  });

  it("uses the placement boundary when a subflow is placed", () => {
    expect(pickInboundEntryTarget(349, [instance(900)])).toBe(900);
  });

  it("leaves multiple placements alone", () => {
    expect(pickInboundEntryTarget(349, [instance(900), instance(901)])).toBe(
      null,
    );
  });

  it("returns null when the template has no entry", () => {
    expect(pickInboundEntryTarget(null, [])).toBeNull();
  });
});

describe("planEntryRetarget", () => {
  it("rewires parent links from every member to the moved entry", () => {
    // Regression: the todo subflow moved its input from "Determine Todo
    // Management Intent" (27) to "Filter Tool State" (349). Parent decision
    // branches still pointed at 27 and skipped the filter.
    const previous = definition(27, [27, 349]);
    const next = definition(349, [27, 349]);

    expect(planEntryRetarget(previous, next, [])).toEqual({
      sourceTaskIds: [27, 349],
      entryTaskId: 349,
    });
  });

  it("routes a placed subflow through its stable boundary", () => {
    const previous = definition(27, [27, 349]);
    const next = definition(349, [27, 349]);

    expect(planEntryRetarget(previous, next, [instance(900)])).toEqual({
      sourceTaskIds: [27, 349],
      entryTaskId: 900,
    });
  });

  it("does not touch ambiguous multi-placement wiring", () => {
    const previous = definition(27, [27, 349]);
    const next = definition(349, [27, 349]);

    expect(
      planEntryRetarget(previous, next, [instance(900), instance(901)]),
    ).toBeNull();
  });

  it("skips initial materialization", () => {
    expect(planEntryRetarget(undefined, definition(349, [349]), [])).toBeNull();
  });

  it("skips definitions without tasks or an entry", () => {
    expect(
      planEntryRetarget(definition(27, [27]), definition(undefined, []), []),
    ).toBeNull();
  });
});

describe("retargetSwitchConfig", () => {
  it("moves cases and the default target into the new entry", () => {
    const config = {
      cases: [
        { value: "a", nextTaskId: 27 },
        { value: "b", nextTaskId: 40 },
      ],
      defaultTaskId: 27,
    };

    expect(retargetSwitchConfig(config, [27], 349)).toEqual({
      cases: [
        { value: "a", nextTaskId: 349 },
        { value: "b", nextTaskId: 40 },
      ],
      defaultTaskId: 349,
    });
  });

  it("returns null when no target points into the subflow", () => {
    expect(
      retargetSwitchConfig(
        { cases: [{ value: "a", nextTaskId: 40 }], defaultTaskId: null },
        [27],
        349,
      ),
    ).toBeNull();
  });

  it("ignores malformed configs", () => {
    expect(retargetSwitchConfig(null, [27], 349)).toBeNull();
    expect(retargetSwitchConfig([], [27], 349)).toBeNull();
    expect(retargetSwitchConfig("nope", [27], 349)).toBeNull();
  });
});
