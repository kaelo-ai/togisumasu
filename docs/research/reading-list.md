# PhD reading list: knowledge-graph-aware AI explanations for maths learning

*Compiled 30 Nov 2026 for the Togi → Dipalo PhD. Every entry was checked on that date: DOIs against Crossref, arXiv ids against the arXiv API, and the other links by fetching them. Open-access status comes from Unpaywall and may change.*

**How to use this list.** Read the *Start here* set first, roughly in the order given. It covers the whole argument of the PhD in about 13 items. Then read by theme as each part of the thesis comes up. Each entry gives a type (paper, book, report, guide or web), a link, its access status, and one or two lines on why it matters for Dipalo. All entries are also in [`references.bib`](references.bib) for Zotero (*File → Import*).

Access: **open access** means free to read. **Paywalled** means you'll need a university library login, or you can ask the author for a copy (most will send one).

## Start here (13 must-reads)

| # | Reading | Type | Access | Why it's here |
|---|---|---|---|---|
| 1 | [Skycak (2024). The Math Academy Way: Using the Power of Science to Supercharge Student Learning (working draft)](https://www.justinmath.com/files/the-math-academy-way.pdf) | book | open access | The design spec Togi follows, with references to the primary research. |
| 2 | [Bloom (1984). The 2 Sigma Problem: The Search for Methods of Group Instruction as Effective as One-to-One Tutoring](https://doi.org/10.3102/0013189X013006004) | paper | paywalled | The 2-sigma claim that motivates mastery learning plus tutoring. |
| 3 | [VanLehn (2011). The Relative Effectiveness of Human Tutoring, Intelligent Tutoring Systems, and Other Tutoring Systems](https://doi.org/10.1080/00461520.2011.611369) | paper | paywalled | The realistic size of tutoring effects: human about 0.79 SD, step-based ITS about 0.76 SD. |
| 4 | [Doignon & Falmagne (1985). Spaces for the assessment of knowledge](https://doi.org/10.1016/S0020-7373(85)80031-6) | paper | paywalled | The formal theory of prerequisite graphs and knowledge states (ALEKS). |
| 5 | [Corbett & Anderson (1994). Knowledge tracing: Modeling the acquisition of procedural knowledge](https://doi.org/10.1007/BF01099821) | paper | paywalled | Bayesian Knowledge Tracing, the baseline learner model. |
| 6 | [Dunlosky et al. (2013). Improving Students' Learning With Effective Learning Techniques: Promising Directions From Cognitive and Educational Psychology](https://doi.org/10.1177/1529100612453266) | paper | paywalled | Why practice testing and spacing are the core of Togi. |
| 7 | [Hattie & Timperley (2007). The Power of Feedback](https://doi.org/10.3102/003465430298487) | paper | paywalled | What makes feedback effective, and the frame for judging AI explanations. |
| 8 | [Bastani et al. (2025). Generative AI without guardrails can harm learning: Evidence from high school mathematics](https://doi.org/10.1073/pnas.2422633122) | paper | open access | Unguarded GPT-4 cut exam scores by 17%; grounding in teacher solutions removed the harm. |
| 9 | [Wang et al. (2024). Bridging the Novice-Expert Gap via Models of Decision-Making: A Case Study on Remediating Math Mistakes](https://doi.org/10.18653/v1/2024.naacl-long.120) | paper | open access | Diagnose the error first: the basis of the tutor prompt. |
| 10 | [Henkel et al. (2024). Effective and Scalable Math Support: Evidence on the Impact of an AI-Tutor on Math Achievement in Ghana](https://arxiv.org/abs/2402.09809) | paper | open access | An AI maths tutor in Ghana on basic phones: effect size 0.37. |
| 11 | [Spaull (2013). South Africa's Education Crisis: The quality of education in South Africa 1994-2011](https://nicspaull.com/wp-content/uploads/2011/04/spaull-2013-cde-report-south-africas-education-crisis.pdf) | report | open access | The South African context and the case for Dipalo. |
| 12 | [Department of Basic Education (2025). 2024 National Senior Certificate Diagnostic Report, Book 1 (Chapter 10: Mathematics)](https://www.education.gov.za/Portals/0/Documents/Reports/2024/2024%20NSC%20Diagnostics%20Book%201.pdf) | report | open access | The examiner-misconception evidence Togi already uses. |
| 13 | [Kraft (2020). Interpreting Effect Sizes of Education Interventions](https://doi.org/10.3102/0013189X20912798) | paper | open access | How big an effect is in education. Read before interpreting any result. |

Six of these are paywalled. Until you have library access, these open-access substitutes cover the same ground: Wisniewski et al. (2020) for Hattie & Timperley, Piech et al. (2015) and Abdelrahman et al. (2023) for knowledge tracing, Cepeda et al. (2006, 2008) for spacing, and Sweller et al. (2019) for cognitive load.

Suggested path: start with 1 for the design vision, then read 2-3 for the promise and its realistic size, 4-6 for the learning science, 7 for what 'good feedback' means, 8-10 for LLM tutors and African evidence, 11-12 for the South African context, and 13 before you interpret any result.

## By theme

### Mastery learning and Bloom's 2-sigma

- **Bloom, B. S. (1984). *The 2 Sigma Problem: The Search for Methods of Group Instruction as Effective as One-to-One Tutoring*. Educational Researcher, 13(6), 4-16.** ⭐  
  paper · [doi.org/10.3102/0013189X013006004](https://doi.org/10.3102/0013189X013006004) · paywalled (try your university library)  
  The founding claim behind Togi and Math Academy: mastery learning plus tutoring beats classroom teaching by about 2 SD. Read it to know what Dipalo is trying to scale, and why later work finds smaller effects.
- **Kulik, C.-L. C., Kulik, J. A., & Bangert-Drowns, R. L. (1990). *Effectiveness of Mastery Learning Programs: A Meta-Analysis*. Review of Educational Research, 60(2), 265-299.**  
  paper · [doi.org/10.3102/00346543060002265](https://doi.org/10.3102/00346543060002265) · paywalled (try your university library)  
  The meta-analytic check on Bloom: real but smaller effects of mastery learning. Useful for setting realistic effect-size expectations for Dipalo.
- **Guskey, T. R. (2007). *Closing Achievement Gaps: Revisiting Benjamin S. Bloom's "Learning for Mastery"*. Journal of Advanced Academics, 19(1), 8-31.**  
  paper · [doi.org/10.4219/jaa-2007-704](https://doi.org/10.4219/jaa-2007-704) · paywalled (try your university library)  
  Readable summary of the mastery cycle (teach, formative check, correct, enrich). Maps onto Togi's lesson, repair and shore-up loop.

### Knowledge spaces and knowledge graphs

- **Doignon, J.-P., & Falmagne, J.-C. (1985). *Spaces for the assessment of knowledge*. International Journal of Man-Machine Studies, 23(2), 175-196.** ⭐  
  paper · [doi.org/10.1016/S0020-7373(85)80031-6](https://doi.org/10.1016/S0020-7373(85)80031-6) · paywalled (try your university library)  
  The maths behind ALEKS and any prerequisite graph: a learner's state is a set of mastered items closed under prerequisites. The formal basis for Togi's topic graph and its 'frontier'.
- **Falmagne, J.-C., & Doignon, J.-P. (2011). *Learning Spaces: Interdisciplinary Applied Mathematics*. Springer.**  
  book · [doi.org/10.1007/978-3-642-01039-2](https://doi.org/10.1007/978-3-642-01039-2) · paywalled (try your university library)  
  The full textbook treatment of learning spaces. Reference, not cover-to-cover reading.
- **Falmagne, J.-C., Albert, D., Doble, C., Eppstein, D., & Hu, X. (Eds.) (2013). *Knowledge Spaces: Applications in Education*. Springer.**  
  book · [doi.org/10.1007/978-3-642-35329-1](https://doi.org/10.1007/978-3-642-35329-1) · paywalled (try your university library)  
  Applied chapters, including how ALEKS builds and validates its knowledge structures. Relevant to validating Togi's 136-skill graph.
- **Craig, S. D., Hu, X., Graesser, A. C., Bargagliotti, A., et al. (2013). *The impact of a technology-based mathematics after-school program using ALEKS on student's knowledge and behaviors*. Computers & Education, 68, 495-504.**  
  paper · [doi.org/10.1016/j.compedu.2013.06.010](https://doi.org/10.1016/j.compedu.2013.06.010) · paywalled (try your university library)  
  A field evaluation of a knowledge-space system with under-served learners. A template for a Dipalo school pilot.
- **Chen, P., Lu, Y., Zheng, V. W., Chen, X., & Yang, B. (2018). *KnowEdu: A System to Construct Knowledge Graph for Education*. IEEE Access, 6, 31553-31563.**  
  paper · [doi.org/10.1109/ACCESS.2018.2839607](https://doi.org/10.1109/ACCESS.2018.2839607) · open access  
  Automatically extracting a curriculum knowledge graph and prerequisite links from data. Relevant when Dipalo grows beyond a hand-built graph.
- **Bian, R., Geng, Y., Yang, Z., & Cheng, B. (2025). *AutoMathKG: The automated mathematical knowledge graph based on LLM and vector database*. arXiv:2505.13406.**  
  preprint · [arxiv.org/abs/2505.13406](https://arxiv.org/abs/2505.13406) · open access  
  Maths as one directed graph of definitions, theorems and problems, with LLM-assisted entity merging ("merge with a candidate or add as a new entity"). Read for the Grade 9 extension: deduplicate new nodes against existing ones, and keep Togi's prerequisite graph acyclic even though reference graphs aren't. See [graph-audit-gr10-12.md](graph-audit-gr10-12.md#33-research-papers-kaelos-additions). Added 10 Dec 2026.
- **Xu, J., & Che, M. (2025). *LLM-Powered Construction of Course Knowledge-Competency Graphs*. Proc. ETAIC 2025, ACM, 66-73.**  
  paper · [doi.org/10.1145/3766557.3766569](https://doi.org/10.1145/3766557.3766569) · paywalled (abstract only read)  
  A course graph as a subset of a discipline graph, plus a separate competency layer fused by rules. Matches "a course is a subset of the global graph"; the proof-chain topic is a competency node. Added 10 Dec 2026.
- **Lobo-Santos, A., & Borrego-Díaz, J. (2025). *Enhancing Mathematical Knowledge Graphs with Large Language Models*. Modelling, 6(3), 53.**  
  paper · [doi.org/10.3390/modelling6030053](https://doi.org/10.3390/modelling6030053) · open access  
  Hypothesis/conclusion ontology with a "minimal prior knowledge for a concept" algorithm, pitched for curriculum validation. The model for a repeatable check that lists each Grade 12 knowledge point's minimal lower-grade support. Added 10 Dec 2026.

### Knowledge tracing

- **Corbett, A. T., & Anderson, J. R. (1994). *Knowledge tracing: Modeling the acquisition of procedural knowledge*. User Modeling and User-Adapted Interaction, 4(4), 253-278.** ⭐  
  paper · [doi.org/10.1007/BF01099821](https://doi.org/10.1007/BF01099821) · paywalled (try your university library)  
  Introduces Bayesian Knowledge Tracing (BKT), the baseline model for 'does the learner know this skill yet?'. Togi's mastery rules are a simpler cousin.
- **Piech, C., Spencer, J., Huang, J., Ganguli, S., Sahami, M., Guibas, L., & Sohl-Dickstein, J. (2015). *Deep Knowledge Tracing*. Advances in Neural Information Processing Systems 28 (NeurIPS 2015); arXiv:1506.05908.**  
  paper · [arxiv.org/abs/1506.05908](https://arxiv.org/abs/1506.05908) · open access  
  The neural version of knowledge tracing. Read to understand the BKT vs deep-learning debate before choosing Dipalo's learner model.
- **Pelánek, R. (2017). *Bayesian knowledge tracing, logistic models, and beyond: an overview of learner modeling techniques*. User Modeling and User-Adapted Interaction, 27(3-5), 313-350.**  
  paper · [doi.org/10.1007/s11257-017-9193-2](https://doi.org/10.1007/s11257-017-9193-2) · paywalled (try your university library)  
  Best single overview of learner models. Helps decide what Dipalo should log now so a model can be fitted later.
- **Abdelrahman, G., Wang, Q., & Nunes, B. (2023). *Knowledge Tracing: A Survey*. ACM Computing Surveys, 55(11), 1-37.**  
  paper · [doi.org/10.1145/3569576](https://doi.org/10.1145/3569576) · open access  
  Recent survey of the field, including graph-based and attention-based models.
- **Nakagawa, H., Iwasawa, Y., & Matsuo, Y. (2019). *Graph-based Knowledge Tracing: Modeling Student Proficiency Using Graph Neural Network*. IEEE/WIC/ACM International Conference on Web Intelligence (WI '19), 156-163.**  
  paper · [doi.org/10.1145/3350546.3352513](https://doi.org/10.1145/3350546.3352513) · paywalled (try your university library)  
  Knowledge tracing that uses the prerequisite graph itself. Closest modelling work to the 'graph-aware' idea in the PhD.
- **Ghosh, A., Heffernan, N., & Lan, A. S. (2020). *Context-Aware Attentive Knowledge Tracing*. KDD 2020; arXiv:2007.12324.**  
  paper · [arxiv.org/abs/2007.12324](https://arxiv.org/abs/2007.12324) · open access  
  AKT, a strong and interpretable modern baseline that models forgetting.
- **Settles, B., & Meeder, B. (2016). *A Trainable Spaced Repetition Model for Language Learning*. Proceedings of ACL 2016 (Vol. 1), 1848-1858.**  
  paper · [doi.org/10.18653/v1/P16-1174](https://doi.org/10.18653/v1/P16-1174) · open access  
  Duolingo's half-life regression: fitting forgetting curves from app logs. A model for how Togi's review intervals could be learned rather than hand-set.

### Spacing, retrieval practice and interleaving

- **Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). *Improving Students' Learning With Effective Learning Techniques: Promising Directions From Cognitive and Educational Psychology*. Psychological Science in the Public Interest, 14(1), 4-58.** ⭐  
  paper · [doi.org/10.1177/1529100612453266](https://doi.org/10.1177/1529100612453266) · paywalled (try your university library)  
  Rates ten study techniques. Practice testing and spacing come out on top, which is the evidence base for Togi's quizzes and reviews.
- **Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). *Distributed practice in verbal recall tasks: A review and quantitative synthesis*. Psychological Bulletin, 132(3), 354-380.**  
  paper · [doi.org/10.1037/0033-2909.132.3.354](https://doi.org/10.1037/0033-2909.132.3.354) · open access  
  The core spacing meta-analysis.
- **Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). *Spacing Effects in Learning: A Temporal Ridgeline of Optimal Retention*. Psychological Science, 19(11), 1095-1102.**  
  paper · [doi.org/10.1111/j.1467-9280.2008.02209.x](https://doi.org/10.1111/j.1467-9280.2008.02209.x) · open access  
  The best gap between reviews depends on how long you need to remember. Directly relevant to scheduling reviews before the NSC exam date.
- **Roediger, H. L., & Karpicke, J. D. (2006). *Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention*. Psychological Science, 17(3), 249-255.**  
  paper · [doi.org/10.1111/j.1467-9280.2006.01693.x](https://doi.org/10.1111/j.1467-9280.2006.01693.x) · paywalled (try your university library)  
  The classic testing-effect study: retrieval beats re-reading for long-term retention.
- **Karpicke, J. D., & Roediger, H. L. (2008). *The Critical Importance of Retrieval for Learning*. Science, 319(5865), 966-968.**  
  paper · [doi.org/10.1126/science.1152408](https://doi.org/10.1126/science.1152408) · paywalled (try your university library)  
  Short and striking: dropping items from testing once learned hurts retention. An argument for continuing reviews after mastery.
- **Adesope, O. O., Trevisan, D. A., & Sundararajan, N. (2017). *Rethinking the Use of Tests: A Meta-Analysis of Practice Testing*. Review of Educational Research, 87(3), 659-701.**  
  paper · [doi.org/10.3102/0034654316689306](https://doi.org/10.3102/0034654316689306) · paywalled (try your university library)  
  Meta-analysis of practice testing in real classrooms, not just labs.
- **Rohrer, D., & Taylor, K. (2007). *The shuffling of mathematics problems improves learning*. Instructional Science, 35(6), 481-498.**  
  paper · [doi.org/10.1007/s11251-007-9015-8](https://doi.org/10.1007/s11251-007-9015-8) · paywalled (try your university library)  
  First maths interleaving study. Basis for Togi's mixed review sets.
- **Rohrer, D., Dedrick, R. F., & Stershic, S. (2015). *Interleaved practice improves mathematics learning*. Journal of Educational Psychology, 107(3), 900-908.**  
  paper · [doi.org/10.1037/edu0000001](https://doi.org/10.1037/edu0000001) · paywalled (try your university library)  
  Classroom evidence that interleaving helps on delayed tests.
- **Rohrer, D., Dedrick, R. F., Hartwig, M. K., & Cheung, C.-N. (2020). *A randomized controlled trial of interleaved mathematics practice*. Journal of Educational Psychology, 112(1), 40-52.**  
  paper · [doi.org/10.1037/edu0000367](https://doi.org/10.1037/edu0000367) · open access  
  A large cluster RCT of interleaving in Grade 7. A model study design for Dipalo.
- **Tabibian, B., Upadhyay, U., De, A., Zarezade, A., Schölkopf, B., & Gomez-Rodriguez, M. (2019). *Enhancing human learning via spaced repetition optimization*. PNAS, 116(10), 3988-3993.**  
  paper · [doi.org/10.1073/pnas.1815156116](https://doi.org/10.1073/pnas.1815156116) · open access  
  Treats review scheduling as an optimisation problem. Relevant to exam-driven review scheduling.
- **Brown, P. C., Roediger, H. L., & McDaniel, M. A. (2014). *Make It Stick: The Science of Successful Learning*. Harvard University Press.**  
  book · [doi.org/10.4159/9780674419377](https://doi.org/10.4159/9780674419377) · paywalled (try your university library)  
  Plain-language book on retrieval, spacing and interleaving. Good first read, and good for explaining Dipalo to teachers and funders.

### Worked examples and cognitive load

- **Sweller, J. (1988). *Cognitive Load During Problem Solving: Effects on Learning*. Cognitive Science, 12(2), 257-285.**  
  paper · [doi.org/10.1207/s15516709cog1202_4](https://doi.org/10.1207/s15516709cog1202_4) · paywalled (try your university library)  
  The origin of cognitive load theory.
- **Sweller, J., & Cooper, G. A. (1985). *The Use of Worked Examples as a Substitute for Problem Solving in Learning Algebra*. Cognition and Instruction, 2(1), 59-89.**  
  paper · [doi.org/10.1207/s1532690xci0201_3](https://doi.org/10.1207/s1532690xci0201_3) · paywalled (try your university library)  
  The original worked-example effect, in algebra. Why Togi leads with worked examples.
- **Sweller, J., van Merriënboer, J. J. G., & Paas, F. (2019). *Cognitive Architecture and Instructional Design: 20 Years Later*. Educational Psychology Review, 31(2), 261-292.**  
  paper · [doi.org/10.1007/s10648-019-09465-5](https://doi.org/10.1007/s10648-019-09465-5) · open access  
  Up-to-date, open-access overview of cognitive load theory. Read this one instead of the older papers if short of time.
- **Atkinson, R. K., Derry, S. J., Renkl, A., & Wortham, D. (2000). *Learning from Examples: Instructional Principles from the Worked Examples Research*. Review of Educational Research, 70(2), 181-214.**  
  paper · [doi.org/10.3102/00346543070002181](https://doi.org/10.3102/00346543070002181) · paywalled (try your university library)  
  Design principles for worked examples (structure, subgoals, self-explanation).
- **Renkl, A., & Atkinson, R. K. (2003). *Structuring the Transition From Example Study to Problem Solving in Cognitive Skill Acquisition: A Cognitive Load Perspective*. Educational Psychologist, 38(1), 15-22.**  
  paper · [doi.org/10.1207/S15326985EP3801_3](https://doi.org/10.1207/S15326985EP3801_3) · paywalled (try your university library)  
  Fading: gradually removing steps from worked examples. A candidate design for Togi's lesson-to-practice transition.
- **Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). *The Expertise Reversal Effect*. Educational Psychologist, 38(1), 23-31.**  
  paper · [doi.org/10.1207/S15326985EP3801_4](https://doi.org/10.1207/S15326985EP3801_4) · open access  
  Support that helps novices can hurt experts. An argument for explanations that adapt to mastery state, which is the PhD's core idea.
- **Chi, M. T. H., Bassok, M., Lewis, M. W., Reimann, P., & Glaser, R. (1989). *Self-Explanations: How Students Study and Use Examples in Learning to Solve Problems*. Cognitive Science, 13(2), 145-182.**  
  paper · [doi.org/10.1207/s15516709cog1302_1](https://doi.org/10.1207/s15516709cog1302_1) · open access  
  Learners who explain worked examples to themselves learn more. Basis for the tutor's 'Ask yourself:' prompt.
- **Barbieri, C. A., Miller-Cotto, D., Clerjuste, S. N., & Chawla, K. (2023). *A Meta-analysis of the Worked Examples Effect on Mathematics Performance*. Educational Psychology Review, 35, Article 11.**  
  paper · [doi.org/10.1007/s10648-023-09745-1](https://doi.org/10.1007/s10648-023-09745-1) · paywalled (try your university library)  
  Recent maths-specific meta-analysis of worked examples.

### Feedback

- **Hattie, J., & Timperley, H. (2007). *The Power of Feedback*. Review of Educational Research, 77(1), 81-112.** ⭐  
  paper · [doi.org/10.3102/003465430298487](https://doi.org/10.3102/003465430298487) · paywalled (try your university library)  
  The feedback model (task, process, self-regulation, self) that shaped the tutor prompt. Essential for framing what a 'good AI explanation' is.
- **Shute, V. J. (2008). *Focus on Formative Feedback*. Review of Educational Research, 78(1), 153-189.**  
  paper · [doi.org/10.3102/0034654307313795](https://doi.org/10.3102/0034654307313795) · paywalled (try your university library)  
  Practical guidelines for formative feedback (specific, focused on the task, manageable length).
- **Kluger, A. N., & DeNisi, A. (1996). *The effects of feedback interventions on performance: A historical review, a meta-analysis, and a preliminary feedback intervention theory*. Psychological Bulletin, 119(2), 254-284.**  
  paper · [doi.org/10.1037/0033-2909.119.2.254](https://doi.org/10.1037/0033-2909.119.2.254) · paywalled (try your university library)  
  About a third of feedback interventions make performance worse. Key for arguing why AI feedback must be tested rather than assumed helpful.
- **Wisniewski, B., Zierer, K., & Hattie, J. (2020). *The Power of Feedback Revisited: A Meta-Analysis of Educational Feedback Research*. Frontiers in Psychology, 10, 3087.**  
  paper · [doi.org/10.3389/fpsyg.2019.03087](https://doi.org/10.3389/fpsyg.2019.03087) · open access  
  Open-access update to Hattie & Timperley: feedback with more information helps most.
- **Van der Kleij, F. M., Feskens, R. C. W., & Eggen, T. J. H. M. (2015). *Effects of Feedback in a Computer-Based Learning Environment on Students' Learning Outcomes: A Meta-Analysis*. Review of Educational Research, 85(4), 475-511.**  
  paper · [doi.org/10.3102/0034654314564881](https://doi.org/10.3102/0034654314564881) · paywalled (try your university library)  
  Feedback specifically in computer-based learning: elaborated feedback beats right/wrong. The closest prior evidence for 'Explain my mistake'.
- **Metcalfe, J. (2017). *Learning from Errors*. Annual Review of Psychology, 68, 465-489.**  
  paper · [doi.org/10.1146/annurev-psych-010416-044022](https://doi.org/10.1146/annurev-psych-010416-044022) · paywalled (try your university library)  
  Errors followed by corrective feedback help learning. Supports making mistakes a teaching moment.

### Misconceptions and error analysis in maths

- **Brown, J. S., & Burton, R. R. (1978). *Diagnostic Models for Procedural Bugs in Basic Mathematical Skills*. Cognitive Science, 2(2), 155-192.**  
  paper · [doi.org/10.1207/s15516709cog0202_4](https://doi.org/10.1207/s15516709cog0202_4) · open access  
  The BUGGY model: systematic wrong procedures produce predictable wrong answers. The ancestor of the tutor's 'diagnose the error first' step.
- **Brown, J. S., & VanLehn, K. (1980). *Repair Theory: A Generative Theory of Bugs in Procedural Skills*. Cognitive Science, 4(4), 379-426.**  
  paper · [doi.org/10.1207/s15516709cog0404_3](https://doi.org/10.1207/s15516709cog0404_3) · open access  
  Explains where bugs come from: learners 'repair' an impasse with a wrong rule.
- **Smith, J. P., III, diSessa, A. A., & Roschelle, J. (1994). *Misconceptions Reconceived: A Constructivist Analysis of Knowledge in Transition*. Journal of the Learning Sciences, 3(2), 115-163.**  
  paper · [doi.org/10.1207/s15327809jls0302_1](https://doi.org/10.1207/s15327809jls0302_1) · paywalled (try your university library)  
  Argues misconceptions are partly-right knowledge to build on, not errors to replace. Important framing for how the tutor talks about NSC examiner misconceptions.
- **Booth, J. L., Lange, K. E., Koedinger, K. R., & Newton, K. J. (2013). *Using example problems to improve student learning in algebra: Differentiating between correct and incorrect examples*. Learning and Instruction, 25, 24-34.**  
  paper · [doi.org/10.1016/j.learninstruc.2012.11.002](https://doi.org/10.1016/j.learninstruc.2012.11.002) · paywalled (try your university library)  
  Showing incorrect worked examples improves algebra learning. A possible new Togi feature built from examiner misconceptions.
- **Durkin, K., & Rittle-Johnson, B. (2012). *The effectiveness of using incorrect examples to support learning about decimal magnitude*. Learning and Instruction, 22(3), 206-214.**  
  paper · [doi.org/10.1016/j.learninstruc.2011.11.001](https://doi.org/10.1016/j.learninstruc.2011.11.001) · paywalled (try your university library)  
  Comparing correct and incorrect examples reduces misconceptions.
- **Adams, D. M., McLaren, B. M., Durkin, K., Mayer, R. E., Rittle-Johnson, B., Isotani, S., & van Velsen, M. (2014). *Using erroneous examples to improve mathematics learning with a web-based tutoring system*. Computers in Human Behavior, 36, 401-411.**  
  paper · [doi.org/10.1016/j.chb.2014.03.053](https://doi.org/10.1016/j.chb.2014.03.053) · paywalled (try your university library)  
  Erroneous examples delivered in software, with delayed-test gains.
- **Rittle-Johnson, B., Loehr, A. M., & Durkin, K. (2017). *Promoting self-explanation to improve mathematics learning: A meta-analysis and instructional design principle*. ZDM, 49(4), 599-611.**  
  paper · [doi.org/10.1007/s11858-017-0834-z](https://doi.org/10.1007/s11858-017-0834-z) · paywalled (try your university library)  
  Meta-analysis on self-explanation prompts in maths. Already used in the tutor prompt.

### Intelligent tutoring systems

- **VanLehn, K. (2011). *The Relative Effectiveness of Human Tutoring, Intelligent Tutoring Systems, and Other Tutoring Systems*. Educational Psychologist, 46(4), 197-221.** ⭐  
  paper · [doi.org/10.1080/00461520.2011.611369](https://doi.org/10.1080/00461520.2011.611369) · paywalled (try your university library)  
  Step-based tutors get close to human tutors (about 0.76 vs 0.79 SD), and human tutoring is closer to 0.8 SD than 2 SD. The benchmark any AI tutor claim must be read against.
- **Anderson, J. R., Corbett, A. T., Koedinger, K. R., & Pelletier, R. (1995). *Cognitive Tutors: Lessons Learned*. Journal of the Learning Sciences, 4(2), 167-207.**  
  paper · [doi.org/10.1207/s15327809jls0402_2](https://doi.org/10.1207/s15327809jls0402_2) · paywalled (try your university library)  
  Design lessons from a decade of cognitive tutors (model tracing, immediate feedback). Still the best design document for a maths tutor.
- **Koedinger, K. R., Corbett, A. T., & Perfetti, C. (2012). *The Knowledge-Learning-Instruction Framework: Bridging the Science-Practice Chasm to Enhance Robust Student Learning*. Cognitive Science, 36(5), 757-798.**  
  paper · [doi.org/10.1111/j.1551-6709.2012.01245.x](https://doi.org/10.1111/j.1551-6709.2012.01245.x) · open access  
  A framework for matching instruction to the kind of knowledge being learned. Useful theory chapter material.
- **Koedinger, K. R., Carvalho, P. F., Liu, R., & McLaughlin, E. A. (2023). *An astonishing regularity in student learning rate*. PNAS, 120(13), e2221311120.**  
  paper · [doi.org/10.1073/pnas.2221311120](https://doi.org/10.1073/pnas.2221311120) · open access  
  Learners differ mainly in starting point, not learning rate, given good practice. A hopeful finding for learners who start behind in SA.
- **Pane, J. F., Griffin, B. A., McCaffrey, D. F., & Karam, R. (2014). *Effectiveness of Cognitive Tutor Algebra I at Scale*. Educational Evaluation and Policy Analysis, 36(2), 127-144.**  
  paper · [doi.org/10.3102/0162373713507480](https://doi.org/10.3102/0162373713507480) · paywalled (try your university library)  
  A large RCT of a tutor in real schools: no effect in year 1, gains in year 2. Plan Dipalo field trials for more than one year.
- **Kulik, J. A., & Fletcher, J. D. (2016). *Effectiveness of Intelligent Tutoring Systems: A Meta-Analytic Review*. Review of Educational Research, 86(1), 42-78.**  
  paper · [doi.org/10.3102/0034654315581420](https://doi.org/10.3102/0034654315581420) · paywalled (try your university library)  
  ITS meta-analysis. Notes that effects shrink on standardised tests compared with researcher-made tests.
- **Ma, W., Adesope, O. O., Nesbit, J. C., & Liu, Q. (2014). *Intelligent tutoring systems and learning outcomes: A meta-analysis*. Journal of Educational Psychology, 106(4), 901-918.**  
  paper · [doi.org/10.1037/a0037123](https://doi.org/10.1037/a0037123) · paywalled (try your university library)  
  Second ITS meta-analysis, for triangulation.
- **Heffernan, N. T., & Heffernan, C. L. (2014). *The ASSISTments Ecosystem: Building a Platform that Brings Scientists and Teachers Together for Minimally Invasive Research on Human Learning and Teaching*. International Journal of Artificial Intelligence in Education, 24(4), 470-497.**  
  paper · [doi.org/10.1007/s40593-014-0024-x](https://doi.org/10.1007/s40593-014-0024-x) · open access  
  How to run many small A/B studies inside a live maths platform. The closest model for doing PhD research inside Dipalo.
- **Roschelle, J., Feng, M., Murphy, R. F., & Mason, C. A. (2016). *Online Mathematics Homework Increases Student Achievement*. AERA Open, 2(4).**  
  paper · [doi.org/10.1177/2332858416673968](https://doi.org/10.1177/2332858416673968) · open access  
  An RCT of ASSISTments homework with meaningful gains, especially for low-prior-achievement learners.

### LLM tutors and AI feedback

- **Bastani, H., Bastani, O., Sungu, A., Ge, H., Kabakcı, Ö., & Mariman, R. (2025). *Generative AI without guardrails can harm learning: Evidence from high school mathematics*. PNAS, 122(26), e2422633122.** ⭐  
  paper · [doi.org/10.1073/pnas.2422633122](https://doi.org/10.1073/pnas.2422633122) · open access  
  About 1,000 students: unrestricted GPT-4 help raised practice scores but cut exam scores by 17%, and a tutor grounded in teacher solutions removed the harm. Why Togi grounds the tutor in memos.
- **Wang, R. E., Zhang, Q., Robinson, C., Loeb, S., & Demszky, D. (2024). *Bridging the Novice-Expert Gap via Models of Decision-Making: A Case Study on Remediating Math Mistakes*. Proceedings of NAACL 2024 (Vol. 1: Long Papers), 2174-2199.** ⭐  
  paper · [doi.org/10.18653/v1/2024.naacl-long.120](https://doi.org/10.18653/v1/2024.naacl-long.120) · open access  
  Making an LLM first name the error and choose a remediation strategy improves its responses. The direct basis for 'diagnose first' in the tutor.
- **Henkel, O., Horne-Robinson, H., Kozhakhmetova, N., & Lee, A. (2024). *Effective and Scalable Math Support: Evidence on the Impact of an AI-Tutor on Math Achievement in Ghana*. arXiv:2402.09809.** ⭐  
  paper · [arxiv.org/abs/2402.09809](https://arxiv.org/abs/2402.09809) · open access  
  Rori, a WhatsApp maths tutor, in 11 Ghanaian schools (about 1,000 learners, Grades 3-9, 8 months; schools assigned to treatment or control): effect size 0.37 in year 1. The most relevant African evidence for Dipalo, and it runs on basic phones over low bandwidth.
- **Kestin, G., Miller, K., Klales, A., Milbourne, T., & Ponti, G. (2025). *AI tutoring outperforms in-class active learning: an RCT introducing a novel research-based design in an authentic educational setting*. Scientific Reports, 15, 17458.**  
  paper · [doi.org/10.1038/s41598-025-97652-6](https://doi.org/10.1038/s41598-025-97652-6) · open access  
  Harvard physics RCT: a carefully prompted AI tutor beat active-learning lectures. Shows that pedagogy-first prompt design matters.
- **Pardos, Z. A., & Bhandari, S. (2024). *ChatGPT-generated help produces learning gains equivalent to human tutor-authored help on mathematics skills*. PLOS ONE, 19(5), e0304013.**  
  paper · [doi.org/10.1371/journal.pone.0304013](https://doi.org/10.1371/journal.pone.0304013) · open access  
  LLM hints matched human-written hints in learning gains once errors were filtered. A comparison design the PhD can borrow.
- **Oreopoulos, P., & Low, N. (2026). *One Click Away: AI Tutoring with Khanmigo in a Two-Year School Experiment*. NBER Working Paper 35620.**  
  report · [doi.org/10.3386/w35620](https://doi.org/10.3386/w35620) · check access  
  Two-year cluster RCT of Khanmigo in 18 Tennessee schools: small gains (about 0.06-0.08 SD a year), similar to Khan Academy without AI, because students rarely used the tutor. Engagement, not access, is the bottleneck.
- **De Simone, M., Tiberti, F., Barron Rodriguez, M., Manolio, F., Mosuro, W., & Dikoru, E. J. (2025). *From Chalkboards to Chatbots: Evaluating the Impact of Generative AI on Learning Outcomes in Nigeria*. World Bank Policy Research Working Paper 11125.**  
  report · [doi.org/10.1596/1813-9450-11125](https://doi.org/10.1596/1813-9450-11125) · open access  
  A six-week RCT of GPT-4 (Copilot) as an after-school English tutor in Benin City, Nigeria: about 0.3 SD gains. African evidence, though not maths.
- **Levonian, Z., Li, C., Zhu, W., Gade, A., Henkel, O., Postle, M.-E., & Xing, W. (2023). *Retrieval-augmented Generation to Improve Math Question-Answering: Trade-offs Between Groundedness and Human Preference*. arXiv:2310.03184.**  
  paper · [arxiv.org/abs/2310.03184](https://arxiv.org/abs/2310.03184) · open access  
  From the Rori team: grounding LLM answers in a maths textbook, and the trade-off with what students prefer. Directly relevant to memo-grounded explanations.
- **Daheim, N., Macina, J., Kapur, M., Gurevych, I., & Sachan, M. (2024). *Stepwise Verification and Remediation of Student Reasoning Errors with Large Language Model Tutors*. EMNLP 2024; arXiv:2407.09136.**  
  paper · [arxiv.org/abs/2407.09136](https://arxiv.org/abs/2407.09136) · open access  
  Verify where the student went wrong before generating feedback. Fewer hallucinated diagnoses.
- **Macina, J., Daheim, N., Chowdhury, S., Sinha, T., Kapur, M., Gurevych, I., & Sachan, M. (2023). *MathDial: A Dialogue Tutoring Dataset with Rich Pedagogical Properties Grounded in Math Reasoning Problems*. Findings of EMNLP 2023, 5602-5621.**  
  paper · [doi.org/10.18653/v1/2023.findings-emnlp.372](https://doi.org/10.18653/v1/2023.findings-emnlp.372) · open access  
  A tutoring-dialogue dataset built around student misconceptions. Shows LLMs tend to give answers away instead of teaching.
- **Macina, J., Daheim, N., Hakimi, I., Kapur, M., Gurevych, I., & Sachan, M. (2025). *MathTutorBench: A Benchmark for Measuring Open-ended Pedagogical Capabilities of LLM Tutors*. arXiv:2502.18940.**  
  paper · [arxiv.org/abs/2502.18940](https://arxiv.org/abs/2502.18940) · open access  
  A benchmark for scoring tutor quality offline. Could be used to pre-test prompt variants before a live A/B test.
- **Maurya, K. K., Srivatsa, K. A., Petukhova, K., & Kochmar, E. (2025). *Unifying AI Tutor Evaluation: An Evaluation Taxonomy for Pedagogical Ability Assessment of LLM-Powered AI Tutors*. NAACL 2025; arXiv:2412.09416.**  
  paper · [arxiv.org/abs/2412.09416](https://arxiv.org/abs/2412.09416) · open access  
  A rubric (mistake identification, location, guidance, actionability, and more) for rating explanations. A ready-made coding scheme for the 'explanation quality' measure.
- **Tack, A., & Piech, C. (2022). *The AI Teacher Test: Measuring the Pedagogical Ability of Blender and GPT-3 in Educational Dialogues*. arXiv:2205.07540.**  
  paper · [arxiv.org/abs/2205.07540](https://arxiv.org/abs/2205.07540) · open access  
  Early method for comparing AI and human teacher responses using expert raters.
- **Jurenka, I., Kunesch, M., McKee, K. R., Gillick, D., Zhu, S., et al. (2024). *Towards Responsible Development of Generative AI for Education: An Evaluation-Driven Approach*. Google DeepMind technical report; arXiv:2407.12687.**  
  report · [arxiv.org/abs/2407.12687](https://arxiv.org/abs/2407.12687) · open access  
  How Google evaluated LearnLM-Tutor against pedagogy benchmarks. A source of evaluation methods.
- **LearnLM Team, Modi, A., Veerubhotla, A. S., Rysbek, A., Huber, A., et al. (2024). *LearnLM: Improving Gemini for Learning*. Google technical report; arXiv:2412.16429.**  
  report · [arxiv.org/abs/2412.16429](https://arxiv.org/abs/2412.16429) · open access  
  Frames pedagogy as following system-prompt instructions, which is how Togi's tutor works.
- **Wang, R. E., Ribeiro, A. T., Robinson, C. D., Loeb, S., & Demszky, D. (2024). *Tutor CoPilot: A Human-AI Approach for Scaling Real-Time Expertise*. arXiv:2410.03017.**  
  paper · [arxiv.org/abs/2410.03017](https://arxiv.org/abs/2410.03017) · open access  
  RCT of an LLM that coaches human tutors. The biggest gains were for weaker tutors. A possible Dipalo mode for teachers.
- **Kasneci, E., Sessler, K., Küchemann, S., Bannert, M., et al. (2023). *ChatGPT for good? On opportunities and challenges of large language models for education*. Learning and Individual Differences, 103, 102274.**  
  paper · [doi.org/10.1016/j.lindif.2023.102274](https://doi.org/10.1016/j.lindif.2023.102274) · open access  
  A broad position paper on LLMs in education. Useful for the literature review's framing section.

### Maths education in South Africa

- **Department of Basic Education (2025). *2024 National Senior Certificate Diagnostic Report, Book 1 (Chapter 10: Mathematics)*. DBE, Pretoria.** ⭐  
  report · [www.education.gov.za/Portals/0/Documents/Reports/2024/2024%20NSC%20Diagnostics%20Book%201.pdf](https://www.education.gov.za/Portals/0/Documents/Reports/2024/2024%20NSC%20Diagnostics%20Book%201.pdf) · open access  
  The examiner-misconception source already tagged in Togi (2016-2025 reports). Cite the specific year's report for each misconception you use. Index of all years: https://www.education.gov.za/Resources/Reports.aspx
- **Spaull, N. (2013). *South Africa's Education Crisis: The quality of education in South Africa 1994-2011*. Centre for Development and Enterprise, Johannesburg.** ⭐  
  report · [nicspaull.com/wp-content/uploads/2011/04/spaull-2013-cde-report-south-africas-education-crisis.pdf](https://nicspaull.com/wp-content/uploads/2011/04/spaull-2013-cde-report-south-africas-education-crisis.pdf) · open access  
  The standard overview of SA schooling outcomes and inequality. The 'why Dipalo' chapter starts here.
- **Spaull, N., & Kotze, J. (2015). *Starting behind and staying behind in South Africa: The case of insurmountable learning deficits in mathematics*. International Journal of Educational Development, 41, 13-24.**  
  paper · [doi.org/10.1016/j.ijedudev.2015.01.002](https://doi.org/10.1016/j.ijedudev.2015.01.002) · open access  
  Maths backlogs build from early grades. The argument for prerequisite-graph remediation reaching below Grade 12.
- **Venkat, H., & Spaull, N. (2015). *What do we know about primary teachers' mathematical content knowledge in South Africa? An analysis of SACMEQ 2007*. International Journal of Educational Development, 41, 121-130.**  
  paper · [doi.org/10.1016/j.ijedudev.2015.02.002](https://doi.org/10.1016/j.ijedudev.2015.02.002) · open access  
  Many teachers lack content knowledge, which is part of the case for AI explanations that support rather than replace teachers.
- **Fleisch, B. (2008). *Primary Education in Crisis: Why South African schoolchildren underachieve in reading and mathematics*. Juta, Cape Town.**  
  book · [search.worldcat.org/title/212623156](https://search.worldcat.org/title/212623156) · paywalled (try your university library)  
  Classic book on the causes of underachievement. Library copy.
- **Fleisch, B., & Schöer, V. (2014). *Large-scale instructional reform in the Global South: insights from the mid-point evaluation of the Gauteng Primary Language and Mathematics Strategy*. South African Journal of Education, 34(3).**  
  paper · [doi.org/10.15700/201409161040](https://doi.org/10.15700/201409161040) · open access  
  Evaluation of a provincial maths intervention in Gauteng. Shows how SA interventions get evaluated at scale.
- **Graven, M. H. (2014). *Poverty, inequality and mathematics performance: the case of South Africa's post-apartheid context*. ZDM, 46(7), 1039-1049.**  
  paper · [doi.org/10.1007/s11858-013-0566-7](https://doi.org/10.1007/s11858-013-0566-7) · paywalled (try your university library)  
  Maths outcomes and poverty in SA, from a maths-education researcher.
- **Spaull, N., & Jansen, J. D. (Eds.) (2019). *South African Schooling: The Enigma of Inequality*. Springer.**  
  book · [doi.org/10.1007/978-3-030-18811-5](https://doi.org/10.1007/978-3-030-18811-5) · paywalled (try your university library)  
  Edited volume covering the main SA schooling debates.
- **Reddy, V., et al. (HSRC) (2021). *TIMSS 2019: Highlights of South African Grade 9 Results in Mathematics and Science*. Human Sciences Research Council / DBE.**  
  report · [www.timss-sa.org/publication/timss-2019-highlights-of-south-african-grade-9-results-in-mathematics-and-science](https://www.timss-sa.org/publication/timss-2019-highlights-of-south-african-grade-9-results-in-mathematics-and-science) · open access  
  International benchmark data for SA maths. Grade 9 scored 389 in maths in 2019.
- **Department of Basic Education (2024). *South African 2023 Trends in International Mathematics and Science Study (TIMSS) Highlights Report (Grades 5 and 9)*. DBE, Pretoria. Contributing authors: Kanjee, A., Chetty, M., Shozi, N., Ahmed, A., & Correa, F..**  
  report · [www.education.gov.za/Portals/0/Documents/Reports/2024/TIMSS%202024.pdf](https://www.education.gov.za/Portals/0/Documents/Reports/2024/TIMSS%202024.pdf) · open access  
  The latest TIMSS results: Grade 9 maths 397 (up from 389 in 2019), with a large gap between Quintile 1 and Quintile 5 schools. The current benchmark for SA maths.

### STEM in African contexts and multilingual learning

- **Setati, M. (2005). *Teaching Mathematics in a Primary Multilingual Classroom*. Journal for Research in Mathematics Education, 36(5), 447-466.**  
  paper · [doi.org/10.2307/30034945](https://doi.org/10.2307/30034945) · paywalled (try your university library)  
  English becomes the language of maths and assessment, home languages the language of solidarity. Central to designing Dipalo for multilingual learners.
- **Robertson, S.-A., & Graven, M. (2020). *Language as an including or excluding factor in mathematics teaching and learning*. Mathematics Education Research Journal, 32(1), 77-101.**  
  paper · [doi.org/10.1007/s13394-019-00302-0](https://doi.org/10.1007/s13394-019-00302-0) · open access  
  How language includes or excludes learners in SA maths classrooms.
- **Adelani, D. I., Ojo, J., Azime, I. A., Zhuang, J. Y., Alabi, J. O., et al. (2024). *IrokoBench: A New Benchmark for African Languages in the Age of Large Language Models*. arXiv:2406.03368.**  
  paper · [arxiv.org/abs/2406.03368](https://arxiv.org/abs/2406.03368) · open access  
  Includes AfriMGSM, maths word problems in African languages (incl. isiZulu, isiXhosa, Sesotho). LLM maths reasoning drops sharply in these languages, a key risk for multilingual explanations in Dipalo.
- **Angrist, N., Bergman, P., & Matsheng, M. (2022). *Experimental evidence on learning using low-tech when school is out*. Nature Human Behaviour, 6(7), 941-950.**  
  paper · [doi.org/10.1038/s41562-022-01381-z](https://doi.org/10.1038/s41562-022-01381-z) · open access  
  Botswana RCT: SMS plus phone-call maths support improved numeracy cheaply. Proof that low-bandwidth delivery works in southern Africa.
- **Rodriguez-Segura, D. (2022). *EdTech in Developing Countries: A Review of the Evidence*. The World Bank Research Observer, 37(2), 171-203.**  
  paper · [doi.org/10.1093/wbro/lkab011](https://doi.org/10.1093/wbro/lkab011) · open access  
  What works in low- and middle-income-country edtech: self-paced adaptive software tends to beat hardware handouts.
- **Muralidharan, K., Singh, A., & Ganimian, A. J. (2019). *Disrupting Education? Experimental Evidence on Technology-Aided Instruction in India*. American Economic Review, 109(4), 1426-1460.**  
  paper · [doi.org/10.1257/aer.20171112](https://doi.org/10.1257/aer.20171112) · open access  
  Mindspark RCT: adaptive software that teaches at the learner's actual level gave large maths gains. The strongest LMIC evidence for teaching at the right level, which a prerequisite graph does.

### Learning analytics and research methods

- **Kraft, M. A. (2020). *Interpreting Effect Sizes of Education Interventions*. Educational Researcher, 49(4), 241-253.** ⭐  
  paper · [doi.org/10.3102/0013189X20912798](https://doi.org/10.3102/0013189X20912798) · open access  
  Below 0.05 SD is small, 0.05-0.20 medium, and 0.20 or more large for real-world education interventions. Read before claiming any effect from a Togi or Dipalo study.
- **The Design-Based Research Collective (2003). *Design-Based Research: An Emerging Paradigm for Educational Inquiry*. Educational Researcher, 32(1), 5-8.**  
  paper · [doi.org/10.3102/0013189X032001005](https://doi.org/10.3102/0013189X032001005) · paywalled (try your university library)  
  Short founding statement of design-based research, which fits building Dipalo and studying it at the same time.
- **Barab, S., & Squire, K. (2004). *Design-Based Research: Putting a Stake in the Ground*. Journal of the Learning Sciences, 13(1), 1-14.**  
  paper · [doi.org/10.1207/s15327809jls1301_1](https://doi.org/10.1207/s15327809jls1301_1) · paywalled (try your university library)  
  How to make design-based research rigorous.
- **McKenney, S., & Reeves, T. C. (2018). *Conducting Educational Design Research (2nd ed.)*. Routledge.**  
  book · [doi.org/10.4324/9781315105642](https://doi.org/10.4324/9781315105642) · check access  
  The how-to book for an educational design research PhD. Unpaywall lists an open repository copy; check which edition it is.
- **Kohavi, R., Tang, D., & Xu, Y. (2020). *Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing*. Cambridge University Press.**  
  book · [doi.org/10.1017/9781108653985](https://doi.org/10.1017/9781108653985) · paywalled (try your university library)  
  The practical A/B-testing reference: randomisation units, sample ratio checks, guardrail metrics. For running the in-app study properly.
- **Cheung, A. C. K., & Slavin, R. E. (2016). *How Methodological Features Affect Effect Sizes in Education*. Educational Researcher, 45(5), 283-292.**  
  paper · [doi.org/10.3102/0013189X16656615](https://doi.org/10.3102/0013189X16656615) · paywalled (try your university library)  
  Small samples and researcher-made tests inflate effect sizes. Plan for standardised outcomes, such as NSC-style items.
- **Lortie-Forgues, H., & Inglis, M. (2019). *Rigorous Large-Scale Educational RCTs Are Often Uninformative: Should We Be Concerned?*. Educational Researcher, 48(3), 158-166.**  
  paper · [doi.org/10.3102/0013189X19832850](https://doi.org/10.3102/0013189X19832850) · open access  
  Many big RCTs are underpowered. Do a power analysis before a field trial.
- **Siemens, G., & Baker, R. S. J. d. (2012). *Learning analytics and educational data mining: towards communication and collaboration*. Proceedings of LAK '12, 252-254.**  
  paper · [doi.org/10.1145/2330601.2330661](https://doi.org/10.1145/2330601.2330661) · paywalled (try your university library)  
  Short orientation to the two communities (LAK and EDM) where this PhD's papers would be published.
- **Republic of South Africa (2013). *Protection of Personal Information Act 4 of 2013 (POPIA)*. Government Gazette.**  
  report · [www.gov.za/documents/protection-personal-information-act](https://www.gov.za/documents/protection-personal-information-act) · open access  
  The law on processing learners' data, including children's data (s34-35), which needs a competent person's consent. Required reading before any data collection.
- **UNICEF (2021). *Policy guidance on AI for children (version 2.0)*. UNICEF Office of Global Insight and Policy.**  
  report · [www.unicef.org/globalinsight/reports/policy-guidance-ai-children](https://www.unicef.org/globalinsight/reports/policy-guidance-ai-children) · open access  
  Child-rights requirements for AI systems. Useful for the ethics application and Dipalo's design principles.

### Prerequisite remediation and foundations below the course

- **Logue, A. W., Watanabe-Rose, M., & Douglas, D. (2016). *Should Students Assessed as Needing Remedial Mathematics Take College-Level Quantitative Courses Instead? A Randomized Controlled Trial*. Educational Evaluation and Policy Analysis, 38(3), 578-598.**  
  paper · [doi.org/10.3102/0162373716649056](https://doi.org/10.3102/0162373716649056) · paywalled (open copy at [academicworks.cuny.edu](https://academicworks.cuny.edu/gc_pubs/244/))  
  Corequisite beats sending learners back: +16 points pass rate. The main argument for just-in-time foundations over a remedial course.
- **Bailey, T., Jeong, D. W., & Cho, S.-W. (2010). *Referral, Enrollment, and Completion in Developmental Education Sequences in Community Colleges*. Economics of Education Review, 29(2), 255-270.**  
  paper · [doi.org/10.1016/j.econedurev.2009.09.002](https://doi.org/10.1016/j.econedurev.2009.09.002) · open working paper at [ccrc.tc.columbia.edu](https://ccrc.tc.columbia.edu/wp-content/uploads/2010/09/referral-enrollment-completion-developmental_V2.pdf)  
  The attrition cost of long remedial sequences.
- **Adjei, S. A., Botelho, A. F., & Heffernan, N. T. (2016, 2017). PLACEments papers, LAK '16 and LAK '17.**  
  papers · [doi.org/10.1145/2883851.2883867](https://doi.org/10.1145/2883851.2883867), [doi.org/10.1145/3027385.3027412](https://doi.org/10.1145/3027385.3027412)  
  Prerequisite-graph testing and remediation in ASSISTments, and using data to refine prerequisite links.
- **Sadler, P. M. (1998). *Psychometric Models of Student Conceptions in Science*. Journal of Research in Science Teaching, 35(3), 265-296.**  
  paper · [ERIC EJ563185](https://eric.ed.gov/?id=EJ563185) · paywalled  
  Distractors written from misconceptions as diagnostic instruments.
- **Bian, R., Geng, Y., Yang, Z., & Cheng, B. (2025). *AutoMathKG*. arXiv:2505.13406.**  
  preprint · [arxiv.org/html/2505.13406v1](https://arxiv.org/html/2505.13406v1) · open access  
  Definition/Theorem/Problem graph with typed reference edges, built with LLMs. Ideas for typed hidden edges and offline edge proposals.
- **Skycak, J. (2024). *How Math Academy Creates its Knowledge Graph*.**  
  blog · [justinmath.com](https://www.justinmath.com/how-math-academy-creates-its-knowledge-graph/) · open access  
  Hand-built graph: ~2,500 topics, 3-4 knowledge points each, weighted prerequisite links.
- **Department of Basic Education (2011). *CAPS Senior Phase Grades 7-9: Mathematics*.**  
  curriculum · [education.gov.za](https://www.education.gov.za/Portals/0/CD/National%20Curriculum%20Statements%20and%20Vocational/CAPS%20SP%20%20MATHEMATICS%20GR%207-9.pdf) · open access  
  Where each Grade 8-9 key idea sits (Pythagoras: Grade 8 Term 3, Grade 9 Term 2).

### Math Academy's own writing

- **Skycak, J. (2024). *The Math Academy Way: Using the Power of Science to Supercharge Student Learning (working draft)*. Self-published; free PDF draft, updated regularly.** ⭐  
  book · [www.justinmath.com/files/the-math-academy-way.pdf](https://www.justinmath.com/files/the-math-academy-way.pdf) · open access  
  The design rationale for Math Academy (knowledge graph, mastery, FIRe, interleaving), with citations. The nearest thing to a spec for Togi. Use its reference list to find primary sources.
- **Skycak, J. (n.d.). *Individualized Spaced Repetition in Hierarchical Knowledge Structures*. justinmath.com blog.**  
  web · [www.justinmath.com/individualized-spaced-repetition-in-hierarchical-knowledge-structures/](https://www.justinmath.com/individualized-spaced-repetition-in-hierarchical-knowledge-structures/) · open access  
  The FIRe algorithm (Fractional Implicit Repetition) that Togi uses: credit for practising advanced topics flows down to prerequisites.
- **Math Academy (n.d.). *How Our AI Works*. mathacademy.com.**  
  web · [mathacademy.com/how-our-ai-works](https://mathacademy.com/how-our-ai-works) · open access  
  A short public description of the system's diagnostic, graph and scheduling. Good for comparing Togi's design.

### Open textbooks and study guides

- **Department of Basic Education (n.d.). *Mind the Gap Study Guide: Grade 12 Mathematics (CAPS)*. DBE.**  
  guide · [www.education.gov.za/Curriculum/LearningandTeachingSupportMaterials(LTSM)/MindtheGapStudyGuides/tabid/670/Default.aspx](https://www.education.gov.za/Curriculum/LearningandTeachingSupportMaterials(LTSM)/MindtheGapStudyGuides/tabid/670/Default.aspx) · open access  
  The official CAPS-aligned Grade 12 revision guide. Check its licence before reusing any content in Togi; the safe default is linking to it.
- **Siyavula (n.d.). *Everything Maths, Grade 12 (CAPS)*. Siyavula open textbooks.**  
  guide · [www.siyavula.com/read/za/mathematics/grade-12](https://www.siyavula.com/read/za/mathematics/grade-12) · open access  
  Free CAPS-aligned textbook. The branded PDF is CC BY-ND (share unchanged only); the unbranded edition is CC BY (adaptation allowed with attribution). The unbranded edition is the one Togi could legally adapt from.
- **Abramson, J., et al. (OpenStax) (n.d.). *Precalculus 2e*. OpenStax, Rice University (CC BY 4.0).**  
  guide · [openstax.org/details/books/precalculus-2e](https://openstax.org/details/books/precalculus-2e) · open access  
  CC BY textbook covering functions, trigonometry and sequences beyond CAPS depth. Adaptable, with attribution.
- **Illowsky, B., Dean, S., et al. (OpenStax) (n.d.). *Introductory Statistics 2e*. OpenStax, Rice University (CC BY 4.0).**  
  guide · [openstax.org/details/books/introductory-statistics-2e](https://openstax.org/details/books/introductory-statistics-2e) · open access  
  CC BY statistics text for the statistics and probability strands, and for Dipalo's broader STEM scope.
- **Sasol Inzalo Foundation & Ukuqonda Institute (2017). *Mathematics Grade 9 Teacher Guide* (revised edition). ISBN 978-1-4315-2882-0. CC BY-NC 4.0.**  
  guide · local PDF supplied by Kaelo · open licence (non-commercial)  
  Chapter-by-chapter Grade 9 teacher notes with misconception blocks. The basis of the 28-node Grade 9 draft in [graph-audit-gr10-12.md](graph-audit-gr10-12.md#72-draft-grade-9-nodes-rebuilt-from-the-grade-9-guide). Printed page = PDF page − 7. Added 10 Dec 2026.
- **Siyavula (2012). *Everything Maths for Grade 10: Teacher's Guide*. ISBN 978-1-920423-09-4. With the DBE.**  
  guide · local PDF supplied by Kaelo  
  Front matter only has teacher notes (time allocation, assessment, a calculator diagnostic worksheet); the rest is solutions. Ideas and structure only. Added 10 Dec 2026.
- **Siyavula (2015). *Everything Maths Grade 10 Mathematics Teacher's Guide*, version 1.1 (CAPS).**  
  guide · local PDF supplied by Kaelo  
  A later edition in CAPS teaching order, with teacher notes for every chapter. The main Grade 10 source in the audit (e.g. similarity taught as §5.2 of trigonometry). Ideas and structure only. Added 10 Dec 2026.
- **Siyavula (2013). *Everything Maths Grade 11 Mathematics Teachers' Guide*, version 1 (CAPS).**  
  guide · local PDF supplied by Kaelo  
  Chapter teacher notes; source of the surds-for-special-angles and prime-factor exponent strategy findings. Ideas and structure only. Added 10 Dec 2026.
- **Siyavula (2013, rev. 2014). *Everything Maths Grade 12 Mathematics Teacher's Guide*, version 1 (CAPS).**  
  guide · local PDF supplied by Kaelo  
  Chapter teacher notes; carries the revision advice (Polynomials, p. 232). Ideas and structure only. Added 10 Dec 2026.
- **Lupetti, A. (n.d.). *Algebrica: a mathematical knowledge base*. algebrica.org; source on GitHub (antoniolupetti/algebrica), CC BY-NC 4.0.**  
  web · [algebrica.org/](https://algebrica.org/) · open access  
  See the assessment in this file. Non-commercial licence: fine to read and to link to, and adaptation is allowed only while Togi and Dipalo stay non-commercial.

## Assessment: algebrica.org

Kaelo suggested this site. Reviewed 30 Nov 2026.

- **What it is:** a free, ad-free maths knowledge base written and edited by Antonio Lupetti, an engineer, since October 2023. It has about 300 entries, mostly university level (calculus, linear algebra, probability distributions, statistics, kinematics, and some ML such as backpropagation). There are LaTeX derivations and editable SVG diagrams, and a printed and digital "Monography" series is planned. Community contributions go through a supervised review.
- **Licence:** all content is **CC BY-NC 4.0**, and the source (Markdown, LaTeX, SVG, plus a "semantic JSON layer" of definitions, properties and theorems) is on GitHub at [antoniolupetti/algebrica](https://github.com/antoniolupetti/algebrica). You may copy and adapt it with attribution, but **not for commercial purposes**.
- **Fit with CAPS Grade 12:** partial. It's strong on the content behind Grade 12 functions, calculus, sequences, probability and statistics, at a more formal level than NSC. It isn't CAPS-structured and has no NSC-style exercises or memos. Euclidean geometry and finance are thin or missing.
- **How Togi and Dipalo could use it:**
  1. **Teacher and author reference:** a rigorous source when writing or checking Togi's own explanations. This is fine under any licence.
  2. **"Go deeper" links:** link out from a mastered topic to the matching Algebrica entry for curious learners. Linking needs no licence.
  3. **Graph inspiration:** its roadmap includes an "ontological model" and "interactive semantic graph" of concept relationships, with a JSON layer of formal structures. It's worth watching as a possible open concept graph for Dipalo's wider STEM scope, and as a comparison point for the PhD's knowledge-graph chapter.
  4. **Reusing content:** only while the product is non-commercial, with attribution and a note of changes. If Dipalo might ever charge or carry ads, don't copy Algebrica text or SVGs into it. Write our own and link instead, the same rule we follow for Gloss and Brilliant.
- **Verdict:** a useful reference and a "go deeper" source, not a content source for the app.


## Verification notes

- **Verified:** all DOIs resolve and match Crossref metadata, all arXiv ids match the arXiv API, and all web links returned HTTP 200 on 30 Nov 2026.
- **Not included:** Bloom's original *Learning for Mastery* (1968, UCLA *Evaluation Comment*), Koedinger et al. 1997 (*IJAIED*) and diSessa's knowledge-in-pieces papers. They're important, but I couldn't confirm a stable link for each. Find them through Google Scholar when you reach those themes.
- **To verify before citing:** the year and edition of *The Math Academy Way*, a working draft that keeps changing (cite the version date you read).
- **Preprints:** Henkel et al. 2024, Levonian et al. 2023, MathTutorBench, the LearnLM reports and Tutor CoPilot were arXiv preprints when checked. Look for a peer-reviewed version before citing them in the thesis.
- **Working papers:** the Khanmigo (NBER) and Nigeria (World Bank) studies are working papers, not yet peer reviewed.

