# Requirements Document

## Introduction

Bounded multiverse orchestration

## Glossary

- Timeline: a persisted observed execution.
- Evidence: recorded state, steps, requests, and artifact references.
- Invariant: a declarative expected behavior contract.

## Requirements

Status: draft prepared by Codex; revised by Kiro (acp-client, 29 November 2026) to reflect the actual codebase. No new implementation is claimed in this revision. Source files read: `packages/core-engine/src/index.ts`, `packages/scenario-generator/src/index.ts`, `packages/shared-types/src/index.ts`.

---

## Terminology

- **Experiment**: one bounded execution run; holds a `RunConfig`, a fixed `Journey`, invariants, and an ordered list of `Timeline` records.
- **Timeline**: one browser execution of the journey under a specific fault combination. Identified by a stable `scenarioHash`.
- **Budget**: the maximum number of timelines (browser executions) the engine will schedule for a single experiment.
- **Intervention point**: a journey step marked `interventionPoint: true`; required for fault injection in `click-action` scope faults.

---

## 1. Serial engine — fulfilled

**1.1** The engine SHALL execute timelines one at a time. No two timelines within the same experiment SHALL run concurrently. This is enforced by an async `for` loop in `Engine.run()`; the loop does not advance until `BrowserRunner.execute()` resolves.

**1.2** The engine SHALL reject a new experiment if another experiment is already active. `Engine.create()` throws `'An experiment is already running. Shared fixtures require sequential execution.'` when `this.activeId` is set.

**1.3** The engine SHALL emit a WebSocket progress event for each lifecycle transition: `experiment.started`, `timeline.running`, `timeline.passed` / `timeline.failed` / `timeline.inconclusive`, and `experiment.completed` / `experiment.cancelled` / `experiment.error`.

---

## 2. Budget enforcement — fulfilled

**2.1** `RunConfig.budget` SHALL be an integer in `[1, 12]`; the default is `6`. Validated by `runSchema` (Zod, strict).

**2.2** `RunConfig.depth` SHALL be an integer in `[0, 2]`; the default is `2`. Combined with `budget`, this caps the fault-combination space the scenario generator enumerates.

**2.3** The scenario generator (`generate()`) SHALL enumerate no more than `budget` fault combinations, stopping early if the budget is reached before all combinations at the current depth are visited. The empty-fault baseline is always the first entry.

**2.4** The engine SHALL schedule exactly the timelines created by `generate()`. It SHALL NOT create additional timelines beyond the generated set.

---

## 3. Cancellation — fulfilled

**3.1** The engine SHALL support per-experiment cancellation via `Engine.cancel(id)`. Cancellation sets an `AbortController` signal that is checked before each timeline starts and passed into `BrowserRunner.execute()`.

**3.2** On cancellation, the experiment status SHALL be set to `'cancelled'`. Timelines already `'running'` at the moment of cancellation complete their current execution attempt; they may finish as `passed`, `failed`, or `inconclusive`. Timelines still `'queued'` SHALL be transitioned to `'cancelled'` in the `finally` block.

**3.3** The engine SHALL enforce a 90-second wall-clock timeout per experiment. If the timer fires, it calls `this.controller?.abort()`, triggering the same cancellation path as an explicit `cancel()` call.

---

## 4. Fault injection — fulfilled

**4.1** Four fault types are defined in `faultDefinitions` and validated by `faultDefinitionSchema`: `latency`, `repeat-action`, `disconnect`, `api-failure`. Each has a `trigger` (`request-intercept` or `click-action`) and a `scope` (`checkout-route` or `intervention-point`).

**4.2** `RunConfig.faults` SHALL list the fault types eligible for combination; it defaults to all four. The array is de-duplicated and sorted before enumeration.

**4.3** A fault exploration experiment SHALL require at least one `click` step with `interventionPoint: true` in the journey. `Engine.create()` enforces this at construction time and throws if the condition is unmet.

---

## 5. Scenario fingerprinting — fulfilled

**5.1** Each timeline SHALL carry a `scenarioHash`: a 16-character hex prefix of a SHA-256 digest of the canonical `{ faults, seed }` pair. The hash is deterministic: the same faults and seed always produce the same hash.

**5.2** `scenarioHash` SHALL be used as the stable identity for reproduction and minimization (butterfly analysis). Two timelines with identical hashes represent the same scenario.

---

## 6. Invariant evaluation — fulfilled

**6.1** The engine SHALL evaluate declared `Invariant` records against the post-execution `Snapshot` for each timeline. Supported operators: `eq`, `ne`, `lte`, `gte`, `lt`, `gt`, `exists`.

**6.2** A timeline with one or more `FAIL` invariant results SHALL record a `failureSignature`. Timelines with no violations SHALL receive `null` as `failureSignature`.

**6.3** A missing snapshot SHALL produce `UNKNOWN`; a type mismatch SHALL produce `ERROR`. Neither is a `PASS`.

---

## 7. Persistence — fulfilled

**7.1** The engine SHALL persist each `Experiment` (including all `Timeline` records) to the SQLite database after every lifecycle event via `Store.save()`.

**7.2** Experiments and timelines SHALL be immutable once their status reaches a terminal state (`completed`, `cancelled`, `error`, `passed`, `failed`, `inconclusive`). Stored records SHALL NOT be mutated after the fact.

---

## 8. Security and isolation — fulfilled

**8.1** The browser target SHALL be loopback-only (`127.0.0.1`). No external URLs SHALL be executed.

**8.2** Fault interceptors SHALL be scoped to the specific network pattern or action type defined in `FaultDefinition.scope`. Global or cross-experiment interception is not permitted.

**8.3** The fixture reset token SHALL be ephemeral (generated per run). The demo commerce server SHALL validate the token before resetting state.

---

## 9. Intervention-point selection — absent, scoped for future work

**9.1** Currently, the intervention point in the journey is a fixed boolean flag (`Step.interventionPoint`) set at journey-definition time. The engine does not support dynamic per-experiment selection of which steps to inject faults at.

**9.2** A future implementation SHOULD allow `RunConfig` to specify which step IDs are eligible for injection, overriding the journey-level defaults, so that the same journey can be exercised with different injection points across experiments without editing the journey definition.

---

## 10. Fixture and journey version fingerprints in scheduling metadata — absent, scoped for future work

**10.1** `Experiment` records currently carry the full `Journey` snapshot but do not include an explicit fixture version identifier or a stable content hash of the journey used for scheduling decisions.

**10.2** A future implementation SHOULD add a `journeyHash` and a `fixtureVersion` field to `Experiment` so that regression comparisons can confirm the journey and fixture state were identical across two experiments.

---

## 11. Coverage denominators — absent, scoped for future work

**11.1** The engine does not currently report how many possible fault combinations exist for a given `RunConfig` relative to how many were executed. Consumers must compute this independently.

**11.2** A future implementation SHOULD include in `Experiment` metadata: `totalPossibleCombinations` (the full combination count at `depth` without the budget cap) and `executedCombinations` (timelines actually run), so the UI can display "N of M possible configurations executed."

---

## Preservation constraint

All future implementation work SHALL preserve the existing serial execution guarantee, immutable evidence records, strict Zod schema validation, and the loopback security boundary. No LLM is required or used in the orchestration path.

## Product extension boundary — 4 December 2026

The existing implementation is extended in place for authenticated personal workspaces, independent projects and administrator-approved application targets. Preserve original IDs, requirements, design decisions and historical evidence. This specification’s added product tasks are owned by Codex; actual generic browser/integration acceptance remains pending where unchecked. Shared architecture/security/acceptance contracts and known infrastructure limits are documented in docs/architecture/ARCHITECTURE.md and docs/submission/PRODUCT_REPORT.md. No Kiro execution or metadata is fabricated.
