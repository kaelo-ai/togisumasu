# 06 Testing and local development

## Run the tests

```bash
npm test                      # 51 test files chained with && in package.json; about 2 minutes; exit code 0 = all pass
node --no-warnings=ExperimentalWarning test/api.test.js     # one file (all take this form; some also run under node --test)
npm run test:tmp-check        # runs npm test and fails if it left new temp folders behind (verified: exit 0, 0 leaked)
```

Result on `main` at `f5a59bb` (11 Dec 2026): **exit 0, no failures, roughly 770 checks** across the files. Re-run on `main` at `8a1ac2f` (12 December 2026, clean shell): **exit 0, no `FAIL` lines**. There is no single total: files print their own formats (`N/N passed`, `N passed, M failed`, or `node:test` "pass N"). Judge by the **exit code**, and read the failing file's own output when it is non-zero. `npm test` stops at the first failing file because of the `&&` chain.

**A new test file must be added to the `test` script in `package.json`**, otherwise it never runs (all 51 files currently are wired in).

### Run tests in a clean environment

Tests `require('../server.js')`, which loads `env.js`, which loads a repo-root `.env`, and they also read the real process environment. Verified failures when these leak in: `REQUIRE_EMAIL_VERIFICATION=false` (api 36/42, email 12/15 passed) and `QUESTION_SEED_PER_SKILL=1` (api 41/42). So: **do not export dev settings in the shell you test from, and do not leave those variables in a repo `.env`**. Tests make their own throwaway `DATA_DIR` (`test/tmpdir.js` deletes it on exit) and use a fake mail sender (`test/helpers.js`), so they never touch real data or send mail.

### What the tests cover

| Area | Files |
|---|---|
| Server and accounts | `api`, `admin`, `courses`, `email`, `signup`, `shelf`, `xp` |
| Engine | `mastery`, `fsrs`, `engine-graph`, `foundations`, `competencies`, `session-plan`, `memory-map`, `review-history`, `exam-evidence` |
| Graph and audit | `minimal-support` (hard errors fail; the committed report must be current), `admin-graph`, `caps` |
| Past papers, marking, exams | `memos` (28 memos, full leaf coverage, idempotent import), `keys`, `quiz` (no 2022+ paper in a quiz), `exam`, `exam-style`, `exam-coverage`, `forms`, `geom`, `proof-chains`, `memo-solution`, `question-pool`, `potd` (one open question a day, no account, never a model) |
| Teaching content | `lessons`, `gap-lessons`, `gr12-geometry`, `geometry-clarity`, `key-idea`, `key-idea-anims`, `worked-example`, `graph-questions`, `geo-anim`, `diagrams`, `figure-labels`, `redesign-loop` |
| Review data and AI | `skills-review`, `tutor`, `ai`, `ai-log`, `explain-guard` (tutor guard, mocked provider) |
| Answer correctness | `answer-audit` (regression for the `quad-factor` sign bug, the general invariant via `scripts/audit-answers.js`, marking fallback, boot sweep) |
| Test support (not tests) | `helpers.js`, `tmpdir.js`, `check-test-tmp.js` |

The guards worth knowing: exam-only papers can never reach quizzes, practice or exam-style (`quiz`, `exam-style`, `caps`); every knowledge point teaches before it tests (`lessons`, `gap-lessons`); the graph has no cycles or new redundant locks (`minimal-support`, `engine-graph`); the potd module imports no model code (`potd`); a staged topic never runs out of questions mid-session (`question-pool`).

### Other checks to run before a PR

```bash
npm run audit:graph -- --check             # if you touched any link or topic; drop --check to regenerate the report, then commit it
npm run audit:answers                      # if you touched a question generator: reference answers must satisfy the equation the prompt shows
npm run tag:competencies -- --check        # if you touched knowledge points, lessons or exam-coverage
node scripts/tag-prereqs.js --check        # if you touched exam-coverage or memos
npm run coverage:report                    # regenerates docs/content/exam-coverage.{md,csv}; commit if it changed
```

Run on `main` at `8a1ac2f` (12 December 2026): `npm run audit:answers` printed `Generators: 7233 equation items checked, 0 FAIL, 48365 not an equation-solving item` and exited 0. With `--db` on a throwaway seeded database it also printed `Stored bank rows: 118 equation items checked, 0 FAIL` and `Past-paper memo answers ... 1 equation items checked, 0 FAIL`. The other checks were run on `main` and report "up to date" (`audit:graph`: 0 cycles, 0 hard errors, 2 warnings, 93 redundant, 0 orphans; coverage: 824 audited parts, 610 covered, 204 partial, 10 missing).

## Local development

### Setup

```bash
git fetch origin && git worktree add ../my-task -b my-task origin/main     # always a worktree; never the main checkout
cd ../my-task
node --version        # must be >= 22.5 (node:sqlite). The Mac has v24.4.1.
# no npm install: there are no dependencies
```

### Start a server safely

```bash
PORT=3111 DATA_DIR=/tmp/togi-dev-data RESEND_API_KEY= REQUIRE_EMAIL_VERIFICATION=false npm start
```

- **Port 3000 is taken by OrbStack on Kaelo's Mac. Leave it alone**, and do not use `docker compose` locally (its file binds 3000). Pick a free port and check first: `lsof -nP -iTCP:3111 -sTCP:LISTEN`.
- **Blank `RESEND_API_KEY`** means emails are printed to the server console (`[email:dev]`) instead of sent.
- **Turn email verification off locally** (`REQUIRE_EMAIL_VERIFICATION=false`): with a blank key verification is otherwise *required* (see [05](05-tutor-auth-admin.md)), and you would have to copy the link from the console.
- **Always set a throwaway `DATA_DIR`.** The default is `./data`, next to the committed `data/nsc` content; a stray `togisumasu.sqlite` there is git-ignored but is still clutter. Delete the directory when you finish.
- Add `QUESTION_SEED_PER_SKILL=1` for a faster boot (110 bank questions instead of the default 8 per skill).
- A self-limiting run that never needs a kill: `perl -e 'alarm 100; exec @ARGV' node --no-warnings=ExperimentalWarning server.js`.

### Verified smoke test (11 Dec 2026, port 3111, throwaway data)

```text
GET  /api/health                  -> {"ok":true}
GET  /api/auth/config             -> {"registration":true,"ai":false,"verifyEmail":false}
POST /api/auth/register           -> {"ok":true,"needsVerification":false,"user":{...,"role":"admin"}}   # with ADMIN_EMAIL set to that address
GET  /api/auth/me (cookie)        -> the user
GET  /api/admin/graph (no cookie) -> 401      with an admin cookie -> 200
GET  /admin-graph.html (no cookie)-> 200      (known issue)
GET  /api/potd                    -> today's problem, no account needed
GET  / with Accept-Encoding: gzip -> no Content-Encoding header (responses are not compressed)
```

First boot logs "Togisumasu listening on http://0.0.0.0:3111 (data in ...)", the question-bank size and "AI tutor: off".

### Throwaway accounts and cleanup

Register test users against a **local** server with `@example.test` emails. Never create test accounts on the live site unless Kaelo asks; if he does, delete them afterwards (admin page -> Users, or the operator route) and confirm his own snapshot is unchanged. Remove temp `DATA_DIR`s and cookie jars when done.

### Operator CLIs (use a throwaway `DATA_DIR`)

Verified against a throwaway `DATA_DIR`: `npm run admin -- list` ("0 accounts"), `npm run questions:seed` ("Added 860 questions" at the default 8 per skill), `npm run nsc:import` (28 files, 0 inserted when already imported), `npm run keys:memos` (28 files, 1,436 keys). `npm run ai:check` exits 1 when the tutor is off (that is not a failure). `npm run fsrs:export -- --db <path to a COPY of the sqlite file>` needs an explicit database path; never point it at the live file, copy it first. `scripts/check-test-tmp.js` is what `test:tmp-check` uses.

### Editing the client

No build step: edit `public/*.js` / `public/index.html`, reload. Static files are served `Cache-Control: no-cache`. `index.html` is large; make narrow edits, and add new script tags in dependency order ([01](01-architecture.md)). Headless browser checks were done earlier with throwaway accounts on a local port; if you add UI, check at 390 px (phone) and desktop widths.

### Git

Use worktrees (`git worktree add`), one branch per task, `origin/main` as the base. Never commit `.env`, `*.sqlite*`, logs or screenshots (`.gitignore` covers logs, shots and env variants). Remote branches that exist: `main` and `fly-deploy` only (see [07](07-deploy-runbook.md)).
