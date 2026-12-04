# AlternateOS

**Latest continuation (5 December):** automatic landing animation without a stop button; Google sign-in implementation; Vercel account/API entry point; HTTPS ingress and database-backed rate limits; private evidence adapter. New tests were deliberately not run at the owner's request. Public browser workers and distributed execution remain incomplete; OAuth/storage activation still needs owner credentials. See [current public account/API status](docs/deployment/PUBLIC_ACCOUNTS.md). Earlier verification results below describe earlier recorded revisions.

**Counterfactual Software Testing Platform**  
Every decision creates a new timeline. Explore. Break. Understand. Heal.

**Latest HTTPS release:** [alternate-os.vercel.app](https://alternate-os.vercel.app) has a READY landing/account-API deployment with private Supabase server configuration. Browser experiments remain disabled; Google/GitHub OAuth and private storage require owner configuration. Vercel access protection remains enabled. New runtime acceptance was skipped at the owner’s request; full public readiness is not claimed. See [actual release status](docs/experiments/PUBLIC_ACCOUNTS_RELEASE.json).

AlternateOS stores private projects, saved browser scenarios, declarative invariants, and evidence from bounded testing of administrator-approved applications. The existing graph, comparison, minimizer, replay, and healing engines are extended in place. The approved dark workspace and floating inspector are preserved.

**Current local verification:** the redesigned personal workspace, guided website approval/connection, and existing project testing flow are browser-verified on loopback. Typecheck/lint/build pass; **177 tests pass**, the focused onboarding acceptance passes **9 checks**, and the full product browser acceptance passes **15 checks**. New/returning-account desktop and mobile screenshots are real. GitHub still needs the owner's actual App configuration; uploads are unavailable and Demo is optional/configuration-dependent. Public deployment readiness is not claimed. See [workspace verification and screenshots](docs/experiments/ONBOARDING_VERIFICATION.md), [product capability report](docs/submission/PRODUCT_REPORT.md), and [setup](docs/deployment/PRODUCT_SETUP.md).

## New landing page and Supabase preparation

The local root route now hosts the original cinematic multiverse landing page; Launch App opens the existing authenticated workspace. The new page was deployed to https://alternate-os.vercel.app on 5 December 2026; Vercel Authentication remains enabled. Desktop/tablet/mobile, keyboard and reduced-motion browser checks pass; see [actual screenshots, commands and results](docs/experiments/LANDING_VERIFICATION.md).

The existing Supabase AlternateOS project is linked and its private schema plus verified-TLS server connection are prepared. The shared Store supports explicit PostgreSQL selection; local startup defaults to SQLite. Isolated public workers and full deployed acceptance remain unfinished. See [Supabase setup and current limitations](docs/deployment/SUPABASE_SETUP.md). No paid service or plan upgrade was activated.

## Start the product locally

Node 24.13–24.x is required. From a fresh checkout:

```powershell
npm ci
npm run browser:install
npm run build
npm start
```

Open `http://127.0.0.1:4310/app`, create an account, then create your first project. New accounts have an empty persistent workspace. QuantumCart is neither seeded nor started by normal product startup. `.env` is loaded by the API CLI. Existing dependencies can be reused; do not reinstall merely to run the app. The configured package manager is pnpm 10.30.3; npm with the existing package lock is the tested installation alternative.

Choose Connect Website or New Project in your workspace. The guided flow requests administrator authorization when needed, validates the approved running application, and saves the project only after success. Use [exact Windows and administrator setup](docs/deployment/PRODUCT_SETUP.md) for the trusted approval CLI, GitHub configuration, private credentials, and migrations 9–10. The server stays bound to loopback and intentionally rejects public Hosts/Origins. GitHub association supplies authorized repository metadata; it does not build or host source. Repository/ZIP execution is omitted until disposable worker isolation exists.

## Product workflow

1. Sign in to **Your workspace.** Choose Connect GitHub, Connect Website, Upload Project, or optional Explore Demo; unavailable infrastructure is explained honestly. The New Project picker stays accessible after you create projects. Sign in to a persistent personal workspace. Use Your Projects to search, filter, switch and configure independent projects. The account menu, workspace settings and existing project Settings remain available.
2. Configure an authorized application environment and its version. The administrator must approve the account and exact origin, and you must acknowledge state-changing testing.
3. Save a custom Scenario Builder journey and DOM/network/URL/console/JSON invariants. CSS or `data-testid` selectors are supported. Establish a real baseline with budget 1 and no faults.
4. Select bounded response delay, disconnection, HTTP 503, or repeated-click interventions. Run and inspect actual queued/running/passed/failed/inconclusive records, screenshots, action observations, and logs.
5. Compare compatible successful/failing timelines; use Butterfly Lab to test combinations and confirm only the original failure signature. Missing evidence remains inconclusive; no global minimality or formal causal claim is made.
6. Reproduce a saved failure. Fix/deploy your application yourself, then use Fixes with the updated environment to classify resolved, persistent, new, or inconclusive outcomes under the same interventions.
7. Return to project reports or Global Activity; sign out and back in without replacing your projects. Reports export persisted evidence as Markdown, JSON, or CSV.

Application backends are not automatically reset. Use authorized disposable staging data. Cross-origin assets/identity providers, redirects, WebSockets, service workers, IPv6, and unapproved/private remote targets are currently unsupported. Product traces are disabled to avoid raw credential capture. The local recorder is opt-in and its browser acceptance remains pending.

## Architecture and evidence

React/TypeScript/Vite/React Flow → the existing Express API and authenticated WebSocket feed → one bounded sequential engine → sandboxed Playwright and the approved target. Native Node SQLite stores accounts, projects and execution history; private generated artifact paths serve only an authenticated owner. There is no user shell, arbitrary assertion JavaScript, source upload, parallel comparison engine, or new dependency.

- [Architecture and migration](docs/architecture/ARCHITECTURE.md)
- [Security assessment and residual deployment requirements](docs/security/THREAT_MODEL.md)
- [Product report: capability status, checklist, changed files](docs/submission/PRODUCT_REPORT.md)
- [Verification: exact commands and failed/blocked outcomes](docs/experiments/PRODUCT_VERIFICATION.md)
- [Development status](DEVELOPMENT_STATUS.md) and [remaining work](REMAINING_WORK.md)
- [Authentic Kiro contribution record](docs/submission/KIRO_USAGE.md)

## Verification commands

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e:product
npm run test:e2e
```

The product acceptance script uses two isolated, non-user-facing regression applications with different actions/invariants. It writes `PRODUCT_ACCEPTANCE.json` and new screenshots only after actual successful browser checks; current successful records are linked in the workspace verification report. `--in-process-http` optionally uses actual Node HTTP parsing over paired streams for restricted local testing; it does not verify live TCP/DNS/TLS. Existing tests retain their assertions. Earlier restricted attempts remain historical records; approved process/network permission enabled the current passing live-loopback checks. No failed assertions were suppressed.

## Preserved internal regression fixture and history

QuantumCart remains available only for internal regression through explicit `ALTERNATEOS_INTERNAL_FIXTURE=1`, or `fixture:true` in test service options. This mode is unauthenticated, hosts the synthetic vulnerable/fixed application, and must never be exposed to user deployments. Default product startup does not import/start it. The legacy `test:e2e` script opts in itself.

Historical browser acceptance on 1–2 December verified the earlier controlled fixture workflow, minimization, healing, eleven MCP tools and the premium desktop/mobile shell. Those records and screenshots remain intact in [completion verification](docs/experiments/COMPLETION_VERIFICATION.md) and [UI verification](docs/experiments/UI_REDESIGN_VERIFICATION.md). They do not establish current multi-account/product readiness. Genuine Kiro metadata and session history are preserved; this product expansion was implemented by Codex without Kiro AI. The genuine Kiro MCP investigation remains unchecked.
