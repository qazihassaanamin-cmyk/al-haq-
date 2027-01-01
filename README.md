# Al Haq • الحق

Tavryc Apps · Proposed community pilot with Aziza Bibi Trust

A bilingual directory for invited adults in Jauharabad and Khushab. Post a request or offer, divide it into units and let different neighbours take a part. The receiver confirms actual delivery. The app never processes money.

![Al Haq public homepage](docs/screens/home-1440.webp)

[Phone](docs/screens/home-375.webp) · [اردو](docs/screens/urdu-375.webp) · [Explore](docs/screens/en-explore-375.webp) · [Design review](docs/DESIGN_SYSTEM.md)

## Try the fictional demo

Install Node 24. Check out branch feature/al-haq-pilot in [the repository](https://github.com/qazihassaanamin-cmyk/al-haq-). From its root run:

```sh
npm ci
npm test
npm run build
npm run preview
```

Open the local address printed by Vite. Pick English or Urdu, choose Explore demo, then open the study request. Reserve one book, send a message, arrange the handover and mark it delivered. Use Switch role to choose Member A and confirm receipt under Messages. For a new submission switch to Coordinator, review the oldest waiting rows and record the decision. The fictional board remains in that browser. Profile offers a reset.

## Shared access and AI

Static hosting supports only the demo. The shared site needs Vercel functions, a new PostgreSQL database, Supabase email OTP and a bootstrapped administrator. No hosted domain is included. [Private staging guide](docs/DEPLOYMENT_VERCEL.md) covers every setting in .env.example. Keep server secrets away from Git and the mobile build.

Groq is optional. Set ENABLE_AI=true and GROQ_API_KEY privately on the server, optionally change GROQ_MODEL and redeploy the preview. In an invited account start a post, enter a description, preview what will be sent and choose which suggestions to add. The draft assistant cannot approve cases, send messages or produce religious guidance. It is unavailable in the standalone simulation.

## Build and verification

- [Android](docs/ANDROID_BUILD.md) · Run bash android/build.sh after SDK setup. Local assets are bundled. A live Android service requires a configured HTTPS backend.
- [Test plan](docs/TEST_PLAN.md) · Run npm run browser against the preview with CHROME set. tests/sessions.js exercises three separate browser contexts against disposable PostgreSQL.
- [Release report](docs/RELEASE_REPORT.md) · staging and review gates.
- [Product](docs/PRODUCT_SPEC.md) · [Architecture](docs/ARCHITECTURE.md) · [Assets](docs/ASSET_REGISTER.md) · [Original audit](docs/UX_AUDIT.md)
- [Safety](docs/SAFEGUARDING.md) · [Moderation](docs/MODERATION.md) · [Security](docs/SECURITY_PRIVACY.md) · [Reading governance](docs/ISLAMIC_CONTENT.md)

This is an evaluation build. Obtain independent safeguarding, security, legal and editorial review and permission from any proposed partner before real participation.
