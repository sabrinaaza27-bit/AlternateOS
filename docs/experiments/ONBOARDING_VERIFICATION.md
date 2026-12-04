# Personal workspace and project onboarding — 4 December 2026

Implemented incrementally in the existing canonical Kiro repository. The previous uncommitted product implementation and genuine Kiro evidence were preserved. No framework migration, dependency installation, second testing dashboard/engine, user-facing demo application, commit, push or deployment was performed.

## Result

After real authentication, Overview presents **Your workspace.** and **Bring your application. Explore its alternate realities.** Four shared, equally sized connection cards use violet/cyan/blue/green accents. Your Projects shows actual owned records, connection/environment/repository metadata, experiment/failure counts, last experiment activity, search, filters, grid/list and settings. Empty and filtered states are distinct. Navigation includes Overview, Projects, Activity, Integrations and Account Settings; the header has personal workspace context, a working account menu and settings. No decorative notifications were added.

New Project opens a cancellable native modal using the same method-card component. New/returning users can always choose a method. The original project dashboard, switcher, scenario/invariant editors, graph/floating inspector, collapsible console, analysis/comparison/replay/healing and reports remain the only testing workspace. The invariant navigation count uses the actual selected product scenario's rule count.

| Method | Actual behavior | Availability |
|---|---|---|
| Connect Website | Details → account-scoped authorization/request → protected actual HTTP validation → atomic/idempotent new project or existing-project environment → original dashboard | Verified locally, including pending request, real operator CLI approval, refresh, two target connections and account isolation |
| Connect GitHub | Existing status/OAuth/App → authorized repositories → branch and actual branch head → same running-environment authorization/validation → existing association storage | Code reuses the existing integration; live App authorization/private repositories require owner credentials. No fake repositories or simulated authorization |
| Upload Project | Explains unavailable private archive/isolated worker infrastructure and offers a running-website connection | Unavailable; no file intake, host execution, fake progress or successful import |
| Explore Demo | Optional owner-configured, account-approved URL through the same consent/validation flow | Honest unavailable state verified; an owner demo was not supplied. No automatic project or fabricated outcome |

## Actual automated verification

The existing package scripts and installed dependencies/browser were reused. Machine-readable details and five unchanged Kiro metadata hashes are in [ONBOARDING_TEST_RESULTS.json](ONBOARDING_TEST_RESULTS.json).

| Command | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `node node_modules/vitest/vitest.mjs run --reporter=default --reporter=json --outputFile.json=work/onboarding-tests.json` | **177/177 PASS**, fourteen files, including eight new onboarding integration tests |
| `npm run build` | PASS; existing bundle-size/upstream module-directive advisories remain |
| `npm run test:e2e:onboarding` | **9 checks PASS**, Chromium 159.0.8154.6, live loopback HTTP, zero page errors |
| `npm run test:e2e:product` | **15 checks PASS**, live loopback browser execution, comparison, minimization, replay, resolved/persistent healing, second application, persistence and account isolation |
| `git diff --check` | PASS |

Logs: [typecheck](onboarding-verification/typecheck.log.txt), [lint](onboarding-verification/lint.log.txt), [tests](onboarding-verification/tests.log.txt), [build](onboarding-verification/build.log.txt), [focused browser](onboarding-verification/browser.log.txt), [full product browser](onboarding-verification/full-product.log.txt). Browser success records: [ONBOARDING_ACCEPTANCE.json](ONBOARDING_ACCEPTANCE.json), [PRODUCT_ACCEPTANCE.json](PRODUCT_ACCEPTANCE.json). The focused mode extends the existing product acceptance script rather than duplicating its browser setup or testing engine.

Eight new tests exercise the actual Express/crypto/SQLite handlers and local administrator CLI: no target contact/project creation before approval, invalid inputs, owner-scoped approval requests, strict rejection of forged approval fields, actual HTTP handler validation, failed validation leaving no project, transaction/idempotent submit, multiple projects, attachment to an existing project, persisted approval across restart, cross-account/expired/revoked proof rejection, and operator inspection not triggering application interruption recovery. Their paired-stream HTTP transport does not verify TCP/DNS/TLS; the separate browser checks use live loopback HTTP. Queue-only test fixtures never stand in for executed browser results.

The full product acceptance observed baseline/singles passing and delay plus repeated click failing with the actual count 2. Six minimizer executions confirmed the same failure signature twice and each single intervention passed twice. A fresh replay matched; updated-environment healing resolved one failure with the same fault set, and unchanged-environment healing retained one persistent failure. This is bounded regression evidence on two isolated internal targets, not proof of formal causality/global minimality or an owner production deployment.

## Actual screenshots and interface review

Inspected the real browser screenshots for new and returning accounts at desktop 1500px and mobile 390px. The browser asserted equal onboarding card heights, no page horizontal overflow, no method-dialog overflow, native modal keyboard selection/focus containment, Escape/cancellation, real project persistence, search/filtered empty state, grid/list, project settings and navigation. The later strengthened run also exercised pending authorization, actual CLI approval and UI status refresh.

- [Empty desktop workspace](../screenshots/onboarding-empty-desktop.png)
- [Empty mobile workspace](../screenshots/onboarding-empty-mobile.png)
- [Method picker on mobile](../screenshots/onboarding-methods-mobile.png)
- [Returning desktop workspace](../screenshots/onboarding-projects-desktop.png)
- [Returning mobile workspace](../screenshots/onboarding-projects-mobile.png)
- [Actual approved-authorization view](../screenshots/onboarding-authorization-desktop.png)

The requested optional web-design-guidelines skill was not installed in the inspected locations; no compliance with an unreviewed skill is claimed. Manual source/browser review retained semantic headings/forms, accessible labels, native controls, visible focus, reduced-motion styling, actual loading/error/empty states and the selected palette. The new connection dialog and existing comparison modal share one focus-boundary helper, including visible/enabled textarea/select/summary controls. No new UI library or external font request was introduced. Broader screen-reader/device certification and full rendered color-contrast certification are not claimed; the existing sampled palette checks remain documented in PRODUCT_VERIFICATION.md.

## Repairs discovered by verification

- Scoped a strict browser selector to the method picker rather than matching both reused card grids. Added explicit accessible select names where option text made exact label selection ambiguous.
- The strengthened keyboard test found native Tab traversal leaving the DOM focus boundary. Extracted/reused the existing comparison logic as one shared dialog helper; the unchanged focus assertion now passes.
- Operator approval initially risked invoking the store's startup interruption recovery. Added an internal `recover:false` option only for the trusted local operator; a regression test preserves a queued record while the administrator inspects the live database. API startup recovery remains enabled.
- A first full product attempt's UI request channel stopped updating during analysis. Read-only inspection showed all six executions and a locally minimal analysis had actually completed in SQLite. The same strict full workflow passed on repeat; no engine outcomes or assertions were replaced. The cause of that transient request failure was not established. Earlier launch-denied attempts and restricted-network records remain historical; approved process/network permission enabled the passing local runs.
- Lint caught a missing Node console declaration in an ignored local inspection helper; that declaration was corrected, then checks reran. No product test or security assertion was disabled.

## Security, storage and setup

Migration 10 adds only the missing account/origin-unique approval record to the existing database. Users request approval without editing server environment variables or granting themselves network authority. The trusted operator must establish real ownership/permission and uses `npm run targets`; there is no web-admin approval endpoint or self-service domain-proof claim. Existing configured grants remain compatible. Normal target/Host/Origin/CSRF/session/owner/DNS-pinning/private-network/redirect/execution/artifact restrictions remain in force.

Successful connectivity produces a five-minute encrypted account-bound proof. Existing project creation commits project/environment/optional GitHub metadata transactionally, with generated IDs providing submit idempotency. A cancelled, unapproved, failed or expired flow does not create a project. Approved status alone is not an experiment result. Operator inspection shares the live database without marking jobs interrupted; only application startup performs recovery.

Exact Windows startup, administrator approve/reject/revoke commands, optional demo variables, GitHub permissions/callback/configuration and remaining deployment requirements are in [PRODUCT_SETUP.md](../deployment/PRODUCT_SETUP.md). No real GitHub App credentials or owner demonstration were supplied. Upload requires infrastructure that is not implemented/enabled. Local loopback acceptance does not establish public worker/egress/CPU/memory/storage isolation or unrestricted multi-user deployment readiness.

## Files and preservation

Redesign-specific changes: `apps/web/src/product.tsx`, `components/onboarding.tsx`, `components/dialog-focus.ts`, `components/brand.tsx`, `components/scenarios.tsx` (select names), existing `main.tsx` (shared focus/rule count), existing stylesheet; existing API workspace routes plus `manage-targets.ts`; shared product contracts; existing workspace queries/migration and store recovery option; existing target policy's persisted grant source; package scripts; eight integration tests and the extended product acceptance script; configuration/status/setup/security/architecture/Kiro-usage/evidence documentation.

The combined working tree also contains earlier preserved product-expansion work, listed in [ONBOARDING_CHANGED_FILES.json](ONBOARDING_CHANGED_FILES.json). No reset/discard was used. Genuine Kiro specifications/hooks/session records were retained; all five metadata hashes match the pre-redesign snapshot. This session is Codex work, not a Kiro investigation. No commit, remote push, publication or deployment was performed.
