# Remaining work and readiness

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

The existing Store/WorkspaceData, auth, target-policy and engine consumers now await persistence through one SqlDatabase contract. SQLite remains the default; its async transaction slot prevents cross-request interleaving. PostgreSQL reuses the same business methods and bounded transaction owner. Admission is serialized and cancellation is checked after status persistence before the next browser action. Local regression: 186 passed, zero failed, six opt-in external tests skipped. Typecheck/lint and production build passed during this integration; current browser revalidation is recorded separately.

**Not ready to deploy:** the real remote Store probe rolled back after the existing schema lacked the insertion-order column. The preserve_record_order migration was created with the official Supabase CLI, but applying it was denied by connector permission. The owner is checking schema access. The pending migration is not recorded as applied, runtime selection remains SQLite, and public worker/API/artifact/OAuth integration remains incomplete. The user authorized Vercel deployment only after readiness; no new deployment or Git push occurred.

A real temporary Vercel Hobby worker environment was tested: 1 vCPU/2 GB, deny-all network, no exposed routes or supplied credentials, nonpersistent, 120-second cap. Loopback worked and the outbound probe was blocked. It had no Playwright/Chromium; this is infrastructure evidence only. The session was stopped and stop status verified. No subscription was added.

## Existing Vercel + Supabase stack continuation — 4 December 2026

The owner selected the existing Vercel/Supabase accounts without an additional subscription; Render is not the selected host. A shared bounded async PostgreSQL transaction owner now powers the real connection verifier. The combined suite passed **191/191 tests, zero skipped**, including five real Supabase transaction/isolation tests. Original local runtime behavior remains preserved. Evidence: docs/experiments/SUPABASE_TRANSACTIONS.json.

The running Store is still SQLite. Public persistence/worker/ingress/OAuth integration remains incomplete. Vercel Sandbox is a possible isolated worker within documented Hobby quotas, but the actual Vercel billing plan/remaining quota was not exposed by the connector and the dashboard required sign-in. No Sandbox, paid plan, new subscription, image publication, Git push or Vercel deployment was activated. See docs/deployment/VERCEL_SUPABASE_PUBLIC.md for the selected architecture and actual gates.

## Landing and Supabase update — 4 December 2026

The cinematic landing page is implemented and locally verified; both normal and frontend-only modes pass 14 browser checks, and the existing full product workflow still passes 15. It has not been redeployed. The owner's existing Supabase project now has a verified private schema and real verified-TLS repository connection, with no paid upgrade.

Essential public-release work remains: replace synchronous SQLite persistence with a tested async PostgreSQL Store path while preserving ownership and transactional behavior; safely migrate/import data; implement private worker admission/leases/cancellation/results and verified egress/resource isolation; configure exact public HTTPS origin/session/API/WebSocket behavior and actual Google/GitHub owner credentials; verify the full deployed account-to-worker workflow and operations/backups. Supabase database access alone does not complete these requirements. No browser worker hosting or paid service has been activated. Source uploads remain unavailable. Genuine Kiro-only tasks remain unchanged.

## Workspace onboarding update — 4 December 2026

The guided workspace and real persisted administrator-approval path are implemented. Users can choose GitHub/Website/Upload/Demo, request authorization without editing backend environment variables, validate an approved target and open the original dashboard. Upload and unconfigured demo/GitHub paths remain explicit configuration/unavailable states. Current verification is in docs/experiments/ONBOARDING_VERIFICATION.md.

Approved execution permission now allows local live browser acceptance; the earlier network/browser blocker below no longer applies to that approved verification context. The full product browser workflow passed fifteen checks on two isolated internal non-QuantumCart applications. Owner GitHub App configuration, actual owner staging/demo applications, public isolated worker/egress/resource infrastructure and genuine Kiro-only activities remain outstanding. Local acceptance does not establish unrestricted public deployment readiness.

## Current product scope — 4 December 2026

The authenticated project-agnostic extension supersedes the older fixture-only limitations below. Local auth/persistence/authorization and current tool schemas have passing tests; generic browser execution, recorder, comparison/minimization/replay/healing through the new product path still require actual browser acceptance. The current environment denies local network connections and product Chromium exits before creating a page. All failures are recorded; no passing product acceptance is fabricated.

Required next work:

1. Allow normal loopback networking and sandboxed Chromium in an authorized test environment; run the documented full suites and product acceptance on two independent owned application targets. Inspect desktop/mobile screenshots, project switching, live queue states, generic faults, exact-signature minimization, updated-environment healing and persistent results.
2. Supply/configure a read-only GitHub App and exercise real sign-in/linking, private repositories/branches/commit detection, refresh and revocation. Handle bounded listing pagination before advertising coverage of large installations.
3. Before independent/public users, implement and verify disposable worker/egress/CPU/memory/process/disk boundaries, HTTPS public-origin handling, durable/shared admission/session/rate infrastructure where needed, and operational backup/recovery/monitoring. The server is intentionally loopback-only today. Source upload/execution remains omitted.
4. Finish authentication lifecycle features appropriate for public accounts (verified email, password recovery/MFA as required), stronger tenant storage reservation and privacy controls for sensitive target pages. Current masks are not universal PII redaction.
5. Resume the genuine Kiro-only MCP investigation and literal Kiro review activities when credits permit. Do not substitute Codex verification or modify genuine metadata.

Exact setup, capability matrix and current evidence are in docs/deployment/PRODUCT_SETUP.md, docs/submission/PRODUCT_REPORT.md and docs/experiments/PRODUCT_VERIFICATION.md. No new commit/push/deployment is performed for this request. The earlier controlled-demo records below are historical, not evidence for the expanded product.

The requested controlled local demonstration is implemented and verified. No Kiro AI credits were consumed by Codex completion. No deployment, publication, remote push, or new commit was performed.

## Genuine Kiro-only activities

- Record an actual Kiro investigation through the eleven MCP tools (blocked by the reported exhausted credits).
- Perform the three tasks that literally require requirements/design review in Kiro: security-and-isolation, timeline-comparison, timeline-visualization. Local technical reviews are done; their Kiro attribution remains unchecked.
- Existing hooks are preserved, but activation/firing in the IDE is not asserted.

## Known limits, not hidden completion claims

- Local trusted-developer mode only; no authentication/multi-user isolation or public deployment readiness. Target remains the controlled numeric loopback fixture. Staging target authorization was not opened.
- Seeded candidate enumeration is deterministic, not random sampling; browser scheduling and external conditions are not claimed perfectly deterministic.
- Minimized combinations are locally minimal under tested one-removal neighbors and bounded repeated trials. Budget/unknown/unrelated failures can yield inconclusive. Two confirming runs do not establish statistical confidence.
- Comparison captures post-action boundaries, not a continuous trace of every backend transition. Semantic matching excludes duration jitter. Missing/reordered evidence cannot establish an earliest divergence.
- Artifact policy covers managed generated artifact directories (256 MiB, seven days), not database/disk quotas for the whole workstation. Transient current-capture growth is cleaned after execution. Expired artifact URLs return 404 while observations remain stored.
- Trace-wide secret redaction is not implemented. Only synthetic fixtures are authorized; do not use real credentials. Console/error redaction and screenshot password masks are active.
- Existing backend DOM/network/cross-field evaluators are retained but not wired into the simple snapshot-rule editor/runner. The six supported journey actions remain unchanged. Generalized staging/projects, broader journey actions, Docker/CI, and external integrations remain outside this completion scope.
- Existing build emits a roughly 522 kB bundle advisory and an upstream react-compiler-runtime directive advisory. Full assistive-technology certification and broad device testing are not claimed.
- Requirements/design content and IDs were preserved with required structural headings added. Optional detailed correctness-property formatting recommendations remain, rather than inventing property-to-requirement references. All eleven task plans have zero diagnostics from the installed task validator.
- Competition eligibility and every final competition requirement have not been independently established. Actual Kiro contribution history is preserved, not fabricated or replaced by this session.

## Next action

Inspect the recorded completion demo, then run the genuine Kiro MCP investigation once credits are available. Keep the local safety boundary for any subsequent development.
