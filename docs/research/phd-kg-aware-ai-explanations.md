# PhD idea: evaluating knowledge-graph-aware AI explanations

*Parked for later. Noted 29 Nov 2026, after Togisumasu's graph-aware "Explain my mistake" shipped (PR #33).*

## Research question
Does an AI explanation that knows where a learner sits in a prerequisite knowledge graph (course, topic, up to 3 earlier topics with mastered or weak status, and recent performance) improve learning more than a generic AI explanation, or the worked solution alone?

## Possible study design
- **A/B test inside the app.** Each "Explain my mistake" request randomly gets the generic prompt or the graph-aware prompt, and the app logs which one was used.
- **Optional third arm:** the worked solution only, with no AI.
- **Unit of analysis:** the learner and topic, with randomisation per learner to avoid contamination.

## What to measure
- **Near transfer:** is the next similar question correct?
- **Retention:** does the learner pass the topic's next spaced review?
- **Efficiency:** how many repairs or shore-ups are needed, and how quickly the topic is mastered.
- **Perceived usefulness:** a one-tap "did this help?" after each explanation.
- **Explanation quality:** a teacher or AI grader rates a sample for a correct diagnosis, agreement with the memo, and whether the linked prerequisite was relevant.

## Why it's novel
Most studies of AI tutors test a plain chat tutor (e.g. Bastani et al. 2025). Grounding the tutor in the learner's knowledge-graph state, and measuring retention through spaced review rather than just immediate correctness, is a much less explored angle. Here it is in a CAPS / South African context.

## Prerequisites before it's viable
- Real student cohorts, beyond a single learner.
- Ethics approval and consent (learners may be minors).
- Logging which prompt each explanation used, plus outcome tracking.
- Possible collaboration with the Dipalo research work.

## Key references
- Bastani et al. 2025, PNAS — https://doi.org/10.1073/pnas.2422633122 (an unrestricted GPT-4 tutor cut exam scores by 17%; a grounded version removed the harm)
- Wang et al. 2024, NAACL — https://aclanthology.org/2024.naacl-long.120/ (diagnosing the error before responding)
- Daheim et al. 2024, EMNLP — https://arxiv.org/abs/2407.09136
- Pardos & Bhandari 2024, PLOS ONE — https://doi.org/10.1371/journal.pone.0304013
- Hattie & Timperley 2007 — https://doi.org/10.3102/003465430298487
- Shute 2008 — https://doi.org/10.3102/0034654307313795
- Kluger & DeNisi 1996 — https://doi.org/10.1037/0033-2909.119.2.254
- Rittle-Johnson et al. 2017 — https://doi.org/10.1007/s11858-017-0834-z
- MathDial — https://arxiv.org/abs/2305.14536
- Math Academy, how its AI works — https://mathacademy.com/how-our-ai-works

## Related threads (added 30 Nov 2026)
- **Examiner misconceptions in the prompt.** A second arm: graph-aware, with and without the NSC Diagnostic Report misconceptions. Measure whether the tutor's diagnosis matches the student's actual error. Otero et al. 2024 (https://arxiv.org/abs/2412.03765) found that restricting candidate misconceptions to the topic lifted GPT-4's diagnosis from about 0.53 to about 0.75 precision and recall.
- **Skill tags as a Q-matrix.** Validate the NSC skill tags empirically: de la Torre & Chiu 2016 (https://doi.org/10.1007/s11336-015-9467-8) and Learning Factors Analysis, Cen et al. 2006 (https://doi.org/10.1007/11774303_17).
- **Exam evidence in the learner model.** Mock-exam misses now schedule reviews or repairs. Calibrate the thresholds against outcomes (knowledge tracing: Corbett & Anderson 1994, https://doi.org/10.1007/BF01099821).

See also:
- [tutor-prompt-research.md](tutor-prompt-research.md): the literature synthesis behind the current prompt.
- [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md): skill review, misconceptions, exam evidence, the Algebrica licence and a reading order.
