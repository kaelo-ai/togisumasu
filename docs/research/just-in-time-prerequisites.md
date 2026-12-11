# Just-in-time prerequisites: a hidden layer of Grade 8–9 key ideas (TOG-46)

*Research and design note, December 2026. Status: **approved by Kaelo on 8 December 2026 and built in [PR #58](https://github.com/kaelo-ai/togisumasu/pull/58) (TOG-47, not yet merged).** See [Decision record: 8 December 2026](#decision-record-8-december-2026) for what was decided, what was built and what is still open. Overview of the current review loop: [review-system.md](review-system.md). Related: [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md), [knowledge-map-design.md](knowledge-map-design.md), [fsrs-design.md](fsrs-design.md). Code this would touch later: `caps.js`, `catalog.js`, `public/mastery.js` (`keyPrereqsOf`, `shoreTargets`, `queueShore`), `potd.js` (`repairPath`), `data/nsc/taxonomy/exam-coverage.json`.*

## The problem in one paragraph

Togi starts at "Foundations (Grade 10–11)" and assumes everything up to Grade 9. That assumption is usually right and sometimes badly wrong. The trigger case: a Grade 12 topic went badly because Pythagoras was weak, and **Togi has no Pythagoras topic at all**. It is used silently in circle geometry (half-chord and radius), trig with a point $P(x;y)$ ($r^2=x^2+y^2$), the distance formula, the circle equation, 3D trig and similar-triangle lengths. When a learner fails one of these, Togi's repair can only point at a Grade 10–12 topic, so it repairs the wrong thing. Building a full Grade 8–9 course is a large job and would slow down the many learners who don't need it. Kaelo's proposal: keep the "knows everything to Grade 9" assumption, but hold a **bank of only the key Grade 8–9 ideas** as hidden graph nodes, and slide one in **just in time**, only when repeated failures trace back to it.

## What the repo says (evidence for the bank)

I searched every memo part in `data/nsc/memos` (30 papers, Nov 2012–Nov 2025, 1,436 parts), the generators and lesson files, and the examiner-error evidence in `data/nsc/taxonomy/skills.json` (308 examples from the NSC Diagnostic Reports, 2016–2025). The script is regex-based, so treat counts as signals, not measurements; where a pattern is noisy I say so.

**Pythagoras is the clearest case.** It appears in **27 memo parts across 12 papers** (22 in the main working, the rest only in alternative methods), and 14 of the pre-2022 parts already have exam-coverage types that name it:

| Exam-coverage type (examples) | Togi topic it covers | Parts |
|---|---|---|
| `trig.ratio-from-point` (2012 P2 8.1.1, 2018 P2 5.1.1, 2020 P2 6.1.2) | `reduction` | 3 |
| `trig.3d-right-triangles`, `trig.3d-symbolic-proof` (2013 P2 13.2, 2016 P2 7.1, 7.2) | `trig-3d` (+`oblique`) | 3 |
| `euc.chord-pythagoras` (2015 P2 10.1, 2016 P2 8.2.2) | `euc-chords` | 2 |
| `euc.tangent-pythagoras-quadratic`, `euc.tangent-radius-pythagoras` (2014 P2 8.3.2, 2018 P2 4.5.1) | `euc-tan-chord` | 2 |
| `ageo.distance`, `ageo.circle-equation` (2013 P2 5.1.3, 2020 P2 4.1) | `midpoint-distance`, `circles`, `tangents-circle` | 2 |
| `euc.similar-length`, `euc.mixed-midpoint-pythagoras` (2020 P2 10.2.2, 2021 P2 10.4) | `euc-similar`, `euc-mixed` | 2 |
| Nov 2022–2025 exam-only parts (not tagged yet) | trig, analytical and Euclidean geometry | 8 |

The examiner evidence agrees: Pythagoras appears in 6 diagnostic examples across 4 skills (`trig.ratios-from-definition`, `trig.right-triangle-solve`, `trig.3d-problem`, `euc.midpoint-theorem`). The 2024 report notes candidates who got $r=-5$ from $x^2+y^2=r^2$ "and did not realise … r is a distance and its value cannot be negative" (DBE 2025, Mathematics Q5.1.1, PDF p. 239).

**Other implicit Grade 7–9 skills** (memo parts / papers that match; examiner examples):

| Skill | Memo parts | Diagnostic examples | Already a Togi topic? |
|---|---|---|---|
| Angle facts and parallel lines (straight line, vertically opposite, alt/corr/co-int, triangle sum, isosceles) | 108 / 18 and 85 / 15 | Many (regex noisy) | **Yes**, `euc-revision` (Unit 0) |
| Fractions (LCD, add/subtract, "multiply by the reciprocal") | noisy (every `\frac` matches) | 6 across 6 skills | Partly: `rational-expr` is algebraic, nothing numeric |
| Ratio and proportion | 45 / 14 | 14 (noisy: "trig ratio") | No |
| Area, perimeter, volume | 41 / 22 | 8 | No |
| Percentages | 31 / 17 | — | No (`growth-decay` assumes it) |
| Rounding and accuracy | 11 / 7 | 9, incl. `gen.rounding-precision` | No |
| Integers and signs (incl. $-x^2$ vs $(-x)^2$, $\pm\sqrt{\ }$) | weak in memos | 3, plus the 2024 square-root sign error | No |
| Exponent laws, factorising, linear equations, changing the subject, gradient | many | 7, 11, — | **Yes** (`exp-int`, `factoring`, `linear-eq`, `literal`, `lines`) |

The 2024 Diagnostic Report keeps pointing below Grade 10: exponent techniques "taught in earlier grades … should be revised from Grade 9 through to Grade 12" (PDF p. 223); "work with fractions, particularly in geometric patterns, exponential graphs and hyperbolic functions", replacing "tip and times" with "multiply by the reciprocal" (p. 225); "fractions, factorising, inequalities and exponential rules" with calculus (p. 229); "basic concepts, including those from lower grades" in analytical geometry (p. 239); revise algebraic fractions before trig identities (p. 239); and geometry reasons "from as early as Grade 8" (pp. 243–244).

**Rule this gives us:** a Grade 8–9 idea earns a hidden node only if (a) Grade 10–12 work uses it, (b) evidence says learners fail on it, and (c) no Togi topic already teaches it. Exponents, factorising and angle facts fail (c): those gaps are repaired by the existing in-graph shore-up.

## What the literature says

- **Mastery learning works, with realistic effects.** Bloom's corrective loop (teach, check, correct, re-check) is the basis (Bloom 1984; Guskey 2007). Meta-analyses find real but smaller gains than "2 sigma" (Kulik et al. 1990). A JIT card is a corrective step, so it must end with a check, not just an explanation.
- **Knowledge spaces say where to fall back to.** In ALEKS, the *outer fringe* is what you are ready to learn, the *inner fringe* the high points of what you know; "if a student experiences difficulties in mastering the problems in the outer fringe, reviewing previous material should normally take place in the inner fringe" (Falmagne et al., *The assessment of knowledge, in theory and in practice*; Cosyn et al. 2021). ALEKS swaps the inner fringe in when a learner struggles (ALEKS *Teaching with ALEKS*). Togi's idea goes one step further: the fallback target can sit *below* the course.
- **Knowledge tracing gives the trigger maths.** BKT treats a skill as known/unknown with slip and guess rates and updates on each answer (Corbett & Anderson 1994). A hidden node can start with a high prior of "known" and only move when evidence piles up, which is exactly "assume until proven otherwise".
- **Prerequisite-graph remediation has been tested.** ASSISTments' PLACEments tests target skills and, on a miss, walks the prerequisite graph to lower-grade skills, then assigns mastery practice from the lowest grade up (Adjei, Botelho & Heffernan 2016, 2017). Its data was also used to find which prerequisite links actually predict later success, which is how Togi should prune hidden edges. They also ran a randomised trial on the *order* of remediation (lowest-grade-first against alternatives, including learner choice; Adjei et al. 2017), so the sequencing question is testable, and Togi should test it too.
- **Errors carry diagnostic information.** Procedural bugs are systematic, not random (Brown & Burton 1978), and multiple-choice distractors written from known misconceptions can locate a learner's idea, not just mark it wrong (Sadler 1998). Tagging distractors and memo steps with the foundation they test is the cheapest diagnostic Togi can add.
- **Short cards should be worked example + retrieval.** Worked examples beat problem solving for novices (Sweller & Cooper 1985; Atkinson et al. 2000; Renkl & Atkinson 2003), and testing beats restudy for retention, more so with recall than recognition and over intervals of a day or more (Roediger & Karpicke 2006; Rowland 2014). So: one worked example, then typed recall questions, then spaced review.
- **Don't re-teach what they know.** The expertise-reversal effect: guidance that helps novices can hurt learners who already know the material (Kalyuga et al. 2003). That is the case for a probe *before* the card, and a card that can be passed in under a minute.
- **"Being sent back" costs motivation.** In US community colleges, fewer than half of students referred to remedial maths sequences complete them, and many never enrol (Bailey, Jeong & Cho 2010). An RCT placing students who "needed" remedial algebra straight into college statistics with support raised pass rates by 16 percentage points (Logue, Watanabe-Rose & Douglas 2016). The lesson for Togi: remediate *alongside* the goal (corequisite), in small pieces, and return immediately. Never relock the course.
- **South African learners carry real backlogs.** The gap between the poorest 60% and the wealthiest 20% is about three grade levels in Grade 3 and four by Grade 9, and remediation gets costlier the later it comes (Spaull & Kotze 2015). For many Togi learners "knows Grade 9" will be false in places, which argues for a bank that grows from evidence rather than a fixed list.

## How others do it, and what to borrow

| System | How it handles missing foundations | Borrow |
|---|---|---|
| **Math Academy** | The diagnostic also tests "lower-grade foundations"; learners first do course topics that *don't* depend on the missing foundations, to build momentum, and shore up foundations when progress needs them. Barely-passed topics are "conditionally completed": if the learner struggles, the system "begins falling backwards". When a lesson is halted twice, "remedial reviews" target "the key prerequisites that are exercised in each part of each lesson … even if those topics lie several steps back" (Math Academy, *How our AI works*). The graph is hand-built: ~2,500 topics, 3–4 knowledge points each, every knowledge point linked to several prerequisites with an encompassing weight (Skycak 2024b). | Key prerequisites per knowledge point (Togi already has `keyPrereq`); "conditionally completed" as the default state of a hidden node; falling back only on repeated failure; momentum before detours; encompassing weights on hidden edges so FIRe keeps them fresh. |
| **ALEKS** | Outer/inner fringe; struggle swaps in inner-fringe review; course-scoped knowledge structures. | Fall back to the highest thing below the failure, not the bottom of the graph. |
| **Khan Academy** | Skills move Attempted → Familiar → Proficient → Mastered and can level *down* after misses on mixed assessments; course challenges and Mastery Challenges re-test (Khan Academy Help Center). | Small up/down evidence steps, not one-shot verdicts. Foundations shouldn't count towards course mastery %. |
| **ASSISTments PLACEments** | Miss → test prerequisite → assign mastery practice from the lowest gap up (3 correct in a row). | Probe before teaching; prune edges with data. |
| **Carnegie Learning / cognitive tutors** | Fine-grained skill models with knowledge tracing; mastery gating per skill (Corbett & Anderson 1994; Pane et al. 2014). | Step-level skill tags (a memo step "uses Pythagoras"), not just question-level. |

### Kaelo's three sources: how they structure foundation nodes

| Source | Node and edge structure | What it means for Togi |
|---|---|---|
| **AutoMathKG** (Bian et al. 2025) | A directed graph of three entity types, *Definition*, *Theorem* and *Problem*, with "reference relationships" as edges. Edges carry "tactic labels" such as *premise*, *assumption*, *lemma*, inferred by an LLM. Built and updated automatically from ProofWiki, textbooks, arXiv and TheoremQA, with a vector database to merge duplicates. | The **Problem → Theorem** edge is exactly a hidden edge: "2015 P2 10.1 *uses* Pythagoras". Two ideas worth taking: typed edges (`uses-in-step` vs `prerequisite-to-learn`), and offline, model-assisted extraction of candidate edges from memo text, **reviewed by Kaelo before use**. What not to take: AutoMathKG's edges mean "this proof cites that result", not "you must know this to learn that", and it is built for coverage, not teaching order. Togi's runtime stays rule-based (and the public problem of the day stays LLM-free). |
| **Math Academy** (Skycak 2024b; Math Academy, *How our AI works*) | Hand-built. Topics split into 3–4 knowledge points; each knowledge point links to several prerequisites with an encompassing weight; foundations below a course are ordinary nodes in one graph spanning Grade 4 to university, assessed by the diagnostic. | Same unit of design as Togi (topic → KP → key prereq). Difference: Math Academy has the whole lower graph and diagnoses it up front; Togi keeps only key ideas and diagnoses on failure. Skycak's point that hand-setting weights "was 100% worth it" supports hand-authoring the bank, and keeping it small enough to do so. |
| **algebrica.org graph** (link only; nothing copied) | 324 entries and 606 untyped links, most entries tagged *easy / intermediate / advanced / expert*. Links mean "conceptual or prerequisite relationship". 27 entries have no prerequisites; 18 are isolated. The *Pythagorean Theorem* entry is tagged easy and feeds 4 others. Hubs are broad concepts (*Functions* feeds 47). | Shows the shape of a reference graph: one node per concept, a difficulty tag instead of grades, and broad hubs. Togi needs the opposite for this layer: narrow, exam-skill nodes with a CAPS grade, and edges that are typed and weighted. Useful as a cross-check that no key concept is missing from the bank. Licence: link to [algebrica.org/graph](https://algebrica.org/graph/) only. |

**Togi's proposed layer, by contrast:** a small set of hand-written *foundation* nodes, tagged with their CAPS grade and section, hidden by default, joined to Grade 10–12 topics and knowledge points by typed, weighted **hidden edges** that never take part in locking, and switched on per learner only after evidence and a probe.

## Proposed model for Togi

### 1. Foundation nodes (a new kind of node)

- Live in a separate file (e.g. `foundations.js`), not in any course's topic list, so they never appear in course order, unit lists, progress percentages or the map until used.
- Fields: `id` (e.g. `f-pythagoras`), `name`, `grade` (8/9), `caps` (e.g. "SP Measurement 4.3, Gr 8 T3 / Gr 9 T2"), `card` (below), `gen` (a question generator, like other topics), `cues` (memo-step patterns, e.g. `/pythag|r\^2 *= *x\^2 *\+ *y\^2/i`), `sources` (where the idea came from: CAPS, diagnostic report pages, and Siyavula/OpenStax/CK-12/Mind the Gap only as ideas).
- Default learner state: **assumed** (like Math Academy's "conditionally completed"). Assumed nodes have no FSRS card and are invisible.

### 2. Hidden edges (separate from `pre`)

- Stored as `uses: [{ topic, kp?, weight, kind: 'step' | 'concept' }]` on the foundation, **never** in `topics.pre` or `topic_prereqs`. So `retarget`, `missingPre`, the `held` state and unlock rules can't see them, and **nothing is ever relocked or held** because of a foundation.
- `weight` is the encompassing fraction (as in FIRe): how much of the foundation a typical question in that topic exercises.
- Exam-coverage types can name foundations too (e.g. `euc.chord-pythagoras` → `f-pythagoras`), so exam evidence and the potd repair path can reach them.

### 3. The card (one screen, then questions)

1. **The rule** in one sentence plus a diagram if needed. ("In a right-angled triangle, the square on the hypotenuse equals the sum of the squares on the other two sides. Only for right angles.")
2. **One worked example**, set in the Grade 12 context that triggered it where possible (a half-chord, or $P(-3;4)$ giving $r=5$).
3. **The classic mistake**, named. ("$r$ is a length: take the positive root." / "$-3x^2$ at $x=2$ is $-12$, not $36$.") The CAPS document itself lists the second one as a Grade 8 misconception.
4. **3–4 check questions**, typed answers, generated so retries are fresh. Pass = 3 of 4 with the last 2 correct, in line with Togi's repair rule of 2 correct in a row.

Content comes from CAPS and Togi's own wording. Siyavula, OpenStax, CK-12 and Mind the Gap may inform the choice and order of ideas only; record each in `sources`.

### 4. Trigger rule

Evidence is scored per learner per foundation $F$, over a rolling 21 days:

| Event | Score |
|---|---|
| Miss on a question whose failed memo step or chosen distractor is tagged $F$ | **+2** |
| Miss on a question in a topic/KP with a hidden edge to $F$ (no step tag) | **+1 × weight** |
| Two failed repairs on a topic with a hidden edge to $F$ while its in-graph key prerequisites are fresh (not due, not in repair) | **+1** |
| Correct answer on a question that exercises $F$ | **−1 × weight** |

**Fire a probe when** score ≥ 3, the evidence comes from at least 2 different questions, and in-graph causes are ruled out (no in-graph key prerequisite of the failing KP is due or in repair; those get the existing shore-up first). Limits: one active foundation at a time, at most one new insert per day, never inside a timed mock exam or quiz.

**Probe, then insert.** Show 2 quick check questions on $F$ before any teaching. Both right: false alarm, reset the score, note "checked" (expertise reversal: don't teach it). Either wrong: show the card.

### 5. Return to origin

After the card's checks pass, go straight back to what triggered it: a fresh variant of the same knowledge point, with one bridging line ("Now use it: find the distance from the centre"). If the learner later solves that KP, the repair loop on the Grade 12 topic closes as normal. If the card's checks fail, show the worked example again and retry tomorrow, leaving the Grade 12 topic untouched in the meantime.

### 6. FSRS after insertion

- On pass, create an FSRS card for $F$ with the rating the checks earned (Good, or Hard if it needed retries). $F$ now behaves like any mastered topic and is shown on the map as a small "foundation" node attached under the topic that pulled it in.
- Hidden edges act as FIRe encompassings, so Grade 12 practice refreshes $F$ implicitly; most learners should rarely see an explicit review of it.
- A later lapse on $F$ uses the normal repair (2 correct in a row), not the full card.

### 7. Locking, held and retarget

None of these change. Foundations aren't course members, so: no topic gets a new `pre`, nothing becomes `held`, `retarget` has nothing to rewrite, mastered topics stay mastered and course progress % is unchanged. This is the main structural difference from TOG-42's "Graphs of basic functions", which *was* a new prerequisite and so did relock.

### 8. Problem of the day

The potd is public, anonymous, deterministic and LLM-free, and can't accumulate evidence. It can still use the layer statically: if today's part has an exam-coverage type or memo cue that names a foundation, the repair path gets a third, labelled step ("Key idea: Pythagoras' theorem"; see the decision record for the label) with the card's rule and worked example inline. That needs only a lookup table, adds no DB writes, and stays inside the no-LLM test guard.

### 9. Telemetry that grows the bank

- Log `jit_events`: learner, foundation, origin topic/KP/question, evidence type and score, probe result, card result, time spent, and whether the origin KP was solved on return and 7 days later.
- **Unexplained failures** are the growth signal: misses where every in-graph prerequisite is fresh and no foundation is tagged. Cluster their lost memo steps by text; a cluster that recurs across learners and papers becomes a candidate foundation for Kaelo to approve (an offline LLM can propose labels, as AutoMathKG does, but a person approves).
- Prune hidden edges whose insertions don't improve later success on the origin topic (the PLACEments approach to refining prerequisite links).

## Starter bank

Ranked by (repo evidence × examiner evidence) among ideas not already taught in Togi. Grades and sections from CAPS Senior Phase (DBE 2011).

| # | Foundation | CAPS (SP) | Evidence | Hidden edges to |
|---|---|---|---|---|
| 1 | **Pythagoras' theorem** (and its converse; positive root; surd answers) | Gr 8 T3 Measurement 4.3, 5 h; Gr 9 T2, 5 h | 27 memo parts / 12 papers; 6 examiner examples; 2024 $r=-5$ error | `reduction`, `right-tri`, `trig-2d`, `trig-3d`, `midpoint-distance`, `circles`, `tangents-circle`, `euc-chords`, `euc-tan-chord`, `euc-similar`, `euc-mixed` |
| 2 | **Fractions**: LCD, adding/subtracting, dividing = multiply by the reciprocal | Gr 7–9 Common fractions (Gr 8 T2, Gr 9 T1) | 6 examiner examples; 2024 report pp. 225, 229, 239 | `rational-expr`, `seq-geometric`, `hyperbola`, `basic-identities`, `first-principles`, `power-rule` |
| 3 | **Integers and signs**: sign rules, $-x^2$ vs $(-x)^2$, $\pm\sqrt{\ }$ | Gr 7–8 Integers (Gr 8 T1, 9 h) | 2024 square-root sign error; 3 examiner examples; CAPS names the $-3x^2$ misconception | `quad-formula`, `poly-ineq`, `transform`, `inclination` |
| 4 | **Area, perimeter and volume formulas** | Gr 8–9 Measurement 4.1–4.2 | 41 parts / 22 papers; 8 examiner examples | `midpoint-distance`/`lines` (triangle areas), `area-rule`, `optimisation`, `trig-3d` |
| 5 | **Ratio and proportion** (equivalent ratios, cross-multiplying, dividing in a ratio) | Gr 7–9 Whole numbers: ratio and rate | 45 parts / 14 papers | `euc-proportion`, `euc-similar`, `inclination` |

Second wave, built only if telemetry asks for them: **percentages** (Gr 8 Common fractions 1.4; 31 parts; `growth-decay`, `nominal-effective`), **rounding and accuracy** (decimal fractions; 11 parts, 9 examiner examples; statistics and finance), **similarity and congruence basics** (Gr 9 2D shapes; overlaps `euc-revision`).

Deliberately not in the bank: exponent laws, factorising, linear equations, changing the subject, gradient and angle facts. Togi already teaches them in Unit 0, so the existing shore-up should target those topics (and `euc-revision` should be checked as the key prerequisite for the circle-geometry KPs that lean on angle reasons).

## Where Pythagoras sits

In CAPS it is a **Grade 8 Measurement topic** (Term 3, 5 hours), revised and applied in **Grade 9** (Term 2, 5 hours); the curriculum notes it "is crucial to the further study of Geometry and Trigonometry" in the FET phase (DBE 2011, Measurement 4.3). So it sits **below** Togi's Unit 0. If Togi ever had a Grade 8–9 course, it would be in a Measurement unit after squares and square roots (Gr 7–8 Exponents) and simple equations, and before right-triangle trig and the distance formula. As a foundation node it needs no prerequisites of its own: a learner who also lacks square roots would surface `exp-int`/`radicals` through the normal in-graph repair.

Hidden edges, strongest first: `euc-chords` and `euc-tan-chord` (step), `reduction` and `trig-2d` (the $r^2=x^2+y^2$ step), `midpoint-distance` and `circles` (the formulas are Pythagoras), `trig-3d`, `tangents-circle`, `euc-similar`, `right-tri`, `euc-mixed`.

## Risks and open questions

- **False positives.** A miss on a chord question may be about the circle theorem, not Pythagoras. Mitigation: step tags over topic edges, the probe, the in-graph-first rule. Track the probe pass rate; if most probes pass, raise the threshold.
- **Over-teaching** (expertise reversal) and **detour fatigue** (Bailey et al. 2010). Mitigation: one card, one minute, return immediately, at most one per day.
- **Stigma.** "Grade 8" on screen may embarrass a Grade 12 learner. Resolved 8 Dec 2026: the label is "Key idea" and no grade is ever shown.
- **Tagging cost.** Step-level tags across ~1,400 memo parts are manual work. Start with regex cues plus the exam-coverage types; hand-check only the parts the potd and quizzes actually use.
- **Distractor tags don't exist yet.** Most questions are typed; graph-picture MC has per-option descriptions but no misconception tag. Add a `mis` field to new MC options first.
- **Two graphs drifting.** Foundation `uses` edges must be validated against topic ids in tests, like the topic graph.
- **Evidence for learners who never fail.** A learner who avoids a topic never triggers. That's acceptable by design.

## Evaluation plan (PhD-ready)

**Questions.** (1) Does a just-in-time foundation card improve success on the Grade 12 knowledge point that triggered it, compared with the current in-graph shore-up? (2) Does it cost engagement? (3) Does the probe prevent needless teaching?

**Design.** Randomise *within learners* by foundation (each learner is in treatment for some foundations and control for others) so that a small user base still gives usable power, and between learners for the engagement outcomes. Pre-register thresholds and outcomes. Report effect sizes against education benchmarks (Kraft 2020) and follow A/B hygiene (Kohavi et al. 2020).

| Arm | What happens on trigger |
|---|---|
| A (control) | Current behaviour: in-graph shore-up only |
| B | Probe → card → return to origin |
| C | Card without probe (tests the cost of over-teaching) |
| D (later) | Rule-only card vs rule + worked example + classic mistake |

**Metrics.**
- Primary: first-attempt correctness on the next 3 questions of the origin KP; days to mastery of the origin topic; lapses on the origin topic over 30 days.
- Foundation: FSRS retrievability of $F$ at 7 and 30 days; implicit-credit share (how often FIRe alone kept it fresh).
- Diagnosis: probe pass rate (false-alarm rate), precision of step tags against a hand-coded sample.
- Engagement: session continuation after an insert, next-day return, time on card.
- Exam transfer: performance on mock-exam parts whose type names the foundation.

**Data needed.** The `jit_events` table above, plus the existing `review_log`. Keep learner data out of `docs/research` (public repo).

## Implementation plan

1. **Data only.** `foundations.js` with the first 5 nodes (cards, generators, cues, CAPS refs); `uses` edges; foundation names on exam-coverage types; tests that every edge points at a real topic/KP and that no foundation appears in any `pre`.
2. **Static potd step.** Add the foundation step to `repairPath` (public, no writes, no LLM). Smallest visible win; lets Kaelo judge the card copy.
3. **Evidence and probe.** Score events in `mastery.js` next to `shoreTargets`; probe and card as a new single task kind; return-to-origin; logging.
4. **FSRS and map.** Create the card on pass; FIRe credit via `uses` weights; show inserted foundations on the map.
5. **Experiment.** Turn on arms A/B by flag; after enough events, add C.
6. **Grow the bank.** Monthly review of unexplained-failure clusters; add or prune nodes and edges.

## Decisions for Kaelo

*Asked in the proposal; answered on 8 December 2026. See the decision record below.*


1. Approve the 5-node starter bank, or trim it (Pythagoras alone first?).
2. Trigger threshold (score ≥ 3, 2 questions, 21 days) and the one-per-day cap.
3. Probe first (recommended) or card first.
4. Label: "Grade 8 key idea" or just "Key idea".
5. Show inserted foundations on the map, or keep them in the topic page only.
6. Whether an offline LLM may *propose* new foundations and edges for you to approve (runtime stays rule-based).

## Decision record: 8 December 2026

**A design milestone.** Togi's graph gains its first layer *below* the course: foundation nodes that are never prerequisites, only evidence-triggered detours. Before this, a gap below Grade 10 could only show up as repeated repairs of a Grade 12 topic, or as a new course prerequisite that relocked mastered topics (TOG-42). Kaelo approved the build on 8 December 2026 and it is implemented in [PR #58](https://github.com/kaelo-ai/togisumasu/pull/58) (branch `tog47-jit-key-ideas`, not yet merged or deployed).

### What Kaelo decided, and why

| # | Question (above) | Decision | Rationale |
|---|---|---|---|
| 1 | Starter bank | **All five starter cards**: Pythagoras' theorem; fractions (LCD, add and subtract, divide = multiply by the reciprocal); integers and signs ($-x^2$ vs $(-x)^2$, $\pm$ roots); area, perimeter and volume; ratio and proportion | Each one is backed by memo counts and examiner examples (see *Starter bank*). Building them together tests whether the layer generalises beyond Pythagoras. |
| 3 | Probe or card first | **Probe first**: 2 questions; both right means no card | Expertise reversal (Kalyuga et al.): don't teach what the learner already knows. The probe pass rate also measures false alarms. |
| 4 | Label | **"Key idea"**, and **never show a grade** | Calling it "Grade 8" risks stigma for a Grade 12 learner. "Key idea" matches the label Togi already uses for a new topic's intro, so the card reads as part of the course, not a demotion. |
| 5 | Map | **Inserted cards show on the map** | The map is where learners see what they know and what is fading. A foundation they have learned should be visible and reviewable like any topic, and seeing it under the topic that pulled it in explains why it appeared. |

### Questions now resolved

- The size of the starter bank (1), probe vs card first (3), the label (4) and map visibility (5) are settled as above.
- **No relocking.** The build keeps hidden edges in `foundations.js` (`uses`), outside every `pre`. A test runs a whole episode and checks that skills, the shore queue, held topics and the next task are unchanged.
- **Content rules.** Card text is original Togi writing. CAPS, the DBE diagnostic reports and this note are recorded in each card's `sources`. algebrica is link only. No university names. Nothing calls a model at runtime: evidence, trigger, probe, checks and feedback are all rule-based.

### Still open

- **Trigger numbers (decision 2).** The build uses this note's starting values: score ≥ 3 over a rolling 21 days, from ≥ 2 different questions, at most one new probe a day. The weights are +2 for a step or distractor tag, +weight for an edge, +1 for two failed repairs with fresh prerequisites, and −1 or −weight for a right answer. They are not tuned yet. Revisit them once the probe pass rate and return-to-origin success are known (see *Evaluation plan*).
- **Offline LLM proposals (decision 6).** Should an offline LLM propose new foundations and edges for Kaelo to approve? Not decided. The runtime stays rule-based either way.

### What the build does (PR #58), and where it differs from the proposal above

- **Foundations and edges:** five nodes in `public/foundations.js` with the edges in the *Starter bank* table. Fractions links to `first-principles` and `power-rule` for "calculus rules". Pythagoras links to `euc-chords`, `euc-tan-chord`, `reduction`, `trig-2d`, `midpoint-distance`, `circles`, `trig-3d`, `tangents-circle`, `euc-similar`, `right-tri` and `euc-mixed`.
- **Evidence:** as in the trigger table. A step tag is a regex cue on the question's worked steps or hint, e.g. "(Pythagoras)" in the circle-geometry generators. Distractor tags (`mis` on an MC option) are supported, but no options are tagged yet. Exam-coverage types are listed on each foundation, but the evidence path does not read them yet.
- **In-graph causes first:** no probe while a key prerequisite of the failing topic is in repair, due, or queued for shoring up. Once it is healthy, the waiting evidence can fire.
- **Probe:** a miss on the first question opens the card at once (the second question can't change the outcome). A passed probe clears the evidence and waits 21 days before probing that foundation again.
- **Card and checks:** the rule, one worked example (in a Grade 8–9 setting rather than the triggering Grade 12 context) and the classic mistake. Pythagoras also gets a geo-anim figure (squares on 3, 4 and 5). Then 3–4 generated, typed, numeric checks. Each check knows its classic wrong answers and explains them when typed. A pass is 3 right with the last 2 right. A failed set brings the card back the next day.
- **Return to origin:** a fresh question on the triggering topic under a "Now use it" banner.
- **FSRS:** a passed card gets an FSRS card in `progress.jit.cards`, rated Good if every check was right and Hard otherwise. It stays out of course progress. Right answers on linked topics give partial-review credit. A due card comes back as one question, and a miss is an FSRS Again, not a 2-in-a-row repair. Reviews go to `review_log` with mode `jit`.
- **Map:** a "Key ideas" group in the list view, plus a strip and a ◆ tag under the origin node in the graph view.
- **Problem of the day:** a static "Key idea" line in the result, computed in the browser from the memo text and repair path the server already returns. It makes no server change and no DB writes, so the potd module guard stays as it was. It is a one-line rule summary, not the full worked example.
- **Telemetry, deferred:** there is no `jit_events` table yet. Each learner's progress document keeps a capped event log (trigger, probe result, card, pass, return), alongside the `review_log` rows. The experiment arms (A–D) and the unexplained-failure clustering are also deferred.

## Follow-up: 10 December 2026 (TOG-52 audit)

Kaelo reported that a Pythagoras gap was still not identified: after misses, the due topics were not Pythagoras. The [Grade 10–12 graph audit](graph-audit-gr10-12.md#6-why-the-pythagoras-failure-didnt-surface-pythagoras) reproduced this with the real engine and found four causes. (1) Past-paper, quiz, test and mock answers are skipped by `noteAnswer`, and the exam-coverage `types` on each card are still unread (see *What the build does*, "Evidence"). (2) FIRe penalties travel to harder topics, never to prerequisites. (3) Only 3 of the 11 Pythagoras-linked topics generate questions whose steps name it, so evidence mostly arrives at 0.2–0.6 per miss and is cancelled by right answers. (4) Shore-ups go to an unrelated in-graph key prerequisite (`lines` for the distance formula), and `inGraphClear` holds the probe back while that shore-up is open. With step-cued practice misses the probe does fire, so the layer works; it hears too little.

Kaelo's direction the same day: extend the graph's nodes and edges back to Grade 9 as a graph only, so failures trace to real gaps, while a Grade 12 learner still reviews only what they struggle with. This turns the five Key idea cards into the first members of a wider Grade 9 layer. The audit drafts 28 such nodes, rebuilt from the chapters of Kaelo's Grade 9 teacher guide (section 7.2), and asks how their edges should be stored (decision D1), because today's course projection drops or hides off-course prerequisites. The "probe first, never show a grade, never relock" decisions above still apply.

The guides support this design. The advice Kaelo called a double-edged sword is in the Grade 12 guide (Polynomials, p. 232): "Be careful of spending too much time on revision. Learners should be familiar with these factorisation methods from Grade 10 and 11." Yet the same guides open most chapters with a short revision section and ask teachers to revise one specific prerequisite just before it is needed (Grade 10 guide p. 172: "it may be necessary to revise plotting graphs of linear equations"; Grade 12 guide p. 326: "Learners must revise the method of completing the square"), and they describe diagnostic assessment as looking at "the type of mistakes the learner has made", not the mark (Grade 10 guides p. 23 / p. 12). That is the Key idea layer's rule: revise only the prerequisite the evidence points at, at the moment it is needed. The Grade 9 guide's misconception notes (signs, exponents, "Pythagoras applies to all triangles", units, simplifying fractions term by term) are listed in audit section 4.3 as candidate probe distractors.

## Decision record: 10 December 2026 (TOG-53)

Kaelo answered the audit's decisions on 10 December 2026. They are built on branch `tog53-grade9-graph`.

**What Kaelo decided**
- **D1, one graph with two kinds of link.** A `pre` link locks a topic. A *support* link never locks or hides anything. Gap tracing follows both. Support links live in the `topic_links` table and in `public/graph-links.js`. They can also sit at the KP level (`kp.keyBelow`).
- **D2, keep FIRe and add trace-down.** FIRe still sends credit and penalties upwards for review. A miss is now also traced down, to the prerequisites the question actually relies on: tags first (`q.gaps`, step cues, distractor traps), then support and `pre` links, as far down as Grade 9. Evidence builds up, then a probe, then the card and practice. Two causes from the audit are fixed. A probe waits only for a *related* pending review: a key prerequisite of the topic that itself supports the Key idea (cause 3). A right answer no longer removes evidence gathered on a different skill (cause 4).
- **D3, past papers.** Past-paper, quiz and mock misses count only for question parts tagged with that node. The tags come from an offline rule pass that Kaelo can review (audit section 9.2). Nothing runs a model at runtime. Exam questions are never added to practice.
- **D5, ship together, with a guard.** P1–P18 ship with the Grade 9 graph. `Mastery.lockingPre` drops every newly added `pre` for a topic the learner has already started, so no mastered topic is relocked and no progress is lost.
- **Defaults.** The guides are for checking only, and no guide text goes into the app. `exp-rat` and `radicals` are Grade 11. There is a Grade 10 real-numbers node. Existing nodes are linked rather than split. Every node has a grade.

**What the build does**
- **31 hidden Key-idea nodes.** There are 28 `g9-*` nodes, plus `g10-real-numbers`, `g10-measurement` and `g10-central-tendency`, in unit `kg`, which no course claims. They never appear in course lists. They show up only when tracing slides one in, and on the course map under the topic it supports.
- **The five foundation cards became Grade 9 nodes.** For example, `f-pythagoras` became `g9-pythagoras`. Saved `progress.jit` keys migrate when they are first read, in `jitOf`.
- **Every card has the same shape.** It opens with Togi's own animation or figure; geometry figures mark every given fact. Then come a short key idea in Togi's own words, one worked example and the classic mistake. Each node has 3–6 generated question types.
- **Topics past the threshold get an earlier review.** When a course topic crosses the threshold, its review is brought forward (a shore-up with reason `trace`). A failed set of checks traces further down the hidden layer.
- **An admin-only engine graph** (`/admin-graph.html`, `GET /api/admin/graph`). It draws every node from Grade 9 to 12 with both kinds of link, filters, a node detail panel and a learner overlay showing the traced gap. Opening the overlay for a learner writes an admin audit row.

**Results.** The Pythagoras reproduction, before and after, is in audit section 9.1. Scenarios A, C and D now reach a probe; B is unchanged. A no-relock check ran on a copy of a real learner snapshot. No mastered topic lost mastery, and skills and the XP log after load are identical on `main` and the branch. The only change in the topic states is P3: `special-angles` now waits for `right-tri` for learners who have not started it.

**Still open:** tuning the trigger numbers from real data; L6 (coarse bank-skill mappings); Grade 9–11 courses (not planned: the graph is a graph only).

## Follow-up: 11 December 2026 (TOG-54)

- **Gap tracing and exam skills stay separate.** A miss still traces down to a Key idea, as before. The same miss also adds evidence to the exam skills its knowledge point exercises (for example reading graphs). Skill evidence never moves a topic or a Key idea, so the trace rule and its thresholds are unchanged.
- **The audit covers this layer too.** The minimal-support audit now checks every Grade 12 topic and its 235 tagged parts against the hidden Key-idea layer. 11 tags point outside the tagged part's topics. See [skills-layer.md](skills-layer.md) J3.

## References

- Adjei, S. A., Botelho, A. F., & Heffernan, N. T. (2016). Predicting student performance on post-requisite skills using prerequisite skill data: An alternative method for refining prerequisite skill structures. *Proceedings of LAK '16*, 469–473. https://doi.org/10.1145/2883851.2883867
- Adjei, S. A., Botelho, A. F., & Heffernan, N. T. (2017). Sequencing content in an adaptive testing system: The role of choice. *Proceedings of LAK '17*. https://doi.org/10.1145/3027385.3027412
- ALEKS Corporation. *Teaching with ALEKS for K-12 Education* (teacher manual; inner and outer fringes). https://www.aleks.com/manual/pdf/teaching.pdf
- ASSISTments. *PLACEments adaptive testing*. https://www.assistments.org/individual-resource/placements
- Atkinson, R. K., Derry, S. J., Renkl, A., & Wortham, D. (2000). Learning from examples: Instructional principles from the worked examples research. *Review of Educational Research, 70*(2), 181–214. https://doi.org/10.3102/00346543070002181
- Bailey, T., Jeong, D. W., & Cho, S.-W. (2010). Referral, enrollment, and completion in developmental education sequences in community colleges. *Economics of Education Review, 29*(2), 255–270. https://doi.org/10.1016/j.econedurev.2009.09.002
- Bian, R., Geng, Y., Yang, Z., & Cheng, B. (2025). AutoMathKG: The automated mathematical knowledge graph based on LLM and vector database. arXiv:2505.13406. https://arxiv.org/html/2505.13406v1
- Bloom, B. S. (1984). The 2 sigma problem. *Educational Researcher, 13*(6), 4–16. https://doi.org/10.3102/0013189X013006004
- Brown, J. S., & Burton, R. R. (1978). Diagnostic models for procedural bugs in basic mathematical skills. *Cognitive Science, 2*(2), 155–192. https://doi.org/10.1207/s15516709cog0202_4
- Corbett, A. T., & Anderson, J. R. (1994). Knowledge tracing. *User Modeling and User-Adapted Interaction, 4*, 253–278. https://doi.org/10.1007/BF01099821
- Cosyn, E., Uzun, H., Doble, C., & Matayoshi, J. (2021). A practical perspective on knowledge space theory: ALEKS and its data (preprint). https://jmatayoshi.github.io/publications/JMP2021_KST_ALEKS_preprint.pdf
- Department of Basic Education (2011). *Curriculum and Assessment Policy Statement, Senior Phase Grades 7–9: Mathematics*. https://www.education.gov.za/Portals/0/CD/National%20Curriculum%20Statements%20and%20Vocational/CAPS%20SP%20%20MATHEMATICS%20GR%207-9.pdf
- Department of Basic Education (2025). *2024 NSC Diagnostic Report, Book 1*, Chapter 10 Mathematics. https://www.education.gov.za/Portals/0/Documents/Reports/2024/2024%20NSC%20Diagnostics%20Book%201.pdf
- Falmagne, J.-C., Cosyn, E., Doignon, J.-P., & Thiéry, N. *The assessment of knowledge, in theory and in practice* (ALEKS). https://aleks.com/about_aleks/Science_Behind_ALEKS.pdf
- Guskey, T. R. (2007). Closing achievement gaps: Revisiting Benjamin S. Bloom's "Learning for Mastery". *Journal of Advanced Academics, 19*(1), 8–31. https://doi.org/10.4219/jaa-2007-704
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist, 38*(1), 23–31. https://doi.org/10.1207/S15326985EP3801_4
- Khan Academy Help Center. *How do Khan Academy's Mastery levels work?* https://support.khanacademy.org/hc/en-us/articles/5548760867853--How-do-Khan-Academy-s-Mastery-levels-work ; *What are Mastery Challenges in course Mastery?* https://support.khanacademy.org/hc/en-us/articles/360037127892-What-are-Mastery-Challenges-in-course-Mastery
- Kohavi, R., Tang, D., & Xu, Y. (2020). *Trustworthy Online Controlled Experiments*. Cambridge University Press. https://doi.org/10.1017/9781108653985
- Kraft, M. A. (2020). Interpreting effect sizes of education interventions. *Educational Researcher, 49*(4), 241–253. https://doi.org/10.3102/0013189X20912798
- Kulik, C.-L. C., Kulik, J. A., & Bangert-Drowns, R. L. (1990). Effectiveness of mastery learning programs: A meta-analysis. *Review of Educational Research, 60*(2), 265–299. https://doi.org/10.3102/00346543060002265
- Logue, A. W., Watanabe-Rose, M., & Douglas, D. (2016). Should students assessed as needing remedial mathematics take college-level quantitative courses instead? A randomized controlled trial. *Educational Evaluation and Policy Analysis, 38*(3), 578–598. https://doi.org/10.3102/0162373716649056
- Math Academy. *How our AI works* (diagnostic, foundations, remedial reviews, conditionally completed topics). https://mathacademy.com/how-our-ai-works
- Pane, J. F., Griffin, B. A., McCaffrey, D. F., & Karam, R. (2014). Effectiveness of Cognitive Tutor Algebra I at scale. *Educational Evaluation and Policy Analysis, 36*(2), 127–144. https://doi.org/10.3102/0162373713507480
- Renkl, A., & Atkinson, R. K. (2003). Structuring the transition from example study to problem solving in cognitive skill acquisition. *Educational Psychologist, 38*(1), 15–22. https://doi.org/10.1207/S15326985EP3801_3
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science, 17*(3), 249–255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Rowland, C. A. (2014). The effect of testing versus restudy on retention: A meta-analytic review of the testing effect. *Psychological Bulletin, 140*(6), 1432–1463. https://pubmed.ncbi.nlm.nih.gov/25150680/
- Sadler, P. M. (1998). Psychometric models of student conceptions in science: Reconciling qualitative studies and distractor-driven assessment instruments. *Journal of Research in Science Teaching, 35*(3), 265–296. https://doi.org/10.1002/(SICI)1098-2736(199803)35:3<265::AID-TEA3>3.0.CO;2-P
- Skycak, J. (2024a). *The Math Academy Way* (working draft). https://www.justinmath.com/files/the-math-academy-way.pdf
- Skycak, J. (2024b). How Math Academy creates its knowledge graph. https://www.justinmath.com/how-math-academy-creates-its-knowledge-graph/
- Spaull, N., & Kotze, J. (2015). Starting behind and staying behind in South Africa: The case of insurmountable learning deficits in mathematics. *International Journal of Educational Development, 41*, 13–24. https://doi.org/10.1016/j.ijedudev.2015.01.002 (summary read at https://nicspaull.com/2014/12/11/starting-behind-and-staying-behind-insurmountable-learning-deficits-in-mathematics-new-working-paper/)
- Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction, 2*(1), 59–89. https://doi.org/10.1207/s1532690xci0201_3
- algebrica.org. *The Ontological Graph* (accessed 8 Dec 2026; link only, structure read for ideas, no content copied). https://algebrica.org/graph/
- Ideas-only sources for card structure (no content copied): Siyavula, OpenStax, CK-12 and DBE *Mind the Gap*, as listed in [reading-list.md](reading-list.md).

*Method note: repo counts come from a throwaway regex script over `data/nsc/memos/*.json`, `public/*.js`, `data/exam-style/*.json` and `skills.json` evidence examples, run on `main` at 0e2ffa9 on 8 Dec 2026. The fractions and "signs" memo patterns are noisy and were not used for ranking.*
