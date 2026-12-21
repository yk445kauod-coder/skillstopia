# Contributing to Skillstopia

Thanks for helping. Skillstopia is a bilingual skills library with server-graded
assessments and verifiable certificates, written in plain Node.js with no dependencies.

## Before you start

- For anything larger than a typo, open an issue first so we can agree on the approach.
- Issues labelled `good first issue` are scoped for a first contribution.
- Be kind: see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Development setup

Requires Node 22 or newer. There is nothing to install.

```bash
CERT_SECRET=dev npm start     # http://localhost:3000
npm test
npm run check
```

## Ground rules

- **Arabic and English stay in step.** Every user-facing string lives in `lib/i18n.mjs`
  and every catalogue field carries `en` and `ar`. The i18n test fails when they drift.
- **The answer key never reaches the client.** Grading happens in `lib/grading.mjs` on
  the server; `publicAssessment()` is what the API returns.
- **No new dependencies without a reason.** The project runs on the Node standard
  library, which keeps CI fast and the supply chain small.
- **Tests come with behaviour.** Grading, certificates and the HTTP routes all have
  tests; a change to any of them should add or adjust one.
