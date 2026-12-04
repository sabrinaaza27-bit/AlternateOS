# Landing page and Supabase preparation verification — 4 December 2026

Codex extended the existing React/TypeScript/Vite repository. The original product and engines remain in place. No Kiro AI credits were used; five genuine task metadata hashes match the pre-change records. No Git commit, GitHub push, Vercel deployment, paid plan or browser-worker service was activated in this task. Two database migrations were applied to the owner's explicitly selected existing Supabase project.

## Implemented page

The original short landing page is now an original black/violet multiverse narrative: animated branching hero and accessible word reveal; six-stage scroll story; explicitly illustrative interactive butterfly map; actual historical dashboard capture; evidence explanation, native FAQs and working navigation. Launch App opens real /app authentication/workspaces locally. The frontend-only build reaches an honest unavailable state. It never fabricates sign-in or experiment results.

The desktop, tablet and mobile page preserves the existing logo/design language. Optional motion uses one GSAP/ScrollTrigger owner and Lenis on fine-pointer desktop; mobile keeps native scroll. Reduced motion skips the motion chunk. Pause/resume, visibility/offscreen pause, resource cleanup, pointer response and slight magnetic CTAs were implemented. No WebGL or second animation library was added. The application module was moved intact behind lazy loading; the source comparison verified that its body was preserved. Existing auth, GitHub configuration, authorization, multi-project state, testing APIs and MCP tools were not rebuilt.

Reference/license review and the final requested web-design-guidelines audit are in [design and motion architecture](../architecture/LANDING_DESIGN.md). The review found no unresolved blocking issue in the landing scope; this is not a whole-product accessibility or security certification.

## Actual commands and results

| Command/check | Actual result |
| --- | --- |
| npm install --ignore-scripts --save-exact gsap@3.15.1 lenis@1.3.30 | Two reviewed motion dependencies added; no dependency scripts run |
| npm install --ignore-scripts, after declaring pg/@types/pg 8.23.1 | Server-only PostgreSQL driver/types added; audit reported zero vulnerabilities |
| npm run typecheck | PASS, including final server CA changes |
| npm run lint | PASS, including final server CA changes |
| npm test | **186 PASS in 15 files**, unit/property/integration/security/MCP; 7.67s final full run |
| npx vitest run tests/unit/supabase-config.test.ts | **9 PASS** after provider CA addition |
| npm run build | PASS, final normal product bundle restored |
| npm run build:vercel | PASS, frontend-only preview build |
| npm run test:e2e:landing | **14 PASS**, zero page errors, including the final settled failure-color check |
| npm run test:e2e:landing -- --preview | **14 PASS**, zero page errors, no frontend API calls and no unavailable auth forms |
| npm run test:e2e:product | **15 PASS**, actual browser baseline/faults/comparison/minimization/replay/healing/account/project workflow retained |
| npm run supabase:check | PASS, actual repository pg connection, verified TLS, read-only schema/access check |
| Supabase transactional SQL and security check | 21 tables, all RLS enabled, zero frontend-readable tables; related inserts/artifact checks pass and roll back; security check complete with no warning/critical findings |
| git diff --check; metadata hashes; workspace move comparison | PASS |

The tests reused the existing Playwright browser cache and sandboxed Chromium **159.0.8154.6**, with actual loopback HTTP. Fixture execution was not parallelized. The final full test suite includes the official MCP communication tests; no new genuine Kiro session was claimed. Browser and build logs remain under ignored work/; durable JSON evidence is linked below.

Real landing checks covered semantic headline, deferred workspace code, initial CLS, wheel scrolling, six live story stages, all four condition combinations, illustration-only disclosure, fix/reset, keyboard toggles, pause cleanup, six FAQ disclosures, widths 1500/820/390/320, actual screenshot provenance, real account creation/return routing, reduced motion and a native JavaScript-disabled fallback. Initial local desktop CLS was **0**; no field performance or Lighthouse score is claimed. Current initial JS is about **253.6 kB / 79.8 kB gzip**, with optional motion and product code separated. The existing upstream module-directive and npm configuration advisories remain.

## Screenshots and records

- [Desktop hero](../screenshots/landing-desktop-hero.png), [tablet](../screenshots/landing-tablet-hero.png), [mobile](../screenshots/landing-mobile-hero.png), [full desktop page](../screenshots/landing-desktop-full.png).
- [Interactive butterfly explanation](../screenshots/landing-butterfly.png), [reduced motion](../screenshots/landing-reduced-motion.png), [frontend-only preview](../screenshots/landing-preview/landing-desktop-hero.png).
- [Local landing browser results](LANDING_ACCEPTANCE.json), [preview results](LANDING_PREVIEW_ACCEPTANCE.json), [Supabase results](SUPABASE_VERIFICATION.json).

Screenshots were captured from the implemented local page and visually inspected. The workspace image inside the showcase is an authentic pre-existing local capture from 2 December, labeled as historical rather than live platform statistics.

## Corrections and limitations

The initial lint run also picked up downloaded reference source in ignored work/; those read-only review files were renamed as text references rather than weakening project lint rules. A test telemetry Window cast was corrected after typecheck. The 320px browser check caught the old 360px body minimum; a landing-scoped fix passed. A screenshot taken mid-toggle transition was replaced with a settled capture and a real failure-color assertion. The PostgreSQL screenshot-name regex required a second recorded migration; the first was not silently rewritten. Local migration filenames were aligned with the actual provider versions.

The first pg attempt rejected an untrusted certificate chain. A reviewed/pinned public Supabase CA was added, retaining TLS and hostname verification. The next attempt rejected a copied password placeholder wrapper; a read-only probe without that wrapper succeeded before the private .env format was corrected. No credential was printed or committed. The standard repository check then passed. The initially tried public CA URL returned 404; the actual distribution source and fingerprint are documented under supabase/certs/.

**Public runtime is still incomplete.** Supabase schema and driver connectivity are prepared and verified; the actual application Store still uses SQLite. Async PostgreSQL persistence, private worker dispatch/egress/resource isolation, public HTTPS ingress/session routing and OAuth remain unfinished. No full public readiness, Vercel-hosted database/worker, live Google sign-in or deployment of this new landing page is claimed. See [Supabase setup](../deployment/SUPABASE_SETUP.md) and [public service boundaries](../deployment/PUBLIC_SERVICES.md). Safari/Firefox/physical-device and screen-reader checks remain unverified.

## Files changed in this task

- Frontend: apps/web/index.html; src/main.tsx; src/product.tsx; new src/workspace-app.tsx (moved existing implementation), components/landing.tsx, landing.css, landing-motion.ts, assets/alternateos-workspace.png.
- Dependencies/scripts: package.json and package-lock.json; no framework migration or engine dependency replacement.
- Supabase preparation: .env.example; packages/database/src/supabase.ts; apps/api/src/check-supabase.ts; supabase/config.toml; two version-matched migrations; transactional SQL verification; reviewed public CA/provenance. The owner's private .env format correction is ignored by Git.
- Verification: tests/e2e/landing-acceptance.ts; tests/unit/supabase-config.test.ts; actual JSON records and landing screenshots. Existing product acceptance generated fresh genuine records/screenshots.
- Documentation: DEVELOPMENT_STATUS.md, README.md, REMAINING_WORK.md, docs/architecture/ARCHITECTURE.md, LANDING_DESIGN.md, docs/submission/KIRO_USAGE.md, this report, public-service proposal and Supabase setup/evidence.

Other existing uncommitted work predates this task and was retained. The older OneDrive checkout was not overwritten.
