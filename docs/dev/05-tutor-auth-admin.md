# 05 The LLM tutor, auth and email, admin pages

## The LLM tutor ("Explain my mistake")

**What it is.** An opt-in explanation after a wrong answer: the learner taps "Explain my mistake" and gets under 170 words, in a fixed structure (what went wrong, the earlier topic that explains it, 2 to 4 fix steps, a "Next time:" line, an "Ask yourself:" line), reading on a phone. It is **on in live** and **off locally** unless you configure it. Marking never depends on it: answers are marked deterministically from stored keys; the model only explains afterwards. The problem of the day never calls it (test-enforced).

**Env var names** (never print values): `LLM_PROVIDER` (empty = off), `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`, `LLM_DAILY_LIMIT` (default 30 per user per UTC day), `LLM_MAX_TOKENS` (700), `LLM_TIMEOUT_MS` (30000). Providers in `ai.js`: `openai`, `deepseek` (OpenAI-format base, or the `/anthropic` base, which switches the request format), `anthropic`, `gemini`, `openrouter`, `ollama` (no key), `custom`. On Fly the four main names exist as secrets (`fly secrets list` shows names only). Do not set them on a local run unless you must; if you do, use a throwaway key and never write it to a file in the repo.

**Check it:** `node ai.js check` (or `npm run ai:check`). With no provider set it prints "AI tutor is OFF: LLM_PROVIDER is not set (AI tutor is off)." and nothing else (verified locally). **With a provider configured it prints the provider, model and a masked key (first and last few characters) and then sends a real test question, which is a billed call.** Do not paste its output into PRs, chats or docs, and do not run it against live unless Kaelo asks.

**Flow.** `GET /api/auth/config` -> `ai: true/false` tells the client whether to show the button. `POST /api/ai/offer` records that the button was shown (per day and topic). `POST /api/ai/explain` (signed in; 6 per minute per user; daily limit; 404 if the tutor is off) builds a context (`tutor-context.js` `buildTutorContext`: course, topic, the learner's standing on the topic and its prerequisites, examiner misconceptions from `skills-review.js`) and calls `ai.complete`. Failures return 502 with a safe message and the worked solution still shows.

**Logging and privacy.** Every explanation is stored in `ai_explanations` (question, correct answer, student answer, the context sent, response, tokens, latency, provider/model, prompt version and hash) for the PhD A/B work and the admin "AI explanations" tab (summary, CSV/JSON export). `ai-log.js` redacts the API key from stored errors. Treat that table as personal learner data; do not export it into the repo. If you edit `TUTOR_SYSTEM` or the context format, bump `TUTOR_PROMPT_VERSION` in `ai.js` (a hash also catches forgotten bumps).

**Prompt research:** `docs/research/tutor-prompt-research.md`, `docs/research/phd-kg-aware-ai-explanations.md`. Tests: `test/ai.test.js` (fake OpenAI-compatible provider), `test/ai-log.test.js`, `test/tutor.test.js`.

## Auth, sign-up and email

- **Accounts:** email + password (scrypt hash, `hashPassword` in `server.js`), roles `student`/`admin`, status `active`/`disabled`/`deleted`. Sessions: random token in an HttpOnly cookie, hash stored in `sessions`, lifetime `SESSION_DAYS` (30). `COOKIE_SECURE` (`auto` by default; `true` on Fly) and `TRUST_PROXY` (`true` on Fly) matter behind a proxy.
- **Registration:** open when `ALLOW_REGISTRATION` is not `0/false/no` (live: true). `ADMIN_EMAIL` (comma list) makes those emails admin at registration, or promotes an existing account at the next boot. Operator CLI: `npm run admin -- list|promote|demote|disable|enable|restore|delete [email]` (`admin.js`); it refuses to demote or disable the last active admin.
- **Email verification** (`verificationRequired()` in `server.js`): `REQUIRE_EMAIL_VERIFICATION` of `1/true/yes` forces it, `0/false/no` turns it off; if unset it is required whenever email "can reach anyone" (`email.canReachAnyone()`: true when there is no API key, or the sender is not a `@resend.dev` address). **Consequence for local dev: with a blank `RESEND_API_KEY` verification is *on* by default and the email is only printed to the server console. Set `REQUIRE_EMAIL_VERIFICATION=false` locally** (verified: registration then returns `needsVerification: false` and signs you in). `GET /api/auth/config` shows `verifyEmail`.
- **Tokens:** verify link valid 24 h (`/verify?token=`), reset link 1 h (`/reset-password?token=`); single-use, stored hashed in `email_tokens`. Forgot-password and resend-verification return the same response whether or not the account exists. Password change/reset deletes all sessions.
- **Email sending** (`email.js`): `RESEND_API_KEY` blank = log to console (`[email:dev]`), otherwise the Resend API with `EMAIL_FROM` and optional template ids `RESEND_TEMPLATE_VERIFY`, `RESEND_TEMPLATE_RESET`, `RESEND_TEMPLATE_WELCOME` (names; if unset the built-in HTML and text are sent). `APP_BASE_URL` builds links; `BASE_PATH` supports a path prefix. Until a sending domain is verified, `onboarding@resend.dev` only delivers to the Resend account owner. Retries and idempotency keys are built in (`welcome-email/<userId>`). Tests inject a fake sender (`email.setSender`), so tests never send real mail. The email-sending history is in `test/signup.test.js` (TOG-31: friends could not sign up).
- **Rate limits:** in-memory (`rateLimited`), reset on restart.

## Admin pages

All admin API routes require an `admin` session; the pages are static files.

| Page | What | Notes |
|---|---|---|
| `/admin.html` | Tabs: Users, Topics, Questions, Skill review, AI explanations, Audit log, plus a link to the engine graph | Users: disable/restore, reset password, reset progress, role. Topics: edit units/topics and `pre` lists (admin edits survive reseeding, see [02](02-data-model.md)). Questions: CRUD, import/export, duplicate, test-mark. Skill review: topic overrides for bank skills and examiner misconceptions (`skills-review.js`, `docs/skills-review.md`). Every change goes to `admin_audit` |
| `/admin-graph.html` | The **engine graph**: every node (Grade 9 to 12 plus hidden Key ideas), both link kinds, the 9 exam skills as a lane, node panels, shortest path, learner overlay | `GET /api/admin/graph`, `/graph/node/:id`, `/graph/learner?...`; client in `public/admin-graph.js`; tests `test/admin-graph.test.js` |

Becoming admin locally: start with `ADMIN_EMAIL=you@example.test` and register that address (verified), or `npm run admin -- promote <email>` against the same `DATA_DIR`. Known issue: `/admin-graph.html` itself is served to anyone (its data APIs return 401), see [09](09-known-issues.md).
