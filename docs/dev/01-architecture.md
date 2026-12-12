# 01 Architecture and request flow

## Shape

One Node process, one SQLite file, static client files. No framework, no bundler, no npm dependencies.

```
browser (public/*.js, index.html)                     Fly machine (256 MB, jnb)
  engine: mastery.js, foundations.js,    HTTPS   +--------------------------------------+
  competencies.js, session-plan.js  <----------> | server.js (node:http)                |
  one progress JSON per learner                   |  auth, sessions, rate limits, routes |
                                                  |  catalog.js quiz.js potd.js keys.js  |
                                                  |  ai.js email.js ...                  |
                                                  +------------------+-------------------+
                                                                     | node:sqlite
                                                           /data/togisumasu.sqlite (1 GB volume)
```

- **The engine runs in the browser.** Scheduling, repair, trace-down and exam-skill tracking live in `public/*.js`. The server never recomputes mastery; it stores the learner's progress document verbatim (`PUT /api/progress`) and serves content. Consequence: any server-side feature (leaderboards, teacher views, XP checks) would need the engine moved or duplicated (`docs/research/xp-design.md` makes the same point about XP).
- **Shared modules are UMD.** Files such as `public/mastery.js`, `public/core.js`, `public/foundations.js`, `public/competencies.js`, `public/caps-gen.js` use `(function (root) { ... })(this)` and export through `module.exports` as well as a browser global, so the same code is loaded by `<script>` tags and by `require()` in tests and in the server (for example `catalog.js` requires `public/` files).
- **Script order matters.** `public/index.html` loads ~40 classic scripts in a fixed order (lines ~815 to ~854) and then runs one large inline script that is the app (router, screens, session loop). New client modules must be added to that list in dependency order. There is no service worker and no offline mode.
- **Generated questions** for the built-in course and Grade 12 topics come from generators in `public/core.js` and `public/caps-gen.js`; they run in the browser and mark answers in the browser. **Past-paper questions** are served from SQLite and marked on the server against stored keys.

## Server boot sequence

`node --no-warnings=ExperimentalWarning server.js` (flag hides the `node:sqlite` experimental warning):

1. `env.js` loads `.env` without overriding real env vars.
2. `server.js` opens `DATA_DIR/togisumasu.sqlite`, creates `users`, `sessions`, `progress`, `email_tokens`, `review_log` and guarded `ALTER`s on `users` (idempotent).
3. `bank.init` / `aiLog.schema` / `bank.seed` (`questions.js`) create the question bank tables and seed `QUESTION_SEED_PER_SKILL` (default 8) generated questions per skill. `bank.init` also runs `retireStaleGenerated` (old generator revisions) and, since PR #69, the **boot sweep** `retireWrongAnswers`: stored questions whose reference answer fails the equation printed in their own prompt are retired (generated rows `deleted`, manual rows `hidden`) before seeding tops the bank up. The sweep is silent; it writes no log line (see [03](03-content-pipeline.md)).
4. `catalog.init` seeds units, topics, graph nodes, CAPS course (`caps.js`), prerequisite fixes, support links, mastery data (`mastery-data.js`), the NSC import (`nsc.js`), answer keys and memo import (`keys.js`), then applies admin Skill-review overrides.
5. `server.listen(PORT, '0.0.0.0')`. The log says "Togisumasu listening on ..." and the question-bank size.

Every boot reseeds. This is what makes deploys self-healing and why seeding code must be idempotent (see [02](02-data-model.md)).

## Request flow

`server.js` `handle()`: strips `BASE_PATH` if set, sends everything under `/api/` to `api(req, res, url)`, otherwise serves a static file from `public/` (path-traversal guarded; `Cache-Control: no-cache`; **no response compression**).

Inside `api()` the order is: **public routes first**, then a sign-in gate (`401 {"error":"Sign in first."}`), then learner routes, then the admin block (`/api/admin/*`, role must be `admin`).

| Group | Routes |
|---|---|
| Public | `GET /api/health` (returns `{"ok":true}`; used by Fly checks and wake-up), `GET /api/auth/config`, `POST /api/auth/{register,login,logout,verify,resend-verification,forgot-password,reset-password}`, `GET /api/potd`, `POST /api/potd/check` |
| Signed in | `GET /api/auth/me`, `GET|PUT /api/progress`, `PATCH /api/account`, `GET /api/courses`, `GET /api/catalog?course=`, `GET /api/questions/next`, `GET /api/questions/search`, `GET /api/questions/:id` (+ `/similar`), `POST /api/quiz`, `POST /api/quiz/mark`, `GET /api/exams`, `GET /api/exams/:id`, `POST /api/exams/:id/mark`, `GET /api/exam-style`, `GET /api/exam-style/item`, `POST /api/exam-style/check`, `POST /api/ai/offer`, `POST /api/ai/explain` |
| Admin (role `admin`) | `/api/admin/users` (+ `/:id`, reset-password, restore, reset-progress), `/api/admin/units`, `/api/admin/topics`, `/api/admin/catalog`, `/api/admin/questions` (+ import, export, duplicate, test, restore), `/api/admin/skill-review`, `/api/admin/skills`, `/api/admin/graph` (+ `/node/:id`, `/learner`), `/api/admin/ai-explanations` (+ summary, export), `/api/admin/audit` |

Verified on a local server: anonymous `GET /api/admin/graph` returns 401; an admin session returns 200. `GET /admin-graph.html` (the static shell) returns 200 to anyone ([known issue](09-known-issues.md)).

Sessions are an HttpOnly cookie, `SESSION_DAYS` (default 30). Passwords are hashed in `server.js` (see `hashPassword`). Login, registration, account changes and AI calls are rate limited in memory (`rateLimited(key, max)`); the limits reset on restart.

## Learner journey (client)

Landing page (`landing-page.js`) -> sign in -> course shelf (`courses.js`, `shelf-layout.js`, `course-catalog.js`) -> daily session built by `session-plan.js` and `Mastery.pickNextTask` (see [04](04-engine.md)) -> lesson / practice / review / shore-up / Key idea card -> quiz (`exam.js`, `exam-ui.js`) -> mock exams -> exam-style bridge (`exam-style-ui.js`). Progress autosaves with `PUT /api/progress`; review events are appended to the `review_log` table from that call.

## Where to change what

| I want to... | Edit |
|---|---|
| Add an API route | `server.js` `api()`; put it below the sign-in gate unless it must be public; add a test in `test/api.test.js` or a new test file wired into `package.json` `test` |
| Change how a topic is taught | `public/kp-lessons*.js`, `public/caps-gen.js`, `public/core.js`, `public/worked-example.js` |
| Change scheduling or locks | `public/mastery.js` (needs a recorded decision, see [04](04-engine.md)) |
| Add a course or topic | `caps.js`, `caps-kps.js`, `mastery-data.js`, `catalog.js` (see [03](03-content-pipeline.md)) |
| Change email text | `email.js` (built-in HTML/text) or the Resend templates named by `RESEND_TEMPLATE_*` |
