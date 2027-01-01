# Design decision

Use one browser bundle, a shared state transition module and two adapters. The independent demonstration uses fictional browser state. Live requests go through a same-origin Vercel endpoint with Supabase email verification and a PostgreSQL transaction. Server reads determine role, membership and allowed fields. Protect the private schema from browser SQL roles. No Vercel function writes to a local disk. Avoid a parallel rewrite of the existing lightweight HTML implementation into a UI framework. Use Vite for assets and modules.

The principal migration risks are incorrect confirmation for offers, duplicate final reservations, token leakage and copying the prototype database. Start with an empty database, reject old keys and import no records. Make story revisions explicit and keep a signed-in member's conversation scoped to its participants.
