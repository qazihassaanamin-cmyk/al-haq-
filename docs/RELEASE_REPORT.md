# Al Haq 2.0.0 · evaluation report · 1 January 2027

Implementation branch feature/al-haq-pilot, [draft pull request 1](https://github.com/qazihassaanamin-cmyk/al-haq-/pull/1). Public rollout is blocked. Use fictional data only. The original repository was empty. Main contains the baseline audit. Review and merge the implementation separately.

## Observed results

- npm ci and the Vite production build passed on GitHub. npm audit locally reported zero known vulnerabilities at the time of the check. The distribution takes approximately 432 KiB on disk. No API token or participant records are included.
- All ten automated tests passed locally. This includes migration into embedded PostgreSQL. Repeated the storage test on a separate native PostgreSQL 19 test server with concurrent clients. Exactly one last-unit request succeeded. A JSON double-encoding issue found on the native driver was fixed and the native test repeated successfully.
- Three separate Chromium sessions accessed a disposable native PostgreSQL database using a test route adapter. Invitation, optional line suggestion, posting, moderation, reserving an offer, arrangement, private message, delivery and receipt succeeded. The coordinator did not receive the private conversation. This test used simulated email verification and model responses. It did not contact Supabase Auth or Groq.
- The production browser flow and standalone demonstration passed creation, approval, reservation, messaging, confirmation, closure and reload. Horizontal overflow checks covered English and Urdu home at 320, 375, 430, 768, 1024 and 1440 pixels and twelve major routes at 320, 375 and 1440 with reduced motion. Selected images are in docs/screens. Some are tall full-page captures.
- One local cold navigation per size with headless Chromium 143, no throttling, locale preselected, via localhost produced LCP 428 ms and CLS 0.0031 at 375×850 and LCP 584 ms and CLS 0.0023 at 1440×850 using PerformanceObserver. Offline reload of the public shell succeeded after worker activation. These are lab observations only. No representative field INP, Lighthouse or slow-phone score.
- Android API 35 debug build completed locally. APK integrity, launcher, permissions, alignment, v2 and v3 signatures checked with SDK tools. Local SHA-256 113e4dc37148ae136345a30bf27d066fd5f081cbac4ab6b9223be2bd0200cb2f. Each debug build can have a different signature and checksum. The local sandbox has no Android device or KVM.

## Limits and handoff

No authorized Vercel or Supabase project or live Groq key was configured. Hosted TLS, authentication, RLS grants for the deployment role, provider responses, full account recovery, revocation and production cross-device tests remain open. Local tests do not prove hosted behavior. Signing out clears the token in memory. Shared drafts survive in-app navigation only. Refresh ends the shared session. The inbox updates on navigation through explicit Refresh and after mutations, without background push. The weekly availability note is private and does not schedule matches.

Some provider, browser validation and system prompts depend on the device language. Member text remains unchanged. Pending reading translations remain staff-only. Public references are linked. A qualified Arabic and Urdu reviewer has not approved local scripture copy. Manual screen reader, font scaling, complete keyboard, landscape, independent privacy, safety and physical phone testing remain open.

Deferred items include automatic reminder delivery, native push, quiet hours, organization campaigns, managed collection directory, automatic retention, multi-organization administration, payments and AI translation. The pilot intentionally does not certify need, ownership of goods or financial eligibility. No funds are collected.

Do not deploy from an unreviewed branch. Use separate staging and backups, follow TEST_PLAN and resolve issues before launch. Revert the frontend to the previous reviewed commit if needed. Restore schema and records from a verified staging backup only with authorization.

## Build evidence

The website passed in [GitHub Actions](https://github.com/qazihassaanamin-cmyk/al-haq-/actions/runs/53113253351). The Android job in that run uses preinstalled tooling after a previous optional SDK setup step failed. Check the conclusion of the Android job and the artifact section before installing. A passing package check alone does not demonstrate launch. The internal artifact contains its own build-specific checksum.

Additional local tests cover privacy during clarification and revision, blocking, mediated release, missing Groq configuration, sensitive input rejection, malformed responses and provider outages.
