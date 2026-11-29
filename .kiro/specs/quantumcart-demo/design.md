# Controlled fixture coverage — design

Preserve the expiring-guard demo and fixed ledger. Extend product/detail/cart/history UI, test-state lifecycle, and failure-recovery scenarios only after core analysis works.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

