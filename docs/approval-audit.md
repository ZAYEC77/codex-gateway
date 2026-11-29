# Approval Audit (draft)

The sidebar links to /approval-audit. The authenticated GET /api/approvals endpoint supports hostId, threadId, status, beforeId and limit (1–100). Reviews are stored in the existing SQLite database, isolated by Gateway user and host. Started and completed notifications are correlated by review ID; duplicate or late starts cannot replace a terminal record.

Sensitive action and rationale data is encrypted with the existing Gateway configuration key. Do not expose this endpoint to untrusted users; encrypted details are decrypted for the authenticated owner. Stdin action payloads are omitted. A Gateway user with multiple aliases of the same remote account may see separate entries per host.

This is a best-effort log of received Guardian notifications, not a complete security audit or an execution log. It does not capture commands that bypass review, manual approvals, offline gaps or unrelated CLI sessions unless their notifications arrive on the Gateway connection. No policy is changed. No backfill or retention policy is implemented.

Run the parser tests with node --experimental-strip-types --test tests/approval-audit.test.ts after installing dependencies. Full typecheck, formatting, persistence/isolation integration tests, localization, live refresh and E2E verification remain required before merging.
