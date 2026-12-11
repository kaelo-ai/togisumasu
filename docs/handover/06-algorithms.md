# 06 · Algorithms

*Pseudocode is simplified from the cited files; constants are in `04` §11. Part A is what Togi runs. Part B is what we could develop or contribute.*

## Part A — algorithms in Togi

### A1. Course projection of the global graph (`catalog.js`, `catalog.learner()`)
```
for topic in course_topics(course):
  pre_in  = [p for p in topic.pre if p in course]          # locks
  pre_out = [p for p in topic.pre if p not in course]       # becomes support (H8)
  topic.pre = pre_in; topic.support += pre_out + topic_links(topic)
drop newly added pre (topic.preNew) for topics the learner has started   # Mastery.lockingPre, no-relock guard
```

### A2. Core-topic scoring (`public/mastery.js`, `CORE`)
```
score(t) = unitMarks[t.unit] + 2·(#later topics t unlocks) + 1·(#pre-2022 NSC leaves on t) + bonus[t]
core = {t : score(t) ≥ 28} ∪ ancestors(core)
```

### A3. Session picker (`public/mastery.js`, `public/session-plan.js`)
```
queue = repairs ∪ shore-ups → path-blocking quiz (≤2 deferrals / 2 days) → due reviews sorted by overdueRatio desc
        → new topic: in-progress > goal path > core (highest score) > supplemental
cap: daily hard cap; ≤5 review-type items per topic; stop "All caught up" when nothing due
```

### A4. Staged KP mastery (`LESSON`)
Worked example → close variants until 2 correct in a row per KP → next KP; topic mastered when all KPs pass. Two misses on a KP → shore-up.

### A5. FSRS-6 scheduling (`public/vendor/` ts-fsrs, `Mastery.fsOf`, `FSRS_CFG`)
```
rating = Again if miss; Hard if hint or t > 90 s; Easy if 2nd quick clean pass and t ≥ 5 s; else Good
card' = FSRS.next(card, now, rating)                # default weights, retention 0.85, max 365 d
due = lr + intervalPerStability · S                 # recall at due = 0.85
```

### A6. FIRe credit and penalty on a weighted DAG (`Mastery.applyFire`, ~lines 500–625)
```
weightsDown(T): paths T→ancestor A; w = Π edge weights (manual) or 0.75·0.7^(hops−1) (default); drop if w < 0.08
on correct(T): for A in weightsDown(T): share = w·0.85·(T due ? 1 : 0.4)
               A.S ← A.S + share·(S_good(A) − A.S); push A.due (≤ 1 interval)     # partial review
on miss(T):    for D in weightsUp(T): pull D.due earlier by w·0.5 of its interval  # partial lapse, no repair
log implicit revlog rows
```

### A7. Repair / shore-up / rate check (`Mastery.shoreTargets`, `queueShore`, `RATE`)
```
failed review → lapse → repair(2 in a row)
if failedRepairs ≥ 2 or accuracy(last 6) < 0.5: shore(keyPrereqs(KP) or direct pre)
```

### A8. Trace-down evidence and probe trigger (`Foundations.traceOf`, `inGraphClear`, `JIT`)
```
rows = {}
for each evidence source s (tags, cues, distractor, KP support, keyBelow, key prereqs, support, pre):
    add(target, score_s(ok), kind_s)      # keep strongest kind per target (RANK)
if mode ∈ assessModes: keep tag/distractor rows only
score[F] = Σ rows over rolling 21 days (right answers subtract only for the same skill)
if score[F] ≥ 3 and distinctQuestions ≥ 2 and inGraphClear(related prereqs) and probesToday < 1:
    probe(F, 2 items) → card → checks(3 of ≤4, last two right) → FSRS card(F) → return to origin KP
if target is a mastered course topic: queueShore(reason='trace')
```

### A9. Minimal support (`minimal-support.js` `audit`)
After Lobo-Santos & Borrego-Díaz (2025), over graph links instead of logical hypotheses:
```
for T in grade12_topics:
  R = reach(T, via pre ∪ support)                          # DFS
  L = {n ∈ R : maxGrade(n) < 12}
  minimal(T) = {n ∈ L : no m ∈ L with n ∈ reach(m)}         # frontier: not implied by another reached lower node
checks: cycles (DFS colouring), dangling ids, unsupported T, unreached lower nodes,
        grade-order violations, redundant links (edge u→v where v ∈ reach(u) without that edge;
        pre judged on pre only), tags outside closure(part topics)
```

### A10. Exam-skill strength and steering (`public/competencies.js`)
```
on answer to KP with skills K at time t: for k in K: decay(k, t; half-life 30 d); h_k += ok; m_k += !ok
strength_k = (h_k + 1) / (h_k + m_k + 2)                   # Beta(1,1) posterior mean
weak_k = (h_k + m_k ≥ 3) and strength_k < 0.6
review part choice (every 2nd answer, deterministic): if a weak k is exercised by some but not all parts → serve such a part
mixed review: P = 0.6 pick among mastered not-due topics exercising weakest skills
```

### A11. Rule-based offline tagging (`scripts/tag-prereqs.js`, `scripts/tag-competencies.js`)
Regex/phrase rules over question text + memo steps + exam-coverage types → tags with a reason; rules narrowed by reading matches (e.g. "ratio" inside "trig ratio"); `--check` fails CI when stale.

### A12. Problem-of-the-day selection and repair path (`potd.js`)
Deterministic per SAST day: seeded RNG cycle over the eligible pool (figures must draw every named point) → `repairPath`: tagged topics → prerequisite closure → depth sort → nearest repair = tagged prerequisite, else best memo-term stem overlap, else deepest direct prerequisite.

### A13. Geometry layout by constraint solving (`euclid.js`)
Places points to satisfy stated facts (on circle, on side, parallel, perpendicular, tangent, midpoint, equal lengths, ratios, given angles); 3D as parallel projection; label placement avoids arcs/lines (TOG-34). Cached layouts; test fails when stale.

### A14. Deterministic answer checking (`public/core.js`, `keys.js`)
Parses maths input; numeric/symbolic equivalence; inequalities and intervals; points; trig general solutions (incl. ±, ", or"); parameter expressions; statement–reason chains with dependency-aware marking (TOG-51). Offline answer keys: double solve + memo import, flagged on disagreement.

### A15. Placement inference (`PLACEMENT`)
Test later topics first; credit only confident, quick (< 90 s) correct answers; infer an ancestor only when a later pass depends on it and nothing in its subtree was missed, slow or skipped.

### A16. XP award (`DAILY.xp`)
`xp = base(task) · band(accuracy) · (1 + 0.2·perfect) − guessPenalty`, paid at task completion.

### A17. Similar-question lookup
SQLite FTS5 on `prompt_text`; fingerprints prevent repeats.

## Part B — algorithms we could develop or contribute (research-grade)

| # | Idea | Why it's novel / useful | Builds on | Paper |
|---|---|---|---|---|
| B1 | **Trace-down as probabilistic diagnosis**: replace the additive score with a noisy-OR / Bayesian network over `pre` + support edges, with priors from edge weights, and choose the probe that maximises expected information gain | Turns a hand-tuned rule into a calibrated, evaluable model of below-curriculum gaps from sparse evidence | A8, BKT, knowledge-space theory | P1 |
| B2 | **Graph-FSRS**: fit FIRe credit/penalty shares jointly with FSRS weights from implicit + direct revlog rows (implicit repetition as a learnable partial review) | No public model learns *implicit* review strength over a prerequisite graph | A5, A6, srs-benchmark | P3 |
| B3 | **Learning edge weights from data**: estimate support weights from conditional failure (miss on T → later probe failure on F), à la PLACEments pruning, with a no-relock constraint | Data-driven refinement of an expert graph without breaking courses | A8, A9 | P1/P7 |
| B4 | **Minimal-support audit as a curriculum-validation tool**: generalise A9 to any curriculum graph; LLM proposes edges offline, audit + human approve | Deterministic validation layer for LLM-built knowledge graphs (all three KG papers use LLMs to build graphs; none audits them this way) | A9, AutoMathKG, Lobo-Santos | P4 |
| B5 | **Q-matrix validation of examiner-derived skills**: de la Torre–Chiu / LFA on NSC parts × skills using learner responses | First psychometric validation of a skill model mined from national examiner reports | A10, A11, `skills.json` | P5 |
| B6 | **Competency-steered item selection**: contextual bandit choosing which part of a mastered topic to review, rewarded by later exam-format success | Replaces the fixed "every 2nd review" rule with an adaptive, evaluable policy | A10 | P6 |
| B7 | **Graph-prior knowledge tracing for small data**: BKT/logistic regression with priors propagated along the graph; compare GKT/GIKT once data grows | Patlisiso's advice: simple baselines win below ~1M interactions (Gervet et al. 2020) | revlog, pyKT format | P7 |
| B8 | **Graph-aware explanation grounding**: retrieve the learner's graph neighbourhood + examiner misconceptions + memo, then verify the generated explanation against the memo (answer consistency, step check) before display | Safe subscriber AI explanations; measurable false-diagnosis rate | `tutor-context.js` | P2 |
| B9 | **Offline sync of learner state** (CRDT-style merge of progress, revlog append-only) | Needed for Dipalo's offline-first phones; a merge that preserves FSRS correctness is a contribution | A5 | P8 |
| B10 | **Exam-weighted session planning**: expected-marks × recall × weakness optimisation under a daily time budget | Generalises CORE + LearningLoop's idea; testable on mock-exam outcomes | A2, A3 | P3/P6 |
