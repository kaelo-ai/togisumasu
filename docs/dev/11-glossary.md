# 11 Glossary

| Term | Meaning |
|---|---|
| **Togi** | Short name for Togisumasu, this repo and app (Kaelo's prototype). **Dipalo** is the broader later product; its pack is `docs/handover/` |
| **CAPS** | South Africa's Curriculum and Assessment Policy Statement. "CAPS course" = Grade 12 Mathematics (`gr12-caps`) |
| **NSC** | National Senior Certificate: the Grade 12 exam. Past papers are in `data/nsc/papers/` |
| **Memo** | The official marking guideline for a paper (the "Dipalo memo" in code comments, transcribed in the Mohlodi bank). The source of truth for answers |
| **Practice pool / exam pool** | Pre-2022 papers (practice, usable in quizzes) versus Nov 2022 onward (exam only, mock exams) |
| **Leaf / node** | A past-paper question tree node; leaves are the answerable parts (`nsc_nodes`, `is_leaf`). Each leaf has a memo key |
| **Topic** | A graph node a learner studies (`topics`); has a unit, a `pre` list, knowledge points |
| **Knowledge point (KP)** | A sub-skill inside a topic, taught as a worked example plus close variants; "staged" topics are split into KPs |
| **Unit** | A group of topics in a course (the Grade 12 course has 11 units, the algebra course 8). **Unit 0** is the default taught path of Grade 10 to 11 foundations (unit id `c0`), with an optional placement diagnostic |
| **Course** | A slice of the global graph (`courses`, `course_topics`): `algebra`, `gr12-caps` |
| **`pre` link** | A locking prerequisite. A topic opens when its `pre` topics are mastered |
| **`support` link** | A non-locking "leans on" link with a weight, used for gap tracing; never hides or locks anything |
| **Key idea** | A hidden Grade 8 to 10 foundation node (Pythagoras, fractions, signs, area and volume, ratio, plus the Grade 9/10 nodes) that appears as a short card only when evidence says it is a cause. Source `graph`, unit `kg` |
| **Trace-down** | Following a miss down the graph (`pre` and `support`) to the most likely missing Key idea |
| **JIT** | "Just in time": the Key-idea trigger, probe, card, checks and return-to-origin loop (`foundations.js`) |
| **Probe** | Two quick questions on a Key idea that decide whether to show its card |
| **Repair** | The state (`fix`) after a miss on a learned topic; clears after 2 correct in a row |
| **Shore-up** | A short review of a prerequisite queued when a topic keeps failing |
| **FSRS** | Free Spaced Repetition Scheduler (v6), the memory model for scheduling reviews |
| **FIRe** | Fractional Implicit Repetition: partial review credit or penalty passed down the graph to prerequisites |
| **Retention** | Target recall when a review is due; 0.85 here |
| **`lv`** | A topic's level (0 = not learned; higher = longer interval) in `progress.skills` |
| **XP** | Daily effort meter, about 1 point per focused minute; goal 20, 30, 45 or 60 |
| **Exam skill / competency** | One of 9 cross-topic abilities (e.g. reading graphs, geometry proofs with reasons) tracked as evidence only; weak ones steer reviews |
| **Weak (skill)** | At least 3 evidence items and strength below 0.6 |
| **Coverage / held** | Whether a past-paper part has a matching lesson; uncovered parts are held back from quizzes |
| **Exam-style bridge** | Optional scaffolded exam-like items per topic (`exam-style.js`); never serves 2022+ papers |
| **Potd** | Problem of the day: one open past-paper question, public, no account, no model |
| **Quiz / mock** | A quiz mixes practice-pool parts for a topic set; a mock is a whole exam paper |
| **Explain my mistake** | The opt-in LLM explanation after a wrong answer |
| **TOG-NN** | Kaelo's ticket numbers (Linear-style); appear in commit messages, tests and research notes |
| **Mohlodi** | The sibling question bank repository the papers and memos were copied from |
| **AGY** | The coding agent/tool Kaelo hands Dipalo work to (see `docs/handover/`) |
| **Fly / `fly-deploy`** | Hosting, and the local-only branch used to deploy |
| **Snapshot (`snap.sh`)** | The read-only before/after hash of Kaelo's live progress used to prove a release changed nothing |
| **OrbStack** | The Mac's container tool that occupies port 3000 |
| **Answer audit** | `npm run audit:answers`: checks that reference answers satisfy the equation printed in the prompt |
| **Boot sweep** | `retireWrongAnswers`: at boot, retires stored questions whose reference answer fails their own equation |
| **Tutor guard** | The check in `POST /api/ai/explain` that stops the model defending a reference answer that fails the printed equation |

