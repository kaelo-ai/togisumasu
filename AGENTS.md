# Togi: agent entry file

Read this first. It is short on purpose. The full developer handover is in [`docs/dev/`](docs/dev/README.md).

## What Togi is

Togi (repo `togisumasu`) is Kaelo's personal app for testing ideas about mastery-based learning. Today it teaches CAPS Grade 12 Mathematics (South Africa) on a prerequisite graph, with spaced review (FSRS-6 plus implicit credit down the graph), DBE past papers with marking guidelines ("memos"), a problem of the day and an opt-in AI "explain my mistake". It is also the reference implementation for Dipalo (the later product); that pack lives in [`docs/handover/`](docs/handover/README.md) and is **not** your brief.

Live: https://togi.kaelom.xyz (Fly app `togisumasu`, region `jnb`). The repo is public.

## Stack

Node >= 22.5 (`node:sqlite`; the Dockerfile uses `node:22-alpine`), plain `node:http` server, vanilla browser JS with no build step, SQLite on a Fly volume. **Zero npm dependencies**; keep it that way. The mastery engine runs in the browser (`public/*.js`); the server stores one progress JSON per user and serves content.

## Commands (all checked against `main` at `8a1ac2f`, 12 December 2026)

```bash
npm test                                   # full suite, about 2 minutes, exits non-zero on any failure
npm run test:tmp-check                     # npm test, then fails if tests leaked temp folders
npm run audit:graph                        # regenerates docs/research/minimal-support-report.md
npm run audit:graph -- --check             # CI-style: fails if the committed report is stale
npm run audit:answers                      # every generator: do reference answers satisfy the displayed equation? (exit 1 if not; --db <copy of the sqlite> also audits stored rows)
npm run tag:competencies -- --check        # public/competency-map.js is up to date
node scripts/tag-prereqs.js --check        # prereq-tags.json is up to date
node ai.js check                           # is the AI tutor configured? When it is, it prints a masked key and makes one real (billed) test call
PORT=3111 DATA_DIR=/tmp/togi-dev RESEND_API_KEY= REQUIRE_EMAIL_VERIFICATION=false npm start
```

Rules for running locally: **do not use port 3000** (it is taken by OrbStack on the Mac; pick another such as 3111), always set a throwaway `DATA_DIR`, and run `npm test` in a clean shell (see [testing](docs/dev/06-testing-and-local-dev.md): exported `DATA_DIR`, `PORT`, `RESEND_API_KEY` and friends make tests fail).

## Repo map

| Path | What |
|---|---|
| `server.js` | HTTP server, auth, sessions, every `/api/*` route, static files |
| `catalog.js`, `caps.js`, `caps-kps.js`, `prereq-tags.js` | Course graph, units/topics/knowledge points, seeding, prerequisite and support links |
| `questions.js`, `keys.js`, `nsc.js`, `quiz.js`, `potd.js`, `exam-style*.js` | Question bank, answer keys and marking, past-paper import, quizzes and mocks, problem of the day |
| `coverage.js`, `minimal-support.js`, `skills-review.js` | Exam coverage, graph audit, exam-skill review data |
| `ai.js`, `ai-log.js`, `tutor-context.js` | The optional LLM tutor |
| `email.js`, `env.js` | Resend mailer (logs to console when `RESEND_API_KEY` is blank), `.env` loader |
| `public/` | The client. `index.html` is a ~218 KB monolith; `mastery.js`, `foundations.js`, `competencies.js` are the engine |
| `data/nsc/`, `data/exam-style/` | Committed past-paper and memo data, with provenance |
| `scripts/`, `test/` | Offline tools and the test suite (51 files, all wired into `npm test`) |
| `docs/dev/`, `docs/research/`, `docs/handover/` | This handover, the design notes, the Dipalo pack |
| `fly.toml`, `Dockerfile`, `.dockerignore` | Fly deploy. `DEPLOY.md`, `Caddyfile`, `docker-compose*.yml`, `backup.sh` are the older self-host path |

## Golden rules

1. **Memos decide.** Marking is deterministic from stored answer keys and never calls a model. The problem of the day is model-free (test-enforced).
2. **Exam papers stay exams.** Nov 2022 onwards is exam-only (a DB `CHECK` and views enforce it); 2012 to 2021 papers are practice.
3. OpenStax, Siyavula, CK-12 and Mind the Gap are for ideas and structure only. Never copy their text or questions.
4. Do not change `pre` (locking prerequisite) links, FSRS/FIRe constants or skill thresholds without a decision recorded in `docs/research/`. Support links never lock.
5. No new npm dependencies. No build step. No migration framework: schema changes must be idempotent (see [data model](docs/dev/02-data-model.md)).
6. Never print, log or commit secrets. Env var **names** only in docs. Never show university names in the product or docs.
7. **No force-push. No merge or deploy without Kaelo's explicit OK.** "Merge" means merge **and** deploy. Details: [working rules](docs/dev/08-working-rules.md).
8. **Reference answers must satisfy the displayed equation.** After touching a generator, bank item or worked solution, run `npm run audit:answers` (it must exit 0). Background: [content pipeline](docs/dev/03-content-pipeline.md).
9. Work in a git worktree off `origin/main`. Never touch `/Users/kaelo/projects/togisumasu` (the main checkout holds uncommitted work). Never `pkill` broadly; stop only processes you started.

## Where to read next

[`docs/dev/README.md`](docs/dev/README.md) is the index: architecture, data model, content pipeline, engine, tutor/auth/admin, testing and local dev, deploy runbook, working rules, known issues, backlog, glossary, and the final handoff list ([12](docs/dev/12-handoff.md)); recent changes are in the [changelog](docs/dev/CHANGELOG.md).
