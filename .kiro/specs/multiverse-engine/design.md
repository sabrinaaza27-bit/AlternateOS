# Bounded multiverse orchestration — design

Status: draft prepared by Codex; revised by Kiro (acp-client, 29 November 2026) to describe the actual implementation. No new implementation is claimed in this revision. Source files read: `packages/core-engine/src/index.ts`, `packages/scenario-generator/src/index.ts`, `packages/shared-types/src/index.ts`.

---

## Package layout

```
packages/
  shared-types/src/index.ts        — Zod schemas and TypeScript types
  scenario-generator/src/index.ts  — generate() and scenarioHash()
  core-engine/src/index.ts         — Engine class (serial scheduler)
  browser-runner/src/index.ts      — BrowserRunner (Playwright, fault injection)
  database/src/index.ts            — Store (node:sqlite, hybrid JSON/relational)
  invariant-engine/src/index.ts    — evaluate() and signature()
apps/
  api/src/main.ts                  — HTTP server; exposes /api/experiments, /api/analyze, /api/heal, etc.
  web/src/                         — React UI
```

---

## Shared types (`packages/shared-types`)

All public contracts are strict Zod schemas with `.strict()`. The key scheduling types:

**`RunConfig` / `runSchema`**
- `seed`: integer `[0, 2147483647]`, default `2026` — deterministic RNG seed threaded to `scenarioHash`.
- `budget`: integer `[1, 12]`, default `6` — maximum timelines (browser executions) per experiment.
- `depth`: integer `[0, 2]`, default `2` — maximum fault combination size.
- `faults`: array of up to 4 `Fault` values, default all four — eligible fault types for enumeration.
- `variant`: `'vulnerable' | 'fixed'`, default `'vulnerable'` — which demo-commerce build to run against.

**`Fault`** (enum): `'latency' | 'repeat-action' | 'disconnect' | 'api-failure'`

**`FaultDefinition`**: `id`, `name`, `description`, `trigger` (`request-intercept | click-action`), `scope` (`checkout-route | intervention-point`), `parameters`. Four entries in `faultDefinitions`.

**`Journey` / `journeySchema`**: `name`, `version` (positive integer), `steps` (1–20). Each `Step` has `id`, `type`, `target`, `value`, `timeout`, and `interventionPoint: boolean`. The first step must be `navigate`; step IDs must be unique.

**`Experiment`**: `id`, `projectId`, `config`, `journey` (full snapshot), `invariants`, `status`, `createdAt`, `finishedAt?`, `timelines`, `sourceTimelineId?`.

**`Timeline`**: `id` (format `${experimentId}-t${index}`), `experimentId`, `parentTimelineId`, `scenarioHash`, `faults`, `seed`, `status`, `durationMs`, `snapshot?`, `network[]`, `consoleErrors[]`, `steps[]`, `invariants[]`, `failureSignature`.

---

## Scenario generator (`packages/scenario-generator`)

### `generate(config: RunConfig): Fault[][]`

Enumerates fault combinations in deterministic priority order:

1. De-duplicate and sort the eligible faults by fixed priority: `latency(0) < repeat-action(1) < disconnect(2) < api-failure(3)`.
2. Produce the empty-fault baseline `[]` as `candidates[0]`.
3. For each `depth` from 1 to `config.depth`, enumerate all k-combinations of the sorted faults via recursive subset expansion (`visit`). Stop adding to `candidates` as soon as `candidates.length >= config.budget`.
4. Return `candidates.slice(0, config.budget)`.

The output length is always `≤ config.budget`. The first entry is always the no-fault baseline.

### `scenarioHash(faults: Fault[], seed: number): string`

Produces a 16-character hex string: the first 16 hex digits of `SHA-256(canonical({ faults: deduplicated+sorted, seed }))`. `canonical()` serializes the value to a key-sorted JSON representation, making the hash independent of insertion order.

The hash is the stable identity for a scenario: used in `Timeline.scenarioHash`, butterfly analysis reproduction matching, and regression comparison.

---

## Engine class (`packages/core-engine`)

```
Engine extends EventEmitter
  constructor(store: Store, runner: BrowserRunner)
  create(config: RunConfig, replay?: { source: Timeline; experiment: Experiment }): Experiment
  cancel(id: string): boolean
  close(): Promise<void>
```

### Construction and queueing (`create`)

1. Throws immediately if `this.activeId` is set — one experiment at a time, shared fixture constraint.
2. Calls `generate(config)` (or uses `[replay.source.faults]` for replay mode) to build the fault matrix.
3. Constructs the `Experiment` and its `Timeline` array in memory.
4. Validates that at least one `click` step has `interventionPoint: true` when any fault combinations are non-empty.
5. Persists the initial record via `store.save(experiment)`.
6. Sets `this.activeId` and creates a fresh `AbortController`.
7. Calls `this.run(experiment, signal)` as a detached promise (fire-and-forget from the caller's perspective). Returns the in-memory `Experiment` to the caller immediately.

### Execution loop (`run`)

```
run(experiment, signal):
  set 90-second wall-clock timer → aborts controller on fire
  set experiment.status = 'running'; emitUpdate
  await runner.start()
  for each timeline in experiment.timelines:
    if signal.aborted: break
    timeline.status = 'running'; emitUpdate
    await runner.execute(experiment, timeline, signal)
    emitUpdate(timeline.status)
  experiment.status = aborted ? 'cancelled' : 'completed'
  finally:
    clear timer
    any queued timelines → 'cancelled'
    experiment.finishedAt = now
    this.activeId = undefined; this.controller = undefined
    emitUpdate(experiment.status)
```

Key properties:
- **Serial**: only one `runner.execute()` call is in flight at any time.
- **Abort-checked before each timeline**: the loop checks `signal.aborted` before starting the next timeline. It does not interrupt a timeline that is already executing at the Playwright level (the signal is forwarded to `runner.execute()` for best-effort interruption there).
- **90-second timeout**: a `setTimeout` on the entire experiment. If it fires, it calls `controller.abort()` — the same path as an explicit `cancel()`.
- **Error isolation**: a thrown exception from `runner.start()` or `runner.execute()` sets `experiment.status = 'error'` and marks any `'running'` timeline as `'inconclusive'` with an error message.

### Cancellation (`cancel`)

Checks `this.activeId === id`; if matched, calls `controller.abort()` and returns `true`. Returns `false` for unknown or inactive IDs. The `run()` loop observes the signal on its next iteration.

### Shutdown (`close`)

Aborts the controller, then waits for the `update` event to confirm `this.activeId` is cleared before closing the browser runner.

---

## Browser runner (`packages/browser-runner`)

Executes a single timeline:
- Launches a Playwright browser context against `http://127.0.0.1:<port>` (loopback only).
- Resets the QuantumCart fixture via an ephemeral token before each timeline.
- Installs scoped route interceptors for the fault types listed in `timeline.faults`. Each interceptor covers only its defined `scope` route pattern or action type; there is no global interception.
- Runs each journey step and records `ExecutionStep` evidence.
- Captures a final `Snapshot` from the fixture state endpoint.
- Writes `timeline.screenshot` and `timeline.trace` artifact paths.

---

## Persistence (`packages/database`)

Uses `node:sqlite` (Node 24 built-in). Schema is hybrid: relational keys and indexes with JSON blob document columns (no normalized per-step rows).

Tables relevant to orchestration:
- `experiments` — `id TEXT PRIMARY KEY`, `data TEXT` (full JSON), `created_at`, `status`.
- `timelines` — `id TEXT PRIMARY KEY`, `experiment_id TEXT`, `status`, `failure_signature`, `data TEXT`.
- `butterfly_analyses` — `id`, `source_timeline_id`, `source_experiment_id`, `status`, `data`.
- `healing_sessions` — `id`, `source_experiment_id`, `status`, `data`.

Schema version 2 is recorded in a `migrations` table via `INSERT OR IGNORE`.

`Store.save(experiment)` upserts the full experiment document on every lifecycle event. This means the last-written JSON is the authoritative record; there is no event-sourced audit trail.

---

## Invariant evaluation (`packages/invariant-engine`)

Called by `BrowserRunner.execute()` after the final snapshot is captured. Returns one `InvariantResult` per declared invariant:
- `PASS` — condition holds.
- `FAIL` — condition violated; contributes to `failureSignature`.
- `UNKNOWN` — snapshot field is absent.
- `ERROR` — snapshot field is present but the wrong type.

Supported operators: `eq`, `ne`, `lte`, `gte`, `lt`, `gt`, `exists`.

`failureSignature` is a stable hash of the set of failing invariant IDs. Used as the reproduction identity in butterfly analysis.

---

## API (`apps/api`)

The HTTP server exposes the engine over REST and WebSocket:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/experiments` | `Engine.create(config)` |
| `DELETE` | `/api/experiments/:id` | `Engine.cancel(id)` |
| `GET` | `/api/experiments` | List persisted experiments |
| `GET` | `/api/experiments/:id` | Get single experiment |
| `GET` | `/api/fault-definitions` | Return `faultDefinitions` catalog |
| `POST` | `/api/analyze` | Run `ButterflyAnalyzer`; persist result |
| `GET` | `/api/analyses/:id` | Get analysis record |
| `GET` | `/api/experiments/:id/analyses` | List analyses for experiment |
| `POST` | `/api/heal` | Run `TimelineHealer`; persist session |
| `GET` | `/api/healings/:id` | Get healing session |
| `GET` | `/api/experiments/:id/healings` | List healing sessions for experiment |

Security: `Host` and `Origin` headers are validated against the loopback allowlist on every request. No external origins are accepted.

---

## Gaps — not yet implemented

### Intervention-point selection

There is no mechanism to vary which journey steps receive fault injection at the `RunConfig` level. The `interventionPoint` flag is set once in the journey definition. All `click-action` scope faults inject at that fixed step across every timeline in every experiment.

Future work: extend `RunConfig` with an optional `interventionStepIds: string[]` field. The engine would filter `Step.interventionPoint` dynamically based on this field rather than the static journey flag.

### Fixture and journey version fingerprints

`Experiment` stores the full `Journey` snapshot but carries no `journeyHash` or `fixtureVersion` field. Regression comparisons must diff the full journey JSON to confirm identical setups.

Future work: add `journeyHash: string` (SHA-256 of canonical journey JSON) and `fixtureVersion: string` (a version token from the demo-commerce server) to `Experiment`. These should be computed at `Engine.create()` time and stored immutably.

### Coverage denominators

`Experiment` does not record the total possible fault combination count. The UI cannot display "3 of 11 possible configurations executed."

Future work: add `totalPossibleCombinations: number` to `Experiment.config` or as a top-level field. This is the count `generate()` would return without the budget cap; it can be computed with the same enumeration logic using a large budget.

---

## Security and threat model (preserved from Codex foundation)

- Browser target: loopback only (`127.0.0.1`). No external URLs are accepted.
- Fault interceptors: scoped per `FaultDefinition.scope`; no global page-level interception.
- Fixture reset: ephemeral token generated per run; validated by demo-commerce before resetting state.
- API: `Host`/`Origin` checked against loopback allowlist; no cross-origin requests accepted.
- No `eval`, arbitrary shell execution, or dynamic code loading.
- No external LLM in the orchestration path.


## Overview

This document preserves the existing specification decisions. Current local completion evidence is in docs/experiments/COMPLETION_VERIFICATION.md.


## Architecture

Extend the existing serial engine, loopback API, browser runner, and React workspace described in docs/architecture/ARCHITECTURE.md. No parallel service replaces them.


## Components and Interfaces

Use the existing shared contracts in packages/shared-types/src/index.ts and the module boundaries described above. Current comparison is shared by the UI and MCP in packages/analysis-engine/src/comparison.ts.


## Data Models

Existing Experiment and Timeline records carry immutable journey/invariant snapshots. ButterflyAnalysis and HealingSession reference supporting executions; normalized evidence uses the existing SQLite tables.


## Error Handling

Unavailable observations remain UNKNOWN/inconclusive. Budget exhaustion, interruption, and unrelated signatures do not justify a successful reproduction or resolution.


## Testing Strategy

Use existing package scripts and relevant unit/property, integration, security, MCP, and real browser acceptance checks. Recorded completion results are in docs/experiments/COMPLETION_VERIFICATION.md.


## Product extension boundary — 4 December 2026

The existing implementation is extended in place for authenticated personal workspaces, independent projects and administrator-approved application targets. Preserve original IDs, requirements, design decisions and historical evidence. This specification’s added product tasks are owned by Codex; actual generic browser/integration acceptance remains pending where unchecked. Shared architecture/security/acceptance contracts and known infrastructure limits are documented in docs/architecture/ARCHITECTURE.md and docs/submission/PRODUCT_REPORT.md. No Kiro execution or metadata is fabricated.
