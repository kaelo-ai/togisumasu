# 04 · The engine

*The engine is everything that decides what a learner sees next. It is **deterministic**: no model decides scheduling, locking, tracing, tagging or marking. (Togi's one runtime LLM is the separate, opt-in "Explain my mistake" tutor, which is live; see `03` §7.) Main code: `public/mastery.js` (scheduling, FIRe, repair, shore-up, CORE, config), `public/foundations.js` (Key ideas, trace-down), `public/graph-links.js` (support links, grades), `public/g9-nodes.js` (Grade 9–10 nodes), `catalog.js` (graph in SQLite, course projection, guarded migrations), `public/competencies.js` + `public/competency-map.js` (exam skills), `minimal-support.js` (audit), `prereq-tags.js` / `data/nsc/taxonomy/prereq-tags.json` (past-paper tags).*

## 1. The knowledge graph model

```mermaid
flowchart BT
  subgraph KG["Hidden Key ideas (unit kg, no course)"]
    P[g9-pythagoras]
    SIM[g9-similarity]
    LG[g9-linear-graphs]
  end
  subgraph C["Course topics (Grade 10–12)"]
    RT[right-tri] -->|pre| SA[special-angles]
    MD[midpoint-distance] -->|pre| CI[circles]
    LN[lines] -->|pre| MD
  end
  P -. support 0.x .-> MD
  P -. support .-> T3[trig-3d]
  SIM -. support .-> RT
  LG -. support .-> LN
  CI -.-> SK((exam skill:<br/>diagram-reading))
```

- **One global graph**, Grade 9 to 12: **141 nodes** after TOG-53 (the audit classes 42 as Grade 12 topics and 84 as lower-grade nodes; the remaining nodes have other grade bands — *exact breakdown not re-derived*) and **325 topic-level links** walked by the audit after J1–J6.
- **Nodes** = topics. Each has a unit, a **grade band** (`9`, `10`, `11`, `12`, or ranges like `9→10`, `10–11`), notes, and staged **knowledge points (KPs)**. 31 nodes are hidden Key ideas: 28 `g9-*` plus `g10-real-numbers`, `g10-measurement`, `g10-central-tendency`.
- **Two kinds of link** (decision D1, 10 Dec 2026):
  - **`pre` (prerequisite)** — **locks**. Stored in `topic_prereqs`. Must be acyclic. In a course, `pre` is projected to the course's members; a `pre` to a topic outside the course becomes a support link so tracing still follows it (finding H8).
  - **support** — a weighted "uses" link that **never locks or hides**. Stored in `topic_links` and `public/graph-links.js`; can be topic-level or KP-level (`kp.keyBelow`). Weight scale: 0.2 = used sometimes, 0.3–0.4 = often, 0.5 = the part is essentially that skill.
- **Key prerequisite per KP** (`keyPrereq` in `caps-kps.js`): the earlier topic that KP actually exercises (Math Academy's idea). Shore-ups target it.
- **Courses are slices**; a topic such as integer exponents exists once and can belong to several courses.
- **Relock guard:** newly added `pre` links are listed in a topic's `preNew` and `Mastery.lockingPre` drops them for any topic the learner has already started, so graph fixes never relock progress (decision D5).

## 2. Mastery and lessons

A topic moves: locked → open (all `pre` mastered) → learning (KPs) → mastered → (FSRS reviews) → lapse → repair → mastered. Config: `Mastery.LESSON` (`passCount` 2, `failsBeforeShore` 2, `maxRepairTries` 6).

```mermaid
stateDiagram-v2
  [*] --> Locked
  Locked --> Open: all pre mastered
  Open --> Learning: start
  Learning --> Mastered: each KP 2 in a row
  Mastered --> Due: recall ≤ 85%
  Due --> Mastered: pass review (FSRS rating)
  Due --> Repair: miss (lapse)
  Repair --> Mastered: 2 in a row
  Repair --> ShoreUp: 2 failed repairs
  ShoreUp --> Repair
```

## 3. FSRS memory model (TOG-40)

- **FSRS-6** via the official ts-fsrs library, **default weights**, **desired retention 0.85** (`Mastery.FSRS_CFG.retention`), max interval 365 days, no fuzz, no short-term steps.
- Card on `skill.fs`: stability `s`, difficulty `d`, last review `lr`, reviews `n`, lapses `l`, state `st`.
- **Answer → rating:** miss = Again; hint or pass slower than 90 s = Hard; quiz answer or untimed = Good; a second quick clean pass in a row = Easy; a pass under 5 s (2 s in fluency) is never Easy.
- Typical gaps if every review passes: ~4 days after mastery, then ~31, then ~173.
- **Migration:** pre-FSRS progress converts with every due date unchanged (stability = old interval / `intervalPerStability`).
- **Review log:** every answer and implicit review in FSRS revlog form (`progress.rlq`, ring buffer of 300, copied to `review_log`). `scripts/fsrs-export.js` exports and can run the optimiser offline; `scripts/fsrs-bench.js` benchmarks. **Nothing refits automatically.** Thresholds: ~400 own reviews for per-learner weights; 1,000 pooled to benchmark; several thousand pooled for a Togi-wide set, shipped only if log loss **and** RMSE improve.

## 4. FIRe: fractional implicit repetition

Config `Mastery.FIRE`: `directWeight` 0.75 (default weight of a direct prerequisite with no manual weight), `hopDecay` 0.7 per extra hop on default paths, `minWeight` 0.08, `creditScale` 0.85, `penaltyScale` 0.5, `earlyCredit` 0.4 (topic not yet due), `maxHorizonIntervals` 1.

- **Credit (down the graph):** a correct answer on topic T gives each ancestor A a **partial review** — A's stability rises part of the way towards a full Good review — with share = path weight × 0.85 (× 0.4 if T wasn't due). Never equal to a direct review.
- **Penalty (up the graph):** a miss on T gives each descendant D a **partial lapse** at half the path weight; due dates come sooner. Implicit penalties never start a repair.
- Both are logged as implicit rows. The map shows refills ("Also refreshed") but not drains.

## 5. Repair, shore-up and rate check

- Failed due review → **lapse** → **repair** (2 correct in a row), back the next day.
- Two failed repairs (or two misses on the same KP) → **shore-up**: one question on the KP's key prerequisite(s) ("Let's shore up X first"); if none listed, the direct prerequisites.
- **Rate check** (`Mastery.RATE`): accuracy < 50% over the last 6 tries also queues the shore-up.

## 6. Trace-down and Key ideas (TOG-47, TOG-53)

FIRe sends penalties **up**. Before TOG-53 nothing pulled a **lower** prerequisite forward except shore-ups to in-graph neighbours — which is why a weak Pythagoras never surfaced (audit §6). Trace-down is the deliberate downward step (decision D2).

**Evidence per answer** (`Foundations.traceOf`, `public/foundations.js` ~line 510). Each answer produces at most one row per target, keeping the strongest kind (`RANK`: tag 6, distractor 6, kp 5, key 4, g9pre 3, repair 2, edge 1, pre 0):

| Source | On a miss | On a correct answer |
|---|---|---|
| Question's `gaps` tags, or a Key idea's text cue in the steps/hint (`tag`) | +2 | −1 |
| Chosen multiple-choice distractor tagged with a misconception (`distractor`) | +2 | — |
| KP-level support link (`kp`) | +w | −w/2 |
| KP's `keyBelow` (`kp`) | +2 | −1 |
| KP's in-course key prerequisites (`key`) | +1 | −0.5 |
| Topic-level support links (`edge`) | +w | — |
| Topic's own `pre` (`pre`) | +0.5 | — |

Assessment modes (`quiz`, `test`, `nsc`, `exam`, `mock`) count **only tagged parts** (decision D3). Placement and JIT modes give no evidence.

**Trigger** (`Foundations.JIT`): score ≥ **3** within a rolling **21 days**, from at least **2** different questions, and in-graph causes ruled out — a probe waits only while a **related** key prerequisite (one that itself supports the Key idea) is due, in repair or queued. One probe per day, never inside a timed mock or quiz.

```mermaid
flowchart LR
  A[Miss on a Grade 12 KP] --> B[traceOf: tags, distractors,<br/>KP links, key prereqs, support, pre]
  B --> C{target is a Key idea?}
  C -- yes --> D{score ≥3, ≥2 questions,<br/>no related review pending}
  D -- yes --> E[Probe: 2 checks]
  E -- both right --> F[False alarm: reset,<br/>21-day cooldown]
  E -- any wrong --> G[Card: own figure, key idea,<br/>worked example, classic mistake]
  G --> H[Checks: 3 of ≤4, last two right]
  H -- pass --> I[FSRS card for Key idea;<br/>back to origin KP variant]
  H -- fail --> J[Retry tomorrow]
  C -- no, course topic --> K[score ≥3 → shore-up<br/>reason 'trace' if mastered]
```

Pythagoras before/after (audit §9.1): scenario A (three tagged past-paper misses) went from score 0 to 6 and a probe; C (four distance-KP misses) and D (alternating misses/right answers on `trig-3d`) now reach a probe; B was already working.

## 7. Past-paper tagging

Two offline, rule-based tag sets over the practice-pool parts and their memos, each with a `--check` mode that fails tests when stale. **No model runs at build time or runtime.**
- **Key-idea tags** (`scripts/tag-prereqs.js` → `data/nsc/taxonomy/prereq-tags.json`): 233 parts / 257 tags after J3, each with a reason.
- **Exam-skill tags** (`scripts/tag-competencies.js` → `public/competency-map.js`): topic-id rules, KP-name rules, exam-coverage type rules, and question-text phrases ("show that", "with reasons", "graph", "table", money and units). 218 KPs and 748 parts after J4/J6. Paper text is matched for phrases only, never copied into the app.
- **Bank skills** (`data/nsc/taxonomy/skills.json`, 136 skills with 2016–2025 examiner notes) map parts to topics via `bank_skill_map` (a Q-matrix; reviewed in `docs/skills-review.md`).

## 8. Exam-skills (competency) layer (TOG-54)

Nine skills: `proof-reasons`, `show-that`, `graph-reading`, `diagram-reading`, `algebra`, `modelling`, `data`, `multi-step` (narrowed, J6), `notation` (added, J4).

- **Tracking:** `progress.comp = { v:1, by: { skill: { h, m, n, t } } }`; strength = (hits+1)/(hits+misses+2) (a Beta(1,1) posterior mean); evidence **halves every 30 days**. **Weak** = ≥ 3 units of evidence and strength < 60%.
- **Steering:** (1) every second review of a mastered topic serves a part that exercises a weak skill, if the topic has one; (2) mixed review picks, with 60% probability, mastered not-due topics that exercise the weakest skills; (3) a **Practise** set of up to 6 questions from mastered, not-due topics.
- **Never** locks, relocks, schedules, repairs or awards XP by itself; skill evidence never touches `progress.skills`, FSRS, FIRe or XP (no double penalty).

## 9. XP (TOG-38)

Per task at completion: KP 6, topic without KPs 7, repair 5, review 2, shore-up 2, mixed 1/question (sets of 4), fluency 0.4/question (sets of 5), quiz 2/question + 1.2 per NSC mark. Accuracy bands scale the base (≥0.8 → 100%, ≥0.6 → 75%, ≥0.4 → 50%, else 25%); a perfect hint-free run of ≥2 adds 20%; rapid wrong answers cost XP. **XP never decides mastery**; a test checks migrated and unmigrated progress pay the same XP. ([xp-design.md](../research/xp-design.md))

## 10. Data model

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--|| progress : "one JSON document"
  users ||--o{ review_log : "FSRS revlog rows"
  users ||--o{ ai_explanations : logs
  units ||--o{ topics : contains
  topics ||--o{ topic_prereqs : "pre (locks)"
  topics ||--o{ topic_links : "support (weighted)"
  topics ||--o{ knowledge_points : staged
  courses ||--o{ course_units : ""
  courses ||--o{ course_topics : "slice of the graph"
  topics ||--o{ questions : "bank (FTS5)"
  nsc_papers ||--o{ nsc_nodes : "parts (leaves)"
  nsc_nodes ||--o{ nsc_node_skills : "bank-skill tags"
  nsc_node_skills }o--|| bank_skill_map : "skill → topic"
```

SQLite tables (from `CREATE TABLE` statements): `users`, `sessions`, `email_tokens`, `progress`, `review_log`, `admin_audit`, `units`, `topics`, `topic_prereqs`, `topic_links`, `knowledge_points`, `courses`, `course_units`, `course_topics`, `questions`, `nsc_papers`, `nsc_nodes`, `nsc_node_skills`, `nsc_figures`, `bank_skill_map`, `ai_explanations`, `ai_explain_offers`, `ai_usage`.

**Progress document** (per user, JSON): `skills` (per-topic state: level, due, `fs` FSRS card, repair `fix`, shore queue, answer counts `a`/`c`), `qz` (quiz deferrals), `rlq` (review-log queue), `jit` (Key-idea evidence, probes, cards, event log ≤ 80), `comp` (exam skills), XP log, goal, course goals. *For Dipalo this blob should become normalised, syncable records* (`09` §6).

## 11. Thresholds in one table

| Constant | Value | Where |
|---|---|---|
| Desired retention | 0.85 | `Mastery.FSRS_CFG.retention` |
| Max interval | 365 d | `FSRS_CFG.maxIntervalDays` |
| Guess time (never Easy) | 5 s / 2 s fluency | `FSRS_CFG.guessMs` |
| KP pass | 2 in a row | `LESSON.passCount` |
| Fails before shore-up | 2 | `LESSON.failsBeforeShore` |
| Rate check | < 50% over 6 | `RATE` |
| FIRe credit / penalty / early | 0.85 / 0.5 / 0.4 | `FIRE` |
| Default prerequisite weight, hop decay, min | 0.75, 0.7, 0.08 | `FIRE` |
| Core threshold | 28 | `CORE.threshold` |
| Key-idea trigger | score ≥ 3, 21 d, ≥ 2 questions | `Foundations.JIT` |
| Probe / checks | 2 / pass 3 of ≤ 4 | `JIT.probeN`, `checkPass` |
| Skill weak | ≥ 3 evidence, < 60% | `competencies.js` |
| Skill half-life | 30 d | `competencies.js` |
| Daily goal | 30 XP | `DAILY.goalXp` |

All are **starting values**, to be fitted once there is data (PhD Paper 3 and 6).

## 12. Dipalo: entitlement-aware repair and trace-down (decision, 11 December 2026, decided by Kaelo)

Dipalo adds a freemium gate on top of this engine. Kaelo decided that **gap repair cannot use content behind the paywall**:

- For a free user, **repair, shore-up and trace-down may only serve free content**: the free topics (the first 20% of the course's topics in course order), Key idea cards that are free, and exam papers and memos.
- When the trace finds the real gap in **paywalled content**, the gap is **shown as found but locked behind the subscription**, and its content is not served.
- **Which Key idea cards are free (11 December 2026, decided by Kaelo):** a Key idea card is free in a course if it falls within the first 20% of that course, i.e. it is attached to, or reached by tracing from, one of the course's free first-20% topics. *Interpretation (not stated by Kaelo):* a card shared across topics is free in a course if any free topic in that course uses it.
- **Reviews and exam-style steps (11 December 2026, decided by Kaelo):** reviews of free topics stay free forever; the exam-style step inside a lesson of a paid topic is free because it counts as an "exam", so a free user can reach that step but not the paid topic's lesson or teaching content.

**Design implication:** trace-down (and the repair, shore-up and Key-idea steps it triggers) must become **entitlement-aware**. Diagnosis stays the same for every user: the evidence rule and trigger thresholds in §6 are unchanged. Only the step that *serves* content checks entitlement, and a paywalled target is returned as "found, locked" instead of being opened. Because the engine runs on the device for offline use, the entitlement must be available offline too. How long a subscription stays valid offline, and how it is checked without a connection, is **AGY to decide** (delegated by Kaelo, 11 December 2026; `09` §2). A Key idea card served by trace-down is checked against the per-course rule above.
