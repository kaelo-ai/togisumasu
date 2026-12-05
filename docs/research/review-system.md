# How Togi's review system works, end to end

*Overview, December 2026 (TOG-38, TOG-39, TOG-40). This page is the map. The detail and the checked references live in [fsrs-design.md](fsrs-design.md) (memory model, ratings, migration, review log, fitting), [knowledge-map-design.md](knowledge-map-design.md) (the course map, goals and review order) and [xp-design.md](xp-design.md) (XP). Code: `public/mastery.js`, `public/memory-map.js`, `public/index.html`, `server.js`.*

## The short version

Once you master a topic, Togi remembers how well you know it and brings it back just before you would probably forget it. Doing harder topics also keeps their prerequisites fresh, so you don't have to review everything. When you slip, Togi repairs the gap first. The course map shows all of this. XP measures effort and never decides what you have mastered.

## 1. A memory card for every mastered topic

- Each mastered topic has a small FSRS card: **stability** (how slowly you forget it), **difficulty**, and when you last saw it. From that, Togi works out your **recall chance** right now.
- The model is FSRS-6 (the official ts-fsrs library, default weights). It is a trained memory model, not a hand-set ladder. Before TOG-40 the old ladder (1, 3, 7, 16, 35, 70 days times an "ease") did the spacing, and it learned nothing from data.
- A topic is **due** when your recall chance has fallen to the target, **85%** (one number, `Mastery.FSRS_CFG.retention`). Reviews were too frequent at 90%.
- **Ratings.** Each answer becomes an FSRS rating: a miss is *Again*; a hint, or a pass slower than 90 s, is *Hard*; a quiz answer or one with no timing is *Good*; a second quick, clean pass in a row is *Easy*; and a pass under 5 s (2 s in fluency sets) could be a guess, so it is never Easy.
- Typical gaps if you pass every review on time: about 4 days after mastery, then about 31, then about 173. The longest gap is 365 days.

## 2. FIRe: reviews that count twice

FIRe (Math Academy's "fractional implicit repetition") means a hard topic quietly reviews the easier topics under it.
- **Credit.** A correct answer on an advanced topic gives each prerequisite a **partial review**: its stability rises part of the way towards what a full Good review would give, and its due date moves later. The share is the graph weight × 0.85, and × 0.4 if the topic wasn't due. It never equals a direct review.
- **Penalty.** A miss gives the topics built on it a **partial lapse**: stability falls a little and the due date comes sooner, at half the graph weight. Implicit penalties never start a repair.
- Both are logged as implicit rows, so we can see what they did.

## 3. Repair and shore-up

- A failed due review is a **lapse**: stability drops and the topic goes into **repair**, a short refresher with 2 correct answers in a row. It comes back the next day, and the repair drills don't change the card.
- A miss on a topic that isn't due yet also counts as a lapse. It returns within a day, with no repair.
- A **shore-up** is one question on a key prerequisite that is probably causing repeated misses. Two failed repairs queue one.
- Quizzes and exam evidence can pull topics back in the same way. XP, quizzes and repairs work as they did before.

## 4. The memory-fill map

- Every mastered topic on the course map is drawn filled to its recall chance: full just after a review, **half full when it is due**, and emptier if you leave it. The list view has a small bar, and the topic page says, for example, "Memory about 93%, next review in 4 days."
- The fill reads the FSRS recall directly. It is for showing and ordering only. It changes the schedule nowhere.
- FSRS counts whole days, so the fill moves once a day.

## 5. "Also refreshed"

After a correct answer Togi compares each topic's fill before and after, and lists the prerequisites that FIRe credit refilled: "Also refreshed: Integer exponents… no separate review is needed." The next map view animates those nodes refilling. Implicit penalties are not shown as drains, because a visible drop on a topic you didn't touch reads as punishment and adds noise.

## 6. The goal path

- You can set one goal topic per course. Togi shows the shortest chain of prerequisites to it, in learnable order, with the time left, and a goal bar ("5 of 16 topics on the path done").
- "Up next" and new-topic choice prefer the goal's path while any of it is open. **Repairs, shore-ups, quizzes and due reviews still come first.** The goal never skips them.

## 7. Review ordering

Due reviews are served **lowest recall first**: how far past due a topic is, measured against its own interval (`Mastery.overdueRatio`). Sessions cap the review work, so this puts the topics closest to being forgotten first. Ties go to the earliest due date. When nothing is due, Togi stops with "All caught up" and asks what you want to do next.

## 8. The review log

Every answer and every implicit review adds a compact row in FSRS review-log form: topic, time, rating, state, days since last review, days scheduled, answer time, direct or implicit (with its weight), mode, and whether it changed the card. The progress document holds the latest 300, and each save copies new rows into the server's `review_log` table (account id only, deleted with the account). An offline script exports them and can run the FSRS optimiser. Nothing refits on its own.

## 9. Defaults and fallback

- Togi runs the **FSRS-6 default weights**, trained on Anki flashcard data, while there are few learners.
- **Nothing refits automatically.** Weights change only when a person runs `scripts/fsrs-export.js --optimize`, checks the result, and ships it in a reviewed PR. The fallback is always "stay on the defaults".
- Thresholds, counting only the first review of a topic each day:

| Step | About how many reviews |
|---|---|
| Per-learner weights | 400 of that learner's own |
| Benchmark old rules vs FSRS (log loss, RMSE) | 1,000 pooled across learners |
| One Togi-wide weight set | several thousand pooled, shipped only if log loss **and** RMSE improve |

- **Desired retention is the safe dial before there is data.** 0.85 now. Raise it for more reviews and less forgetting, lower it for fewer reviews and more forgetting. Existing cards keep their stability, so only future gaps change.

## 10. How XP relates

XP is the **daily effort meter** (1 XP is about a minute of focused work; goals are 20 to 60). It is paid per finished task: a due review or shore-up question is 2 XP, a knowledge point 6, a repair 5, and so on, scaled by accuracy, with a small bonus for a perfect run and a cost for rapid guessing. XP **never** decides mastery, ratings, due dates or what unlocks next. Moving to FSRS changed no XP award, and a test checks that the same answers pay the same XP on migrated and unmigrated progress.

## Trade-offs, choice by choice

| Choice | What it costs | Why we chose it | Reference |
|---|---|---|---|
| **FSRS instead of the old ladder** | A bigger dependency. New masteries come back in about 4 days, not 1. | The old rules never learned anything. FSRS gives a recall estimate that the map and FIRe both need. | Ye, Su & Cao (2022); Su et al. (2023) |
| **Default weights, trained on flashcards, used for maths** | A topic is not a flashcard, so spacing may be a bit off. | No Togi data yet, and fitting on a few hundred reviews overfits. The log lets us check later. | srs-benchmark; Settles & Meeder (2016) |
| **FIRe partial credit size** | Too big hides gaps (over-crediting). Too small makes you repeat reviews you didn't need. | Credit stays a fraction of a real review. Penalties are half-size and never repair. Both are tunable constants. | Skycak (2024), ch. 29 |
| **85% target vs workload** | About 15% of reviews are forgotten. Intervals are about twice as long as at 90%. | Reviews were too frequent. A miss is cheap: a repair is 2 correct answers. | Cepeda et al. (2008); Ye et al. (2022) |
| **Logging size and privacy** | A table, a few KB per learner. Offline learners lose rows past 300. | Account id, topic, time, rating and timing only. Deleted with the account. Exports use salted ids. | Open Spaced Repetition revlog format |
| **+196 KB for ts-fsrs** | Slower first load on a poor connection. | Unmodified official build, cached after the first load. Minifying could halve it later. | ts-fsrs (MIT) |
| **Memory map visibility vs noise** | A map that drains can feel like a to-do list, and it moves in day steps. Showing implicit penalties would add noise. | Showing learners the system's estimate helps reflection. We show refills and not penalties, and use no extra points or rewards. | Bull & Kay (2016); Bull (2020); Long & Aleven (2017); Sailer & Homner (2020) |
| **Goal path steering vs curriculum order** | A goal can skip topics the course would teach first. | It only biases new work, and never skips repairs, reviews or quizzes, so mastery rules stay intact. Specific goals raise effort. | Locke & Latham (2002); Kivetz et al. (2006); Doignon & Falmagne (1985) |
| **XP vs mastery** | XP can be gamed or chased. | XP is an effort meter, kept apart from mastery, with explained awards and small penalties. | Kerr (1975); Deci et al. (1999); Baker et al. (2004) |

## What we left out

Per-learner fitted weights (not enough data yet), half-life regression (Settles & Meeder, 2016), a drain animation for penalties, XP for fill, and forcing the lesson order to the goal. Each is explained in the design note it belongs to.

## References

All DOIs below were checked on Crossref on 5 Dec 2026; every entry is in [references.bib](references.bib).
- Baker, R. S., Corbett, A. T., Koedinger, K. R., & Wagner, A. Z. (2004). Off-task behavior in the cognitive tutor classroom: When students "game the system". *Proceedings of CHI 2004*, 383–390. https://doi.org/10.1145/985692.985741
- Bull, S. (2020). There are open learner models about! *IEEE Transactions on Learning Technologies, 13*(2), 425–448. https://doi.org/10.1109/TLT.2020.2978473
- Bull, S., & Kay, J. (2016). SMILI☺: A framework for interfaces to learning data in open learner models, learning analytics and related fields. *International Journal of Artificial Intelligence in Education, 26*(1), 293–331. https://doi.org/10.1007/s40593-015-0090-8
- Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science, 19*(11), 1095–1102. https://doi.org/10.1111/j.1467-9280.2008.02209.x
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627–668. https://doi.org/10.1037/0033-2909.125.6.627
- Doignon, J.-P., & Falmagne, J.-C. (1985). Spaces for the assessment of knowledge. *International Journal of Man-Machine Studies, 23*(2), 175–196. https://doi.org/10.1016/S0020-7373(85)80031-6
- Kerr, S. (1975). On the folly of rewarding A, while hoping for B. *Academy of Management Journal, 18*(4), 769–783. https://doi.org/10.2307/255378
- Kivetz, R., Urminsky, O., & Zheng, Y. (2006). The goal-gradient hypothesis resurrected. *Journal of Marketing Research, 43*(1), 39–58. https://doi.org/10.1509/jmkr.43.1.39
- Locke, E. A., & Latham, G. P. (2002). Building a practically useful theory of goal setting and task motivation: A 35-year odyssey. *American Psychologist, 57*(9), 705–717. https://doi.org/10.1037/0003-066X.57.9.705
- Long, Y., & Aleven, V. (2017). Enhancing learning outcomes through self-regulated learning support with an open learner model. *User Modeling and User-Adapted Interaction, 27*(1), 55–88. https://doi.org/10.1007/s11257-016-9186-6
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review, 32*(1), 77–112. https://doi.org/10.1007/s10648-019-09498-w
- Settles, B., & Meeder, B. (2016). A trainable spaced repetition model for language learning. *Proceedings of the 54th Annual Meeting of the ACL*, 1848–1858. https://doi.org/10.18653/v1/P16-1174
- Su, J., Ye, J., Nie, L., Cao, Y., & Chen, Y. (2023). Optimizing spaced repetition schedule by capturing the dynamics of memory. *IEEE Transactions on Knowledge and Data Engineering, 35*(10), 10085–10097. https://doi.org/10.1109/TKDE.2023.3251721
- Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of the 28th ACM SIGKDD Conference*, 4381–4390. https://doi.org/10.1145/3534678.3539081
- Skycak, J. (2024). *The Math Academy Way* (working draft), ch. 29 on FIRe. No DOI. https://www.justinmath.com/files/the-math-academy-way.pdf
- Open Spaced Repetition. srs-benchmark. No DOI. https://github.com/open-spaced-repetition/srs-benchmark (weights: https://huggingface.co/open-spaced-repetition/srs-benchmark-weights); ts-fsrs (MIT). https://github.com/open-spaced-repetition/ts-fsrs
