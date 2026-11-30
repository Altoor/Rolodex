# @repo/tools

Owns every executable task tool plus its shared model, condition and utility
helpers.

## Layout

- `src/model/` — tool-facing types (`Tool`, `ToolDefinition`, `ToolExecution`,
  `ToolRunContext`, tool state and input errors).
- `src/utils/` — general helpers: JSON parsing, tool input readers, tool-state
  application, path lookup, value comparison, numbers and dates.
- `src/conditions/` — the `where` expression language used by `if` and
  `filter_tool_state`.
- `src/tools/<tool>/` — one folder per tool. Tools receive a `ToolRunContext`
  and return a `ToolExecution`; they do not touch the queue directly.
- `src/registry/` — the single composition point that lists tools and looks
  them up by key.

## Adding a tool

1. Create `src/tools/<key>/` with the tool implementation.
2. Define a `ToolDefinition` (`key`, `name`, `description`, `category`,
   `inputMode`, `inputSchema`, `outputDescription`, optional `outputTypes`,
   optional `exampleConfig`).
3. Return a `ToolExecution` with `output`, `summary`, and any state changes
   (`toolStateAppend`, `toolState`, `nextState`, `clearToolState`,
   `appendOutput`, `foreach`, `branch`, model overrides).
4. Register the tool in `src/registry/registry.ts`.

## Prompt structured fields

The `prompt` tool normally returns `{ text, thinking, model }` and appends
`{ text }` to the next step's toolState. Add a `fields` object to request named
values instead:

```json
{
  "prompt": "Return a folder name and description for a folder of tax documents.",
  "fields": {
    "name": {
      "type": "string",
      "description": "Short folder name. No slashes."
    },
    "description": { "type": "string", "description": "One or two sentences." }
  }
}
```

Supported types are `string`, `number`, `boolean`, `object`, `array`, and
`enum` (use `values` for the allowed enum values). Every field is required
unless it sets `"required": false`. The tool builds a JSON schema, passes it to
Ollama as `format`, validates the response, and appends the parsed fields
alongside `text`. Because the fields are top-level toolState entries, later
tasks can use `name`, `description`, and so on directly.

`onInvalid` controls a response that cannot be parsed or validated:

- `"fail"` (default) throws an error containing the raw model output.
- `"text"` keeps the raw answer in `text` and omits structured fields.

`fields` and the raw `format` escape hatch cannot be combined.

## Current date and time

Models do not know the actual current date, so relative wording such as
"tomorrow" or "before Saturday" has nothing to resolve against. Set
`includeCurrentTime` to append the current time to the system prompt, and use
`timeZone` to pick an IANA zone (it defaults to the server's zone):

```json
{
  "includeCurrentTime": true,
  "timeZone": "Europe/Copenhagen",
  "fields": {
    "doByDate": {
      "type": "string",
      "description": "Absolute ISO 8601 deadline, for example 2026-11-27T23:59:59+01:00"
    }
  }
}
```

The injected block includes the ISO timestamp, weekday, zone and a reminder to
resolve relative dates against it.

## Known users and assigning todos

To let a model assign work to another account, set `includeUsers: true`. The
prompt receives a delimited directory of every account as `id: display name`,
plus a line naming the caller, for example `You are Alice, id 1.` Emails, admin
flags, and password material are never included. The option is opt-in and
combines with `includeCurrentTime`.

```json
{
  "prompt": "Assign the following request to the right person:\n\n{{state}}",
  "includeUsers": true,
  "fields": {
    "name": { "type": "string" },
    "actorId": {
      "type": "number",
      "description": "Id of the assigned user from the known-users directory."
    }
  }
}
```

Then pass the id to `create_todo`:

```json
{
  "name": "{{name}}",
  "actorId": "{{actorId}}"
}
```

`create_todo` always makes the caller the author; only the assignee changes.
`actorName` is an alternative when the model returns a name:

```json
{ "name": "{{name}}", "actorName": "{{actorName}}" }
```

Names are matched case-insensitively after trimming. An unknown or ambiguous
name fails with a clear error instead of silently assigning the caller, so
prefer `actorId` when display names repeat. `update_todo` accepts the same
`actorId`/`actorName` inputs for reassignment, and only the author may use them.
The returned todo includes both `actorId` and `actorName`.

The prompt directory is capped at 100 accounts and notes when more exist; actor
resolution still checks every account. If installations grow well beyond that,
a dedicated `find_user` tool is the intended follow-up rather than expanding
the prompt block.

## Tool config templates

Every tool config string supports `{{path}}` placeholders that resolve against
earlier toolState, including strings nested inside objects and arrays. Use them
to embed a file's contents or another tool's output:

```json
{
  "prompt": "Summarise this file in one short sentence:\n\n{{content}}",
  "fields": {
    "description": { "type": "string" }
  }
}
```

For example, after `read_plaintext_file` the next task sees `{{content}}` and
`{{file.name}}`. A missing path fails with a clear error instead of sending the
literal placeholder. A value that is exactly one placeholder keeps the native
type from toolState, so `"{{folder.id}}"` resolves to a number and
`"{{matched}}"` to a boolean; placeholders mixed with other text still resolve
to strings. Templates are resolved after the normal config, state and toolState
merge, so a composed config value wins over the fields it reads:

```json
{ "description": "{{description}}\n\n{{ocr}}" }
```

That makes deterministic concatenation work without an extra model call. To
append the whole toolState instead, set
`"useToolState": true`.

## Wiring prompt output to todo tools

`create_todo` and `update_todo` no longer call a model. They read explicit
`name`, `description`, `doByDate` (or the aliases `date` / `dueDate`), and
`done` values from toolConfig and earlier toolState.

### Creating a todo

The easiest wiring is to give the prompt task fields with the same names and
leave the create-todo config empty:

```json
{
  "prompt": "Create a todo for: review the tax documents before Friday.",
  "fields": {
    "name": { "type": "string" },
    "description": { "type": "string" },
    "doByDate": {
      "type": "string",
      "description": "ISO 8601 timestamp, e.g. 2026-11-20T17:00:00+01:00. Empty when there is no due date."
    },
    "done": { "type": "boolean", "required": false }
  }
}
```

Then connect the prompt task to a `create_todo` task with an empty config:

```json
{}
```

Why this works: the prompt appends `{ text, name, description, doByDate, done }`
to toolState, and `create_todo` merges those top-level keys into its input. If
the prompt omits `done`, add `{ "done": false }` to the create-todo config.

### Updating a todo

`update_todo` is partial: only provided fields change. Keep the selector in its
config, or place a `find_todo` task before it so the todo id is already in
toolState:

```json
{ "id": 42 }
```

Then a prompt task with matching fields can supply the update values:

```json
{
  "prompt": "Summarise the current todo and mark it done if the work is finished.",
  "fields": {
    "description": { "type": "string" },
    "doByDate": {
      "type": "string",
      "description": "ISO 8601 timestamp. Empty when there is no due date."
    },
    "done": { "type": "boolean", "required": false }
  }
}
```

Only `description`, `doByDate`, and `done` change in this example. If the prompt
also publishes `name`, `update_todo` will rename the todo. To clear a
description or due date, publish an empty string.

If you prefer different prompt field names, either rename them in the prompt
`fields` object or use one of the accepted date aliases. A prompt created with
`onInvalid: "text"` can still fall back to raw text, but then the create/update
fields will be missing and `create_todo` will fail with a clear validation error.

### Invalid dates are ignored

Models sometimes return values like `"next friday"` or `"2026-13-45"`. Those no
longer fail the task:

- `create_todo` stores `doByDate: null`.
- `update_todo` keeps the existing due date (the field is treated as omitted).
- The tool output includes a `warnings` array and the backend logs the same
  message. Long values are truncated in the message.

Empty strings and `"none"` still mean "no due date"; ISO 8601 date-times with a
time-of-day are still parsed normally. If an `update_todo` call supplies only an
invalid date, it returns the todo unchanged with a warning instead of failing.

## File tools

File and folder tools share one lookup layer. They accept an explicit `id` or
`path`, and also resolve an id from earlier toolState keys `entry`, `file`,
`files`, `folder`, or `folders`. This means a foreach child can pass
`{ entry }` or `{ file }` straight to the next task.

Available tools: `find_file`, `find_files`, `find_folder`, `find_folders`,
`scan_files`, `create_file`, `create_folder`, `read_plaintext_file`,
`read_text_file`, `read_image_file`, `read_audio_file`, `read_video_file`,
`read_other_file`, `update_file_metadata`, `move_files`, `delete_file_entry`,
and `detect_file_type`.

### Moving files and folders

`update_file_metadata` renames or moves one entry into an existing folder.
`move_files` moves several entries at once and can create the destination folder
in the same call. Sources can be ids, paths, or objects with `id`/`path`; they
are read from `files`, `file`, `entries`, `entry`, `ids`, or `paths`. When the
config defines any of those keys, only the configured keys are used, so
unrelated toolState values are not moved by accident.

```json
{
  "files": ["inbox/invoice-001.pdf", { "path": "inbox/invoice-002.pdf" }],
  "folderName": "invoices",
  "folderDescription": "Processed invoices"
}
```

Use `parentId`/`parentPath` for an existing destination, or `folderName` to
create or reuse a folder under that parent (or the root). `folderDescription` is
only used when the folder is created. Moves are validated before anything is
changed: a destination collision, a folder moved inside itself, duplicate
targets, or moving both a folder and one of its children all fail with a clear
error. The output contains `files`, `folders`, `destination`, `moved`, and
`unchanged`; matching entries are appended to toolState as `{ file }`/`{ files }`
and `{ folder }`/`{ folders }`.

### Empty find results

The find tools (`find_file`, `find_files`, `find_folder`, `find_folders`,
`find_todo`, and `find_todos`) fail with `no matching ... found` by default. Set
`allowEmpty: true` to return an empty result instead, so the flow can continue:

```json
{
  "query": "missing folder",
  "allowEmpty": true
}
```

The output then contains `matched: false`, a `warning`, and an empty
`file`/`folder`/`todo` or `files`/`folders`/`todos` value. The same keys are
appended to toolState so a stale match from an earlier step is cleared. Successful
lookups report `matched: true`. Foreach lookups still enqueue no children when
nothing matches.

### Find thresholds

The find tools accept two optional thresholds. `minimumScore` (default `0`)
decides when a vector candidate is good enough to return without asking the
decision model; lower-scoring candidates are ignored and the tool falls through
to lexical and decision-model lookup. `minimumConfidence` (default `0`) is the
decision-model confidence (or `noul` probability) a fallback selection must
reach. A below-threshold selection behaves like any other miss, so
`allowEmpty: true` returns `matched: false` instead of failing.

```json
{
  "query": "invoice from March",
  "minimumScore": 0.7,
  "minimumConfidence": 0.8
}
```

`scan_files` has two output modes:

- Normal: appends `{ changes, counts }`; unchanged entries are omitted unless
  `includeUnchanged: true`.
- Foreach: enqueues one child per included entry. It includes unchanged entries
  by default, skips folders by default (`kind: "file"`), and accepts
  `fileType` such as `"plaintext"` to match the reader:

```json
{
  "path": "notes",
  "kind": "file",
  "fileType": "plaintext",
  "includeUnchanged": true
}
```

Set `scope: "uploaded"` to return only the files uploaded with or attached to
the current run (files inside attached folders are included). This is useful
when files are uploaded on the landing page and the flow should process just
those files:

```json
{
  "scope": "uploaded",
  "kind": "file"
}
```

Uploaded files are already indexed, so this scope includes unchanged entries by
default. If the run has no uploads, the scan returns no entries and a warning.

A typical summarise flow:

```text
scan_files (foreach, fileType: plaintext)
  └── read_plaintext_file
        └── prompt { fields: { description }, prompt: "Summarise:\n\n{{content}}" }
              └── update_file_metadata
```

The files page runner seeds `files`, `folders`, and an `uploaded: true` marker
into the first step's toolState, so a task started by dropping files can process
them without a scan, and `scan_files` can target just those uploads.
The UI Refresh button calls the same indexer as `pnpm files:index`.

### Vision and OCR

`read_image_file` can ask a vision model to describe an image or extract its
text. Both are opt-in:

```json
{ "path": "inbox/receipt.png", "ocr": true }
```

```json
{ "describe": true }
```

You can also pass a custom `prompt`, which implies vision even when `describe`
and `ocr` are false. `describe` writes a `description` string, `ocr` writes an
`ocr` string, and setting both makes two model calls so the fields stay
separate. The run's user state is prepended to each vision prompt by default;
set `includeState: false` to use only the prompt and the image. A custom prompt replaces the description prompt, or the OCR prompt
when OCR is the only requested output. Description output includes
`visionModel`; OCR output includes `ocrModel`.

Descriptions resolve the user's **Vision model** setting (the `/user` page),
then the installation default on `/settings`, then `VISION_MODEL`. OCR resolves
the user's **OCR model**, then the installation OCR default, then `OCR_MODEL`,
and finally falls back to the vision model. There is no silent fallback to a
text-only generation model; if no vision or OCR model is configured, the tool
returns a warning that explains what to set.

When both outputs are requested, they run sequentially by default. Two
different models competing for the same CPU are slower than running them one at
a time; set `VISION_EXECUTION=parallel` only when the host has a GPU and room
for both models. Images are downscaled to `VISION_MAX_IMAGE_EDGE` (default
`1600`, `0` disables) before being sent, which reduces vision tokens without
changing the stored file. `VISION_IMAGE_QUALITY` controls the re-encode quality
(default `88`).

A typical image flow writes the description and OCR into one metadata field
without an extra model call:

```text
scan_files (foreach)
  └── if { where: { eq: { path: "fileType", value: "image" } } }
        └── read_image_file { describe: true, ocr: true }
              └── update_file_metadata {
                    description: "{{description}}\n\n{{ocr}}"
                  }
```

Vision failures (model missing, timeout, no text) are non-fatal: the output still
contains the file metadata and preview URL, plus a `warning` string. Raw image
bytes are only added to toolState when `includeBase64: true`; vision calls encode
the image internally and do not require it.

## Branching: if vs switch

Both tools are deterministic and never call a model:

- `if` evaluates one `where` expression and continues on `true` or `false`.
- `switch` evaluates ordered cases and continues on the first match, or on
  `defaultTaskId` when nothing matches.

```json
{
  "path": "todos",
  "quantifier": "some",
  "cases": [
    {
      "id": "has-open",
      "label": "has open todos",
      "when": { "eq": { "path": "done", "value": false } },
      "nextTaskId": 12
    },
    {
      "id": "has-todos",
      "label": "has todos",
      "when": { "has": { "path": "id" } },
      "nextTaskId": 13
    }
  ],
  "defaultTaskId": 14
}
```

Case `id` values must be stable and unique; case labels must be unique. The task
flow renders one output handle per case (`switch:<id>`) plus a separate Default
handle. A matched case without a target stops the run with a note instead of
falling through. If no case matches and there is no default, the run also stops.
The task result records `branchLabel` so the run view shows which case fired.

## Boundaries

- This package depends on `@repo/db` and `@repo/ai`.
- The backend imports tools only through `@repo/tools` (and the
  `apps/backend/src/tools` re-export shim).
- Queue behaviour lives in the backend queue processor, not here; tools only
  describe what the next step should do.
