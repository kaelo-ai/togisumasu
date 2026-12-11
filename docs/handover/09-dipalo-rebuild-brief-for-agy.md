# 09 · Dipalo rebuild brief for AGY

*Owner: Kaelo Motaung. Read `01`–`08` first. This brief states requirements and constraints and lists the architecture questions for you to decide with Kaelo. It does **not** make those decisions for you.*

## 1. Your order of work (Kaelo's brief)

1. **Rebuild the app** — reproduce Togi's learning behaviour (§7) as Dipalo's foundation, on an architecture that meets §2.
2. **Full audit of the graph** against the resources and papers (§4).
3. **Design and architecture choices** for UI, UX and backend (§6), presented to Kaelo as options with trade-offs.

Suggested phasing inside that order:
- **Phase 0 — read and reproduce:** run Togi locally (`npm start`, Node ≥ 22.5; `npm test`). Use throwaway accounts, blank `RESEND_API_KEY`, email verification off. Export the graph (admin engine graph / `GET /api/admin/graph`, or `catalog.js`), KPs, tags and bank as data files.
- **Phase 1 — engine as a library:** port the deterministic engine (FSRS + FIRe, repair/shore-up, trace-down, competencies, gating) into a platform-neutral module with Togi's tests as the behavioural spec. It must run **on the device** for offline use.
- **Phase 2 — audit** (§4), then **content packs** (§2 offline).
- **Phase 3 — app shell, accounts, sync, freemium, AI explanations.**
- **Phase 4 — research instrumentation** (`08` §5) — but design the event schema in Phase 1; don't bolt it on.

## 2. Requirements

### Platform and performance
- **Mobile first.** Reference device: low-end Android Go phone, ~1 GB RAM, 8 GB storage, Android 11 Go (Vodacom's best-selling prepaid phone in early 2025; cheapest smartphone R399). Android is 82% of SA mobile web traffic.
- **Offline first:** at least the core loop works with no connection: today's session, lessons with Key idea cards, reviews, repairs, past papers and memos already downloaded, marking, FSRS scheduling, the knowledge map. Sync when online.
- **Low data:** text + SVG, not video. Questions and solutions measured in KB. Downloadable **content packs** per course/unit, delta updates. Self-host fonts and maths rendering (Togi loads MathJax and Google Fonts from CDNs — not acceptable offline). Consider a lighter maths renderer and pre-rendered SVG for fixed content.
- **Light:** small install; low memory; fast cold start; works with little free storage. Animations must be cheap (transform/opacity) with reduced-motion end states (DESIGN.md rules).
- **"World class":** polish, reliability (competitors' 1–2-star reviews are about crashes and logins), accessibility, clear voice.
- **Accounts:** low-friction sign-up (Patlisiso: "effort before the account"; first questions without sign-up; phone-number option) — but note POPIA and minors (`08` §4). Email delivery cannot be assumed (Togi TOG-31: sign-up works without an email that can't arrive).

### Freemium gating (Kaelo)
- **Free:** exam papers; the **first ~20% of each course**.
- **Subscription:** the rest of each course and **AI explanations**.
- **"You pay for the platform, not the course":** one subscription unlocks every course.
- **Decisions (11 December 2026, decided by Kaelo):**
  1. **"First 20% of a course" is measured in topics, not time.** For example, the first 20% of a course's topics, in course order, are free.
  2. **Exams and memos are free:** past papers, memos, and exam-style/mock exams. Mocks are counted as "exams" per Kaelo.
  3. **Gap repair cannot use content behind the paywall.** Precisely: for a free user, repair and trace-down may only serve free content, meaning (a) free topics, (b) Key idea cards that are free (see decision 6), and (c) exam papers and memos. When the real gap sits in paywalled content, the app shows it as **found but locked behind the subscription**, rather than serving it.
     - **Design implication for the engine:** trace-down must be **entitlement-aware**. The diagnosis (evidence, thresholds, which node the gap is on) stays the same for every user; the serving step filters by entitlement and returns "found, locked" for a paywalled target (see `04` §12). The entitlement check must work offline.
  4. **Reviews of free topics stay free forever:** yes.
  5. **Past-paper practice inside course quizzes (2012–2021 parts) is free:** yes.
  6. **Key idea cards are free if they fall within the first 20% of the course:** a card is free in a course when it is attached to, or reached by tracing from, one of that course's free first-20% topics. Kaelo: "If they fall within the first 20% of the course."
     - *Interpretation (AGY/handover, not stated by Kaelo):* for a card shared across topics, the card is **free in a course if any free topic in that course uses it**; it is paywalled in that course only if every topic there that uses it is paid. Entitlement to a card is therefore decided per course.
  7. **The exam-style step inside a lesson of a paid topic is free**, because it counts as an "exam". Kaelo: yes.
     - *Implication:* a free user can reach the exam-style step of a paid topic, but not that topic's lesson or teaching content (Key idea card opening the lesson, KP worked examples and practice), unless the topic is in the free first 20%. A Key idea card is free or locked by decision 6, not by the topic it happens to open. The entitlement check must therefore be able to open one step of a paid topic's lesson without opening the rest.
  8. **The problem of the day is free and public** (11 December 2026, decided by Kaelo).
- Status of the remaining freemium items (11 December 2026):
  - **Offline entitlement — AGY to decide** (delegated by Kaelo: "I don't know, AGY will figure that out"). Input for AGY: how long a subscription stays valid offline (the grace period), and how entitlement is verified without a connection. Options to weigh: a signed entitlement token stored on the device with an expiry and grace period, re-checked when the device next connects; how to handle a device clock the learner can change; and what a free user sees when a subscription lapses offline. It must fit the entitlement-aware trace-down in `04` §12 and the offline-first design (see also §6 item 6).
  - **Payment rails and price — study done, price not yet decided by Kaelo.** The pricing and cost study is done: see [10. Pricing and cost per user](10-pricing-and-cost-per-user.md). Kaelo's working idea was about R59/month. The study recommends keeping **R59/month as the headline price, with term and annual passes** (`10` §5.5), and proposes launch payment rails in `10` §3. The price is still not decided by Kaelo; the open pricing decisions are listed in `10` §5.6.
  - **Research participants and the paywall — still open.** Kaelo is not sure yet. Options to consider, from `08`: give all consented trial participants access regardless of payment, to avoid selection bias (`08`, Paper 2 note); design trials so consented participants get the study conditions regardless of payment (`08` §4 fairness); discuss with the ethics committee.

### AI explanations (subscribers only) and the "no LLM at runtime" rule
- **Togi's rule (updated 11 December 2026):** Togi's engine, scheduling, graph and content are rule-based, with no LLM: scheduling, locking, tracing, tagging, marking, questions and the public problem of the day are deterministic. LLMs are allowed only as **offline drafting aids that a person approves**. The one runtime LLM is the opt-in "Explain my mistake" tutor, grounded in the memo, worked solution, graph context and examiner misconceptions, with no personal data sent and every explanation logged. **It is switched on in live Togi** (confirmed by Kaelo, 11 December 2026).
- **Dipalo:** AI explanations are subscriber-only (decided by Kaelo). Keep the engine deterministic and offline. Choose how explanations are produced (decide with Kaelo):

| Option | How | Pros | Cons |
|---|---|---|---|
| A. Pre-generated, validated bank | Offline: for each item × common wrong answer/misconception, generate explanations, auto-check against the memo, teacher-review a sample; ship in content packs | Works offline; zero runtime cost; consistent with "no LLM at runtime"; auditable | Can't respond to novel answers; pack size; review effort |
| B. Live grounded calls | Online: retrieve graph state + memo + misconceptions; LLM explains; validate (answer consistency, no new final answer contradicting memo) before display | Personal; handles novel errors; matches Togi's tutor and the PhD RCT design | Needs data and connection; per-call cost; latency on 2G/3G; safety monitoring |
| C. Hybrid | A by default (offline), B when online and the answer isn't covered | Best coverage | Two pipelines to maintain |

  Whatever you choose: ground in the memo (memo = source of truth); diagnose before explaining (Wang et al. 2024); never just hand over the answer (Bastani et al. 2025); log the variant and context (`08` §5); label AI content; let learners flag; no names/contacts to providers; check quality per language before using non-English.

### Content rules carried over from Togi (non-negotiable unless Kaelo changes them)
1. **Dipalo memos are the source of truth** for answers and marking.
2. **Pre-2022 NSC papers are for practice; November 2022 onwards are exam-only** (full mocks). Enforce this in the data layer, as Togi does with SQL constraints/views, so no query can mix them. Exam questions are never added to practice.
3. **OpenStax, Siyavula, CK-12 and Mind the Gap are for ideas and structure only.** Their text never goes into the app. (Siyavula is CC BY, but the rule is stricter: no copied text.) Teacher guides are for checking only.
4. **Key idea cards open with Dipalo's own animation or graphic.**
5. **Geometry diagrams mark every given and used fact** (and the angle asked for).
6. **Never show university names** in the app.
7. Generators must not copy 2022+ exam papers; no unvetted model text goes into the live bank.
8. Withdrawn-syllabus questions (e.g. 2012–2013 linear programming, transformation geometry) stay flagged out of use.
9. Sketches, proofs and written explanations are shown with the memo answer and not auto-marked unless a deterministic checker exists (statement–reason chains have one).

## 3. Open product questions for Kaelo

- Which subjects and grades at launch? (Vision: Maths, Physical Sciences, Life Sciences, Grade 10 to first-year university; research says first 6 months = Grade 12 exam prep, English first.)
- IEB as well as CAPS?
- Languages after English, and when?
- Will Dipalo show a Grade 9–11 **course**, or keep lower grades as a hidden Key-idea layer as Togi does?
- Teacher/school dashboards in v1 or later?
- WhatsApp/SMS review channel?
- Relationship between Togi accounts/data and Dipalo (Togi stays personal; migrate nothing by default?).

## 4. Graph audit checklist (AGY's second job)

Use the method in `05` §6 and Togi's notes as the baseline.

- [ ] Export Togi's graph (141 nodes, 325 topic-level links, KPs, key prerequisites, `pre` vs support, weights, grades) and confirm counts match [minimal-support-report.md](../research/minimal-support-report.md).
- [ ] Re-check **topic order** per grade/term against CAPS FET (pp. 17–20) and Senior Phase (p. 117).
- [ ] Re-check every **"builds on" statement** in the guides against an edge (audit §4.2 table is the starting list).
- [ ] Re-verify every finding H1–H8, M1–M16, L1–L10 and fix P1–P18 against the code you rebuilt (audit §5, §7, §9).
- [ ] Decide the deferred **L6** (coarse bank-skill → topic mappings in `caps.js` `SKILL_TOPIC`).
- [ ] Review the judgement calls: `trig-3d` → Pythagoras 0.4; inverse → basic graphs as support; `euc-revision` linked not split (P9); J6 multi-step genre list.
- [ ] Re-run the minimal-support audit; keep **0 cycles, 0 dangling ids, 0 unreached lower nodes, 0 tags outside closure**, 8 accepted redundant `pre` (or re-decide J2 for Dipalo's course structures).
- [ ] Re-check all **824** practice parts' exam coverage against memos ([exam-coverage.md](../content/exam-coverage.md)); re-check Key-idea tags (233 parts) and skill tags (748 parts) by sampling, and rule false positives.
- [ ] Manually review Patlisiso's **2016–2024 keyword-based skill mapping** (909 rows) before relying on it.
- [ ] Cross-check against the three KG papers' ideas (minimal support, de-duplication, competency layer) and against Math Academy's design (KPs, key prerequisites, encompassing weights).
- [ ] Check for missing key concepts against algebrica.org's graph (link-only cross-check; copy nothing).
- [ ] Extend the method to **Physical Sciences and Life Sciences** (their diagnostic evidence is in `/workspace/research/learners/nsc_deep_dive/`); 28% of PS examiner recommendations are maths skills, so cross-subject support links matter.
- [ ] Record every decision with date, who, reasoning, evidence and before/after numbers.

## 5. What to keep, change or drop from Togi

| Keep (the ideas) | Change | Drop / don't port |
|---|---|---|
| One global graph, courses as slices | Normalise the per-user JSON progress blob into syncable records (events + derived state) | Zero-dependency vanilla-JS monolith (`public/index.html` + 4,000-line generator files) as an architecture |
| `pre` locks / support never locks; no-relock guard | Move engine to a shared, tested library usable on device and server | CDN MathJax/Google Fonts |
| Staged KPs with key prerequisites | Content as versioned, downloadable packs | Server-only question generation (Togi generates on the server, with a small browser cache) |
| FSRS-6 + FIRe as partial reviews; revlog; retention 0.85 | Instrument everything from day one (`08` §5) | Hard-coded single-machine SQLite deploy as the production plan (fine for Togi) |
| Trace-down with probe → card → return | Make thresholds configurable per experiment arm | — |
| Exam skills that steer but never lock | Fit thresholds (J5, JIT) from data | — |
| Deterministic marking incl. statement–reason chains; constraint-solved geometry figures | Rework for small screens and touch (Togi's practice is typing-first with six symbol shortcuts; a keypad was "a future decision") | — |
| Past-paper pools enforced in data; exam coverage audit | Extend to sciences | — |
| Key idea cards with own animations; given/used facts marked | Keep animations cheap on low-end devices | — |
| Problem of the day with repair path (public, deterministic) | Free and public in Dipalo too (decided by Kaelo, 11 December 2026); can double as the free acquisition hook | — |
| XP as effort, never mastery; honest gamification | Data/airtime rewards (sponsor-funded) to validate | — |
| Admin engine graph with learner overlay; audit log | Also lock the admin page itself, not only its data API | — |
| Minimal-support audit in CI | Generalise to any subject graph | — |
| Dated decision records in docs | Keep — Kaelo wants them for the PhD | — |

## 6. Open architecture questions for AGY (decide with Kaelo; options, not decisions)

1. **Client technology.** Options: (a) native Android (Kotlin) first; (b) cross-platform (Flutter, React Native, Kotlin Multiplatform); (c) installable PWA with service worker. Trade-offs: install size and performance on 1 GB RAM devices; offline storage limits and reliability (PWAs on low-end Android can have storage eviction); iOS later; code-sharing with the engine; app-store distribution vs no-install web access; developer velocity.
2. **Where the engine runs.** Device-only, server-only, or both (device authoritative offline, server reconciles). For offline-first, the engine must run on device; decide the language so one implementation serves both (e.g. TypeScript/JS shared, Kotlin Multiplatform, Rust/WASM core).
3. **Local storage and sync.** SQLite on device vs IndexedDB; append-only event log + derived state vs synced documents; conflict strategy across two devices (FSRS state is order-dependent — replaying events is safer than merging snapshots). Sync payload size budget.
4. **Content delivery.** Pack format (JSON + SVG? compressed?), versioning, deltas, pack size per unit, pre-rendered maths vs on-device rendering; which generated question types are produced on device (seeded generators) vs shipped.
5. **Backend.** Managed (e.g. Supabase/Firebase-like) vs own API (Node/Go/…) + Postgres; hosting in SA (latency, POPIA, possible zero-rating needs SA hosting); auth with phone/OTP vs email vs both; analytics pipeline for research exports.
6. **Payments and entitlements.** Google Play Billing vs carrier billing vs vouchers vs sponsor codes (payment rails and price: study done, not yet decided by Kaelo, see `10`); offline entitlement tokens and grace periods (**AGY to decide**, §2).
7. **AI explanation pipeline.** Option A/B/C in §2; provider choice and cost per subscriber; validation layer; caching.
8. **Maths input on small screens.** Free typing with shortcuts (Togi) vs a maths keypad vs structured input per answer form.
9. **Experimentation.** Feature flags and randomisation unit (learner, learner × node), assignment logging, offline-safe assignment.
10. **Observability on bad networks.** Crash reporting and performance metrics that respect data budgets.

## 7. What "rebuild the app" must reproduce (acceptance)

- Course map from one global graph; locking by `pre` only; support links never lock; started topics never relock after graph edits.
- KP lessons (worked example → 2 in a row), Key idea cards opening with own figures/animations, proof-chain ladder, exam-style step.
- Session order and caps; "All caught up".
- FSRS-6 reviews at retention 0.85 with Togi's rating rules; FIRe credit/penalty with Togi's constants; repair, shore-up, rate check.
- Trace-down evidence, probe, card, checks, return to origin; reproduce audit §9.1 scenarios A–D.
- Exam skills tracking and steering (J4–J6 rules).
- Quiz gating, practice/exam pools, mock exams, deterministic marking incl. statement–reason chains; memo worked solutions.
- Problem of the day with repair path.
- XP rules; knowledge map with memory fill, "Also refreshed", goal path.
- Admin: content, users, audit log, engine graph with learner overlay.
- Port Togi's tests as behavioural tests (about 760 at TOG-54) where the behaviour is kept.

## 8. Risks

| Risk | Mitigation |
|---|---|
| Rebuilding everything before validating demand | Ship the Grade 12 Maths core loop offline first; measure |
| Offline sync corrupts learner state | Event-sourced log, deterministic replay, tests on conflict cases |
| Low-end devices: memory, storage eviction, slow rendering | Test on a real Android Go device (Kaelo has an old Android phone) from week one; performance budgets in CI |
| Data cost kills engagement | KB-sized packs; Wi-Fi download prompts; measure data per session |
| AI explanations wrong or answer-giving | Memo grounding, validation, logging, flagging; Option A for offline |
| Paywall blocks the learning loop (gap repair locked) | Decided 11 Dec 2026 (Kaelo): repair and trace-down serve free content only; a gap in paywalled content is shown as found but locked. Build trace-down entitlement-aware (§2) |
| Content licensing (copying guide text) | Keep the "ideas and structure only" rule; review generated text |
| Exam-only papers leak into practice | Enforce in the data layer, as Togi does |
| Hand-tuned thresholds wrong | Log everything; fit from data (Papers 3, 6, 7) |
| Minors' data and POPIA | Consent/assent flows, minimisation, pseudonymous research exports, ethics approval before trials |
| Unverified market claims in pitches | Keep Patlisiso's caveats; present Dipalo as an evidence-based design, not a proven result |
