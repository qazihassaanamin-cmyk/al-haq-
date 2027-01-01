# Boundaries and operations

| Actor | Permitted view and changes |
|---|---|
| Visitor | Public information, reference links, fictional simulation |
| Member | Listed circle posts, own story and pledges, participant conversations and preferences |
| Coordinator | Member abilities plus circle review, reports, invitation issuance, operational counts, dispute release. No general conversation access. |
| Circle administrator | Coordinator functions plus membership restrictions, invitation policy and staff role changes. No cross-circle UI. |
| Operator | Restricted database maintenance under recorded, approved procedures. Privileged infrastructure access is outside end-to-end encryption. |

The protected server checks origin, verified email identity, active membership and action scope. Never grant public or authenticated browser roles SQL access to haq. The restricted runtime sets a transaction-local circle for row policies. Membership lookup, throttling, invites and circle settings are server-only lookup tables. The service additionally filters participants. Tests use a constrained role to check crossing circles. RLS does not protect against an operator with unrestricted credentials.

Mitigations include escaped member content, no HTML uploads, no service worker API caching, invite digests, bearer tokens held in memory, scope checks, deadlines, throttles, unique command receipts and append-only audit triggers. Logout discards the in-memory token. It does not invalidate a previously stolen token. Configure short token lifetimes and immediately suspend compromised accounts. Groq drafting requires a separate opt-in and a configured server key. Automated redaction heuristics can miss private data.

Before processing personal data approve a retention schedule for submissions, reports, message content, account IDs, throttle buckets and backups. There is currently no automatic purge, so restrict trials to short-lived synthetic environments. For access or correction verify identity privately and minimize exports. Suspend for closure, inventory dependent records, remove or anonymize under an approved procedure and account for retained audit entries and backups. The personal export includes only date, direction, units, unit type and status.

Keep encrypted backups in a separate account. Restore into an isolated empty staging database, rerun projection checks and compare counts before switching traffic. On a suspected exposure restrict access, pause invitations and affected listings, revoke secrets, preserve minimal audit evidence, obtain incident and legal review, then restore and test before reopening. Do not put raw cases or prompts in GitHub, analytics or support logs.
