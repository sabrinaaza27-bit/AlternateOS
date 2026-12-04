# Product verification — 4 December 2026

## Latest passing local verification — 4 December 2026

Approved execution permission now permits live loopback/browser checks. The current source passes typecheck, lint, build, **177 tests**, **9 focused onboarding browser checks**, and **15 full product browser checks**. Actual screenshots cover new/returning desktop/mobile workspaces and native modal/authorization states. Exact commands and evidence are in ONBOARDING_VERIFICATION.md, ONBOARDING_TEST_RESULTS.json, ONBOARDING_ACCEPTANCE.json and PRODUCT_ACCEPTANCE.json. The earlier connection-denied and launch failures below remain authentic historical attempts, not the current result. Live GitHub configuration and public worker deployment remain unverified.

## Earlier restricted verification snapshot

This is a Codex verification record, separate from preserved authentic Kiro work and earlier QuantumCart browser evidence. Current source extends the existing product; the complete browser acceptance gate is **blocked**.

## Actual final commands

No dependencies were installed. Existing Node 24.21.0/npm 11 and the installed Playwright cache were reused. The configured manager remains pnpm 10.30.3. The final runner invoked the existing script executables directly, sequentially, with `PLAYWRIGHT_BROWSERS_PATH` pointing at the already installed cache. Exact commands, exit codes and durations are in [PRODUCT_TEST_RESULTS.json](PRODUCT_TEST_RESULTS.json).

| Script equivalent | Actual command | Result |
|---|---|---|
| `npm run typecheck` | `node node_modules/typescript/bin/tsc --noEmit` | PASS, exit 0, 7.28s |
| `npm run lint` | `node node_modules/eslint/bin/eslint.js .` | PASS, exit 0, 6.46s |
| `npm test` | `node node_modules/vitest/vitest.mjs run --reporter=default --reporter=json --outputFile.json=work/product-tests.json` | FAIL, exit 1, 139 pass / 30 fail / 169 total, 7.57s |
| `npm run build` | `node node_modules/vite/bin/vite.js build --config apps/web/vite.config.ts` | PASS, exit 0, 2.52s |
| `npm run test:e2e:product` | `node node_modules/tsx/dist/cli.mjs tests/e2e/product-acceptance.ts` | BLOCKED, exit 1, sandboxed Chromium exits at launch, 2.41s |
| `npm run test:e2e` | `node node_modules/tsx/dist/cli.mjs tests/e2e/acceptance.ts` | BLOCKED, exit 1, ERR_NETWORK_ACCESS_DENIED on loopback navigation, 3.92s |

Logs: [typecheck](product-verification/typecheck.log.txt), [lint](product-verification/lint.log.txt), [full tests](product-verification/tests.log.txt), [build](product-verification/build.log.txt), [product browser](product-verification/product-browser.log.txt), [fixture browser](product-verification/fixture-browser.log.txt). The [browser attempt JSON](PRODUCT_BROWSER_ATTEMPT.json) records status blocked and no completed checks. No success artifacts have been substituted.

Earlier targeted commands `npm run typecheck`, `npm run lint`, `npm run build`, and `node node_modules/vitest/vitest.mjs run tests/unit/workspace-data.test.ts tests/integration/workspaces.test.ts tests/integration/mcp-product-schema.test.ts` were executed while integrating. The last targeted test run passed all fourteen tests in three files, 3.33s Vitest duration. Earlier intermediate failures were fixed rather than suppressed, including a JSON envelope needed by the encrypted GitHub credential table and an invalid rule-schema edit caught by typecheck/lint. The first final validation attempt stopped on that syntax defect; the corrected final results above supersede it. Earlier failed logs remain in ignored `work/verification-syntax-attempt`.

## What actually passed

The full suite has nine passing files and four failing files. Existing unit/property/algorithm/classification tests pass. Seven added persistence/security primitive tests, six real product HTTP/WS boundary tests and one official-SDK stdio schema test pass. They verify:

- In-place migration 9; legacy fixture records preserved and invisible to new accounts; independent projects/scenarios retained across database close/reopen.
- Real scrypt derivation, hashed tokens, session expiry/revocation, encrypted integration document round trip, actual registration and authorization middleware.
- Empty workspaces, multiple projects, forged identity rejection, CSRF denial and administrator target ownership by immutable account UUID.
- Two-account project/scenario separation; authorized owner access to existing artifact bytes and persisted report, with cross-owner denial; stale scenario revision conflict.
- Actual Node WebSocket handshake and frame filtering by authenticated owner and selected project, over paired in-memory streams.
- Bounded primitive rule evaluation with missing adapter observations UNKNOWN; prohibited IPv4 property sampling; third-party cookie-domain rejection.
- Real official MCP SDK client ↔ stdio server process discovery of all eleven product schemas, including journey/rules/environment/config fields. This is protocol discovery, not all-tool live target execution or a Kiro investigation.

HTTP/WS tests use Node's real HTTP parser, Express routing/middleware, actual SQLite/crypto, and the actual WebSocket library through paired Duplex streams. They do not stub successful API/authorization responses. ACL-only queued records and marker file bytes are explicitly marked as test fixtures; no browser outcome is asserted from them. This transport verifies no TCP/DNS/TLS connectivity and cannot replace browser acceptance.

## Failures and environmental blockers

Before implementation, the original full suite recorded 125 pass/30 fail. The final suite records 139 pass/30 fail: the same thirty tests fail when real loopback connections are denied. Seventeen fixture-variant tests, nine service tests, three downstream MCP API tests, and one security HTTP test are affected. Direct network failures report `connect EACCES 127.0.0.1`; MCP errors are downstream `fetch failed`. These are still failures, not skipped/passed assertions. The original assertions and security controls were retained. No further identical full audit is needed until networking/browser availability changes.

Product `chromiumSandbox:true` launch exits with code 2147483651 before page creation. A separately attempted installed Chrome launch also closed before producing a page. The legacy fixture runner retains its pre-existing launch settings and reaches navigation, which fails `ERR_NETWORK_ACCESS_DENIED`. An in-app browser attempt to a local preview timed out. The product script's optional `--in-process-http` mode was also attempted earlier but still could not launch sandboxed Chromium; it does not solve that process limitation. The product sandbox has not been disabled.

An additional-process-permission test request was rejected automatically because this session disallows that approval category. No hidden UI terminal or alternate network path was used to evade the restriction. Browser/network permission and authorized owner targets were requested; no response/configuration was available when this report was written.

No new independent-project baseline/failure/minimization/reproduction/healing result is claimed. Existing `COMPLETION_ACCEPTANCE.json`, `LAST_ACCEPTANCE.json`, and desktop/mobile images remain historical fixture/UI evidence from earlier sessions. New `PRODUCT_ACCEPTANCE.json` and screenshots are only written by the product script after actual checks pass.

## Frontend review findings

Reviewed modified React files and the existing custom stylesheet against component/hook/accessibility considerations. The specifically requested optional `web-design-guidelines` skill was not installed in the inspected skill locations; no compliance with that skill is claimed. Preserved the chosen visual identity, graph, floating inspector and existing keyboard console behavior. New account/project views use headings, forms, native labels/selects, explicit icon-button labels, loading/error/empty states, project-switch remounting and event/listener cleanup. Existing visible focus outlines and reduced-motion CSS are retained; responsive project/auth/form styles were added. Conditional integration/recorder controls describe actual configuration rather than fake success.

Console collapse respects `hidden`, with a dedicated CSS override; resizable logs stay bounded. Known findings: bundle warning (670.96 kB JS/63.31 kB CSS), small secondary text inherited from the approved developer-tool design, and many unverified browser behaviors because launch is blocked. Static WCAG luminance calculations found white primary-button text at 3.86:1/4.03:1 against the former bright/hover purple. Darkened those stops within the same palette to achieve 5.06:1/5.15:1; sampled muted/eyebrow text against the opaque panel is 6.11:1/5.01:1. This verifies only the sampled CSS colors, not full rendered gradient/overlay/device accessibility. Screen-reader operation, touch/keyboard transitions, overflow at new breakpoints, screenshots and broader device behavior remain pending. Static source inspection is not a substitute for those measurements.

## Preservation and reproduction

[PRODUCT_METADATA_CHECK.json](PRODUCT_METADATA_CHECK.json) records all five unchanged SHA-256 task-metadata hashes. Ten existing spec families received appended product tasks/design boundaries; earlier IDs/check states/session history remain intact. No new Kiro session, AI use, integration screenshot, commit or remote push is claimed.

Use [PRODUCT_SETUP.md](../deployment/PRODUCT_SETUP.md) for exact Windows startup and environment/GitHub/target grants. Once normal sandboxed browser execution and loopback access are available, run the same scripts without weakening controls. Inspect the product acceptance JSON and screenshots, verify real owner staging applications and GitHub configuration, then update only the tasks actually proven. The capability/readiness matrix is [PRODUCT_REPORT.md](../submission/PRODUCT_REPORT.md).

Final presentation/document checks: `npm run build` passed again after the primary-button contrast adjustment, with the same 670.96 kB JS/63.31 kB CSS advisory. See [contrast build log](product-verification/contrast-build.log.txt). A local structural check of all eleven task plans found required headings, unique task IDs and one valid dependency-wave reference per task; see [PRODUCT_SPEC_CHECK.json](PRODUCT_SPEC_CHECK.json). This is not a new Kiro IDE session/diagnostic claim. `git diff --check` passed. No engine code changed after the final comprehensive suite.
