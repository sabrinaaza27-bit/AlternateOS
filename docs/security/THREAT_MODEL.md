# Local demo threat model

## Assets and authorization

Developer workstation, browser execution capability, synthetic fixture, stored records, and artifacts. The only authorized target is the fixed numeric loopback QuantumCart listener. There is no arbitrary URL API, staging project configuration, arbitrary assertion JavaScript, command execution, or external integration. Only trusted local developers should run this unauthenticated tool.

## Enforced boundaries

- Bind both services to 127.0.0.1; validate exact Host to prevent rebinding via attacker hostnames.
- Reject untrusted Origin on API requests and WebSocket upgrades. Allow the explicit Vite development origin.
- Strict Zod schemas reject unknown fields, unsupported fault/action names, and out-of-range budgets. JSON request size is bounded.
- Use a separate context per timeline, block service workers, abort cross-origin browser requests, and deny checkout redirects. Numeric loopback target avoids DNS resolution/rebinding during execution.
- Ephemeral random process token authorizes fixture reset. Reset occurs before trace collection, so the token is not included in traces.
- Sequential engine, 90-second deadline, bounded action timeouts, maximum 12 executions, maximum 20 journey steps, depth 2, and cancellation.
- Parameterized SQL and transactional writes; generated artifact IDs plus a fixed filename allowlist prevent arbitrary filesystem paths.
- Network records include only method, pathname, status, duration, and failure text; no request/response headers, credentials, or bodies are copied into the UI.
- Synthetic checkout only. No real payment or private user account data.

## Residual risks and deferred work

No application authentication, per-client API rate limiter, multi-user isolation, retention daemon, disk quota, or public deployment exists. A trusted local process can call the API and launch repeated bounded runs; this is not a defense against a malicious local process. Native SQLite access and Playwright traces require host filesystem protection. Screenshots and traces can expose data if the fixture is replaced with a real application. Redaction and environment-secret support are not implemented; do not use this slice with real secrets.

The shared fixture means separate engines pointed at the same target would interfere; the intended runtime has one engine and one target. Browser contexts do not isolate database state. Experimental staging authorization must resolve and pin approved addresses, reject metadata/private ranges unless explicitly authorized, and revalidate every redirect before it can be added. Existing loopback restrictions must not be removed globally.

Artifact retention is manual and documented. Stop all services before removing the project-local `data` directory if a complete synthetic history reset is intended. Export only reviewed synthetic evidence. No unrestricted reset/delete control is exposed in the UI.
