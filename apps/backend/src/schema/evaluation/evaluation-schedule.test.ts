import { describe, expect, it } from "vitest";
import { computeAutoRunNextAt } from "./evaluation-service";

// Local wall-clock date: the scheduler stores server-local hours.
const base = new Date(2026, 11, 11, 12, 30, 45);

describe("computeAutoRunNextAt", () => {
  it("returns null when auto-run is disabled", () => {
    expect(
      computeAutoRunNextAt({
        enabled: false,
        frequency: "daily",
        hour: 3,
        weekday: 1,
        from: base,
      }),
    ).toBeNull();
  });

  it("schedules the next top of the hour for hourly auto-run", () => {
    const next = computeAutoRunNextAt({
      enabled: true,
      frequency: "hourly",
      hour: 3,
      weekday: 1,
      from: base,
    });
    expect(next?.getHours()).toBe(13);
    expect(next?.getMinutes()).toBe(0);
    expect(next?.getDate()).toBe(11);
  });

  it("schedules later today when the daily hour is still ahead", () => {
    const next = computeAutoRunNextAt({
      enabled: true,
      frequency: "daily",
      hour: 18,
      weekday: 1,
      from: base,
    });
    expect(next?.getHours()).toBe(18);
    expect(next?.getDate()).toBe(11);
  });

  it("schedules tomorrow when the daily hour has passed", () => {
    const next = computeAutoRunNextAt({
      enabled: true,
      frequency: "daily",
      hour: 3,
      weekday: 1,
      from: base,
    });
    expect(next?.getHours()).toBe(3);
    expect(next?.getDate()).toBe(12);
  });

  it("schedules the next matching weekday", () => {
    // 2026-12-11 is a Friday. Ask for Monday at 03:00.
    const next = computeAutoRunNextAt({
      enabled: true,
      frequency: "weekly",
      hour: 3,
      weekday: 1,
      from: base,
    });
    expect(next?.getDay()).toBe(1);
    expect(next?.getHours()).toBe(3);
    expect(next?.getDate()).toBe(14);
  });
});
