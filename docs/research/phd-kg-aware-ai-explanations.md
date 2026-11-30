# PhD idea: evaluating knowledge-graph-aware AI explanations

*Started 29 Nov 2026, after Togisumasu's graph-aware "Explain my mistake" shipped (PR #33). Updated 30 Nov 2026 with two new interventions and a link to the full reading list.*

See [README.md](README.md) for the overall PhD framing (Togi to Dipalo), the 3-4 year arc and ethics notes, and [reading-list.md](reading-list.md) for the verified literature.

## Research question
Does an AI explanation that knows where a learner sits in a prerequisite knowledge graph (course, topic, up to 3 earlier topics with mastered or weak status, and recent performance) improve learning more than a generic AI explanation, or the worked solution alone?

Two follow-on questions use features being added to Togi:
- **Misconception-informed feedback:** does grounding the explanation in examiner-reported misconceptions for the skill sharpen diagnosis and improve learning?
- **Exam-driven review scheduling:** does feeding mock-exam misses back into mastery and reviews improve later exam performance?

## Possible study design
- **A/B test inside the app.** Each "Explain my mistake" request randomly gets the generic prompt or the graph-aware prompt, and the app logs which one was used.
- **Optional third arm:** the worked solution only, with no AI.
- **Unit of analysis:** the learner and topic, with randomisation per learner to avoid contamination.

## Intervention 2: examiner-misconception-informed feedback
Togi's 136 skills carry evidence from the NSC Diagnostic Reports (2016-2025): the misconceptions that chief markers reported, with examples. These can be passed to the tutor for the skill(s) the question is tagged with.

- **Hypothesis:** with the examiner-reported misconceptions for the skill in context, the tutor names the learner's actual error more often (diagnosis accuracy). Learners then do better on the next similar item and the next spaced review.
- **Arms (factorial with the graph-aware arm):** (a) generic, (b) graph-aware, (c) graph-aware plus examiner misconceptions. Arm (c) against (b) isolates the misconception effect.
- **Extra measures:**
  - **Diagnosis match:** does the tutor's named error match a reported misconception, and does it match the learner's actual answer? Rated by a teacher on a sample.
  - **Misconception recurrence:** on later items tagged with the same skill, does the learner make the same error again?
  - **False-diagnosis rate:** how often does the tutor force-fit a listed misconception that doesn't explain the learner's answer? This is a risk of over-grounding.
- **Why it's interesting:** it links a national, system-level data source (examiner reports) to learner-level feedback. That loop is rarely studied, and it's specific to the South African context. Theory: Brown & Burton (1978), Smith, diSessa & Roschelle (1994), and Wang et al. (2024) on diagnosing first.
- **Follow-up design idea:** turn the reported misconceptions into incorrect worked examples to compare and explain (Booth et al. 2013; Adams et al. 2014).

## Intervention 3: exam-driven review scheduling
At the moment, mock-exam results only appear in the exam report. The planned change is for a missed exam question to trigger a repair or bring forward a review on the topics its skills map to.

- **Hypothesis:** learners whose exam misses feed back into the scheduler score better on later exam-style items for those topics than learners whose misses are only reported.
- **Design:**
  - Randomise per learner to "exam feeds scheduler" or "report only".
  - Alternatively, randomise per topic within a learner: half of the missed topics are fed back and half aren't, so each learner is their own control. That gives a lot more power with few learners, but beware spill-over through FIRe, where reviewing one topic gives credit to related ones.
- **Measures:**
  - The next mock exam's score on the affected topics.
  - The time from an exam miss until the topic is secure again.
  - The extra review load per learner, as a cost measure.
  - Whether learners keep doing their daily sessions (engagement).
- **Theory:** retrieval practice and spacing (Roediger & Karpicke 2006; Cepeda et al. 2008), and review scheduling as an optimisation problem (Tabibian et al. 2019; Settles & Meeder 2016).

## What to measure
- **Near transfer:** is the next similar question correct?
- **Retention:** does the learner pass the topic's next spaced review?
- **Efficiency:** how many repairs or shore-ups are needed, and how quickly the topic is mastered.
- **Perceived usefulness:** a one-tap "did this help?" after each explanation.
- **Explanation quality:** a teacher or AI grader rates a sample for a correct diagnosis, agreement with the memo, and whether the linked prerequisite was relevant. A ready-made rubric is in Maurya et al. (2025).
- **Engagement:** how often learners open explanations and read them, versus skipping. Engagement was the bottleneck in the Khanmigo trial (Oreopoulos & Low 2026).

## What Togi should log now
- The prompt variant, plus the misconception evidence and prerequisite topics included, for every explanation.
- The learner's answer, the time spent on the explanation, and the next attempt on the same skill.
- Which skills a mock-exam miss maps to, and whether it triggered a repair or review.
- Pseudonymous learner IDs only. No personal details go to the AI provider.

## Why it's novel
- **Plain chat tutors:** most studies of AI tutors test a plain chat tutor (e.g. Bastani et al. 2025; Kestin et al. 2025; Oreopoulos & Low 2026).
- **Less explored:** grounding the tutor in the learner's knowledge-graph state and in examiner-reported misconceptions, and measuring retention through spaced review rather than just immediate correctness.
- **African evidence:** it's in a CAPS / South African context, where evidence is thin (the closest is Henkel et al. 2024 in Ghana).

## Prerequisites before it's viable
- Real student cohorts, beyond a single learner.
- Ethics approval and consent (learners may be minors), and POPIA compliance. See the ethics notes in the [README](README.md#ethics-notes).
- Logging which prompt each explanation used, plus outcome tracking.
- Possible collaboration with the Dipalo research work.

## Key references
The full verified list is in [reading-list.md](reading-list.md), with BibTeX in [references.bib](references.bib). The most directly relevant:
- Bastani et al. 2025, PNAS: https://doi.org/10.1073/pnas.2422633122 (an unrestricted GPT-4 tutor cut exam scores by 17%; a grounded version removed the harm)
- Wang et al. 2024, NAACL: https://doi.org/10.18653/v1/2024.naacl-long.120 (diagnosing the error before responding)
- Daheim et al. 2024, EMNLP: https://arxiv.org/abs/2407.09136
- Pardos & Bhandari 2024, PLOS ONE: https://doi.org/10.1371/journal.pone.0304013
- Henkel et al. 2024 (Rori, Ghana): https://arxiv.org/abs/2402.09809
- Oreopoulos & Low 2026, NBER (Khanmigo RCT): https://doi.org/10.3386/w35620
- Maurya et al. 2025, NAACL (AI tutor evaluation taxonomy): https://arxiv.org/abs/2412.09416
- Brown & Burton 1978: https://doi.org/10.1207/s15516709cog0202_4
- Smith, diSessa & Roschelle 1994: https://doi.org/10.1207/s15327809jls0302_1
- Hattie & Timperley 2007: https://doi.org/10.3102/003465430298487
- Shute 2008: https://doi.org/10.3102/0034654307313795
- Kluger & DeNisi 1996: https://doi.org/10.1037/0033-2909.119.2.254
- Rittle-Johnson et al. 2017: https://doi.org/10.1007/s11858-017-0834-z
- MathDial: https://doi.org/10.18653/v1/2023.findings-emnlp.372
- DBE NSC Diagnostic Reports (2024 edition): https://www.education.gov.za/Portals/0/Documents/Reports/2024/2024%20NSC%20Diagnostics%20Book%201.pdf
- Math Academy, how its AI works: https://mathacademy.com/how-our-ai-works

## Related threads (added 30 Nov 2026)
- **Examiner misconceptions in the prompt.** A second arm: graph-aware, with and without the NSC Diagnostic Report misconceptions. Measure whether the tutor's diagnosis matches the student's actual error. Otero et al. 2024 (https://arxiv.org/abs/2412.03765) found that restricting candidate misconceptions to the topic lifted GPT-4's diagnosis from about 0.53 to about 0.75 precision and recall.
- **Skill tags as a Q-matrix.** Validate the NSC skill tags empirically: de la Torre & Chiu 2016 (https://doi.org/10.1007/s11336-015-9467-8) and Learning Factors Analysis, Cen et al. 2006 (https://doi.org/10.1007/11774303_17).
- **Exam evidence in the learner model.** Mock-exam misses now schedule reviews or repairs. Calibrate the thresholds against outcomes (knowledge tracing: Corbett & Anderson 1994, https://doi.org/10.1007/BF01099821).

See also:
- [tutor-prompt-research.md](tutor-prompt-research.md): the literature synthesis behind the current prompt.
- [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md): skill review, misconceptions, exam evidence, the Algebrica licence and a reading order.
