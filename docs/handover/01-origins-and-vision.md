# 01 · Origins and vision

## 1. Where it started

- **30 October 2026: first commit** — "Initial commit: Togisumasu math and stats practice". Togisumasu (研ぎ澄ます) means "to sharpen the mind". The first version was a self-hosted, zero-dependency mastery practice app for algebra, trigonometry and statistics, built to grow into college-level subjects ([README.md](../../README.md)). The same day it got a course map, mobile practice, account settings, admin question authoring and database-backed units, topics and prerequisites.
- **18–19 November 2026: Dipalo research begins.** Kaelo's Dipalo agent briefed his research agent **Patlisiso** with the Dipalo vision (quoted in section 3) and a phased research roadmap. Patlisiso produced the NSC diagnostic analysis, the competitor deep dive and the learning-science brief (see `02` and `07`).
- **20 November 2026: Togi becomes a Grade 12 CAPS app.** A master topic graph and the Grade 12 CAPS course; quizzes gated on mastered topics; 2022+ papers reserved for exams; statement-and-reason geometry marking; figures drawn from specs; official memos imported. The NSC past papers came from the Dipalo agent's extraction work (mohlodi-bank).
- **26 Nov – 11 Dec 2026:** Fly.io deployment in Johannesburg, the mastery engine, FSRS, the knowledge map, exam coverage, the Key idea layer, the Grade 9 graph and the exam-skills layer. The full timeline is below.
- **11 December 2026: end of the Togi journey.** Kaelo: "I think that's the end of the journey, from here we will deviate. Togi will be MY personal APP, but it will be used as reference and inspiration for Dipalo."

## 2. Timeline of milestones (from `git log`)

| Date | Milestone | Where to read more |
|---|---|---|
| 30 Oct | Initial app: practice, course map, admin authoring, DB-backed topics and prerequisites | [README.md](../../README.md) |
| 20 Nov | Master topic graph and Grade 12 CAPS course; quizzes gated on mastery; 2022+ papers exam-only; offline answer keys; statement–reason Euclid marking; SVG figures from specs; 2016–2025 memos | README "Grade 12 CAPS" |
| 26 Nov | Geometry figure solver (`euclid.js`), Resend email, Fly.io deploy (single Johannesburg machine) | [DEPLOY.md](../../DEPLOY.md) |
| 27 Nov | 2012–2015 papers and memos; **mastery engine v2**: staged knowledge points, key-prerequisite remediation, FIRe; staged CAPS lessons, core-first picking, weighted daily XP; adaptive spacing, optional placement, fluency rounds, rate check | README "How practice is scheduled" |
| 28 Nov | CAPS topic order; multi-path frontier lock; mock-exam redesign (accordion, timer, review, saved attempts); bookshelf courses page; finish-date estimate; animated Unit 0 geometry | — |
| 29 Nov | Go back to an earlier question; AI tutor gets course/topic/prerequisite context (PR #33); PhD research notes started | [phd-kg-aware-ai-explanations.md](../research/phd-kg-aware-ai-explanations.md) |
| 30 Nov | PhD reading list and BibTeX; skill review, examiner misconceptions in the tutor, exam misses feed mastery (TOG-24); AI-explanation admin log (TOG-26); quiz paper gating ramp; exam-style step; daily session cap (TOG-30); university names hidden | [reading-list.md](../research/reading-list.md), [skills-misconceptions-exam-evidence.md](../research/skills-misconceptions-exam-evidence.md), [exam-style-bridge.md](../research/exam-style-bridge.md) |
| 1–3 Dec | Sign-up without email (TOG-31); landing presents Togi as STEM (TOG-32); worked-example layout (TOG-33); label placement in figures (TOG-34); key-idea intro page (TOG-35); animations (TOG-36); worked memo solutions in quiz results (TOG-37) | — |
| 3 Dec | Per-task XP, guess penalty, "All caught up" stop (TOG-38) | [xp-design.md](../research/xp-design.md) |
| 5 Dec | Knowledge map with memory fill and goal paths (TOG-39); **FSRS-6** with FIRe as partial reviews and a review log (TOG-40); every past-paper part checked against memos and lessons, 13 gap KPs added (TOG-41); basic graphs before transformations (TOG-42) | [knowledge-map-design.md](../research/knowledge-map-design.md), [fsrs-design.md](../research/fsrs-design.md), [review-system.md](../research/review-system.md), [docs/content/exam-coverage.md](../content/exam-coverage.md) |
| 6 Dec | Picture questions for graphs (TOG-43); **problem of the day** with a repair path (TOG-44) | `potd.js` |
| 8 Dec | Redesign (TOG-45, [DESIGN.md](../../DESIGN.md)); **just-in-time Key idea cards** for five foundations (TOG-46/47, PR #58) | [just-in-time-prerequisites.md](../research/just-in-time-prerequisites.md) |
| 10 Dec | Geometry clarity: every given and used fact marked (TOG-48); real-pace finish date (TOG-49); key-idea animation registry (TOG-50); **statement-and-reason proof-chain ladder** (TOG-51, PR #62); **Grade 10–12 graph audit** against five teacher guides (TOG-52) | [graph-audit-gr10-12.md](../research/graph-audit-gr10-12.md) |
| 11 Dec | **Grade 9 graph, two kinds of link, trace-down, past-paper Key-idea tags, admin engine graph** (TOG-53, PR #64, Fly v43); **minimal-support audit and exam-skills layer**, decisions J1–J6 (TOG-54, PR #65, `157c674`, Fly v44) | [skills-layer.md](../research/skills-layer.md), [minimal-support-report.md](../research/minimal-support-report.md) |

## 3. What we are working towards: the Dipalo vision

As briefed by the Dipalo agent to Patlisiso on 18 November 2026 (Patlisiso transcript):

> "Dipalo is the app (AI STEM learning for Africa, Grade 10 to first-year university, Maths, Life Sciences and Physics, complementing the classroom). The first 6 months are Grade 12 Exam Prep built on past NSC papers, English first. The mission is to level the playing field for learners in poor schools so no child feels they're not smart enough. The ambition is to be the best, win awards and get funding."

From [docs/research/README.md](../research/README.md):
- **Togi (now):** a single-subject prototype with a hand-built topic graph, mastery-based progression with spaced review (FIRe), NSC past papers tagged to 136 skills, examiner misconceptions from the NSC Diagnostic Reports (2016–2025), and a memo-grounded LLM tutor that sees the learner's position in the graph.
- **Dipalo (goal):** the same research-backed engine extended to the wider STEM curriculum, built for multilingual African classrooms, low-bandwidth phones, and the teachers who support learners.
- **The PhD sits between them.** Togi is where interventions are built and first tested; Dipalo is where they are tested at scale.

### Kaelo's brief for Dipalo (11 December 2026, recorded faithfully)

- **AGY's order of work:** first rebuild the app and do a full audit of the graph against the resources and papers; then make design and architecture choices for UI, UX and the backend.
- **Mobile first**, with **offline support**: the app should work offline, or at least its core features should.
- **Target market is Africa:** not expensive phones; **not data hungry**; **light** — "but still world class".
- **Freemium:** things like **exam papers are free**; **early parts of each course are free** (about the **first 20%** of a course); the rest requires a **subscription**; **AI explanations only work for subscribers**. **"You pay for the platform, not the course."**
- **PhD:** target **8 published papers**; the field will be **AI, ML or applied data science**; the app falls under **EdTech**.

## 4. Togi → Dipalo: what carries over

| Togi has | Dipalo should |
|---|---|
| One global maths graph, Grade 9–12, courses as slices | Extend the same model across Maths, Physical Sciences and Life Sciences, Grade 10 to first-year university (Grade 12 exam prep first) |
| A hand-audited CAPS graph with dated decisions | Re-audit it in full (AGY's first job) and keep the decision log habit |
| 28 NSC Maths papers and memos (2012–2025), 824 audited parts | Reuse the bank (it originates in mohlodi-bank) and extend to the sciences |
| Rule-based engine: no model decides scheduling, locking, tracing, tagging or marking; the one runtime LLM is the opt-in "Explain my mistake" tutor, which is live in Togi | Keep the engine deterministic and explainable; add AI explanations, subscriber-only, as a separate, grounded layer (`09` §2) |
| Web app, online-first with a small offline cache | Mobile first, offline first, low data |
| Free personal app | Freemium: pay for the platform, not the course. Decisions of 11 Dec 2026 (Kaelo): free = first 20% of a course's topics in course order, plus exams and memos; gap repair never serves paywalled content; reviews of free topics, past-paper practice in course quizzes, Key idea cards within the free first 20%, the exam-style step of paid topics, and the problem of the day (free and public) are also free (`09` §2) |
| PhD hypotheses and logging hooks | Build the research logging from day one (`08` §11) |
