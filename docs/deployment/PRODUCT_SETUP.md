# Product setup and deployment boundaries — 4 December 2026

The normal entry point is now the authenticated product workspace. It creates no demo project and starts no QuantumCart listener. Guided workspace onboarding and the product browser workflow have passed local loopback acceptance using approved execution permission; see ../experiments/ONBOARDING_VERIFICATION.md. Independent/public deployment still requires its infrastructure and owner-service verification gates. GitHub integration needs real owner configuration. Uploading or executing repository/ZIP source is unavailable.

## Exact Windows local startup

Use a Windows terminal with Node 24.13–24.x and the existing dependency installation. The repository used for this change is:

```powershell
Set-Location 'C:\Users\sabri\Documents\Codex\2026-11-29\files-pasted-by-the-user-1\outputs\alternateos'
node --version
npm --version
# On a fresh checkout only:
npm ci
npm run browser:install
# Create .env only if one does not already exist:
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run build
npm start
```

Open `http://127.0.0.1:4310/app`. Use the numeric address exactly. Create an account using a password of at least 12 characters, then create a project. The account starts empty. Sign-out/sign-in uses the same database and preserves projects. Default data location is `data/`; `.env` is loaded by the API CLI, and explicit environment variables take precedence. Stop with Ctrl+C. Avoid sharing a browser profile between unrelated workstation users.

The configured package manager is pnpm 10.30.3; npm and `package-lock.json` are the existing tested alternative. This session reused `node_modules` and installed no dependencies. Do not mix package managers inside one installation. For hot reload, run `npm run dev` and `npm run dev:web` in separate terminals; open `http://127.0.0.1:5173`. The existing Vite proxy forwards API/WebSocket traffic.

In this workstation's previous installation the browser cache is outside the repository. If the normal cache is unavailable, use the existing installed cache:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH='C:\Users\sabri\Documents\Codex\2026-11-29\files-pasted-by-the-user-1\work\playwright-browsers'
npm start
```

This path does not grant process/network permission. Product execution requires Chromium's sandbox to start successfully and the worker to reach the approved application. Do not disable the sandbox to make acceptance pass.

## Guided website onboarding and administrator approval

After signing in, select **Connect Website** or **New Project → Connect Website**. Enter a project name (or select an existing project), final application URL, environment/version, and explicit testing consent. Continue to Authorization. Existing compatible approvals are detected automatically; otherwise submit the ownership/permission explanation. Pending requests are stored without contacting the target or creating a project. You can cancel and return later.

The trusted local administrator, using the same configured data directory as the API, reviews requests in PowerShell:

```powershell
Set-Location 'C:\Users\sabri\Documents\Codex\2026-11-29\files-pasted-by-the-user-1\outputs\alternateos'
npm run targets -- list
# Verify actual ownership/permission independently before approving the exact request:
npm run targets -- approve REQUEST_UUID --allow-mutations --reason "Verified staging ownership and permission for controlled fault testing."
# Only for an explicitly authorized numeric 127.0.0.1 HTTP application, add:
npm run targets -- approve REQUEST_UUID --allow-mutations --allow-loopback --reason "Verified local staging ownership and testing permission."
# Reject or revoke when appropriate:
npm run targets -- reject REQUEST_UUID --reason "Ownership could not be established."
npm run targets -- revoke REQUEST_UUID --reason "Testing authorization withdrawn."
```

Replace `REQUEST_UUID` with the actual request ID. Do not run both approval examples for one request; choose the appropriate target class. The CLI is an administrator operation on the trusted server, not a web-user privilege. It uses the existing `.env`/`ALTERNATEOS_DATA_DIR`, persists an exact owner/origin grant in SQLite, and suppresses restart recovery so inspecting/approving while the API is active does not interrupt jobs. If SQLite is temporarily busy, retry the command; do not discard data. No API restart or user environment-variable edit is required for these approvals.

Return to the wizard and **Check approval status → Validate connection**. Only a genuine successful response from the existing protected target transport enables **Create project & open dashboard**. Verification expires in five minutes. Project/environment/optional repository association is saved transactionally; retrying a submit reuses the same generated project/environment IDs. Failed validation, rejection, cancellation and missing configuration create no incomplete project. Project Settings stays available afterward.

No secure self-service domain proof is currently installed; the human administrator must verify ownership/permission. The existing HTTPS/IPv4, SSRF, private-address, origin, redirect, request-size and timeout controls are unchanged. A checkbox/request is not permission by itself. Repository association does not prove ownership of a running target. New approvals do not revoke separate legacy grants; remove any independent old grant if its authority should also end.

## Legacy administrator environment grants (optional compatibility)

Existing server-maintained grants remain supported. This compatibility path is not required of normal users; the guided approval workflow above is the primary path.


1. Sign in and copy your **Account ID** from Account Settings.
2. The administrator verifies ownership/authorization of the testing target independently. A repository connection or a checkbox alone does not establish target ownership.
3. Stop AlternateOS. Edit the private `.env` file and set `ALTERNATEOS_TARGETS` to a JSON array. Replace the example UUID with the actual account UUID; choose the exact application origin. For an owned local staging application:

```dotenv
ALTERNATEOS_TARGETS=[{"id":"my-staging","ownerId":"11111111-1111-4111-8111-111111111111","origin":"http://127.0.0.1:4400","allowLoopback":true,"allowMutations":true,"secretNames":["STAGING_PASSWORD"]}]
```

For an owned HTTPS staging application, omit `allowLoopback` and use an exact origin such as `https://staging.example.org`. Only HTTPS port 443 with approved public IPv4 resolution is supported for remote targets. IPv6, private networks, cloud metadata, credentials in URLs, arbitrary ports, cross-origin resources, WebSockets, service workers, popups, and all redirects are rejected. Configure a final URL; an application requiring an external identity provider/CDN is outside the current supported boundary. The admin must approve every origin and account, not a wildcard.

4. Restart the API so the grant is loaded. In Project Settings add an environment with the matching grant, final URL/path, version label, and explicit testing consent. Validate its connection. An HTTP success proves reachability, not correctness or selector validity.
5. Create a scenario in Scenario Builder. Save browser actions and observable invariants. Run an initial baseline with no faults and budget 1; inspect the actual result before adding interventions. A scenario may use CSS selectors or `data-testid` targets, navigate/click/fill/select/submit/wait/verify-text/capture. Mark a click as the intervention point for repeated-click faults.
6. Settings controls the fault request-path prefix, response delay (up to 3 seconds), repeated-click delay, seed, and bounded budget. Save the experiment profile if future runs should reuse it. Runs store immutable configuration and target snapshots. Switching projects does not retarget existing jobs.
7. For verification, fix/deploy the owned application yourself, add or update a verification environment with its actual URL/version, and select it in Fixes. Healing replays the original intervention set and rules. A passing replay is evidence under those conditions, not an automatically generated code repair.

Generic application data is **not reset automatically**. Use disposable staging accounts/data and application-specific cleanup outside the runner. Fresh browser contexts isolate browser storage, not a shared backend. Execution is serial across projects; external actors can still modify the target. Historical product browser checks must not be substituted by the older QuantumCart evidence.

## Optional owner-provided demo

No demonstration application is created, started or seeded by onboarding. To offer one, first approve the owner's actual running target for the intended account using the same authorization process. Privately configure `ALTERNATEOS_DEMO_URL` to its final URL and `ALTERNATEOS_DEMO_GRANT_ID` to the real approved grant ID (`approved-REQUEST_UUID` for persisted approvals), then restart the API. The Demo card opens a genuine unavailable state if that account lacks this exact mutation-approved grant. A user must explicitly choose the target, consent, validate and create a project; no outcomes are fabricated. This session verified the unavailable state, not an owner-supplied live demo.

## Secrets and state adapters

Set approved secret values privately as `ALTERNATEOS_SECRET_STAGING_PASSWORD`, and use `STAGING_PASSWORD` in a fill action's Secret reference field. Secret names must be listed in the target grant. Do not put actual passwords in scenarios, URLs, Git, screenshots, or this chat. Sensitive form selectors/types require a secret reference; recorder ignores sensitive fields. Product traces are disabled because trace-wide redaction is not implemented. Screenshots mask inputs, editable fields, and configured secret text; this is not universal PII redaction. Use synthetic staging data.

Optional JSON invariants read a same-origin JSON adapter path configured on the environment. It must be a GET endpoint, return at most 64 KiB of JSON, and expose only authorized testing observations. Only selected bounded primitive fields are persisted; absent/invalid/unavailable values are UNKNOWN. DOM, URL pathname, console-error count, and network invariants need no adapter. No user-supplied assertion JavaScript or shell commands are accepted.

The local recorder is disabled by default. Set `ALTERNATEOS_RECORDER=1` only on the interactive worker computer; it opens a sandboxed browser there, records trusted interactions for at most three minutes/twenty actions, and requires review before saving. This is not a remote collaborative streamed browser. Live recorder acceptance is pending.

## GitHub App configuration

Create a GitHub App owned by the administrator, with **read-only Contents and Metadata**, read access to account email addresses for GitHub sign-in, and access only to repositories selected by their owner. Do not request write permissions or broad repository access. Configure callback URL `http://127.0.0.1:4310/api/auth/github/callback` for this local installation. Configure user authorization and, if used, expiring user access tokens with refresh support.

Set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `GITHUB_APP_SLUG` in the private environment. Restart. Use **Integrations → Connect GitHub**, then manage the installation to select permitted repositories. Project Settings browses only repositories visible both to the authorized user and their App installation; selecting a branch records its real commit and bounded package metadata/framework detection. It never clones, builds, or runs source.

OAuth uses a one-time state, PKCE verifier, browser-bound cookie, and account binding for linking. Existing local accounts with the same email must sign in before linking. Tokens are encrypted in SQLite using the local master key. Reconnect handles unavailable/expired credentials; revoke in Integrations or GitHub settings. Private repository listing, refresh, callback, and remote revocation must all be exercised with the actual App before advertising this as operational. No real GitHub credentials were provided during this session. Listing is bounded to ten installations, the first hundred repositories per installation (five hundred total), and the first hundred branches; large installations need pagination before claiming full coverage.

Primary implementation references: [GitHub App user authentication](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-with-a-github-app-on-behalf-of-a-user), [authorization/PKCE](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps), [Node cryptography](https://nodejs.org/api/crypto.html), [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## MCP and future genuine Kiro use

The same eleven tools remain in `apps/mcp-server/src/index.ts`. Start the API; create a seven-day MCP token in Account Settings. Use a **private user-local** MCP configuration, with absolute paths to `node_modules/tsx/dist/cli.mjs` and `apps/mcp-server/src/index.ts`, and environment variables:

```text
ALTERNATEOS_API_URL=http://127.0.0.1:4310
ALTERNATEOS_MCP_TOKEN=<private token shown once>
ALTERNATEOS_PROJECT_ID=<owned project UUID>
ALTERNATEOS_SCENARIO_ID=<saved scenario UUID>
```

Do not put the token in the tracked `.kiro/settings/mcp.json`. That existing configuration remains disabled and intentionally has no token/auto-approvals. The MCP process reads its environment directly; the API `.env` loader does not populate an independently launched MCP process. Without credentials the product API returns 401. Project/scenario identifiers select scope; they do not grant access. Revoking the token removes subsequent API access.

Future genuine Kiro prompt: “List my authorized projects. Inspect the selected saved scenario. Establish a real baseline, execute bounded approved fault combinations, investigate only an observed failure with exact-signature minimization, compare evidence, reproduce it, and verify against my chosen updated environment. Record actual tool responses and unavailable observations. Do not alter source or claim causality/global minimality. Do not mark the Kiro investigation complete without this genuine session.” No Kiro AI was used for this product implementation.

## Environment reference

| Variable | Default / purpose |
|---|---|
| `PORT` | `4310`; API binds numeric loopback only |
| `ALTERNATEOS_DATA_DIR` | Repository `data/`; persistent SQLite, master key, private artifacts |
| `ALTERNATEOS_MASTER_KEY` | Optional base64-encoded 32 random bytes; otherwise private `master.key` is generated in data directory |
| `ALTERNATEOS_TARGETS` | `[]`; administrator-owned account/origin authorization records |
| `ALTERNATEOS_SECRET_<NAME>` | Optional privately supplied target credential, accessible only through an approved reference |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_APP_SLUG` | Unset; GitHub buttons are disabled/unavailable until configured |
| `ALTERNATEOS_RECORDER` | Disabled; `1` opts into local interactive recording |
| `PLAYWRIGHT_BROWSERS_PATH` | Playwright default browser cache; optional existing cache override |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` | Optional compatible installed Chromium; pinned browser preferred |
| `ALTERNATEOS_INTERNAL_FIXTURE` | Disabled; `1` starts the internal unauthenticated QuantumCart regression mode; never enable for user deployments |
| `DEMO_PORT` | `4311`, used only in explicit internal fixture mode |
| MCP variables above | Private MCP client process only |

Keep `.env`, databases, artifact directories, master key, and MCP credentials out of Git. Protect the data directory using Windows account ACLs; POSIX mode flags alone do not establish Windows protection. Back up SQLite consistently while stopped (including any WAL/SHM files), artifacts, and the encryption key together. Losing/changing the key makes saved GitHub credentials unreadable and invalidates CSRF derivations; reauthorize credentials and sign in again. Expired session/token rows are not authority.

## Migrations 9–10 and recovery

Startup extends the existing database in place: users, personal workspaces, hashed sessions/API tokens, environments, encrypted GitHub connection documents, OAuth challenges, and project associations; adds project owner/workspace/archive/timestamps with an owner index. Scenarios reuse the existing `journeys` table. Existing experiment, timeline, analysis, healing, and artifact tables remain the source of execution history. Legacy ownerless projects/evidence remain untouched and invisible to new accounts; they are not automatically assigned to the first registrant. There is no automatic legacy ownership import. Back up before upgrading. Restart marks previously queued/running records interrupted, rather than inventing completed results. The queue itself is not a distributed durable scheduler. Migration 10 adds account/origin-unique target_authorizations with persisted pending/approved/rejected/revoked decisions; existing project/experiment tables are reused. Local operator tools do not trigger application interruption recovery.

## Recommended deployment architecture and current blocker

Use a long-running private application/API service behind authenticated HTTPS, persistent database/private evidence storage, a separate disposable sandboxed browser worker with **deny-by-default egress**, verified target grants/DNS pinning at the network layer, and explicit CPU, memory, process, disk, and wall-clock limits. Do not host this unchanged in a short-lived/serverless function. Do not execute uploaded source on the developer host. Add shared session/rate-limit/job infrastructure before multiple API replicas.

The checked-in runtime intentionally stays loopback-only and rejects public Host/Origin values. It does **not** implement a verified public reverse-proxy origin contract, distributed scheduling, worker containers, kernel egress policy, per-tenant storage reservation, email verification/password recovery, or operational monitoring/backups. A proxy that rewrites headers is not proof that these requirements are met. Public multi-user deployment is blocked until that infrastructure and the complete independent-target acceptance are implemented and verified. ZIP/source execution stays omitted until a disposable worker boundary is demonstrated.
