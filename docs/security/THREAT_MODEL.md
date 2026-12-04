# Threat model — local product and preserved fixture

## Guided onboarding authorization boundary — 4 December 2026

Connection-method selection does not authorize network access. Website approval requests are persisted without contacting the target; only the local trusted administrator can approve them using `npm run targets`. HTTP requests cannot write status/owner/grant fields. The existing pinned transport, origin/Host/CSRF/session/owner checks, redirect/private-address rejection and execution limits remain in force. No self-service domain-verification claim is made: an administrator must actually establish ownership/permission.

Before project creation, actual HTTP connectivity validation creates an encrypted five-minute proof bound to the authenticated account and validated connection. Commit rechecks ownership, grant and expiry; project/environment/association writes are transactional and repeated submit uses the same generated IDs. Cancellation, pending/rejected approval and failed validation do not leave a project behind. Persisted approval revocation is observed without restarting the API. Legacy server-configured grants must be removed from their own source if they independently authorize the same target; revoking a request does not remove a separate pre-existing grant.

The operator CLI shares the live SQLite database without invoking application-restart recovery. It is not a remotely exposed admin role or arbitrary shell tool. Protect the database/master key and operator computer with OS account ACLs; no browser user acquires approval privileges. Upload/source execution remains absent, and optional demonstration configuration never relaxes target authorization. Live public worker/egress isolation and external GitHub configuration remain outside the verified local boundary.

## Product boundary assessment — 4 December 2026

The original unauthenticated demo assessment below now applies only to explicit internal fixture mode. Default startup requires real account authentication and stores no demo project. It remains a local-only service; no public-deployment security claim is made.

| Boundary | Current implementation and evidence | Residual limitation |
|---|---|---|
| Identity/session | Scrypt N32768/r8/p3, random hashed tokens, eight-hour HttpOnly SameSite sessions, CSRF HMAC, revocation; product tests pass | No email verification, password reset, MFA, account recovery, shared multi-replica sessions or live HTTPS acceptance |
| Tenant data | Owner/project checks on API, artifacts, reports, MCP and per-event WS; actual existing artifact and two-account HTTP/WS tests pass | Personal ownership only, no team roles; full live browser authorization acceptance pending |
| Target authorization | Admin-granted immutable account UUID and canonical origin; explicit consent, no user-asserted email authority; private-IP property tests pass | Human admin must establish target ownership. No automatic domain challenge. Grants loaded at restart |
| SSRF | Public IPv4-only HTTPS443 DNS validation/pinning, fixed TLS hostname, same-origin route fulfillment, all redirects denied, private/metadata origins rejected | OS-level browser egress/hostile-browser boundary not verified. IPv6 and cross-origin apps unsupported; live DNS/TLS/redirect tests blocked |
| Browser/source isolation | Product Chromium sandbox required, disposable contexts, blocked WS/service workers/popups, no source upload/build/shell/JS assertions | No disposable container/VM, CPU/memory/process limits or kernel egress enforcement; cannot expose arbitrary hostile tenant execution |
| Execution/resource limits | Sequential engine, queue 8, per-account active/queued 3 and 200/day, twelve timelines/run, twenty actions, 90s run/120s investigation; request 240/body64KiB/response4MiB/transfer32MiB/DNS5s/request8s | In-process/global quotas, no distributed admission or tenant disk reservation; application backend side effects persist |
| Artifacts/privacy | Owner-gated generated paths, existing symlink/traversal safeguards, seven-day/256MiB global cleanup, input/known-secret masks, no product traces, selected primitive adapter fields | Not universal PII or screenshot redaction; no total DB/workstation quota; transient active capture growth; synthetic staging data required |
| GitHub | PKCE/state/browser/account binding; encrypted credentials in JSON envelope; fixed GitHub endpoints/read-only metadata | Live permissions, callback, refresh and revocation unverified without App configuration. Repository access does not authorize browser mutation |
| Recorder | Local opt-in, trusted interaction events, secret fields skipped, twenty actions/three minutes, owner/project review | Browser launch/record/replay acceptance blocked; not a hosted remote recorder |

Local HTTP parser tests exercise actual Express/crypto/SQLite/WebSocket code without live TCP. They establish useful application boundaries but not network-worker isolation. All thirty network failures remain visible in the comprehensive suite. No assertions were weakened, no security exception was added, and the product Chromium sandbox was not disabled. Source execution remains omitted until its boundary is implemented and verified.

Before independent/public users: complete actual multi-project browser acceptance on owned non-QuantumCart targets; configure and verify the real GitHub App; implement/test a TLS origin contract and private worker with deny-by-default egress, process/CPU/memory/storage quotas; verify session/tenant boundaries over real networking; add operational backup/recovery, monitoring and authentication lifecycle controls. See ../submission/PRODUCT_REPORT.md. Historical fixture-only controls and limitations below remain preserved.

## Assets and authorization

Developer workstation, browser execution capability, synthetic fixture, stored records, and artifacts. The only authorized target is the fixed numeric loopback QuantumCart listener. There is no arbitrary URL API, staging project configuration, arbitrary assertion JavaScript, command execution, or external integration. Only trusted local developers should run this unauthenticated tool.

## Enforced boundaries

- Bind both services to 127.0.0.1; validate exact Host to prevent rebinding via attacker hostnames.
- Reject untrusted Origin on API requests and WebSocket upgrades. Allow the explicit Vite development origin.
- Strict Zod schemas reject unknown fields, unsupported fault/action names, and out-of-range budgets. JSON request size is bounded.
- Use a separate context per timeline, block service workers, abort cross-origin browser requests, and deny all redirects before following any hop. Numeric loopback target avoids DNS resolution/rebinding during execution.
- Ephemeral random process token authorizes fixture reset. Reset occurs before trace collection, so the token is not included in traces.
- Sequential engine, 90-second deadline, bounded action timeouts, maximum 12 executions, maximum 20 journey steps, depth 2, and cancellation.
- Parameterized SQL and transactional writes; generated artifact IDs plus a fixed filename allowlist prevent arbitrary filesystem paths.
- Network records include only method, pathname, status, duration, and failure text; no request/response headers, credentials, or bodies are copied into the UI.
- Synthetic checkout only. No real payment or private user account data.

## Residual risks and deferred work

There is no application authentication, multi-user authorization, or public deployment. The local API now uses process-wide fixed-window limits of 600 reads and 60 mutations per minute (forwarded identity headers do not bypass them). Investigations serialize ownership across child executions and have a 120-second deadline. Artifacts have seven-day retention and a 256 MiB managed quota, with generated-directory validation and symlink avoidance. The quota applies to managed artifact files, not the SQLite database or arbitrary user-created files. A trusted local process can call the API and launch repeated bounded runs; this is not a defense against a malicious local process. Native SQLite access and Playwright traces require host filesystem protection. Screenshots and traces can expose data if the fixture is replaced with a real application. Console/error credential and local-path redaction and screenshot password masking are implemented, but trace-wide sensitive-content redaction and environment-secret management are not; do not use this slice with real secrets.

The shared fixture means separate engines pointed at the same target would interfere; the intended runtime has one engine and one target. Browser contexts do not isolate database state. Experimental staging authorization must resolve and pin approved addresses, reject metadata/private ranges unless explicitly authorized, and revalidate every redirect before it can be added. Existing loopback restrictions must not be removed globally.

Artifact retention runs at startup, every minute, and after execution, excluding active timeline directories during periodic cleanup. Oldest completed directories are pruned first; structured observations are retained. Expired files return 404. A single in-flight capture can transiently exceed the managed quota until post-execution cleanup; the fixed fixture and bounded screenshots constrain that exposure. Stop all services before removing the project-local `data` directory if a complete synthetic history reset is intended. Export only reviewed synthetic evidence. No unrestricted reset/delete control is exposed in the UI.
