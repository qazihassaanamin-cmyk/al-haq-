# Private preview setup

Use a fresh staging project and synthetic accounts. This repository does not provision a live service. Production changes, invitations and public launch require separate approval.

1. Install Node 24, npm and PostgreSQL client tools. Check out feature/al-haq-pilot. Run `npm ci`, `npm test`, `npm run build`, then `npm run preview`. Open the address printed by Vite. Select English or Urdu, then Explore demo. Static Vite runs the demo only. Use Vercel development tooling or an isolated Preview for /api/board.
2. In Supabase, create a separate staging project. Use the dashboard to create a verified test administrator in Auth. Copy the UUID, not an email. Use a temporary operator shell with psql and a secure connection in a private environment variable. Run the two commands below on an empty staging database. Do not run the tests against that database.
3. Keep schema haq outside exposed API schemas. Use a dedicated server login with no superuser or BYPASSRLS and no grants to client roles. See the grants below. Supabase-managed tables and end-user tokens never require a service-role key here.
4. Enable email OTP and put the token variable in the Magic Link and Confirm Signup templates. Configure SMTP appropriate to your pilot. A new Auth account alone has no board access. A valid board invitation is consumed in the first join transaction. For dashboard-precreated users use an invitation on the first visit. The first administrator instead uses Sign in. Set the staging URL and strict redirect allowlist to the exact HTTPS origin. There is no link callback in this code-based flow.
5. Import qazihassaanamin-cmyk/al-haq- in Vercel. Root directory is the repository root, framework Vite, command npm run build, output dist, Node 24. Leave main protected until review. Use the implementation branch for an approved preview. Hash routes work under / and never rewrite /api/board. Set a stable preview alias before configuring APP_ORIGIN. For automatic changing preview URLs set APP_ORIGIN for the specific stable preview domain and test through that domain. Never use a wildcard.
6. Set the server values below in Preview only. Redeploy after changing variables. Test the demo, then use separate browser profiles with synthetic accounts to verify join, moderation, concurrency, opt-in suggestions and sign-out. Do not point previews to production. Repeat with independent production values only after sign-off. Verify hosting terms and usage limits. A commercial or institution-operated deployment may require a paid plan.

```sh
psql "$STAGING_OWNER_URL" -v ON_ERROR_STOP=1 -f db/001.sql
psql "$STAGING_OWNER_URL" -v ON_ERROR_STOP=1 -v owner="$AUTH_USER_UUID" -f db/bootstrap.sql
```

Create a restricted login named haq_runtime with a unique password using secure administrative tooling. Grant only the following from the schema owner.

```sql
grant usage on schema haq to haq_runtime;
grant select on all tables in schema haq to haq_runtime;
grant insert,update on haq.members,haq.posts,haq.lines,haq.holds,haq.notifications,haq.reports,haq.throttle to haq_runtime;
grant insert on haq.accounts,haq.events,haq.receipts,haq.messages,haq.invites to haq_runtime;
grant delete on haq.lines,haq.invites to haq_runtime;
grant update(accepting) on haq.circles to haq_runtime;
```

| Setting | Value |
|---|---|
| DATABASE_URL | Supabase server pooler connection string for the restricted login, verified TLS, no prepared statements. Check network support for the selected pooler. |
| SUPABASE_URL | Exact https project URL without trailing slash |
| SUPABASE_PUBLISHABLE_KEY | Project publishable key used by the server for Auth |
| APP_ORIGIN | Origin only, e.g. https scheme and approved host, no trailing slash |
| ENABLE_AI | false by default. Set true only in an authorized environment. |
| GROQ_API_KEY | Secret server setting only, never a VITE_ variable |
| GROQ_MODEL | llama-3.3-70b-versatile by default |
| VITE_API_BASE_URL | Leave empty for same-origin web. Set to an approved HTTPS backend origin when building Android. Public value only. |

Use the template variable `{{ .Token }}`. No OTP email, check both templates, SMTP, rate limits and invitation expiry. Forbidden, verify origin and role. No data, ensure the admin UUID matches Auth and that runtime privileges, policy scope and verified certificates are configured. A refresh signs out by design. Do not disable TLS verification to address a certificate error.

Groq review flow: sign in as an invited member, start a post, enter sanitized text, expand the Groq option, preview, consent and choose individual suggestions. No chat transcript, token or payment data is required. A 12-second timeout, four requests per minute per account, output validation and manual fallback apply. Keep names and personal data out of descriptions.

Official references checked 1 Jan 2027: [Vite](https://vite.dev/guide/build), [Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Vercel terms](https://vercel.com/legal/terms), [Supabase OTP](https://supabase.com/docs/reference/javascript/auth-signinwithotp), [Groq model](https://console.groq.com/docs/model/llama-3.3-70b-versatile).
