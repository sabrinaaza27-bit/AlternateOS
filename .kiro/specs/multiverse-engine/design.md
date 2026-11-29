# Bounded multiverse orchestration — design

Extend the serial orchestrator with explicit duration and intervention-point contracts. Add configurable interpretable priority factors; do not treat scores as probabilities.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

