/**
 * What the one-time baseline script should do for a given database.
 *
 * - `skip-existing`: a `drizzle.__drizzle_migrations` table is already there,
 *   so the migrator is already in charge (idempotent re-runs).
 * - `skip-fresh`: the database has no application schema yet. Leave it alone;
 *   the migrator must create the schema and apply every migration.
 * - `baseline`: the application schema exists but predates Drizzle (created by
 *   `drizzle-kit push` or the retired `ensure-schema.ts`). Record the baseline
 *   migration as applied so the migrator starts from the next version.
 */
export type BaselineAction = "skip-existing" | "skip-fresh" | "baseline";

export function decideBaselineAction(input: {
  migrationsTableExists: boolean;
  appSchemaExists: boolean;
}): BaselineAction {
  if (input.migrationsTableExists) return "skip-existing";
  if (!input.appSchemaExists) return "skip-fresh";
  return "baseline";
}
