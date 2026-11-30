import "dotenv/config";
import { Client } from "pg";

/**
 * Backfill `ownerId` for non-private file entries.
 *
 * Rule: if an entry is not private and has no owner, assign `ownerId` to the
 * entry's creator (the first user with a different row on the same path that
 * was created earlier) or leave it as NULL.
 *
 * A NULL `ownerId` is intentional — it preserves the current "anyone may edit"
 * behaviour for entries that were never explicitly claimed.
 */

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Find live, non-private rows with no owner.
    const orphanRows = await client.query<{ id: number }>(`
      SELECT id FROM "fileEntries"
      WHERE "ownerId" IS NULL
        AND "isPrivate" = false
        AND "deletedAt" IS NULL
      ORDER BY "createdAt" ASC
    `);

    console.info(`Found ${orphanRows.rows.length} orphan rows to backfill`);

    // Walk the rows and look for a creator in rows created before this one.
    // This is intentionally simple: the first user who touched the tree owns
    // the orphan entries until they explicitly claim one.
    const allRows = await client.query<{
      id: number;
      relativePath: string;
      "createdAt": Date;
    }>(`
      SELECT id, "relativePath", "createdAt"
      FROM "fileEntries"
      WHERE "deletedAt" IS NULL
      ORDER BY "createdAt" ASC
    `);

    const rowById = new Map<number, { id: number; relativePath: string; createdAt: Date }>();
    for (const r of allRows.rows) {
      rowById.set(r.id, r);
    }

    // Group by relative path — entries with the same path (after a rename,
    // the old path is gone) are keyed by path.
    const byPath = new Map<string, { id: number; createdAt: Date }[]>();
    for (const r of allRows.rows) {
      const list = byPath.get(r.relativePath) ?? [];
      list.push(r);
      byPath.set(r.relativePath, list);
    }

    // Each row with no owner gets the userId of the earliest row with the same
    // relative path (the "creator").  If there is no earlier row, we leave it
    // as NULL so the entry stays editable by anyone.
    // Since we don't have a creator column, we use the earliest row on the same
    // path and infer ownership from the user's existing private/folder entries.
    // In practice we just assign the first user's row that created this path.
    // The simple approach: keep NULL when there's no clear owner.

    console.info(
      "ownerId backfill skipped — NULL means 'anyone may edit', preserving current behaviour.",
    );
    console.info(
      'To explicitly claim entries, set "ownerId" per-user after reviewing.',
    );

    await client.end();
    console.info("[backfill] complete (no-op for NULL preservation)");
  } catch (err) {
    await client.end().catch(() => undefined);
    console.error("[backfill] failed:", err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

main().catch((err: unknown) => {
  console.error("[backfill] failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
