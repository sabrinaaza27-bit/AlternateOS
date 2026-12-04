# Initial Vercel frontend release — 4 December 2026

The user authorized an initial HTTPS frontend deployment. Codex deployed an allowlisted local source snapshot directly through the connected Vercel account. This is a frontend preview, not a public multi-user release. No Git commit/push, backend deployment, paid service provisioning, or Kiro AI execution was performed.

## Deployment

- Stable URL: https://alternate-os.vercel.app
- Deployment: `dpl_G4QosWGQ3Qu1kj7huKYDVmQNf8b3`
- Unique URL: https://alternate-40qwjzy6y-sagabeger4-7347.vercel.app
- Project: `alternate-os` / `prj_fq8i0TP7A28xJQS1djBfBAq2iYP6`
- Team: `sagabeger4-7347` / `team_10nDsleMsZMKq0Z2zTr4IpLI`
- Actual final state: **READY**, production target, stable alias assigned, no alias error.
- Node: **24.x**, including the project default. Framework: Vite.
- Install: `npm ci --ignore-scripts`; build: `npm run build:vercel`; output: `apps/web/dist`.

The previous deployment failed because root package.json contained a UTF-8 BOM. That BOM was removed in place, preserving dependencies. The new build script selects `vercel-preview` mode. Existing local startup still uses the normal product. No dependency was added or installed locally.

Only 21 frontend source/dependency files were uploaded, with the source snapshot manifest recorded in [deployment evidence](../experiments/VERCEL_DEPLOYMENT.json). No API server, QuantumCart server, execution worker, environment file, credentials, runtime database, artifacts or Kiro metadata was uploaded. The local source is based on commit `62dc44d1abec502ddf55beb2911ee5ef9fe613f1` plus uncommitted work; this deployment does not establish GitHub synchronization. Future Git-triggered deployments require the relevant source/configuration changes to be committed and pushed separately.

## Actual verification

| Check | Actual result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run build:vercel` | PASS |
| `npx tsx work/check_vercel_frontend.ts` | PASS, 5 real local browser checks |
| `npm run build` | PASS, normal local bundle restored |
| `npm run test:e2e:onboarding` | PASS, 9 checks, zero page errors |
| Authenticated deployed `/` and `/app` | HTTP 200, AlternateOS page title |
| Deployed JavaScript asset | HTTP 200, exact local preview asset path and pending-backend notice |
| Deployed `/api/auth/google/callback` | HTTP 404, honestly unimplemented |
| Remote file inventory | All 21 expected source files present; no unexpected source files |

The browser test used sandboxed Chromium 159.0.8154.6 against a local static server. It checked direct SPA routes, the real status link, desktop and 390px mobile layouts, zero horizontal overflow, zero API/WebSocket calls, zero page errors and no account forms. [Browser results](../experiments/VERCEL_FRONTEND_ACCEPTANCE.json), [desktop screenshot](../screenshots/vercel-frontend-desktop.png) and [mobile screenshot](../screenshots/vercel-frontend-mobile.png) are genuine; both screenshots were visually inspected. Remote checks used authenticated HTTP through the Vercel connector, not a remote browser session. The deployed asset was `/assets/index-6MekeyDP.js` and matched the local preview output. Existing bundle-size and upstream module-directive advisories remain. Engine tests were not repeated for this frontend-only deployment; prior engine results remain historical.

## Access and Google configuration

Existing Vercel SSO protection remains enabled with `all_except_custom_domains`; it was not disabled. Visitors may be asked to authenticate with Vercel. Authenticated successful checks do not establish anonymous public access or judge readiness.

For the intended Google OAuth web client, the stable JavaScript origin is `https://alternate-os.vercel.app`. The planned redirect URI is `https://alternate-os.vercel.app/api/auth/google/callback`, but that handler is not implemented or deployed and currently returns 404. Saving this URI in Google Cloud does not activate sign-in. Do not enter a client secret into frontend source or VITE-prefixed variables.

The deployed UI explicitly identifies itself as frontend-only. Google sign-in, account creation, persistent projects and browser experiments remain unavailable here. A protected backend, persistent database and isolated worker, implemented Google callback/session flow, owner credentials and full public acceptance are still required before users or judges can use the complete application.

