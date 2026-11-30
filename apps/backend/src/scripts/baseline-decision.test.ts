import { describe, expect, it } from "vitest";
import { decideBaselineAction } from "./baseline-decision";

describe("decideBaselineAction", () => {
  it("skips when the migrations table already exists", () => {
    expect(
      decideBaselineAction({
        migrationsTableExists: true,
        appSchemaExists: true,
      }),
    ).toBe("skip-existing");
    expect(
      decideBaselineAction({
        migrationsTableExists: true,
        appSchemaExists: false,
      }),
    ).toBe("skip-existing");
  });

  it("leaves a fresh database to the migrator", () => {
    // Regression: treating a fresh database as "existing" recorded the baseline
    // as applied without creating any tables, so the app started on an empty DB.
    expect(
      decideBaselineAction({
        migrationsTableExists: false,
        appSchemaExists: false,
      }),
    ).toBe("skip-fresh");
  });

  it("baselines a pre-Drizzle database that already has the app schema", () => {
    expect(
      decideBaselineAction({
        migrationsTableExists: false,
        appSchemaExists: true,
      }),
    ).toBe("baseline");
  });
});
