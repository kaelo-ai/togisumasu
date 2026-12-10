# Grade 10–12 knowledge graph audit (TOG-52)

*Research note, 10 December 2026. Status: **findings only, nothing in the graph has changed.** Kaelo reviews this note and decides what to fix. Branch `tog52-graph-audit`, audited on `main` at 4d38c49 (after PR #62). Related notes: [just-in-time-prerequisites.md](just-in-time-prerequisites.md), [review-system.md](review-system.md), [knowledge-map-design.md](knowledge-map-design.md), [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md).*

> **Read this first: the teacher guides are not in this audit yet.** Kaelo attached three teacher guides and a Grade 9 guide on 10 December 2026. The helper that wrote this note was not allowed to open them, because they are private attachments that only the main assistant can read. So every curriculum check below is made against the **public DBE CAPS documents** (FET Mathematics Grades 10–12, and Senior Phase Mathematics Grades 7–9), which the guides are based on. Section 3 lists exactly what still has to be pulled from the guides, and section 8 asks the questions that depend on them. Where a guide could change a finding, the finding says so.

## 1. Summary

The graph is structurally sound: 94 topics in the Grade 12 course, **no cycles, no dangling edges, no isolated topics** (checked with a script, section 5f). Topic coverage of CAPS Grade 10–12 is good. The problems are in **where failures can travel**, and they explain Kaelo's Pythagoras experience:

1. **A miss never moves anything downwards.** FIRe penalties flow *up* to harder topics that build on the missed one, not down to its prerequisites. A miss on a chord question made the angle-at-the-centre and tan-chord topics due, not anything below the chord topic (section 6).
2. **Past-paper misses give no evidence at all** to the Key idea layer (`nsc`, `exam`, `quiz`, `test` and `mock` modes are skipped), and those are where most Pythagoras steps appear.
3. **Most questions that use Pythagoras never say so.** 8 of the 11 topics linked to the Pythagoras card generate no question whose worked steps name it, so evidence builds at 0.2–0.6 per miss and a right answer takes it away again.
4. **Shore-ups point at the wrong earlier topic.** A distance-formula miss shores up *Slope & equations of lines*. While that shore-up is open, the Key idea card is held back.
5. **The bottom of the graph is flat.** The course has 8 root topics with no prerequisites (exponents, multiplying polynomials, linear equations, linear patterns, special angles, the Unit 0 geometry revision, the five-number summary and Venn diagrams). Every failure trace stops there. There are no nodes for similarity, Pythagoras, angle facts, ratio, fractions, linear graphs or measurement, which the Grade 10–12 topics depend on.

There are **30 findings: 8 high, 14 medium, 8 low** (section 5). The biggest edge gaps are: the circle equation has no route to the distance formula; annuities have no route to geometric series; trigonometry has no route to similar triangles; and inclination has no route to trigonometry. One structural finding matters most for the Grade 9 plan: **if Grade 9 nodes were added as ordinary prerequisites today, the Grade 12 course would silently drop them, and the Algebra & Trigonometry course would hide every topic that depends on them** (finding H8). So the Grade 9 extension needs a decision on how lower-grade edges are stored before any node is added.

Section 7 drafts **24 lower-grade nodes (21 Grade 9 and 3 essential Grade 8)**, with the Grade 10–12 topics each one would feed.

## 2. Kaelo's framing (10 December 2026)

- There is one **global knowledge graph**, and a course is a subset of it. This is correct: `topics` and `topic_prereqs` are global (`catalog.js:50–106`, `syncAllEdges` at `catalog.js:193`). Courses are rows in `course_topics`, and `catalog.learner()` projects the graph onto a course (`catalog.js:236–300`).
- When Pythagoras (pre-Grade 10) was weak, the app could not find the gap. Even after misses, the topics due were not Pythagoras. Section 6 explains why, with code.
- A Grade 12 learner should review **only what they are struggling with**, not all earlier maths.
- One guide tells teachers not to spend too much time on revision. Kaelo agrees, but calls it **a double-edged sword**: you cannot learn effectively if you don't understand the prerequisites. The quote and page are still to be taken from the guide (section 3).
- The next feature is to cover graph nodes and edges **back to Grade 9**, as a graph only, with no Grade 9–11 courses yet. The first objective is to make the Grade 10–12 part correct.

## 3. Sources

### 3.1 Kaelo's guides (pending; not readable by this helper)

| Attachment (file name on the box) | Size | What it is | Status |
|---|---|---|---|
| `94ef5d41…fe2e.pdf` | 6.5 MB | Teacher guide (title, grades and publisher to confirm) | **Not read.** Blocked as a private file for helpers |
| `e7b415f1…4426.pdf` | 7.4 MB | Teacher guide (to confirm) | **Not read** |
| `2090006e…b799.pdf` | 4.2 MB | Teacher guide (to confirm) | **Not read** |
| `be7700c6…7d60.pdf` | 50 MB | Grade 9 guide (Kaelo: "a Grade 9 guide") | **Not read.** Section 7 uses CAPS Senior Phase instead and must be re-checked against it |

**To extract from each guide, with page numbers** (the main assistant can do this, or pass the extracts back to a helper):

1. Title, grades, publisher or province, year, and whether it is a CAPS/ATP document, a teacher guide, an exam guideline or a textbook guide.
2. The topic list and order per grade and term. Note anything that differs from the CAPS pace setters (CAPS FET p. 17; section 4.1 below).
3. Every "builds on", "learners should already know" or "revise from Grade X" statement.
4. Misconceptions and common errors tied to earlier-grade knowledge.
5. **The revision advice, quoted exactly**, including the "don't spend too much time on revision" passage.
6. Anything on diagnosing gaps: baseline tests, diagnostic questions, remediation advice.
7. From the Grade 9 guide: the topic order, and what it says Grade 10 builds on.

For each finding in section 5, the check is: does a guide support it, contradict it, or add a missing edge?

### 3.2 Curriculum documents used instead (public)

- **DBE (2011). *Curriculum and Assessment Policy Statement, Grades 10–12: Mathematics*** (62 pp.). Used: overview of topics pp. 12–15, the time allocation p. 17, pace setters pp. 18–20, and the content clarification pp. 21–50. https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS).aspx
- **DBE (2011). *CAPS Senior Phase Mathematics, Grades 7–9*** (164 pp.). Used: Grade 8 time allocation p. 74, Grade 9 time allocation p. 117, Grade 9 clarification pp. 118–155.
- Short quotes appear below with page numbers. Nothing from these documents goes into the app.

### 3.3 Research papers (Kaelo's additions)

| Paper | Read | What it says | What it means for Togi |
|---|---|---|---|
| Bian, Geng, Yang & Cheng (2025). *AutoMathKG: The automated mathematical knowledge graph based on LLM and vector database.* arXiv:2505.13406. https://arxiv.org/abs/2505.13406 | Full HTML v1 | Models maths as one directed graph of **Definition, Theorem and Problem** entities, with "reference" relationships as edges (13,388 vertices, 29,459 edges, from ProofWiki, textbooks, arXiv and TheoremQA). An LLM adds entities and relations. An embedding index (MathVD) finds near-duplicates, and an LLM decides whether a new item is **merged with an existing entity or added as a new one**. The authors note "the presence of numerous cycles" in their graph. | Supports the single global graph with courses as views. Two cautions. A *reference* graph can have cycles, but Togi's prerequisite graph must stay acyclic (it does: section 5f). And the merge-or-add step is exactly the risk when Grade 9 nodes arrive: `linear-eq` and `exp-int` are already Grade 9 content, so new nodes must be deduplicated against them (decision D4). Any LLM help stays offline, with a person approving, as decided on 8 Dec 2026. |
| Xu & Che (2025). *LLM-Powered Construction of Course Knowledge-Competency Graphs.* ETAIC 2025, ACM, pp. 66–73. https://doi.org/10.1145/3766557.3766569 | **Abstract and publisher summary only.** The ACM page returned a bot check (403), and Crossref has no abstract. The abstract was read from a Semantic Scholar summary. | Uses LLM prompts to extract **knowledge points and their relations** from textbooks into a course graph. Adds a separate **competency** layer, which is a course subset of a discipline-wide competency graph, fused with the knowledge graph by rules. It reports +18.75% accuracy and +16.99% F1 in relation extraction over deep-learning baselines. | It treats a course graph as a subset of a discipline graph, which is Kaelo's model. The two-layer idea maps onto Togi: topics and knowledge points are the knowledge layer, and exam-style skills (statement–reason proofs, reading a graph, modelling) are a competency layer. The TOG-51 proof-chain topic is already a competency node. Relation extraction stays an offline drafting aid, so the no-LLM-at-runtime rule is unchanged. |
| Lobo-Santos & Borrego-Díaz (2025). *Enhancing Mathematical Knowledge Graphs with Large Language Models.* *Modelling* 6(3), 53. https://doi.org/10.3390/modelling6030053 | Full text (open access) | A light ontology stores each statement's **hypotheses, conclusions and proofs**, populated from LaTeX by an LLM. Two graph algorithms run on it. One is a DFS **"minimisation of hypotheses"** that returns the *minimal set of prior knowledge needed* for a conclusion, choosing the path with fewest extra assumptions. The other is a BFS "maximisation of conclusions" that returns everything derivable from what is known. The authors pitch both for **curriculum validation** and tutoring, and report LLM hallucination as the main risk. | The closest of the three to Kaelo's problem. "Minimal prior knowledge for a concept" is the question a failure trace must answer: which smallest set of earlier nodes explains a miss. For Togi this argues for **knowledge-point-level edges** (a KP needs Pythagoras; the whole topic does not), and for a script that, for each Grade 12 KP, lists its minimal lower-grade support. That script is the audit check in section 5g, made repeatable. "Maximise conclusions" is FIRe credit seen as logic: what a mastered set implies. |

## 4. What the curriculum says (CAPS)

### 4.1 Topic order per grade and term (CAPS FET p. 17, pace setters pp. 18–20)

| Term | Grade 10 | Grade 11 | Grade 12 |
|---|---|---|---|
| 1 | Algebraic expressions (3 wk), exponents (2), number patterns (1), equations and inequalities (2), trigonometry (3) | Exponents and surds (3), equations and inequalities (3), number patterns (2), analytical geometry (3) | Patterns, sequences and series (3), functions and inverses (3), exponential and log functions (1), finance (2), trig compound angles (2) |
| 2 | Functions (4), trig functions (1), Euclidean geometry (3) | Functions (4), trigonometry: reduction, graphs, equations (4) | Trig 2D and 3D (2), polynomial functions (1), differential calculus (3), analytical geometry (2) |
| 3 | Analytical geometry (2), finance and growth (2), statistics (2), trigonometry (2), Euclidean geometry (1), measurement (1) | Measurement (1), Euclidean geometry (3), trig: sine, cosine and area rules (2), finance (2), probability (2) | Geometry (2), statistics: regression and correlation (2), counting and probability (2) |
| 4 | Probability (2), revision (4) | Statistics (3), revision (3) | Revision (3) |

### 4.2 "Builds on" and prerequisite statements (CAPS FET)

| Statement (short quote) | Page | Edge it implies |
|---|---|---|
| "similarity of triangles is fundamental to the trigonometric ratios" | p. 23 (Gr 10 T1) | Gr 9 similarity → `right-tri`, `special-angles` |
| "Revise laws of exponents learnt in Grade 9" | p. 22 | Gr 9 exponents → `exp-int` |
| "Factorisation to include types taught in grade 9" | p. 22 | Gr 9 factorising → `factoring` |
| "Revise the solution of linear equations" | p. 22 | Gr 9 linear equations → `linear-eq` |
| Gr 10 geometry: "Revise basic results established in earlier grades regarding lines, angles and triangles, especially the similarity and congruence of triangles" | p. 25 | Gr 8–9 angle facts, congruence, similarity → `euc-revision` |
| Gr 10 analytical geometry: the distance, gradient and midpoint formulae for two points | p. 26 | Pythagoras → `midpoint-distance`; Gr 9 linear graphs → `lines` |
| Gr 10 measurement: "Revise the volume and surface areas of right-prisms and cylinders" | p. 28 | Gr 9 surface area and volume → (missing Gr 10 measurement node) |
| Gr 11: "Accept results established in earlier grades as axioms and also that a tangent … is perpendicular to the radius" | p. 34 | `euc-revision` → circle theorems |
| Gr 12 geometry: "Revise earlier (Grade 9) work on the necessary and sufficient conditions for polygons to be similar"; prove "the Pythagorean Theorem by similar triangles" | pp. 15, 48 | Gr 9 similarity → `euc-similar`; Pythagoras appears again as a Gr 12 theorem |
| Gr 12 finance: "Apply knowledge of geometric series to solve annuity and bond repayment problems"; "Derivation of the formulae … using the geometric series" | pp. 13, 42 | `seq-geometric` → `annuity-fv`, `annuity-pv` |
| Gr 12 calculus example: the total surface area of a can, then the least material | p. 46 | measurement → `optimisation` |
| Gr 12 calculus: "Remember: To understand points of inflection, an understanding of concavity is necessary" | p. 46 | inside `derivative-graph` (already one node) |
| Gr 10 functions: "the graph defined by y = x should be known from Grade 9" | p. 24 | Gr 9 linear graphs → `basic-graphs` |

**Revision advice in CAPS:** CAPS gives revision *time* (Gr 10 T4: 4 weeks; Gr 11 T4: 3; Gr 12 T3–T4: 4), and each grade-level topic opens with "Revise…" items. It contains **no advice to limit revision**. The passage Kaelo means is in one of his guides (section 3.1, item 5).

**Misconceptions tied to earlier grades** (from CAPS; the guides will add more): "doubling a ratio has a different effect from doubling an angle … 2 sin θ ≠ sin 2θ" (p. 23); proofs of theorems can be examined but converses cannot (p. 34); a single counter-example disproves a conjecture (p. 25). Examiner evidence from the 2024 Diagnostic Report is already summarised in [just-in-time-prerequisites.md](just-in-time-prerequisites.md#what-the-repo-says-evidence-for-the-bank): exponent techniques "should be revised from Grade 9 through to Grade 12", fractions, $r=-5$, and geometry reasons "from as early as Grade 8".

### 4.3 Grade 9 in CAPS Senior Phase (p. 117)

| Term | Topics (hours) |
|---|---|
| 1 | Whole numbers (4.5), integers (4.5), common fractions (4.5), decimal fractions (4.5), exponents (5), numeric and geometric patterns (4.5), functions and relationships (4), algebraic expressions (4.5), algebraic equations (4) |
| 2 | Construction of geometric figures (9), geometry of 2D shapes (9), geometry of straight lines (9), Theorem of Pythagoras (5), area and perimeter of 2D shapes (5) |
| 3 | Functions and relationships (5), algebraic expressions (9), algebraic equations (9), graphs (12), surface area and volume of 3D objects (5) |
| 4 | Transformation geometry (9), geometry of 3D objects (9), data handling (collect 4, represent 3, interpret 3.5), probability (4.5) |

Grade 8 (p. 74) is where Pythagoras is first taught (Term 3, 5 h), with integers in Term 1 and geometry of straight lines in Term 2. CAPS SP p. 138 notes that "in the FET phase, the Theorem of Pythagoras is crucial to the further study of" geometry and trigonometry.

## 5. Findings

Severity: **High** means failures are sent to the wrong place, or a CAPS-stated dependency is missing on an examined path. **Medium** means an edge is wrong or too coarse but the damage is limited. **Low** is tidying. File references are to `main` at 4d38c49. "Guide check" marks findings a guide could confirm or overturn.

### 5a–e. Findings table

| ID | Sev | Finding | Evidence | Kind |
|---|---|---|---|---|
| H1 | High | **Past-paper, quiz, test and mock misses add no Key idea evidence.** `skipModes` excludes `nsc`, `exam`, `quiz`, `test`, `mock` and placement. Past-paper parts are recorded with mode `nsc`. The exam-coverage `types` listed on each foundation (e.g. `euc.chord-pythagoras`, `ageo.distance`) are never read. | `public/foundations.js:37`, `:98`; `public/index.html:1566` (`record(it.topics[0],it.ok,'nsc',…)`); simulation A (section 6) | Tracing |
| H2 | High | **FIRe penalties travel up, never down.** A miss pulls *descendants* (harder topics that build on it) earlier; prerequisites are untouched. So after a miss, the due list fills with harder topics. | `public/mastery.js:611–624` (`weightsUp`, `incoming`), `:572–589`; simulation A: a miss on `euc-chords` penalised `euc-cyclic` and `euc-tan-chord` | Tracing |
| H3 | High | **Step cues are missing in most Pythagoras topics.** Share of generated questions whose steps or hint name Pythagoras: `euc-chords` 85% / 37% (KP 0 / 1), `euc-tan-chord` 45% / 0%, `reduction` 0 / 0 / 20%, and **0%** for `midpoint-distance`, `trig-2d`, `trig-3d`, `tangents-circle`, `euc-similar`, `euc-mixed`. Without a cue, evidence is only the edge weight (0.2–0.6), and a right answer subtracts the same. So 5–15 net misses are needed inside 21 days. | `public/foundations.js:468–479`, `:99–104`; generator sample (60 per KP) in section 6; `public/caps-gen.js:1588–1589` (distance steps without the word) | Tracing |
| H4 | High | **Shore-ups target an unrelated in-graph topic, and hold back the Key idea meanwhile.** The distance KP's key prerequisite is `lines` (gradient), and the circle equation's is also `lines`. Two failed repairs queue a `lines` review. `inGraphClear` then blocks every foundation probe until that review passes. | `caps-kps.js:188`; `mastery-data.js:86–87`, `:222`; `public/mastery.js:1200–1206`; `public/foundations.js:487–500`; simulation C | Tracing / edge |
| H5 | High | **The circle equation has no route to the distance formula.** `circles` has `pre: ['complete-square']` only, but $(x-a)^2+(y-b)^2=r^2$ *is* the distance formula. Its NSC skills include `ageo.radius-equal-distances`. | `public/core.js:349`; CAPS FET p. 15 (Gr 12 analytical geometry); `caps.js` `SKILL_TOPIC` | Missing edge |
| H6 | High | **Annuities have no route to geometric series.** `annuity-fv` and `annuity-pv` depend only on `growth-decay`, but CAPS derives both formulae from the geometric series. | `caps.js:155–157`; CAPS FET p. 13 ("Apply knowledge of geometric series …"), p. 42 ("Derivation of the formulae … using the geometric series") | Missing edge |
| H7 | High | **Trigonometry has no route to similarity, and starts at the wrong end.** `special-angles` is a root (`pre: []`), and `right-tri` depends on it. CAPS Gr 10 defines the ratios in right triangles first, from similarity, then extends them to 0°–360°, then derives special angles. There is no similarity node below Grade 12 at all. | `public/core.js:499`, `:509`; `catalog.js:164` (`retarget` right-tri → special-angles); CAPS FET pp. 22–23 ("similarity of triangles is fundamental to the trigonometric ratios") | Missing edge / order |
| H8 | High | **Off-course prerequisites are dropped or hide topics.** For any course other than `algebra`, `learner()` keeps only edges whose prerequisite is a course member, so a Grade 9 node in `pre` would be invisible to FIRe, shore-ups and key prerequisites. For `algebra` the edge is kept, and the visibility loop then **hides the topic and all its descendants**. A graph-only Grade 9 layer cannot go into `pre` as things stand. | `catalog.js:255–266`; `public/index.html:876` (`catView` = course topics only) | Structure (blocks the Grade 9 plan) |
| M1 | Med | **Nodes have no grade.** Unit `c0` mixes Grade 8–11 content (`euc-revision`, `oblique`, `area-rule`, `basic-identities`), while Grade 10–11 content sits in Grade 12 units (`quad-factor`, `vertex`, `reduction`, `euc-chords`, `variance-sd`, …). To say "review only what's struggling, down to Grade 9", the graph needs a grade (or band) per node. The appendix proposes one for every node. | `caps.js:18–30`, `:53–260`; appendix | Placement |
| M2 | Med | `inclination` ($\tan\theta=m$) has no edge to right-triangle trig. | `caps.js:201`; CAPS FET p. 15 (Gr 11 "the inclination of a line") | Missing edge |
| M3 | Med | `tangents-circle` needs perpendicular gradients ($m_1m_2=-1$, taught in `inclination`) but depends only on `circles` and `lines`. | `caps.js:204`; `caps-kps.js:196–198` | Missing edge |
| M4 | Med | **`general-solution` is gated behind `double-angle`.** CAPS teaches the general solution in Gr 11 T2, and compound and double angles in Gr 12. The edge to `double-angle` is too strong: double-angle equations belong in one KP. The KP "Factorise, then solve each factor" also needs `quad-factor`, which is not linked. | `caps.js:218`; `mastery-data.js:292`; `caps-kps.js:221–224`; CAPS FET p. 17 | Too strong / missing |
| M5 | Med | **`counting` depends on `venn`.** The counting principle doesn't use Venn diagrams. Its shore-ups go to Venn diagrams, and a Venn miss penalises counting. | `caps.js:183`; `caps-kps.js:149–150`; `mastery-data.js:279` | Spurious edge |
| M6 | Med | **`area-rule` depends on `oblique`** (sine and cosine rules). The area rule comes from the height $b\sin C$, i.e. right-triangle trig. | `caps.js:93`; `mastery-data.js:252`; `caps-kps.js:209–210` | Too strong |
| M7 | Med | **`power-rule` ("Rewrite a power and differentiate") doesn't link to rational exponents.** The examiner reports put exponent and fraction errors at the heart of calculus losses. | `caps.js:167`; `caps-kps.js:114`; DBE Diagnostic Report 2024 p. 229 (cited in the JIT note) | Missing edge |
| M8 | Med | **`log-graph` doesn't link to `inverse`.** CAPS presents the log graph as the inverse of $y=b^x$. `inverse` also lacks a graph prerequisite (reflection in $y=x$). | `caps.js:144`, `:146`; CAPS FET p. 12 | Missing edge |
| M9 | Med | `vertex` (parabola graphs) depends only on `complete-square`, with no link to `basic-graphs` or `transform`. | `public/core.js:389` | Missing edge |
| M10 | Med | **`euc-revision` is a root that merges four grades.** It covers Gr 8 angle facts, Gr 9 congruence, and Gr 10 quadrilaterals and the midpoint theorem. Every geometry trace stops here. Guide check. | `caps.js:95`; `caps-kps.js:238–241`; CAPS FET p. 25; CAPS SP pp. 136–137 | Too coarse |
| M11 | Med | **There is no measurement node.** Volume and surface area are taught in Gr 10 T3–T4 and revised in Gr 11 T3. P2 is "Euclidean geometry and measurement". The `optimisation` can problem needs it. | CAPS FET pp. 15, 28, 34, 46; `caps.js:175` | Missing node |
| M12 | Med | **There is no node for grouped data or measures of central tendency.** `stat.grouped-data-mean` is mapped to `variance-sd`, which has no generator for it. The `five-number` name says "ogives", but its KPs don't cover them (they are in `histograms`). | `caps.js:101`, `:191–193`; `caps.js` `SKILL_TOPIC`; CAPS FET p. 27 | Missing node / naming |
| M13 | Med | **Some KP key prerequisites name the wrong skill.** `reduction` "Ratios from a point $P(x;y)$" → `special-angles` (it is Pythagoras). `euc-cyclic` "The angle at the centre" → `euc-chords` (the proof uses isosceles triangles and the exterior angle, i.e. `euc-revision`). `midpoint-distance` "Area of a triangle … from coordinates" → `lines` (it is an area formula). | `caps-kps.js:189`, `:219`, `:255` | Shore target |
| M14 | Med | **The clusters are disconnected.** Trig, Euclidean geometry, statistics, probability and sequences have no link into algebra, although they use it: `seq-quadratic` solves for $a,b,c$ (`systems`), `general-solution` factorises, and similarity riders solve equations. So a weak algebra base is never suggested from those units. | `analyse.js` roots list (section 5f) | Missing edges |
| L1 | Low | 8 edges are implied by others (transitively redundant): `transform→func-eval`, `transform→lines`, `finance-n→annuity-fv`, `tangent-calc→lines`, `trig-graphs-deg→special-angles`, `sum-diff→special-angles`, `trig-2d→oblique`, `trig-2d→right-tri`. They are harmless for locking, but give the prerequisite a full 0.75 FIRe weight instead of a decayed path. Keep only those that are deliberate. | section 5f | Redundant |
| L2 | Low | `func-eval` depends on `poly-mult`. Substitution doesn't need expanding brackets. | `public/core.js:355` | Weak edge |
| L3 | Low | `hyperbola` depends on `rational-expr`, which is weak. The real support is `transform` plus Gr 9 inverse proportion. | `caps.js:139` | Weak edge |
| L4 | Low | `trig-graphs-deg` depends on `basic-identities`, which is unnecessary for amplitude and period. | `caps.js:212` | Weak edge |
| L5 | Low | Small CAPS Gr 10 items have no home: rational vs irrational numbers, the surd between two integers, rounding, relative frequency, the Gr 10-only reciprocals cosec, sec and cot, and word problems. Guide check: some guides drop these from teaching emphasis. | CAPS FET pp. 13, 15, 22–23 | Missing (minor) |
| L6 | Low | Bank-skill mappings that are too coarse: `euc.prove-theorem` → `euc-chords` (the proofs span Gr 11 and 12); `calc.rate-of-change` → `tangent-calc` (CAPS "rates of change, including the calculus of motion"); `euc.acceptable-reasons` → `euc-revision` (now taught in `euc-proof-chains`). | `caps.js` `SKILL_TOPIC` | Mapping |
| L7 | Low | `seq-linear` is a root, but finding $T_n$ uses `linear-eq`. `seq-infinite`'s convergence test $-1<r<1$ uses `linear-ineq`. | `caps.js:82`, `:128` | Missing edges |
| L8 | Low | `general-solution`'s KP key prerequisites (`reduction`) and its topic key prerequisite (`double-angle`) disagree. Shore-ups therefore go to different places depending on the KP. | `caps-kps.js:221–224` vs `mastery-data.js:292` | Consistency |

**Severity counts:** 8 high, 14 medium, 8 low (30 findings).

### 5f. Script checks (cycles, orphans, dangling edges)

`analyse.js` (kept outside the repo, in `togi-review-tog52/`) loads the real seeded database in a temp directory and walks both courses:

- **Cycles:** none in either course. **Dangling edges:** none. **Isolated topics:** none.
- **Grade 12 course roots (8):** `exp-int`, `poly-mult`, `linear-eq`, `seq-linear`, `special-angles`, `euc-revision`, `five-number`, `venn`. These are where every failure trace stops today.
- **Leaves (28):** these are the exam-facing ends, as expected.
- **Order:** no prerequisite appears after its dependant in course order.
- **Projection:** in the Grade 12 course only `inverse → composition` is dropped, correctly, because composition isn't CAPS.

### 5g. Where each topic's failures go today, and what lower-grade knowledge it really uses

"Trace today" is the deepest in-graph topic a repeated miss can shore up, through key prerequisites, then the root. "Below Grade 10" lists the Grade 8–9 ideas the topic uses that **have no node** (◆ = covered only by a Key idea card, outside `pre`).

| Cluster | Topics | Trace today ends at | Below-Grade-10 ideas used, with no node |
|---|---|---|---|
| Exponents and surds | `exp-int` → `exp-rat` → `radicals`; `exp-solve`, `exp-rat-eq` | `exp-int` (root) | Gr 9 exponent laws and scientific notation; squares, cubes and roots; prime factorisation (writing numbers as powers of primes); ◆ integers and signs |
| Expressions and equations | `poly-mult`, `factoring`, `rational-expr`, `linear-eq`, `literal`, `linear-ineq`, `systems`, `quad-*`, `nature-of-roots`, `radical-eq`, `simultaneous-nonlinear`, `poly-ineq`, `remainder`, `zeros` | `poly-mult`, `linear-eq` (roots) | Gr 9 expanding and factorising basics (common factor, difference of squares, $x^2+bx+c$); Gr 9 equations, including product = 0; ◆ fractions (LCD); ◆ signs; substitution |
| Functions | `func-eval`, `domain`, `basic-graphs`, `transform`, `vertex`, `hyperbola`, `exp-graph`, `log-*`, `inverse`, `cubic-graph`, `graph-ineq` | `poly-mult`, `linear-eq` | Gr 9 linear graphs (intercepts, gradient as rate); Gr 9 input–output tables; Gr 9 inverse proportion (hyperbola); Gr 9 reflection in $y=x$ (inverse) |
| Sequences and finance | `seq-*`, `growth-decay`, `nominal-effective`, `annuity-*`, `finance-n` | `seq-linear`, `exp-int` | Gr 9 numeric patterns; Gr 9 percentages, simple and compound interest, hire purchase |
| Calculus | `avg-gradient` … `optimisation` | `poly-mult`, `linear-eq` | Gr 9 gradient of a line; ◆ fractions; ◆ area and volume (optimisation); Gr 9 surface area and volume |
| Analytical geometry | `lines`, `midpoint-distance`, `inclination`, `circles`, `tangents-circle`, `collinear-proof`, `ageo-riders` | `linear-eq` | ◆ **Pythagoras**; Gr 9 linear graphs; Gr 8–9 quadrilateral properties (parallelogram proofs); ◆ area of triangle and parallelogram |
| Trigonometry | `special-angles`, `right-tri`, `basic-identities`, `oblique`, `area-rule`, `trig-graphs-deg`, `reduction`, `sum-diff`, `double-angle`, `general-solution`, `graph-intersections`, `trig-2d`, `trig-3d` | `special-angles` (root) | **Gr 9 similarity** (CAPS FET p. 23); ◆ **Pythagoras** ($r^2=x^2+y^2$, 2D/3D); Gr 8 angle facts (elevation and depression, 3D); ◆ area; ◆ fractions (identities) |
| Euclidean geometry | `euc-revision`, `euc-proof-chains`, `euc-chords` … `euc-mixed` | `euc-revision` (root) | Gr 8 angle relationships and parallel lines; Gr 9 triangle and quadrilateral properties; Gr 9 congruence; **Gr 9 similarity**; ◆ Pythagoras; ◆ ratio; ◆ area of triangles (proportionality proof) |
| Statistics | `five-number`, `histograms`, `variance-sd`, `scatter-ls`, `correlation` | `five-number`, `linear-eq` | Gr 9 mean, median, mode and range, outliers, histograms and scatter plots |
| Probability and counting | `venn`, `dep-indep`, `trees-tables`, `counting`, `word-arrangements`, `count-prob` | `venn` (root) | Gr 9 compound events, two-way tables and tree diagrams; ◆ fractions |

## 6. Why the Pythagoras failure didn't surface Pythagoras

This was reproduced with the real engine: `sim.js` calls `Mastery.applyAnswer` and `Foundations.noteAnswer` on a learner who had mastered the circle-geometry, analytical-geometry and trig topics. There are four separate reasons, and any one of them is enough.

1. **Exam-style misses are ignored by the gap detector.** Past-paper parts are recorded with mode `nsc` (`index.html:1566`), and `noteAnswer` returns at once for `nsc`, `exam`, `quiz`, `test` and `mock` (`foundations.js:37`, `:543`). *Scenario A:* three past-paper misses on Pythagoras parts (chord, distance, tangent) gave a Pythagoras evidence score of **0**.
2. **The review engine pushes misses upwards.** On a miss, `applyFire` walks `weightsUp`: from the missed topic to the topics that *depend on* it (`mastery.js:611–624`). In Scenario A, the `euc-chords` miss made `euc-cyclic` and `euc-tan-chord` due sooner. That is the "topics due weren't Pythagoras" symptom: the app drew more circle geometry. This direction is right for FIRe's own purpose (if you can't do X, you can't really do what builds on X). But nothing in the system plays the opposite role of pulling a *prerequisite* forward, except the shore-up rule.
3. **The shore-up rule only knows in-graph neighbours, and they are the wrong ones.** After two failed repairs, `shoreTargets` uses the KP's key prerequisite (`mastery.js:660–671`). For the distance formula that is `lines` (`caps-kps.js:188`), and for chords it is `euc-revision`. Neither contains Pythagoras. *Scenario C:* four misses on the distance KP queued a `lines` shore-up twice. The Pythagoras score reached only 2.4, short of the threshold of 3. And even past the threshold, `inGraphClear` (`foundations.js:487–500`) blocks the probe while that `lines` shore-up is open.
4. **Most questions never mention Pythagoras, so evidence builds slowly and is cancelled.** Only the circle-geometry chord and tangent generators and one `reduction` KP write "(Pythagoras)" in their steps (H3). Everywhere else the evidence is the edge weight, and a right answer subtracts it (`foundations.js:476`). *Scenario D:* six misses alternating with six right answers on `trig-3d` over three weeks gave a score of **0**.

**When it does work:** *Scenario B*, practice misses on `euc-chords`, whose steps say "(Pythagoras)". A failed review plus one failed repair gave a score of 4 from 2 questions, and the probe fired. So the Key idea layer is sound. It just hears only a narrow slice of the misses. (It was merged on 8–9 Dec 2026, in PR #58. If Kaelo's Pythagoras struggle came before that, nothing below Grade 10 existed at all.)

**What would fix it** (proposals, not built): (a) let tagged past-paper parts give evidence, via the exam-coverage `types` already listed on the card; (b) add Pythagoras cues to the distance, circle, `trig-2d`/`trig-3d` and similarity generators; (c) when a KP's real support is below the course, make *that* the shore target, not an unrelated in-graph topic; (d) keep FIRe up-only, but add a deliberate **trace-down** step (decision D2).

## 7. Proposed fixes (not applied)

### 7.1 Grade 10–12 edges and nodes

| Fix | For | Change |
|---|---|---|
| P1 | H5 | Add `circles` → `midpoint-distance`. Set the `circles` key prerequisite to `midpoint-distance` |
| P2 | H6 | Add `annuity-fv` → `seq-geometric` (and `annuity-pv` transitively) |
| P3 | H7 | Reverse to CAPS order: `special-angles` → `right-tri`, with `right-tri` as the trig root. Update the `retarget` in `catalog.js:164` with the same admin-edit guard. Later, `right-tri` → Gr 9 similarity (section 7.2) |
| P4 | M2, M3 | Add `inclination` → `right-tri`, and `tangents-circle` → `inclination` |
| P5 | M4, L8 | Change `general-solution` to depend on `reduction`, `basic-identities` and `quad-factor`. Put double-angle equations in a KP whose key prerequisite is `double-angle` |
| P6 | M5 | Remove `counting` → `venn` (`counting` becomes a root until Gr 9 nodes exist). Keep `count-prob` → `dep-indep` |
| P7 | M6 | Change `area-rule` to depend on `right-tri` (not `oblique`). `trig-2d` keeps `oblique` |
| P8 | M7, M8, M9 | Add `power-rule` → `exp-rat`, `log-graph` → `inverse`, `inverse` → `basic-graphs`, and `vertex` → `transform` |
| P9 | M10 | Split `euc-revision` into (i) angle facts and parallel lines, (ii) triangles and congruence, and (iii) quadrilaterals and the midpoint theorem (Gr 10). Point the circle-theorem KPs at (i)–(ii) |
| P10 | M11, M12 | New Grade 10 nodes: *Measurement: volume and surface area* (→ `optimisation`), and *Central tendency and grouped data* (→ `five-number`, `variance-sd`) |
| P11 | M13 | Correct the KP key prerequisites: P(x;y) → Pythagoras (Gr 8 node or card), angle at the centre → `euc-revision`, coordinate area → area |
| P12 | M14, L7 | Add `seq-quadratic` → `systems`, `seq-linear` → `linear-eq`, `seq-infinite` → `linear-ineq`, `euc-similar-riders` → `linear-eq` |
| P13 | M1 | Add a `grade` field (a band such as `9`, `10`, `11`, `12`, or `9→10`) to topics, using the appendix column |
| P14 | H1–H4 | The evidence and tracing fixes in section 6 (a)–(d) |

**Relocking warning** (the TOG-42 lesson): P1–P8 and P12 add prerequisites to topics many learners have already mastered. Today a new `pre` can relock or hold them. Each needs the same treatment as `retarget`, or a "new edges never relock mastered topics" rule, before it ships.

### 7.2 Draft Grade 9 (and essential Grade 8) nodes

Based on **CAPS Senior Phase** (pp. 74, 117–155). **To be re-checked against Kaelo's Grade 9 guide**, which this helper could not open. These are graph nodes only, with no course. They use the "Key idea" label and never show a grade, as decided on 8 Dec 2026. Where an existing Togi node already *is* Grade 9 content (`linear-eq`, `exp-int`, basic `poly-mult` and `factoring`), the draft adds a narrower node only if a Grade 10 topic needs it separately. Otherwise it suggests tagging the existing node Grade 9 (decision D4).

| # | Draft id | Node | CAPS SP | Edges to Grade 10–12 topics (dependant ← this node) |
|---|---|---|---|---|
| 1 | `g8-integers` | Integers and sign rules (incl. $-x^2$ vs $(-x)^2$, square roots of negatives) | Gr 8 T1; Gr 9 T1 p. 121 | `linear-eq`, `poly-mult`, `exp-int`, `quad-formula`, `transform`, `inclination` (replaces the f-signs card's `uses`) |
| 2 | `g9-fractions` | Common fractions: all four operations, LCD | Gr 9 T1 p. 122 | `rational-expr`, `linear-eq`, `seq-geometric`, `hyperbola`, `basic-identities`, `first-principles`, `power-rule` |
| 3 | `g9-decimals-rounding` | Decimals, rounding and accuracy | Gr 9 T1 p. 123 | `quad-formula` (rounding), `variance-sd`, `growth-decay`, `trig-2d` |
| 4 | `g9-real-numbers` | The real number system; squares, cubes, square and cube roots | Gr 9 T1 pp. 118–119 | `radicals`, `exp-rat`, (L5 Gr 10 surd estimates) |
| 5 | `g9-exponents` | Laws of exponents (integer), scientific notation, simple exponential equations | Gr 9 T1 pp. 123–126 | `exp-int`, `exp-solve` |
| 6 | `g9-ratio-rate` | Ratio, rate, direct and inverse proportion | Gr 9 T1 pp. 119–120 | `euc-proportion`, `euc-similar`, `hyperbola`, `lines` (gradient as rate) |
| 7 | `g9-percent-interest` | Percentages; simple and compound interest; hire purchase | Gr 9 T1 pp. 120–121 | `growth-decay`, `nominal-effective` |
| 8 | `g9-patterns` | Numeric and geometric patterns; the general rule | Gr 9 T1 | `seq-linear`, `seq-quadratic` |
| 9 | `g9-functions-tables` | Functions and relationships: input–output, tables, formulae, substitution | Gr 9 T1/T3 | `func-eval`, `basic-graphs` |
| 10 | `g9-expand` | Expanding: monomial × polynomial, product of two binomials, squares of binomials | Gr 9 T1/T3 pp. 129–131, 142 | `poly-mult` |
| 11 | `g9-factorise` | Factorising: common factor, difference of two squares, $x^2+bx+c$, with a common factor first | Gr 9 T3 pp. 142–143 | `factoring`, `quad-factor` |
| 12 | `g9-alg-fractions` | Simplifying algebraic fractions by factorising | Gr 9 T3 p. 143 | `rational-expr` |
| 13 | `g9-equations` | Linear equations with brackets and fractions; product of factors = 0; equations from words | Gr 9 T1/T3 pp. 131, 143–144 | `linear-eq`, `quad-factor`, `literal` |
| 14 | `g9-linear-graphs` | Linear graphs: $x$- and $y$-intercepts, gradient | Gr 9 T3 p. 145 | `lines`, `basic-graphs`, `avg-gradient` |
| 15 | `g8-angles-lines` | Angle relationships: straight line, round a point, vertically opposite; parallel lines and a transversal | Gr 8 T2; Gr 9 T2 p. 137 | `euc-revision` (part i), `euc-proof-chains`, `trig-3d` (elevation/depression) |
| 16 | `g9-triangles-quads` | Triangle facts (angle sum, exterior angle, isosceles, equilateral) and quadrilateral properties | Gr 9 T2 p. 136 | `euc-revision` (parts ii–iii), `collinear-proof` |
| 17 | `g9-congruence` | Minimum conditions for congruent triangles | Gr 9 T2 pp. 136–137 | `euc-revision` (part ii), `euc-chords` |
| 18 | `g9-similarity` | Similar triangles: equal angles, sides in proportion | Gr 9 T2 pp. 136–137 | **`right-tri`** (CAPS FET p. 23), `euc-proportion`, `euc-similar` |
| 19 | `g8-pythagoras` | Theorem of Pythagoras (and converse, positive root, surd answers) | Gr 8 T3; Gr 9 T2 p. 138 | `midpoint-distance`, `circles`, `right-tri`, `reduction`, `euc-chords`, `euc-tan-chord`, `tangents-circle`, `trig-2d`, `trig-3d`, `euc-similar`, `euc-mixed` (the current card's `uses`) |
| 20 | `g9-area-perimeter` | Area and perimeter of 2D shapes | Gr 9 T2 | `area-rule`, `midpoint-distance` (area KP), `euc-proportion`, `optimisation` |
| 21 | `g9-surface-volume` | Surface area and volume of prisms and cylinders | Gr 9 T3 p. 146 | Gr 10 measurement node (P10), `optimisation`, `trig-3d` |
| 22 | `g9-transformations` | Transformations on the coordinate plane (incl. reflection in $y=x$); enlargement and scale factor | Gr 9 T4 p. 147 | `transform`, `inverse`, `euc-similar` |
| 23 | `g9-data` | Mean, median, mode, range; outliers; histograms; scatter plots | Gr 9 T4 pp. 148–151 | `five-number`, `histograms`, `scatter-ls`, P10 grouped-data node |
| 24 | `g9-probability` | Compound events; two-way tables and tree diagrams; relative frequency | Gr 9 T4 p. 152 | `venn`, `dep-indep`, `trees-tables` |

**Count:** 24 nodes (21 Grade 9, 3 Grade 8). Prerequisites among them (for the graph only): integers → fractions → ratio → percentages; real numbers → exponents; expand → factorise → algebraic fractions; equations → linear graphs; angles → triangles and quadrilaterals → congruence → similarity; Pythagoras → (uses roots from real numbers); area → surface and volume. Five of them replace or absorb the existing Key idea cards (Pythagoras, fractions, signs, area, ratio), whose `uses` lists already hold these edges.

## 8. Questions for Kaelo

**D1. How do Grade 9 edges get stored?** (H8)
- (a) As ordinary `pre`, after changing the course projection so that off-course prerequisites stay visible but never lock. This is the simplest model, but it touches locking everywhere.
- (b) As an expanded Key idea layer: nodes outside `pre`, with edges in a `below` list, like `foundations.js` `uses`. It never relocks, but stays a separate system.
- (c) A hybrid: one graph, with an edge kind (`pre` vs `supports`). Locking reads only `pre`; FIRe credit, shore-ups and gap tracing read both. *Recommended.*

**D2. How should a failure travel downwards?** (H2, H4)
- (a) Keep FIRe up-only, and add a trace-down rule: after repeated misses, shore up the KP's *real* support, even when it is below the course. *Recommended.*
- (b) Add small downward FIRe penalties to prerequisites.
- (c) Leave it to the Key idea probe only.

**D3. Should exam-style misses count as gap evidence?** (H1)
- (a) Yes, all of them.
- (b) Only past-paper parts tagged with an exam-coverage type that names the gap. *Recommended.*
- (c) No, keep exams pure assessment.

**D4. When an existing node is already Grade 9 content** (`linear-eq`, `exp-int`, basic factorising), should it be **tagged Grade 9** in place, or **split** into a Grade 9 node and a Grade 10 node?

**D5. Should the Grade 10–12 edge fixes (P1–P12) ship before the Grade 9 layer?** Each one needs a "never relock mastered topics" guard.

**D6 (needs the guides).** Which guide carries the revision advice, and does any guide change the Grade 9 node list or the order in section 4?

## Appendix: the Grade 10–12 graph as exported

Exported from a freshly seeded database (`catalog.learner(db, 'gr12-caps')`), 94 topics in course order. The "CAPS grade" column is this audit's proposed tag (P13), from CAPS FET pp. 12–50: "9→10" means Grade 9 content revised in Grade 10.

| # | Topic id | Name | Course unit | Home unit (source) | CAPS grade (proposed tag) | `pre` in the course | Topic key prereq | Foundation links (`uses`, weight) |
|---|---|---|---|---|---|---|---|---|
| 1 | `exp-int` | Integer exponents | c0 | A (builtin) | 9→10 | — (root) | — | — |
| 2 | `exp-rat` | Rational exponents | c0 | A (builtin) | 10 | `exp-int` | exp-int | — |
| 3 | `exp-solve` | Exponential equations and common powers | c0 | c0 (caps) | 10 | `exp-int` | exp-int | — |
| 4 | `exp-rat-eq` | Equations with rational exponents | c0 | c0 (caps) | 11 | `exp-rat` | exp-rat | — |
| 5 | `radicals` | Simplifying & rationalizing radicals | c0 | A (builtin) | 10–11 | `exp-rat` | exp-rat | — |
| 6 | `poly-mult` | Multiplying polynomials | c0 | A (builtin) | 9→10 | — (root) | exp-int | — |
| 7 | `factoring` | Factoring polynomials | c0 | A (builtin) | 9→10 | `poly-mult` | poly-mult | — |
| 8 | `rational-expr` | Rational expressions | c0 | A (builtin) | 10 | `factoring` | factoring | fractions 0.5 |
| 9 | `linear-eq` | Linear equations | c0 | B (builtin) | 9→10 | — (root) | — | — |
| 10 | `literal` | Solving for a variable | c0 | B (builtin) | 10 | `linear-eq` | linear-eq | — |
| 11 | `linear-ineq` | Linear inequalities | c0 | B (builtin) | 10 | `linear-eq` | linear-eq | — |
| 12 | `systems` | Linear systems (2 variables) | c0 | F (builtin) | 10 | `linear-eq` | linear-eq | — |
| 13 | `seq-linear` | Linear sequences | c0 | c0 (caps) | 10 | — (root) | — | — |
| 14 | `func-eval` | Function notation | c0 | C (builtin) | 10 (formal 12) | `poly-mult` | — | — |
| 15 | `domain` | Domain of a function | c0 | C (builtin) | 10–12 | `func-eval`, `linear-ineq` | func-eval | — |
| 16 | `lines` | Slope & equations of lines | c0 | C (builtin) | 9→11 | `linear-eq` | linear-eq | area 0.2 |
| 17 | `midpoint-distance` | Midpoint and distance | c0 | c0 (caps) | 10 | `lines` | lines | pythagoras 0.6, area 0.2 |
| 18 | `special-angles` | Special angles and CAST | c0 | G (builtin) | 10 | — (root) | — | — |
| 19 | `right-tri` | Right-triangle trig | c0 | G (builtin) | 10 | `special-angles` | special-angles | pythagoras 0.3 |
| 20 | `basic-identities` | Basic Pythagorean identities | c0 | H (builtin) | 11 | `special-angles` | special-angles | fractions 0.3 |
| 21 | `oblique` | Law of sines & cosines | c0 | H (builtin) | 11 | `right-tri` | right-tri | — |
| 22 | `area-rule` | Area rule | c0 | c0 (caps) | 11 | `oblique` | oblique | area 0.5 |
| 23 | `euc-revision` | Triangles, congruence and the midpoint theorem | c0 | c0 (caps) | 8–10 | — (root) | — | — |
| 24 | `growth-decay` | Simple and compound growth and decay | c0 | c0 (caps) | 10–11 | `exp-int` | exp-int | — |
| 25 | `five-number` | Five-number summary and ogives | c0 | c0 (caps) | 10 | — (root) | — | — |
| 26 | `venn` | Venn diagrams and the addition rule | c0 | c0 (caps) | 10 | — (root) | — | — |
| 27 | `quad-factor` | Quadratics by factoring | c1 | B (builtin) | 10 | `factoring` | factoring | — |
| 28 | `complete-square` | Completing the square | c1 | B (builtin) | 11 | `quad-factor` | linear-eq | — |
| 29 | `quad-formula` | The quadratic formula | c1 | B (builtin) | 11 | `radicals`, `quad-factor` | radicals | signs 0.3 |
| 30 | `nature-of-roots` | Nature of the roots | c1 | c1 (caps) | 11 | `quad-formula` | quad-formula | — |
| 31 | `quad-k` | Equations by $k$-substitution | c1 | c1 (caps) | 11–12 | `quad-factor`, `exp-int` | quad-factor | — |
| 32 | `radical-eq` | Equations with radicals | c1 | B (builtin) | 11 | `quad-factor` | quad-factor | — |
| 33 | `remainder` | Synthetic division & remainders | c1 | D (builtin) | 12 | `func-eval` | poly-mult | — |
| 34 | `zeros` | Finding zeros of polynomials | c1 | D (builtin) | 12 | `remainder`, `quad-factor` | factoring | — |
| 35 | `simultaneous-nonlinear` | Linear and quadratic simultaneous equations | c1 | c1 (caps) | 11 | `systems`, `quad-factor` | systems | — |
| 36 | `poly-ineq` | Polynomial inequalities | c1 | B (builtin) | 11 | `linear-ineq`, `quad-factor` | quad-factor | signs 0.3 |
| 37 | `seq-quadratic` | Quadratic sequences | c2 | c2 (caps) | 11 | `seq-linear` | seq-linear | — |
| 38 | `seq-arithmetic` | Arithmetic sequences and series | c2 | c2 (caps) | 12 | `seq-linear` | seq-linear | — |
| 39 | `seq-geometric` | Geometric sequences and series | c2 | c2 (caps) | 12 | `seq-linear`, `exp-int` | seq-linear | fractions 0.3 |
| 40 | `seq-infinite` | Infinite geometric series | c2 | c2 (caps) | 12 | `seq-geometric` | seq-geometric | — |
| 41 | `seq-sum-proof` | Deriving the sum formulae | c2 | c2 (caps) | 12 | `seq-arithmetic`, `seq-geometric` | seq-arithmetic | — |
| 42 | `seq-mixed` | Mixed sequences and series | c2 | c2 (caps) | 12 | `seq-arithmetic`, `seq-geometric`, `seq-quadratic` | seq-arithmetic | — |
| 43 | `basic-graphs` | Graphs of basic functions | c3 | D (builtin) | 10 | `func-eval`, `lines` | func-eval, lines | — |
| 44 | `transform` | Transformations of graphs | c3 | D (builtin) | 10–11 | `func-eval`, `lines`, `basic-graphs` | basic-graphs | signs 0.2 |
| 45 | `vertex` | Parabolas & the vertex | c3 | D (builtin) | 11 | `complete-square` | complete-square | — |
| 46 | `hyperbola` | Hyperbolas $y=\frac{a}{x+p}+q$ | c3 | c3 (caps) | 10–11 | `rational-expr`, `transform` | transform | fractions 0.3 |
| 47 | `exp-graph` | Exponential graphs | c3 | c3 (caps) | 10–11 | `exp-int`, `transform` | exp-int | — |
| 48 | `log-eval` | Evaluating logarithms | c3 | E (builtin) | 12 | `exp-rat` | exp-rat | — |
| 49 | `log-graph` | Logarithmic graphs | c3 | c3 (caps) | 12 | `log-eval`, `exp-graph` | log-eval | — |
| 50 | `inverse` | Inverse functions | c3 | C (builtin) | 12 | `literal` (drops composition) | literal | — |
| 51 | `cubic-graph` | Cubic graphs | c3 | c3 (caps) | 12 | `zeros`, `transform` | zeros | — |
| 52 | `graph-ineq` | Inequalities read from graphs | c3 | c3 (caps) | 11–12 | `poly-ineq`, `vertex`, `hyperbola` | poly-ineq | — |
| 53 | `nominal-effective` | Nominal and effective rates | c4 | c4 (caps) | 11 | `growth-decay` | growth-decay | — |
| 54 | `annuity-fv` | Future-value annuities | c4 | c4 (caps) | 12 | `growth-decay` | growth-decay | — |
| 55 | `annuity-pv` | Present-value annuities and loans | c4 | c4 (caps) | 12 | `annuity-fv` | annuity-fv | — |
| 56 | `finance-n` | Solving for $n$, balance and comparisons | c4 | c4 (caps) | 12 | `log-eval`, `annuity-fv`, `annuity-pv` | log-eval | — |
| 57 | `avg-gradient` | Average gradient and limits | c5 | c5 (caps) | 11 | `lines`, `func-eval` | lines | — |
| 58 | `first-principles` | Differentiation from first principles | c5 | c5 (caps) | 12 | `avg-gradient`, `rational-expr` | avg-gradient | fractions 0.3 |
| 59 | `power-rule` | Rules of differentiation | c5 | c5 (caps) | 12 | `first-principles` | first-principles | fractions 0.2 |
| 60 | `tangent-calc` | Equations of tangents | c5 | c5 (caps) | 12 | `power-rule`, `lines` | power-rule | — |
| 61 | `cubic-derivative` | Cubic graphs from the derivative | c5 | c5 (caps) | 12 | `power-rule`, `cubic-graph` | power-rule | — |
| 62 | `derivative-graph` | Graph of a derivative | c5 | c5 (caps) | 12 | `cubic-derivative` | cubic-derivative | — |
| 63 | `optimisation` | Optimisation | c5 | c5 (caps) | 12 | `cubic-derivative` | cubic-derivative | area 0.3 |
| 64 | `dep-indep` | Independent events and without replacement | c6 | c6 (caps) | 11 | `venn` | venn | — |
| 65 | `trees-tables` | Tree diagrams and contingency tables | c6 | c6 (caps) | 11 | `dep-indep` | dep-indep | — |
| 66 | `counting` | Counting principle and factorials | c6 | c6 (caps) | 12 | `venn` | venn | — |
| 67 | `word-arrangements` | Arrangements of letters | c6 | c6 (caps) | 12 | `counting` | counting | — |
| 68 | `count-prob` | Counting in probability | c6 | c6 (caps) | 12 | `counting`, `dep-indep` | counting | — |
| 69 | `histograms` | Histograms, ogives, skewness and outliers | c7 | c7 (caps) | 10–11 | `five-number` | five-number | — |
| 70 | `variance-sd` | Variance and standard deviation | c7 | c7 (caps) | 11 | `five-number` | five-number | — |
| 71 | `scatter-ls` | Scatter plots and least-squares lines | c7 | c7 (caps) | 12 | `lines`, `variance-sd` | lines | — |
| 72 | `correlation` | Correlation | c7 | c7 (caps) | 12 | `scatter-ls` | scatter-ls | — |
| 73 | `inclination` | Inclination, parallel and perpendicular lines | c8 | c8 (caps) | 11 | `lines` | lines | signs 0.2, ratio 0.2 |
| 74 | `circles` | Circles | c8 | C (builtin) | 12 | `complete-square` | lines | pythagoras 0.4 |
| 75 | `tangents-circle` | Tangents to a circle | c8 | c8 (caps) | 12 | `circles`, `lines` | circles | pythagoras 0.4 |
| 76 | `collinear-proof` | Collinearity and polygons | c8 | c8 (caps) | 10–11 | `midpoint-distance`, `inclination` | midpoint-distance | — |
| 77 | `ageo-riders` | Analytical geometry riders | c8 | c8 (caps) | 12 | `tangents-circle`, `collinear-proof` | tangents-circle | — |
| 78 | `trig-graphs-deg` | Trigonometric graphs, including tangent | c9 | c9 (caps) | 10–11 | `special-angles`, `basic-identities` | special-angles | — |
| 79 | `reduction` | Reduction formulae | c9 | c9 (caps) | 11 | `special-angles` | special-angles | pythagoras 0.4 |
| 80 | `sum-diff` | Sum & difference formulas | c9 | H (builtin) | 12 | `basic-identities`, `special-angles` | basic-identities | — |
| 81 | `double-angle` | Double-angle formulas | c9 | H (builtin) | 12 | `sum-diff`, `right-tri` | sum-diff | — |
| 82 | `general-solution` | General solution in degrees | c9 | c9 (caps) | 11–12 | `double-angle`, `reduction` | double-angle | — |
| 83 | `graph-intersections` | Where trig graphs meet | c9 | c9 (caps) | 11–12 | `trig-graphs-deg`, `general-solution` | trig-graphs-deg | — |
| 84 | `trig-2d` | Two-dimensional trig problems | c9 | c9 (caps) | 10–12 | `area-rule`, `oblique`, `right-tri` | area-rule | pythagoras 0.3 |
| 85 | `trig-3d` | Three-dimensional trig problems | c9 | c9 (caps) | 12 | `trig-2d` | trig-2d | pythagoras 0.4, area 0.2 |
| 86 | `euc-proof-chains` | Statements and reasons: writing a geometry proof | c10 | c10 (caps) | 10–12 | `euc-revision` | euc-revision | — |
| 87 | `euc-chords` | Chords and the centre | c10 | c10 (caps) | 11 | `euc-revision` | euc-revision | pythagoras 0.6 |
| 88 | `euc-cyclic` | Angle at the centre and cyclic quads | c10 | c10 (caps) | 11 | `euc-chords` | euc-chords | — |
| 89 | `euc-tan-chord` | Tangents and the tan-chord theorem | c10 | c10 (caps) | 11 | `euc-cyclic` | euc-cyclic | pythagoras 0.4 |
| 90 | `euc-proportion` | Proportionality | c10 | c10 (caps) | 12 | `euc-revision` | euc-revision | ratio 0.5 |
| 91 | `euc-similar` | Similar triangles | c10 | c10 (caps) | 12 | `euc-proportion` | euc-proportion | pythagoras 0.2, ratio 0.4 |
| 92 | `euc-circle-riders` | Circle-geometry riders | c10 | c10 (caps) | 11 | `euc-tan-chord` | euc-tan-chord | — |
| 93 | `euc-similar-riders` | Similarity riders | c10 | c10 (caps) | 12 | `euc-similar` | euc-similar | — |
| 94 | `euc-mixed` | Mixed geometry riders | c10 | c10 (caps) | 12 | `euc-circle-riders`, `euc-similar-riders` | euc-circle-riders | pythagoras 0.2 |

**Algebra & trigonometry course** (`algebra`, 48 topics) shares 32 of these nodes. Its 16 non-CAPS nodes: `complex`, `discriminant`, `abs-eq`, `abs-ineq`, `composition`, `asymptotes`, `log-props`, `exp-eq`, `log-eq`, `interest`, `deg-rad`, `unit-circle`, `inv-trig`, `trig-graphs`, `identities`, `trig-eq`.

*Method: `export.js`, `analyse.js`, `sim.js` and `appendix.js` live in `/Users/kaelo/projects/togi-review-tog52/` (outside the repo) and ran on 4d38c49 on 10 Dec 2026. The generator sample in section 6 uses 60 questions per knowledge point.*
