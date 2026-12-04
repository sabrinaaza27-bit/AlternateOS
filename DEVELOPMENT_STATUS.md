# Development status

## Public account/API implementation — 5 December 2026

At the user's request, Codex continued the existing application without new test-suite runs. Removed the landing pause/stop control and enabled automatic repeating motion while retaining OS reduced motion. Added Google identity linking through the existing account/session system, a Vercel entry point for the same Express routes, strict configured HTTPS ingress, persistent PostgreSQL request limits, polling-aware workspaces and private evidence upload/read/quota/retention integration. The operator target-approval command now supports the selected PostgreSQL database. All five genuine Kiro task metadata files retain their original hashes; no Kiro AI was invoked.

The account/limit migration was actually applied to Supabase as 20261204180239. The owner explicitly approved exporting the database connection and session key to the designated Vercel project after automatic approval review required that specific consent. Five server-only production variables were successfully configured without exposing their values. Google/GitHub OAuth credentials were not supplied. Private bucket/service credential activation and automatic retention scheduling remain pending.

Public Chromium execution, durable distributed job leases/admission/recovery, provider isolation and the deployed experiment workflow are still incomplete. The public account/API runtime rejects browser execution with 503 before creating jobs; local engines remain preserved. No new paid subscription was activated. New code has not been typechecked, linted or tested in this continuation, by explicit owner instruction. Earlier successful test reports apply to their recorded revisions, not these new changes. The Vercel production release dpl_6Wu12cS1TuHz1KCeK6KhxSq35gRa is READY at https://alternate-os.vercel.app with Vercel Authentication retained. The initial pnpm-lock mismatch was corrected by selecting the existing npm lockfile/toolchain. This is a successful provider build/deployment, not a new runtime acceptance result. Git push is handled separately. Evidence: docs/experiments/PUBLIC_ACCOUNTS_RELEASE.json. See docs/deployment/PUBLIC_ACCOUNTS.md.

## Latest landing page deployed — 5 December 2026

At the user's explicit request to deploy now, Codex published the reviewed frontend-only source snapshot through CLI login verified as sagabeger4-7347 to existing alternate-os project prj_fq8i0TP7A28xJQS1djBfBAq2iYP6. Deployment dpl_7bFgPJHDUSCrcJmWFXmcMk4EnUbS is READY and assigned to https://alternate-os.vercel.app. The new cinematic landing page and honest unavailable /app state are now released. Local preview build and all 14 browser checks passed immediately before release. Vercel Authentication remains enabled: remote HTTP redirected to Vercel SSO; no successful remote rendered-browser claim is made. No credential was uploaded, no GitHub push occurred and the public backend/worker were not deployed. Evidence: docs/experiments/LANDING_VERCEL_DEPLOYMENT.json.

Remaining: private browser worker image/control/egress validation; durable job admission/leases/cancellation/recovery; private artifact storage and quota/retention; public API/HTTPS Host/Origin/session/WebSocket integration; Google OAuth and owner GitHub configuration; complete deployed browser-to-API-to-Supabase-to-worker acceptance. The repository's verified Supabase API path does not by itself connect this static deployment to a backend. No new subscription was added.

## Supabase access restored and API persistence verified — 5 December 2026

The connected account can now access the correct AlternateOS project. The previously denied preserve_record_order migration was actually applied as 20261204172705; the local filename matches provider history. All seven live PostgreSQL/Store/API tests passed, including registration/session authentication through the existing Express routes, project ownership, nested rollback and concurrent transactions. Synthetic records were rolled back: zero users and experiments remain. All 21 tables retain RLS; the security check completed with no warning/critical findings. Evidence: docs/experiments/SUPABASE_ACCESS_RESTORED.json.

The existing API can explicitly select PostgreSQL via ALTERNATEOS_DATABASE=postgres; SQLite remains the default and no local data was imported. The public fixture is prohibited in PostgreSQL mode. The prior access blocker is resolved. Public job admission/worker/browser image, persistent artifacts, exact HTTPS ingress/session behavior and OAuth still require implementation and full deployed acceptance. No Vercel deployment, Git push or paid service activation was performed. Earlier blockers below are historical.

## Async persistence continuation — 5 December 2026

The existing Store/WorkspaceData, auth, target-policy and engine consumers now await persistence through one SqlDatabase contract. SQLite remains the default; its async transaction slot prevents cross-request interleaving. PostgreSQL reuses the same business methods and bounded transaction owner. Admission is serialized and cancellation is checked after status persistence before the next browser action. Local regression: 186 passed, zero failed, six opt-in external tests skipped. Typecheck/lint and production build passed during this integration; The full product browser revalidation passed 15 checks on actual loopback HTTP with zero errors, including real minimization and resolved/persistent healing.

**Not ready to deploy:** the real remote Store probe rolled back after the existing schema lacked the insertion-order column. The preserve_record_order migration was created with the official Supabase CLI, but applying it was denied by connector permission. The owner is checking schema access. The pending migration is not recorded as applied, runtime selection remains SQLite, and public worker/API/artifact/OAuth integration remains incomplete. The user authorized Vercel deployment only after readiness; no new deployment or Git push occurred.

A real temporary Vercel Hobby worker environment was tested: 1 vCPU/2 GB, deny-all network, no exposed routes or supplied credentials, nonpersistent, 120-second cap. Loopback worked and the outbound probe was blocked. It had no Playwright/Chromium; this is infrastructure evidence only. The session was stopped and stop status verified. No subscription was added.

## Existing Vercel + Supabase stack continuation — 4 December 2026

The owner selected the existing Vercel/Supabase accounts without an additional subscription; Render is not the selected host. A shared bounded async PostgreSQL transaction owner now powers the real connection verifier. The combined suite passed **191/191 tests, zero skipped**, including five real Supabase transaction/isolation tests. Original local runtime behavior remains preserved. Evidence: docs/experiments/SUPABASE_TRANSACTIONS.json.

The running Store is still SQLite. Public persistence/worker/ingress/OAuth integration remains incomplete. Vercel Sandbox is a possible isolated worker within documented Hobby quotas, but the actual Vercel billing plan/remaining quota was not exposed by the connector and the dashboard required sign-in. No Sandbox, paid plan, new subscription, image publication, Git push or Vercel deployment was activated. See docs/deployment/VERCEL_SUPABASE_PUBLIC.md for the selected architecture and actual gates.

## Cinematic landing page and Supabase preparation — 4 December 2026

Codex replaced the existing short landing page in place with a responsive multiverse narrative, bounded GSAP/ScrollTrigger + Lenis motion, six-stage story, clearly illustrative butterfly interaction, authentic historical workspace showcase and functional Launch App navigation. The existing workspace implementation was moved intact behind lazy loading. Original engines, authentication, authorization, account/project state, GitHub setup and MCP tools remain preserved. No Kiro AI was invoked and all five genuine task metadata hashes remain unchanged.

Actual final validation: typecheck/lint/build PASS; 186 unit/property/integration/security/MCP tests PASS; local landing browser 14 PASS; frontend-only preview browser 14 PASS; full product browser 15 PASS. Desktop/tablet/mobile and reduced-motion screenshots are real; initial desktop CLS was 0 locally. Final requested web-design-guidelines review is documented in docs/architecture/LANDING_DESIGN.md. See docs/experiments/LANDING_VERIFICATION.md for commands, corrections, file summary and evidence.

The user selected the existing Supabase AlternateOS project jgzhfjrlefbswpnqmcvj. Two actual versioned migrations prepared its private 21-table schema; all tables have RLS and no anonymous/authenticated frontend read access. Transactional database checks rolled back all synthetic rows. The real repository pg connection passed with verified TLS after adding the provider CA and correcting copied placeholder brackets in the owner's private connection string. No passwords were printed. No paid upgrade was activated.

**Public release remains incomplete:** schema/driver preparation does not replace the running SQLite Store. Async PostgreSQL persistence, isolated private worker, HTTPS ingress/session handling and OAuth remain pending. No commit, GitHub push or Vercel redeployment occurred; the existing HTTPS frontend still serves its previous release. See docs/deployment/SUPABASE_SETUP.md and the updated remaining-work summary.

## Initial HTTPS frontend deployment — 4 December 2026

At the user's explicit selection of an initial frontend release, Codex deployed the existing frontend to https://alternate-os.vercel.app. Vercel deployment dpl_G4QosWGQ3Qu1kj7huKYDVmQNf8b3 is READY. The package.json BOM was removed, Node 24.x selected, and vercel.json plus a dedicated frontend-only build mode added. The shared landing page clearly states that backend, account sign-in, persistence and experiments remain unavailable; no API/worker or fixture was deployed. Existing Vercel access protection remains enabled.

Actual verification: typecheck, lint and both preview/normal builds PASS; local preview browser acceptance PASS (5 checks, no API/WS calls or page errors); normal onboarding regression PASS (9 checks). Authenticated remote HTTP checks returned 200 for the page, direct app route and matching JavaScript asset, and 404 for the unimplemented Google callback. Remote browser/anonymous-public access is not claimed. See docs/deployment/VERCEL_FRONTEND.md and docs/experiments/VERCEL_DEPLOYMENT.json. No commit, GitHub push, paid infrastructure or Kiro AI usage was performed for this deployment. Earlier entries retain their original scope and history.

## Personal workspace and guided onboarding — 4 December 2026

Codex redesigned the existing personal workspace in place. Overview now presents “Your workspace.”, four shared connection cards, actual project records and a meaningful empty state. Projects, Activity, Integrations, Account Settings, account menu and workspace settings remain real navigation. The original project dashboard/graph/floating inspector/console and testing engines are retained.

New Project opens a cancellable method picker. Website onboarding enters application details, requests account-scoped authorization if needed, validates the approved running target, and only then atomically creates a project/environment or attaches to an existing owned project. Five-minute verification proofs are account-bound and repeated submission is idempotent. Failed/cancelled flows create no project. Migration 10 persists target authorization requests and explicit local-operator decisions in the existing database; normal users do not edit backend environment variables or grant themselves access. The administrator CLI suppresses application-restart recovery while inspecting the live database, so it does not interrupt running jobs.

GitHub onboarding reuses current App authorization, authorized repository/branch metadata and encrypted credentials. Authorization resume stores only bounded non-secret account-scoped form state. Live GitHub credentials remain unavailable. Upload is honestly unavailable without isolated worker infrastructure. Demo is optional and only available for an explicitly configured, account-approved owner target; no new user-facing demo application or automatic demo project was added.

Actual verification and screenshots are recorded in docs/experiments/ONBOARDING_VERIFICATION.md. Approved process/network permission now permits live loopback browser checks; earlier restricted-environment failures below remain historical. The full generic product browser acceptance passed 15 checks (real baseline/single/pair outcomes, comparison, minimization, replay, updated-environment healing, multiple projects and account isolation). Current unit/property/integration/security/MCP and focused workspace results are in the new report. No public readiness or live GitHub claim is made.

No commit/push/deployment or Kiro AI use was performed. Existing uncommitted work, specs, hooks, session evidence and all five genuine task-metadata hashes remain preserved.

## Product expansion by Codex — 4 December 2026

The latest master product request extends the existing engines and approved UI in the canonical Kiro repository. Normal startup now serves a real authenticated product with empty personal workspaces, persistent multiple projects, project/environment/scenario ownership, generic browser rules and target grants. QuantumCart is retained solely as an explicit internal regression mode; previous completion and UI evidence below remain historical.

Implemented: password/session authentication, CSRF, account-scoped MCP tokens, migration 9, project CRUD/archive/switching, authorized environments, scenario/rule management, generic pinned HTTP browser transport, per-action observations, existing engine queue/ownership and per-account execution limits, updated-environment healing, owner-filtered API/WS/artifacts/reports, GitHub App authorization/metadata code, opt-in local recorder, and the workspace/project UI. Source upload/build/execution stays omitted. Shared engine, analysis, comparison, migrations and contracts are reused; no dependencies were added.

**Actual validation:** typecheck PASS; lint PASS; build PASS. Full suite: **139 passed / 30 failed / 169 total**, in 13 files (9 passing/4 failing). The same 30 local-network failures were present in the pre-change baseline (125 passed / 30 failed). All **14 new tests pass**, including real authentication/SQL/HTTP middleware, owner isolation, existing artifact access, CSRF, session/token revocation, stale scenario rejection, WebSocket upgrade/frame filtering and official SDK stdio tool-schema discovery. In-process HTTP tests do not verify live TCP/DNS/TLS.

**Blocked acceptance:** product Chromium with sandbox enabled exits at launch (2147483651); the preserved fixture browser acceptance reaches navigation but gets ERR_NETWORK_ACCESS_DENIED. Node loopback connections fail EACCES. No new product browser success, independent-target execution matrix, recorder screenshot or live GitHub authorization is claimed. A request for additional process permission was automatically rejected by this session's approval policy. A syntax error in the last rule-schema edit was caught during the first validation attempt, corrected, and the final checks rerun; earlier failed logs remain in ignored work storage.

**Readiness: partial local product implementation, not independent-user/public readiness.** GitHub credentials and owner staging URLs were not supplied. Public worker/container/egress/CPU/memory/disk boundaries and the full acceptance gate remain unverified/unimplemented. See docs/submission/PRODUCT_REPORT.md, docs/experiments/PRODUCT_VERIFICATION.md, and docs/deployment/PRODUCT_SETUP.md for the capability matrix, actual commands, migration and setup.

No Kiro AI was invoked, no genuine Kiro-only task was checked, and all five task-metadata hashes remain unchanged. No commit, push, publish or deployment was performed for this product expansion. Earlier GitHub synchronization/push entries apply only to the prior completed work.

## Kiro workspace synchronization — 4 December 2026

At the user's request, Codex synchronized the 17 UI/source/documentation/evidence files from the approved OneDrive workspace into the existing folder identified by Kiro's workspace record. Changed files and the previous Git index were backed up before copying. All five genuine Kiro task metadata files retain their original hashes; the existing data directory was retained. Typecheck, lint, and production build passed again in the Kiro workspace. This synchronization changes no engine code and uses the UI's recorded 35-check browser acceptance from 2 December; no new browser run or Kiro AI investigation is claimed. The user explicitly authorized publishing the accumulated implementation and UI work to the existing GitHub repository.

## Codex UI redesign — 2 December 2026

Applied the approved AlternateOS mockup to the existing React application in the selected workspace. The previously empty workspace was populated from the existing local implementation; the original checkout was left intact. Existing APIs, engine implementations, actual execution records, Kiro specifications, and session metadata were retained.

- Replaced the workspace shell and stylesheet with the dark sidebar/header/KPI/graph/console layout and a detached rounded inspector. Preserved graph selection, filtering, live execution states, analysis, comparison, replay, evidence downloads, journey editing, invariant editing, and healing.
- Added focused presentation components for persisted metrics, the four functional console tabs, and reusable stored timeline lists. Added Overview, Bugs, Reports, and Settings navigation. Existing archive and healing pages appear as Experiments and Fixes; the existing configuration controls moved into Settings.
- Metrics and cumulative sparklines derive from loaded execution records. Reproduced Bugs deduplicates confirmed replay signatures; Verified Fixes counts matching passing fixed-variant executions, not code repairs. Missing observations remain unavailable.
- Verified keyboard graph selection and console tab navigation, inspector close/reopen, navigation, console filtering, detached desktop spacing, and responsive stacking. No dependencies or external font requests were added. Hash comparison confirmed all five Kiro task metadata files unchanged.

**Actual verification:** `npm run typecheck` PASS; `npm run lint` PASS; `npm run build` PASS; `npm run test:e2e` PASS with 28 existing checks plus seven workspace checks. The initial extended acceptance attempt stopped on an ambiguous heading selector in the new test; specifying the heading level corrected the selector, and the final full browser run passed in 81.07 seconds. All eleven MCP tools were exercised through the existing official SDK client with zero protocol errors. Desktop 1600px and mobile 390px previews reported zero page errors and no horizontal overflow. The existing bundle-size and upstream module-directive build advisories remain. Engine unit/property tests were not rerun for this presentation-only change; their prior results below are historical.

See `docs/experiments/UI_REDESIGN_VERIFICATION.md`, the updated `COMPLETION_ACCEPTANCE.json`, and `outputs/alternateos-desktop.png` / `outputs/alternateos-mobile.png`. This was Codex work; no Kiro AI was invoked and no remote publication was performed in this UI session.

## Codex local completion — 1 December 2026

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

Status: **working Codex foundation + Kiro P0 feature implementation + quantumcart-demo spec execution + multiverse-engine spec execution + invariant-engine spec execution complete**. All `alternateos-foundation`, `quantumcart-demo`, `multiverse-engine`, and `invariant-engine` spec tasks are marked complete. Last implementation date: 1 December 2026, acp-client.

## Completed

**Codex foundation (original vertical slice)**:
- Strict TypeScript monorepo, QuantumCart synthetic fixture, real Playwright execution.
- Versioned journey editor, bounded scenario generation, four scoped faults.
- Declarative invariant evaluation (eq/lte/gte/exists), violation signatures.
- Transactional SQLite persistence, serial engine, cancellation, WebSocket progress.
- Interactive graph, comparison, replay, fixed-variant verification.
- Unit/property/integration tests (28 tests) and browser acceptance.

**Kiro foundation spec review (this session, acp-client)**:
- Surveyed all source packages to verify accuracy of spec documents.
- Revised `requirements.md` and `design.md` in `.kiro/specs/alternateos-foundation` to match the actual codebase; replaced aspirational drafts with grounded, accurate descriptions.
- No source code, tests, or configuration files were changed.
- Updated `DEVELOPMENT_STATUS.md` and `KIRO_USAGE.md` with accurate limitations, real artifact references, and the completion record for the final `[~]` task in the foundation spec.
- All five `alternateos-foundation` spec tasks are now `[x]`.

**Kiro quantumcart-demo spec execution (this session, acp-client)**:
- Revised `requirements.md` and `design.md` in `.kiro/specs/quantumcart-demo` to match actual codebase artifacts.
- Added three new API endpoints to `apps/demo-commerce/src/index.ts`: `GET /api/products` (catalog listing), `GET /api/products/:id` (single product detail), `GET /api/orders` (session-scoped order history from live database). No hardcoded result values; all data served from fixture state.
- Added `tests/integration/fixture-variants.test.ts`: 17 new tests covering fixed-variant sequential idempotency, concurrent idempotency, vulnerable-variant duplicate-charge behavior, variant-switch reset fidelity, and security controls. Assertions are relational, not hardcoded.
- Fixed a pre-existing test-ordering race in `tests/integration/mcp.test.ts` that caused non-deterministic failures when tests ran in an unexpected order.
- All verification passed: 0 typecheck errors, 0 lint errors, 84/84 tests pass, production build clean, 16/16 browser acceptance checks pass.

**Kiro P0 implementation (this session)**:
- Fault injection contracts: `FaultDefinition` schema + 4-entry catalog with trigger/scope/parameters.
- Invariant engine expanded: operators `ne`, `lt`, `gt` added; `exists` no longer requires `expected`; type mismatches return ERROR.
- Butterfly Effect Analysis (`ButterflyAnalyzer`): bounded async ddmin minimizer; single-removal + recursive pass; budget and cancellation; honest locally-minimal / inconclusive reporting; all attempts backed by real execution.
- Timeline Healing (`TimelineHealer`): re-executes failed timelines against chosen variant; classifies as resolved/persistent/inconclusive/new-failure; each classification backed by a real experiment.
- Database extended: `butterfly_analyses` and `healing_sessions` tables; six new persistence methods; migration version 2.
- API extended: `/api/fault-definitions`, `/api/analyze`, `/api/analyses/:id`, `/api/experiments/:id/analyses`, `/api/heal`, `/api/healings/:id`, `/api/experiments/:id/healings`.
- AlternateOS MCP server (`apps/mcp-server`): official `@modelcontextprotocol/sdk` 1.32.2 stdio transport; 11 tools with strict Zod input schemas and `additionalProperties: false`; loopback-only; protocol-only stdout.
- Property-based tests: 39 new tests (analysis contracts, healing contracts, invariant reproducibility 500 runs, execution limits 100 runs, fault lifecycle); MCP stdio round-trip tests (8 tests).
- Kiro hooks: `on-save-engine.json`, `on-save-mcp.json`.
- KIRO_USAGE.md updated with actual work, artifacts, and verification results.

**Verification (29 November 2026, re-run after P0 implementation)**: `pnpm run typecheck` → 0 errors. `pnpm run lint` → 0 errors. `pnpm run test` → **67 tests, 0 failures** (4 test files: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8). `pnpm run build` → production bundle built successfully (501 kB JS, 37 kB CSS; chunk-size advisory only). `pnpm run test:e2e` → **passed** (16 checks: browser matrix, fault interception, graph, comparison, replay, fixed variant, idempotency, evidence capture, artifacts, report, cancellation, archive, mobile, zero page errors; seed 2026; Chrome 159.0.8154.6 / Node 24.21.0).

**Verification (29 November 2026, quantumcart-demo spec)**: `pnpm run typecheck` → 0 errors. `pnpm run lint` → 0 errors. `pnpm run test` → **84 tests, 0 failures** (5 test files: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8, fixture-variants.test.ts 17). `pnpm run build` → production bundle built successfully. `pnpm run test:e2e` → **passed** (16/16 checks; seed 2026).

**Kiro healing session dashboard (acp-client, this session)**:
- Added `'healing'` page to `apps/web/src/main.tsx`: nav button with `HeartPulse` icon, breadcrumb entry, page-intro text ("Where timelines are tested against reality." / "VERIFY. CLASSIFY. HEAL.").
- Added healing state: `healingExperimentId`, `healingTimelineIds`, `healingVariant`, `healingSessions`, `expandedSessionId`.
- Added `useEffect` to load `GET /api/experiments/:id/healings` when `healingExperimentId` changes.
- Added `runHealing()` action calling `POST /api/heal` and prepending the new session to `healingSessions`.
- Two-panel layout: left "Run healing session" form (experiment dropdown filtered to completed experiments with ≥1 failed timeline, per-timeline checkboxes, variant select, submit button); right "Past healing sessions" panel listing sessions with expandable `RegressionResult` rows.
- Outcome color coding: `resolved` → green (`passed` badge), `persistent` → red (`failed` badge), `inconclusive` → amber badge, `new-failure` → red badge.
- Added healing-specific CSS rules to `apps/web/src/style.css` (`.healing-layout`, `.healing-form`, `.healing-sessions`, `.healing-counts`, `.healing-session-row`, `.healing-results`, `.healing-result-row` with per-outcome variants, responsive breakpoints).
- Imported `HealingSession` type from shared-types.

**Verification (healing session dashboard, acp-client)**: `pnpm run typecheck` → 0 errors. `pnpm run lint` → 0 errors. `pnpm run test` → **143 tests, 0 failures** (7 test files: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8, fixture-variants.test.ts 17, engine-cancellation.test.ts 6, invariant-rules.test.ts 53). `pnpm run build` → production bundle built successfully (510 kB JS, 38 kB CSS; chunk-size advisory only). `pnpm run test:e2e` → NOT RUN (excluded from this task; last verified 16/16 on 1 Dec 2026).



| Area | Present | Missing |
|---|---|---|
| Projects | One persisted built-in authorized project | Creation, staging authorization, environments, browser config, invariant editor |
| Journey builder | Six supported actions, versioning, strict schemas | Select option, keypress, double-click, response wait, reload, multiple sessions |
| Exploration | Budget/depth caps, deterministic combination order, four fixed fault definitions | General fault parameters/points, risk settings, richer coverage |
| Invariants | Seven operators over four fixture fields, evidence provenance, editable persistence in UI | Full DOM/network/cross-field evaluation (types now defined; browser-runner collection not yet wired) |
| Butterfly Analysis | Bounded ddmin, reproduction, budget, cancellation, honest reporting | UI panel, partition/complement strategy (single-removal only currently) |
| Healing | Classified regression verification, persisted sessions | Linked regression dashboard in UI, full normalized model |
| MCP | 11 tools, stdio protocol, real API data | Live Kiro investigation (not yet performed), activation in Kiro IDE |
| Commerce fixture API | `GET /api/products`, `GET /api/products/:id`, `GET /api/orders` implemented; session-scoped order history from live database | No authentication, no cart state, no persistent user sessions |
| Comparison | Final screenshot/state/invariants | Synchronized step views, earliest-divergence analysis |
| Persistence | Versioned JSON + relational keys/indexes | Full normalized model/migrations, retention |

## Reserved for remaining work

1. ~~Browser acceptance re-run against updated codebase.~~ **Done (29 Nov 2026): all 16 e2e checks pass.**
2. Live Kiro investigation using the MCP server — record actual tool exchanges in KIRO_USAGE.md.
3. Activate Kiro hooks in the IDE and verify they fire correctly.
4. Butterfly Analysis UI panel (investigation view, evidence matrix).
5. Healing session dashboard in the React workspace.
6. Partition/complement reduction strategy in ButterflyAnalyzer.
7. Full normalized relational schema, per-step evidence, retention, rate limits.
8. Missing journey actions, project/invariant management.
9. Packaging, CI, final submission verification.
10. ~~Update DEVELOPMENT_STATUS.md and KIRO_USAGE.md with real artifact references and limitations.~~ **Done (29 Nov 2026, foundation spec review and quantumcart-demo spec execution).**

## Runtime and security limits

Local trusted-developer use only, loopback listeners, fixed numeric target, Host/Origin enforcement, scoped interception, ephemeral fixture-reset token, fixed artifact filenames, no arbitrary code/targets/shell. The MCP server additionally enforces loopback-only API connections and validates all tool inputs with strict Zod schemas.

**Verification (1 December 2026, multiverse-engine CI task)**: Fixed 5 TypeScript errors in `tests/unit/engine-cancellation.test.ts` (unused `defaultInvariants` import and four unused `experiment` parameters in mock callbacks — prefixed with `_`). `pnpm run typecheck` → 0 errors. `pnpm run lint` → 0 errors. `pnpm run test` → **90 tests, 0 failures** (6 test files: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8, fixture-variants.test.ts 17, engine-cancellation.test.ts 6). `pnpm run build` → production bundle built successfully (501 kB JS, 37 kB CSS). `pnpm run test:e2e` → **passed** (16/16 checks; seed 2026; Chrome 159.0.8154.6 / Node 24.21.0).

**Kiro invariant-engine spec execution (1 December 2026, acp-client)**:
- Added `project_invariants` table (migration 7) in `packages/database/src/index.ts`: stores per-project editable invariant documents with an index on `project_id`. Seeds from `defaultInvariants` on first read.
- Added `listInvariants(projectId)` and `saveInvariants(projectId, invariants)` methods to `Store`. `saveInvariants` replaces all project invariants atomically inside a transaction.
- Added `GET /api/invariants` and `PUT /api/invariants` routes in `apps/api/src/main.ts`. PUT validates the body as `z.array(invariantSchema).min(1).max(20)`.
- Updated `POST /api/experiments` to load invariants from the store via `store.listInvariants('quantumcart')` and pass them to `engine.create()`.
- Updated `Engine.create()` signature in `packages/core-engine/src/index.ts` to accept an optional third parameter `invariants?: Invariant[]`, used when present and falling back to `defaultInvariants` otherwise. The replay path still preserves invariants from the original experiment.
- Added an **Invariant Rules** page to `apps/web/src/main.tsx` with a full editor: nav button between Journey Builder and Archive, `GET /api/invariants` load on mount, editable rows with field/operator/expected/severity controls, atomic save via `PUT /api/invariants`, and appropriate empty/loading states. Page is wired into the topbar breadcrumb and page intro text.

**Verification (1 December 2026, invariant-engine spec execution)**: `pnpm run typecheck` → 0 errors. `pnpm run lint` → 0 errors. `pnpm run test` → **90 tests, 0 failures** (6 test files unchanged: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8, fixture-variants.test.ts 17, engine-cancellation.test.ts 6). `pnpm run build` → production bundle built successfully (505 kB JS, 37 kB CSS; chunk-size advisory only). `pnpm run test:e2e` → NOT RUN (excluded from this task; last verified 16/16 on 1 Dec 2026).

**Kiro invariant-engine DOM/network/cross-field rule types (1 December 2026, acp-client)**:
- Added `domInvariantSchema` / `DomInvariant`, `networkInvariantSchema` / `NetworkInvariant`, `crossFieldInvariantSchema` / `CrossFieldInvariant`, and `AnyInvariant` union type to `packages/shared-types/src/index.ts`. All three schemas use `.strict()`. The existing `invariantSchema` / `Invariant` / `defaultInvariants` are unchanged.
- Added `DomObservation` interface and `evaluateDom()`, `evaluateNetwork()`, `evaluateCrossField()` functions to `packages/invariant-engine/src/index.ts`. Existing `evaluate()` and `signature()` are unchanged.
- Added `tests/unit/invariant-rules.test.ts`: 53 tests covering schema validation for all three new types (valid parses, edge cases, strict-schema rejection), evaluation logic for all operators and edge cases (PASS/FAIL/UNKNOWN/ERROR paths), and three property-based tests using fast-check verifying that cross-field evaluation returns PASS iff the numeric relationship holds (500 + 300 + 300 runs).

**Verification (1 December 2026, invariant-engine DOM/network/cross-field task)**: `pnpm run typecheck` → 0 errors. `pnpm run lint` → 0 errors. `pnpm run test` → **143 tests, 0 failures** (7 test files: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8, fixture-variants.test.ts 17, engine-cancellation.test.ts 6, invariant-rules.test.ts 53). `pnpm run build` → production bundle built successfully (505 kB JS, 37 kB CSS).

**Kiro multiverse-engine spec execution (1 December 2026, acp-client)**:
- Revised `requirements.md` and `design.md` in `.kiro/specs/multiverse-engine` to match actual codebase (task 1, completed before the implementation tasks in this entry).
- Added `interventionStepIds?: string[]` to `RunConfig`/`runSchema` in `packages/shared-types/src/index.ts` to support per-experiment injection-point override (Requirement 9.2).
- Added `journeyHash: string`, `fixtureVersion?: string`, `totalPossibleCombinations: number`, and `executedCombinations: number` to the `Experiment` type in `packages/shared-types/src/index.ts` (Requirements 10.2, 11.2).
- Added `countCombinations(config: RunConfig): number` to `packages/scenario-generator/src/index.ts` to compute the uncapped combination count.
- Updated `Engine.create()` in `packages/core-engine/src/index.ts` to apply `interventionStepIds` when filtering intervention points, compute `journeyHash` (SHA-256 of canonical journey JSON), and populate `totalPossibleCombinations` / `executedCombinations`.
- Updated `packages/browser-runner/src/index.ts` to capture `fixtureVersion` from the fixture reset response body when present.
- Added `tests/unit/engine-cancellation.test.ts`: 6 tests covering cancellation during startup, mid-execution, 90-second timeout (fake timers), queue-to-cancelled transition, `cancel()` return-value contract, and no-op on completed experiments.

## Known limitations at close of multiverse-engine spec execution

The following items are open at the close of the `multiverse-engine` spec execution (1 Dec 2026). They are stated explicitly to prevent false claims in any future session.

| Area | Limitation |
|---|---|
| Test counts | Last verified: **143 tests, 0 failures**, 1 Dec 2026 (invariant-engine DOM/network/cross-field task). Files: engine.test.ts 33, analysis.test.ts 16, services.test.ts 10, mcp.test.ts 8, fixture-variants.test.ts 17, engine-cancellation.test.ts 6, invariant-rules.test.ts 53. |
| Browser acceptance | Last verified: **16 checks passed**, 1 Dec 2026 (multiverse-engine spec execution). |
| `fixtureVersion` population | `Experiment.fixtureVersion` is only set when the fixture reset endpoint (`/__test/reset`) returns a JSON body containing a `fixture` field. If the endpoint returns no body or a different shape, the field remains `undefined`. |
| Timeout test coverage | The 90-second timeout test in `tests/unit/engine-cancellation.test.ts` uses `vi.useFakeTimers()`. It does not exercise the real wall-clock path. |
| Intervention-point override | `RunConfig.interventionStepIds` is accepted by the schema and applied by `Engine.create()`, but no UI for configuring it exists. It must be passed programmatically via the API. |
| Coverage denominator UI | `Experiment.totalPossibleCombinations` and `executedCombinations` are populated and persisted, but no UI element displays the "N of M" coverage ratio. |
| MCP server | The MCP server (`apps/mcp-server`) has **not** been activated in a live Kiro IDE session. No live tool-exchange evidence exists. |
| Kiro hooks | `.kiro/hooks/on-save-engine.json` and `on-save-mcp.json` are defined but have **not** been verified to fire in a live IDE session. |
| Butterfly Analysis UI | No UI panel for butterfly analysis exists; only the backend `ButterflyAnalyzer` and API routes are implemented. |
| Healing dashboard | Healing session dashboard added to React UI: experiment/timeline selector, session list with expandable RegressionResult rows, outcome color coding. No linked navigation from the Explorer inspector to the healing page. |
| Butterfly reduction | Only single-removal ddmin is implemented. Partition/complement strategies from FAILURE_MINIMIZATION.md are not yet implemented. |
| Schema normalization | Experiment and timeline data are stored as JSON blobs. No normalized per-step evidence rows, retention policies, or rate-limit tables exist. |
