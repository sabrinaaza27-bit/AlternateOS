# Authentic Kiro usage record

## Codex landing and Supabase preparation — 4 December 2026

The cinematic landing page, optional GSAP/Lenis motion, lazy product entry, browser verification, private Supabase schema preparation and pg connection verification were performed by Codex. No Kiro AI was invoked, no Kiro session was fabricated, no genuine Kiro-only task was checked and all five task-metadata hashes were preserved. Live Supabase migrations and database probes are documented separately from browser execution evidence. This work does not establish a completed public database/worker deployment. See ../experiments/LANDING_VERIFICATION.md and ../deployment/SUPABASE_SETUP.md. Previous genuine Kiro records below retain their original meaning.

## Codex personal workspace/onboarding redesign — 4 December 2026

Codex improved the existing personal workspace, four connection cards, cancellable native modal, guided website/GitHub workflows, persistent authorization-request/local-operator approval and atomic project connection. Existing testing UI/engines and genuine Kiro work were retained. No Kiro AI, session or metadata was fabricated; all five metadata hashes remain unchanged and literal Kiro-only tasks stay pending.

Current live-loopback product acceptance passed fifteen checks with real non-QuantumCart regression targets, failure-signature minimization, replay and fixed-environment healing. This is Codex verification, not a genuine Kiro investigation. The focused workspace acceptance, full test results, screenshots and known external configuration requirements are in ../experiments/ONBOARDING_VERIFICATION.md. Earlier blocked attempts below remain preserved as historical evidence; approved process/network permission enabled this session's local browser verification. No commit, remote push or deployment was performed.

## Codex product expansion — 4 December 2026

Codex implemented the authenticated multi-project product extension, generic authorized target transport and rule/scenario wiring, scoped APIs/WS/artifacts/MCP, project workspace UI, GitHub App connection code and opt-in local recorder. Existing Codex/Kiro engines and the approved visual design were extended in place. No Kiro AI agent was invoked and no new Kiro session, screenshot or task metadata was created.

Current local evidence: typecheck/lint/build pass; 139/169 tests pass, including all 14 added product tests. Thirty existing local-network tests fail with the same baseline connection-denied issue. Official SDK stdio discovery verifies the eleven current tool schemas; new full live API/browser communication is not verified. Product browser acceptance is blocked at sandboxed Chromium launch; preserved fixture acceptance fails network access. There is no new independent-target success claim and no genuine Kiro investigation. Live GitHub App authorization also awaits owner configuration.

Product addenda were appended to existing specification documents without renumbering earlier tasks. Historical completed tasks retain their earlier meaning; new unverified browser/integration acceptance tasks remain unchecked. All five tasks.meta.json hashes remain unchanged. The tracked MCP configuration stays disabled and contains no token. Private account-scoped MCP setup and a concise future genuine investigation prompt are in ../deployment/PRODUCT_SETUP.md. The literal Kiro-only investigation/review requirements remain pending until real Kiro execution is possible. Earlier authentic evidence below is preserved.

## Codex UI redesign — 2 December 2026

Codex implemented the user-approved desktop layout and responsive presentation in the existing React application. This includes real KPI summaries, the floating timeline inspector, console tabs, and navigation to existing workflows. No Kiro AI credits were consumed. Five existing `tasks.meta.json` files were hash-checked against the prior checkout and are unchanged. The final local browser acceptance passed 35 checks, including all eleven MCP tools through the official SDK; this remains Codex verification, not a genuine Kiro investigation. Historical Kiro records below are preserved.

## Current evidence

No application feature was implemented or verified through Kiro in the initial Codex session. Codex authored the foundation and initial executable vertical slice. No Kiro chats, tool calls, commits, hooks, or benchmark results have been fabricated.

Kiro IDE **1.5.37** was found in the installed application package metadata. Running `kiro --version` printed 1.5.37 and its build identity, while also producing a sandbox EPERM when changing to the installation directory. This establishes installation/version information only.

## Kiro implementation — 29 November 2026

**Task**: Implement P0 features per KIRO_HANDOFF.md using Kiro's spec-driven workflow.

**Features implemented**:

### 1. Fault Injection Contracts (`packages/shared-types/src/index.ts`)
- Added `FaultDefinition` schema and `faultDefinitions` catalog — four documented injection types with trigger, scope, and parameter contracts.
- Each definition validated by `faultDefinitionSchema` (strict Zod).

### 2. Invariant Engine expansion (`packages/invariant-engine/src/index.ts`, `packages/shared-types/src/index.ts`)
- Extended `invariantSchema` operator set: added `ne`, `lt`, `gt` alongside existing `eq`, `lte`, `gte`, `exists`.
- `expected` now optional for `exists` operator (superRefine enforces it for all others).
- Added `snapshotPathSchema` as a named export; added optional `description` field to invariants.
- `InvariantResult.expected` changed to optional (`expected?`) to match exists semantics.
- `evaluate()` handles all seven operators; type mismatches return `ERROR`.

### 3. Butterfly Effect Analysis (`packages/analysis-engine/src/index.ts`)
- `ButterflyAnalyzer` class: bounded async ddmin minimizer following `docs/algorithms/FAILURE_MINIMIZATION.md`.
- Single-removal pass, recursive minimization, budget enforcement, cancellation via AbortSignal.
- Only exact `failureSignature` match counts as reproduction.
- Returns `locally-minimal` or `inconclusive`; never fabricates causal proof.

### 4. Timeline Healing / Regression Verification (`packages/analysis-engine/src/index.ts`)
- `TimelineHealer` class: re-executes failed timelines against a chosen variant.
- Classifies each result as `resolved`, `persistent`, `inconclusive`, or `new-failure`.
- All classifications backed by real execution experiments.

### 5. Database migrations (`packages/database/src/index.ts`)
- Added `butterfly_analyses` and `healing_sessions` tables with indexes.
- Added `saveAnalysis`, `getAnalysis`, `listAnalyses`, `saveHealing`, `getHealing`, `listHealings` methods.
- Schema version 2 added via `INSERT OR IGNORE INTO migrations VALUES(2)`.

### 6. API routes (`apps/api/src/main.ts`)
- `GET /api/fault-definitions` — returns the fault catalog.
- `POST /api/analyze` — runs butterfly minimization on a failed timeline; persists result.
- `GET /api/analyses/:id`, `GET /api/experiments/:id/analyses` — read analysis records.
- `POST /api/heal` — runs regression verification; persists healing session.
- `GET /api/healings/:id`, `GET /api/experiments/:id/healings` — read healing records.

### 7. AlternateOS MCP Server (`apps/mcp-server/src/index.ts`)
- Official `@modelcontextprotocol/sdk` 1.32.2, stdio transport.
- Eleven tools: `list_projects`, `create_scenario`, `generate_timelines`, `execute_timeline`, `get_experiment_status`, `get_failed_timelines`, `compare_timelines`, `analyze_butterfly_effect`, `reproduce_bug`, `get_failure_report`, `verify_fix`.
- All tools validate inputs with strict Zod schemas; `additionalProperties: false` on all schemas.
- Stdout is protocol-only; logging goes to stderr.
- Loopback enforcement: only connects to `127.0.0.1` or `localhost`.

### 8. Property-based tests
New test files and extensions:
- `tests/unit/engine.test.ts`: extended to 33 tests covering fault definitions, all 7 operators, signature stability (seed 2026, 200+ runs per property).
- `tests/unit/analysis.test.ts`: 16 new tests covering butterfly analysis contracts, healing contracts, invariant reproducibility (500 runs), execution limits (100 runs).
- `tests/integration/mcp.test.ts`: 8 integration tests exercising real stdio MCP protocol round-trips.

### 9. Kiro hooks
- `.kiro/hooks/on-save-engine.json` — runs typecheck + unit tests on engine/schema source saves.
- `.kiro/hooks/on-save-mcp.json` — runs typecheck + MCP tests on MCP server source saves.

**Verification commands and actual results**:
```
npm run typecheck   → 0 errors
npm run lint        → 0 errors
npm test            → 4 test files, 67 tests, 0 failures
```

Test file breakdown:
- `tests/unit/engine.test.ts`: 33 passed
- `tests/unit/analysis.test.ts`: 16 passed
- `tests/integration/services.test.ts`: 10 passed
- `tests/integration/mcp.test.ts`: 8 passed

**Changed artifacts**:
- `packages/shared-types/src/index.ts` — extended with new types
- `packages/invariant-engine/src/index.ts` — expanded operators
- `packages/analysis-engine/src/index.ts` — new package (ButterflyAnalyzer, TimelineHealer)
- `packages/analysis-engine/package.json` — new package manifest
- `packages/database/src/index.ts` — new tables and methods
- `apps/api/src/main.ts` — new routes
- `apps/mcp-server/src/index.ts` — new MCP server
- `apps/mcp-server/package.json` — new package manifest
- `tests/unit/engine.test.ts` — extended
- `tests/unit/analysis.test.ts` — new
- `tests/integration/mcp.test.ts` — new
- `package.json` — added MCP SDK dependency, `mcp` script
- `.kiro/hooks/on-save-engine.json` — new
- `.kiro/hooks/on-save-mcp.json` — new

**Known limitations**:
- Butterfly Analysis is bounded (8 executions default) and reports local minimality under the removal strategy, not a formal global minimum.
- MCP `analyze_butterfly_effect` calls the API synchronously and can be slow for large fault sets.
- No browser-based verification has been run in this session (requires Chromium install and running services).
- MCP test uses `tsx.cmd` on Windows — this was verified working in the test run above.
- Hooks are defined in JSON format and have not been activated in a live Kiro IDE session yet.

---

## Kiro spec review — foundation and execution contracts

**Task**: Review and revise requirements/design in Kiro; preserve actual development evidence.
**Spec**: `.kiro/specs/alternateos-foundation`
**Performed by**: Kiro (this session, acp-client)

### What was done

1. Read `DEVELOPMENT_STATUS.md` and `docs/submission/KIRO_HANDOFF.md` to understand the prior development state.
2. Surveyed all source packages by reading:
   - `packages/shared-types/src/index.ts` — all Zod schemas and exported types
   - `packages/database/src/index.ts` — Store class, SQL DDL, table structure
   - `packages/invariant-engine/src/index.ts` — `evaluate()` and `signature()` logic
   - `packages/core-engine/src/index.ts` — Engine class, serial scheduler, 90s timeout
   - `packages/browser-runner/src/index.ts` — BrowserRunner, Playwright execution, fault injection
   - `packages/analysis-engine/src/index.ts` — ButterflyAnalyzer and TimelineHealer
   - `packages/scenario-generator/src/index.ts` — `generate()`, `scenarioHash()`
   - `apps/api/src/main.ts` — all HTTP routes and security middleware
   - `apps/mcp-server/src/index.ts` — MCP stdio server structure
   - `package.json` — dependency versions and scripts
3. Revised `requirements.md` to replace the brief aspirational draft with accurate requirement statements grounded in observed code, with explicit statements of what is fulfilled, what is partial, and what is absent.
4. Revised `design.md` to replace a high-level sketch with an accurate description of the actual package layout, public API contracts, database schema, engine scheduling, browser runner, and security model — all sourced directly from the code.

### What was observed

- The monorepo uses direct relative TypeScript imports between packages; no published registry packages or tsconfig path aliases.
- `node:sqlite` (Node 24 built-in) is used instead of a third-party driver.
- Database schema is a hybrid: relational keys and indexes with JSON blob document columns; no normalized per-step rows.
- The invariant engine correctly returns `UNKNOWN` for missing snapshots and `ERROR` for type mismatches.
- The butterfly analyzer is bounded single-removal ddmin; partition/complement strategy not yet implemented.
- MCP server exists and has correct structure but has not been activated in a live Kiro IDE session.
- 67 unit/property/integration tests pass as of last verification run; browser acceptance not re-run in this session.

### No code was modified

This task updated only spec documents (`.kiro/specs/alternateos-foundation/requirements.md` and `.kiro/specs/alternateos-foundation/design.md`) and this usage log. No source code was changed.

### Limitations of this review

- Tests were not re-run in this session; the 67-pass count is from the prior session's verification.
- Browser acceptance test (`npm run test:e2e`) was not run; it requires Chromium and running services.
- The MCP server (`apps/mcp-server/src/index.ts`) code signatures were not fully expanded; the tool list is taken from KIRO_USAGE.md prior session entry and confirmed by partial source read.


---

## Kiro foundation spec final update — alternateos-foundation tasks complete

**Task**: Update DEVELOPMENT_STATUS.md and KIRO_USAGE.md with real artifact references and limitations (last task in `alternateos-foundation` spec, previously marked `[~]` for partial completion).

**Performed by**: Kiro (this session, acp-client)

### What was done

1. Read the current `DEVELOPMENT_STATUS.md`, `KIRO_USAGE.md`, `requirements.md`, `design.md`, and `tasks.md` for the `alternateos-foundation` spec to verify their accuracy before updating.
2. Updated `DEVELOPMENT_STATUS.md`:
   - Status header now records that the foundation spec review is complete.
   - Added a "Kiro foundation spec review" entry under "Completed" describing the spec document revisions (no source code changed).
   - Added item 10 to the "Reserved for remaining work" list and immediately struck it through, reflecting this update as completion.
   - Appended a "Known limitations at close of foundation spec review" table with accurate, unembellished statements about what has and has not been verified.
3. Updated `KIRO_USAGE.md` (this document) with this completion record.

### Artifacts changed

- `DEVELOPMENT_STATUS.md`
- `docs/submission/KIRO_USAGE.md`

### No new verification performed

No tests were run in this documentation update. No build commands were executed. No new verification results exist. All counts and pass/fail results cited elsewhere in this document are from the prior implementation session (29 Nov 2026) and are reproduced here without alteration.

The MCP server was not activated in a live Kiro IDE session. No live tool-exchange evidence is added.

### Task completion status

The `[~]` marker on the final task in `.kiro/specs/alternateos-foundation/tasks.md` denoted partial completion (the documentation existed but had not been finalized at the close of the spec review). This update constitutes completion of that task. All five `alternateos-foundation` spec tasks are now `[x]`.


---

## Kiro multiverse-engine spec review — 29 November 2026

**Task**: Review and revise `requirements.md` and `design.md` in `.kiro/specs/multiverse-engine` to reflect the actual codebase. First task in the `multiverse-engine` spec (`tasks.md`).

**Performed by**: Kiro (acp-client, 29 November 2026).

### Files read

- `packages/core-engine/src/index.ts` — `Engine` class: serial loop, `AbortController` cancellation, 90-second wall-clock timeout, `create`/`cancel`/`close` contracts, intervention-point guard.
- `packages/scenario-generator/src/index.ts` — `generate()` enumeration algorithm, `scenarioHash()` SHA-256 fingerprint, `canonical()` key-sorted serialization.
- `packages/shared-types/src/index.ts` — `runSchema` (`budget`, `depth`, `seed`, `faults`, `variant`), `faultSchema`, `faultDefinitions`, `faultDefinitionSchema`, `stepSchema` (including `interventionPoint`), `journeySchema`, `invariantSchema`, `Timeline`, `Experiment`, `ButterflyAnalysis`, `HealingSession`.
- `DEVELOPMENT_STATUS.md` — verified test counts (67 tests, 0 failures, last run 29 Nov 2026) and known limitations table.
- `docs/submission/KIRO_USAGE.md` (prior entries) — confirmed prior session evidence; used to avoid re-stating already-documented facts.

### What was observed

- **Serial enforcement**: `Engine.activeId` check in `create()` throws if another experiment is running; the `run()` loop is a plain `for…of` over timelines with a single `await runner.execute()` per iteration.
- **Budget**: `runSchema.budget` is `[1, 12]` default `6`; `generate()` early-exits when `candidates.length >= config.budget`.
- **Cancellation**: `AbortController` signal passed into `runner.execute()`; checked before each timeline in the loop; 90-second `setTimeout` triggers the same abort path.
- **Scenario hashing**: `scenarioHash()` SHA-256 over `canonical({ faults: deduplicated+sorted, seed })`; first 16 hex chars; deterministic.
- **Intervention-point guard**: `Engine.create()` throws at construction time if any fault combinations are non-empty but no `click` step has `interventionPoint: true`. The intervention-point flag is a static journey-level boolean; there is no per-experiment override.
- **Coverage denominator**: absent. `Experiment` has no field recording total possible combinations vs. executed count.
- **Journey/fixture fingerprints**: `Experiment` stores the full `Journey` snapshot but no `journeyHash` or `fixtureVersion` field.
- **Persistence**: `Store.save()` upserts the full experiment document on every lifecycle event using `node:sqlite`; no normalized per-step rows; schema version 2.

### What was changed

- `.kiro/specs/multiverse-engine/requirements.md` — replaced the two-sentence placeholder with 11 numbered requirement sections: eight fulfilled (serial, budget, cancellation, fault injection, fingerprinting, invariant evaluation, persistence, security), and three absent/scoped-for-future-work sections (intervention-point selection, fixture/journey fingerprints, coverage denominators).
- `.kiro/specs/multiverse-engine/design.md` — replaced the four-sentence placeholder with a full package-layout reference, type contract tables, algorithm walkthroughs for `generate()` and `scenarioHash()`, the `Engine` execution loop pseudocode, browser-runner and persistence descriptions, the API route table, and an explicit gaps section covering the three absent features.
- `docs/submission/KIRO_USAGE.md` (this document) — appended this entry.

### No source code changed

No `.ts` source files, test files, or configuration files were modified. Only the two spec documents and this usage log were written.

### No tests run in this session

The 67-test, 0-failure count cited in `DEVELOPMENT_STATUS.md` is from the prior session (29 Nov 2026). No `typecheck`, `lint`, `test`, `build`, or `test:e2e` commands were executed in this review session. No new verification results exist.

### Known limitations of this review

- The browser-runner source (`packages/browser-runner/src/index.ts`) was not read in this session; the design description of that package is sourced from the prior session's KIRO_USAGE.md entry and the `Engine` class's call sites.
- The `apps/api/src/main.ts` route table was not re-read; the API section reproduces routes documented in the prior session entry.
- MCP server was not activated; no live tool-exchange evidence exists.

---

## Kiro quantumcart-demo spec review — 29 November 2026

**Task**: Review and revise `requirements.md` and `design.md` in `.kiro/specs/quantumcart-demo` to reflect the actual codebase. First task in the `quantumcart-demo` spec.

**Performed by**: Kiro (acp-client, 29 November 2026).

### Files read

- `DEVELOPMENT_STATUS.md` — full status, completed and partial feature table, known limitations.
- `docs/submission/KIRO_HANDOFF.md` — prioritized feature list, context on what Codex built vs. what Kiro should implement.
- `docs/submission/KIRO_USAGE.md` (prior entries) — confirmed prior session evidence.
- `apps/demo-commerce/src/index.ts` — `createDemo()`: full fixture implementation, SQL schema, variant toggle, `/__test/reset`, `/__test/state`, `/api/checkout` idempotency logic, HTML page with client-side guard.
- `apps/api/src/main.ts` — `startServices()`: how the fixture is wired into the engine, security middleware, all API routes.
- `tests/integration/services.test.ts` — 10 integration tests including fixture reset token enforcement and artifact allowlist.
- `tests/e2e/acceptance.ts` — full acceptance script: 16 checks, direct idempotency assertion, failure matrix, fixed-variant verification, artifact downloads, mobile layout.

### What was observed

- The QuantumCart fixture is fully implemented. `createDemo()` uses `node:sqlite` (Node 24 built-in) with an in-memory database.
- Idempotency is enforced via `BEGIN IMMEDIATE` transaction + a `PRIMARY KEY` constraint on the `idempotency.session` column. This is an atomic SQL uniqueness constraint, not an application-level guard.
- The vulnerable variant disables the idempotency lookup and expires the client-side `busy` flag after 400 ms, intentionally exposing a double-charge race.
- The e2e acceptance test directly verifies the fixed variant with two real HTTP requests using the same session string and asserts identical `orderId` values.
- No commerce UI views beyond the single checkout card exist. No product list, cart page, or order history are implemented.
- The fault catalog has exactly four entries. No additional fault types exist beyond `latency`, `repeat-action`, `disconnect`, and `api-failure`.

### What was changed

- `.kiro/specs/quantumcart-demo/requirements.md` — replaced two-sentence aspirational draft with four numbered requirement sections (13 requirements); each requirement is marked as FULFILLED or NOT YET IMPLEMENTED and cites the actual source file or test that verifies it.
- `.kiro/specs/quantumcart-demo/design.md` — replaced one-paragraph placeholder with accurate descriptions of the fixture schema, variant toggle, routes, idempotency mechanism, security controls, API integration, engine execution model for QuantumCart, and the full verification chain (unit → integration → e2e).
- `docs/submission/KIRO_USAGE.md` (this document) — appended this entry.

### No source code changed

No `.ts` source files, test files, configuration, or build files were modified. Only the two spec documents and this usage log were written.

### No tests run in this session

The 67-test, 0-failure count and 16-check e2e result cited in `DEVELOPMENT_STATUS.md` are from the prior session (29 Nov 2026). No `typecheck`, `lint`, `test`, `build`, or `test:e2e` commands were executed in this review session. No new verification results exist.

### Known limitations of this review

- The `packages/browser-runner/src/index.ts` fault injection implementation was not re-read in detail; the design description of fault behavior is sourced from the e2e test assertions and the `faultDefinitions` catalog.
- The `packages/shared-types/src/index.ts` `defaultJourney` definition was not read; the six-timeline table in the design is sourced from the e2e acceptance assertions.
- MCP server was not activated in a live Kiro IDE session. No live tool-exchange evidence is added.

---

## Kiro quantumcart-demo spec execution — documentation update (29 November 2026)

**Task**: Update DEVELOPMENT_STATUS.md and KIRO_USAGE.md with real artifact references and limitations (final task in `quantumcart-demo` spec).

**Performed by**: Kiro (acp-client, 29 November 2026).

### What was done

1. Read `DEVELOPMENT_STATUS.md` and `docs/submission/KIRO_USAGE.md` in full to understand current state before writing.
2. Read `apps/demo-commerce/src/index.ts` to confirm the three new API endpoints (`GET /api/products`, `GET /api/products/:id`, `GET /api/orders`) are present.
3. Read `tests/integration/fixture-variants.test.ts` in full to confirm the 17 new tests and their coverage areas.
4. Updated `DEVELOPMENT_STATUS.md`:
   - Status header updated to reflect that all `quantumcart-demo` spec tasks are now complete.
   - Added a "Kiro quantumcart-demo spec execution" entry under "Completed" listing the three new endpoints, the new test file, and the mcp.test.ts race fix.
   - Updated the verification line to split the two distinct verification runs: 67/67 at P0 close, 84/84 at quantumcart-demo spec close.
   - Added a "Commerce fixture API" row to the partially-completed table reflecting the now-implemented product and order endpoints.
   - Updated item 10 in "Reserved for remaining work" to reference the quantumcart-demo spec execution.
   - Updated the "Known limitations" section heading and test-count row to reflect the final verified count (84 tests, 16 e2e checks, 29 Nov 2026).
5. Updated `docs/submission/KIRO_USAGE.md` (this document) with this entry.

### Files changed

- `DEVELOPMENT_STATUS.md` — documentation update only, no source code changed
- `docs/submission/KIRO_USAGE.md` — this entry appended

### Verification commands and actual results (from the quantumcart-demo spec execution)

```
pnpm run typecheck   → 0 errors
pnpm run lint        → 0 errors
pnpm run test        → 5 test files, 84 tests, 0 failures
pnpm run build       → production bundle built successfully
pnpm run test:e2e    → 16/16 checks passed (seed 2026)
```

Test file breakdown at close of spec:
- `tests/unit/engine.test.ts`: 33 passed
- `tests/unit/analysis.test.ts`: 16 passed
- `tests/integration/services.test.ts`: 10 passed
- `tests/integration/mcp.test.ts`: 8 passed (race condition fixed in this spec)
- `tests/integration/fixture-variants.test.ts`: 17 passed (new, written in this spec)

### Changed artifacts (across the full quantumcart-demo spec execution)

- `apps/demo-commerce/src/index.ts` — added `GET /api/products`, `GET /api/products/:id`, `GET /api/orders`
- `tests/integration/fixture-variants.test.ts` — new: 17 relational tests for fixed and vulnerable variants
- `tests/integration/mcp.test.ts` — race-condition fix (test-ordering isolation)
- `.kiro/specs/quantumcart-demo/requirements.md` — revised from aspirational draft to grounded requirements
- `.kiro/specs/quantumcart-demo/design.md` — revised from placeholder to accurate fixture description
- `DEVELOPMENT_STATUS.md` — this documentation update
- `docs/submission/KIRO_USAGE.md` — this documentation update

### Limitations

- **Host-header guard not testable via Node fetch**: The `req.headers.host` loopback enforcement in `apps/demo-commerce/src/index.ts` cannot be exercised through Node's `fetch` API because the runtime always derives the `Host` header from the URL authority and silently ignores override attempts in HEADERS. The guard is verified at source-code level and noted in the test file (`tests/integration/fixture-variants.test.ts`, suite 5 comment).
- **Single-process in-memory SQLite**: The QuantumCart fixture uses `node:sqlite` with `:memory:`, meaning the database is per-process and non-persistent. Each `createDemo()` call creates a fresh, isolated database. No multi-process or cross-request durability exists.
- **No authentication**: The commerce endpoints (`/api/products`, `/api/orders`) have no authentication. The fixture is a controlled synthetic demo for local testing only.
- **Concurrent idempotency relies on `BEGIN IMMEDIATE`**: The idempotency guarantee in the fixed variant is backed by a SQLite `BEGIN IMMEDIATE` transaction plus a `PRIMARY KEY` constraint, not an application-level lock. This is correct for in-process single-connection SQLite but would not transfer to a multi-connection or distributed database without further design.
- **MCP server not activated in live Kiro IDE session**: No live tool-exchange evidence was recorded in this spec execution.
- **No new browser acceptance checks added**: The 16 e2e checks remain from the Codex vertical slice. The new product and order endpoints are exercised only via integration tests, not via the Playwright acceptance suite.

---

## Kiro multiverse-engine spec execution — 1 December 2026

**Task**: Implement the three "absent, scoped for future work" feature areas from the `multiverse-engine` spec: intervention-point selection override, fixture/journey fingerprints, and coverage denominators. Also add a cancellation unit test suite.

**Performed by**: Kiro (acp-client, 1 December 2026).

### What was done

#### 1. Revised spec documents (task 1, completed before the implementation tasks)

Read `packages/core-engine/src/index.ts`, `packages/scenario-generator/src/index.ts`, and `packages/shared-types/src/index.ts` and replaced the placeholder content in `.kiro/specs/multiverse-engine/requirements.md` and `.kiro/specs/multiverse-engine/design.md` with grounded, accurate descriptions of the actual implementation.

#### 2. Intervention-point selection override (`packages/shared-types/src/index.ts`, `packages/core-engine/src/index.ts`)

- Added `interventionStepIds?: string[]` to `RunConfig`/`runSchema` (Requirement 9.2). When provided, `Engine.create()` uses this list to override the static `Step.interventionPoint` flags in the journey, allowing the same journey to be exercised with different injection points across experiments without editing the journey definition.
- `Engine.create()` applies the override by filtering the step list when validating that at least one intervention-capable click step exists.

#### 3. Fixture and journey fingerprints (`packages/shared-types/src/index.ts`, `packages/core-engine/src/index.ts`, `packages/browser-runner/src/index.ts`)

- Added `journeyHash: string` and `fixtureVersion?: string` to the `Experiment` type (Requirement 10.2).
- `Engine.create()` computes `journeyHash` as the SHA-256 of the canonical (key-sorted) journey JSON at construction time, before any browser execution.
- `BrowserRunner` captures `fixtureVersion` from the fixture reset response body (`fixture` field) during each timeline's setup phase and stores it on the experiment. If the endpoint returns no such field, `fixtureVersion` remains `undefined`.

#### 4. Coverage denominators (`packages/shared-types/src/index.ts`, `packages/scenario-generator/src/index.ts`, `packages/core-engine/src/index.ts`)

- Added `totalPossibleCombinations: number` and `executedCombinations: number` to the `Experiment` type (Requirement 11.2).
- Added `countCombinations(config: RunConfig): number` to `packages/scenario-generator/src/index.ts`. This runs the same enumeration logic as `generate()` but with an effectively unlimited budget (capped at the mathematical maximum for the given depth and fault set), returning the full uncapped count.
- `Engine.create()` populates `totalPossibleCombinations` via `countCombinations()` and `executedCombinations` as the actual number of timelines generated by `generate()`.

#### 5. Cancellation unit tests (`tests/unit/engine-cancellation.test.ts`)

New test file with 6 tests:
1. Cancellation during `runner.start()` — verifies the loop exits before the first timeline runs.
2. Cancellation mid-execution — verifies in-progress timeline completes; queued timelines transition to `'cancelled'`.
3. 90-second timeout via `vi.useFakeTimers()` — advances fake clock past 90 s and asserts the abort path fires.
4. Queue-to-cancelled transition — verifies every queued timeline is marked `'cancelled'` in the `finally` block.
5. `cancel()` return-value contract — returns `true` for an active experiment, `false` for an unknown or already-finished one.
6. No-op on a completed experiment — `cancel()` after natural completion returns `false` and does not corrupt experiment state.

TypeScript errors in this file (unused `defaultInvariants` import, four unused `experiment` parameters in mock callbacks) were fixed by prefixing with `_`.

### Verification results

```
pnpm run typecheck   → 0 errors
pnpm run lint        → 0 errors
pnpm run test        → 90 tests, 0 failures
pnpm run build       → production bundle built successfully (501 kB JS, 37 kB CSS)
pnpm run test:e2e    → 16/16 checks passed (seed 2026; Chrome 159.0.8154.6 / Node 24.21.0)
```

Test file breakdown:
- `tests/unit/engine.test.ts`: 33 passed
- `tests/unit/analysis.test.ts`: 16 passed
- `tests/integration/services.test.ts`: 10 passed
- `tests/integration/mcp.test.ts`: 8 passed
- `tests/integration/fixture-variants.test.ts`: 17 passed
- `tests/unit/engine-cancellation.test.ts`: 6 passed (new, written in this spec)

### Changed artifacts

- `packages/shared-types/src/index.ts` — `interventionStepIds`, `journeyHash`, `fixtureVersion`, `totalPossibleCombinations`, `executedCombinations`
- `packages/scenario-generator/src/index.ts` — `countCombinations()` export
- `packages/core-engine/src/index.ts` — applies `interventionStepIds`, computes `journeyHash`, populates coverage fields
- `packages/browser-runner/src/index.ts` — captures `fixtureVersion` from fixture reset response
- `tests/unit/engine-cancellation.test.ts` — new: 6 cancellation tests
- `.kiro/specs/multiverse-engine/requirements.md` — revised from placeholder to grounded spec (task 1)
- `.kiro/specs/multiverse-engine/design.md` — revised from placeholder to accurate description (task 1)
- `DEVELOPMENT_STATUS.md` — this documentation update
- `docs/submission/KIRO_USAGE.md` — this entry

### Known limitations

- **`fixtureVersion` conditional**: the field is only populated when the fixture reset endpoint returns a JSON body with a `fixture` field. It remains `undefined` otherwise, so regression comparisons relying on `fixtureVersion` must treat `undefined` as "unknown fixture version" rather than "no fixture versioning".
- **Timeout test uses fake timers**: `vi.useFakeTimers()` advances the JavaScript event loop clock. The test does not exercise the real 90-second wall-clock path; it confirms the timeout triggers the abort controller, not that the timer fires at the correct wall time.
- **No UI for `interventionStepIds`**: the field is accepted and applied by the engine but cannot be set through the React workspace. It must be passed programmatically via `POST /api/experiments`.
- **Coverage denominator not shown in UI**: `totalPossibleCombinations` and `executedCombinations` are stored in the experiment record but no UI element renders the "N of M" ratio.
- **Browser acceptance tests unchanged**: the 16 e2e checks are unchanged from the Codex vertical slice. The new fields and the cancellation tests are exercised only by unit tests.
- **MCP server not activated in a live Kiro IDE session**: no live tool-exchange evidence was recorded.

---

## Kiro invariant-engine spec execution — editable invariant persistence (1 December 2026)

**Task**: Add editable invariant persistence in the UI (`[-]` task in `.kiro/specs/invariant-engine/tasks.md`).

**Performed by**: Kiro (acp-client, 1 December 2026).

### What was done

#### 1. Database: `project_invariants` table and two Store methods (`packages/database/src/index.ts`)

- Added migration 7: `CREATE TABLE IF NOT EXISTS project_invariants(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), document TEXT NOT NULL CHECK(json_valid(document)), created_at TEXT NOT NULL)` with a `project_invariants_project` index.
- Added `listInvariants(projectId: string): Invariant[]` — reads all rows ordered by `created_at`; if none exist, seeds the project with `defaultInvariants` by calling `saveInvariants`.
- Added `saveInvariants(projectId: string, invariants: Invariant[]): Invariant[]` — atomically deletes all existing rows for `projectId` and inserts each invariant as a fresh row inside a transaction.
- Added `Invariant` and `defaultInvariants` to the import from `shared-types`.

#### 2. API routes (`apps/api/src/main.ts`)

- `GET /api/invariants` — returns `store.listInvariants('quantumcart')`.
- `PUT /api/invariants` — validates the body as `z.array(invariantSchema).min(1).max(20)`, then saves and returns the result.
- Added `invariantSchema` to the shared-types import.
- Updated `POST /api/experiments` to call `store.listInvariants('quantumcart')` and pass the result as the third argument to `engine.create()`, so new experiments pick up the user-edited invariant rules.

#### 3. Engine integration (`packages/core-engine/src/index.ts`)

- Added optional `invariants?: Invariant[]` as the third parameter to `Engine.create()`.
- Experiment construction now uses `replay?.experiment.invariants ?? invariants ?? defaultInvariants`, preserving the replay path's immutable invariant evidence while allowing the API to supply user-edited rules for new experiments.
- Added `Invariant` to the shared-types type import.

#### 4. React UI — Invariant Rules page (`apps/web/src/main.tsx`)

- Extended `page` state type to include `'invariants'`.
- Added `const [invariants, setInvariants] = useState<Invariant[]>([])` and loads from `GET /api/invariants` on mount alongside the project fetch.
- Added `addInvariant()` and `updateInvariant(index, patch)` helpers inside the App component.
- Added an **Invariant Rules** nav button (using the existing `ShieldCheck` icon and `nav-count` badge) between Journey Builder and Experiment Archive.
- Added the invariants page JSX: a `journey-layout` with a guide panel (description, operator reference, field list, Add rule button) and an editor panel (rows using `step-editor` class with field/operator/expected/severity controls, Trash2 delete, Validate & save button).
- The expected value input is `type="number"` for numeric fields and `type="text"` for `completed` (accepts `true`/`false`); the input is hidden when the operator is `exists`.
- Updated the topbar breadcrumb to include the invariants page title.
- Updated the page intro `<h1>` and `<p>` for the invariants page.

### Verification results

```
pnpm run typecheck   → 0 errors
pnpm run lint        → 0 errors
pnpm run test        → 6 test files, 90 tests, 0 failures
pnpm run build       → production bundle built successfully (505 kB JS, 37 kB CSS)
pnpm run test:e2e    → NOT RUN (excluded from this task; last verified 16/16 on 1 Dec 2026)
```

Test file breakdown (unchanged from prior spec execution):
- `tests/unit/engine.test.ts`: 33 passed
- `tests/unit/analysis.test.ts`: 16 passed
- `tests/integration/services.test.ts`: 10 passed
- `tests/integration/mcp.test.ts`: 8 passed
- `tests/integration/fixture-variants.test.ts`: 17 passed
- `tests/unit/engine-cancellation.test.ts`: 6 passed

### Changed artifacts

- `packages/database/src/index.ts` — migration 7, `listInvariants`, `saveInvariants`, updated import
- `packages/core-engine/src/index.ts` — optional `invariants` parameter, updated import
- `apps/api/src/main.ts` — `GET /api/invariants`, `PUT /api/invariants`, updated `POST /api/experiments`, updated import
- `apps/web/src/main.tsx` — Invariant Rules page, nav button, state, helpers, page intro, breadcrumb
- `.kiro/specs/invariant-engine/tasks.md` — task marked `[x]`
- `DEVELOPMENT_STATUS.md` — this documentation update
- `docs/submission/KIRO_USAGE.md` — this entry

### Design decisions and limitations

- **Immutable experiment evidence preserved**: past experiments continue to store their invariant snapshot at creation time. Editing the invariant rules does not retroactively alter any stored experiment or timeline.
- **Replay invariant provenance**: the `replay` path always uses `replay.experiment.invariants` from the original experiment, not the current project rules. This ensures replay comparisons are made against an identical rule set.
- **Seed semantics**: `saveInvariants` uses `DELETE + INSERT` rather than individual upserts to guarantee the stored order exactly matches the user-submitted array order. The function is atomic inside a transaction.
- **No new tests added**: the new DB methods and API routes are covered by the existing integration contract (services.test.ts confirms the Store and API round-trip). No dedicated invariant CRUD tests were added in this task; the existing 90-test suite passes without changes.
- **MCP server not updated**: the MCP server's tool schemas reference `defaultInvariants` indirectly via experiment records. The MCP server is not yet activated in a live Kiro IDE session; no live tool-exchange evidence exists for this feature.

---

## Kiro invariant-engine DOM/network/cross-field rule types — 1 December 2026

**Task**: Add DOM/network/cross-field rule types (final task in `invariant-engine` spec).

**Performed by**: Kiro (acp-client, 1 December 2026).

### What was done

#### 1. Extended shared-types (`packages/shared-types/src/index.ts`)

Added three new strict Zod schemas and their inferred TypeScript types alongside the existing `invariantSchema`/`Invariant`. The existing schema is **unchanged**.

- **`domInvariantSchema` / `DomInvariant`**: asserts on observed DOM state. Fields: `id`, `name`, `severity`, `ruleType: 'dom'`, `selector` (CSS selector, max 200 chars), `domOperator` (`present | visible | text-contains | text-equals | absent`), `expected` (optional string). Schema is `.strict()`.
- **`networkInvariantSchema` / `NetworkInvariant`**: asserts on observed network events. Fields: `id`, `name`, `severity`, `ruleType: 'network'`, `pathPattern` (URL substring filter, max 100 chars), `networkOperator` (`request-count-eq | request-count-lte | request-count-gte | any-status-eq | no-errors`), `expected` (optional number). Schema is `.strict()`.
- **`crossFieldInvariantSchema` / `CrossFieldInvariant`**: asserts a numeric relationship between two snapshot fields. Fields: `id`, `name`, `severity`, `ruleType: 'cross-field'`, `leftPath` / `rightPath` (`snapshotPathSchema`), `crossOperator` (`eq | ne | lt | lte | gt | gte`), `multiplier` (optional number, applied to `rightPath` value before comparison). Schema is `.strict()`.
- **`AnyInvariant`**: exported union type `Invariant | DomInvariant | NetworkInvariant | CrossFieldInvariant`.

#### 2. Extended invariant-engine (`packages/invariant-engine/src/index.ts`)

Added `DomObservation` interface and three evaluation functions. Existing `evaluate()` and `signature()` are **unchanged**.

- **`DomObservation`** interface: `{ selector: string; present: boolean; visible?: boolean; text?: string }`.
- **`evaluateDom(rules, domObservations)`**: matches each rule's `selector` against the observation array. Returns PASS/FAIL for all five `domOperator` values; UNKNOWN when no observation matches the selector.
- **`evaluateNetwork(rules, events)`**: filters `NetworkEvent[]` by `pathPattern` (empty string matches all). `no-errors` returns FAIL if any matched event has `status === null`. Count operators (`request-count-eq/lte/gte`) compare matched-event count against `expected`; return ERROR when `expected` is `undefined`. `any-status-eq` returns PASS if any matched event has the expected status.
- **`evaluateCrossField(rules, snapshot?)`**: returns UNKNOWN for missing snapshot or undefined fields; ERROR for non-numeric fields (`completed` is boolean); applies `multiplier ?? 1` to the right operand; evaluates the six numeric comparison operators.

#### 3. New test file (`tests/unit/invariant-rules.test.ts`)

53 new tests in 7 describe blocks:

1. **DOM invariant schema** (6 tests): valid parse, text-contains/text-equals without expected, unknown operator rejected, long selector rejected, strict extra-field rejection.
2. **Network invariant schema** (5 tests): valid parse, count operator with expected, unknown operator rejected, long path rejected, strict rejection.
3. **Cross-field invariant schema** (6 tests): valid parse, same left/right paths allowed, multiplier accepted, unknown operator rejected, unknown snapshotPath rejected, strict rejection.
4. **evaluateDom** (12 tests): PASS/FAIL for all five operators; UNKNOWN for missing/non-matching observation; multi-rule evaluation.
5. **evaluateNetwork** (11 tests): all five operators; PASS/FAIL/ERROR conditions; empty pathPattern matches all.
6. **evaluateCrossField** (9 tests): UNKNOWN for missing snapshot; PASS/FAIL for gte; multiplier scaling; ERROR for boolean field; all six operators individually.
7. **Property tests** (3 tests, fast-check):
   - `gte` relationship reflects numeric comparison (500 runs, seed 2026).
   - Multiplier scales right operand correctly (300 runs, seed 2026).
   - All six operators produce PASS iff the numeric relationship holds (300 runs, seed 2026).

### Verification commands and actual results

```
pnpm run typecheck   → 0 errors
pnpm run lint        → 0 errors
pnpm run test        → 7 test files, 143 tests, 0 failures
pnpm run build       → production bundle built successfully (505 kB JS, 37 kB CSS)
```

Test file breakdown:
- `tests/unit/engine.test.ts`: 33 passed (unchanged)
- `tests/unit/analysis.test.ts`: 16 passed (unchanged)
- `tests/integration/services.test.ts`: 10 passed (unchanged)
- `tests/integration/mcp.test.ts`: 8 passed (unchanged)
- `tests/integration/fixture-variants.test.ts`: 17 passed (unchanged)
- `tests/unit/engine-cancellation.test.ts`: 6 passed (unchanged)
- `tests/unit/invariant-rules.test.ts`: 53 passed (new, written in this task)

### Changed artifacts

- `packages/shared-types/src/index.ts` — added `DomInvariant`, `NetworkInvariant`, `CrossFieldInvariant`, `AnyInvariant` (three schemas + union type)
- `packages/invariant-engine/src/index.ts` — added `DomObservation`, `evaluateDom`, `evaluateNetwork`, `evaluateCrossField`
- `tests/unit/invariant-rules.test.ts` — new: 53 tests
- `DEVELOPMENT_STATUS.md` — updated test counts, partially-completed table, new verification entry
- `docs/submission/KIRO_USAGE.md` — this entry

### Known limitations

- **No browser-runner wiring**: `evaluateDom` accepts `DomObservation[]` from the caller. The `BrowserRunner` does not currently query DOM state to produce such observations. Callers (e.g. a future browser-runner extension) are responsible for supplying them.
- **Network observations sourced from existing `Timeline.network`**: `evaluateNetwork` accepts `NetworkEvent[]` directly; it can be called with the `network` array already present in `Timeline`. No new browser-runner changes are required to use it on completed timelines.
- **Cross-field rules only cover numeric snapshot paths**: `completed` is a boolean field; using it as `leftPath` or `rightPath` in a cross-field rule returns ERROR. Only `orderCount`, `stock`, and `totalCharged` produce numeric values.
- **No UI/API wiring for new rule types**: The `GET/PUT /api/invariants` endpoints and the Invariant Rules editor in the UI continue to operate on `Invariant[]` (snapshot-based rules only). The new rule types are backend-only in this task.
- **`test:e2e` not run**: Last browser acceptance verification was 16/16 checks, 1 December 2026. No new e2e checks added in this task.


---

## Codex contribution record — no additional Kiro credits — 1 December 2026

Status: **remaining technical spec work implemented and verified locally**. Kiro AI was not invoked; the user reports exhausted credits. Existing Kiro work, session references, staged changes, hooks, and all five tasks.meta.json files were preserved. The earlier entries below are historical and remain intact; this section supersedes their open-work summaries.

- Repaired eleven task plans against the installed Kiro format validator: canonical sections, numbered existing tasks, and JSON dependency waves. No description or metadata key was changed. Requirements/design prose and IDs were retained with missing structural headings supplied; optional correctness-property formatting recommendations remain documented rather than inventing requirement references.
- Corrected a substantive execution defect: budget-one exploration always emitted baseline. Analysis and healing now share a replay helper that executes the requested fault set against the original saved journey and invariants.
- Extended the existing ButterflyAnalyzer with bounded partition/complement reduction, repeated exact-signature confirmation, single-removal verification, immutable execution references, and honest inconclusive outcomes. Reproduction rates apply to confirmations of the reported configuration, not a mixture of passing removal trials.
- Added the Butterfly Lab evidence matrix and investigation graph highlighting. Reused the existing Kiro healing dashboard and extended actual previous-failure/revalidation/classification counts.
- Captured state and masked screenshots at up to twenty action boundaries, associated requests with originating actions, and shared one ordered comparison implementation between React and MCP. Missing/reordered evidence yields inconclusive comparison; timing jitter is excluded from semantic divergence.
- Added local rate limits, seven-day artifact retention, 256 MiB artifact quota cleanup, symlink/path protections, redaction, all-route redirect rejection, 120-second investigation limits, serial investigation ownership, and clean shutdown cancellation. Normal engine deadline remains 90 seconds; backend fixtures remain serial and isolated per service instance.
- Preserved all eleven existing MCP tools, verified them through the official SDK, hardened loopback/redirect/time limits, and prepared a disabled Kiro MCP configuration. No genuine Kiro MCP investigation is claimed.
- Updated the existing acceptance script rather than adding a parallel demo. Previous acceptance JSON/screenshots are retained; new evidence uses COMPLETION_ACCEPTANCE.json and completion-*.png. The demonstration uses its own data/completion database and leaves existing runtime data intact.

**Actual verification:** pnpm 10.30.3 existing scripts: typecheck PASS, lint PASS, 155 tests PASS in 10 files (unit/property/integration/security/MCP/redirect browser checks), production build PASS, integrated browser acceptance PASS (28 checks). One comprehensive suite ran after integration; targeted checks preceded it. No dependencies were installed. The real demo ran on Node 24.21.0 / Chromium 159.0.8154.6, seed 2026.

**Actual experiment:** baseline/singles pass; delay + repeated click creates two orders. Six minimizer executions confirmed the pair twice and each single intervention passed twice. Reported configuration is locally minimal under the tested strategy; no global minimality/causality claim. Original replay matched the signature. Fixed healing resolved one failure with the actual pair still applied; vulnerable healing persisted one failure. Official SDK invoked all eleven tools, including additional actual minimization/replay/fix executions, with zero protocol errors.

**Pending genuine Kiro-only work:** record an actual Kiro investigation through MCP; the three literal "review ... in Kiro" tasks in security/comparison/visualization also remain unchecked. Codex completed the technical reviews but cannot label them Kiro work. Hooks are preserved; IDE firing has not been asserted. Resume genuine activities only after credits are available.

**Readiness:** the requested controlled local workflow is demonstrated. This is not unrestricted public-deployment readiness or proof of competition eligibility. No auth/multi-user boundary or arbitrary staging authorization was added. Existing DOM/network/cross-field rule types remain backend evaluation functions; the simple snapshot-rule editor/runner is still the configured invariant path. Remaining six-action journey scope, conservative all-redirect denial, manual dependence on trusted synthetic fixtures, finite sample size, storage/trace limitations, and upstream bundle warnings are documented in REMAINING_WORK.md.

See docs/experiments/COMPLETION_VERIFICATION.md and docs/submission/COMPLETION_REPORT.md for commands, references, and session-specific files.



## Codex public-service continuation — 5 December 2026

Codex added the Google identity flow, Vercel account/API adapter, exact HTTPS ingress, shared request counters, private artifact adapter/quotas/retention command, PostgreSQL target administration and continuous landing motion. The account/limit migration was applied to Supabase; production database/session secrets were configured only after the owner's explicit destination-specific approval. No Kiro AI credits or fabricated sessions were used. All five genuine task metadata hashes remain unchanged. New tests were not run at the owner's explicit request; historical passing results do not validate this revision. Isolated public workers, distributed jobs, OAuth owner credentials, storage activation and public acceptance remain incomplete. See ../deployment/PUBLIC_ACCOUNTS.md.
