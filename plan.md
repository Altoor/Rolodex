# Rolodex plan

## Upcoming updates

### Adopt Drizzle migrations and retire `ensure-schema.ts`

**Why:** `apps/backend/src/scripts/ensure-schema.ts` is load-bearing today, but it
is a hand-maintained duplicate of `packages/db/src/schema.ts`. A forgotten entry
breaks existing installations while fresh databases, tests, and CI still pass.
Container startup should apply ordered, versioned migrations instead of a
hardcoded list of additive DDL.

**Current state:**

- `start:docker` runs `ensure-schema.ts` before `server.ts`.
- Empty databases get a one-time `drizzle-kit push --force`; existing databases
  get hardcoded additive DDL plus data repairs.
- `apps/backend/drizzle/` has per-folder `migration.sql` + `snapshot.json`, but
  there is no `meta/_journal.json`, and the dev database has no
  `__drizzle_migrations` table. Drizzle migrations have never been the mechanism.
- `"migrate"` in `apps/backend/package.json` currently points at
  `ensure-schema.ts`, not at Drizzle.
- `server.ts` still says `/health` implies `drizzle-kit push` finished.

**Plan:**

- [ ] Back up a representative pre-upgrade database before changing anything.
- [ ] Confirm the `_journal.json` + `meta/<n>_snapshot.json` layout that
      drizzle-kit `1.0.0-rc.5` expects, and normalize `apps/backend/drizzle/`
      to it (or squash the history into a single baseline, see below).
- [ ] Choose the baseline strategy:
  - **Recommended:** squash the pre-adoption schema into one baseline migration
    generated from `packages/db/src/schema.ts`, because `push` was the source of
    truth and replaying 39 historical folders is noise.
  - Alternative: restore the journal for the existing folders and mark all of
    them applied on existing databases.
- [ ] Add a one-time baseline script for existing installations that creates
      `__drizzle_migrations` and records the baseline as applied, using the
      same hash/timestamp format Drizzle writes. Fresh databases skip this.
- [ ] Move the data repairs currently in `ensure-schema.ts` into an idempotent
      migration: seed the earliest user as admin when none exists, clear
      `isRoot` on private folders, and keep only one live root.
- [ ] Switch startup to migrations:
  - `drizzle-kit migrate` in `start:docker`, or
  - a small `src/scripts/migrate.ts` using the `drizzle-orm` migrator so the
    runtime image does not need the `drizzle-kit` CLI.
- [ ] Delete `ensure-schema.ts`, point `"migrate"` at the new runner, and fix
      the stale `/health` comment in `server.ts`.
- [ ] Add a CI check that `packages/db/src/schema.ts` and the committed
      migrations agree (for example, `drizzle-kit generate` produces no diff).
- [ ] Update `README.md` and `plan.md` to describe migrations, the one-time
      baseline, and the backup step.

**Acceptance criteria:**

- [ ] A fresh empty database reaches the full schema through migrations only.
- [ ] A database created by the current `ensure-schema` path is baselined once,
      then `migrate` is a no-op on the next start.
- [ ] Restarting the container twice applies nothing the second time.
- [ ] Upgrading from the previous release applies only the new migrations and
      preserves all data.
- [ ] No `drizzle-kit push` runs during normal container startup.
- [ ] CI fails when a schema change is committed without a migration.

**Risks:**

- Seeding `__drizzle_migrations` must match Drizzle's hash/timestamp format, or
  the baseline will run again against an existing database.
- A database that skipped several releases may drift from the baseline; run a
  final additive alignment before baselining.
- The runtime image must include the migration SQL and journal; check the
  Dockerfile when the folder layout changes.
- Keep the Docker Compose `init.sql` (pgvector) concern separate from
  migrations.

### Simplify navigation and page structure

- [ ] Keep only `/` (landing), `/todos`, `/files`, `/settings`, and `/user` in
      the top navigation.
- [ ] Add an **Advanced** area with sub-tabs for Decisions, Task queue, Tools,
      Models, API, and Admin (Admin stays admin-only).
- [ ] Update `packages/ui/src/components/headerMenu/headerMenu.tsx` and add
      sub-tab navigation; keep deep links and active state working.
- [ ] Give every page consistent headers, loading/empty/error states, and remove
      duplicated controls.

### Clean up the Tools and Task queue pages

- [ ] Tools: group and search/filter by category, replace the card grid with a
      list + detail view, and add a test panel.
- [ ] Task queue: separate the canvas, inspector, and run controls; add search
      and filtering; keep the canvas usable on smaller screens.
- [ ] Decide which parts of both pages move under Advanced.

### Flow encapsulation (subflows)

- [ ] Define a reusable subflow model: stable key, name, version, input/output
      mapping, and explicit entry/exit points.
- [ ] Allow selecting tasks on the canvas and encapsulating them into a
      subflow, with expand/collapse as a single node.
- [ ] Allow using a subflow as one node in other flows, including nesting with a
      depth limit.
- [ ] Preserve task state and toolState across boundaries through explicit
      input/output mappings.
- [ ] Validate cycles, missing mappings, and version mismatches with clear
      errors.
- [ ] Define clone and import/export semantics for subflows.

### Standard flow seeding and auto-update

- [ ] Seed a catalog of standard flows/subflows with stable keys and versions.
- [ ] On update, add new standard flows and new versions without touching
      user-created flows.
- [ ] Track provenance and customization per flow (`sourceKey`,
      `sourceVersion`, and a customized flag or content hash).
- [ ] Never overwrite a customized flow; offer "review changes", "reset to
      standard", or "keep mine".
- [ ] Provide an admin/publish path for creating new standard versions.
- [ ] Define how seeded flows reference encapsulated subflow versions.

### Prompt and flow refinement (RAGAS-style evaluation)

- [ ] Add an offline evaluation harness for prompts, decisions, and complete
      flows (RAGAS or equivalent).
- [ ] Support golden datasets/fixtures with expected outputs or assertions.
- [ ] Compute and store per-version scores (accuracy, faithfulness, context
      precision/recall, and custom decision metrics).
- [ ] Run evaluations on demand or in CI and compare a candidate version with
      the current standard.
- [ ] Feed results into publishing new standard flow versions; keep the runtime
      path unaffected.

### Reusable picker modal for tasks, flows, and decisions

- [ ] Build one searchable picker modal with type, name, description,
      recent/favorites, and "create new".
- [ ] Replace task dropdowns in `switchTargetSelect`, `branchTaskSelect`,
      `taskFlowToolbar`, `userDecisionSection`, and the default-task selector.
- [ ] After encapsulation, list flows/subflows first and tasks underneath them.
- [ ] Use the same modal for the decision page/selector instead of the current
      list/dropdown combination.
- [ ] Keep keyboard navigation and accessible labels.

### Choice option defaults

- [ ] When an option is added to a choice decision, automatically create the
      matching result branch on the referencing choice task.
- [ ] Default the new branch to `probabilityThreshold = 0.8` and
      `confidenceThreshold = 0.4`; leave existing branches unchanged.
- [ ] Confirm whether this applies to every task that references the decision
      or only the task currently being edited, implement one rule, and document
      it.
- [ ] Add tests for the automatic branch creation and defaults.

### Suggested order

1. Navigation and page cleanup.
2. Flow encapsulation.
3. Picker modal and decision selector.
4. Standard flow seeding and versioning.
5. Evaluation harness.
6. Choice option defaults (independent; can ship at any point).
