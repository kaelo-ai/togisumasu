# Grade 10–12 knowledge graph audit (TOG-52)

*Research note, 10 December 2026. Status: **findings answered and fixes built in TOG-53** (branch `tog53-grade9-graph`, PR pending review; see [section 9](#9-status-after-tog-53-10-december-2026)). Sections 1–8 are kept as written on 10 December 2026, so they still describe `main` before TOG-53. Branch `tog52-graph-audit`, audited on `main` at 4d38c49 (after PR #62). Related notes: [just-in-time-prerequisites.md](just-in-time-prerequisites.md), [review-system.md](review-system.md), [knowledge-map-design.md](knowledge-map-design.md), [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md).*

> **Second pass, 10 December 2026 (evening).** The first version of this note checked the graph against the public CAPS documents only. This version folds in the five teacher guides Kaelo supplied: a Grade 9 guide, two Grade 10 Mathematics guides, a Grade 11 guide and a Grade 12 guide (section 3.1). Every finding that a guide could confirm or overturn was re-checked, the Grade 9 node list (section 7.2) was rebuilt from the Grade 9 guide's own chapters, and the revision advice is quoted exactly (section 2). A Grade 10 Mathematical Literacy guide was also attached; it is **not used anywhere** in this note, at Kaelo's request. Page numbers are the guide's printed page numbers; section 3.1 gives the PDF offset for each file.

## 1. Summary

The graph is structurally sound: 94 topics in the Grade 12 course, **no cycles, no dangling edges, no isolated topics** (checked with a script, section 5f). Topic coverage of CAPS Grade 10–12 is good, and the term order of all three FET guides matches CAPS exactly (section 4.1). The problems are in **where failures can travel**, and they explain Kaelo's Pythagoras experience:

1. **A miss never moves anything downwards.** FIRe penalties flow *up* to harder topics that build on the missed one, not down to its prerequisites. A miss on a chord question made the angle-at-the-centre and tan-chord topics due, not anything below the chord topic (section 6).
2. **Past-paper misses give no evidence at all** to the Key idea layer (`nsc`, `exam`, `quiz`, `test` and `mock` modes are skipped), and those are where most Pythagoras steps appear.
3. **Most questions that use Pythagoras never say so.** 8 of the 11 topics linked to the Pythagoras card generate no question whose worked steps name it. The guides show the same habit: G10b's worked solutions name Pythagoras 30 times, mostly in trigonometry, Euclidean geometry and measurement, but **never** in the analytical geometry chapters of G10b, G11 or G12, where the distance formula *is* Pythagoras (section 6).
4. **Shore-ups point at the wrong earlier topic.** A distance-formula miss shores up *Slope & equations of lines*. While that shore-up is open, the Key idea card is held back.
5. **The bottom of the graph is flat.** The course has 8 root topics with no prerequisites. Every failure trace stops there. There are no nodes for similarity, Pythagoras, angle facts, ratio, fractions, linear graphs or measurement, which the Grade 10–12 topics depend on, and which the guides say they build on (section 4.2).

There are **34 findings: 8 high, 16 medium, 10 low** (section 5; the first pass had 30: 8, 14, 8). Of the 30 first-pass findings, the guides confirmed 17, changed 2 (L5 narrowed, with its number items raised to a new medium finding M15; M12 sharpened), were neutral on 2, and could not test 9 that are about engine code; none was dropped. They added **4 new findings** (M15, M16, L9, L10). Section 5h has the list. The biggest edge gaps are still: the circle equation has no route to the distance formula; annuities have no route to geometric series; trigonometry has no route to similar triangles (the Grade 10 guide teaches similarity *as section 5.2 of the trigonometry chapter*); and inclination has no route to trigonometry. One structural finding matters most for the Grade 9 plan: **if Grade 9 nodes were added as ordinary prerequisites today, the Grade 12 course would silently drop them, and the Algebra & Trigonometry course would hide every topic that depends on them** (finding H8). So the Grade 9 extension needs a decision on how lower-grade edges are stored before any node is added.

Section 7.2 drafts **28 Grade 9 nodes** from the Grade 9 guide's 25 chapters (it was 24 Grade 8–9 nodes from CAPS alone), with the Grade 10–12 topics each one would feed and the guide page that supports each edge.

## 2. Kaelo's framing (10 December 2026)

- There is one **global knowledge graph**, and a course is a subset of it. This is correct: `topics` and `topic_prereqs` are global (`catalog.js:50–106`, `syncAllEdges` at `catalog.js:193`). Courses are rows in `course_topics`, and `catalog.learner()` projects the graph onto a course (`catalog.js:236–300`).
- When Pythagoras (pre-Grade 10) was weak, the app could not find the gap. Even after misses, the topics due were not Pythagoras. Section 6 explains why, with code.
- A Grade 12 learner should review **only what they are struggling with**, not all earlier maths.
- One guide tells teachers not to spend too much time on revision. Kaelo agrees, but calls it **a double-edged sword**: you cannot learn effectively if you don't understand the prerequisites. The passage is in the **Grade 12 guide**, in the teacher notes that open the Polynomials chapter (G12 p. 232):

  > "Be careful of spending too much time on revision. Learners should be familiar with these factorisation methods from Grade 10 and 11."

  The same note continues: "Long division and synthetic division are included as an introduction to the remainder theorem. Do not spend too much time on these techniques." The chapter still opens with a section headed *5.1 Revision*.

  **What the guides do instead of long revision.** They put a short revision block at the start of almost every chapter (G11: 9 of its 11 CAPS chapters open with a "Revision" section; G12: 7 of 10), and they ask for a *targeted* revise just before the step that needs it: "Before beginning this section it may be necessary to revise plotting graphs of linear equations" (G10b p. 172); "Prior to starting this chapter it may be appropriate to quickly revise the earlier content on trigonometry" (G10b p. 598); "Revise the properties of the different quadrilaterals as this knowledge is needed in many of the exercises" (G11 p. 156); "Learners must revise the method of completing the square" (G12 p. 326). That is Kaelo's position stated as classroom practice: no blanket re-teaching, but the specific prerequisite revised at the moment it is needed. In Togi terms it is the just-in-time layer, driven by evidence rather than by the teacher's guess.
- The next feature is to cover graph nodes and edges **back to Grade 9**, as a graph only, with no Grade 9–11 courses yet. The first objective is to make the Grade 10–12 part correct.

## 3. Sources

### 3.1 Kaelo's guides (all read)

| Code | Guide | Pages | How it was read | Page numbering |
|---|---|---|---|---|
| **G9** | Sasol Inzalo Foundation and Ukuqonda Institute (2017). *Mathematics Grade 9 Teacher Guide*, revised edition. ISBN 978-1-4315-2882-0. CC BY-NC 4.0. File `Ukuqonda Math Gr9 Teacher Guide_compressed.pdf` (attachment `be7700c6…7d60.pdf`, 50 MB) | 345 | Every chapter overview, every *Mathematical background*, *Background information* and *Misconceptions* block (34 misconception notes), and the *Teaching guidelines* searched for revision, diagnosis and later-grade links. Answers skipped | Printed TG page = PDF page − 7 |
| **G10a** | Siyavula and volunteers (2012). *Everything Maths for Grade 10: Teacher's Guide*. ISBN 978-1-920423-09-4. Published with the DBE. File `Grade 10 Mathematics_Teachers Guide.pdf` (5.1 MB, the guide Kaelo sent) | 232 | Front matter (pp. 1–37) in full; pages 1–10 have no text layer and were read as page images. Part II (pp. 39–220) is worked solutions only, with no teacher notes; it was scanned by script | Printed = PDF − 12 |
| **G10b** | Siyavula and volunteers (2015). *Everything Maths Grade 10 Mathematics Teacher's Guide*, version 1.1 CAPS. File `Gr10_Mathematics_Teacher_Eng.pdf` (5.9 MB) | 737 | Front matter in full; every chapter's teacher notes (the bullet introductions and the in-text notes for teachers) in all 15 chapters; solutions scanned by script | Printed = PDF − 11 |
| **G11** | Siyavula and volunteers (2013). *Everything Maths Grade 11 Mathematics Teachers' Guide*, version 1 CAPS. Attachment `e7b415f1…4426.pdf` (7.4 MB) | 479 | Front matter; every chapter's teacher notes (12 chapters); solutions scanned by script | Printed = PDF − 12 |
| **G12** | Siyavula and volunteers (2013, revised Jan 2014). *Everything Maths Grade 12 Mathematics Teacher's Guide*, version 1 CAPS. Attachment `2090006e…b799.pdf` (4.2 MB) | 523 | Front matter; every chapter's teacher notes (10 chapters); solutions scanned by script | Printed = PDF − 11 |
| — | Grade 10 Mathematical Literacy guide (attachment `94ef5d41…fe2e.pdf`, 6.5 MB) | — | **Dropped at Kaelo's request.** Not used for any check | — |

**Are the two Grade 10 guides the same?** No. They are two editions of the same Siyavula series. G10a (2012) is a short guide: front matter plus solutions, in the textbook's own chapter order (algebra, equations, exponents, patterns, functions, finance, trigonometry, analytical geometry, statistics, probability, Euclidean geometry, measurement). G10b (2015, version 1.1) follows the CAPS teaching order exactly, splits trigonometry and Euclidean geometry into a Term 1–2 chapter and a Term 3 chapter, and, most usefully, adds teacher notes at the start of every chapter. Both are used; G10b supplies most of the Grade 10 evidence. Their front matter differs in places that matter: G10b states the CAPS cognitive-level weights (20/35/30/15%) and 3-hour papers, while G10a still has the older 20/45/25/10% and 2-hour papers.

**What kind of documents these are.** G10a, G10b, G11 and G12 are Siyavula *Everything Maths* teacher guides (open textbooks with teacher notes and solutions), not DBE pace setters. G9 is a teacher guide for the Sasol Inzalo / Ukuqonda learner book, and quotes the CAPS Senior Phase content specification page for each chapter. Under Togi's source rules, Siyavula is an ideas-and-structure source, so these guides are used here only to check structure (order, dependencies, misconceptions). Nothing from them goes into the app (decision D7).

### 3.2 Curriculum documents (public)

- **DBE (2011). *Curriculum and Assessment Policy Statement, Grades 10–12: Mathematics*** (62 pp.). Used: overview of topics pp. 12–15, the time allocation p. 17, pace setters pp. 18–20, and the content clarification pp. 21–50. https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS).aspx
- **DBE (2011). *CAPS Senior Phase Mathematics, Grades 7–9*** (164 pp.). Used: Grade 8 time allocation p. 74, Grade 9 time allocation p. 117, Grade 9 clarification pp. 118–155.
- Short quotes appear below with page numbers. Nothing from these documents goes into the app.

### 3.3 Research papers (Kaelo's additions)

| Paper | Read | What it says | What it means for Togi |
|---|---|---|---|
| Bian, Geng, Yang & Cheng (2025). *AutoMathKG: The automated mathematical knowledge graph based on LLM and vector database.* arXiv:2505.13406. https://arxiv.org/abs/2505.13406 | Full HTML v1 | Models maths as one directed graph of **Definition, Theorem and Problem** entities, with "reference" relationships as edges (13,388 vertices, 29,459 edges, from ProofWiki, textbooks, arXiv and TheoremQA). An LLM adds entities and relations. An embedding index (MathVD) finds near-duplicates, and an LLM decides whether a new item is **merged with an existing entity or added as a new one**. The authors note "the presence of numerous cycles" in their graph. | Supports the single global graph with courses as views. Two cautions. A *reference* graph can have cycles, but Togi's prerequisite graph must stay acyclic (it does: section 5f). And the merge-or-add step is exactly the risk when Grade 9 nodes arrive: `linear-eq` and `exp-int` are already Grade 9 content, so new nodes must be deduplicated against them (decision D4). Any LLM help stays offline, with a person approving, as decided on 8 Dec 2026. |
| Xu & Che (2025). *LLM-Powered Construction of Course Knowledge-Competency Graphs.* ETAIC 2025, ACM, pp. 66–73. https://doi.org/10.1145/3766557.3766569 | **Abstract and publisher summary only.** The ACM page returned a bot check (403), and Crossref has no abstract. The abstract was read from a Semantic Scholar summary. | Uses LLM prompts to extract **knowledge points and their relations** from textbooks into a course graph. Adds a separate **competency** layer, which is a course subset of a discipline-wide competency graph, fused with the knowledge graph by rules. It reports +18.75% accuracy and +16.99% F1 in relation extraction over deep-learning baselines. | It treats a course graph as a subset of a discipline graph, which is Kaelo's model. The two-layer idea maps onto Togi: topics and knowledge points are the knowledge layer, and exam-style skills (statement–reason proofs, reading a graph, modelling) are a competency layer. The TOG-51 proof-chain topic is already a competency node. Relation extraction stays an offline drafting aid, so the no-LLM-at-runtime rule is unchanged. |
| Lobo-Santos & Borrego-Díaz (2025). *Enhancing Mathematical Knowledge Graphs with Large Language Models.* *Modelling* 6(3), 53. https://doi.org/10.3390/modelling6030053 | Full text (open access) | A light ontology stores each statement's **hypotheses, conclusions and proofs**, populated from LaTeX by an LLM. Two graph algorithms run on it. One is a DFS **"minimisation of hypotheses"** that returns the *minimal set of prior knowledge needed* for a conclusion, choosing the path with fewest extra assumptions. The other is a BFS "maximisation of conclusions" that returns everything derivable from what is known. The authors pitch both for **curriculum validation** and tutoring, and report LLM hallucination as the main risk. | The closest of the three to Kaelo's problem. "Minimal prior knowledge for a concept" is the question a failure trace must answer: which smallest set of earlier nodes explains a miss. For Togi this argues for **knowledge-point-level edges** (a KP needs Pythagoras; the whole topic does not), and for a script that, for each Grade 12 KP, lists its minimal lower-grade support. That script is the audit check in section 5g, made repeatable. "Maximise conclusions" is FIRe credit seen as logic: what a mastered set implies. |


## 4. What the curriculum and the guides say

### 4.1 Topic order per grade and term (CAPS FET p. 17, pace setters pp. 18–20)

| Term | Grade 10 | Grade 11 | Grade 12 |
|---|---|---|---|
| 1 | Algebraic expressions (3 wk), exponents (2), number patterns (1), equations and inequalities (2), trigonometry (3) | Exponents and surds (3), equations and inequalities (3), number patterns (2), analytical geometry (3) | Patterns, sequences and series (3), functions and inverses (3), exponential and log functions (1), finance (2), trig compound angles (2) |
| 2 | Functions (4), trig functions (1), Euclidean geometry (3) | Functions (4), trigonometry: reduction, graphs, equations (4) | Trig 2D and 3D (2), polynomial functions (1), differential calculus (3), analytical geometry (2) |
| 3 | Analytical geometry (2), finance and growth (2), statistics (2), trigonometry (2), Euclidean geometry (1), measurement (1) | Measurement (1), Euclidean geometry (3), trig: sine, cosine and area rules (2), finance (2), probability (2) | Geometry (2), statistics: regression and correlation (2), counting and probability (2) |
| 4 | Probability (2), revision (4) | Statistics (3), revision (3) | Revision (3) |

**Guide check: confirmed.** The time-allocation tables in G10a (p. 17), G10b (p. 9), G11 (p. 12) and G12 (p. 11) reproduce this term order and these weeks, and each refers the teacher to the CAPS pace setter. G10b and G11/G12 also *write their chapters in this order*; G10a's chapters are in textbook order instead (section 3.1), so G10a is not evidence about order.

**Order inside chapters** (the guides' section order, used below as evidence for edge direction):

| Guide, chapter | Section order | What it says about the graph |
|---|---|---|
| G10b ch. 5 Trigonometry (pp. 230–270) | 5.2 Similarity of triangles → 5.3 Defining the ratios → 5.4 Reciprocals → 5.5 Calculator skills → 5.6 **Special angles** → 5.7 Equations → 5.8 Ratios in the Cartesian plane | Similarity → right-triangle ratios → special angles → CAST. The graph has `special-angles` as the root and `right-tri` depending on it (H7) |
| G10b ch. 6 Functions (pp. 296–343) | Linear → quadratic → hyperbolic → exponential → trigonometric → interpretation | Linear graphs first, revised from Grade 9 |
| G10b ch. 7 Euclidean geometry (pp. 388–416) | Revision of lines, angles and triangles → quadrilaterals → midpoint theorem | The three parts that `euc-revision` merges (M10) |
| G11 ch. 4 Analytical geometry (pp. 156–189) | Revision → equation of a line → **inclination** → parallel lines → perpendicular lines | Inclination ($\tan\theta = m$) after Grade 10 trig; perpendicular gradients before Grade 12 tangents (M2, M3) |
| G11 ch. 6 Trigonometry (pp. 290–336) | Revision → identities → reduction → equations (incl. general solution) → **area**, sine and cosine rules | General solution is Grade 11, before double angles (M4); the area rule comes first (M6) |
| G12 ch. 8 Euclidean geometry (pp. 384–417) | Revision → ratio and proportion → polygons → triangles (proportionality) → similarity → Pythagorean theorem | Proportion → similarity → Pythagoras proved by similarity (matches `euc-proportion` → `euc-similar`) |
| G12 ch. 2 Functions (pp. 84–131) | Revision → functions and relations → inverse functions → inverses of linear, quadratic, exponential (log) | The log graph is taught as an inverse (M8) |

**Grade 9 order.** G9's 25 chapters follow CAPS Senior Phase p. 117 term by term, with one difference: G9 teaches *transformation geometry* (ch. 20) and *geometry of 3D objects* (ch. 21) at the end of Term 3, where CAPS lists them in Term 4. Neither changes an edge.

### 4.2 "Builds on" and prerequisite statements

| Statement (short quote) | Source | Edge it implies | Graph today |
|---|---|---|---|
| "similarity of triangles is fundamental to the trigonometric ratios" | CAPS FET p. 23; **G10b p. 230** (and ch. 5 opens with §5.2 Similarity) | Gr 9 similarity → `right-tri`, `special-angles` | Missing (H7) |
| "Trigonometric ratios are independent of the lengths of the sides and instead depend only on the angles"; "Doubling a ratio has a different effect from doubling an angle" | G10b p. 230; CAPS FET p. 23 | Inside `right-tri` (KP and misconception) | — |
| CAPS: "Revise laws of exponents learnt in Grade 9". G10b: "the laws of exponents from grade 9"; exponents "will be used … in grade 11 for financial calculations" | CAPS FET p. 22; **G10b p. 98** | Gr 9 exponents → `exp-int`; `exp-int` → `growth-decay` | Root; edge present |
| "the rational exponent law is not covered in this chapter, this is only introduced in grade 11" (may be previewed in Grade 10) | **G10b pp. 98, 104** | `exp-rat` is Grade 11 | Appendix tag corrected to 11 |
| CAPS: "Factorisation to include types taught in grade 9". G10b: "Factorisation forms the groundwork for solving equations" and "should include types covered in grade 9" | CAPS FET p. 22; **G10b p. 22** | Gr 9 factorising → `factoring` → `quad-factor` | Edge present; Gr 9 part missing |
| CAPS: "Revise the solution of linear equations". G10b: "Linear equations were covered in earlier grades and are revised here" | CAPS FET p. 22; **G10b p. 156** | Gr 9 equations → `linear-eq` | Root |
| "Straight line graphs were covered in grade 9 and are revised here"; CAPS: "the graph defined by y = x should be known from Grade 9" | **G10b p. 296**; CAPS FET p. 24 | Gr 9 linear graphs → `lines`, `basic-graphs` | Missing below Gr 10 |
| The gradient between two points, $m = \frac{y_2-y_1}{x_2-x_1}$, and $y = mx + c$ with $c$ the $y$-intercept, are Grade 9 work | **G9 pp. 223, 236** (ch. 18 §18.4–18.5) | Gr 9 linear graphs → `lines`, `midpoint-distance` (gradient) | Missing below Gr 10 |
| Gr 10 analytical geometry: the distance, gradient and midpoint formulae for two points | CAPS FET p. 26 | Pythagoras → `midpoint-distance`; Gr 9 linear graphs → `lines` | Missing below Gr 10 (H3) |
| "This chapter also draws strongly on the equation of a straight line. Ensure learners are comfortable working with the equation of a straight line" | **G10b p. 440** (analytical geometry) | `lines` → `midpoint-distance`, `collinear-proof` | Present |
| "Integrate Euclidean geometry knowledge with analytical geometry … write down the properties of the special quadrilaterals"; "Revise the properties of the different quadrilaterals as this knowledge is needed in many of the exercises" | **G10b p. 440; G11 p. 156; G12 p. 326** | Quadrilateral properties → `collinear-proof`, `ageo-riders` | Missing (M14) |
| "Emphasize the relationship between linear functions (general term) and linear sequences" (and quadratic functions ↔ quadratic sequences) | **G11 p. 132** | `seq-linear` ↔ `lines`; `seq-quadratic` ↔ `vertex`/`systems` | Missing (L7, M14) |
| "the product of the gradients of perpendicular lines is equal to −1" (Gr 11); "Remind learners that the tangent to a circle is perpendicular to the radius" (Gr 12) | **G11 p. 156; G12 p. 326** | `inclination` → `tangents-circle` | Missing (M3) |
| "Learners must revise the method of completing the square for finding the general form of the equation of a circle" | **G12 p. 326**; G11 p. 58 ("this method is used in Grade 12 for the equation of a circle") | `complete-square` → `circles` | Present |
| G12 analytical geometry opens by revising distance, midpoint, gradient, the line equation and inclination before the circle | **G12 pp. 326–341** | `midpoint-distance` → `circles` | Missing (H5) |
| "Rationalising the denominators is a useful tool for working with special angles in Trigonometry" | **G11 p. 30** | `radicals` → `special-angles` (or `reduction`) | **Missing (new M16)** |
| "Key strategy in manipulation of exponential expressions: express base in terms of its prime factors" | **G11 p. 30**; G9 §1.3 prime factorisation (p. 14) | Gr 9 prime factors → `exp-solve`, `exp-rat`, `radicals` | Missing below Gr 10 (7.2 node 3) |
| "This skill [exponential ↔ log form] is also important for finding the period of an investment or loan in the Finance chapter" | **G12 p. 84** | `log-eval` → `finance-n` | Present |
| "Apply knowledge of geometric series to solve annuity and bond repayment problems"; "Derivation of the formulae … using the geometric series" | CAPS FET pp. 13, 42; G12 teaches series (ch. 1) before finance (ch. 3) | `seq-geometric` → `annuity-fv` | Missing (H6). G12's finance notes don't mention series, so the guide neither adds nor weakens this |
| "In Grade 10 we proved the mid-point theorem using congruent triangles" | **G12 p. 403** | Gr 9 congruence → midpoint theorem (`euc-revision` part iii) | Merged in one root (M10) |
| Gr 10 geometry: "Revise basic results established in earlier grades regarding lines, angles and triangles, especially the similarity and congruence of triangles"; "Revision of triangles should focus on similar and congruent triangles" | CAPS FET p. 25; **G10b p. 388** | Gr 8–9 angle facts, congruence, similarity → `euc-revision` | Root (M10) |
| Gr 12: "Revise earlier (Grade 9) work on the necessary and sufficient conditions for polygons to be similar"; G12 §8.6 proves the Pythagorean theorem by similarity | CAPS FET pp. 15, 48; **G12 pp. 384–414** | Gr 9 similarity → `euc-similar` | Missing below Gr 10 |
| CAPS Gr 10: "Revise the volume and surface areas of right-prisms and cylinders". G10b and G11 open measurement by revising prisms and cylinders and stress perpendicular versus slant heights | CAPS FET p. 28; **G10b p. 632; G11 p. 348** | Gr 9 surface area and volume → measurement node; Pythagoras → measurement (slant heights: G10b's measurement solutions name Pythagoras 12 times, G11's 5) | No node (M11) |
| "If learners are to later work competently with functions … their understanding and skills in solving equations and inequalities will need to be developed" | **G10a p. 35** | `linear-eq`, `linear-ineq` → functions cluster | Present via `domain`, `lines` |
| Exponents are "a necessary component for learners to understand … compound interest and growth and decay" | **G10a p. 35** | `exp-int` → `growth-decay` | Present |
| "Before beginning this section [solving simultaneous equations graphically] it may be necessary to revise plotting graphs of linear equations" | **G10b p. 172** | `lines` → `systems` (graphical KP) | Missing (low; KP-level) |
| "ensure that learners are familiar with summation notation" (statistics); "Explain sigma notation carefully as many learners have difficulty" (series) | **G12 pp. 430, 26** | Sigma notation → `variance-sd`, `correlation` | KP-level only (L5 note) |
| Gr 12 calculus: "Remember: To understand points of inflection, an understanding of concavity is necessary" | CAPS FET p. 46 | inside `derivative-graph` | Already one node |
| Gr 12 calculus example: the total surface area of a can, then the least material | CAPS FET p. 46 | measurement → `optimisation` | Missing (M11) |
| Gr 11: "Accept results established in earlier grades as axioms and also that a tangent … is perpendicular to the radius" | CAPS FET p. 34 | `euc-revision` → circle theorems | Present |

**Revision advice.** CAPS gives revision *time* (Gr 10 T4: 4 weeks; Gr 11 T4: 3; Gr 12 T3–T4: 4) and opens each grade-level topic with "Revise…" items, but contains no advice to limit revision. The advice to limit it is G12's (p. 232, quoted in section 2). Examiner evidence from the 2024 Diagnostic Report is already in [just-in-time-prerequisites.md](just-in-time-prerequisites.md#what-the-repo-says-evidence-for-the-bank): exponent techniques "should be revised from Grade 9 through to Grade 12", fractions, $r=-5$, and geometry reasons "from as early as Grade 8".

CAPS's own misconception notes: "doubling a ratio has a different effect from doubling an angle … 2 sin θ ≠ sin 2θ" (p. 23); proofs of theorems can be examined but converses cannot (p. 34; G11 p. 366 agrees: "Converses are not examinable"); a single counter-example disproves a conjecture (p. 25; G10b p. 614).

### 4.3 Misconceptions tied to earlier-grade knowledge (guides)

These are the errors a Key idea probe or a below-course node should be able to catch. Grade 9 entries are G9's own *Misconceptions* blocks.

| Earlier idea | Misconception (short quote or paraphrase) | Source | Where it bites in Grade 10–12 |
|---|---|---|---|
| Integers | "Operations may be done on signs" ("a minus times a minus is a plus" used for adding and subtracting); "subtraction of a negative number is the same as multiplying two negative numbers" | G9 pp. 25–26 | `linear-eq`, `quad-formula`, `transform` (f-signs card) |
| Exponents | $2^3$ read as $2\times3$; "exponents distribute", $(2+3)^2 = 2^2+3^2$; multiplying the bases and adding or multiplying the exponents | G9 pp. 56, 58 | `exp-int`, `exp-solve`, `power-rule` |
| Order of operations | brackets and order of operations are "often a stumbling block for many learners in the higher grades" | G9 p. 89 | every algebra node |
| Expanding | $(x+3)(x+8) = x^2+24$ (middle term dropped) when short methods start too soon | G9 p. 203 | `poly-mult`, `quad-factor` |
| Factorising, algebraic fractions | common factor taken out but the 1 lost, $6x^2+9x+3 = 3(2x^2+3x)$; dividing terms by terms instead of factors by factors; "cancel" read as "becomes 0" | G9 pp. 200–201, 207, 209 | `factoring`, `rational-expr`, `first-principles` |
| Equations | the inverse operation done on one side only; zero-product property misapplied to $ab = 6$; dividing by $x$ in $x^2 = 5x$ and losing $x = 0$; forgetting to make one side 0 | G9 pp. 213–216 | `quad-factor`, `quad-k`, `general-solution` (factorise, then solve each factor) |
| Equations (Gr 11) | "Emphasize the principle of equivalence and using the additive inverse … (and not 'simply taking term to the other side')"; multiplying an inequality by a negative without reversing it | G11 pp. 30, 58 | `linear-ineq`, `poly-ineq` |
| Graphs | plotting $(-3; 5)$ as two points on the axes; swapping the order of a pair; gradient as run over rise; not linking "increase" to the graph | G9 pp. 77, 192, 227, 234, 237, 258 | `lines`, `basic-graphs`, `midpoint-distance` |
| Functions | "Learners are often not clear about what a function is" | G9 p. 75 | `func-eval`, `inverse` (Gr 12: the inverse $f^{-1}$ is not the reciprocal $\frac{1}{f(x)}$, G12 p. 84) |
| Angles and parallel lines | "Learners think that angles are equal simply because they are corresponding or alternate" (without parallel lines) | G9 p. 156; G10b p. 398 ("we cannot use vertically opposite angles" when the lines aren't straight) | `euc-revision`, `euc-proof-chains` (the TOG-51 parallelogram question) |
| Irrational numbers | the calculator's 1,414213562 taken as exactly $\sqrt2$; "π ≈ 22/7" taken as equal | G9 p. 167; G11 p. 30 | `radicals`, M15 node |
| Pythagoras | "the Theorem of Pythagoras applies to all triangles" | G9 p. 171 | `oblique` (when to use the cosine rule), `trig-2d`, `trig-3d` |
| Measurement | dividing cm by 10 to get m; "doubling the dimensions will lead to doubling of the volume"; reducing by a scale factor of 2 multiplies by 2 | G9 pp. 178, 254, 267 | measurement node, `optimisation`, `euc-similar` |
| Grouped data | "The upper class limit is always excluded from an interval" | G9 p. 307; G10b p. 560 (use $0 \le x < 20$, not 0–19) | `histograms`, grouped-data node |
| Trig ratios | doubling a ratio vs doubling an angle; $\cos(\alpha-\beta) \ne \cos\alpha - \cos\beta$ (no distributive law) | G10b p. 230; G12 p. 172 | `right-tri`, `sum-diff` |
| Probability language | "and", "or", "only" and "both"; "the terminology … can be confusing, especially to second-language speakers"; when to multiply and when to add probabilities | G10b p. 682; G12 p. 474 | `venn`, `dep-indep`, `count-prob` |
| Statistics | least-squares lines drawn "through the origin, even when this is not appropriate" | G12 p. 441 | `scatter-ls` |

### 4.4 What the guides say about diagnosing gaps

- **Baseline assessment** "helps avoid large 'gaps' developing in the learners' knowledge as the learner moves through the education system", and lets a teacher start "from their individual point of departure" (G10a p. 23; G10b p. 12; the same text is in G11 and G12).
- **Diagnostic assessment**: "Try not to test too many concepts within one diagnostic assessment", "decide exactly what outcomes you will be assessing", and "the mark is not the focus but rather the type of mistakes the learner has made" (G10a p. 23; G10b p. 12). This is the probe design Togi already uses: one Key idea per probe, scored by the kind of error.
- **A Grade 10 calculator diagnostic** (G10a pp. 24–27; G10b pp. 12–14) tests Grade 7–9 skills only: powers and roots, fractions and mixed numbers, negative numbers, and brackets and order of operations. It sorts learners into four levels. It is direct evidence that a Grade 10 teacher is expected to check these below-Grade-10 skills.
- **Short diagnostic tests** (G10a pp. 27–28) include an analytical geometry item that needs gradients to show a right angle and then "State the distance formula and use it": a Pythagoras check in all but name.
- **G9's diagnostic task for equations** (p. 106): solve $20x - 12 + 4(5-3x) = 64$, then evaluate the left side at $x = 7$. A learner who doesn't notice the contradiction "may not realise that to solve the equation … means to find the value of x."
- "Misconceptions exposed by assessment need to be dealt with and rectified by questions designed by educators", and "Mixed ability teaching requires educators to … provide remedial support where necessary" (G10a p. 17; G10b p. 9).

### 4.5 Grade 9 in CAPS Senior Phase (p. 117) and in the Grade 9 guide

| Term | CAPS SP topics (hours) | G9 chapters (TG page) |
|---|---|---|
| 1 | Whole numbers (4.5), integers (4.5), common fractions (4.5), decimal fractions (4.5), exponents (5), numeric and geometric patterns (4.5), functions and relationships (4), algebraic expressions (4.5), algebraic equations (4) | 1 Whole numbers (3), 2 Integers (23), 3 Fractions (33), 4 Decimal notation (47), 5 Exponents (55), 6 Patterns (63), 7 Functions and relationships (73), 8 Algebraic expressions (85), 9 Equations (105) |
| 2 | Construction of geometric figures (9), geometry of 2D shapes (9), geometry of straight lines (9), Theorem of Pythagoras (5), area and perimeter of 2D shapes (5) | 10 Construction (117), 11 Geometry of 2D shapes (135), 12 Geometry of straight lines (153), 13 Pythagoras' Theorem (163), 14 Area and perimeter (173) |
| 3 | Functions and relationships (5), algebraic expressions (9), algebraic equations (9), graphs (12), surface area and volume of 3D objects (5) | 15 Functions (189), 16 Algebraic expressions: factorising (199), 17 Equations (211), 18 Graphs (223), 19 Surface area, volume and capacity (247), 20 Transformation geometry (257), 21 Geometry of 3D objects (275) |
| 4 | Transformation geometry (9), geometry of 3D objects (9), data handling (collect 4, represent 3, interpret 3.5), probability (4.5) | 22 Collect, organise and summarise data (293), 23 Representing data (303), 24 Interpret, analyse and report (319), 25 Probability (331) |

Grade 8 (CAPS SP p. 74) is where Pythagoras is first taught (Term 3, 5 h), with integers in Term 1 and geometry of straight lines in Term 2. G9 teaches all three again as full chapters. CAPS SP p. 138 notes that "in the FET phase, the Theorem of Pythagoras is crucial to the further study of" geometry and trigonometry. G9 adds that Pythagoras "provides a meaningful context for finding square roots" and "for the idea of irrational numbers" (p. 163), and uses it inside quadrilaterals: "In rhombi, squares and kites the diagonals are perpendicular" (p. 142; p. 170).

## 5. Findings

Severity: **High** means failures are sent to the wrong place, or a CAPS-stated dependency is missing on an examined path. **Medium** means an edge is wrong or too coarse but the damage is limited. **Low** is tidying. File references are to `main` at 4d38c49. Guide references use the codes in section 3.1 (G9, G10a, G10b, G11, G12) and printed page numbers. Section 5h gives the verdict on every first-pass finding after the guide check.

### 5a–e. Findings table

| ID | Sev | Finding | Evidence | Kind |
|---|---|---|---|---|
| H1 | High | **Past-paper, quiz, test and mock misses add no Key idea evidence.** `skipModes` excludes `nsc`, `exam`, `quiz`, `test`, `mock` and placement. Past-paper parts are recorded with mode `nsc`. The exam-coverage `types` listed on each foundation (e.g. `euc.chord-pythagoras`, `ageo.distance`) are never read. | `public/foundations.js:37`, `:98`; `public/index.html:1566` (`record(it.topics[0],it.ok,'nsc',…)`); simulation A (section 6) | Tracing |
| H2 | High | **FIRe penalties travel up, never down.** A miss pulls *descendants* (harder topics that build on it) earlier; prerequisites are untouched. So after a miss, the due list fills with harder topics. | `public/mastery.js:611–624` (`weightsUp`, `incoming`), `:572–589`; simulation A: a miss on `euc-chords` penalised `euc-cyclic` and `euc-tan-chord` | Tracing |
| H3 | High | **Step cues are missing in most Pythagoras topics.** Share of generated questions whose steps or hint name Pythagoras: `euc-chords` 85% / 37% (KP 0 / 1), `euc-tan-chord` 45% / 0%, `reduction` 0 / 0 / 20%, and **0%** for `midpoint-distance`, `trig-2d`, `trig-3d`, `tangents-circle`, `euc-similar`, `euc-mixed`. Without a cue, evidence is only the edge weight (0.2–0.6), and a right answer subtracts the same. So 5–15 net misses are needed inside 21 days. | `public/foundations.js:468–479`, `:99–104`; generator sample (60 per KP) in section 6; `public/caps-gen.js:1588–1589` (distance steps without the word). The guides do the same: G10b's solutions name Pythagoras 30 times, and the analytical geometry chapters of G10b, G11 and G12 not once | Tracing |
| H4 | High | **Shore-ups target an unrelated in-graph topic, and hold back the Key idea meanwhile.** The distance KP's key prerequisite is `lines` (gradient), and the circle equation's is also `lines`. Two failed repairs queue a `lines` review. `inGraphClear` then blocks every foundation probe until that review passes. | `caps-kps.js:188`; `mastery-data.js:86–87`, `:222`; `public/mastery.js:1200–1206`; `public/foundations.js:487–500`; simulation C | Tracing / edge |
| H5 | High | **The circle equation has no route to the distance formula.** `circles` has `pre: ['complete-square']` only, but $(x-a)^2+(y-b)^2=r^2$ *is* the distance formula. Its NSC skills include `ageo.radius-equal-distances`. | `public/core.js:349`; CAPS FET p. 15 (Gr 12 analytical geometry); `caps.js` `SKILL_TOPIC`; G12 pp. 326–341 (the chapter revises distance, midpoint and gradient before the circle) | Missing edge |
| H6 | High | **Annuities have no route to geometric series.** `annuity-fv` and `annuity-pv` depend only on `growth-decay`, but CAPS derives both formulae from the geometric series. | `caps.js:155–157`; CAPS FET p. 13 ("Apply knowledge of geometric series …"), p. 42 ("Derivation of the formulae … using the geometric series"); G12 teaches series (ch. 1) before finance (ch. 3), but its finance notes don't mention series | Missing edge |
| H7 | High | **Trigonometry has no route to similarity, and starts at the wrong end.** `special-angles` is a root (`pre: []`), and `right-tri` depends on it. CAPS Gr 10 defines the ratios in right triangles first, from similarity, then extends them to 0°–360°, then derives special angles. There is no similarity node below Grade 12 at all. | `public/core.js:499`, `:509`; `catalog.js:164` (`retarget` right-tri → special-angles); CAPS FET pp. 22–23 ("similarity of triangles is fundamental to the trigonometric ratios"); G10b p. 230 (same sentence) and its section order: §5.2 Similarity → §5.3 ratios → §5.6 special angles | Missing edge / order |
| H8 | High | **Off-course prerequisites are dropped or hide topics.** For any course other than `algebra`, `learner()` keeps only edges whose prerequisite is a course member, so a Grade 9 node in `pre` would be invisible to FIRe, shore-ups and key prerequisites. For `algebra` the edge is kept, and the visibility loop then **hides the topic and all its descendants**. A graph-only Grade 9 layer cannot go into `pre` as things stand. | `catalog.js:255–266`; `public/index.html:876` (`catView` = course topics only) | Structure (blocks the Grade 9 plan) |
| M1 | Med | **Nodes have no grade.** Unit `c0` mixes Grade 8–11 content (`euc-revision`, `oblique`, `area-rule`, `basic-identities`), while Grade 10–11 content sits in Grade 12 units (`quad-factor`, `vertex`, `reduction`, `euc-chords`, `variance-sd`, …). To say "review only what's struggling, down to Grade 9", the graph needs a grade (or band) per node. The appendix proposes one for every node. | `caps.js:18–30`, `:53–260`; appendix | Placement |
| M2 | Med | `inclination` ($\tan\theta=m$) has no edge to right-triangle trig. | `caps.js:201`; CAPS FET p. 15 (Gr 11 "the inclination of a line"); G11 ch. 4 teaches inclination straight after the equation of a line, using $\tan\theta$ (p. 156) | Missing edge |
| M3 | Med | `tangents-circle` needs perpendicular gradients ($m_1m_2=-1$, taught in `inclination`) but depends only on `circles` and `lines`. | `caps.js:204`; `caps-kps.js:196–198`; G11 p. 156 (product of perpendicular gradients is −1); G12 p. 326 ("the tangent to a circle is perpendicular to the radius") | Missing edge |
| M4 | Med | **`general-solution` is gated behind `double-angle`.** CAPS teaches the general solution in Gr 11 T2, and compound and double angles in Gr 12. The edge to `double-angle` is too strong: double-angle equations belong in one KP. The KP "Factorise, then solve each factor" also needs `quad-factor`, which is not linked. | `caps.js:218`; `mastery-data.js:292`; `caps-kps.js:221–224`; CAPS FET p. 17; G11 §6.4 teaches the general solution (pp. 315–322), a year before double angles | Too strong / missing |
| M5 | Med | **`counting` depends on `venn`.** The counting principle doesn't use Venn diagrams. Its shore-ups go to Venn diagrams, and a Venn miss penalises counting. | `caps.js:183`; `caps-kps.js:149–150`; `mastery-data.js:279` | Spurious edge |
| M6 | Med | **`area-rule` depends on `oblique`** (sine and cosine rules). The area rule comes from the height $b\sin C$, i.e. right-triangle trig. | `caps.js:93`; `mastery-data.js:252`; `caps-kps.js:209–210`; G11 §6.5 "Area, sine, and cosine rules" teaches the area rule first (p. 325) | Too strong |
| M7 | Med | **`power-rule` ("Rewrite a power and differentiate") doesn't link to rational exponents.** The examiner reports put exponent and fraction errors at the heart of calculus losses. | `caps.js:167`; `caps-kps.js:114`; DBE Diagnostic Report 2024 p. 229 (cited in the JIT note); G11 p. 30 (rational exponents and surds are one chapter) | Missing edge |
| M8 | Med | **`log-graph` doesn't link to `inverse`.** CAPS presents the log graph as the inverse of $y=b^x$. `inverse` also lacks a graph prerequisite (reflection in $y=x$). | `caps.js:144`, `:146`; CAPS FET p. 12; G12 ch. 2 teaches inverse functions (§2.3, p. 92) and then the log graph as the inverse of the exponential (§2.6, p. 106; notes p. 84) | Missing edge |
| M9 | Med | `vertex` (parabola graphs) depends only on `complete-square`, with no link to `basic-graphs` or `transform`. | `public/core.js:389`; G10b p. 296 (effects of $a$ and $q$ on each graph come first) | Missing edge |
| M10 | Med | **`euc-revision` is a root that merges four grades.** It covers Gr 8 angle facts, Gr 9 congruence, and Gr 10 quadrilaterals and the midpoint theorem. Every geometry trace stops here. | `caps.js:95`; `caps-kps.js:238–241`; CAPS FET p. 25; CAPS SP pp. 136–137; G10b p. 388 ("Revision of triangles should focus on similar and congruent triangles"); G12 p. 403 (midpoint theorem proved by congruence); G9 ch. 11–12 | Too coarse |
| M11 | Med | **There is no measurement node.** Volume and surface area are taught in Gr 10 T3–T4 and revised in Gr 11 T3. P2 is "Euclidean geometry and measurement". The `optimisation` can problem needs it. Slant heights need Pythagoras. | CAPS FET pp. 15, 28, 34, 46; `caps.js:175`; G10b ch. 13 (p. 632; 12 Pythagoras steps in its solutions); G11 p. 348 ("perpendicular and slanted heights") | Missing node |
| M12 | Med | **There is no node for grouped data or measures of central tendency.** `stat.grouped-data-mean` is mapped to `variance-sd`, which has no generator for it. The `five-number` name says "ogives", but its KPs don't cover them (they are in `histograms`), and ogives are Grade 11 while the five-number summary is Grade 10, so the name mixes grades. | `caps.js:101`, `:191–193`; `caps.js` `SKILL_TOPIC`; CAPS FET p. 27; G10b ch. 10 (central tendency, grouped data, five-number summary, pp. 560–579); G11 §11 ogives (pp. 436–442) | Missing node / naming |
| M13 | Med | **Some KP key prerequisites name the wrong skill.** `reduction` "Ratios from a point $P(x;y)$" → `special-angles` (it is Pythagoras). `euc-cyclic` "The angle at the centre" → `euc-chords` (the proof uses isosceles triangles and the exterior angle, i.e. `euc-revision`). `midpoint-distance` "Area of a triangle … from coordinates" → `lines` (it is an area formula). | `caps-kps.js:189`, `:219`, `:255`; G10b pp. 260, 267 ($r$ from $x$ and $y$ by Pythagoras) | Shore target |
| M14 | Med | **The clusters are disconnected.** Trig, Euclidean geometry, statistics, probability and sequences have no link into algebra, although they use it: `seq-quadratic` solves for $a,b,c$ (`systems`), `general-solution` factorises, and similarity riders solve equations. So a weak algebra base is never suggested from those units. | `analyse.js` roots list (section 5f); G11 p. 132 (linear and quadratic sequences ↔ functions); G10b p. 440 and G11 p. 156 (quadrilateral properties in analytical geometry) | Missing edges |
| M15 | Med | **New (guide check, was part of L5).** Grade 10 number basics have no node: rational vs irrational numbers, estimating a surd between two integers, and rounding. G10b calls the chapter that holds them "a lot of core skills" and says rounding "is an important skill … Ensure that learners are completely comfortable". These feed `radicals`, every calculator answer, and the "round only at the end" rule in finance (G10b p. 520) and measurement (G11 p. 348). Today an irrational-number or rounding error has nowhere to go. | G10b p. 22; CAPS FET pp. 13, 22; G9 §1.1 (number systems, p. 3) and p. 167 (calculator value of $\sqrt2$) | Missing node |
| M16 | Med | **New (guide check).** `special-angles` has no edge to surds. Special-angle answers are surds such as $\frac{\sqrt3}{2}$ and $\frac{1}{\sqrt2}$, and G11 says "Rationalising the denominators is a useful tool for working with special angles in Trigonometry". An error in simplifying $\frac{1}{\sqrt2}$ is charged to trig. | G11 p. 30; `public/core.js:499` | Missing edge |
| L1 | Low | 8 edges are implied by others (transitively redundant): `transform→func-eval`, `transform→lines`, `finance-n→annuity-fv`, `tangent-calc→lines`, `trig-graphs-deg→special-angles`, `sum-diff→special-angles`, `trig-2d→oblique`, `trig-2d→right-tri`. They are harmless for locking, but give the prerequisite a full 0.75 FIRe weight instead of a decayed path. Keep only those that are deliberate. | section 5f | Redundant |
| L2 | Low | `func-eval` depends on `poly-mult`. Substitution doesn't need expanding brackets. | `public/core.js:355` | Weak edge |
| L3 | Low | `hyperbola` depends on `rational-expr`, which is weak. The real support is `transform` plus Gr 9 inverse proportion. | `caps.js:139`; G9 §1.4 (inverse proportion, p. 15) | Weak edge |
| L4 | Low | `trig-graphs-deg` depends on `basic-identities`, which is unnecessary for amplitude and period. | `caps.js:212` | Weak edge |
| L5 | Low | *Narrowed after the guide check; the number items moved to M15.* Small CAPS Gr 10 items still have no home: relative frequency vs theoretical probability, the Gr 10-only reciprocals cosec, sec and cot, foreign exchange, and word problems. | CAPS FET pp. 13, 15, 22–23; G10b §5.4 (p. 236), §9.5 (p. 538), §14 (p. 685), equations word problems (p. 183) | Missing (minor) |
| L6 | Low | Bank-skill mappings that are too coarse: `euc.prove-theorem` → `euc-chords` (the proofs span Gr 11 and 12); `calc.rate-of-change` → `tangent-calc` (CAPS "rates of change, including the calculus of motion"); `euc.acceptable-reasons` → `euc-revision` (now taught in `euc-proof-chains`). | `caps.js` `SKILL_TOPIC` | Mapping |
| L7 | Low | `seq-linear` is a root, but finding $T_n$ uses `linear-eq`. `seq-infinite`'s convergence test $-1<r<1$ uses `linear-ineq`. | `caps.js:82`, `:128`; G10b p. 130 (linear general term found by solving); G11 p. 132 | Missing edges |
| L8 | Low | `general-solution`'s KP key prerequisites (`reduction`) and its topic key prerequisite (`double-angle`) disagree. Shore-ups therefore go to different places depending on the KP. | `caps-kps.js:221–224` vs `mastery-data.js:292` | Consistency |
| L9 | Low | **New (guide check).** The exponent strategy "express base in terms of its prime factors" has no prerequisite below Grade 10. Prime factorisation is G9 §1.3. This becomes an edge once Grade 9 nodes exist (7.2 node 3). | G11 p. 30; G9 p. 14 | Missing edge (below Gr 10) |
| L10 | Low | **New (guide check).** Sigma notation is a bank skill of `seq-arithmetic` (`seq.sigma-notation`), but the statistics formulas in `variance-sd` use it too and have no link. G12: "Explain sigma notation carefully as many learners have difficulty" and "ensure that learners are familiar with summation notation". | G12 pp. 26, 430; `caps.js:124`, `:193`, `:281` | Missing edge (KP level) |

**Severity counts:** 8 high, 16 medium, 10 low (34 findings). First pass: 8, 14, 8 (30).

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
| Trigonometry | `special-angles`, `right-tri`, `basic-identities`, `oblique`, `area-rule`, `trig-graphs-deg`, `reduction`, `sum-diff`, `double-angle`, `general-solution`, `graph-intersections`, `trig-2d`, `trig-3d` | `special-angles` (root) | **Gr 9 similarity** (CAPS FET p. 23; G10b p. 230); ◆ surds and rationalising (G11 p. 30, M16); ◆ **Pythagoras** ($r^2=x^2+y^2$, 2D/3D); Gr 8 angle facts (elevation and depression, 3D); ◆ area; ◆ fractions (identities) |
| Euclidean geometry | `euc-revision`, `euc-proof-chains`, `euc-chords` … `euc-mixed` | `euc-revision` (root) | Gr 8 angle relationships and parallel lines; Gr 9 triangle and quadrilateral properties; Gr 9 congruence; **Gr 9 similarity**; ◆ Pythagoras; ◆ ratio; ◆ area of triangles (proportionality proof) |
| Statistics | `five-number`, `histograms`, `variance-sd`, `scatter-ls`, `correlation` | `five-number`, `linear-eq` | Gr 9 mean, median, mode and range, outliers, histograms and scatter plots |
| Probability and counting | `venn`, `dep-indep`, `trees-tables`, `counting`, `word-arrangements`, `count-prob` | `venn` (root) | Gr 9 compound events, two-way tables and tree diagrams; ◆ fractions |

**Guide check of this table.** Every "below Grade 10" idea listed above is taught in a G9 chapter (section 4.5), and section 7.2 gives each one a draft node. The guides add three items to the table: **rounding and irrational numbers** for the exponents cluster and every calculator answer (G10b p. 22, M15); **prime factorisation** as the exponent strategy (G11 p. 30, L9); and **plotting points and reading a graph** for functions and analytical geometry, where G9 lists four plotting misconceptions (pp. 77, 192, 234, 258).

### 5h. Re-check of the first-pass findings against the guides

| Verdict | Findings | Guide evidence |
|---|---|---|
| **Confirmed** (17) | H3, H5, H7, M1, M2, M3, M4, M6, M7, M8, M9, M10, M11, M13, M14, L3, L7 | As cited in each row of the table. Strongest: H7 (G10b teaches similarity as §5.2 of trigonometry, p. 230), H5 (G12 p. 326), M10 (G10b p. 388; G12 p. 403), M11 (G10b p. 632; G11 p. 348) |
| **Changed** (2) | L5 (narrowed: the number items became M15, foreign exchange added); M12 (sharpened: ogives are Grade 11, the five-number summary Grade 10) | G10b p. 22, §9.5 p. 538; G10b pp. 560–579; G11 pp. 436–442 |
| **Guide neutral, kept** (2) | H6 (the guides follow CAPS order, series before finance, but say nothing more); M5 (G12 teaches Venn diagrams just before the counting principle, but as a separate tool; G12 p. 474 on when to multiply or add supports keeping `count-prob` → `dep-indep`) | G12 chs. 1, 3, 10 |
| **Not something a guide can check** (9) | H1, H2, H4, H8, L1, L2, L4, L6, L8 (engine behaviour, data structure, or tidying) | G10a p. 23 ("the mark is not the focus but rather the type of mistakes") supports the direction of H1 and D3 |
| **Dropped** (0) | — | — |
| **New** (4) | M15, M16, L9, L10 | G10b p. 22; G11 p. 30; G12 pp. 26, 430 |

Severity counts moved from 8 / 14 / 8 (30) to **8 / 16 / 10 (34)**.

## 6. Why the Pythagoras failure didn't surface Pythagoras

This was reproduced with the real engine: `sim.js` calls `Mastery.applyAnswer` and `Foundations.noteAnswer` on a learner who had mastered the circle-geometry, analytical-geometry and trig topics. There are four separate reasons, and any one of them is enough.

1. **Exam-style misses are ignored by the gap detector.** Past-paper parts are recorded with mode `nsc` (`index.html:1566`), and `noteAnswer` returns at once for `nsc`, `exam`, `quiz`, `test` and `mock` (`foundations.js:37`, `:543`). *Scenario A:* three past-paper misses on Pythagoras parts (chord, distance, tangent) gave a Pythagoras evidence score of **0**.
2. **The review engine pushes misses upwards.** On a miss, `applyFire` walks `weightsUp`: from the missed topic to the topics that *depend on* it (`mastery.js:611–624`). In Scenario A, the `euc-chords` miss made `euc-cyclic` and `euc-tan-chord` due sooner. That is the "topics due weren't Pythagoras" symptom: the app drew more circle geometry. This direction is right for FIRe's own purpose (if you can't do X, you can't really do what builds on X). But nothing in the system plays the opposite role of pulling a *prerequisite* forward, except the shore-up rule.
3. **The shore-up rule only knows in-graph neighbours, and they are the wrong ones.** After two failed repairs, `shoreTargets` uses the KP's key prerequisite (`mastery.js:660–671`). For the distance formula that is `lines` (`caps-kps.js:188`), and for chords it is `euc-revision`. Neither contains Pythagoras. *Scenario C:* four misses on the distance KP queued a `lines` shore-up twice. The Pythagoras score reached only 2.4, short of the threshold of 3. And even past the threshold, `inGraphClear` (`foundations.js:487–500`) blocks the probe while that `lines` shore-up is open.
4. **Most questions never mention Pythagoras, so evidence builds slowly and is cancelled.** Only the circle-geometry chord and tangent generators and one `reduction` KP write "(Pythagoras)" in their steps (H3). Everywhere else the evidence is the edge weight, and a right answer subtracts it (`foundations.js:476`). *Scenario D:* six misses alternating with six right answers on `trig-3d` over three weeks gave a score of **0**.

**When it does work:** *Scenario B*, practice misses on `euc-chords`, whose steps say "(Pythagoras)". A failed review plus one failed repair gave a score of 4 from 2 questions, and the probe fired. So the Key idea layer is sound. It just hears only a narrow slice of the misses. (It was merged on 8–9 Dec 2026, in PR #58. If Kaelo's Pythagoras struggle came before that, nothing below Grade 10 existed at all.)

**What would fix it** (proposals, not built): (a) let tagged past-paper parts give evidence, via the exam-coverage `types` already listed on the card; (b) add Pythagoras cues to the distance, circle, `trig-2d`/`trig-3d` and similarity generators; (c) when a KP's real support is below the course, make *that* the shore target, not an unrelated in-graph topic; (d) keep FIRe up-only, but add a deliberate **trace-down** step (decision D2).


**What the guides add.** The guides confirm reason 4 from the teaching side: in G10b, the worked solutions name Pythagoras 7 times in trigonometry, 8 in Euclidean geometry, 1 in trig 2D and 12 in measurement, but **0 times in the analytical geometry chapter**, and the same is true of the G11 and G12 analytical geometry chapters, although G10a's own diagnostic test asks learners to "State the distance formula and use it" (p. 28). G9 gives the reasons a Pythagoras step goes wrong: learners think "the Theorem of Pythagoras applies to all triangles" (p. 171), take the calculator's value of $\sqrt2$ as exact (p. 167), and meet the theorem first as a way to find square roots and irrational numbers (p. 163). So a Pythagoras probe should check three things: the right angle is there, the hypotenuse is the side being found or used, and the root is taken (and left as a surd when asked). G10b also uses Pythagoras to get $r$ from $x$ and $y$ in the Cartesian plane (pp. 260, 267), which is the `reduction` KP in M13.


## 7. Proposed fixes (built in TOG-53, see section 9)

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
| P10 | M11, M12 | New Grade 10 nodes: *Measurement: volume and surface area* (→ `optimisation`; key prerequisite Pythagoras for slant heights), and *Central tendency and grouped data* (→ `five-number`, `variance-sd`) |
| P11 | M13 | Correct the KP key prerequisites: P(x;y) → Pythagoras (Gr 8 node or card), angle at the centre → `euc-revision`, coordinate area → area |
| P12 | M14, L7 | Add `seq-quadratic` → `systems`, `seq-linear` → `linear-eq`, `seq-infinite` → `linear-ineq`, `euc-similar-riders` → `linear-eq` |
| P13 | M1 | Add a `grade` field (a band such as `9`, `10`, `11`, `12`, or `9→10`) to topics, using the appendix column |
| P14 | H1–H4 | The evidence and tracing fixes in section 6 (a)–(d) |
| P15 | M15 | New Grade 10 node *Real numbers, surds and rounding* (rational vs irrational, surd between two integers, rounding). Prerequisite of `radicals`; key prerequisite of the rounding steps in `quad-formula`, `growth-decay` and the measurement node |
| P16 | M16 | Add `special-angles` → `radicals` (or a KP "Simplify and rationalise a special-angle answer" with key prerequisite `radicals`) |
| P17 | L9, L10 | Once Grade 9 nodes exist: `exp-solve` → `g9-prime-factors`. Now: give `variance-sd` a KP for sigma notation with key prerequisite `seq-arithmetic` |
| P18 | M12 | Rename `five-number` to *Five-number summary and box plots*; keep ogives in `histograms` and tag that KP Grade 11 |

**Relocking warning** (the TOG-42 lesson): P1–P8, P12, P15 and P16 add prerequisites to topics many learners have already mastered. Today a new `pre` can relock or hold them. Each needs the same treatment as `retarget`, or a "new edges never relock mastered topics" rule, before it ships.

### 7.2 Draft Grade 9 nodes (rebuilt from the Grade 9 guide)

Built from **G9's 25 chapters** (section 4.5) and checked against CAPS Senior Phase (pp. 117–155). These are graph nodes only, with no course. They use the "Key idea" label and never show a grade, as decided on 8 Dec 2026. Pythagoras and angle facts are first taught in Grade 8, but G9 teaches each again as a full chapter, so every node is a Grade 9 node (`g9-` ids). Where an existing Togi node already *is* Grade 9 content (`linear-eq`, `exp-int`, basic `poly-mult` and `factoring`), the draft still adds the narrower Grade 9 node, because G10b revises each one explicitly from Grade 9 (pp. 22, 98, 156, 296) and a learner can be weak on the Grade 9 part only. Decision D4 still applies.

| # | Draft id | Node | G9 chapter (TG page) | Edges to Grade 10–12 topics (dependant ← this node) | Support for the edges |
|---|---|---|---|---|---|
| 1 | `g9-number-systems` | Number systems (natural, whole, integers, rational, irrational); squares, cubes, square and cube roots; surds | 1.1 (p. 3); 3 (roots of fractions); 13.3 (surds, p. 163) | `radicals`, `exp-rat`, P15 real-numbers node | G10b p. 22; G9 pp. 163, 167 |
| 2 | `g9-decimals-rounding` | Decimals, estimating and rounding | 1.2 (p. 3); 4 (p. 47) | P15 node, `quad-formula`, `growth-decay`, `variance-sd`, `trig-2d` | G10b pp. 22, 520; G11 p. 348 |
| 3 | `g9-prime-factors` | Multiples and factors: LCM, HCF, prime factorisation | 1.3 (p. 14) | `exp-solve`, `exp-rat`, `radicals`, `rational-expr` (LCD) | G11 p. 30 (L9) |
| 4 | `g9-ratio-rate` | Ratio, rate, direct and inverse proportion | 1.4 (p. 15) | `euc-proportion`, `euc-similar`, `hyperbola`, `lines` (gradient as rate) | CAPS FET p. 15; G12 ch. 8 §8.2 |
| 5 | `g9-finance` | Discount, profit, hire purchase, simple and compound interest, exchange rates, commission | 1.5 (p. 17) | `growth-decay`, `nominal-effective`, foreign exchange (L5) | G10a p. 35; G10b pp. 98, 520 |
| 6 | `g9-integers` | Integers and sign rules (incl. $-x^2$ vs $(-x)^2$) | 2 (p. 23) | `linear-eq`, `poly-mult`, `exp-int`, `quad-formula`, `transform`, `inclination` (replaces the f-signs card's `uses`) | G9 pp. 25–26; G10a pp. 24–27 |
| 7 | `g9-fractions` | Common fractions: four operations, LCD, squares and roots of fractions | 3 (p. 33) | `rational-expr`, `linear-eq`, `seq-geometric`, `hyperbola`, `basic-identities`, `first-principles`, `power-rule` | G10a pp. 24–27; DBE Diagnostic Report 2024 |
| 8 | `g9-exponents` | Integer exponents and their laws, scientific notation, simple exponential equations | 5 (p. 55); 17.4 | `exp-int`, `exp-solve` | G10b p. 98; G9 pp. 56, 58 |
| 9 | `g9-patterns` | Numeric and geometric patterns: constant difference, constant ratio, the general rule | 6 (p. 63) | `seq-linear`, `seq-quadratic`, `seq-geometric` | G10b p. 130; G11 p. 132 |
| 10 | `g9-functions-tables` | Functions and relationships: input–output, tables, formulae, substitution | 7 (p. 73); 15 (p. 189) | `func-eval`, `basic-graphs`, `domain` | G9 p. 75; G12 p. 84 |
| 11 | `g9-expand` | Expanding: monomial × polynomial, product of two binomials, squares of binomials; order of operations | 8 (p. 85) | `poly-mult` | G9 pp. 89, 93, 203 |
| 12 | `g9-factorise` | Factorising: common factor, $x^2+bx+c$, difference of two squares | 16.1–16.4 (p. 199) | `factoring`, `quad-factor` | G10b p. 22; G12 p. 232 |
| 13 | `g9-alg-fractions` | Simplifying algebraic fractions by factorising | 16.5 | `rational-expr`, `first-principles` | G9 pp. 200, 207, 209 |
| 14 | `g9-equations` | Linear equations (brackets, fractions, from words); additive and multiplicative inverses | 9 (p. 105); 17.1, 17.5–17.6 (p. 211) | `linear-eq`, `literal`, `linear-ineq` | G10b p. 156; G9 pp. 106, 213 |
| 15 | `g9-zero-product` | Product of factors = 0 | 17.2–17.3 | `quad-factor`, `general-solution`, `zeros` | G9 pp. 214–216 |
| 16 | `g9-linear-graphs` | Plotting points; linear graphs: intercepts, gradient $m=\frac{y_2-y_1}{x_2-x_1}$, $y=mx+c$ | 15 (p. 189); 18 (p. 223) | `lines`, `basic-graphs`, `avg-gradient`, `midpoint-distance` (gradient), `systems` (graphical) | G10b pp. 172, 296; G9 pp. 223, 236 |
| 17 | `g9-angles-lines` | Angle relationships; parallel lines and a transversal | 12 (p. 153) | `euc-revision` (part i), `euc-proof-chains`, `trig-3d` (elevation and depression) | G9 p. 156; G10b p. 398 |
| 18 | `g9-triangles` | Triangle facts: angle sum, exterior angle, isosceles, equilateral | 11.1–11.2 (p. 135) | `euc-revision` (part ii), `euc-cyclic` (angle at the centre, M13) | G10b p. 388 |
| 19 | `g9-quadrilaterals` | Properties of quadrilaterals, incl. diagonals | 11.3 | `euc-revision` (part iii), `collinear-proof`, `ageo-riders` | G10b p. 440; G11 p. 156; G9 p. 142 |
| 20 | `g9-congruence` | Conditions for congruent triangles | 11.4 | `euc-revision` (parts ii–iii, midpoint theorem), `euc-chords` | G12 p. 403 |
| 21 | `g9-similarity` | Similar triangles and polygons: equal angles, sides in proportion | 11.5 | **`right-tri`**, `special-angles`, `euc-proportion`, `euc-similar` | CAPS FET pp. 23, 48; G10b p. 230; G12 ch. 8 |
| 22 | `g9-pythagoras` | Theorem of Pythagoras and its converse; surd answers; triples | 13 (p. 163) | `midpoint-distance`, `circles`, `right-tri`, `reduction`, `euc-chords`, `euc-tan-chord`, `tangents-circle`, `trig-2d`, `trig-3d`, `euc-similar`, `euc-mixed` (the current card's `uses`), plus the P10 measurement node | G9 pp. 163, 171; G10b pp. 260, 632; G11 p. 348; CAPS SP p. 138 |
| 23 | `g9-area-perimeter` | Area and perimeter of 2D shapes | 14 (p. 173) | `area-rule`, `midpoint-distance` (area KP), `euc-proportion`, `optimisation` | G9 pp. 174, 178 |
| 24 | `g9-surface-volume` | Surface area, volume and capacity of prisms and cylinders; nets | 19 (p. 247); 21 (p. 275) | P10 measurement node, `optimisation`, `trig-3d` | G10b p. 632; G9 p. 254 |
| 25 | `g9-transformations` | Transformations on the coordinate plane (incl. reflection in $y=x$); enlargement and scale factor | 20 (p. 257) | `transform`, `inverse`, `euc-similar` | G9 pp. 258, 267; G12 p. 84 |
| 26 | `g9-data-summary` | Collecting and organising data (incl. grouped data); mean, median, mode, range; outliers | 22 (p. 293); 24.4 | `five-number`, P10 grouped-data node, `variance-sd` | G10b p. 560; G9 p. 307 |
| 27 | `g9-data-graphs` | Histograms, scatter plots and correlation; choosing and reading graphs | 23 (p. 303); 24.1–24.3 (p. 319) | `histograms`, `scatter-ls`, `correlation` | G12 p. 441 |
| 28 | `g9-probability` | Relative frequency; compound events; two-way tables and tree diagrams | 25 (p. 331) | `venn`, `dep-indep`, `trees-tables`, relative frequency (L5) | G10b p. 682 |

**Count:** 28 nodes (the CAPS-only draft had 24). What changed: `g9-real-numbers` became `g9-number-systems`; `g9-percent-interest` became `g9-finance` (G9 1.5 includes exchange rates); new `g9-prime-factors` (G11 p. 30), `g9-zero-product` (split from equations, because G9 gives it its own sections and four misconceptions), `g9-quadrilaterals` (split from triangles, because analytical geometry needs quadrilaterals but not triangle facts) and `g9-data-graphs` (split from data, matching G9's chapters 22–24); `g8-integers`, `g8-angles-lines` and `g8-pythagoras` were renamed `g9-` because G9 reteaches each as a full chapter.

**Not nodes:** constructions (G9 ch. 10, not used in Grade 10–12 except as proof sketches), column methods and long division (1.2), Platonic solids and Euler's formula (21.3–21.4), and bar, pie and broken-line graphs (23.1, 23.3–23.4).

**Prerequisites among them** (graph only): integers → fractions → decimals and rounding; prime factors → fractions, exponents; fractions → ratio → finance; number systems → exponents, Pythagoras; expand → factorise → algebraic fractions; equations → zero-product; functions and tables, equations → linear graphs; angles → triangles → quadrilaterals; triangles → congruence → similarity; ratio, transformations → similarity; area → Pythagoras (G9 states the theorem as an area fact about squares on the sides, p. 163), surface and volume; data summary → data graphs; fractions → probability. Five of the nodes replace or absorb the existing Key idea cards (Pythagoras, fractions, signs, area, ratio), whose `uses` lists already hold these edges.

## 8. Questions for Kaelo

**D1. How do Grade 9 edges get stored?** (H8)
- (a) As ordinary `pre`, after changing the course projection so that off-course prerequisites stay visible but never lock. This is the simplest model, but it touches locking everywhere.
- (b) As an expanded Key idea layer: nodes outside `pre`, with edges in a `below` list, like `foundations.js` `uses`. It never relocks, but stays a separate system.
- (c) A hybrid: one graph, with an edge kind (`pre` vs `supports`). Locking reads only `pre`; FIRe credit, shore-ups and gap tracing read both. *Recommended.* It also matches the guides' advice to revise a prerequisite at the moment it is needed rather than gate on it (section 2).

**D2. How should a failure travel downwards?** (H2, H4)
- (a) Keep FIRe up-only, and add a trace-down rule: after repeated misses, shore up the KP's *real* support, even when it is below the course. *Recommended.*
- (b) Add small downward FIRe penalties to prerequisites.
- (c) Leave it to the Key idea probe only.

**D3. Should exam-style misses count as gap evidence?** (H1)
- (a) Yes, all of them.
- (b) Only past-paper parts tagged with an exam-coverage type that names the gap. *Recommended.* G10a p. 23 supports this: what matters in a diagnostic is "the type of mistakes", not the mark.
- (c) No, keep exams pure assessment.

**D4. When an existing node is already Grade 9 content** (`linear-eq`, `exp-int`, basic factorising), should it be **tagged Grade 9** in place, or **split** into a Grade 9 node and a Grade 10 node? Section 7.2 now drafts the split, because G10b revises each of these from Grade 9 as a distinct step (pp. 22, 98, 156, 296), but tagging in place is still possible.

**D5. Should the Grade 10–12 edge fixes (P1–P18) ship before the Grade 9 layer?** Each one that adds a prerequisite needs a "never relock mastered topics" guard.

**D6. Answered.** The revision advice is in the **Grade 12 guide**, Polynomials chapter notes, p. 232: "Be careful of spending too much time on revision. Learners should be familiar with these factorisation methods from Grade 10 and 11." The guides do not change the order in section 4 (all match CAPS). The Grade 9 guide changed the node list from 24 to 28 (section 7.2).

**D7 (new). Siyavula guides as a source.** Four of the five guides are Siyavula *Everything Maths* teacher guides. Under Togi's rules Siyavula is for ideas and structure only, so this audit used them only to check order, dependencies and misconceptions; no wording or question goes into the app. Is that the right use, or should the Siyavula-based findings (H7's §5.2 evidence, M15, M16, L10) be held until a DBE source confirms them? CAPS already confirms H7.

**D8 (new). Grade tags for `exp-rat` and `radicals`.** G10b says the rational exponent law "is only introduced in grade 11" (p. 98, with an optional preview on p. 104), and surds are G11 chapter 1. The appendix now tags both Grade 11. Confirm, since this decides whether a Grade 10 learner ever sees them in a review.

**D9 (new). A Grade 10 number-basics node (P15).** Add *Real numbers, surds and rounding* as a Grade 10 node, or leave rational/irrational and rounding to the Grade 9 nodes (`g9-number-systems`, `g9-decimals-rounding`) only?

## 9. Status after TOG-53 (10 December 2026)

Kaelo answered D1–D3, D5 and the defaults (D4, D6–D9) on 10 December 2026; the decisions are recorded in [just-in-time-prerequisites.md](just-in-time-prerequisites.md#decision-record-10-december-2026-tog-53). Built on branch `tog53-grade9-graph`:

| Fix | Status |
|---|---|
| P1–P8, P12 (and L2–L4) | Built as a guarded `PRE_FIXES` migration in `catalog.js`. Each added `pre` is listed in the topic's `preNew`, and `Mastery.lockingPre` drops it for any topic the learner has already started, so no started or mastered topic is relocked. **One change from the table:** P8's `inverse` → `basic-graphs` is a *support* link, because `inverse` comes before the graphs unit in the Algebra & trig course, so a `pre` would put it out of order. |
| P3 (H7) | Built: `special-angles` now needs `right-tri`, and `right-tri` is the trig root. A learner who has not started `special-angles` now sees it unlock after `right-tri`; anyone who started it keeps it open. |
| P9 (M10) | Not split (Kaelo's default: link, don't split). The circle-theorem KPs point at `euc-revision`, and `euc-revision` has support links (topic and KP level) to `g9-angles-lines`, `g9-triangles`, `g9-congruence` and `g9-quadrilaterals`. |
| P10, P15 (M11, M12, M15) | Built as hidden Grade 10 nodes `g10-measurement`, `g10-central-tendency` and `g10-real-numbers`. They sit beside the 28 Grade 9 nodes and are joined to the course by support links, not new course topics. |
| P11 (M13) | Built. The distance and P(x;y) KPs → `g9-pythagoras`, coordinate area → `g9-area-perimeter`, angle at the centre → `euc-revision`. |
| P13 (M1) | Built. Every node has a grade (`public/graph-links.js`). `exp-rat` and `radicals` are Grade 11 (D8). |
| P14 (H1–H4) | Built. See section 9.1. |
| P16, P17 (M16, L9, L10) | Built as support links: `special-angles` → `radicals`, `exp-solve` → `g9-prime-factors`, `variance-sd` → `seq-arithmetic`. |
| P18 (M12) | Built. `five-number` is renamed *Five-number summary and box plots*; the ogive KP is tagged Grade 11. |
| H8 | Built. `pre` is projected to the course's members in every course; a `pre` outside the course becomes a support link, so tracing still follows it. |
| L6 | **Deferred.** The coarse bank-skill mappings in `caps.js` `SKILL_TOPIC` are unchanged. They need a pass over the question banks, which is outside the graph. |

### 9.1 The Pythagoras reproduction, before and after

These are the same four scenarios as section 6, run with the real engine (`applyAnswer` followed by `noteAnswer`) on `main` and on the branch. The learner has mastered the circle-geometry, analytical-geometry and trig topics. The threshold is 3.

| Scenario | `main` | TOG-53 |
|---|---|---|
| A: three past-paper misses on parts tagged Pythagoras (chord, distance, tangent) | score 0, no Key idea | score 6 from 3 questions, Pythagoras probe |
| B: practice misses on `euc-chords` whose steps say "(Pythagoras)" | score 4 from 2 questions, probe | unchanged: score 4 from 2 questions, probe |
| C: four misses on the distance KP, steps don't name Pythagoras | score 2.4 after 4 misses; `lines` shore-up queued; no probe | probe after the 2nd miss (score 4, via the KP's Pythagoras key prerequisite). It stays the active Key idea while the `lines` shore-up is open, because `lines` does not support Pythagoras |
| D: six misses alternating with six right answers on `trig-3d` over three weeks | score 0 (right answers cancel it) | score 4.4 from 6 questions. The probe waits while the `trig-2d` shore-up is open, because `trig-2d` is `trig-3d`'s key prerequisite and itself supports Pythagoras (cause 3 keeps only *related* holds). Once that shore-up clears, the next answer fires the probe |
| D2: four misses on the distance KP alternating with four right answers on the midpoint KP | score 0 | score 9, probe (a right answer on another skill no longer wipes the evidence) |

A caveat on D: `trig-3d`'s generated steps don't write "Pythagoras". The evidence comes from the 0.4 support link `trig-3d` → `g9-pythagoras` (3D problems usually need a side from Pythagoras). So it is a judgement on the edge weight, not a tag.

### 9.2 Past-paper tags

`scripts/tag-prereqs.js` is an offline, rule-based pass over the past-paper parts and their memos. No model runs, at build time or at runtime. It writes `data/nsc/taxonomy/prereq-tags.json`, which tags 235 parts with the Key-idea nodes they rely on and records a reason for each. The rules were reviewed by reading the matches and fixing the rules, so the override list is empty. Rules that matched too much were narrowed: "ratio" in "trig ratio", and an identity's "RHS" read as the congruence case. `node scripts/tag-prereqs.js --check` fails if the file is stale, and a test runs it. Quiz, past-paper, exam and mock misses count only for parts tagged with the node (D3). Exam questions (November 2022 onwards) are never added to practice.

## 10. TOG-54 follow-up (11 December 2026): the section 5g check, made repeatable

Section 5g's hand check is now a script: `npm run audit:graph` writes [minimal-support-report.md](minimal-support-report.md), and `npm test` fails on a cycle or a dangling id. On main at 41e2fe9 it found:

- no hard errors;
- 0 Grade 12 topics without lower-grade support;
- 10 Grade 10–11 topics that no Grade 12 topic reaches;
- 2 grade-order cases (the intended M16 and L10 support links);
- 82 redundant links (8 prerequisite, 74 support);
- 11 of 259 past-paper tags pointing outside their part's topics.

No graph links were changed. The open questions are J1–J3 in [skills-layer.md](skills-layer.md) section 6. The papers in section 3.3 led to two builds: the minimal-support audit, and the exam-skills (competency) layer described in the same note.

## 11. Decisions (11 December 2026, TOG-54)

Kaelo decided the graph questions raised by the minimal-support audit. Full record, evidence and per-part table: [skills-layer.md](skills-layer.md) section 7.

- **J1, yes:** 20 support links (never lock) so that the 10 unreached Grade 10–11 topics feed Grade 12 work. Examples: `zeros` → `quad-formula`, annuities → `nominal-effective`, `graph-intersections` → `simultaneous-nonlinear`, `count-prob` → `trees-tables`. Unreached nodes: 10 → 0.
- **J2, no:** the 8 redundant prerequisite links stay, because removing any of them could open a topic early in a course that drops the middle topic. The audit lists them as accepted and fails on any new one.
- **J3, fix:** of the 11 out-of-closure tags, 9 were correct and got justified support links (`midpoint-distance` → `g9-quadrilaterals`, `g9-transformations`; `func-eval` → `g9-linear-graphs`; `trig-3d` → `g9-quadrilaterals`; `euc-revision` → `g9-ratio-rate`). 2 were wrong and were removed (2016 P2 9.4, 2022 P2 8.2.1). Tags outside: 11 → 0.

J4–J6 concern the exam-skills layer.

## Appendix: the Grade 10–12 graph as exported

Exported from a freshly seeded database (`catalog.learner(db, 'gr12-caps')`), 94 topics in course order. The "CAPS grade" column is this audit's proposed tag (P13), from CAPS FET pp. 12–50, checked against the guides' chapter placement (two tags changed in this pass: `exp-rat` and `radicals`): "9→10" means Grade 9 content revised in Grade 10.

| # | Topic id | Name | Course unit | Home unit (source) | CAPS grade (proposed tag) | `pre` in the course | Topic key prereq | Foundation links (`uses`, weight) |
|---|---|---|---|---|---|---|---|---|
| 1 | `exp-int` | Integer exponents | c0 | A (builtin) | 9→10 | — (root) | — | — |
| 2 | `exp-rat` | Rational exponents | c0 | A (builtin) | 11 (may preview in 10; G10b pp. 98, 104) | `exp-int` | exp-int | — |
| 3 | `exp-solve` | Exponential equations and common powers | c0 | c0 (caps) | 10 | `exp-int` | exp-int | — |
| 4 | `exp-rat-eq` | Equations with rational exponents | c0 | c0 (caps) | 11 | `exp-rat` | exp-rat | — |
| 5 | `radicals` | Simplifying & rationalizing radicals | c0 | A (builtin) | 11 (G11 ch. 1) | `exp-rat` | exp-rat | — |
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

