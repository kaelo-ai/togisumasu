# Togisumasu (self-hosted)

**Togisumasu** (研ぎ澄ます) means **“to sharpen the mind.”** It is mastery-based practice for mathematics and statistics, starting with algebra and trigonometry and built to grow into college-level and postgraduate subjects. Each person who signs in sees only their own progress. The short domain is **sumasu.xyz**.

- **Zero npm dependencies.** Uses Node 22's built-in `http`, `crypto` and `sqlite`.
- **One data file.** Everything, including the question bank, lives in `/data/togisumasu.sqlite` inside the container.
- **Questions come from SQLite.** The server generates, stores and serves them; an FTS5 index makes similar questions easy to find.
- **Topics live in SQLite.** Units, topics and prerequisites are seeded from the built-in curriculum, then managed from the admin Topics tab. Custom topics can be manual-question-only.
- **Light (black and white) and dark themes.** Use the moon/sun button in the header.
- **Optional AI tutor.** An "Explain my mistake" button uses an LLM you configure on the server (DeepSeek, OpenAI, Anthropic, Gemini, OpenRouter, Ollama or any OpenAI-compatible API).

**To deploy it online, see [DEPLOY.md](DEPLOY.md).** It covers a rented server with HTTPS, home hosting through Cloudflare Tunnel, updates and backups.

## Quick start

```bash
cp .env.example .env          # optional: add AI settings
docker compose up -d --build
# open http://localhost:3000 and create your account
```

Without Docker (Node 22.5 or newer):

```bash
npm start          # http://localhost:3000, data in ./data
npm test           # auth, isolation, question bank, catalog, admin, rate limits, AI tutor, CAPS course
npm run ai:check   # test your LLM settings
npm run questions:seed -- 20   # optional: pre-generate 20 questions per topic
npm run admin -- promote you@example.com   # make an existing account an admin
```

## Settings (`.env`)

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Port to listen on. |
| `DATA_DIR` | `./data` (`/data` in Docker) | Where `togisumasu.sqlite` lives. |
| `QUESTION_SEED_PER_SKILL` | `8` | Questions pre-generated per topic on first start. More are added on demand. |
| `ALLOW_REGISTRATION` | `true` | Set to `false` once your account(s) exist. |
| `REQUIRE_EMAIL_VERIFICATION` | auto | New accounts must click an emailed link before signing in. Auto means required only when email can reach people: not with Resend's test sender `onboarding@resend.dev`, which only delivers to the Resend account owner. Set `true` or `false` to force it. |
| `ADMIN_EMAIL` | (empty) | Comma-separated email(s) that become admin on registration or startup. Leave empty and use `node admin.js promote` instead. |
| `APP_BASE_URL` | `http://localhost:$PORT` | Public origin used in verification and password-reset links. |
| `BASE_PATH` | (empty) | Optional URL prefix if the app is served under a subpath, for example `/apps/samasu`. |
| `EMAIL_FROM` | `Togisumasu <onboarding@resend.dev>` | Sender shown to recipients. Switch this to your domain after it is verified in Resend. |
| `RESEND_API_KEY` | (empty) | Sending-only Resend key. If unset, emails are logged to the console and not sent. |
| `RESEND_TEMPLATE_VERIFY` | (empty) | Optional Resend template ID or alias. If unset, built-in HTML is sent. |
| `RESEND_TEMPLATE_RESET` | (empty) | Optional Resend template ID or alias for password-reset emails. |
| `RESEND_TEMPLATE_WELCOME` | (empty) | Optional Resend template ID or alias for the welcome email. |
| `SESSION_DAYS` | `30` | How long a sign-in lasts. |
| `COOKIE_SECURE` | `auto` | `auto` marks the cookie Secure on HTTPS requests; `true` forces it. |
| `TRUST_PROXY` | `false` | `true` only behind a reverse proxy. The production compose files set it for you. |
| `LLM_PROVIDER` | (empty, so off) | `openai`, `deepseek`, `anthropic`, `gemini`, `openrouter`, `ollama` or `custom`. |
| `LLM_API_KEY` | | Your provider key. It stays on the server. |
| `LLM_MODEL` | provider default | The provider's model id. Required except for `deepseek` and `anthropic`. |
| `LLM_BASE_URL` | provider default | Required for `custom`. Use it to point at a proxy or a local model. |
| `LLM_DAILY_LIMIT` | `30` | AI explanations per learner per day. |
| `LLM_MAX_TOKENS` | `700` | Maximum reply length. |
| `LLM_TIMEOUT_MS` | `30000` | How long to wait for the provider. |

## Third-party services

- **Sign-in:** none. Accounts, passwords and sessions are handled entirely by this server and stored in its SQLite file. No Google, Auth0, Firebase or similar is involved.
- **AI tutor:** only if you turn it on. The server sends the question, the correct answer, the worked solution and the learner's answer to your chosen provider. It never sends names, emails or other account details.
- **In the browser:** the page loads MathJax (maths rendering) from cdnjs.cloudflare.com and fonts from Google Fonts. These requests come from the visitor's browser, not your server. They can be self-hosted later if you want zero outside requests.

## How auth works

- Passwords are hashed with **scrypt** (random salt per user) and compared in constant time.
- Sessions use a random 256-bit token in an `HttpOnly; SameSite=Lax` cookie. Only its SHA-256 hash is stored.
- Every progress and AI query is keyed by the signed-in user's id, so one account can't touch another's data.
- Question reads require a session but are shared; only health, config, registration and login are public.
- Users can change their own name and password from **Settings** in the header. Changing a password keeps the current session and signs out other devices.
- Admins have a role and a `/admin` page. They can list/disable/restore/delete users, reset passwords, reset progress, curate questions and review an audit log. Disabled or deleted accounts cannot sign in and their sessions are revoked.
- Unknown emails and wrong passwords get the same error and take the same time.
- Login, registration and the AI tutor are rate-limited.
- API writes must be JSON, which, with SameSite cookies, blocks cross-site form posts.
- A Content Security Policy allows only the MathJax CDN and Google Fonts.

The browser keeps a per-user cache of your progress and a small cache of recently fetched questions. If the server is unreachable you can keep practising from the cached questions, and progress syncs when the connection returns.

## How practice is scheduled

Each topic with a question generator is taught as ordered knowledge points: a worked example, then two close variants, then a harder part. Mastery cannot come from three easy items of the first part.

A miss on a repair (or twice on the same knowledge point) queues a review of the key prerequisite actually being used, which may sit several steps back, with the message “Let’s shore up X first.” If no key prerequisite is listed, the direct prerequisites are used.

Successful practice also sends fractional review credit down the topic graph (FIRe): later work pushes back earlier due dates in proportion to how much of the earlier skill it practises. A miss pulls in the due dates of more advanced topics that depend on it. The parameters live in `public/mastery.js` (`Mastery.FIRE`). Curriculum splits, key prerequisites and manual weights are seeded from `mastery-data.js`. The session picker prefers a topic already in progress, then a core exam topic (highest score first), then a supplemental one. Core tags live in `Mastery.CORE`: a topic is seed-core when its score — CAPS Examination Guidelines (2021) paper marks for its unit, plus two points per later topic it unlocks and one point per pre-2022 NSC practice leaf — meets the threshold. Every ancestor of a core topic is also core. The config is in one place (`public/mastery.js`).

Daily progress is XP, not a raw item count. Roughly one point is one minute of focused work, and the goal is 30. XP is paid per **task**, when the task is finished: a knowledge point (worked example plus practice to 2 in a row) is 6, a topic without knowledge points 7, a repair 5, a due review or shore-up question 2, mixed review 1 per question in sets of 4, a fluency set of 5 is 2, and a quiz pays 2 per generated question plus 1.2 per mark on an NSC question, all at the end. Accuracy scales the award, a perfect hint-free run adds 20%, and quick wrong answers that look like guesses cost XP (see `docs/research/xp-design.md`; config in `Mastery.DAILY.xp`). XP never decides mastery. The Today bar reads “Today X/30 XP”. A path-blocking quiz can be deferred at most twice, or for two days from when it first came due; after that the skip button is withdrawn and new work on that route waits until the quiz is taken. Deferrals are stored on `progress.qz` (`defers`, `firstDueAt`, `lastDeferAt`) so they survive a refresh.

Review spacing uses FSRS-6 (the official ts-fsrs library, vendored in `public/vendor/`, default weights, 85% target recall at the due date: about 15% of reviews are expected to be forgotten, in exchange for fewer reviews. One constant, `Mastery.FSRS_CFG.retention`). Each mastered topic has a compact FSRS card on `skill.fs` (stability, difficulty, last review). Answers become ratings: a miss is Again, a hint or slow pass Hard, a quiz answer or one with no timing Good, a second quick clean pass in a row Easy, and a pass too fast to trust is never Easy. FIRe sits on top: implicit credit is a partial review that raises a prerequisite's stability, and an implicit penalty is a partial lapse, both weighted by the graph. Repairs and shore-ups work as before. Progress from before FSRS converts on load with every due date unchanged (stability = the old interval). Each answer and implicit review is logged in FSRS revlog form (`progress.rlq`, copied into the server's `review_log` table) for fitting weights later with `scripts/fsrs-export.js`. See `docs/research/fsrs-design.md`. Config: `Mastery.FSRS_CFG`.

Unit 0 remains the default taught path. An optional placement diagnostic can mark some Grade 10–11 foundations as already mastered, conservatively: it tests later topics first, offers an “I don’t know” button, and credits only a confident, reasonably quick correct answer. Ancestors are inferred only when a later pass depends on them and nothing in their subtree was missed, slow or skipped. A miss or skip leaves the topic on the normal path. Topics already mastered by practice are left alone. Results are listed clearly, and the diagnostic can be retaken. Config: `Mastery.PLACEMENT`.

Mastered foundation skills that need to be automatic (exponent laws, factorising, special angles, basic identities, the power rule) can appear as a short, lightly timed set of five, only inside mixed review, never in a new lesson, at most once per session, worth 2 XP for the set. Config: `Mastery.FLUENCY`.

Alongside the two-misses rule, if accuracy on a topic falls below 50% over the last six tries, the same key-prerequisite review is queued. The window and threshold live in one config object, `Mastery.RATE`.

The 58 Grade 12 CAPS-only topics that previously had no generator now have staged knowledge points as well. Sequences, finance, functions, calculus, probability and counting, statistics, analytic geometry and trigonometry use deterministic parametrised generators whose answers are computed in code (`public/caps-gen.js`, seeded from `caps-kps.js`). Euclidean geometry and interpretive statistics use the same staged shape, with diagrams drawn in code and geometry answers written as statement-and-reason chains. Methods follow CAPS and Siyavula (CC BY). The generators do not copy 2022+ exam papers, and they do not put unvetted model text into the live bank.

## Grade 12 CAPS

The algebra course and the Grade 12 CAPS course are two slices of one topic graph. A topic such as integer exponents exists once and can belong to both. `GET /api/courses` lists them; `GET /api/catalog?course=gr12-caps` returns the CAPS slice. Unit 0 (Grade 10–11 foundations) is part of that course.

NSC November papers 2012–2021 are the practice pool. Papers from 2022 onward are the exam pool. Both rules are `CHECK` constraints and SQL views (`nsc_practice_leaves`, `nsc_exam_papers`), so a query cannot mix them. A quiz (`POST /api/quiz`) always includes one practice-pool question, and only when every topic that question maps to, plus those topics' prerequisites inside the course, is mastered. `GET /api/exams` lists the 2022+ papers as full mocks and will not open a practice paper. Figures on those questions are drawn as SVG from the spec; the scanned crops are not served. Geometry figures are laid out by `euclid.js`, which solves the stated facts (on a circle, on a side, parallel, perpendicular, tangent, midpoint, equal lengths, ratios, given angles) so the drawing agrees with the question; 3D figures are drawn as a parallel projection that keeps lines, midpoints, faces and verticals. Solved positions are stored in `data/nsc/figure-layouts.json`; rerun `npm run figures:layout` after editing a figure spec (a test fails when they are stale). Euclidean proofs use a statement-and-reason picker. Answer keys are filled offline by `npm run keys:solve` or by `npm run keys:memos`. Official memos for all twenty-eight November papers (2012–2025, P1 and P2) are in `data/nsc/memos/` and load on startup. Linear programming and transformation geometry questions from 2012 and 2013 (withdrawn from CAPS) are stored and flagged out of the syllabus; they are not used in quizzes or lessons. The deterministic checker scores values, inequalities and intervals, points, trig general solutions, parameter expressions, rearranged equations and statement-reason chains; sketches, proofs and written explanations are shown with the memo answer and are never served in quizzes (see `data/nsc/memos/PROVENANCE.md`). The papers, the CAPS topic list and the skill lookup live in `data/nsc/` (see `data/nsc/PROVENANCE.md`). Bank skill ids are mapped through `bank_skill_map` and are not foreign keys. Re-import with `npm run nsc:import`.

## Question bank

The authoritative question bank lives in the server's SQLite database. Question templates are shared in `public/core.js`, and the browser fetches every practice question and worked example from the API (with a small local cache and generator fallback when offline). On startup the server fills the `questions` table (`QUESTION_SEED_PER_SKILL`, default 8 per topic), and when a learner exhausts the unseen ones it generates and stores more. Each question is stored with its prompt, hint, worked steps, answer data and a fingerprint used to avoid repeats.

`prompt_text` is indexed with **FTS5**, so operators can look up similar questions without any extra service:

```bash
node questions.js seed 20     # fill 20 questions per topic
node questions.js            # show the bank size and FTS5 status
```

The same data is available to signed-in users through `/api/questions/:id/similar` and `/api/questions/search`.

## Admin

The first admin can be bootstrapped with `ADMIN_EMAIL` in `.env`, or by making an existing account an admin:

```bash
npm run admin -- promote you@example.com
# inside Docker:
docker exec togisumasu node admin.js promote you@example.com
```

Then open **`/admin`**. The page has three areas:

- **Users** — search, disable/enable, soft-delete/restore, promote/demote admins, issue a one-time temporary password, and reset progress for everything, one whole unit, or one topic. A reset signs that user out so their next sign-in starts clean. You cannot disable, demote or delete your own account, and the last active admin is protected.
- **Topics** — create units and topics, edit names/notes/prerequisites/links, hide topics from learners, and delete custom topics/units once they are empty. Built-in topics can be edited and hidden but not deleted.
- **Questions** — filter by topic/status/source, edit or hide/delete generated questions, and add manual questions. Manual questions are stored with `source='manual'` and are never overwritten by seeding. The editor has a live MathJax preview, duplicate-prompt detection, the real answer checker, and bulk JSON/CSV import-export.
- **Audit log** — every admin change is recorded with the acting admin, action, target and details. Passwords are never written to the log.

Question edits are versionless: changing a prompt gives it a new fingerprint, so learners may see the edited version as a new question. Hiding a question removes it from practice and search without deleting its history.

## API

| Method | Path | Auth | Body / result |
|---|---|---|---|
| GET | `/api/health` | – | `{ok:true}` |
| GET | `/api/auth/config` | – | `{registration, ai}` |
| POST | `/api/auth/register` | – | `{email, name, password}` returns 201 and sets the cookie |
| POST | `/api/auth/login` | – | `{email, password}` |
| POST | `/api/auth/logout` | cookie | Clears the session |
| GET | `/api/auth/me` | cookie | `{user}` |
| GET | `/api/courses` | cookie | `{courses}` |
| GET | `/api/catalog?course=` | cookie | One course slice. Omit `course` for algebra |
| POST | `/api/quiz` | cookie | `{mastered, courseId}` → a quiz with one pre-2022 past-paper question |
| GET | `/api/exams` | cookie | 2022+ papers |
| GET | `/api/exams/:paperId` | cookie | One full exam, or 404 for a practice paper |
| GET | `/api/progress` | cookie | `{data, updatedAt}` |
| PUT | `/api/progress` | cookie | `{data}`, where `data.skills` must be an object |
| PATCH | `/api/account` | cookie | `{name?, currentPassword?, newPassword?}` updates the signed-in account |
| GET | `/api/questions/next?skill=ID&exclude=FPS` | cookie | `{question}`, or generates and stores one if every match is excluded |
| GET | `/api/questions/search?q=TEXT&limit=10` | cookie | `{items}` from the FTS5 index |
| GET | `/api/questions/:id` | cookie | `{question}` for an active question |
| GET | `/api/questions/:id/similar?limit=5` | cookie | `{items}` of lexically similar questions, same topic first |
| POST | `/api/ai/explain` | cookie | `{topic, prompt, answer, given, steps}` returns `{text, remaining}` |
| GET | `/api/admin/catalog` | admin | Units and topics with counts |
| POST | `/api/admin/units` | admin | `{id, name}` creates a custom unit |
| PATCH | `/api/admin/units/:id` | admin | `{name}` renames a unit |
| DELETE | `/api/admin/units/:id` | admin | Deletes an empty custom unit |
| POST | `/api/admin/topics` | admin | `{id, unitId, name, pre, notes, paul, os, status}` creates a topic |
| PATCH | `/api/admin/topics/:id` | admin | Updates a topic |
| DELETE | `/api/admin/topics/:id` | admin | Deletes an empty custom topic |
| GET | `/api/admin/users?q=&status=&limit=&offset=` | admin | `{items, total, limit, offset}` |
| PATCH | `/api/admin/users/:id` | admin | `{role?, status?}` for role or active/disabled changes |
| POST | `/api/admin/users/:id/reset-password` | admin | Returns `{password}` once and revokes that user's sessions |
| POST | `/api/admin/users/:id/reset-progress` | admin | `{scope:'all'\|'unit'\|'skill', value}` resets progress and revokes sessions |
| DELETE | `/api/admin/users/:id` | admin | Soft-deletes the account and revokes sessions |
| POST | `/api/admin/users/:id/restore` | admin | Restores a disabled or deleted account |
| GET | `/api/admin/questions?skill=&status=&source=&q=` | admin | Question list with filters |
| POST | `/api/admin/questions` | admin | `{skillId, question}` creates a manual question |
| PATCH | `/api/admin/questions/:id` | admin | `{question?, skillId?, status?}` edits or hides a question |
| DELETE | `/api/admin/questions/:id` | admin | Soft-deletes a question |
| POST | `/api/admin/questions/test` | admin | `{question, answer}` runs the real answer checker |
| POST | `/api/admin/questions/duplicate` | admin | `{skillId, prompt, excludeId?}` checks for a duplicate prompt |
| GET | `/api/admin/questions/export?format=json\|csv` | admin | Downloads the filtered question set |
| POST | `/api/admin/questions/import` | admin | `{format:'json'\|'csv', text}` bulk-imports questions |
| GET | `/api/admin/audit?limit=100` | admin | Recent admin changes |

## Files

```
server.js                  API, auth, admin routes, static files
questions.js               SQLite question bank, FTS5 similarity, validation and seeding
catalog.js                 units, topics, courses and the prerequisite graph in SQLite
caps.js                    Grade 12 CAPS course slice and the bank-skill lookup
nsc.js                     idempotent NSC paper import and the practice/exam pools
quiz.js                    quiz assembly (gated past papers) and exam papers
keys.js                    offline answer keys (double solve, memos, flagging)
diagrams.js                SVG figures drawn from NSC specs
euclid.js                  geometry figure layout: solves the spec's facts for point positions
admin.js                   operator CLI: promote/demote/disable/delete accounts
ai.js                      LLM providers and the tutor prompt (`node ai.js check` tests it)
public/core.js             maths parser, answer checking, skill definitions and generators
public/index.html          the app UI and learning engine
public/admin.html          the /admin UI for users, questions and audit history
test/                      API, admin and AI tests
Dockerfile                 image (node:22-alpine, runs as non-root, health check)
docker-compose.yml         local
docker-compose.prod.yml    server with a domain: app + Caddy (automatic HTTPS)
docker-compose.tunnel.yml  home machine: app + Cloudflare Tunnel
Caddyfile, .env.example, backup.sh
DEPLOY.md                  step-by-step deployment guide
```
