# 04 The engine

The engine is client-side and mostly pure functions over a progress object: `public/mastery.js` (topics, FSRS, FIRe, repair, XP, task picking), `public/foundations.js` (Key ideas and trace-down), `public/competencies.js` (exam skills), `public/session-plan.js`, `public/pace.js`, `public/memory-map.js`. They are UMD modules, so tests `require()` them directly (`test/mastery.test.js`, `test/fsrs.test.js`, `test/foundations.test.js`, `test/competencies.test.js`, `test/session-plan.test.js`, `test/xp.test.js`, `test/memory-map.test.js`).

The reasoning for every number is in `docs/research/`. **Do not change a constant without a dated decision there** (Kaelo decides; the research notes record "Decisions (date)" sections). Constants below are quoted from the code on `main`.

## Topic state and the learning loop

- State per topic lives in `progress.skills[id]`: `lv` (0 = not learned; >0 = learned, and an interval step), `fix` (repair flag), FSRS memory fields, `due`, recent answers `rec`, etc. A topic is "mastered" when `lv > 0 && !fix`.
- **Lesson**: worked example, then close variants. `LESSON = { passCount: 2, failsBeforeShore: 2, maxRepairTries: 6 }`: a knowledge point passes after 2 correct close variants; 2 failures on one KP queue a shore-up of its key prerequisite; a repair session stops after 6 tries (`maxRepairTries`).
- **Repair**: a miss on a learned topic (or a failed quiz) sets `fix`. It clears after 2 correct answers in a row; then `lv` is at least 1 and the topic is due in a day.
- **Shore-up** (`progress.shore`): a short review of a prerequisite when a topic keeps failing. Queue items carry `from` and `reason`.
- **Task order** (`Mastery.pickNextTask`, also the home "Today" list): repairs, then shore-ups, then a due quiz, then due reviews (sorted by risk, `byRisk`), then the next open frontier topic (`isOpenForNew`, `pickRecommendedFor`), else mixed practice. A new topic is *not* offered while a repair or shore-up sits underneath it, or while a quiz is due for something it builds on.

## FSRS-6 and FIRe (`docs/research/fsrs-design.md`)

- Scheduling uses the official `ts-fsrs` library vendored unchanged in `public/vendor/ts-fsrs.umd.js` (see `public/vendor/README.md`). `FSRS_CFG.retention = 0.85`, `maxIntervalDays = 365`. Ratings come from `ratingFor`: wrong = Again; a hint = Hard; slow (`SPACING.slowMs`) = Hard; too fast to be real (`guessMs`) = Good; quick and clean twice = Easy; else Good. Quiz and past-paper answers ignore timing (Good, or Again if wrong, Hard if a hint was used).
- `INT = [0, 1, 3, 7, 16, 35, 70]` are the legacy day intervals per level; `SPACING` (`defaultEase 1, minEase .5, maxEase 1.6, failStep .15, slowStep .08, cleanStep .08, cleanNeeded 2`) tunes ease.
- **FIRe** (fractional implicit repetition): a right answer on a topic gives partial review credit to prerequisites, a wrong answer a partial penalty, weighted by graph links. `FIRE = { directWeight .75, hopDecay .7, minWeight .08, creditScale .85, penaltyScale .5, earlyCredit .4, maxHorizonIntervals 1 }`. Credit raises a prerequisite's stability without moving its last-review date. Every rating is appended to `progress.rlq` and flushed to `review_log` (`Mastery.REVLOG_FIELDS`); `npm run fsrs:export` exports it for offline FSRS fitting (`scripts/fsrs-export.js`).
- Due reviews are served **lowest recall first** (`Mastery.overdueRatio`, `docs/research/review-system.md`). Sessions cap review work (`DAILY` in `mastery.js`, `session-plan.js`, `test/session-plan.test.js`).
- **XP** (`docs/research/xp-design.md`): about one point per minute of focused work, paid when a *task* finishes (a KP, a topic, a repair, a review, a quiz...), scaled by accuracy bands, with anti-guessing rules. Default daily goal 30 (`DAILY.goalXp`); presets 20, 30, 45, 60. It is computed in the browser (see [known issues](09-known-issues.md)).

## Two link kinds and the hidden Key-idea layer

See [03](03-content-pipeline.md) for `pre` (locks) versus `support` (never locks). Gap tracing follows both.

**Trace-down** (`foundations.js`, TOG-47 / TOG-53): when a learner misses a question, `traceOf(question, topicId, ok, opts)` walks down from the topic to the lowest-ranked likely cause and records evidence against a Key idea (a hidden node below the course: Pythagoras, fractions, integers and signs, area and volume, ratio, and the Grade 9/10 nodes in `g9-nodes.js`). Evidence strength ranks `RANK = { tag: 6, distractor: 6, kp: 5, key: 4, g9pre: 3, repair: 2, edge: 1, pre: 0 }` (past-paper tag and tagged wrong option are strongest, plain prerequisite weakest).

The just-in-time trigger (`JIT` in `foundations.js`): evidence score >= 3 over a rolling 21 days from at least 2 different questions opens a probe; at most 1 new probe a day; probe = 2 questions (both right = no card); a card is followed by up to 4 typed checks, pass = 3 right with the last 2 right; a failed set returns the next day; a passed probe waits 21 days. Weights: step or distractor tag +2, repair +1. Modes `place`, `placement`, `jit` give no evidence; `quiz`, `test`, `nsc`, `exam`, `mock` give evidence only through tagged past-paper parts (`data/nsc/taxonomy/prereq-tags.json`). While a key prerequisite of the failing topic is itself in repair/due/shore, no probe fires (in-graph causes first). A passed card is an FSRS card in `progress.jit.cards`, stays out of course progress, and reviews with mode `jit`. Details and the "still open" tuning list: `docs/research/just-in-time-prerequisites.md`.

## Exam skills layer (TOG-54, `docs/research/skills-layer.md`)

A second node type beside topics: **9 skills** (`proof-reasons`, `show-that`, `graph-reading`, `diagram-reading`, `algebra`, `modelling`, `data`, `multi-step`, `notation`; the ninth, `notation`, came with decision J4). Each knowledge point and each tagged past-paper part carries the skills it exercises (`public/competency-map.js`, generated by `scripts/tag-competencies.js`).

- **Evidence only**: answers add to `progress.comp`; never to `progress.skills`, FSRS, FIRe, XP or locks. So a miss is not counted twice and nothing can relock.
- `CFG = { halfLifeDays: 30, weak: 0.6, minEvidence: 3, seedWeight: 0.5, seedCap: 6, examWeight: 1, steerEvery: 2, setSize: 6 }`. Strength = (hits + 1) / (hits + misses + 2) over evidence that halves every 30 days. **Weak** = at least 3 evidence and strength below 0.6.
- Weak skills **steer** which knowledge point a *mastered, unlocked* topic serves in review (every second review: `steerEvery`), which mastered topic mixed review picks, and offer a **skill practice set of 6 questions** (`setSize`). They never pick a topic that is not already mastered and unlocked.
- Past-paper misses feed both systems independently: trace-down (Key ideas) and skill evidence (skills). Decision J5 (11 Dec 2026): these thresholds stay as starting values until real data exists.

## Answer marking (`public/core.js` `check`)

Generated questions are marked in the browser by `core.check(q, input)` (numeric, sets of roots, multiple choice, fields, expressions, and so on). Since PR #69 it has one safety net: if the stored reference answer contradicts the equation shown in the prompt, a student answer whose values satisfy that equation and cover all its real roots is marked correct. It only fires in that case, so correct items mark as before. Details and the audit that finds such items: [03](03-content-pipeline.md). Marking stays deterministic and never calls a model.

## Where the engine is shown to the user

Course map and list (`public/index.html` inline script), memory map fills and refills (`memory-map.js`, TOG-39, `docs/research/knowledge-map-design.md`), pace/finish-date estimate (`pace.js`), shelf (`shelf-layout.js`), skills list (learner), admin engine graph (`admin-graph.js`, admins only, see [05](05-tutor-auth-admin.md)).

## Rules for changing the engine

1. Write the change as a research note first or update the existing one, with a dated decision from Kaelo.
2. Prove the live progress documents are unaffected: the deploy runbook's before/after snapshot compares the sha256 of the real progress document. For engine changes, also replay a copy of a snapshot (earlier work compared 142 topic states in 2 courses and required 0 lost mastery and 0 newly locked).
3. Keep pure functions pure and UMD; keep tests in `test/` next to the research claim they protect.
