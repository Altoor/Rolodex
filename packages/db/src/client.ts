import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { relations } from "./relations";

/** A database handle with the application schema attached. */
export type AppDatabase = NodePgDatabase<typeof relations>;

let productionClient: AppDatabase | undefined;

/**
 * Builds the production handle on first use. Importing `@repo/db` must not
 * require `DATABASE_URL`: unit tests and code generation import the schema
 * without a database, and the drizzle driver throws when the URL is missing.
 */
function production(): AppDatabase {
  if (productionClient) return productionClient;

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Configure it before using the database.",
    );
  }

  productionClient = drizzle(url, { relations });
  return productionClient;
}

/**
 * The shared database handle. Resolution is lazy so importing the schema does
 * not require a connection string.
 */
export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, property) {
    const active = production();
    const value = Reflect.get(active, property, active);
    return typeof value === "function" ? value.bind(active) : value;
  },
}) as AppDatabase;
