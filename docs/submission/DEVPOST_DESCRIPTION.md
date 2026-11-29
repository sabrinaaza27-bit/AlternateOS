# AlternateOS — working submission draft

**Counterfactual Software Testing Platform**  
Every decision creates a new timeline.

Software often fails when ordinary conditions interact in unexpected ways. AlternateOS turns a baseline browser journey into a bounded set of alternate executions, injects controlled faults, checks observed state against declarative invariants, and preserves evidence developers can inspect and replay.

The current executable demonstration uses QuantumCart, a synthetic checkout fixture. A normal checkout succeeds; the combination of delayed response and a repeated action creates duplicate orders in the deliberately vulnerable variant. The platform records browser actions, network evidence, state, screenshots, and a Playwright trace. A saved failure can be reproduced and re-executed against a server-idempotent fixed variant.

The product's intended innovation is the integrated counterfactual investigation workflow: explore, compare, minimize observed triggering conditions, reproduce, and verify. Browser automation, fault injection, graph visualization, and delta debugging are established techniques, not individually claimed inventions.

**Current limitations:** automatic minimization, functional MCP tools, generalized regression workflows, and meaningful Kiro-assisted implementation are still pending. This is an honest development draft; do not submit it as a description of completed capabilities. Update it using actual Kiro implementation and verification evidence before publication.
