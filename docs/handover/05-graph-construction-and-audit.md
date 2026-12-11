# 05 · How the graph was constructed and audited

*Sources: [graph-audit-gr10-12.md](../research/graph-audit-gr10-12.md), [just-in-time-prerequisites.md](../research/just-in-time-prerequisites.md), [skills-layer.md](../research/skills-layer.md), [minimal-support-report.md](../research/minimal-support-report.md), [docs/content/exam-coverage.md](../content/exam-coverage.md), [docs/research/README.md](../research/README.md) "Design milestones", and `git log`.*

## 1. Construction, step by step

1. **Original graph (30 Oct):** algebra, trig and statistics topics with prerequisites, in SQLite (`catalog.js`), editable in admin.
2. **Grade 12 CAPS course (20 Nov):** the CAPS FET topic list (DBE 2011, *CAPS Grades 10–12 Mathematics*) became units c0–c10 with Unit 0 = Grade 10–11 foundations, built as a **slice of one master graph** (`caps.js`, `data/nsc/taxonomy/topics.json`). Past-paper parts were mapped to topics through bank skills (`skills.json`, `bank_skill_map`).
3. **Staged KPs and key prerequisites (27 Nov):** every topic split into KPs; each KP got a key prerequisite (`caps-kps.js`, `mastery-data.js`), plus curriculum splits and manual FIRe weights.
4. **CAPS order fix (28 Nov):** topic order so prerequisites come first.
5. **Exam coverage (5 Dec, TOG-41):** all 824 practice-pool parts checked by hand against memos and lessons in 8 batches; 13 gap KPs added (ogive, inequality from graph, concavity, sub-sequences, ratios from a point, angle between lines, restricted arrangements, optimisation model building, factorise-then-solve, cubic coefficients, coordinate area, prove a theorem, similar-triangle identities). Basic graphs added before transformations (TOG-42).
6. **Skill review (30 Nov):** the bank's 136 skills reviewed and mapped; rejected skills stop mapping parts to topics (`docs/skills-review.md`).
7. **Five foundation cards (8 Dec, TOG-47):** Pythagoras, fractions, signs, area and volume, ratio — the first nodes outside the course.
8. **Audit against teacher guides (10 Dec, TOG-52):** see §2.
9. **Grade 9 extension (10–11 Dec, TOG-53):** 28 `g9-*` nodes rebuilt from the Grade 9 guide's 25 chapters plus three Grade 10 nodes; the five foundations became Grade 9 nodes; two kinds of link; trace-down; past-paper Key-idea tags; grades on every node.
10. **Minimal-support audit and exam skills (11 Dec, TOG-54):** see §4–5.

## 2. The TOG-52 audit (10 Dec 2026)

**Sources** (structure only; nothing from them goes into the app — decision D7):

| Code | Guide |
|---|---|
| G9 | Sasol Inzalo Foundation & Ukuqonda Institute (2017), *Mathematics Grade 9 Teacher Guide*, CC BY-NC 4.0 (345 pp.) |
| G10a | Siyavula (2012), *Everything Maths Grade 10 Teacher's Guide* (232 pp.) |
| G10b | Siyavula (2015), *Everything Maths Grade 10 Teacher's Guide*, v1.1 CAPS (737 pp.) |
| G11 | Siyavula (2013), *Everything Maths Grade 11 Teachers' Guide*, v1 CAPS (479 pp.) |
| G12 | Siyavula (2013, rev. 2014), *Everything Maths Grade 12 Teacher's Guide*, v1 CAPS (523 pp.) |
| — | DBE (2011) CAPS FET Mathematics (pp. 12–50) and CAPS Senior Phase (pp. 74, 117–155) |
| — | A Grade 10 Maths Literacy guide was supplied and **deliberately not used** (Kaelo: "we want the correct one") |

Method: topic order per grade and term; every "builds on" statement with page refs; earlier-grade misconceptions (34 notes in G9); what the guides say about diagnosing gaps; script checks for cycles, orphans and dangling edges; and where each topic's failures go in code.

**Result:** structurally sound (94 course topics, no cycles, no dangling edges, no isolated topics; term order matches CAPS), but **34 findings: 8 high, 16 medium, 10 low**. The high ones explained the Pythagoras failure: misses never moved anything downwards; past-paper misses gave no evidence; most questions using Pythagoras never said so; shore-ups pointed at the wrong topic; the bottom of the graph was flat (8 roots); the circle equation had no route to the distance formula; annuities none to geometric series; trig none to similar triangles; and Grade 9 nodes added as ordinary `pre` would have silently broken course views (H8).

**Kaelo's framing (10 Dec):** one global graph, courses are subsets; a Grade 12 learner should review **only what they are struggling with**, wherever it sits. On the guides' advice not to spend too long on revision — G12 p. 232: *"Be careful of spending too much time on revision. Learners should be familiar with these factorisation methods from Grade 10 and 11."* — Kaelo called it "a double-edged sword": you can't learn effectively on prerequisites you don't understand. The guides' own answer is short, targeted revision just before the step that needs it, which is what trace-down does from evidence.

**Fixes P1–P18** (audit §7, status §9): e.g. P1 `circles` → `midpoint-distance`; P2 `annuity-fv` → `seq-geometric`; P3 reverse to CAPS order (`right-tri` → `special-angles`); P4 inclination ↔ trig; P5 general solution depends on reduction, identities and factorising; P6 drop `counting` → `venn`; P7 area rule after right-triangle trig; P8 power rule → rational exponents, log graph → inverse, inverse → basic graphs (**built as support**), vertex → transform; P9 split `euc-revision` (**not split; linked instead**); P10/P15 new Grade 10 nodes (measurement, central tendency, real numbers); P11 KP key prerequisites; P12 sequences/linear links; P13 grades on every node; P14 the evidence and tracing fixes; P16–P17 support links; P18 five-number summary rename. **L6 deferred** (coarse bank-skill mappings in `caps.js`).

## 3. Grade 9 nodes

Grade 9 nodes live in two files: the five former foundation cards in `public/foundations.js` (`g9-pythagoras`, `g9-fractions`, `g9-integers`, `g9-area-perimeter`, `g9-ratio-rate`) and 23 more in `public/g9-nodes.js` (number systems, decimals and rounding, prime factors, finance, exponents, patterns, functions and tables, expand, factorise, algebraic fractions, equations, zero product, linear graphs, angles and lines, triangles, quadrilaterals, congruence, similarity, surface area and volume, transformations, data summary, data graphs, probability), plus `g10-real-numbers`, `g10-measurement`, `g10-central-tendency` — 31 hidden nodes in all. Each card: own figure first, a key idea in Togi's own words, one worked example, the classic mistake, 3–6 generated question types. **No Grade 9–11 courses** — "graph only" (Kaelo, 10 Dec). Deduplicated against existing nodes such as `linear-eq` and `exp-int` (AutoMathKG's merge-or-add warning; decision D4).

## 4. The minimal-support audit (TOG-54)

`npm run audit:graph` → `scripts/audit-minimal-support.js` → `minimal-support.js` → [minimal-support-report.md](../research/minimal-support-report.md). Algorithm in `06` §9. Checks: cycles and dangling ids (fail `npm test`), Grade 12 topics without lower-grade support, unreached lower-grade nodes, grade-order violations, redundant links, past-paper tags outside the part's closure.

First run (main at 41e2fe9): 0 hard errors; 0 unsupported Grade 12 topics; 10 unreached lower-grade topics; 2 intended grade-order cases; 82 redundant links (8 `pre`, 74 support); 11 of 259 tags outside closure. After J1–J6: **0 / 0 / 0 unreached / 8 accepted redundant `pre` / 0 tags outside; 325 links walked.**

## 5. Decision log (all dated; carry this habit into Dipalo)

| Date | Id | Decision | By |
|---|---|---|---|
| 20 Nov | — | NSC Nov 2012–2021 = practice pool; Nov 2022+ = exam pool, enforced in SQL | Kaelo |
| 30 Nov | — | University source names hidden from learners | Kaelo |
| 5 Dec | — | FSRS-6 default weights, retention 0.85, nothing refits automatically | Assistant, approved |
| 8 Dec | JIT | Hidden layer of five Grade 8–9 foundations; probe first, then card; label "Key idea", never a grade; inserted cards never become prerequisites. Open: trigger tuning; whether offline LLM proposals for new foundations are allowed | Kaelo |
| 10 Dec | — | Prerequisites back to Grade 9, graph first; first make Grade 10–12 correct | Kaelo |
| 10 Dec | D1 | One graph, two kinds of link: `pre` locks, support never does; tracing follows both | Kaelo |
| 10 Dec | D2 | Keep FIRe (up) and add trace-down to the real gap, as far as Grade 9 | Kaelo |
| 10 Dec | D3 | Past-paper, quiz and mock misses count only for tagged parts; tags from an offline rule pass; exam questions never added to practice | Kaelo |
| 10 Dec | D5 | Ship P1–P18 together with a no-relock guard | Kaelo |
| 10 Dec | D4, D6–D9 | Defaults: guides for checking only; `exp-rat`, `radicals` Grade 11; a Grade 10 real-numbers node; link don't split; every node has a grade | Defaults accepted |
| 10 Dec | judgement | `trig-3d` → Pythagoras weight 0.4; P8 inverse → basic graphs as support; `euc-revision` linked to Grade 9 nodes, not split | Assistant, flagged |
| 11 Dec | scope | Skills layer "full": mapped, tracked, and weak skills drive reviews and practice | Kaelo |
| 11 Dec | J1 | Yes: 20 support links so 10 unreached Grade 10–11 topics feed Grade 12 | Kaelo |
| 11 Dec | J2 | No: keep the 8 redundant `pre` links ("don't drop if it's risky") | Kaelo |
| 11 Dec | J3 | Fix: 9 tags correct → 5 support links added; 2 wrong tags removed (2016 P2 9.4, 2022 P2 8.2.1) | Kaelo; per-part by assistant |
| 11 Dec | J4 | Yes: notation and precision is a ninth skill, tagged only where precision is marked (5 KPs, 1 topic, 65 parts) | Kaelo; rule by assistant |
| 11 Dec | J5 | Keep thresholds: weak = ≥3 evidence and < 60%; 30-day half-life; steer every 2nd review; sets of 6 | Kaelo |
| 11 Dec | J6 | Narrow multi-step to hand-picked genres (riders, hence, optimisation, 3D trig, …): 87 → 42 KPs, 254 → 84 parts | Assistant, delegated by Kaelo, from Q-matrix literature and examiner notes |

Kaelo's verbatim J answers: "1. Yes 2. No don't drop if its risky 3. Fix 4. Yes 5. Yes 6. Not sure, you can decide (based on research)".

## 6. How to repeat this for Dipalo (method)

1. Start from the official curriculum (CAPS per subject and grade) for **nodes and order**; use teacher guides only to check order, "builds on" statements and misconceptions.
2. Split topics into KPs; give each KP a key prerequisite.
3. Map every past-paper part to topics, then **check each part against its memo and the lessons** (exam coverage); add KPs where lessons don't teach what the memo uses.
4. Add lower-grade nodes as a hidden layer joined by **support** links; never as locking links into existing courses.
5. Tag parts offline with the lower-grade ideas and exam skills they use, with reasons; review the rules, not just the output.
6. Run the minimal-support audit after every change; keep hard errors in CI.
7. Record every judgement call with date, who decided, reasoning, evidence and before/after numbers.
