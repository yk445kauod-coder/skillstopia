# Skillstopia

<p align="center"><img src="brand/banner.svg" alt="Skillstopia - skills, paths and graded exams" width="100%"></p>

A bilingual (English / Arabic) skills library: browse skills, follow a learning path,
take an assessment that is **graded on the server**, and get a **free certificate** with a
public verification code.

Arabic-first by design: every skill, question and option carries an `en` and an `ar`
value, and the interface switches to RTL when you pick Arabic.

> **Status: working MVP.** The catalogue, learning paths, server-side grading and
> certificate issuing/verification all work and are covered by tests. What does **not**
> exist yet is listed under [Not built yet](#not-built-yet).

## What works

- **Skills catalogue** — title, summary, level and estimated minutes, in both languages.
- **Learning paths** — an ordered list of skills (`data/catalog.json`).
- **Assessments** — single-choice and multi-choice questions, graded on the server.
  The answer key never leaves the server: `/api/catalog` strips it, and a test asserts
  that.
- **Certificates** — issued when an attempt reaches the pass mark. The code is an
  HMAC-SHA256 of the learner, assessment, score and issue time, so a tampered record
  fails verification. Certificates are checked from the home page or the API.
- **Bilingual UI** — one HTML page, a language toggle, `dir="rtl"` for Arabic.

## Run it

Requires Node 22 or newer. There are no dependencies to install.

```bash
CERT_SECRET=change-me npm start      # http://localhost:3000
```

`CERT_SECRET` signs certificate codes. Without it the server runs with a development
secret and warns; certificates issued that way must not be trusted. See `.env.example`.

Attempts and certificates are stored in `data/runtime/store.json` (git-ignored). The
catalogue in `data/catalog.json` is the seed content.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Liveness and catalogue size |
| `GET` | `/api/catalog` | Skills, paths and public assessments (no answers) |
| `GET` | `/api/assessments/:id` | One assessment without the answer key |
| `POST` | `/api/assessments/:id/submit` | Grade `{ learner, answers }`, issue a certificate on a pass |
| `GET` | `/api/certificates/:code` | Verify a certificate code |

```bash
curl -s localhost:3000/api/assessments/balance-sheet-quiz/submit \
  -H 'content-type: application/json' \
  -d '{"learner":"Youssef","answers":{"q1":0,"q2":[0,1]}}'
```

```json
{
  "score": 100, "correct": 2, "total": 2, "passed": true,
  "certificate": { "code": "M3SY92SHQM", "learner": "Youssef", "score": 100, "issuedAt": "..." }
}
```

## Tests

```bash
npm run check   # syntax check every module
npm test        # 24 tests: grading, certificates, i18n parity, HTTP API
```

The suite covers the cases that break in practice: a multi-choice answer given in a
different order, a missing answer, an unknown question id, malformed JSON, a tampered
certificate, a certificate signed with another secret, and a missing Arabic translation.

## Adding a skill

1. Add the skill to `data/catalog.json` with `title` and `summary` in `en` and `ar`.
2. Add an assessment with `passScore` and questions; each question has `type`
   (`single` or `multi`), bilingual `prompt` and `options`, and a `correct` index or
   index list.
3. Run `npm test`. The i18n test fails if a key is missing from either language.

## Not built yet

- **Accounts.** There is no sign-up or login. A learner types their name, and anyone
  holding a certificate code can verify it. A real deployment needs accounts before
  certificates can mean anything more than "this code was issued".
- **A database.** State is a JSON file written atomically, which is fine for one process
  and wrong for more than one. The original plan named Cloudflare D1.
- **Lesson content.** Skills describe a topic; there are no lessons, videos or exercises
  inside a skill yet.
- **Deployment.** Nothing is hosted. `npm start` is the only way to run it.

## License

MIT.
