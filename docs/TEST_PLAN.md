# Test plan

Use fictional fixtures only. Start with Node 24 and npm ci. Run npm test, npm run build, npm audit --audit-level=high. In another terminal start npm run preview -- --host 127.0.0.1. With Chrome installed run:

```sh
CHROME=/path/to/chrome APP_TEST_URL=http://127.0.0.1:4173/ SHOTS=/tmp/al-haq node tests/browser.js
```

The suite checks the demo profile lifecycle, new post approval, reservation, message, arrangement, delivery, receipt, closure, reload and horizontal overflow. It captures main routes in English and Urdu at phone and desktop widths. Check the resulting images, keyboard order, focus outlines, Escape, system font scaling, 200% zoom, landscape, touch targets, large numbers and mixed direction text manually. Repeat once with networking disabled after initial service worker activation. Public pages must remain available, live commitments must fail safely. Check retry after reconnection.

Use dedicated empty disposable PostgreSQL databases. The following commands create a schema and the storage suite creates a test role. Never set these URLs to the pilot.

```sh
TEST_ONLY_FRESH_POSTGRES="$FRESH_STORAGE_DB" node --test tests/storage.test.js
CHROME=/path/to/chrome APP_TEST_URL=http://127.0.0.1:4173/ TEST_ONLY_FRESH_POSTGRES="$FRESH_BROWSER_DB" node tests/sessions.js
```

The first checks one-use invites, RLS with a constrained database role, independent circles, concurrent last-unit reservations, suspended access and thread isolation. The second runs three browser sessions and the PostgreSQL adapter with simulated OTP, API routing and Groq. It exercises accepting a suggested line and confirming an offer as the recipient. It cannot establish that a hosted Auth provider or the deployed endpoint is working.

Before shared access, repeat in isolated staging with real OTP and independent test identities. Check invitation replay, unauthorized and stale sessions, cross-circle access, rate and size limits, restricted database grants, malicious text displayed literally, private URLs after logout, and conflicts after simultaneous submissions. Test opt-out and failed model calls, data minimization and no private payload in logs. Restart and restore to a clean database. Test screen readers and low-bandwidth devices, measure LCP, CLS and interaction latency with a production build. Test Android cold start, sign-in, back, rotate, keyboard, offline, sign-out, and web-to-phone receipt verification. Record actual results before authorizing a pilot.
