# Hook recipes — configuration pending validation in Kiro

No executable hook definitions are installed or claimed to have run. Use the installed Kiro hook editor to create definitions in the current supported JSON format, then verify a real trigger. Official references: https://kiro.dev/docs/hooks/types/ and https://kiro.dev/docs/hooks/actions/ .

| Change/trigger | Intended action | Evidence to record |
|---|---|---|
| Save engine/scenario source | Run relevant unit/property tests | Actual command, exit code, failure seed |
| Save shared schema source | Run typecheck and schema tests | Rejected malformed contracts |
| Save minimizer source | Run signature-preservation property tests | Tested unrelated-signature rejection |
| Save MCP tool source | Run SDK stdio round-trip/schema tests | Actual tool list/call response, protocol-only stdout |
| Finish a Kiro implementation task | Review and update status/usage documentation | Real changed artifacts and verification |

Do not configure automatic commands for packages/scripts that do not exist yet. Do not auto-approve arbitrary tools, publish changes, or invent a hook format from memory. Use deterministic local commands for checks; use a prompt action only where contextual documentation work is useful.
