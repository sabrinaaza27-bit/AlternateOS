---
inclusion: always
---

# Architecture, testing, security, and UI

Use strict TypeScript and validated shared contracts. Keep the deterministic engine independent of LLMs. Preserve immutable experiment/journey/fixture references, signatures, and supporting evidence. Do not use eval or arbitrary shell tools. Keep one serial engine while fixtures share backend state. Browser contexts do not isolate databases. Preserve loopback Host/Origin checks, scoped interceptors, artifact allowlists, budgets, and cancellation.

Run the repository's typecheck, lint, tests, build, and real acceptance commands after relevant changes. Use generated tests for algorithm properties. Never disable tests to hide a failure. Keep documentation and status aligned with actual verification.

The UI is a dark scientific developer workspace. Use readable status text alongside green pass, red violation, amber inconclusive, purple baseline/investigation, blue running, and gray queued. All controls must work. Preserve useful empty/error/loading states, keyboard access, responsive layout, and reduced-motion behavior.
