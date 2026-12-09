# PR #31 fix plan — `feature/subflow-instances`

Branch: `feature/subflow-instances` (PR #31 → `main`)
Source: consolidated review (backend, data/migrations, UI, tests/CI/security).

Rules for this pass:

- Preserve existing public import paths and GraphQL contracts.
- Every schema change gets a generated Drizzle migration.
- Run `pnpm check-types`, targeted tests, and `pnpm --filter backend exec drizzle-kit generate` before committing.
- Mark items `[x]` only after the code compiles and the relevant test exists/passes.

---

## Blockers

- [x] **B1. Multi-exit routing ignores the actual source handle.**
      `queue/subflow-boundary.ts` (`exitTaskFor`), `processors/decision-step.ts`,
      `answer-user-decision.ts`, `processors/tool-step.ts`.
      Handle ids now flow from every call site (`String(result.id)`, `udo:<id>`,
      `switch:case:<id>` / `switch:default`, `true`/`false`, `fallback`). A supplied
      handle never falls back to `matches[0]`; only legacy choices without a handle
      keep the old single-target behaviour. Covered by
      `apps/backend/src/queue/subflow-boundary.test.ts`.

- [x] **B2. Positional seeded ids break existing instances after a standard update.**
      `standardFlow/content.ts`, `standardFlow/materialize.ts`, `standardFlow/sync.ts`,
      `standardFlow/review.ts`, `subflow/subflow-instance-service.ts`.
      Catalog materialization now derives seeded ids from the stable source task id
      (`seededTaskIdForSource`) instead of the array position, so reordering or
      inserting tasks keeps existing ids. Every definition update (sync, reset,
      template update) calls `reconcileSubflowInstances`, which realigns
      `entryTemplateTaskId`, `exits[].sourceTaskId`, creates/removes exit boundary
      rows, and fails in-flight queued steps that pointed at removed ids or exits.

- [x] **B3. `switch` targets are not remapped during materialization.**
      `standardFlow/content.ts` reuses `remapSwitchConfig` for every task
      `toolConfig`. Covered by `content.test.ts`.

- [x] **B4. Export/import/publish drop entry/exit metadata.**
      `subflow-transfer/types.ts`, `export-import.ts`, `standardFlow/publish.ts`.
      `entryTaskId`, `entryName`, and `exits` are in the file format, emitted on
      export, remapped on import, and carried into the definition (and therefore
      the content hash).

- [x] **B5. Task picker opens empty with no expandable headers.**
      `picker/organisms/picker-results.tsx`: empty state now keys off whether any
      section has options, so collapsed groups still render their headers.

- [x] **B6. Foreach fork lineage is dropped at boundary/input hops.**
      `queue/processor.ts` adds `...inheritedForkFields(row)` to entry, exit, and
      input `enqueueStep` calls.

## Major

- [x] **M1. Boundary cleanup and integrity gaps.**
      `clearBoundaryReferences` now clears `switch` JSON targets; `deleteTask`
      rejects boundary rows; FKs added for `tasks.subflowInstanceId` and
      `queuedTasks.subflowInstanceId` (cascade) with migration pre-cleanup.

- [x] **M2. Destructive subflow paths are not transactional.**
      `deleteSubflow`, `dissolveSubflow`, `resetSubflowToStandard`, `forkSubflow`,
      `deleteSubflowInstance`, and `deleteInstancesForTemplate` now share
      transaction-scoped executors.

- [x] **M3. Reset orphans user-added positive member tasks.**
      `deleteOrphanedPositiveTasks` removes positive member rows in the old
      definition that the standard no longer contains, including inbound links.

- [x] **M4. `createSubflow` skips membership validation and queue scope leaks.**
      Create now validates task links like update; `resolveNextTarget` treats a
      successor that is not a template member as a parent-flow target (through the
      matching exit) instead of executing it in instance scope.

- [x] **M5. Container publish is lost on restart and then retired.**
      `standardFlowsWritable()` defaults to read-only in production. A publish that
      cannot write a file keeps `managedBy: "admin"` so startup does not retire it.

- [x] **M6. `applyToUsers: false` is defeated by the file write.**
      The file write now only happens when applying to users.

- [x] **M7. UI unplaced subflows render self-loop edges.**
      `subflowInstanceGraph.ts` skips member-to-member edges in the legacy branch.

- [x] **M8. UI every edge became non-reconnectable.**
      Only edges actually re-pointed to a boundary/instance lose `reconnectable`.

- [x] **M9. UI placing an instance drops legacy edges.**
      Backend retargets inbound parent links to the new entry boundary on placement;
      the UI re-attaches remaining legacy inbound/outbound edges to the (unique)
      placement instead of dropping them.

## Medium

- [x] **D1. Standard lifecycle actions are not admin-gated.**
      `syncStandardFlows`, reset, keep, restore, and seeded-standard delete/dissolve
      require an administrator.

- [x] **D2. Global suppression tombstone cascades on user deletion.**
      `standardFlowSuppressions.ownerId` is nullable with `ON DELETE SET NULL`.

- [x] **D3. Subflow import does not remap `switch` config.**
      Import remaps switch targets, result links, and option result links for both
      the task rows and the stored definition.

- [x] **D4. Startup races queue processing against standard sync.**
      `server.ts` settles stale runs and syncs standards before `triggerQueue()`.

- [x] **D5. Publish can throw after the version committed.**
      A failed post-commit apply is returned as `syncError` instead of throwing.

- [x] **D6. Test/CI gaps.**
      Added routing tests, stable-id/switch materialization tests, entry/exit file
      tests, and a test that parses every committed `standard-flows/*.json`.
      `ensureStandardCatalog` collects malformed-file conflicts per entry instead of
      aborting the whole sync. DB-backed integration tests remain blocked by the
      fact that CI has no Postgres service; the pure routing/reconciliation logic is
      covered instead.

- [x] **D7. UI fires the global sync on every Task Queue mount.**
      Removed the mount-time sync mutation; seeding is an admin/startup concern.

## Minor / nits

- [x] **N1. Input rename input drags the node / Escape commits.**
      Added `nodrag nopan` and a cancel flag.

- [x] **N2. Instance “Remove” has no confirmation.**
      Added a confirm prompt that explains the shared subflow is kept.

- [x] **N3. “Add subflow” menu can overflow the viewport.**
      Added `max-h-[80vh] overflow-y-auto`.

- [x] **N4. Add-subflow failures are swallowed and double-clicks duplicate.**
      Handler is awaited, guards against concurrent placement, and surfaces errors
      and progress in the transfer status line.

- [x] **N5. Export/import icons are swapped.**
      Export uses the download icon; import uses the upload icon.

- [x] **N6. Index nits.**
      Added `standardFlowVersions.publishedBy` and
      `standardFlowSuppressions.ownerId` indexes; dropped the redundant
      `standard_flow_versions_flow_idx`.

- [x] **N7. `deleteSubflow` is now destructive for existing API clients.**
      Documented the delete vs. dissolve contracts in `README.md`.

- [x] **N8. Fallback decisions report `branch: "none"` when an exit continues.**
      Branch is computed after exit resolution.

- [x] **N9. Task-level `subflowKey` does not persist to task rows.**
      Verified this is intentional: `subflowKey`/`subflowVersion` are definition
      metadata used by the catalog resolver. Task edits preserve them because
      `refreshTemplateDefinitionForTask` merges the row snapshot over the existing
      definition entry. No task column is needed; the README already describes the
      field as a definition reference.

---

## Verification

- [x] `pnpm check-types`
- [x] `pnpm test` — 57 files / 340 tests passed
- [x] `pnpm --filter backend exec tsc --noEmit`
- [x] `pnpm --filter @repo/ui exec tsc --noEmit`
- [x] `drizzle-kit generate` produces no drift (`20261207085116_little_havok`)
- [ ] `git diff --check` (run before commit)
