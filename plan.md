# Rolodex plan

## Upcoming updates

---

## Feature status legend

| Status       | Meaning                                                              |
| ------------ | -------------------------------------------------------------------- |
| `🔵 Ready`   | No blockers; safe to start. Branch exists.                            |
| `🟡 Doing`   | Agent is actively working on this branch.                             |
| `🟢 Done`    | Branch built and pushed to origin. Ready for PR to target branch.     |
| `🔴 Blocked` | Waiting on another feature to complete.                              |

## Dependency graph (simplified)

```
Batch 1 (independent):
  ┌─ drizzle-migrations ─────────────────────────────────────────┐
  │  navigations ──► tools-task-queue-cleanup                     │
  ├─ flow-encapsulation ─┬─► picker-modal ──► standard-flow-seeding ─┐
  │                       └─► evaluation-harness                     │
  ├─ choice-option-defaults                                           │
  └─ read-only-files ───────────────────────────────────────────────► file-multi-select

Batch 2 (depends on Batch 1):
  tools-task-queue-cleanup  (on top of navigation)
  picker-modal              (on top of flow-encapsulation)
  file-multi-select         (on top of read-only-files)

Batch 3 (depends on Batch 2):
  standard-flow-seeding     (on top of picker-modal + flow-encapsulation)
  evaluation-harness        (on top of standard-flow-seeding)
```

---

## Drizzle migration reconciliation — done

`feature/drizzle-migrations` merged as PR #13, but the committed folder kept a
`meta/_journal.json`. drizzle-kit 1.0-rc5 rejects that layout ("migrations
folder format is outdated") and drizzle-orm 1.0-rc5's migrator throws whenever
the journal exists. `fix/drizzle-folder-format` removes it and updates the CI
schema check. **Merge that fix first.**

Every feature branch was then rebased onto the fix and its `ensure-schema.ts` /
hand-written SQL removed; real migrations were generated with
`drizzle-kit generate`:

| Branch | Migration |
| --- | --- |
| `feature/flow-encapsulation` | `20261130135807_powerful_matthew_murdock` — `subflows` |
| `feature/standard-flow-seeding` | `20261130135942_thin_scorpion` — standard flow catalog |
| `feature/evaluation-harness` | `20261130140058_omniscient_thing` — eval tables |
| `feature/read-only-files` | `20261130140150_rainy_jack_flag` — `fileEntries.isReadOnly` |
| `picker-modal`, `file-multi-select`, `choice-option-defaults`, `tools-task-queue-cleanup`, `user-directory-context` | no schema change |

Verified by applying each chain to a fresh Postgres 18 + pgvector: all
migrations apply, expected tables/columns exist, `drizzle-kit generate` reports
no drift afterward. Type checks and tests pass on the reconciled branches
(280 / 267 / 244 / 229 / 215 tests).

---

### 1. Adopt Drizzle migrations and retire `ensure-schema.ts`

**Status:** `🟢 Done` — branch: `feature/drizzle-migrations` — merged PR to main: (pending)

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
      migration: seed the earliest user as admin when none exists, migrate the
      legacy global `isRoot` folder into each user's `rootFolderId`, and clear
      roots that point at deleted folders.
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

---

### 2. Simplify navigation and page structure

**Status:** `🟢 Done` — branch: `feature/navigation` — merged PR to main: (pending)

- [ ] Keep only `/` (landing), `/todos`, `/files`, `/settings`, and `/user` in
      the top navigation.
- [ ] Add an **Advanced** area with sub-tabs for Decisions, Task queue, Tools,
      Models, API, and Admin (Admin stays admin-only).
- [ ] Update `packages/ui/src/components/headerMenu/headerMenu.tsx` and add
      sub-tab navigation; keep deep links and active state working.
- [ ] Give every page consistent headers, loading/empty/error states, and remove
      duplicated controls.

---

### 3. Clean up the Tools and Task queue pages

**Status:** `🟢 Done` — branch: `feature/tools-task-queue-cleanup` — merge into `feature/navigation` first
**Depends on:** `feature/navigation` (merge into navigation branch)

- [ ] Tools: group and search/filter by category, replace the card grid with a
      list + detail view, and add a test panel.
- [ ] Task queue: separate the canvas, inspector, and run controls; add search
      and filtering; keep the canvas usable on smaller screens.
- [ ] Decide which parts of both pages move under Advanced.

---

### 4. Flow encapsulation (subflows)

**Status:** `🟢 Done` — branch: `feature/flow-encapsulation` — merged PR to main: (pending)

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

---

### 5. Standard flow seeding and auto-update

**Status:** `🟢 Done` — branch: `feature/standard-flow-seeding` — synced with main's shared subflow library
**Depends on:** `feature/flow-encapsulation` + `feature/picker-modal` + main's shared subflow library

**Merge note:** main made subflows a shared library (globally unique keys,
anyone can edit). Seeding now creates exactly one shared copy per standard
flow, suppressions are global, and review/reset/keep act on the library copy.
`ownerId` records the seeding account for attribution only.

- [x] Seed a catalog of standard flows/subflows with stable keys and versions.
      Built-in entries live in `standardFlow/catalog.ts`; publishing writes
      immutable rows to `standardFlows` / `standardFlowVersions`.
- [x] On update, add new standard flows and new versions without touching
      manually created flows. Startup, sign-up, and the `syncStandardFlows`
      mutation run the same idempotent, add-only sync.
- [x] Track provenance and customization per library copy (`sourceKey`,
      `sourceVersion`, `sourceContentHash`, `customized`, `dismissedVersion`).
      Content hashes use canonical JSON and ignore the local key.
- [x] Never overwrite a customized library copy; offer "review changes",
      "reset to standard", or "keep mine". Customized copies are skipped by
      auto-sync and surfaced in the task queue banner.
- [x] Provide an admin/publish path for creating new standard versions.
      Admins can publish raw definitions or publish one of their subflows and
      optionally apply safe updates to the shared library copy.
- [x] Define how seeded flows reference encapsulated subflow versions. Standard
      definitions use `subflowRefs: [{ key, version }]` and task-level
      `subflowKey` / `subflowVersion`; materialization resolves those to the
      shared library copy and records the resolved id/version. Task ids in a
      seeded definition are remapped to a negative, copy-scoped range so they
      never collide with real tasks. Deleted seeded flows leave a suppression
      tombstone and can be restored explicitly.

---

### 5a. Reusable subflow instances

**Status:** `🟢 Done` — branch: `feature/subflow-instances` — merge into `feature/standard-flow-files` first
**Depends on:** `feature/standard-flow-files` (stacked)

- [x] Materialize each seeded standard's definition into real `tasks` rows using
      its deterministic negative id block, so tasks can run and render.
- [x] Add `subflowInstances`, per-instance boundary task rows, and
      `queuedTasks.subflowInstanceId`; entry/exit boundary rows carry the run
      into and out of the shared template.
- [x] Allow multiple placements of the same template anywhere on the main flow.
      All placements share the template's task rows, so editing the template
      updates every instance immediately.
- [x] Add "Add subflow" to the task-queue canvas right-click menu, listing the
      shared subflow library and every published standard (restoring a deleted
      library copy when it is placed again).
- [x] Deleting a placement removes only that instance; the shared template and
      its other placements are untouched. The subflow editor keeps a separate
      Dissolve action that returns member tasks to the parent flow.
- [x] Fork a standard from its editor with "Create new subflow", producing an
      independent copy with its own negative task id block that never
      propagates to existing instances.
- [x] Hide template and boundary rows from task pickers, and keep customized
      copies untouched when the standard sync runs.
- [x] Add tests for instance placement, shared editing, forking, and the
      parent/instance edge mapping.

---

### 5b. Entry input markers

**Status:** `🟢 Done` — branch: `feature/subflow-instances` — stacked on 5a

- [x] Add an `input` task type (database enum + GraphQL enum) that acts as an
      entry-only start marker: one outgoing link, no incoming handle.
- [x] Add "Add input" to the pane context menu on the main flow and inside the
      subflow editor. Input nodes use the emerald Enter-node styling and are
      renamable inline.
- [x] Keep the virtual subflow Enter boundary as the canonical entry; input
      markers are additional named start points and never become the computed
      entry or exit task.
- [x] Resolve a run started from an input to the linked task before queueing, so
      the marker itself is never executed. Chain inputs safely and reject empty
      or cyclic links.
- [x] Pin every main-flow and subflow input at the top of the shared task
      picker, emphasize its name/type, and collapse all other subflow/task
      groups into accordions. Search and type filters expand matching groups.
- [x] Exclude input markers from branch, switch, user-decision, and assisted
      target pickers because they cannot receive an edge.
- [x] Add tests for picker grouping and for entry/exit detection with input
      markers present.

---

### 5c. Backend service splits

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Split the 1,165-line `standardFlow/service.ts` into focused modules:
      `catalog-store`, `materialize`, `sync`, `review`, and `publish`.
- [x] Keep `service.ts` as a stable public barrel so GraphQL resolvers and other
      backend imports do not change.
- [x] Split the 701-line `subflow/template-tasks.ts` into a `template-tasks/`
      module: `definitions`, `materialize`, `delete`, and `task-sync`.
- [x] Keep a `template-tasks/index.ts` barrel so existing `./template-tasks`
      imports continue to resolve unchanged.
- [x] Split the 899-line `packages/db/src/schema.ts` into a `schema/` folder
      grouped by domain (`users`, `todos`, `files`, `tasks`, `runs`, `api`,
      `standard-flows`, `models`, `settings`, `user-settings`), with an
      `index.ts` barrel that preserves the full export surface.
- [x] Preserve existing behavior; type checks, lint, and the full test suite
      pass after all moves.

---

### 5d. Shared picker atomic split

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Split the 769-line `picker/entityPicker.tsx` into atomic levels:
      `picker-sections` (pure model), `useEntityPicker` (interaction state),
      `atoms/picker-option-icon`, molecules for trigger/search/filters/headers/
      rows, and `organisms/picker-results` plus `organisms/picker-dialog`.
- [x] Keep `entityPicker.tsx` as the container and stable entry point; the
      trigger and dialog are presentational and receive data/events only.
- [x] Cover section ordering (none/pinned/favorites/recent/groups) with unit
      tests; all existing picker behavior is preserved.

---

### 5e. Standard-flow updates split

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Split the 333-line `standard-flow-updates.tsx` into a 66-line container,
      `useStandardFlowUpdates` (query/mutations/actions), the updates card and
      row, and the review dialog plus its content view.
- [x] Move update filtering into a pure `pendingStandardFlowUpdates` helper and
      cover its review/version filtering with unit tests.
- [x] Keep `StandardFlowUpdates` as the stable export consumed by the task
      queue page; behavior and UI are unchanged.

---

### 5f. Subflow state hook split

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Split the 453-line `taskFlow/hooks/useSubflowState.ts` into a 55-line
      composition hook plus `useSubflowData`, `useSubflowTemplateActions`, and
      `useSubflowInstanceActions`.
- [x] Move pure membership logic to `services/subflowMembership` and the
      new-subflow draft builder to `services/subflowDraft`, with unit tests.
- [x] Move `buildSubflowNodes` to `services/subflowNodes`; the canvas now
      imports it directly. Behavior is unchanged.

---

### 5g. Task-flow actions hook split

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Split the 414-line `taskFlow/hooks/useTaskFlowActions.ts` into a 60-line
      composition hook plus shared mutations, the relationship writer, task CRUD
      actions, edge actions, and the insert-on-edge action.
- [x] Move the created-task → subflow-member snapshot mapping into
      `services/taskSnapshot` and cover it with unit tests.
- [x] Keep every callback name, confirmation prompt, mutation variable, and
      cache update unchanged.

---

### 5h. Subflow graph split

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Split the 555-line `taskFlow/services/subflowGraph.ts` into focused
      modules for node ids, definition boundaries, collapsed edges, template
      placements, and the editing boundary nodes/edges.
- [x] Keep `subflowGraph.ts` as a stable barrel so every existing import path
      and export stays valid.
- [x] Move `buildTaskToSubflowMap` next to the other task↔subflow membership
      helpers; all existing graph tests continue to pass unchanged.

---

### 5i. Task-flow container split

**Status:** `🟢 Done` — branch: `refactor/standard-flow-service` — merge into `feature/subflow-instances` first

- [x] Reduce the 1152-line `taskFlow/taskFlow.tsx` to a 427-line container
      that composes hooks and the existing canvas/toolbar organisms.
- [x] Extract the derived graph model into `services/taskFlowModel` plus
      `useTaskFlowModel` (visible tasks, layout, choices, subflow resolvers),
      with unit tests for filtering, root selection, and subflow targets.
- [x] Extract canvas node stores and edge flattening into
      `useTaskFlowNodeSets`, definition editing into
      `useSubflowDefinitionActions`, context-menu actions into
      `useTaskFlowContextActions`, and canvas interactions plus clipboard
      shortcuts into `useTaskFlowCanvasEvents`.
- [x] Add the presentational `TaskFlowTransferStatus` molecule for
      export/paste/error notices.

---

### 6. Prompt and flow refinement (RAGAS-style evaluation)

**Status:** `🟢 Done` — branch: `feature/evaluation-harness` — merge into `feature/standard-flow-seeding` first

**Decisions (approved):**

- **Hybrid TS-first:** build the harness in TypeScript with a pluggable metric
  provider. Implement RAGAS-style metrics natively; keep an optional adapter for
  official (Python) RAGAS later. RAGAS is the conceptual spec, not a runtime dep.
- **Dedicated judge model:** require a separate, stronger Ollama judge model,
  configurable, independent of the generation model.
- **Runs:** on demand (CLI/UI) plus optional nightly CI; not a required PR gate.
- **v1 metrics:** correctness (exact match / factual) for prompts and decisions,
  plus agent metrics (tool-call accuracy, tool-call F1, goal accuracy) for flows.
  RAG retrieval metrics (faithfulness, context precision/recall) deferred.

- [ ] Add an offline evaluation harness for prompts, decisions, and complete
      flows (RAGAS or equivalent).
- [ ] Support golden datasets/fixtures with expected outputs or assertions.
- [ ] Compute and store per-version scores (accuracy, faithfulness, context
      precision/recall, and custom decision metrics).
- [ ] Run evaluations on demand or in CI and compare a candidate version with
      the current standard.
- [ ] Feed results into publishing new standard flow versions; keep the runtime
      path unaffected.

---

### 7. Reusable picker modal for tasks, flows, and decisions

**Status:** `🟢 Done` — branch: `feature/picker-modal` — merge into `feature/flow-encapsulation` first
**Depends on:** `feature/flow-encapsulation` (merge into flow-encapsulation branch)

- [ ] Build one searchable picker modal with type, name, description,
      recent/favorites, and "create new".
- [ ] Replace task dropdowns in `switchTargetSelect`, `branchTaskSelect`,
      `taskFlowToolbar`, `userDecisionSection`, and the default-task selector.
- [ ] After encapsulation, list flows/subflows first and tasks underneath them.
- [ ] Use the same modal for the decision page/selector instead of the current
      list/dropdown combination.
- [ ] Keep keyboard navigation and accessible labels.

---

### 8. Choice option defaults

**Status:** `🟢 Done` — branch: `feature/choice-option-defaults` — merged PR to main: (pending)

- [ ] When an option is added to a choice decision, automatically create the
      matching result branch on the referencing choice task.
- [ ] Default the new branch to `probabilityThreshold = 0.8` and
      `confidenceThreshold = 0.4`; leave existing branches unchanged.
- [ ] Confirm whether this applies to every task that references the decision
      or only the task currently being edited, implement one rule, and document
      it.
- [ ] Add tests for the automatic branch creation and defaults.

---

### 9. Read-only files and folders

**Status:** `🟢 Done` — branch: `feature/read-only-files` — merged PR to main: (pending)

**Goal:** let an owner mark a file or folder read-only, alongside the existing
private flag. Other users can still see the entry and read it, but cannot
rename, move, delete, overwrite its contents, upload into it, or change its
metadata. The owner keeps write access and can clear the lock. Private keeps its
current meaning: only the owner can see it at all.

**Current state:**

- `fileEntries` has `isPrivate`, but no read-only flag; `userSettings` already
  stores each user's personal `rootFolderId`.
- `ownerId` is only populated for private folders
  (`ownerId: isPrivate ? input.userId : null`); public entries have
  `ownerId = null`, so there is no record of who created them.
- `updateFileEntryForApi`, `deleteFileEntryForApi`, and `writeFileTextForApi`
  only check visibility (`requireLiveEntry`) and foreign private subtrees. Any
  signed-in user who can see a public entry can rename, move, delete, or
  overwrite it today.
- The assistant file tools (`createFile`, `createFolder`, `moveFiles`,
  `deleteFileEntry`, `updateFileMetadata`, and other writable file tools) use the
  same two checks, so a GraphQL-only fix would leave the tools able to bypass it.
- The UI `FileEntry` type and `FolderBadges` know `private` and `root` only.

**Plan:**

- [ ] Add `isReadOnly boolean not null default false` to `fileEntries` in
      `packages/db/src/schema.ts`, with an `ensure-schema` entry now and a real
      migration once Drizzle migrations are adopted.
- [ ] Decide how ownership is recorded for non-private entries. Recommended:
      always set `ownerId` on create (or add a separate `createdById` so
      `ownerId` keeps its privacy meaning) and backfill existing rows. Until
      then, decide whether `ownerId IS NULL` means "anyone may edit" (preserves
      today's behaviour) or "only admins may edit" (safer), and document it.
- [ ] Define inheritance: a read-only folder locks its whole subtree for
      non-owners, using the same path-based ancestor lookup as privacy. Mirror
      the privacy rule: the nearest ancestor decides, so a writable folder nested
      inside a read-only tree stays writable.
- [ ] Support the flag on both files and folders. Roots are per user, so decide
      whether a non-owner may lock another user's root folder and how that
      interacts with the owner's personal search scope.
- [ ] Add a pure `canWriteFileEntry` rule (viewer, owner, own flag, nearest
      ancestor lock, admin) next to the existing access rules, and unit test
      owner, non-owner, admin, null-owner, file, and inherited-folder cases.
- [ ] Enforce the rule in every write path:
  - backend: `updateFileEntryForApi` (rename, move, description, privacy, root,
    read-only), `deleteFileEntryForApi`, `writeFileTextForApi`, and
    create/upload into a locked folder.
  - tools: `createFile`, `createFolder`, `moveFiles`, `deleteFileEntry`,
    `updateFileMetadata`, and any other file tool that writes.
- [ ] Return a clear `FORBIDDEN` / tool error, for example
      `"<path>" is read-only; only its owner can change it`.
- [ ] Expose `readOnly` on the GraphQL `FileEntry`, add it to the
      `FileEntryFields` fragment, extend the UI `FileEntry` type, and pass it
      through create/update mutations.
- [ ] Add the toggle to the file metadata editor next to private/root, visible
      to the owner only.
- [ ] Show a lock badge for read-only entries and disable/hide rename, move,
      delete, overwrite, upload-here, and privacy/root/read-only controls for
      non-owners, with a tooltip explaining who can unlock it.
- [ ] Keep private and read-only independent: private read-only is visible only
      to the owner and writable only by the owner; public read-only is visible
      to everyone and writable only by the owner.
- [ ] Add tests for private read-only, public read-only, descendants of a
      read-only folder, owner bypass, admin behaviour, moving/renaming a locked
      subtree, and the tool write paths.
- [ ] Update `README.md`, `plan.md`, and the Files page copy.

**Open questions:**

- The request says read-only applies "for me, as well as all" but also that the
  owner still can. Default to a shared lock with owner bypass. If an owner-side
  voluntary lock is also wanted, model it separately (`lockedForOwner`) rather
  than overloading the same flag.
- Should admins override read-only? Privacy currently has no admin override, so
  default to no override unless explicitly requested.
- Nearest locked ancestor governs, matching privacy. Confirm that a writable
  folder inside a read-only parent should remain writable by its owner.

**Acceptance criteria:**

- [ ] A non-owner can see a public read-only file/folder and its contents, but
      every mutating action is rejected by the API and by the assistant tools.
- [ ] The owner can still rename, move, delete, overwrite, and clear read-only.
- [ ] Renaming or moving a locked subtree preserves the locks on its descendants.
- [ ] No write path bypasses the rule (GraphQL, uploads, tools, sync/indexing).
- [ ] Existing public entries keep working under the chosen null-owner policy.

---

### 10. File tree multi-select and drag-and-drop move

**Status:** `🟢 Done` — branch: `feature/file-multi-select` — merge into `feature/read-only-files` first
**Depends on:** `feature/read-only-files` (merge into read-only-files branch)

**Goal:** let a user select a range of files/folders with Shift+click and move
the selected entries into another folder (or the files-tree root) by dragging
and dropping them.

**Current state:**

- `useFileSelection` stores a single `selectedId`; preview, metadata editing,
  delete, create-target, and the task runner all assume one `selectedEntry`.
- `FileTreeView` and the shared `FileTree` component pass only a single
  `selectedValue`; rows are buttons with plain click handlers.
- Tree entries are not draggable. Drop handlers only accept external uploads
  (`onDropFiles`) and set `dropEffect = "copy"`, so internal moves and file
  uploads currently share one path.
- Moving one entry already works through `updateFileEntry(parentId)` in the UI
  and the `moveFiles` tool, but there is no batch move API or multi-entry flow.

**Plan:**

- [ ] Replace `selectedId` with an anchor id plus a selected-id set. Keep a
      derived `selectedEntry` for single-entry consumers; expose `selectedIds`,
      `selectedEntries`, and `primaryEntry` (the anchor or last focused entry).
- [ ] Flatten the visible tree in display order, respecting collapsed folders,
      and implement selection semantics:
  - plain click: select only that entry and set the anchor;
  - Shift+click: select the range from the anchor to the clicked entry;
  - Cmd/Ctrl+click: toggle one entry without moving the anchor.
- [ ] Keep selection stable across live refreshes and remove ids that disappear;
      update the anchor when its entry is deleted.
- [ ] Mark the tree `aria-multiselectable`, set `aria-selected` on every row,
      and keep selection separate from expand/collapse. Add a keyboard path for
      range selection and moving so drag/drop is not the only option.
- [ ] Define the multi-selection UI:
  - show "N selected" in the preview/metadata panel;
  - allow metadata editing only when exactly one entry is selected;
  - enable bulk delete and bulk move, and disable or explain actions that only
    support a single entry;
  - make the create-target folder unambiguous when folders are selected.
- [ ] Make tree rows draggable outside the metadata editor. Store the selected
      ids in a custom `dataTransfer` type and use a move cursor. Distinguish
      internal moves from external uploads by data type, and keep uploads as
      copies.
- [ ] Allow dropping on a folder row and on the files-tree root, with the
      existing drop-target highlight. Clear the highlight on leave, drop, or
      drag end.
- [ ] Validate every internal drop before calling the API:
  - the target is not one of the selected entries;
  - the target is not inside a selected folder;
  - no destination contains a name collision;
  - the viewer can write to both source and destination, respecting private,
    per-user root, and read-only rules;
  - no-op moves (same parent) are skipped.
- [ ] Add a batch move path, either a new GraphQL mutation or a defined
      sequential `updateFileEntry` strategy, with consistent error reporting and
      one refetch. Keep the assistant `moveFiles` behaviour aligned.
- [ ] Preserve expansion and selection after a move, and show which entries
      succeeded when a batch partially fails.
- [ ] Add tests for anchor/range selection, Ctrl/Cmd toggling, collapsed
      folders, drag payloads, invalid self/descendant drops, root drops, name
      collisions, partial failures, permissions, and keyboard operation.
- [ ] Update the Files page help text and `README.md`.

**Open questions:**

- Should Shift+click ranges include only visible rows (recommended) or also
  collapsed descendants of an expanded folder?
- Should Cmd/Ctrl+click be supported in addition to the requested Shift+click?
  Recommended for additive selection.
- Should dropping onto a file row upload into its parent, do nothing, or be
  rejected? Recommend rejecting with a clear target highlight.
- Should a bulk move be atomic on the server, or best-effort per entry with a
  report? Recommend best-effort with an explicit summary, because filesystem
  moves are not transactional.

**Acceptance criteria:**

- [ ] Shift+click selects a contiguous range of visible files/folders, and
      plain click returns to a single selection.
- [ ] Dragging one or more selected entries onto a folder or the tree root moves
      them and refreshes the tree.
- [ ] Invalid moves (self, descendant, collision, forbidden, read-only) are
      rejected without changing the tree.
- [ ] External file uploads still work and are never mistaken for internal
      moves.
- [ ] Single-entry preview, editing, delete, and task-runner flows are
      unchanged.
- [ ] Selection and drag/drop are usable without a mouse.

---

### 11. Prompt awareness of users and todo assignment

**Status:** `🟢 Done` — branch: `feature/user-directory-context` — merged PR to main: (pending)

**Goal:** let the `prompt` tool include a compact directory of the other
accounts (id and display name, no emails) so a model can resolve a name from the
task state and assign work. Example: the state "remind Maria to pick up the
trash" should produce a todo whose `actorId` is Maria's, while the caller stays
the author.

**Current state:**

- The `prompt` tool supports `system`, `includeCurrentTime`/`timeZone`,
  `useToolState`, and `fields`, but has no account context.
- `create_todo` always sets both `authorId` and `actorId` to `context.userId`; it
  has no actor input.
- The GraphQL `users` query already returns `SimpleUser { id name }` to any
  signed-in account, so id and name are not new data exposure. Emails are only
  exposed through `me` and the admin queries.
- The GraphQL `createTodo` mutation accepts `actor_id`, and `updateTodo` can
  reassign it. The tools do not expose either behaviour.
- `todos.actorId` is the assignee; visibility is author-or-actor.

**Plan:**

- [ ] Add a `user-directory` service to `@repo/tools` that returns
      `{ id, name }[]` sorted deterministically, plus `resolveUserByName`
      (trimmed, case-insensitive, unique match) and `resolveUserRef` accepting
      either an id or a name.
- [ ] Add `formatUserDirectoryContext` / `withUserDirectory` next to
      `withCurrentTime`. Emit a clearly delimited "Known users" block with
      `id: name` lines, the caller's own identity, and an instruction to use
      only the listed ids. Escape newlines and control characters, and treat
      names as data rather than instructions.
- [ ] Add `includeUsers: boolean` to the prompt definition and tool, default
      `false`. When enabled, append the directory to the system prompt; allow it
      to combine with `includeCurrentTime`. Keep it opt-in to avoid token cost
      and accidental exposure.
- [ ] Include the caller as "You are <name>, id <id>" so "remind me" and
      "assign to me" resolve correctly. Never include emails, admin flags, or
      password material.
- [ ] Add optional `actorId` and `actorName` inputs to `create_todo`, defaulting
      to the caller. `authorId` always stays the caller. Validate ids exist and
      resolve names uniquely; fail clearly on unknown or ambiguous names instead
      of silently falling back to self.
- [ ] Consider the same actor inputs on `update_todo` so an existing todo can be
      reassigned, matching the GraphQL `updateTodo` mutation.
- [ ] Return actor id and name in the tool output. `toToolTodo` currently returns
      only `actorId`; add the name if assignees are shown in the UI.
- [ ] Document and seed a standard-flow example: state → prompt with
      `includeUsers: true` and a `fields.actorId` output → `create_todo` with
      `actorId: "{{actorId}}"`. Document the `actorName` alternative for models
      that return names.
- [ ] Update the prompt hints (`promptFieldsHint.tsx`, `toolTaskHints.ts`) and
      the README/plan docs with the new option.
- [ ] Add tests:
  - directory formatting: ordering, caller identity, newline escaping, no email,
    empty list, and duplicate names.
  - prompt tool: `includeUsers` on and off, alone and combined with
    `includeCurrentTime`.
  - `create_todo`: default self, explicit actor id, name resolution, unknown or
    ambiguous name, and that the author cannot be spoofed.
  - an end-to-end flow test for "remind Maria..." assigning Maria.
- [ ] Keep the directory bounded: cap the list with an explicit truncation note,
      and fall back to a dedicated `find_user` tool if installations grow large.
- [ ] Query the directory only when `includeUsers` is enabled.

**Open questions:**

- Should the directory include every account or only accounts the caller may
  assign? GraphQL already lists every account and accepts any actor id, so
  default to every account; confirm.
- Display names are not unique. For duplicates, require an id or ask for
  clarification rather than guessing.
- Should exposing the full directory be opt-in per prompt (recommended) or a
  global setting?
- Should assigning a todo notify the actor? Out of scope here unless wanted.

**Acceptance criteria:**

- [ ] With `includeUsers: true`, a prompt receives id and name for every account
      (or the configured subset) plus the caller's identity, with no emails.
- [ ] Without the flag, prompts are unchanged.
- [ ] A flow can create a todo whose `actorId` is Maria's while the author is the
      caller.
- [ ] Unknown or ambiguous names produce a clear error and never silently assign
      to the caller.
- [ ] Existing tools and flows are unaffected.

---

## Stack

- **Monorepo**: pnpm workspaces + Turborepo
- **Frontend**: Next.js 16, React 19, Apollo Client (GraphQL), Tailwind CSS 4
- **Backend**: Node.js, graphql-yoga, Pothos (GraphQL schema builder), drizzle-orm
- **Database**: PostgreSQL + pgvector
- **Testing**: Vitest
