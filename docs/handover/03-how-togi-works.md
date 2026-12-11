# 03 · How Togi works

*State at `main` `157c674` (Fly v44, 11 Dec 2026). File paths are relative to the repo root. Detail lives in [README.md](../../README.md), [DESIGN.md](../../DESIGN.md) and `docs/research/`.*

## 1. Learner journey

```mermaid
flowchart TD
  L[Landing page<br/>server pre-rendered] --> S[Sign up: email + password<br/>email verification optional]
  S --> H[Home: today's session first,<br/>course map below]
  H --> Q{Session picker}
  Q -->|1. repairs, shore-ups| R[Repair / shore-up]
  Q -->|2. path-blocking quiz| QZ[Quiz with one pre-2022<br/>past-paper part]
  Q -->|3. due reviews, lowest recall first| RV[Review]
  Q -->|4. new learning| N[Topic lesson:<br/>Key idea card → KP worked example → practice]
  Q -->|nothing due| C[All caught up]
  N --> M[Mastered → FSRS card]
  RV -->|miss| R
  R -->|2 failed repairs| SH[Shore-up on key prerequisite]
  RV -->|miss traced below course| KI[Key idea: probe → card → checks → back to origin]
  H --> EX[Mock exams: 2022+ papers, timed]
  H --> POTD[Problem of the day]
  H --> SK[Exam skills list → Practise set]
  H --> MAP[Knowledge map: memory fill, goal path]
```

- **Session** — a capped daily session (TOG-30: hard cap; at most 5 review-type items per topic). The order is fixed: repairs and shore-ups, quizzes, due reviews (lowest recall first), then new learning on the goal path or core topics. When nothing is due it stops with "All caught up" (TOG-38).
- **Daily goal** — XP, about 1 XP per focused minute, default 30 (presets 20/30/45/60). "Today X/30 XP". A finish-date estimate uses the learner's real pace (TOG-49).
- **Go back** to an earlier question within a session (29 Nov).

## 2. Courses

- **One global graph; courses are slices** (`catalog.js`: `topics`, `topic_prereqs`, `topic_links` are global; a course is rows in `course_units` / `course_topics`; `catalog.learner()` projects the graph onto a course).
- Live courses: **Algebra & Trigonometry** (the original course) and **Grade 12 CAPS** (units c0–c10; Unit 0 = Grade 10–11 foundations). The Grade 12 course has 94 topics (audit §1); the whole graph has 141 nodes including 31 hidden Key ideas (unit `kg`, which no course claims).
- **Courses page** is a bookshelf of book covers (DESIGN.md "library shelf"); the landing page presents Togi as STEM (maths, physics, biology) with what is live vs coming (TOG-32). Only maths courses are live.
- **University names are hidden** on book pages (they were internal planning only). Keep this rule.
- **Core vs supplemental topics**: `Mastery.CORE` scores each topic from CAPS Examination Guidelines paper marks for its unit + 2 per later topic it unlocks + 1 per pre-2022 NSC practice leaf; ≥ 28 is seed-core and every ancestor of a core topic is core. The picker prefers in-progress, then core (highest score), then supplemental.
- **Optional placement** for Unit 0 (`Mastery.PLACEMENT`, up to 14 items): tests later topics first, has "I don't know", credits only confident, reasonably quick correct answers; ancestors inferred only when nothing in their subtree was missed/slow/skipped.

## 3. Lessons and knowledge points

- Each topic is taught as **ordered knowledge points (KPs)**: a worked example, two close variants, then a harder part. Pass = 2 correct in a row per KP (`Mastery.LESSON.passCount`). Mastery can't come from three easy items of the first part.
- **Generators**: deterministic, parametrised generators compute answers in code (`public/core.js`, `public/caps-gen.js` seeded from `caps-kps.js`, `public/foundations.js`, `public/g9-nodes.js`). Euclidean geometry uses statement-and-reason chains and code-drawn diagrams. Methods follow CAPS and Siyavula (CC BY) for structure only; generators do not copy 2022+ exam papers and no unvetted model text goes into the live bank.
- **Key idea cards** open every lesson with **Togi's own animation or figure** (TOG-35, TOG-50: an animation registry covering lines, graphs, algebra, trig, calculus, sequences, finance, probability, statistics, Euclid and foundations; reduced-motion shows the final frame; tests check every card has a scene).
- **Geometry clarity (TOG-48):** every given and used fact is marked on the figure; the angle asked for is marked; worked examples name the key idea per step; NSC Euclid diagrams were traced off the papers with givens and numbered angles.
- **Proof chains (TOG-51):** a 5-rung ladder that teaches statements, reasons and marks, from one step to full chains, with a whole-row picker for ordering and "why this chain was marked wrong" feedback (`public/proof-chains.js`, topic `euc-proof-chains`). Reviews of mastered topics rotate through all KPs.
- **Exam-style step** (30 Nov): optional scaffolded exam questions for every topic, to bridge the practice/exam gap ([exam-style-bridge.md](../research/exam-style-bridge.md)).
- **Fluency sets**: 5 lightly timed questions on automatic skills (exponent laws, factorising, special angles, identities, power rule), only inside mixed review, at most once per session.

## 4. Reviews

Summary (full detail in `04` and [review-system.md](../research/review-system.md)):
- Every mastered topic has an **FSRS-6** card; due when recall falls to **85%**.
- **FIRe**: correct answers on advanced topics give partial review credit to prerequisites; misses give partial lapses upwards.
- **Repair** after a failed review (2 in a row); **shore-up** on the key prerequisite after 2 failed repairs, or when accuracy over the last 6 tries < 50%.
- **Knowledge map** (TOG-39): each mastered topic drawn filled to its recall chance; "Also refreshed: …" shows FIRe refills; one goal topic per course with the shortest prerequisite path.
- **Exam skills** steer which part a review serves (TOG-54).

## 5. Past papers, quizzes and mock exams

- **28 November NSC Maths papers, 2012–2025, P1 and P2**, with official memos (`data/nsc/papers/`, `data/nsc/memos/`, `data/nsc/PROVENANCE.md`). 2012–2013 linear programming and transformation geometry questions (withdrawn from CAPS) are stored but flagged out of syllabus.
- **Practice pool = November 2012–2021; exam pool = November 2022 onwards.** Enforced by SQL `CHECK` constraints and views (`nsc_practice_leaves`, `nsc_exam_papers`) so a query cannot mix them.
- **Quiz** (`POST /api/quiz`): always one practice-pool part, served only when every topic it maps to (plus their in-course prerequisites) is mastered, and (ramp) the topic has two passed reviews. A path-blocking quiz can be deferred at most twice or two days.
- **Exam coverage (TOG-41):** all **824** practice parts were checked against their memos and against what the lessons teach; only checked and covered parts are served; 13 gap KPs were added. Report: [docs/content/exam-coverage.md](../content/exam-coverage.md).
- **Mock exams** (`GET /api/exams`): 2022+ papers as full timed mocks, question accordion, focused timer, untimed continuation after time is up, review, saved attempts. Mock misses feed mastery (TOG-24) — tagged parts only for Key ideas (D3).
- **Marking** is deterministic (`public/core.js`, `keys.js`): values, inequalities and intervals, points, trig general solutions, parameter expressions, rearranged equations and statement–reason chains. Sketches, proofs and written explanations are shown with the memo answer and never auto-marked in quizzes. Worked memo solutions are shown in results (TOG-37).
- **Figures** are drawn as SVG from specs (`diagrams.js`); `euclid.js` solves stated facts (on circle, parallel, perpendicular, tangent, midpoint, ratios, given angles) to lay out points; layouts are cached in `data/nsc/figure-layouts.json` and a test fails when stale. Scanned crops are not served.

## 6. Problem of the day (TOG-44)

`potd.js`: one open Grade 12 practice-pool past-paper question per day (SAST day), public and anonymous, **deterministic and LLM-free**. Parts whose figures omit named points are dropped. It includes a **repair path**: the part's topics, their prerequisite closure in learnable order, and the nearest prerequisite to repair (chosen by tagging, then memo-term overlap, then depth). If the part is tagged with a Key idea, the path adds a labelled Key idea step.

## 7. AI tutor ("Explain my mistake")

- `ai.js`, `tutor-context.js`, `ai-log.js`. **Off unless an LLM provider is configured** (`LLM_PROVIDER`; DeepSeek, OpenAI, Anthropic, Gemini, OpenRouter, Ollama or custom). Daily limit per learner (`LLM_DAILY_LIMIT`, default 30), `LLM_MAX_TOKENS` 700.
- Context sent: course, topic, KPs, lesson step, the learner's standing on the topic, up to 3 nearest prerequisites with state, examiner misconceptions for the skill; the question, correct answer, worked solution and the learner's answer. **No names, emails or ids leave the server.** Output < 170 words: diagnosis → one prerequisite link → 2–4 fix steps → "Next time:" → "Ask yourself:" ([tutor-prompt-research.md](../research/tutor-prompt-research.md)).
- Every explanation is logged for admin review (TOG-26; exports use learner ids by default).
- **Live status (confirmed by Kaelo, 11 December 2026):** the optional "Explain my mistake" tutor **is switched on in live Togi**. Togi's engine, scheduling, graph and content are rule-based, with no LLM; the one runtime LLM is this opt-in tutor, which is live. In Dipalo, AI explanations are subscriber-only (see `09` §2).

## 8. Admin

- `/admin`: users (disable, delete/restore, roles, one-time passwords, reset progress by scope), topics and units, questions (MathJax preview, duplicate detection, the real answer checker, JSON/CSV import-export), audit log; NSC skill review (`docs/skills-review.md`, `skills-review.js`).
- **Admin engine graph** (`/admin-graph.html`, `GET /api/admin/graph`, `admin-graph.js`, `public/admin-graph.js`): every node Grade 9–12, both link kinds, an exam-skills lane with skill links, node detail (minimal support, skills, tagged parts), and a **learner overlay** showing memory, traced gaps and weak skills. Opening a learner overlay writes an admin audit row. *Known gap:* signed out, the page frame loads empty; the data API is admin-only.

## 9. Stack, data and deploy

- **Node 22, zero npm dependencies** (built-in `http`, `crypto`, `node:sqlite`), vanilla JS front end, one SQLite file (`/data/togisumasu.sqlite`). Vendored ts-fsrs (MIT, ~196 KB) in `public/vendor/`. MathJax and Google Fonts from CDNs.
- **Auth**: scrypt passwords, 256-bit session token in an HttpOnly SameSite=Lax cookie (only its SHA-256 stored), rate limits, JSON-only writes, CSP. Optional Resend email for verification/reset/welcome.
- **Progress** is a per-user JSON document (`progress` table; `PUT /api/progress`), cached in the browser; the browser can keep practising from cached questions offline and syncs when back. Review-log rows are copied into `review_log`.
- **Question bank** in SQLite with FTS5 for similar-question lookup; generated on demand and stored with a fingerprint.
- **Deploy**: Fly.io app `togisumasu`, region `jnb`, single machine, auto-stop (`fly.toml`, [DEPLOY.md](../../DEPLOY.md)). Docker and Caddy/Cloudflare-tunnel compose files exist for self-hosting.
- **Tests**: ~50 test files in `test/`, about 760 tests at TOG-54 (`npm test`), including graph, relock, trace, tag, FSRS, XP, potd, admin graph, minimal-support and competency tests.
- **Design system**: [DESIGN.md](../../DESIGN.md) — warm paper, ink, one seal red, Bricolage Grotesque / IBM Plex; "one idea per screen"; still motion with reduced-motion end states; plain voice ("Check", "Hint", no exclamation marks).
