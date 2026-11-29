# Official stdio MCP server — design

Create apps/mcp-server using a current compatible official TypeScript SDK. The API is loopback-only. Keep stdout protocol-only; logging belongs on stderr. Follow docs/submission/KIRO_HANDOFF.md tool contracts.

Integration: shared schemas in packages/shared-types, persisted records in packages/database, scheduling in packages/core-engine, and real browser work in packages/browser-runner. Review existing behavior before changing public contracts. No external LLM is needed. Follow the threat model and acceptance criteria.

