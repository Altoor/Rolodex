# Review fixes + admin roles — implementation plan

This replaces the previous checklist. Every item below is implemented in this
working tree. Order matters: database and authorization first, then the file
access model, then deployment, then UI.

## 1. Database and admin role

- [x] Add `users.isAdmin` (boolean, not null, default false).
- [x] Make the first account an admin inside a transaction guarded by a
      Postgres advisory lock, so two concurrent sign-ups cannot both win.
- [x] Add an idempotent `ensure-schema` script for existing installations:
      adds `isAdmin`, the file privacy/root columns and indexes, the model
      default columns/FKs, seeds the earliest user as admin when no admin
      exists, and repairs legacy root invariants.
- [x] Replace the backend container's `drizzle-kit push --force` start command
      with `ensure-schema` (fresh databases still use push once, with no data
      to lose).
- [x] Add a guarded SQL migration file documenting the same additive changes.
- [x] Add `requireAdmin` and expose `isAdmin` on the current user.

## 2. Admin API + admin page

- [x] Add `adminUsers` query (admin only) and `setUserAdmin` mutation
      (admin only, refuses to remove the last admin).
- [x] Add a pure `canChangeAdminStatus` rule + unit tests.
- [x] Require admin for `updateAppSettings`.
- [x] Add a `AdminUser` GraphQL type and regenerate query types.
- [x] Add `/admin` page: list every user, show role, toggle admin status.
- [x] Show the Admin nav item only to admins; gate `/settings` edits to admins.
- [x] Add `isAdmin` to the auth context and `ME` query.

## 3. Private-folder access (P0)

- [x] Rewrite the access predicate to use the **nearest** private ancestor, so
      a private folder inside another user's private folder stays visible to
      its owner.
- [x] Mirror nearest-ancestor semantics in the in-memory helpers used by scan
      reports, subscriptions and hidden-path checks.
- [x] Add `subtreeHasForeignPrivateEntries`; refuse to privatize, move or delete
      a subtree that contains another user's private entries.
- [x] Require an explicit access scope on `getFileEntryById`,
      `getFileEntryByPath`, `listFileEntries` and `listFileEntryChildren`:
      `{ viewerId }` or `{ bypassAccess: true }` (audited system use only).
- [x] Make `softDeleteFileEntryTree` and `moveFileEntryTree` access-scoped so
      they can never rewrite hidden rows.
- [x] Enforce subtree guards in the GraphQL write service, `delete_file_entry`
      and `move_files`.
- [x] Update every existing call site (scripts, sync, tools) to pass a scope.

## 4. Scan/index ordering + warning leaks (P0)

- [x] Add `viewerId` to `syncFileTree`; filter the DB snapshot **and** the disk
      manifest before hashing, type detection, moves or apply.
- [x] Pass the viewer from `scan_files` and `indexFileTree`, keeping the
      post-filter as defence in depth.
- [x] Redact scan warnings that mention hidden/internal paths.
- [x] Add unit tests for nearest-ancestor visibility and warning redaction.

## 5. Root folder semantics (P1)

- [x] Make the root installation-wide: one public root folder, managed by
      admins. Setting root clears the previous root; private roots are
      rejected.
- [x] Repair legacy data in `ensure-schema` (clear private roots, keep one).
- [x] Update comments/UI copy so the behaviour is explicit.

## 6. Vision / OCR (P1)

- [x] Emit `visionModel` as a backwards-compatible alias for OCR-only runs.
- [x] Honour `VISION_EXECUTION=serial` during model preload (no concurrent
      loading of vision + OCR models).
- [x] Make `parseMaxImageEdge` treat a negative value as “disabled”, matching
      its documentation, and update/extend tests.
- [x] Add tests for result recording and serial model loading.

## 7. Deployment / runtime (P1)

- [x] Fix SSR API-origin hydration: derive the same origin from request
      headers on the server that the browser derives from `window.location`
      when `API_PUBLIC_ORIGIN` is unset.
- [x] Run tests, type-check and lint on pull requests in CI (not only on
      publish).

## 8. Atomic Design / SOLID refactors

- [x] Extract `FolderBadges` from `file-tree-view.tsx` into an atom.
- [x] Extract `ModelSelectField` and use it in app and user settings forms.
- [x] Extract a `CheckboxField` atom and use it in the file metadata editor.
- [x] Move app-settings data fetching/mutation into a container; keep
      `AppSettingsForm` presentational.
- [x] Keep all access decisions behind `access.ts` (one policy module), with
      write guards expressed as small composable checks.

## 9. Validation

- [x] `pnpm test`, `pnpm check-types`, `pnpm lint`.
- [x] Regenerate GraphQL types for `@repo/queries` and `apps/web`.
- [x] Rebuild `@repo/ui` dist used by the web app.
- [x] Smoke-check the backend `/health` endpoint and the generated schema.

## Notes

- GraphQL types were regenerated for `@repo/queries`. `apps/web` has no
  GraphQL documents of its own, so its codegen run has nothing to generate
  (this was already true before the change).
- Container startup uses `ensure-schema.ts` rather than drizzle snapshots:
  fresh databases get one `drizzle-kit push`, existing databases get only
  idempotent additive DDL. The guarded SQL migration is committed alongside it
  for reference.
- Validation run: `pnpm test` (213 passed), `pnpm check-types` (11/11),
  `pnpm lint` (8/8, pre-existing warnings only).

## Lazy database handle

CI has no `DATABASE_URL`, and importing `@repo/db` used to call `drizzle()`
eagerly, which made every test that transitively imports the schema fail.
The production handle is now created on first use.

- [x] Build the production Drizzle client lazily and throw a clear error when
      `DATABASE_URL` is missing.
- [x] Keep trial-scope routing and the write allowlist unchanged.
- [x] Add a regression test that importing the module does not need a URL.
- [x] Run `pnpm test` with `DATABASE_URL` unset (214 passed), plus
      `pnpm check-types` and `pnpm lint`.

## Admin self-demotion guard

An administrator must not be able to remove their own admin status; only
another administrator may do that.

- [x] Reject `setUserAdmin` when the caller is the target and `isAdmin` is
      false, with a clear error.
- [x] Encode the rule in `canChangeAdminStatus` so future callers inherit it.
- [x] Disable the "Remove admin" button on the signed-in user's row and explain
      why in the table copy.
- [x] Add unit coverage for self-demotion alongside the last-admin rule.
- [x] Run `pnpm test` (215 passed), `pnpm check-types`, and `pnpm lint`.
