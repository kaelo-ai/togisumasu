# 08 · PhD paper plan: eight publishable papers

*Field: AI, ML or applied data science, in EdTech. Target: 8 published papers over a 3–4 year PhD. Built on the existing PhD notes ([docs/research/README.md](../research/README.md), [phd-kg-aware-ai-explanations.md](../research/phd-kg-aware-ai-explanations.md), [just-in-time-prerequisites.md](../research/just-in-time-prerequisites.md) evaluation plan, [skills-misconceptions-exam-evidence.md](../research/skills-misconceptions-exam-evidence.md) open questions) and on what Togi has already built. This is a plan to discuss with a supervisor, not a commitment; venue fit and deadlines must be checked against each year's call.*

## 0. The thesis in one sentence

**Graph-grounded learner modelling and AI feedback for exam preparation in low-resource African settings:** a curriculum knowledge graph with two kinds of link, examiner-derived skills and misconceptions, and spaced-review scheduling can (a) locate learners' real gaps, including below-curriculum ones, (b) schedule review efficiently, and (c) ground AI explanations so they help rather than harm — on cheap phones, offline.

The umbrella research question from the notes stays central: *does an AI explanation that knows where a learner sits in a knowledge graph help them learn and remember more?*

## 1. Assets that make these papers possible

| Asset | Status |
|---|---|
| A hand-audited CAPS Maths graph, Grade 9–12, `pre` + weighted support links, grades, KPs, key prerequisites, with a dated decision log | Built (Togi) |
| 28 NSC papers + memos (2012–2025), 824 parts checked against memos; Key-idea tags (233 parts) and exam-skill tags (748 parts) with reasons | Built |
| 136 bank skills with 2016–2025 examiner notes; Patlisiso's 909 examiner-reported failed-skill rows and 5,896 examiner comments across three subjects | Built (needs manual check of 2016–2024 mapping) |
| Deterministic engine (FSRS-6, FIRe, trace-down, competencies) with constants in one place | Built |
| FSRS revlog with implicit rows; AI-explanation log | Built (very few learners so far) |
| Real learners at scale, consent, randomisation infrastructure | **Dipalo must build** |

## 2. The eight papers

### Paper 1 — Trace-down: locating below-curriculum prerequisite gaps from sparse evidence
- **Working title:** *Tracing Down: Diagnosing Hidden Prerequisite Gaps with a Two-Link Curriculum Knowledge Graph*
- **RQ:** Can a miss on an advanced item be attributed to the lower-grade idea it really relies on, using a graph with locking (`pre`) and non-locking weighted (support) links plus offline item tags? Does a probe-then-card intervention improve success on the triggering KP versus in-graph shore-up?
- **Contribution:** the two-link model with a no-relock guarantee; the trace-down evidence rule (A8) and a probabilistic version (B1); the Pythagoras failure analysis as a case (four causes, reproduced with the real engine).
- **Method:** (i) simulation with the real engine (as in audit §9.1) across synthetic learners with planted gaps → precision/recall of gap detection and time-to-detection; (ii) field study: within-learner randomisation by Key idea, arms A (shore-up only), B (probe → card → return), C (card without probe) from the JIT evaluation plan.
- **Data:** `jit_events` log (learner, node, origin, evidence type, score, probe and card results, origin KP solved on return and 7 days later); revlog.
- **Evaluation:** detection precision/recall on simulated gaps; success on the origin KP on return and at +7 days; engagement (session continuation); false-alarm rate (probe both right).
- **Venues:** EDM (full or short), AIED, or LAK; journal extension in JEDM or IEEE TLT.
- **Dependencies:** none for the simulation half (can start now); field half needs Dipalo cohorts.

### Paper 2 — Graph-aware, misconception-grounded AI explanations (the flagship RCT)
- **Working title:** *Does Knowing Where the Learner Is Help? A Randomised Trial of Knowledge-Graph-Aware, Examiner-Grounded AI Explanations*
- **RQ:** Does an explanation grounded in the learner's graph state (topic, nearby prerequisite mastery) and in examiner-reported misconceptions improve near transfer and delayed retention compared with a generic AI explanation and the worked solution alone? (RQ1 + RQ2 of the notes.)
- **Contribution:** first RCT in a CAPS/African context comparing explanation designs, with retention measured through spaced review rather than immediate correctness; a false-diagnosis measure for over-grounding.
- **Method:** per-learner randomisation; factorial arms (a) worked solution only, (b) generic AI, (c) graph-aware, (d) graph-aware + misconceptions. Pre-registered. Explanation-quality ratings by teachers with a rubric (Maurya et al. 2025), LLM grader validated against them.
- **Data:** every explanation with prompt variant, context included (prerequisites, misconceptions), learner answer, time on explanation, next attempt on the same skill, next spaced review result, "did this help?".
- **Evaluation:** next-similar-item correctness; next review pass (retention); repairs needed; diagnosis match; false-diagnosis rate; engagement (opens/reads). Benchmarks: Kraft (2020); power: Lortie-Forgues & Inglis (2019).
- **Venues:** AIED or L@S (conference); Computers & Education or IJAIED (journal). Explanation-quality analysis could go to the BEA workshop (ACL).
- **Dependencies:** ethics + consent; subscriber AI explanations live in Dipalo (`09` §5); enough learners (power analysis first).
- **Note:** subscriber-only AI means the trial population is subscribers. Consider giving all trial participants access (with consent) to avoid selection bias — discuss with ethics committee and Kaelo.

### Paper 3 — Implicit repetition on a prerequisite graph: fitting FIRe with FSRS
- **Working title:** *Learning How Much Practice Transfers: Fitting Fractional Implicit Repetition on a Curriculum Graph with FSRS*
- **RQ:** Does modelling implicit (FIRe) reviews as partial reviews improve recall prediction (log loss, RMSE) over FSRS on direct reviews only, and can the credit/penalty shares and edge weights be learnt from revlogs?
- **Contribution:** Graph-FSRS (B2): a scheduler that learns implicit review strength; an open revlog format with implicit rows; a benchmark on maths topics rather than flashcards.
- **Method:** offline evaluation on Dipalo revlogs (and Togi's), time-split; baselines: FSRS defaults, fitted FSRS, half-life regression (Settles & Meeder 2016), the old ladder; ablations of FIRe shares. Thresholds from fsrs-design: ≥ 1,000 pooled reviews for benchmarking, several thousand for a fitted set.
- **Evaluation:** log loss, RMSE (binned), calibration; simulated review workload vs retention at 0.85.
- **Venues:** EDM or L@S; a KDD/ML-venue workshop on education if the method is strong (check annual calls).
- **Dependencies:** revlog from day one (`§3`); several thousand pooled reviews.

### Paper 4 — Auditing LLM-era curriculum knowledge graphs: minimal support and structural checks
- **Working title:** *Minimal Support: A Deterministic Audit for Curriculum Knowledge Graphs Built with Experts and LLMs*
- **RQ:** Can a small set of graph checks (minimal support, unreached nodes, redundant links, grade-order, tags outside closure) find real curriculum-graph errors, and how do they compare on expert-built vs LLM-drafted graphs?
- **Contribution:** generalised audit (B4) and an open tool; a case study (Togi: 10 unreached topics, 11 off-target tags, 8 redundant prerequisites, all resolved with documented decisions); an LLM-draft → audit → human-approve pipeline consistent with "no LLM at runtime".
- **Method:** apply to Togi's graph history (before/after J1–J6), to Dipalo's science graphs, and to an LLM-drafted graph from the same CAPS documents; expert adjudication of flagged items.
- **Evaluation:** precision of flags (share judged real errors by teachers); time saved; error types.
- **Venues:** EDM or AIED (short/demo), IEEE TLT (journal), or a knowledge-graph/semantic-web education workshop.
- **Dependencies:** can start now (Togi graph + git history). Strong early paper.

### Paper 5 — From examiner reports to a validated skill model
- **Working title:** *Ten Years of Examiner Evidence: Mining South African NSC Diagnostic Reports into a Validated Q-Matrix of Skills and Misconceptions*
- **RQ:** Can national examiner reports be turned into an item × skill Q-matrix and a misconception taxonomy, and does learner response data validate it?
- **Contribution:** the corpus (909 failed-skill rows, 5,896 comments, three subjects, 2016–2025) and a mapping method; empirical Q-matrix validation (de la Torre & Chiu 2016; LFA, Cen et al. 2006) (B5); the "assume from the diagram", "missing reasons" and notation findings as cross-topic competencies.
- **Method:** (i) descriptive/trend analysis + inter-rater reliability of the coding (fix the keyword-based 2016–2024 mapping with a second coder); (ii) once data exists, Q-matrix refinement and model fit (DINA/additive models or AFM).
- **Venues:** JEDM or EDM; *South African Journal of Education* or *Pythagoras* (AMESA) for the education-policy angle; Computers & Education for the combined paper.
- **Dependencies:** descriptive half can start now; validation needs responses.

### Paper 6 — Do exam-skill (competency) signals improve exam-format transfer?
- **Working title:** *Beyond Topics: Competency-Steered Review for Exam-Format Transfer in High-Stakes Mathematics*
- **RQ:** Does steering review towards weak cross-topic exam skills (proof reasons, graph reading, notation, multi-step) improve later performance on exam-style items, compared with topic-only review? Can the steering policy be learnt (B6)? Includes RQ3 (exam misses feeding the scheduler).
- **Contribution:** a two-layer (knowledge + competency) learner model in production; a randomised comparison; a bandit policy for part selection.
- **Method:** per-learner or within-learner-by-skill randomisation (steer vs no steer; exam-feeds-scheduler vs report-only); later mock exams as outcome; fit J5 thresholds from data.
- **Evaluation:** mock-exam score on affected skills/topics; time to re-secure; extra review load; engagement.
- **Venues:** AIED, ITS, LAK; journal: IJAIED or IEEE TLT.
- **Dependencies:** mock exams and competency logging in Dipalo; enough learners per skill.

### Paper 7 — Knowledge tracing for small, graph-structured, offline-first data
- **Working title:** *When Is the Graph Enough? Graph-Prior Knowledge Tracing for Cold-Start Exam Preparation*
- **RQ:** With few learners per item, do simple models with graph priors (BKT/logistic regression propagated along `pre` + support) match or beat deep KT (DKT, AKT) and graph KT (GKT, GIKT)? When does a GNN start to pay off?
- **Contribution:** a learning-curve study over data size on a real curriculum graph (B7); open data in pyKT format if consent allows; practical guidance for low-data African platforms (following Gervet et al. 2020 and Patlisiso's reading list).
- **Method:** pyKT benchmark; subsample learners/interactions to trace crossover; compare on next-answer prediction and on downstream scheduling decisions.
- **Venues:** EDM or JEDM; an ML-venue workshop on education; L@S.
- **Dependencies:** logs in pyKT-compatible form from day one; grows naturally with Dipalo.

### Paper 8 — World-class learning on low-end phones: offline-first design, data cost and equity
- **Working title:** *Learning Science Within a 100 MB Budget: Offline-First Delivery, Engagement and Equity of an Adaptive STEM App in South Africa*
- **RQ:** How do device class, connectivity and data cost shape engagement, review adherence and learning in an offline-first adaptive app; do the gains reach no-fee (quintile 1–3) learners? (RQ4 context, plus the applied-data-science angle.)
- **Contribution:** an analysis of learning-analytics logs joined with device/connectivity telemetry; design principles for offline sync of learner models (B9); mixed methods (learner think-alouds, teacher interviews) on trust and use of AI explanations, including multilingual learners.
- **Method:** observational analytics (survival analysis of streaks/sessions, mixed models by quintile/device), the learner survey Patlisiso recommended (300–500 learners across quintiles), qualitative interviews; quasi-experimental comparisons where schools adopt.
- **Venues:** L@S, LAK, ACM COMPASS, or the ICTD conference; journal: Computers & Education or BJET.
- **Dependencies:** device/connectivity telemetry (privacy-safe) and school partnerships.

## 3. Order and dependencies

```mermaid
gantt
  title Indicative PhD paper timeline (adjust to supervisor and ethics)
  dateFormat YYYY-MM
  section Year 1 (no learners needed)
  P4 Minimal-support audit         :p4, 2027-02, 6M
  P5a Examiner-report corpus       :p5, 2027-03, 8M
  P1a Trace-down simulation        :p1, 2027-06, 6M
  Systematic literature review (thesis chapter) :lr, 2027-02, 10M
  section Year 2 (Dipalo pilots)
  P7 Small-data KT                 :p7, 2028-01, 8M
  P3 Graph-FSRS                    :p3, 2028-03, 9M
  P1b Trace-down field study       :p1b, 2028-04, 8M
  section Year 2–3 (trials)
  P2 Graph-aware AI explanations RCT :p2, 2028-06, 12M
  P6 Competency steering           :p6, 2028-09, 10M
  section Year 3–4
  P5b Q-matrix validation          :p5b, 2029-03, 6M
  P8 Offline equity & engagement   :p8, 2029-01, 12M
```

- **Start now (Togi data and repo history only):** P4, P5 (descriptive), P1 (simulation). These need no ethics clearance for learner data.
- **Need Dipalo logs but not randomisation:** P3, P7, P8 (observational).
- **Need randomisation + ethics:** P1 (field), P2, P6.
- A **systematic literature review** (mastery learning, knowledge spaces/tracing, feedback, LLM tutors, SA maths education) is a natural thesis chapter and could be a ninth, spare paper (e.g. in *Computers & Education* or *Review of Educational Research* — ambitious).

## 4. Ethics (from the notes; confirm with the university)

- **Minors:** most Grade 12 learners are 17–18; Dipalo will reach younger learners. Needs university ethics clearance, parent/guardian consent, learner assent, and usually DBE and provincial approval for public schools. Approvals take months — apply in Year 1.
- **POPIA:** children's personal information is a special category (ss. 34–35). Minimise collection; pseudonymise learner ids in analysis data; secure storage with a retention limit; record a processing purpose.
- **AI-specific:** no names or contact details to the LLM provider; label AI content; the memo stays the source of truth; monitor and let learners flag wrong explanations; consider UNICEF's *Policy guidance on AI for children*.
- **Fairness:** A/B tests must not withhold something known to help; control at least as good as current practice; give the better condition to everyone afterwards. The freemium gate (AI for subscribers) interacts with this — design trials so that consented participants get the conditions regardless of payment.
- **Language:** check explanation quality in the learner's language before trials (LLM maths reasoning is weaker in many African languages; Adelani et al. 2024).
- The Togi repo is **public**: keep personal data, unpublished results, supervisor feedback and draft chapters out of it.

## 5. Instrumentation Dipalo must build from day one

Without this, papers 1–3 and 5–8 cannot happen. Log locally on the device (append-only), sync when online, and store server-side keyed by a pseudonymous learner id.

| Log / table | Fields (minimum) | Papers |
|---|---|---|
| **Answer events** | learner, item id (and past-paper part id), topic, KP, mode (lesson/review/repair/shore/mixed/quiz/mock/potd/probe/card), given answer, correct, hints used, time to answer, timestamp (UTC), app version, offline flag | all |
| **Revlog (FSRS form)** | topic, rating, state, elapsed days, scheduled days, direct vs implicit + weight + source edge, card before/after | P3, P7 |
| **Trace / JIT events** | evidence rows (target, kind, score), probe start/result, card shown, checks result, return-to-origin result, origin KP solved on return and +7 d, cooldowns | P1 |
| **Competency events** | skill evidence per answer, strength before/after, steering decisions (which part, why) | P6 |
| **AI explanation events** | request context (topic, prerequisites + states, misconceptions included), prompt/template version, model id, response hash/text, validation result, latency, tokens, time viewing, "did this help?", flag, next attempt | P2 |
| **Experiment assignment** | experiment id, arm, unit (learner or learner×node), assignment time, exposure events | P1, P2, P6 |
| **Mock exam attempts** | paper, per-part marks, time per part, blanks, memo-judged parts | P5, P6 |
| **Session/engagement** | session start/end, items, XP, streak, goal, "All caught up" stops, churn signals | P2, P8 |
| **Device/connectivity** (consented, coarse) | device class (RAM bucket, Android version), storage free bucket, online/offline durations, sync size, data used by the app | P8 |
| **Graph/content versions** | graph version hash, tag-file versions, item versions — every event references them | all (reproducibility) |
| **Consent/assent records** | consent version, guardian consent, research opt-in, withdrawal | ethics |

Export formats: revlog compatible with Open Spaced Repetition tools; interactions compatible with **pyKT**; analysis exports with salted ids only.
