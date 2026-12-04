# Existing Supabase project integration — 4 December 2026

Linked project: **AlternateOS**, reference `jgzhfjrlefbswpnqmcvj`, API URL https://jgzhfjrlefbswpnqmcvj.supabase.co, region `ap-northeast-1`, PostgreSQL 17. The connected provider reports ACTIVE_HEALTHY and the organization is currently on the Free plan. No new project, paid branch, paid upgrade or worker was provisioned.

## What is actually integrated

The existing project was inspected before schema changes: public application tables, migration history and the alternateos schema were empty. The repository now includes its project link, versioned PostgreSQL migrations derived from the existing Store models, and a server-only connection verifier. Two migrations were actually applied to this project through the connected Supabase account. The second corrects the action-screenshot filename pattern caught during inspection; the original migration remains intact as history.

The private `alternateos` schema has 21 tables corresponding to the existing account/workspace/project/journey/execution/analysis/healing/evidence models. All 21 have RLS enabled and anonymous/authenticated frontend roles have neither schema usage nor table access. The schema is not added to the exposed Data API schemas. No permissive frontend policies, public execution tools, fixture seeds, local account data, credentials or Kiro metadata were copied. Existing authentication was preserved rather than creating a parallel Supabase sign-in UI.

Actual PostgreSQL transactional verification inserted related synthetic account/workspace/project/execution/artifact records, accepted `step-00.png`, rejected a traversal-like filename, and rolled everything back. Final counts: 21 tables, RLS enabled on all, zero frontend-readable tables, zero test users and zero test experiments. Supabase security issues returned no warning/critical findings, with the security check complete. These are database checks, not browser experiment evidence.

## Private backend connection

In this repository's existing ignored `.env`, set only the private server connection string:

```text
SUPABASE_DATABASE_URL=<Session pooler PostgreSQL connection string from Supabase Connect>
```

Use the project's Connect → Session pooler details, including its real username and password; copy the provided hostname rather than guessing it. The checker reads the project reference from `supabase/config.toml` if SUPABASE_PROJECT_REF is not explicitly set. A direct project endpoint also works on a network with the appropriate IPv6/IPv4 access. TLS certificate verification remains enabled. The reviewed public provider CA is bundled and pinned under supabase/certs/. An operator can supply another trusted PEM as SUPABASE_CA_CERT; never disable verification. Do not put this URL into VITE variables, Git, screenshots or chat.

Run `npm run supabase:check` from the repository. The verifier uses a small bounded pg pool, enforces the selected project hostname/username boundary, parses connection fields without accepting URL SSL overrides, and checks schema/access in a READ ONLY transaction. It prints a sanitized result, never a password or connection string. Missing configuration or unsuccessful verification exits 2; that is not a passing connection test.

## Remaining runtime work

**The existing running application still persists through SQLite.** The new pg connection/verifier is a preparation boundary, not an async Store adapter. Setting the environment variable does not migrate account sessions, queue state or execution persistence. Existing tests and browser workflows continue to validate the existing local product.

Before public release: integrate and test asynchronous PostgreSQL transactions through the existing Store/WorkspaceData consumers; preserve ownership, serial execution and crash recovery; provide a safe import/backup strategy; provision a private isolated browser worker with network/resource enforcement; and implement verified HTTPS ingress/session/OAuth behavior. Google login is not implemented. No public readiness or end-to-end Supabase runtime success is claimed until those gates pass.

The owner supplied the connection string privately. The real repository-to-database pg probe passed with verified TLS: 21 tables, all RLS enabled, zero frontend-readable tables and schema parity version 10. Initial attempts correctly rejected an untrusted certificate chain and a copied password placeholder wrapper. The provider CA was added and the wrapper was corrected only after a successful read-only probe; no password was printed. The original private file is backed up under ignored work/. This proves the driver connection and schema access, not full runtime Store integration. See `docs/experiments/SUPABASE_VERIFICATION.json` for the exact status.

## Costs

The existing Free plan was retained; no paid resources were activated. [Supabase pricing](https://supabase.com/pricing) currently lists Free at US$0 with quotas and inactivity pausing, and Pro from US$25/month. Do not promise always-on public availability from an unverified free-tier setup. The earlier Render PostgreSQL proposal is superseded by the user's Supabase choice. Backend/worker hosting and any extra storage/isolation costs still need a concrete deployment plan and approval before activation.

## Transaction foundation follow-up

The verified pg configuration now lives in postgres-config.ts and is re-exported by the existing supabase.ts entry. PostgresDatabase owns the bounded pool and uses AsyncLocalStorage to retain exactly one client for a transaction, with nested savepoints and read-only mode preservation. The connection verifier reuses this owner. Actual commit, rollback, nested rollback, concurrent-client separation and read-only rejection all passed against the existing Supabase project. The combined suite passed 191 tests with zero skipped; see ../experiments/SUPABASE_TRANSACTIONS.json. This does not yet migrate Store/WorkspaceData consumers.

## Access restoration and runtime opt-in — 5 December 2026

The account connection now accesses the correct project. preserve_record_order was applied as 20261204172705 and local history aligned. Three insertion-order identity columns preserve the existing record ordering without relying on physical PostgreSQL row position. Seven actual remote transaction/Store/API checks passed; rollback left zero synthetic users/experiments. Security checks remained clean in the tested scope. See ../experiments/SUPABASE_ACCESS_RESTORED.json.

The existing API now accepts ALTERNATEOS_DATABASE=postgres explicitly (or database:'postgres' in ServiceOptions), reusing the existing Store/WorkspaceData and auth code. The unchanged default is sqlite. Do not switch the running production configuration yet: cloud worker/durable queue, artifact storage, ingress and restart/lease semantics remain release gates. This is not an automated data migration or a completed public deployment.
