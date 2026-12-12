# 10 Backlog and ideas worth testing

**No open GitHub issues or pull requests existed on 11 Dec 2026** (checked), and no tracker export was available. This list is assembled from the repo: the "still open" and "not built" sections of `docs/research/`, decisions that deferred work, and the known issues. Priorities are suggestions; Kaelo decides. Togi is now his personal app for testing ideas, so each item says what to test.

**In flight, not in the repo:** a **TOG-45 UI draft** sits uncommitted in the main checkout (branch `fix/tog34-diagram-labels`), touching `public/index.html`, `courses.js/.css`, `exam*.css`, `exam-style-ui.js` and `server.js`. A patch backup is at `/Users/kaelo/projects/_togi/archive/main-checkout-tog45-draft-2026-12-11.patch` (1,459 lines). The TOG-45 redesign itself shipped in PR #56; this is later work. Do not touch it. Ask Kaelo before continuing it. See [12](12-handoff.md) for what the draft touches.

## A. Small, safe cleanups (a good first PR)

| Item | Where |
|---|---|
| Fix the stale `package.json` description | `package.json` |
| Delete `topicMeta`, `riderPrompt`, `stepList` after checking references | [09](09-known-issues.md) item 8 |
| Decide the fate of the legacy self-host files (label or delete) | [09](09-known-issues.md) item 10 |
| Update "eight skills" to nine in `docs/research/skills-layer.md` 3.2 to 3.6; fix the 2012/2013 sentence in `data/nsc/PROVENANCE.md` | [09](09-known-issues.md) items 11 and 12 |
| Gate `/admin-graph.html` behind admin | [09](09-known-issues.md) item 1 |
| A test-runner wrapper that prints one total | [06](06-testing-and-local-dev.md) |

## B. Performance, cost and low-data (from the Dipalo pricing study)

1. **Response compression** with `node:zlib` (gzip/brotli) for text assets, and cache headers with versioned file names instead of `no-cache`. Test: transfer size of first load and a returning load (`curl -H 'Accept-Encoding: gzip' -sI`), and the idle Fly bandwidth.
2. **Self-host MathJax** (or a minimal SVG renderer) to remove the CDN dependency; the first step toward offline.
3. A **service worker** with an app shell and a cache of catalog and lessons, to test offline use on a cheap Android phone (Kaelo has an old one). Needs a progress-queue and conflict rule for `PUT /api/progress` first (known issue 21).
4. Split `public/index.html` (~218 KB) into modules loaded on demand.

## C. Engine and research follow-ups (each needs data or a decision)

| Idea | Source | What would settle it |
|---|---|---|
| **Log answer time and task kind** per answer, then fit XP bases and guess cut-offs (NT10 or NT20) | `docs/research/xp-design.md` "Suggested next steps" 1 and 2 | enough logged answers; then per-type guess thresholds (MCQ vs typed) |
| Soft quiz timing; quiz retake for XP | `xp-design.md` 3 and 4 | design decision |
| Server-side XP check | `xp-design.md` 5; needed before any shared league or teacher dashboard | engine location decision |
| Refit the pace estimate (`Pace.XP`) from logged task XP | `xp-design.md` 7 | logged XP |
| **Tune the JIT trigger numbers** (score >= 3 over 21 days, 2 questions, 1 probe a day) from real probe pass rates and returns-to-origin | `just-in-time-prerequisites.md` "Still open" | the telemetry below |
| **Telemetry:** a `jit_events` table, experiment arms A to D, unexplained-failure clustering | `just-in-time-prerequisites.md` | schema + logging PR |
| Let tagged past-paper parts and exam-coverage types give gap evidence (today only `prereq-tags.json`); tag MC distractors with misconceptions (`mis`) | `graph-audit-gr10-12.md` section 6 proposals; JIT doc | compare gap detection before/after |
| Offline LLM proposals for new foundations/edges, reviewed by Kaelo (runtime stays rule-based) | JIT decision 6 (undecided) | decision |
| **L6:** re-map the coarse bank-skill to topic table (`SKILL_TOPIC`) | `graph-audit-gr10-12.md` L6 | a pass over the question banks |
| Skills-layer thresholds (weak 0.6, 30-day half-life, steer every 2nd review, sets of 6) are starting values: fit them on real data | `skills-layer.md` J5 | evidence volume |
| Per-learner fitted FSRS parameters or half-life regression | `knowledge-map-design.md` "What we skipped", `fsrs-design.md` | answer-time logging, many reviews; use `scripts/fsrs-export.js --optimize` offline, review, ship by PR |
| Incorrect-worked-example comparison built from examiner misconceptions | `phd-kg-aware-ai-explanations.md` | tutor A/B plan |
| Tutor prompt variants and their A/B (prompt version and hash are already logged) | `tutor-prompt-research.md` | enough logged explanations |
| Grade 9 to 11 courses (the graph is a graph only; none are planned) | JIT doc | decision |

## D. Content

- Close exam-coverage gaps: 204 partial and 10 missing past-paper parts are held back from quizzes (`docs/content/exam-coverage.md`).
- More Key-idea figures and cards where the audit shows weak traces; the Pythagoras path is the model (`graph-audit-gr10-12.md` section 6).
- More questions and generators for topics whose bank pool is thin (`test/question-pool.test.js` guards the minimum).
- Other subjects or grades: a course is a slice of the graph (`course_topics`), and the potd `COURSES` map in `potd.js` is built for more subjects.

## E. Product ideas that fit "a place to test ideas"

Each is cheap to prototype behind a flag or a separate course and measure with `review_log` and `ai_explanations`:

1. A goal-path mode that always starts a session on the shortest path to a chosen topic (exists; test uptake).
2. Spaced past-paper parts (a quiz leaf re-served when its topic is due) instead of whole-topic review.
3. Opt-out of "Explain my mistake" per topic, and a "why did this fail" view that shows trace-down evidence to the learner.
4. Teacher/parent read-only view (needs server-side XP and a stable export).
5. The Dipalo concepts in `docs/handover/09-dipalo-rebuild-brief-for-agy.md` that can be tried inside Togi first (freemium, offline, a platform paywall) without a rewrite.
