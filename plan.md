# Plan: `refine_prompt` tool — intent refinement before acting

Branch: `feature/eval-task-improvement` (based on `98c023a`).
Source: user request + `harnessPlan.md` (§3–§5: callable tools, result
contract, policy, `requires_user_input`, confidence/score decisions).

Goal: add one deterministic flow step, `refine_prompt`, that turns a raw user
state into an explicit intent using the toolState gathered by earlier `find_*`
steps. It rewrites the state only when that is safe, asks the user when it is
not, and splits a state that contains several tasks into one state per task.

Example:

```text
state:  "I've talked to kristian"
toolState:
  find_todos -> { todos: [{ name: "Check in with Kristian", ... }] }
refine_prompt ->
  "Mark the following todo (reminder) as done: 'Check in with Kristian'."
```

```text
state:  "I've talked to kristian and Casper"
refine_prompt (outputType: foreach, 2 items) ->
  "Mark the following todo (reminder) as done: 'Check in with Kristian'."
  "Mark the following todo (reminder) as done: 'Talk to Kasper'."
```

Rules for this pass:

- Preserve every existing public import path and GraphQL contract.
- The tool is a normal registry tool; it must appear in the task builder with
  schema-driven config controls.
- No real-world side effects. `refine_prompt` only reads state/toolState and
  calls models.
- Every new behaviour gets a focused unit test; run `pnpm check-types`,
  `pnpm lint`, and `pnpm test` before committing.
- Mark items `[x]` only after the code compiles and the test exists/passes.

---

## 1. Product behaviour

### 1.1 One tool, three outcomes

| Outcome        | When                                                                 | Result                                                                 |
| -------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `clear`        | The state is already specific enough.                                | Pass the original state through unchanged.                             |
| `refined`      | The LLM is confident, or a medium-confidence rewrite wins a score test. | Replace the state with one explicit instruction.                       |
| `needs_input`  | Confidence is low, or several tasks are suspected but unconfirmed.    | Park the step with a choice block: "Did you mean …?" / "One or two tasks?" |

### 1.2 Confidence tiers (all configurable in `toolConfig`)

- `certaintyScore` (default `0.7`): minimum LLM confidence to accept a rewrite
  directly.
- `askThreshold` (default `0.4`): below this confidence, ask without spending a
  decision-model call.
- `minimumScore` (default `0.6`): a medium-confidence rewrite must reach this
  normalised improvement score on the decision model, otherwise ask.
- Medium means `askThreshold <= confidence < certaintyScore`.

### 1.3 Score test

For medium confidence, ask the System One decision model a `score` question:

```text
Original: ...
Proposed rewrite: ...
Tool state: ...

0 = less clear / less accurate
1 = about the same
2 = clearer but changes the meaning
3 = clearly clearer and accurate, meaning preserved
```

Normalise `answer.score / 3`; accept when it is `>= minimumScore` **and** the
answer confidence is not obviously low. Otherwise ask the user.

### 1.4 Multiple tasks

The refiner returns up to `maxTasks` self-contained task states. Splitting is
automatic only when:

- `allowSplit` is true,
- `tasks.length > 1`,
- `taskConfidence >= certaintyScore`,
- the task output type is `foreach`.

If there is any doubt (`taskConfidence < certaintyScore`), ask:

```text
I found two possible tasks. Treat this as one task or split it?
[ Treat as one ] [ Split into 2 tasks ]
```

Split fan-out uses the normal foreach queue. Each child receives **only its own
state** (new `foreach.itemStates` contract) and one `{ refine_task: ... }`
toolState entry. If the task is not configured for `foreach`, fail early with a
clear configuration error instead of silently collapsing the tasks.

### 1.5 Asking the user

Use the existing queue parking/answer path instead of adding a second
interaction model:

- Extend `ToolExecution` with `ask`: prompt, options, optional recommended
  option and choice type.
- Extend `ToolAskOption` with `nextState` and `nextStates`.
- `processToolStep` turns `execution.ask` into a persisted `PendingChoice`
  (`kind: "toolAsk"`), stores the tool output on the parked step, and calls
  `awaitStep`.
- `answerUserDecision` resumes with `option.nextState` (or fans out one child
  per `option.nextStates`) and appends the selected structured refinement to
  toolState.

The existing `UserChoiceBlock` already renders prompts/options, so no new
interaction component is required.

### 1.6 Output contract (forward-looking, harnessPlan §5.5)

Normal output:

```json
{
  "ok": true,
  "status": "success" | "requires_user_input",
  "original": "...",
  "refined": "...",
  "changed": true,
  "confidence": 0.82,
  "clarityScore": 0.67,
  "reason": "...",
  "tasks": [{ "state": "...", "summary": "..." }],
  "question": { "prompt": "...", "options": [...] } | null
}
```

Also append `{ refine_prompt: <same output> }` to toolState so downstream steps
can inspect the decision without re-parsing state.

---

## 2. Implementation

### 2.1 Tool package

- [x] `packages/tools/src/model/tool-execution.ts`: add `ToolAsk`,
      `ToolAskOption`, and `ask`.
- [x] `packages/tools/src/model/tool-execution.ts`: add
      `foreach.itemStates?: (string | null)[]`.
- [x] `packages/tools/src/model/tool.ts`: add harness metadata
      `llmExposed?: boolean` and `risk?: "read" | "write" | "destructive" | "flow"`.
- [x] `packages/tools/src/tools/refine/`:
  - `refinePrompt.ts` — definition + `execute`.
  - `context.ts` — bounded, readable toolState context.
  - `prompt.ts` — system prompt + JSON schema + user prompt.
  - `parse.ts` — strip fences, parse, clamp, validate.
  - `decision.ts` — pure confidence-tier decision and split planning.
  - `scoring.ts` — System One score call (injectable for tests).
  - tests for parse/decision/context and the tool execution.
- [x] Register the tool in `packages/tools/src/registry/registry.ts`.

### 2.2 Queue

- [x] `processors/tool-step.ts`: park on `execution.ask`; build
      `PendingChoice` from the ask; keep the normal path unchanged.
- [x] `processors/tool-step/enqueue-foreach.ts`: use `itemStates[index]` when
      present.
- [x] `user-choice.ts`: add `toolAsk` kind and `nextState` / `nextStates` on
      options.
- [x] `answer-user-decision.ts`: resume with `nextState`; fan out
      `nextStates` as sibling steps. A confirmed fan-out also recreates the
      foreach join barrier (`joinTaskId` on the option).

### 2.3 UI (Atomic Design)

- [x] Add a presentational `refine-block` organism/molecule:
  - atom: `RefineStatusBadge` (clear / refined / needs input).
  - molecule: `RefineChange` (original → refined + reason).
  - organism: `RefinePromptBlock` (composes the above + optional task list +
    confidence meter).
- [x] Register it in `packages/ui/src/components/blocks/registry.tsx`, matched
      by `toolKey === "refine_prompt"` or `output.block === "refine_prompt"`.
- [x] Components receive data via props only; no fetching or mutations.

### 2.4 Harness alignment

- [x] Mark `refine_prompt` as `llmExposed: false`, `risk: "read"` (it only
      reads context and calls models; its state edit is flow plumbing).
- [x] Keep the result contract (`ok`, `status`, `question`) shaped like the
      planned flow-tool result so agents can later consume it unchanged.
- [x] Record the confidence/score decision in the output for future evaluation
      metrics (precision of refinement, unnecessary-question rate).
- [x] Evaluation runner: a tool-initiated question resolves to its recommended
      option (or the first option) with a warning, so evaluations never park.

---

## 3. Tests

- [x] Parser rejects non-JSON/empty output with a readable `ToolInputError`.
- [x] `clear` state passes through unchanged and sets `changed: false`.
- [x] High confidence rewrites state.
- [x] Low confidence asks; options include refined + keep-original, and the
      recommended option is the refined one.
- [x] Medium confidence + passing score proceeds; failing score asks.
- [x] Multiple tasks with high confidence returns foreach items and per-item
      states.
- [x] Multiple tasks with low confidence asks instead of splitting.
- [x] Contradictory output (`multipleTasks: false` + several tasks) asks.
- [x] `allowSplit: false` keeps one state.
- [x] Split with normal output type fails with a configuration error.
- [x] `enqueue-foreach` uses per-item states.
- [x] Tool-step parks with `toolAsk` and resumes with `nextState` /
      `nextStates`; a foreach resume keeps the join barrier.
- [x] UI view-model handles refined, needs-input, and unrelated shapes.

---

## 4. Verification

- [x] `pnpm --filter @repo/tools test`
- [x] `pnpm --filter backend check-types`
- [x] `pnpm check-types`
- [x] `pnpm lint`
- [x] `pnpm test` (488+ tests)
- [x] Tool-level smoke (`apps/backend/src/scripts/refinePromptSmoke.ts`):
      `"I've talked to kristian"` becomes the explicit “mark done” state, and
      `"I've talked to kristian and Casper"` either splits or asks the user.
- [ ] Full flow smoke inside the app UI (`find_todos → refine_prompt → prompt`)
      and a user-confirmed split with a join barrier. The queue paths are
      covered by unit tests, but this end-to-end run still needs a live task
      graph.

---

## 5. Deferred (next passes)

- Entity-binding confidence per matched todo/file (rather than one global
  confidence).
- Learning from accepted/rejected refinements to tune thresholds per user.
- Agent exposure (`llmExposed`) after the harness policy layer lands.
- Evaluation metrics for refinement quality and question rate.
