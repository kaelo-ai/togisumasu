# Research notes

This folder holds the research behind Togisumasu ("Togi") and the PhD it feeds into. Togi is a CAPS Grade 12 maths mastery app and the working prototype. The longer-term goal is **Dipalo**, a research-based AI STEM learning app for African learners. The PhD studies one question that both depend on: **does an AI explanation that knows where a learner sits in a knowledge graph help them learn and remember more?**

## What's here

| File | What it is | Use it when |
|---|---|---|
| [reading-list.md](reading-list.md) | A prioritised, verified reading list: 13 *Start here* items, then 14 themes, plus open textbooks and an assessment of algebrica.org | Planning what to read next, or writing the literature review |
| [references.bib](references.bib) | BibTeX for every item in the reading list, plus the references in xp-design, knowledge-map-design, fsrs-design and review-system | Importing into Zotero (*File → Import*), or citing in LaTeX or Word via Zotero |
| [phd-kg-aware-ai-explanations.md](phd-kg-aware-ai-explanations.md) | The PhD idea: research question, study designs, measures and interventions | Shaping a proposal, or deciding what Togi should log |
| [tutor-prompt-research.md](tutor-prompt-research.md) | The literature synthesis behind the current "Explain my mistake" prompt | Changing the tutor prompt |
| [skills-misconceptions-exam-evidence.md](skills-misconceptions-exam-evidence.md) | Skill review, NSC examiner misconceptions and exam evidence in Togi (from PR #35) | Working on the skill graph, tutor misconceptions or exam-driven reviews |
| [xp-design.md](xp-design.md) | How the XP system works (TOG-38): per-task XP at completion, the XP table, scaling, perfect bonus, guess penalty, the "All caught up" review stop, and how XP relates to mastery, with references | Changing XP, daily goals, the pace estimate or session stopping rules |
| [review-system.md](review-system.md) | **Start here for reviews.** How Togi's whole review system works in plain language: FSRS memory, ratings, FIRe, repair, the memory map, goal path, review order, the review log, defaults and fitting thresholds, XP, and a trade-off table for each choice | Understanding or explaining how reviews work, or deciding what to change |
| [fsrs-design.md](fsrs-design.md) | FSRS scheduling (TOG-40): why FSRS, the rating mapping, FIRe as partial reviews, the migration, the review log, the export, optimizer and benchmark scripts, and how much data fitting needs, with checked references | Changing review spacing, ratings, FIRe, the review log, or fitting FSRS weights |
| [knowledge-map-design.md](knowledge-map-design.md) | The knowledge map (TOG-39): memory fill from a forgetting curve, visible FIRe refills, shortest path to a topic, goals, and lowest-memory-first reviews, with what was skipped and checked references | Changing the course map, goals, review order or how memory is shown |
| [just-in-time-prerequisites.md](just-in-time-prerequisites.md) | **Approved 8 Dec 2026 and built in [PR #58](https://github.com/kaelo-ai/togisumasu/pull/58) (TOG-47).** Design (TOG-46) for a hidden layer of Grade 8–9 key ideas (Pythagoras first) that slide in only when repeated failures trace back to them: evidence from memos and diagnostic reports, the literature, how ALEKS, Math Academy, Khan and PLACEments handle missing foundations, trigger rule, starter bank and evaluation plan Ends with a dated decision record | Working on remediation, shore-ups, foundations below Grade 10, Key idea cards, or the potd repair path |
| [graph-audit-gr10-12.md](graph-audit-gr10-12.md) | **TOG-52, 10 Dec 2026; fixes built in TOG-53 (section 9: status per fix, the Pythagoras reproduction before and after, past-paper tags).** Audit of the Grade 10–12 part of the knowledge graph against CAPS and Kaelo's five teacher guides (Grade 9, two Grade 10 editions, Grade 11, Grade 12; Maths Lit not used): topic order and "builds on" statements with page refs, earlier-grade misconceptions, gap-diagnosis advice, 34 findings (8 high, 16 medium, 10 low) each re-checked against the guides, why a Pythagoras gap never surfaced, proposed edge fixes, a draft of 28 Grade 9 nodes rebuilt from the Grade 9 guide, and the decisions they need. Exported graph in the appendix | Changing any `pre` edge, key prerequisite, unit or grade; planning the Grade 9 layer; working on failure tracing |

**How to work with it:**
1. Read the *Start here* list in order and keep notes in Zotero.
2. When a paper changes what Togi should do, add a line to the relevant file here and open an issue for the change.
3. Add new readings to `reading-list.md` and `references.bib` together, only after checking that the DOI or arXiv link resolves.

> This repo is public. Keep anything personal, unpublished data, learner information, supervisor feedback and draft chapters out of this folder.

## Design milestones

Dated decisions that change how Togi models learning, newest first. Each entry links to the note that records the rationale.

- **10 December 2026 (later): one graph, two kinds of link, and trace-down (TOG-53).** Kaelo decided that `pre` locks and *support* never does, with tracing following both. Misses are traced down to what the question relies on, as far as 31 hidden Grade 9–10 nodes. Past-paper evidence counts only for tagged parts. New edges never relock a started topic. Record: [just-in-time-prerequisites.md, decision record](just-in-time-prerequisites.md#decision-record-10-december-2026-tog-53) and [audit section 9](graph-audit-gr10-12.md#9-status-after-tog-53-10-december-2026).
- **10 December 2026: prerequisites back to Grade 9, graph first (direction set, design open).** Kaelo's insight: the guides' advice not to spend too long on revision is a double-edged sword, because a learner can't learn effectively on top of prerequisites they don't understand. The trigger was a weak Pythagoras that the app never identified: after misses, the topics due were harder Grade 12 topics, not Pythagoras. He wants a Grade 12 learner to review only what they are struggling with, wherever it sits, and the graph's nodes and edges extended back to Grade 9 as a graph only, with no Grade 9–11 courses yet. First step: make the Grade 10–12 part correct. Record: [graph-audit-gr10-12.md](graph-audit-gr10-12.md), which explains the Pythagoras gap with code references (misses travel up, not down; exam misses give no evidence; few questions name Pythagoras; shore-ups target the wrong topic). The revision advice is in the Grade 12 guide (Polynomials, p. 232): "Be careful of spending too much time on revision. Learners should be familiar with these factorisation methods from Grade 10 and 11." The guides' answer to the double edge is short, targeted revision just before the step that needs it, which is what the just-in-time layer does from evidence. Still open: decisions D1–D5 and D7–D9 in that note, chiefly how lower-grade edges are stored so they never relock a course. Sources: Kaelo's teacher guides (Grade 9 Ukuqonda guide; Siyavula *Everything Maths* teacher's guides for Grades 10 (2012 and 2015 editions), 11 and 12), CAPS FET and Senior Phase, and three knowledge-graph papers (AutoMathKG; Xu & Che 2025; Lobo-Santos & Borrego-Díaz 2025).
- **8 December 2026: just-in-time foundations (Key ideas).** Kaelo approved a hidden layer of five Grade 8–9 foundations below the course: Pythagoras, fractions, signs, area and volume, and ratio. Each slides in only when repeated, tagged misses point at it and the course's own prerequisites are ruled out. The order is probe first, then the card. The learner sees the label "Key idea", never a grade. Inserted cards show on the map, and they never become prerequisites, so nothing relocks. This is the first part of the graph that lies outside the course. For the PhD, it adds a testable intervention between "in-graph shore-up" and "AI explanation". Record: [just-in-time-prerequisites.md, decision record](just-in-time-prerequisites.md#decision-record-8-december-2026). Build: [PR #58](https://github.com/kaelo-ai/togisumasu/pull/58). Still open: tuning the trigger numbers, and whether offline LLM proposals for new foundations are allowed.

## PhD framing: from Togi to Dipalo

- **Togi (now):** a single-subject prototype. It has a hand-built topic graph, mastery-based progression with spaced review (FIRe), NSC past papers tagged to 136 skills, examiner misconceptions from the NSC Diagnostic Reports (2016-2025), and a memo-grounded LLM tutor that sees the learner's position in the graph.
- **Dipalo (goal):** the same research-backed engine extended to the wider STEM curriculum, built for multilingual African classrooms, low-bandwidth phones, and the teachers who support learners.
- **The PhD sits between them.** Togi is where the interventions are built and first tested. Dipalo is where they're tested at scale in schools. The thesis contributes evidence about *which* AI explanation design improves learning and retention, and *for whom*.

## A 3-4 year arc

| Phase | Roughly | Main work | Output |
|---|---|---|---|
| 1. Foundations | Year 1 | Systematic literature review (mastery learning, knowledge spaces and tracing, feedback, LLM tutors, SA maths education). Find a supervisor and refine the questions. Apply for ethics clearance. Add logging to Togi. | Lit review chapter, research proposal, ethics approval |
| 2. Prototype studies | Year 1-2 | Offline evaluation of explanation quality (expert and rubric ratings), then small in-app A/B studies with volunteer learners. | 1-2 conference papers (e.g. AIED, EDM, L@S, LAK) |
| 3. Field trials | Year 2-3 | Pilots in South African schools with Dipalo, then a larger randomised or quasi-experimental trial over at least one school term. Include teacher interviews. | Main empirical chapter(s), a journal paper |
| 4. Synthesis | Year 3-4 | Analysis, design principles for graph-aware AI feedback, and the thesis. | Thesis, a design-principles paper |

## Candidate research questions

1. **RQ1, explanation design:** does a knowledge-graph-aware AI explanation (course, topic, nearby prerequisite mastery) improve near-transfer and delayed retention more than a generic AI explanation, or the worked solution alone?
2. **RQ2, misconception grounding:** does giving the tutor examiner-reported misconceptions for the skill (from the NSC Diagnostic Reports) improve how accurately it diagnoses errors, and does that lead to better learning?
3. **RQ3, exam-driven scheduling:** when mock-exam misses feed back into mastery (repairs and earlier reviews on the topics involved), do learners score better on later exam-style items than when exams are only reported?
4. **RQ4, context:** how do learners and teachers in South African schools, including multilingual learners, use and trust AI explanations, and what conditions make them work (engagement, language, devices)?

## Possible methods

- **In-app A/B experiments:** randomise per learner (not per request) to avoid contamination, pre-register the hypotheses, and log the prompt variant with every explanation (see Kohavi et al. 2020; Heffernan & Heffernan 2014).
- **Quasi-experimental designs:** where randomisation isn't possible, e.g. whole schools, use matched comparison groups, difference-in-differences or regression discontinuity around mastery thresholds.
- **Design-based research:** iterative cycles of design, deploy, analyse and refine in real classrooms, which matches building Dipalo while studying it (Design-Based Research Collective 2003; McKenney & Reeves 2018).
- **Explanation quality ratings:** expert teachers and a validated rubric (e.g. Maurya et al. 2025) rate a sample of explanations for correct diagnosis, memo agreement and prerequisite relevance, with an LLM grader checked against the human ratings.
- **Learning analytics:** mastery time, repairs, review pass rates and forgetting curves from Togi's logs (knowledge-tracing models).
- **Qualitative:** learner think-alouds and teacher interviews for RQ4.
- **Interpreting effects:** benchmark against Kraft (2020) and plan power with Lortie-Forgues & Inglis (2019).

## Ethics notes

- **Minors:** most Grade 12 learners are 17-18, and Dipalo will reach younger learners. Research with under-18s needs university ethics clearance, consent from a parent or guardian, the learner's own assent, and usually Department of Basic Education and provincial approval before going into public schools. Plan for this early, since approvals take months.
- **POPIA:** the Protection of Personal Information Act 4 of 2013 treats children's personal information as a special category (sections 34-35), so processing it needs consent from a competent person or another lawful basis. Collect only what's needed, pseudonymise learner IDs in analysis data, keep data in secure storage with a retention limit, and record a data-processing purpose for the study.
- **AI-specific:** don't send learner names or contact details to the LLM provider (Togi already doesn't). Tell learners when they're seeing AI-generated content, and keep the memo as the source of truth. Monitor for harmful or wrong explanations and give learners a way to flag them. Consider UNICEF's *Policy guidance on AI for children*.
- **Fairness:** A/B tests must not withhold something already known to help. Keep the control condition at least as good as current practice (e.g. the worked solution), and offer the better condition to everyone after the study.
- **Language:** check explanation quality in the learner's language before using it in a trial. LLM maths reasoning is weaker in many African languages (Adelani et al. 2024).

*This is planning guidance, not legal advice. Confirm the requirements with the university's research ethics committee.*
