# Public services preparation — 4 December 2026

Status: **Supabase selected and its existing project connected; public runtime not ready**. The user replaced the initial Render database proposal with their existing Supabase AlternateOS project. Its private schema was prepared and verified; the existing Free plan was retained. See [actual Supabase setup and remaining integration](SUPABASE_SETUP.md). No paid resource, public backend or worker was created. The existing frontend deployment is unchanged by this work.

The Render database price below is a **superseded comparison**, not the selected or approved stack. The current proposal keeps Vercel frontend and Supabase database, with backend/worker hosting still pending. A separate worker's isolation and pricing must be resolved before activation. The running application still uses SQLite and is not silently connected to the prepared schema.

## Initial managed stack comparison (database choice superseded)

Keep React/TypeScript/Vite on the existing Vercel project. Use Render for the Express API, managed PostgreSQL and a private browser worker, colocated in a supported region. Exact region and resource availability must be checked in the owner's account. This is a proposed architecture rather than a claim that the existing SQLite application already supports PostgreSQL or a remote worker.

| Component | Proposed initial capacity | Published monthly compute price |
| --- | --- | ---: |
| Vercel frontend | Existing project/plan | Existing plan plus usage; not assumed free for every use |
| Render API | Less than 1 CPU / 512 MB | US$7 |
| Render browser worker | 1 CPU / 2 GB | US$25 |
| Render managed PostgreSQL | Less than 1 CPU / 256 MB | US$6 |
| Database storage | Start with 1 GB; no automatic growth initially | US$0.30 / GB |
| Private artifact disk | Initial planning allowance of 5 GB | US$0.25 / GB |

The illustrative base is **US$39.55/month** for those Render resources (7 + 25 + 6 + 0.30 + 1.25). A **US$40–45/month planning range** is not a quote, cap or complete operating cost: tax, excess traffic, object storage, backups, email, Vercel plan/usage, exchange rates and any required sandbox/network isolation service are additional. A 2 GB worker needs an actual browser load test; scaling could increase cost. A private service is private ingress, not proof of outbound isolation. Do not activate an ordinary private worker and label it safely isolated.

Prices were checked on 4 December 2026 against [Render's published pricing](https://render.com/pricing.md), [persistent disks](https://render.com/docs/disks), and [database storage sizing](https://render.com/docs/postgresql-creating-connecting). Render Hobby workspace is published at US$0 plus compute; Pro adds US$25/month. Reconfirm the owner's eligibility, current plan and exact checkout total before provisioning. Compare final isolation costs before approval; the planning range must be revised if the required architecture costs more.

## Compatibility and implementation gate

The existing Store uses synchronous Node native SQLite, WAL, SQLite-specific migrations and queries. Setting DATABASE_URL does not connect it to PostgreSQL. A managed Postgres adapter requires an explicit migration strategy, async transaction/ownership changes, backup/import validation and all engine acceptance tests. Keep SQLite data and genuine Kiro metadata intact. A lower-change alternative is the existing SQLite store on a managed persistent disk, but that is not a fully managed database and does not support independent API replicas; it must not be substituted without explaining the tradeoff.

The Engine currently calls BrowserRunner inside the API process and owns a bounded in-memory serial queue. A separate worker requires authenticated bounded job dispatch/leases, cancellation, deadline enforcement, immutable configuration and target-authorization snapshots, atomic result/artifact persistence and restart recovery. Never simply expose Playwright/CDP, copy the engine, or make the unauthenticated internal fixture public. Worker isolation must enforce deny-by-default network egress and CPU/memory/process/disk/wall-clock limits outside the browser process. Preserve exact-signature matching and serial fixture tests.

The API deliberately binds loopback and rejects public Host/Origin values. A public ingress/session design needs an exact configured HTTPS origin, protected forwarded headers, secure cookies, CSRF, authenticated WebSockets and same-origin routing with verified streaming/upgrade behavior. Do not remove those checks or use a proxy that blindly rewrites every visitor into trusted loopback. Google OAuth remains unimplemented and requires real owner credentials and a verified callback. GitHub App owner configuration remains necessary.

Vercel Functions do not provide persistent SQLite storage: their writable temporary directory is instance-local and ephemeral. See [Vercel filesystem support](https://vercel.com/docs/functions/runtimes#file-system-support). Do not deploy the current Store there or treat a database environment variable as a migration.

## Required release evidence

1. Approved service budget and connected owner account; no secret entered into frontend variables or committed files.
2. Actual managed database migrations, account/project isolation, backup and restore checks.
3. Private worker execution, blocked unauthorized targets, kernel-level egress/resource limits and cancellation/restart tests.
4. Exact HTTPS origin/Host, Secure session cookies, CSRF, OAuth and authenticated API/WebSocket checks.
5. Browser workflow from deployed frontend through API/database/worker: create account/project, authorize target, run real baseline/failure, compare, minimize, replay and verify updated environment.
6. Account-specific quotas, retention and artifact isolation; monitoring, recovery and explicit deployment approval.

No item is complete merely because it is listed here. Current status is represented in [PUBLIC_SERVICE_PLAN.json](PUBLIC_SERVICE_PLAN.json). This document and the cost proposal prepare the next implementation decision; they do not mark database/worker integration complete.
