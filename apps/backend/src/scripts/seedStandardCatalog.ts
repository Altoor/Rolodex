import "dotenv/config";
import { ensureStandardCatalog } from "../schema/task/standardFlow/service";

/**
 * Seeds the built-in standard-flow catalog and its versions. The app does this
 * at startup too; the evaluation CLI and nightly job run it explicitly so flow
 * datasets have something to score.
 */
async function main(): Promise<void> {
  await ensureStandardCatalog();
  console.info("[eval] standard flow catalog seeded");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
