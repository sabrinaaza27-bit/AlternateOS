# Remaining genuine Kiro investigation

The previous handoff below is preserved as historical planning. Most listed implementation now exists, from genuine Kiro work plus the later Codex local completion. Do not reimplement completed modules. Current status is in DEVELOPMENT_STATUS.md.

The user reports Kiro credits exhausted (50/50). No Kiro AI agent was invoked during Codex completion. The workspace MCP configuration is prepared but disabled. Its two absolute Node/tsx paths match the SDK-tested entrypoints. Start the loopback API and update paths if the checkout moves before a future genuine session. Official schema: https://kiro.dev/docs/mcp/configuration/ .

Future prompt when credits are available:

> Use the existing AlternateOS MCP connection to inspect the latest QuantumCart failure. Call list_projects, get_experiment_status, get_failed_timelines, compare_timelines, analyze_butterfly_effect, reproduce_bug, and verify_fix as needed. Inspect actual experiment references and preserve exact failure signatures. Explain the observed triggering conditions and the fixed-variant result without claiming formal causality. Do not regenerate specs or duplicate implementations. Append actual Kiro session/tool-exchange references to KIRO_USAGE.md, and only then complete the genuine Kiro investigation task.

SDK/Codex verification is already recorded separately in COMPLETION_ACCEPTANCE.json. It is not a substitute for that genuine investigation. Three literal Kiro review tasks also remain unchecked; technical reviews were completed by Codex without misattribution.

---

# Prioritized Kiro implementation handoff

The Codex vertical slice is executable and has real browser evidence. Open the repository root in Kiro and review AGENTS.md, DEVELOPMENT_STATUS.md, architecture, and the following draft specs. Do not claim Kiro authored the existing Codex work.

## 1. Invariant correctness

Spec: `.kiro/specs/invariant-engine`. Add richer strictly declarative schemas, evidence provenance, invariant persistence/editor, and generated correctness tests. Distinguish unavailable data, type mismatch, violated safety, and unsuccessful checkout. Preserve copied invariant definitions in replay records. Acceptance: no missing observation can pass; real browser observations agree with the evaluator.

## 2. Butterfly Effect Analysis — primary innovation

Spec: `.kiro/specs/butterfly-effect-analysis`. Create a real bounded async minimizer and evidence UI. The existing pairwise matrix is executable input evidence, not minimization. Follow the detailed contract in `docs/algorithms/FAILURE_MINIMIZATION.md`. Preserve exact signature identity, observed references, repeated attempts, cancellation, and honest inconclusive outcomes. Verify the discovered two-condition configuration through real removals and reproduction runs. Report locally minimal under the strategy, not a formal causal proof.

## 3. Functional MCP server

Spec: `.kiro/specs/kiro-mcp-integration`. Implement `apps/mcp-server` using a verified compatible official TypeScript SDK and stdio transport. Do not provide arbitrary shell, filesystem, or source-modification tools. Stdout is protocol-only; logging is stderr. Tools should call the shared engine/API boundary rather than fabricate answers:

| Tool | Actual operation |
|---|---|
| list_projects | Return authorized project records |
| create_scenario | Validate and persist a versioned journey/scenario |
| generate_timelines | Enumerate bounded validated configurations |
| execute_timeline | Enqueue a bounded serial execution |
| get_experiment_status | Read real lifecycle/progress |
| get_failed_timelines | Read actual invariant violations |
| compare_timelines | Compare saved observations |
| analyze_butterfly_effect | Execute the implemented counterfactual analyzer |
| reproduce_bug | Run the saved scenario and report signature matching |
| get_failure_report | Return sanitized recorded reproduction evidence |
| verify_fix | Execute versioned regression jobs and compare outcomes |

Acceptance: official SDK client starts the stdio server, lists tools, validates schemas, invokes tools, receives actual records, and verifies no nonprotocol stdout. Then perform and document a real Kiro investigation through these tools.

## 4. Regression, comparison, and persistence

Specs: timeline-healing, timeline-comparison, alternateos-foundation. Turn single fixed-variant replay into linked regression entities with resolved/persistent/new/inconclusive categories. Add version identity and full normalized migrations. Capture ordered per-action evidence before claiming earliest observed divergence.

## 5. Product breadth and hardening

Specs: timeline-visualization, multiverse-engine, fault-injection-engine, quantumcart-demo, security-and-isolation. Add missing baseline actions, generalized project and invariant management, explicit fault lifecycle contracts, risk priorities, quotas/retention/rate limits, accessibility, repeated benchmarking, safe packaging and CI. Do not expand arbitrary staging targets without an authorization and network-boundary design.

## Suggested first Kiro prompt

> Review AGENTS.md, DEVELOPMENT_STATUS.md, and .kiro/specs/invariant-engine. Run the existing checks. Revise the spec to fit the actual contracts, then implement and verify the richer declarative invariant engine without arbitrary JavaScript. Preserve current browser acceptance. Record your actual Kiro work, changed artifacts, test outputs, and limitations in docs/submission/KIRO_USAGE.md. Afterward review the butterfly-effect-analysis spec.

## Supported configuration guidance

Kiro IDE 1.5.37 is installed locally (verified in its installed package metadata). The `kiro --version` launcher printed that version but also emitted a sandbox chdir EPERM. No Kiro editing session or tool exchange ran during the Codex implementation.

Use [official MCP configuration](https://kiro.dev/docs/mcp/configuration/) after the real server exists. Local server entries use `command`, `args`, optional `env`, `disabled`, and `autoApprove`. Choose an absolute server entrypoint appropriate to this machine; do not commit personal paths or secrets. Keep execution tools subject to normal review. No active MCP configuration is included because no server exists yet.

Use Kiro's hook editor and [official hook triggers](https://kiro.dev/docs/hooks/types/) / [actions](https://kiro.dev/docs/hooks/actions/) to create supported `.kiro/hooks/*.json` definitions. Recipes are in `.kiro/hooks/README.md`; they have not been executed. Test a harmless trigger in the installed IDE before activating automated commands. Do not invent old `.hook` formats or claim an untested hook ran.
