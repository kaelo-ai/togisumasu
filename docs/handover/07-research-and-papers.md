# 07 · Research and papers

## 1. Togi's research notes (read these in the repo)

| Note | What it holds |
|---|---|
| [docs/research/README.md](../research/README.md) | PhD framing (Togi → Dipalo), 3–4 year arc, RQ1–RQ4, methods, ethics (minors, POPIA, AI, fairness, language), design milestones |
| [phd-kg-aware-ai-explanations.md](../research/phd-kg-aware-ai-explanations.md) | The core PhD idea: graph-aware AI explanations; interventions 2 (examiner misconceptions) and 3 (exam-driven scheduling); measures; what to log |
| [reading-list.md](../research/reading-list.md) + [references.bib](../research/references.bib) | 13 "start here" readings and 14 themes, DOIs verified; BibTeX for Zotero |
| [tutor-prompt-research.md](../research/tutor-prompt-research.md) | Literature behind "Explain my mistake" |
| [skills-misconceptions-exam-evidence.md](../research/skills-misconceptions-exam-evidence.md) | Skill tags as a Q-matrix; misconceptions; exam evidence in the learner model; algebrica.org verdict |
| [review-system.md](../research/review-system.md), [fsrs-design.md](../research/fsrs-design.md), [knowledge-map-design.md](../research/knowledge-map-design.md), [xp-design.md](../research/xp-design.md) | Reviews, FSRS, the map, XP, with trade-off tables and checked references |
| [exam-style-bridge.md](../research/exam-style-bridge.md) | The measured gap between practice and NSC questions |
| [just-in-time-prerequisites.md](../research/just-in-time-prerequisites.md) | Key-idea layer design, literature, how others do it, evaluation plan, decision records |
| [graph-audit-gr10-12.md](../research/graph-audit-gr10-12.md) | The graph audit against CAPS and five teacher guides |
| [skills-layer.md](../research/skills-layer.md), [minimal-support-report.md](../research/minimal-support-report.md) | Exam skills, minimal-support audit, J1–J6 |

## 2. The 13 "start here" readings (from reading-list.md; DOIs as listed there)

1. Skycak (2024). *The Math Academy Way* (working draft). https://www.justinmath.com/files/the-math-academy-way.pdf
2. Bloom (1984). The 2 Sigma Problem. https://doi.org/10.3102/0013189X013006004
3. VanLehn (2011). Relative effectiveness of human tutoring, ITS and other tutoring. https://doi.org/10.1080/00461520.2011.611369
4. Doignon & Falmagne (1985). Spaces for the assessment of knowledge. https://doi.org/10.1016/S0020-7373(85)80031-6
5. Corbett & Anderson (1994). Knowledge tracing. https://doi.org/10.1007/BF01099821
6. Dunlosky et al. (2013). Effective learning techniques. https://doi.org/10.1177/1529100612453266
7. Hattie & Timperley (2007). The power of feedback. https://doi.org/10.3102/003465430298487
8. Bastani et al. (2025). Generative AI without guardrails can harm learning. https://doi.org/10.1073/pnas.2422633122
9. Wang et al. (2024). Bridging the novice-expert gap (remediating maths mistakes). https://doi.org/10.18653/v1/2024.naacl-long.120
10. Henkel et al. (2024). AI tutor and maths achievement in Ghana. https://arxiv.org/abs/2402.09809
11. Spaull (2013). South Africa's education crisis. https://nicspaull.com/wp-content/uploads/2011/04/spaull-2013-cde-report-south-africas-education-crisis.pdf
12. DBE (2025). 2024 NSC Diagnostic Report, Book 1. https://www.education.gov.za/Portals/0/Documents/Reports/2024/2024%20NSC%20Diagnostics%20Book%201.pdf
13. Kraft (2020). Interpreting effect sizes of education interventions. https://doi.org/10.3102/0013189X20912798

Other key references used in design (all in references.bib): Ye, Su & Cao (2022) KDD; Su et al. (2023) TKDE (FSRS); Settles & Meeder (2016) ACL (half-life regression); Cepeda et al. (2008); Bull & Kay (2016), Bull (2020) (open learner models); Sailer & Homner (2020) (gamification); Brown & Burton (1978); Smith, diSessa & Roschelle (1994); Otero et al. (2024) arXiv:2412.03765; de la Torre & Chiu (2016); Cen et al. (2006) LFA; Maurya et al. (2025) arXiv:2412.09416; Oreopoulos & Low (2026) NBER w35620 (Khanmigo RCT); Kohavi et al. (2020); Lortie-Forgues & Inglis (2019); Adelani et al. (2024) (LLM maths in African languages).

## 3. The three knowledge-graph papers Kaelo shared (10 Dec 2026)

| Paper | What we took |
|---|---|
| Lobo-Santos & Borrego-Díaz (2025). Enhancing Mathematical Knowledge Graphs with LLMs. *Modelling* 6(3), 53. https://doi.org/10.3390/modelling6030053 (full text) | "Minimisation of hypotheses" → the minimal-support audit; KP-level edges; trace a miss to what *that question* relies on |
| Bian, Geng, Yang & Cheng (2025). AutoMathKG. arXiv:2505.13406 (full HTML) | One big graph; merge-or-add de-duplication (check Grade 9 nodes against existing ones); keep the learning graph acyclic; "problem uses theorem" ≈ past-paper tags |
| Xu & Che (2025). LLM-Powered Construction of Course Knowledge-Competency Graphs. ETAIC 2025, ACM, pp. 66–73. https://doi.org/10.1145/3766557.3766569 (**abstract only**; the ACM fetch got a 403) | Course as a slice of a discipline graph; a separate competency layer → Togi's exam skills |

All three use an LLM to *build* graphs. Togi's position: fine as an **offline drafting step a person approves**, never at runtime.

## 4. Patlisiso's research for Dipalo (18 Nov – 2 Dec 2026)

Read from the Patlisiso agent transcript and its output folders on the shared box.

| Deliverable | Where | Key findings |
|---|---|---|
| Research roadmap, phases A–G (problem evidence; learner/teacher voice; competitive landscape; learning science; market and access; funding and awards; synthesis) | Transcript, 18 Nov | Phases B, E (market sizing, willingness to pay, channels), F (funding tracker) and G were planned; outputs for B, E (beyond device data), F and G were **not found** in the sources read |
| NSC Maths: where matrics lose marks (2025, then 2016–2025) | `/workspace/nsc/` (`maths_failed_skills_2016_2025.csv` 909 rows; `maths_question_performance_2016_2025.csv` 216 rows; proposed skills); Page "NSC Mathematics: Where Matrics Lose Marks" | Persistent weaknesses (probability/counting weakest in 8 of 10 years; four issues flagged every year; assuming from diagrams; missing reasons); sequences and analytic geometry improved, finance and statistics worsened; 52 + 22 new skills proposed into mohlodi-bank (107 → 129 skills). 2016–2024 mapping keyword-based, needs review |
| Competitor deep dive (22 apps) | `/workspace/research/competitors/`; Page "Grade 12 Exam Prep: Competitor Landscape & NSC Evidence"; PDF in Kaelo's Downloads | See `02` |
| Learning-science methods (16 methods) | `competitors/learning-science-methods.md` | See `02` §6; slide corrections to VanLehn, De Simone, Dunlosky |
| Learners pass: NSC deep dive (Maths, PS, LS 2016–2025; 5,896 examiner comments) + self-study | `/workspace/research/learners/` | See `02` §7; no nationally representative data on matric study time → a Dipalo learner survey (300–500 learners across quintiles) would give original data |
| GNN knowledge-tracing reading list (2 Dec) | Transcript (sent to Kaelo) | Baselines first (BKT, DKT, Gervet et al. 2020: logistic regression beats deep models below ~1M interactions); GNN foundations (Hamilton; Kipf & Welling; PyTorch Geometric; Wu et al. survey); graph KT (GKT Nakagawa 2019 https://doi.org/10.1145/3350546.3352513; GIKT arXiv:2009.05991; AKT arXiv:2007.12324); pyKT arXiv:2206.11460; KT survey arXiv:2201.06953. **Advice: start with BKT or logistic regression on the prerequisite graph, log answers in pyKT format, try GKT/GIKT after a few thousand learners** |

Pitch framing Patlisiso proposed ("Why Dipalo wins"): Math Academy-style science for CAPS at a matric budget; a skill graph from 10 years of examiner evidence; step-level marking against the memo; an AI tutor that won't hand over answers; built for SA phones (offline packs, text and diagrams not video, WhatsApp/SMS review); honest gamification. **Present Dipalo as an evidence-based design, not a proven result.**

## 5. The Dipalo agent (context)

The Dipalo agent (id e6f40b54-…) briefed Patlisiso, extracted the NSC papers and memos into **mohlodi-bank** (28 November papers 2012–2025, each validated 150/150; 28 memos, mark-by-mark; official typos kept with notes), maintains the skill taxonomy, and built a competitive-landscape pitch deck (25 slides, Keynote/PDF; "Dipalo: Grade 12 Exam Prep, built for African learners' phones"; mokorotlo mark). Only its search results were read for this pack, not its full history.
