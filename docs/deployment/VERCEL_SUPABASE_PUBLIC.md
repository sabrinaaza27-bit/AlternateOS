# Public stack using the existing Vercel and Supabase accounts

The owner selected Vercel + Supabase and requested no additional subscription. The previous Render backend/worker/database comparison is no longer the selected architecture. No paid plan, new hosting subscription, Sandbox, image publication or deployment was activated during this preparation.

## Intended boundaries

- Keep the existing Vite/React frontend on Vercel.
- Extend the existing Express API into a compatible Vercel runtime; preserve authentication, project authorization and existing endpoints.
- Use the existing Supabase PostgreSQL project for durable state, admission/leases and account/project/execution evidence. The prepared private schema and real connection are verified. The application Store still uses SQLite and must be migrated to the async PostgreSQL path.
- Evaluate Vercel Sandbox for each bounded browser execution: separate ephemeral VM, deny-all browser egress, no database/master keys inside the VM, authenticated control transport, fixed browser image, short timeout, finally-stop cleanup and no persistent snapshots by default. This provider path is not implemented or verified yet.
- Persist private artifacts through Supabase Storage with server-only access, owner checks, quotas and retention; no public bucket or upload policy has been created.

One application, the existing engines and one source of persisted evidence remain the design goal. Do not replace the engines with sample browser tests or fabricate a passing cloud run.

## Verified platform capabilities and cost limits

The [Vercel Sandbox pricing documentation](https://vercel.com/docs/sandbox/pricing) was checked on 4 December 2026. It lists Hobby included usage of 5 active CPU hours/month, 420 GB-hours/month of provisioned memory, 5,000 creations/month and 20 GB transfer/month. Hobby creation pauses at the quota without additional charges; this is bounded capacity, not unlimited free testing. Pro/Enterprise Sandbox usage is metered. Do not activate it while assuming the account is Hobby.

The connected Vercel team endpoint confirmed the intended team identity but did not return billing-plan details. A read-only browser check reached a Vercel login screen; no sign-in, plan change or billing action was performed. The actual account plan/remaining included quota is therefore **unverified**, and Sandbox activation remains pending that check. No claim of zero cost on the current account is made.

Vercel Services is documented as Beta on all plans. [Function limits](https://vercel.com/docs/functions/limitations) list a 300-second Hobby ceiling with Fluid compute. Each execution/investigation must fit a verified bounded scheduling/continuation contract rather than leaving work in a discarded in-memory queue. [Vercel Functions filesystem storage](https://vercel.com/docs/functions/runtimes#file-system-support) is ephemeral and cannot host the existing SQLite database durably.

The existing Supabase organization reports Free. Its [published pricing](https://supabase.com/pricing) has storage/egress/database quotas and inactivity pausing. A private schema/connection check does not prove public service availability, storage setup, authentication lifecycle or an operational backup/recovery strategy.

## Current implementation gate

Implemented and tested: private schema, project-bound verified-TLS pg configuration, one bounded PostgreSQL pool/transaction owner, read-only connection verification, nested savepoints, rollback and concurrent transaction separation. The real combined suite passed 191 tests including all five opt-in live Supabase transaction tests, with no skipped tests in that run. Test records were removed; no local accounts or historical execution evidence were imported.

Not yet complete: async Store/WorkspaceData consumer migration, durable cloud job admission and cancellation/restart handling, isolated browser provider/image/control channel, persistent private artifacts, exact HTTPS Host/Origin/session/WebSocket routing, actual OAuth owner credentials and the full browser-to-API-to-database-to-worker public acceptance. These are implementation gates, not tasks completed by this document. The local application remains working and loopback-bound. The previously deployed frontend remains unchanged.
