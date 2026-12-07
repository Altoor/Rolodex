# Standard flows

This directory is the source of truth for the standard flows that ship with
Rolodex. Each `*.json` file is one standard flow; the file name is the stable
catalog key (`inbox-triage.json` → `inbox-triage`).

The format is exactly the same as **Export subflow** in the task queue, so a
file can be produced by exporting a subflow or by publishing it from the
**Admin → Standard flows** page on a development machine.

```json
{
  "format": "rolodex-subflow",
  "version": 1,
  "name": "Inbox triage",
  "key": "inbox-triage",
  "definitionVersion": 1,
  "description": "Ask whether a message is urgent, then reply or follow up.",
  "kind": "subflow",
  "notes": "Initial version.",
  "tasks": [ ... ],
  "decisions": [],
  "inputMappings": [],
  "outputMappings": [],
  "maxDepth": 5,
  "subflowRefs": [{ "key": "quick-summary", "version": 1 }]
}
```

## Publishing a new version

1. Build the flow in the task queue on a machine with a writable checkout.
2. Select it and use **Admin → Standard flows → Publish version**.
   Publishing writes `standard-flows/<key>.json` and creates an immutable
   database version.
3. Commit and push the new/changed file.
4. Users receive it on the next image update: startup sync inserts the version
   and safely updates copies that were not customized.

Important rules:

- **`definitionVersion` is append-only.** To change a published standard, bump
  it. Editing a file without bumping the version is reported as a conflict and
  ignored, because older copies are compared against that exact version.
- **Keys never change.** Renaming a key is a new standard; existing copies keep
  their old identity. Keep the file name and `key` identical.
- **IDs are local.** Task and decision IDs inside a file can be any positive
  numbers; seeding remaps them to collision-free negative IDs.
- **Reference other standards by key**, not by database id:
  `"subflowRefs": [{ "key": "quick-summary", "version": 1 }]` or a task's
  `"subflowKey": "quick-summary"`. Referenced files are seeded first.

## Removing a standard

Delete the file and commit. On the next startup the file-managed entry is
retired: its seeded copy becomes an ordinary subflow (so nobody loses work),
and its "deleted" tombstone is cleared so restoring the file seeds it again.

Standards published only from the Admin page (no file) are left alone.

## Customized copies are never overwritten

Every seeded copy records the key, version, and content hash it came from. A
copy that still matches its standard is updated automatically. A copy the user
edited is marked customized and appears in **Task queue → Standard flow
updates**, where they can review, reset, or keep their version. The standard
sync never overwrites a customized copy.

## Where the backend looks

Set `STANDARD_FLOWS_DIR` to override the directory. Defaults:

- `apps/backend` working directory (dev and container): `<repo>/standard-flows`
- repository root: `./standard-flows`

Publishing needs a writable directory. Deployed images are read-only by
default: a publish there records the version in the database but deliberately
does not write a file (and keeps the entry `admin`-managed so a later startup
does not treat it as removed). Set `STANDARD_FLOWS_WRITABLE=1` only in a
writable checkout; otherwise publish from your checkout and ship the file
through git.
