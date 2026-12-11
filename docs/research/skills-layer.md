# Exam skills and the minimal-support audit (TOG-54)

*Written 11 December 2026 for TOG-54. Builds the two ideas taken from the papers Kaelo shared (section 3.3 of [graph-audit-gr10-12.md](graph-audit-gr10-12.md)): a repeatable minimal-support audit of the graph, and a layer of exam skills beside the topics. Kaelo's scope decision (11 Dec 2026): **full**. Skills are mapped and tracked, and weak skills drive reviews and practice the way topics do. Code: `minimal-support.js`, `scripts/audit-minimal-support.js`, `public/competencies.js`, `scripts/tag-competencies.js` → `public/competency-map.js`, `admin-graph.js`, `public/admin-graph.js`, `public/index.html` (home "Exam skills" list, steering hooks), `public/exam-ui.js`. Tests: `test/minimal-support.test.js`, `test/competencies.test.js`. Generated report: [minimal-support-report.md](minimal-support-report.md).*

## 1. What was built, in one paragraph

Every Grade 12 topic now has a computed **minimal support**: the smallest set of Grade 9–11 nodes it rests on through both kinds of link. The audit runs as `npm run audit:graph`, writes a committed report, and fails the test suite on a cycle or a dangling id. Beside the 141 topic nodes there are now **8 exam skills** ("competencies"). Every knowledge point and 762 past-paper parts are tagged with the skills they exercise. Each answer adds evidence to those skills. A weak skill changes **which question** a mastered topic serves in a review, **which mastered topic** mixed review picks, and offers a short **skill-targeted practice set**. Skills never lock, relock, schedule, repair or award XP.

## 2. The minimal-support audit

### 2.1 Method (after Lobo-Santos & Borrego-Díaz 2025)

Lobo-Santos & Borrego-Díaz (2025) enrich a maths knowledge graph by asking, for each result, which earlier results it really needs. They call this "minimisation of hypotheses". Togi's version:

1. Walk down from a Grade 12 topic through **prerequisite and support** links, the same links gap tracing follows.
2. Keep every node reached whose grade band ends below 12 (Grade 9, 10, 11, `9→10`, `10–11`, `8–10`, the hidden `g9-*` nodes).
3. The **minimal support** is the frontier of that set: the reached lower-grade nodes that no other reached lower-grade node already depends on. Everything else is implied by them.
4. The same is done per knowledge point where the KP has its own edges (its key prerequisite or a KP-level support tag).

The checks: cycles and dangling ids (hard errors that fail `npm test`), Grade 12 topics with no lower-grade support, lower-grade nodes no Grade 12 topic reaches, grade-order violations (a node leaning on one first taught in a later grade), redundant links (already implied through another dependency), and past-paper tags that point at a node outside the tagged part's topics.

### 2.2 Findings on main at 41e2fe9 (numbers from the report)

| Check | Result |
| --- | --- |
| Nodes and topic-level links walked | 141 nodes, 300 links |
| Grade 12 topics / lower-grade nodes | 42 / 84 |
| Cycles, dangling ids | **0, 0** (no hard errors) |
| Grade 12 topics with no lower-grade support | 0 |
| Lower-grade nodes no Grade 12 topic reaches | 10 |
| Grade-order violations | 2 (both intended support links) |
| Redundant links | 82: 8 prerequisite, 74 support |
| Past-paper tags | 259 tags on the 235 parts: 34 on the minimal support, 214 deeper in the closure, 11 outside it |

What they mean:

- **No hard errors.** The TOG-53 graph is acyclic and every id resolves, including the 235 past-paper tags and every KP key prerequisite.
- **10 unreached lower-grade topics:** `discriminant`, `exp-rat-eq`, `exp-solve`, `histograms`, `nature-of-roots`, `nominal-effective`, `quad-formula`, `radical-eq`, `simultaneous-nonlinear`, `trees-tables`. These are Grade 10–11 topics that no Grade 12 topic links to. Some are real CAPS facts: nature of roots is examined in Grade 12 Paper 1 but sits in Grade 11. Others look like missing links. For example, `zeros` (cubics) uses the quadratic formula for the quadratic factor, `annuity-*` and `finance-n` use `nominal-effective`, and `count-prob` uses `trees-tables`. **Judgement call J1.**
- **2 grade-order cases** are the M16 and L10 support links from the TOG-52 audit (`special-angles` → `radicals`, `variance-sd` → `seq-arithmetic`). Support never locks, so they are fine by design.
- **8 redundant prerequisite links:**
  - `transform` → `func-eval` and `transform` → `lines` (both via `basic-graphs`);
  - `sum-diff` → `special-angles` (via `basic-identities`);
  - `double-angle` → `right-tri` (via `sum-diff`);
  - `finance-n` → `annuity-fv` (via `annuity-pv`);
  - `tangent-calc` → `lines` (via `power-rule`);
  - `tangents-circle` → `lines` (via `circles`);
  - `trig-2d` → `right-tri` (via `area-rule`).

  These don't change who can open what in the global graph. However, a course view can drop the intermediate topic, and then the direct link is the one that locks, so removing them is not clearly safe. **Judgement call J2.** The 74 redundant support links are intended: their weights carry gap evidence even when a path exists.
- **11 tags outside the closure:** `midpoint-distance` parts tagged `g9-quadrilaterals` or `g9-transformations` (2012 P2 5.1, 2019 P2 3.4 and 4.5), `func-eval` and `linear-eq` parts tagged `g9-linear-graphs` (2014 P1 4.1, 2015 P1 5.1), `trig-3d` → `g9-quadrilaterals` (2016 P2 7.1), `euc-circle-riders` → `g9-similarity` (2016 P2 9.4), and `euc-revision` → `g9-ratio-rate` (2022 P2 8.2.1, 2024 P2 10.2.1). Each is either a missing support link or a part whose exam-coverage type points at the wrong topic. **Judgement call J3.**
- Only 34 of 259 tags (13%) sit on the minimal support. Most tag a deeper idea, for example `g9-pythagoras` under `midpoint-distance` → `lines`. That's expected: tags name what a question actually uses, and the frontier is just the nearest lower-grade layer. It is also why gap tracing walks all the way down rather than stopping at the frontier.

**Fixes made:** none to the graph. Nothing the audit found is both clear-cut and low-risk: every candidate changes either locking (J2) or gap-evidence routing (J1, J3), and those are Kaelo's calls. The admin engine graph now shows each Grade 12 topic's minimal support in its node panel.

## 3. The exam-skills layer

### 3.1 Why a second node type (Xu & Che 2025)

Xu & Che (2025) separate a *knowledge* graph (what a learner knows) from a *competency* layer (what they can do with it across topics). They treat a course as a slice of a whole-subject graph, which is also how Togi works. Only the abstract was read; the fetch of the full paper failed. The NSC examiners say the same thing in other words. In the Diagnostic Report notes already in `data/nsc/taxonomy/skills.json` (308 examples across 136 bank skills, 2016–2025), the most frequent complaints are not about any single topic:

| Theme in the examiner notes (keyword count over 308 examples) | Count |
| --- | --- |
| Algebraic manipulation (factorise, simplify, sign errors) | 42 |
| Reading graphs, sketches, intercepts | 35 |
| Notation, rounding, units | 25 |
| Reasons and statements in proofs | 20 |
| "Prove"/"show that" | 20 |
| Tables, frequency data, ogives | 19 |
| Context and interpretation | 14 |
| Multi-step / carrying results forward | 11 |
| Diagrams | 10 |

Keyword counts are a rough screen, not a coding of the reports. They were used to choose skills, not to weight them.

### 3.2 The eight skills

| Id | Name | What it is | Evidence it is examined | Tagged on |
| --- | --- | --- | --- | --- |
| `proof-reasons` | Geometry proofs with reasons | A chain of statements, each with its reason | 20 examiner notes; the TOG-51 complaint; `euc.*-reason*`, `prove-theorem`, `converse-*` types | 26 KPs, 88 parts |
| `show-that` | Algebraic proof and "show that" | Prove an identity or reach a given result | 20 notes; identity, sum-formula, 3D-symbolic and first-principles items | 14 KPs, 98 parts |
| `graph-reading` | Reading and using graphs | Values, intercepts, asymptotes and inequalities from a graph | 35 notes; every `fn.*` type, ogives, scatter plots, `inequality-from-graph` | 46 KPs, 197 parts |
| `diagram-reading` | Working from a diagram | Lengths, angles, points from 2D/3D figures | 10 notes; analytic geometry, 2D/3D trig, Euclidean length items | 54 KPs, 188 parts |
| `algebra` | Algebraic manipulation | Factorise, simplify, rearrange, solve | 42 notes (the largest theme) | 88 KPs, 160 parts |
| `modelling` | Word problems and modelling | Context → maths → answer in context | 14 notes; finance, optimisation, rates of change | 21 KPs, 96 parts |
| `data` | Reading data and tables | Tables, frequency data, probability information | 19 notes; `stat.*`, `prob.*`, `count.*` | 25 KPs, 104 parts |
| `multi-step` | Multi-step reasoning | Chain results from more than one topic | 11 notes; any exam-coverage type that covers two or more topics | 87 KPs, 254 parts |

Notation and precision (25 notes) was **not** made a skill. Almost every question needs it, so tagging it would mark everything and steer nothing. **Judgement call J4.** The existing fine-grained "skills" (bank skill codes in `skills.json`, the Q-matrix of [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md)) are a different thing. They map paper parts to topics. To avoid confusion, the new layer is called "exam skills" on screen and "competencies" in code (`progress.comp`).

### 3.3 Tagging (offline, reviewable)

`scripts/tag-competencies.js` builds `public/competency-map.js` from four kinds of rule, all in the script:

- topic-id rules;
- KP-name rules;
- exam-coverage **type** rules (a type's skills flow to the KPs it names);
- question-text phrases ("show that", "with reasons", "graph", "table", money and units) for past-paper parts.

The result covers 220 knowledge points, 96 topics without KPs, and 762 of the 824 audited past-paper parts. Of the 235 parts carrying Key-idea tags, 188 also carry skill tags. The other 47 have no exam-coverage type yet. `npm test` fails if the committed map is stale. No model is used. The paper text is matched for phrases only, and none of it is copied into the app.

### 3.4 Tracking

`progress.comp = { v: 1, by: { skill: { h, m, n, t } } }`: decayed hits and misses.

- **Strength** = (hits + 1) / (hits + misses + 2). Evidence halves every 30 days, which plays the same forgetting role as FSRS retrievability.
- **Weak** = at least 3 units of evidence and strength below 60%.
- **Practice and reviews:** each answer adds 1 to the skills of the knowledge point it came from.
- **Mock exams:** each auto-marked, answered part adds 1 to the skills of that part. Blanks and memo-judged parts are ignored, the same rule as `applyExamEvidence`.
- **No double penalty:** skill evidence lives only in `progress.comp`. It never touches `progress.skills`, FSRS cards, FIRe, repair, shore-ups, quizzes or XP. The topic is judged once, as before, and the skill is a separate summary across topics.
- **Migration:** existing learners have no `comp`. Until their next answer, strengths are seeded from each topic's logged answer counts (`a`, `c`), at half weight, capped at 6 answers per topic and spread over the topic's skills. Nothing is written until the learner answers again.

### 3.5 How weak skills drive reviews and practice

1. **Which part a review serves.** `Mastery.questionKp` already rotated a mastered topic's reviews through its parts (TOG-51). Now, on every other answer, if a weak skill is exercised by some but not all of the topic's parts, it serves one of those parts. The choice is deterministic in the progress document, so the part fetched and the part recorded always agree. Topics still being learnt or repaired are never steered.
2. **Which mastered topic mixed review picks.** Mixed review already preferred the current topic's prerequisites (60%). Otherwise it now picks, with 60% probability, among the mastered, not-due topics that exercise the weakest skills.
3. **Skill-targeted practice.** The home progress panel lists the eight skills with a strength bar. A weak skill offers **Practise**: a set of up to 6 questions from mastered, not-due topics, each pinned to a part that exercises the skill. Answers are recorded as mixed review, so they earn the usual mixed-review XP and FSRS credit. The skill layer adds or removes nothing itself.

The due order of reviews, repairs, shore-ups, quizzes and new learning is unchanged.

### 3.6 Admin engine graph

The admin engine graph gets a new lane, **Exam skills**, with 8 skill nodes. Purple dotted links (195) run from each topic to its skills and can be toggled with "skill links". A skill's panel lists the topics and knowledge points that exercise it and its tagged past-paper parts. A topic's panel lists its skills and its minimal support. With a learner overlay, each skill shows the learner's strength and whether it is weak and steering reviews.

## 4. Checks

- `npm test`: all suites pass, including 6 minimal-support and 10 competency tests.
- **Progress copy** (`togi-review-tog54/repro/snapcheck.js`, on a copy of Kaelo's live progress snapshot after PR #64): main and branch were compared over 142 topic states in 2 courses. After 40 synthetic skill answers on the branch, there were 19 course-mastered states on each side, **0 lost mastery, 0 newly locked**, topic state byte-identical, and the XP log unchanged.
- **Browser** (headless, throwaway accounts on a local server at :3054):
  - The learner skills list was checked at 1280 and 390 px wide.
  - In a review session where `graph-reading` was weak, the due topic `histograms` served part 3 (the ogive, the only part that reads a graph) instead of rotation's part 1.
  - The admin graph with the skills lane and the skill and topic panels was checked at 1440 and 390 px wide.

## 5. Relation to the three papers

- **Lobo-Santos & Borrego-Díaz (2025)** → the minimal-support audit (section 2). Their minimisation is over logical hypotheses; ours is over graph links. Without an LLM step, it is a deterministic audit.
- **Xu & Che (2025)** → the two-layer model: knowledge nodes plus competency nodes, with a course as a slice. Based on the abstract only.
- **Bian et al. (2025, AutoMathKG)** → the "this problem uses that theorem" links are now two kinds of past-paper tag: Key ideas (TOG-53) and skills (here). Their de-duplication warning is why "skills" in the bank taxonomy and the new exam skills are kept apart and named differently.

All three build or enrich graphs with an LLM. In Togi, tagging is rule-based and offline, reviewed in a PR, and nothing calls a model at runtime.

## 6. Judgement calls for Kaelo

- **J1.** Add support links for the 10 unreached Grade 10–11 topics? For example `zeros` → `quad-formula`, `annuity-pv`/`finance-n` → `nominal-effective`, `count-prob` → `trees-tables`, `optimisation` → `simultaneous-nonlinear`? Support links never lock. They do route gap evidence.
- **J2.** Remove the 8 redundant prerequisite links? Safe in the global graph, but each one can become the locking link in a course that drops the middle topic.
- **J3.** For the 11 past-paper tags outside the closure, add a support link (e.g. `midpoint-distance` → `g9-quadrilaterals`), or re-type those parts?
- **J4.** Make "notation and precision" a ninth skill, and if so, how to tag it?
- **J5.** The thresholds: weak = 3 evidence and below 60%; 30-day half-life; steer every second review; sets of 6. These are starting values, to be fitted once there is data.
- **J6.** The `multi-step` tag comes from any exam-coverage type covering two or more topics, so it is broad (87 KPs). It could be narrowed to a hand-picked list.

## References

See [references.bib](references.bib): `lobosantos2025mkg`, `xu2025kcgraph`, `bian2025automathkg`.
