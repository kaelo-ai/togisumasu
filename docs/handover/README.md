# Dipalo handover pack (from Togisumasu)

*Prepared 11 December 2026 for Kaelo Motaung (Johannesburg) and for **AGY**, the AI coding agent that will build Dipalo. Source of truth: the Togisumasu repo at `main` = `157c674` (live as Fly v44), its `docs/research/` notes, and the research Kaelo's research agent Patlisiso did for Dipalo (November 2026). Branch: `tog55-dipalo-handover`.*

## What this pack is

**Togisumasu ("Togi")** is Kaelo's working prototype: a mastery-practice maths app for South African Grade 12 (CAPS / NSC), built between 30 October and 11 December 2026. From now on Togi is **Kaelo's personal app**. **Dipalo** is the new product, a research-based AI STEM learning app for African learners, and Togi is its **reference and inspiration**, not its codebase.

This pack tells AGY everything that was learnt building Togi: where it came from, the market, how the app and its engine work, how the knowledge graph was built and audited, the algorithms, the research behind it, and a concrete plan for Kaelo's PhD (target: 8 published papers). It ends with a rebuild brief.

## How AGY should use it

1. Read the files in order. `09` is the brief; everything before it is the evidence behind the brief.
2. **Treat Togi as a specification, not a codebase to port.** Togi is a zero-dependency Node + vanilla JS + SQLite web app. Dipalo has different constraints (mobile first, offline first, low data, freemium). Reuse the *ideas, data and rules*; choose the architecture yourself (see `09` section 6).
3. **Every number in this pack comes from a file in the Togi repo or from Patlisiso's research folders.** Where a fact could not be checked it is marked *(unverified)* or *(uncertain)*. Do not upgrade an unverified claim when you reuse it.
4. Your first job (Kaelo's order): **rebuild the app**, then **audit the graph in full against the resources and papers**, then propose **UI/UX and backend architecture**. The audit checklist is in `09` section 4 and the method in `05`.
5. Kaelo likes to decide through short question cards (about 3 options plus "something else"). Bring him decisions that way, with the trade-offs.

## Decisions recorded after the first version

- **11 December 2026, decided by Kaelo:** (1) "first 20% of a course" is measured in topics, not time; (2) exams (including mock exams) and memos are free, and gap repair may not serve paywalled content; (3) the optional "Explain my mistake" tutor is switched on in live Togi; (4) reviews of free topics stay free forever; (5) past-paper practice inside course quizzes (2012–2021 parts) is free; (6) Key idea cards are free if they fall within the first 20% of the course (shared-card rule is an interpretation, see `09` §2); (7) the exam-style step inside a lesson of a paid topic is free, as an "exam"; (8) the problem of the day is free and public. Recorded in [02 §10](02-market-similar-apps-and-gaps.md), [03 §7](03-how-togi-works.md), [04 §12](04-the-engine.md) and [09 §2](09-dipalo-rebuild-brief-for-agy.md).
- **Still not decided (11 December 2026):** offline entitlement is **AGY to decide** (delegated by Kaelo); the pricing and cost study is **done** ([10](10-pricing-and-cost-per-user.md)): it recommends keeping R59/month as the headline price with term and annual passes, but the price is **not yet decided by Kaelo** (open decisions in `10` §5.6); research participants and the paywall are **still open**. See [09 §2](09-dipalo-rebuild-brief-for-agy.md).

## Reading order

| # | File | What it covers |
|---|---|---|
| 1 | [01-origins-and-vision.md](01-origins-and-vision.md) | Where Togi started, its timeline, what we are working towards, Togi → Dipalo |
| 2 | [02-market-similar-apps-and-gaps.md](02-market-similar-apps-and-gaps.md) | Competitors actually researched, market gaps, Africa context, freemium model |
| 3 | [03-how-togi-works.md](03-how-togi-works.md) | Learner journey, courses, lessons, Key idea cards, reviews, past papers, problem of the day, mocks, admin, stack and deploy |
| 4 | [04-the-engine.md](04-the-engine.md) | Knowledge graph model, the two kinds of link, knowledge points, FSRS + FIRe, trace-down, past-paper tagging, exam skills, thresholds, data model (with diagrams) |
| 5 | [05-graph-construction-and-audit.md](05-graph-construction-and-audit.md) | How the graph was built from CAPS and teacher guides, the Grade 9 extension, the audits, and every dated decision |
| 6 | [06-algorithms.md](06-algorithms.md) | Every algorithm in Togi with pseudocode and file references, plus algorithms we could develop or contribute |
| 7 | [07-research-and-papers.md](07-research-and-papers.md) | Literature read, Patlisiso's findings, references |
| 8 | [08-phd-paper-plan.md](08-phd-paper-plan.md) | **Most important.** Eight paper plans, their order, ethics, and the logging Dipalo must build from day one |
| 9 | [09-dipalo-rebuild-brief-for-agy.md](09-dipalo-rebuild-brief-for-agy.md) | The rebuild plan, audit checklist, requirements, freemium gating, AI explanations, open architecture questions, keep/change/drop, risks |
| 10 | [10-pricing-and-cost-per-user.md](10-pricing-and-cost-per-user.md) | Pricing and cost-per-user study: Togi's costs today, cost per learner at scale, South African payment rails, benchmarks, verdict on R59/month, open pricing decisions (with the model in `assets/pricing-model.py`) |

## Where the source material lives

| Material | Location |
|---|---|
| Togi code and research notes | GitHub `kaelo-ai/togisumasu` (public repo), `main` at `157c674`. On Kaelo's Mac: `/Users/kaelo/projects/togisumasu` |
| Research notes (the PhD-facing record) | [`docs/research/`](../research/) — start with its [README](../research/README.md) |
| NSC papers, memos, taxonomy | [`data/nsc/`](../../data/nsc/) (28 November papers 2012–2025, P1 and P2, and their memos; `PROVENANCE.md`) |
| Dipalo's question bank ("mohlodi-bank") | Kaelo's Mac `~/wide-awake/mohlodi-bank` (canonical, per the Dipalo agent, 26–27 Nov 2026); a copy is on the shared box at `/workspace/mohlodi-bank`. Design doc `docs/DESIGN.md`, taxonomy `taxonomy/skills.json` and `topics.json` |
| Patlisiso's research | Shared box `/workspace/research/competitors/` (22 competitor profiles, positioning, device data, learning-science brief) and `/workspace/research/learners/` (10-year NSC deep dive, self-study evidence); NSC diagnostic CSVs in `/workspace/nsc/`. Kaelo has `dipalo-competitor-research.zip` and `dipalo-competitor-landscape.pdf` in his Mac's Downloads |
| Live Togi | https://togi.kaelom.xyz (also togisumasu.fly.dev) |

## Glossary

| Term | Meaning |
|---|---|
| **CAPS** | Curriculum and Assessment Policy Statement, South Africa's national curriculum (DBE) |
| **NSC** | National Senior Certificate, the Grade 12 "matric" exam. Maths has Paper 1 (algebra, functions, calculus, finance, probability) and Paper 2 (geometry, trigonometry, statistics) |
| **Memo** | The official marking guideline for an NSC paper |
| **Diagnostic Report** | The DBE's yearly examiner report on where candidates lost marks |
| **Topic / node** | A unit of the knowledge graph (e.g. `euc-chords`). Togi's graph has 141 nodes after TOG-53 |
| **KP (knowledge point)** | A staged part of a topic: worked example, then practice. Topics usually have 1–4 KPs |
| **`pre` link** | A prerequisite link. It **locks**: you can't start a topic until its `pre` topics are mastered |
| **Support link** | A weighted "uses" link. It **never locks**. Gap tracing and FIRe follow it |
| **Key idea** | A hidden lower-grade node (28 `g9-*` plus 3 `g10-*`) that appears only when tracing finds a gap there. Learners see "Key idea", never a grade |
| **FSRS** | Free Spaced Repetition Scheduler (v6), the memory model used for reviews (ts-fsrs library) |
| **FIRe** | Fractional Implicit Repetition (Math Academy's term): practising a hard topic gives partial review credit to the topics under it |
| **Repair** | A short refresher (2 correct in a row) after a failed review |
| **Shore-up** | One question on a key prerequisite that probably causes repeated misses |
| **Trace-down** | Following a miss down the graph to the prerequisite the question really relies on (TOG-53) |
| **Probe** | Two quick check questions on a Key idea before any teaching |
| **Exam skill / competency** | A cross-topic skill examiners mark (e.g. reasons in proofs, reading graphs). 9 of them; they steer reviews but never lock |
| **Minimal support** | For a Grade 12 topic, the smallest set of lower-grade nodes it rests on (the TOG-54 audit) |
| **Practice pool / exam pool** | NSC papers 2012–2021 are practice; November 2022 onwards are for full mock exams only |
| **potd** | Problem of the day: a public, deterministic past-paper question with a repair path |
| **XP** | Effort meter (~1 XP ≈ 1 focused minute). Never decides mastery |
| **TOG-nn** | Togi's task ids; most map to a PR |
| **Q-matrix** | Item × skill matrix from psychometrics; Togi's past-paper skill tags are one |
