# Public account/API release

Codex continuation, 5 December 2026. The owner requested implementation and explicitly waived new test runs. These changes have not passed a new validation suite. Earlier recorded results apply to earlier revisions only.

## Implemented in the existing application

- `api/index.ts` reuses the existing Express application with PostgreSQL. No public SQLite database, listening socket, fixture or interactive recorder is allowed. Serverless browser execution fails closed with HTTP 503 before admission; it never creates a misleading queued job.
- The public runtime requires an exact HTTPS origin and persistent session encryption key. Host/Origin checks use that configured origin; forwarded headers cannot select an application origin. Cookies retain Secure, HttpOnly, SameSite and existing CSRF checks.
- PostgreSQL atomic request counters persist across Vercel instances. Existing local limits and account/project ownership checks remain. Serverless workspaces use the existing polling path without repeated unsupported WebSocket attempts.
- Google sign-in uses browser-bound one-use state, PKCE, encrypted challenge storage and direct authenticated Google userinfo retrieval. Provider subjects link to the existing account/session model. Matching an email alone never merges an existing account. Sign into the existing account and use Account Settings to link Google.
- `PrivateArtifacts` reuses artifact_registry and the existing artifact route. Access requires project ownership, generated identifiers and unexpired metadata. Uploads reserve storage under a PostgreSQL transaction lock: 4 MiB per object, 64 MiB per account and 256 MiB aggregate. Seven-day retention is enforced on reads. The trusted operator command `npm run artifacts:retain` removes up to 100 expired objects per invocation. It is not an automatically scheduled service. Project deletion removes private objects before ownership records. Local file storage remains available for the original local runtime.
- Landing animation loops automatically; the stop/pause button is removed. The operating system reduced-motion preference still works. Existing acceptance source was updated to the requested behavior, but was not run.

## Activation

`vercel.json` is the full account/API configuration. Deploy with `vercel deploy --prod` against the existing AlternateOS project. npm 11.19.0 and package-lock.json are the selected release toolchain; historical pnpm files are preserved but excluded from the Vercel upload so the API builder does not invoke a second package manager.

Required **server-only** production variables: SUPABASE_PROJECT_REF, SUPABASE_DATABASE_URL, ALTERNATEOS_MASTER_KEY (32 random bytes in base64), ALTERNATEOS_PUBLIC_ORIGIN=https://alternate-os.vercel.app, ALTERNATEOS_DATABASE=postgres. The owner explicitly authorized saving the database connection and session key as Vercel secrets. Never use a VITE_ prefix for credentials.

For Google, supply GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET from a Google Web application OAuth client. Its exact authorized redirect URI is `https://alternate-os.vercel.app/api/auth/google/callback`. The application button appears only when both variables are configured. Follow [Google's web server OAuth guidance](https://developers.google.com/identity/protocols/oauth2/web-server). The credentials have not been provided; no live Google sign-in claim is made.

The existing GitHub App flow still requires GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and GITHUB_APP_SLUG. Callback: `https://alternate-os.vercel.app/api/auth/github/callback`. GitHub repository push credentials are separate from application OAuth credentials.

For persistent evidence, create the PRIVATE `alternateos-evidence` bucket with a 4 MiB object limit and PNG/ZIP MIME types, and set SUPABASE_SERVICE_ROLE_KEY only on the trusted API/worker. Do not add anonymous/authenticated bucket policies: users access evidence through the owner-checking application API. Neither bucket activation nor a storage credential upload has been performed in this continuation. [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

## Still incomplete

The isolated Chromium worker, authenticated provider control channel, deny-all egress/broker, durable distributed admission/leases/cancellation/recovery and deployed experiment/investigation workflow remain incomplete. An earlier Sandbox probe had no Chromium; it is not a working worker. The current in-process engine remains for local use. No unrestricted cloud-browser shortcut or new paid hosting was introduced.

Google/GitHub credentials, private storage activation/retention scheduling and actual public acceptance remain pending. Vercel Authentication has not been disabled. This release is an account/API preparation milestone, not completion of all public-service requirements. Genuine Kiro investigations remain pending and no Kiro credits were consumed.


## Actual release outcome

Production deployment dpl_6Wu12cS1TuHz1KCeK6KhxSq35gRa is READY at https://alternate-os.vercel.app. The prior attempt failed on the historical pnpm lock; npm release configuration corrected it. The five required server variables were successfully configured after explicit owner consent. Vercel Authentication remains enabled. Provider build success is not evidence that public login/database/browser flows passed: no new runtime or browser acceptance was run, per owner instruction. See ../experiments/PUBLIC_ACCOUNTS_RELEASE.json.
