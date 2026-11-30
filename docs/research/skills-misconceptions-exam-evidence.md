# Skill tags, misconceptions and exam evidence: research notes

*Written 30 Nov 2026 for TOG-24. These notes cover the three gaps: reviewing the skill tags, adding examiner misconceptions to the tutor, and letting mock-exam misses feed mastery. They connect each part of the build to the literature and suggest a reading order for the PhD. They extend [tutor-prompt-research.md](tutor-prompt-research.md) and [phd-kg-aware-ai-explanations.md](phd-kg-aware-ai-explanations.md).*

## 1. Skill tags are a Q-matrix, so validate them like one

Each NSC paper part carries `skills`, and each skill maps to a course topic. In psychometrics, a table saying which skills each item needs is called a **Q-matrix**. A wrong entry in it quietly corrupts every downstream inference: quiz gating, core scoring, exam reports and now exam-to-mastery.

- **Tatsuoka (1983), "Rule space: an approach for dealing with misconceptions based on item response theory."** *Journal of Educational Measurement* 20(4). https://doi.org/10.1111/j.1745-3984.1983.tb00212.x
  The origin of the Q-matrix and of diagnosing *which rule* a learner is following.
- **de la Torre (2011), "The generalized DINA model framework."** *Psychometrika* 76(2). https://doi.org/10.1007/s11336-011-9207-7
- **de la Torre & Chiu (2016), "A general method of empirical Q-matrix validation."** *Psychometrika* 81(2), 253–273. https://doi.org/10.1007/s11336-015-9467-8
  Q-matrices are built by experts and are "to a large extent subjective". This paper uses response data to flag and correct mis-specified entries. Once Togi has enough learner answers on NSC leaves, the same idea can test our skill tags with data rather than by reading.
- **Cen, Koedinger & Junker (2006), "Learning Factors Analysis: a general method for cognitive model evaluation and improvement."** ITS 2006. https://doi.org/10.1007/11774303_17
  How to split or merge skills when learning curves show a tag is really two skills (or none).

**Applied here:** Kaelo approves each skill himself (Admin → Skill review). Mappings that break the unit structure are flagged automatically: 14 at the moment, including `gen.rounding-precision → quad-formula`. Later, with real data, run an empirical Q-matrix check (GDI/PVAF) or a learning-curve analysis per skill.

## 2. Misconceptions: what they are and how to use them

- **Brown & Burton (1978), "Diagnostic models for procedural bugs in basic mathematical skills."** *Cognitive Science* 2(2). https://doi.org/10.1207/s15516709cog0202_4
- **Brown & VanLehn (1980), "Repair theory."** *Cognitive Science* 4(4). https://doi.org/10.1207/s15516709cog0404_3
  Many errors are systematic "bugs", and you diagnose them by matching the learner's actual answer to a bug's predicted answer.
- **Smith, diSessa & Roschelle (1993), "Misconceptions reconceived."** *Journal of the Learning Sciences* 3(2). https://doi.org/10.1207/s15327809jls0302_1
  Misconceptions are not simply "wrong ideas to replace". They are often over-extended productive knowledge, so feedback should build on what the learner does know. This is the reason for the prerequisite link in the prompt.
- **Booth, Lange, Koedinger & Newton (2013).** *Learning and Instruction* 25. https://doi.org/10.1016/j.learninstruc.2012.11.002
  Studying incorrect worked examples reduces algebra misconceptions.
- **Otero, Druga & Lan (2024/2025), "A benchmark for math misconceptions…"** https://arxiv.org/abs/2412.03765 (published in *Discover Education*, https://doi.org/10.1007/s44217-025-00742-w)
  GPT-4 matched student errors to 55 known algebra misconceptions with about 0.53 precision and recall. Restricting the candidates to the topic raised this to about 0.75. **This is direct support for giving the tutor a short, topic-specific list rather than a long general one.**
- **Eedi, "Mining Misconceptions in Mathematics" (Kaggle, 2024).** https://www.kaggle.com/competitions/eedi-mining-misconceptions-in-mathematics and https://www.eedi.com/data-and-competitions
  4,791 labelled misconceptions linked to multiple-choice distractors. The winning teams used retrieve-then-rerank pipelines. This is the closest public analogue to tagging NSC errors, and the data is open.
- **DBE, NSC Diagnostic Reports** (Mathematics chapter, annual). https://www.education.gov.za/Resources/Reports.aspx (e.g. 2024 Book 1, Mathematics from p. 217)
  Chief markers' and moderators' notes plus a sample of 100 scripts per paper per province. This is the source of the 909 rows in `skills.json` → `evidence`.

**Applied here:** the tutor gets at most 3 short examiner notes for the question's skills. They are labelled *hypotheses*: the prompt says to use one only if it explains the answer the student actually wrote. This follows the bug-matching idea, and the topic-constrained finding above suggests it helps the model. The notes are cleaned of question numbers. Maths in them was flattened by PDF extraction, which is worth fixing at the source (see "Open questions").

## 3. Exam evidence and the learner model

- **Corbett & Anderson (1994), "Knowledge tracing."** *User Modeling and User-Adapted Interaction* 4. https://doi.org/10.1007/BF01099821
  Every answer is evidence about latent mastery, weighted by slip and guess rates.
- **Piech et al. (2015), "Deep knowledge tracing."** NeurIPS. https://arxiv.org/abs/1506.05908
- **Doignon & Falmagne (1985), "Spaces for the assessment of knowledge."** *International Journal of Man-Machine Studies* 23(2). https://doi.org/10.1016/S0020-7373(85)80031-6, and **Falmagne & Doignon (2011), *Learning Spaces*** (Springer). https://doi.org/10.1007/978-3-642-01039-2
  The knowledge-space theory behind ALEKS: a failure on an item is evidence against the states that contain it and its prerequisites.
- **Math Academy, FIRe** (https://mathacademy.com/how-our-ai-works) and **Skycak, *The Math Academy Way*** (https://www.justinmath.com/files/the-math-academy-way.pdf)
  A failed review penalises the topic and, discounted, the topics that build on it.
- **Cepeda et al. (2006), "Distributed practice in verbal recall tasks."** *Psychological Bulletin* 132(3). https://doi.org/10.1037/0033-2909.132.3.354, and **Roediger & Karpicke (2006).** https://doi.org/10.1111/j.1467-9280.2006.01693.x
  A review just after evidence of forgetting is the most useful one.

**Applied here (conservative on purpose):**
- **What counts:** only *auto-marked* parts the learner *answered* and got wrong. Blank parts (often just running out of time) and memo-judged parts (proofs, sketches) don't count, and correct answers give no credit.
- **Mark sharing:** a part's marks are split across the topics it maps to.
- **Mastered topics:**
  - Any miss brings the review forward to today.
  - It becomes a **repair** (as for a failed review, with the FIRe penalty pulling dependent topics earlier) only on strong evidence: 4+ marks lost across 2+ parts, or a miss on the same topic in another exam within 60 days.
- **Unlearned topics:** reported but not changed.
- **Idempotent:** applied once per attempt (paper and start time).

In knowledge-tracing terms, a single part is noisy (slips happen), so we only act strongly when the evidence is repeated.

## 4. Algebrica (algebrica.org): verdict

- **Licence:** CC BY-NC 4.0 (site footer; https://creativecommons.org/licenses/by-nc/4.0/; source on GitHub at https://github.com/antoniolupetti/algebrica). You can reuse it with attribution, **but not commercially**. Togi is personal, but Dipalo may become commercial, so **don't copy its text, SVGs or JSON into this repo**.
- **What's useful:**
  - **As further reading:** clear university-level entries with worked examples, e.g. Quadratic Equations, Loss of Roots, Irrational Equations, and Exponential and Logarithmic Equations. We can link to these as "further reading" per skill.
  - **Its concept graph:** each entry lists what it requires and what it enables. Use it as an independent check on our skill prerequisites.
  - **A worked-out misconception:** the "Loss of Roots" entry is exactly the NSC error "divided by $x$ and lost a root" (`alg.zero-product`).
  - **Its procedural flowcharts:** a model for writing our own skill descriptions in our own words.
- **What's not useful:** it is university-level, not CAPS, and has no learner-error data, so it is no substitute for the DBE diagnostic reports.

## 5. Open questions for the PhD

1. **Tags:** can empirical Q-matrix validation (de la Torre & Chiu 2016) run on a few hundred learners' NSC-leaf answers, or does it need DBE-scale data?
2. **Misconceptions:** does giving the tutor examiner misconceptions improve diagnosis accuracy, as rated by teachers against the student's actual answer? This is an A/B arm that fits the existing PhD design.
3. **Exam evidence:** is "4 marks over 2 parts, or a repeat within 60 days" well calibrated? Compare repair outcomes (cleared in 2 tries or not) for exam-flagged and review-flagged topics.
4. **Data quality:** re-extract the diagnostic-report maths (superscripts, fractions) from the PDFs so the notes read correctly.

## Suggested reading order
1. Hattie & Timperley 2007, then Shute 2008 (feedback).
2. Brown & Burton 1978, then Smith, diSessa & Roschelle 1993 (bugs vs misconceptions).
3. Corbett & Anderson 1994, then Doignon & Falmagne 1985 (learner models).
4. Tatsuoka 1983, then de la Torre & Chiu 2016 (Q-matrix validation, which is the skill-tag problem).
5. Bastani et al. 2025, then Otero et al. 2024 (LLM tutors and misconception diagnosis).
6. The Math Academy Way, chapters on FIRe and the knowledge graph.
