# Knowledge map: memory fill, visible implicit review and goal paths (TOG-39)

*Design note, December 2026. Overview: [review-system.md](review-system.md); scheduling is now FSRS ([fsrs-design.md](fsrs-design.md)). Code: `public/memory-map.js` (new), `public/mastery.js` (`overdueRatio`, `pickRecommendedFor`, goal-aware `pickNextTask`), `public/index.html` (graph, list, topic page, session summaries). Tests: `test/memory-map.test.js`.*

## What prompted it

Physics Graph describes three things on its [knowledge graph](https://physicsgraph.com/how-it-works/knowledge-graph) and [adaptive review](https://physicsgraph.com/how-it-works/adaptive-review-spaced-repetition) pages:

1. Topic nodes whose **fill level** shows estimated memory: they fill as you learn, drain as you forget, and refill when you review.
2. **Implicit review.** Reviewing a topic partly reviews its prerequisites, and their fill rises too. They credit Math Academy's FIRe for this.
3. A **minimum prerequisite chain** for any topic, instead of reading a course front to back.

Togi already had (2): FIRe in `Mastery.applyFire`, following *The Math Academy Way* (Skycak), ch. 29. What it lacked was any way to *see* (1), (2) or (3). The adaptive review page adds nothing to the scheduler that Togi doesn't already do (generated questions, variety, implicit review).

## What we built, and the evidence

| Change | Why (evidence) |
|---|---|
| **Memory fill on the map.** Each mastered topic in the graph is filled to its estimated recall. The list shows a small memory bar, and the topic page shows "Memory about 93% · next review in 4 days". A node is full just after a review, half full when its review is due, and keeps draining after that. | Open learner models, which show learners the system's estimate of their knowledge, support reflection and self-regulation (Bull & Kay, 2016; Bull, 2020). Showing an OLM improved learning outcomes in a tutor study (Long & Aleven, 2017). Forgetting is steep at first and then slows (Murre & Dros, 2015). It follows a power function better than an exponential (Wixted & Ebbesen, 1991). |
| **Recall model.** *(Superseded in TOG-40: the fill now reads FSRS retrievability straight from each topic's FSRS card. See [fsrs-design.md](fsrs-design.md).)* We use the FSRS power curve `R(t) = (1 + 19/81 · t/S)^-0.5`, with R = 0.9 at t = S (Ye, Su & Cao, 2022). S is the topic's current eased interval, and t is read from its due date. So when FIRe pushes a due date back, recall and fill rise. The fill maps recall 0.8–1 onto empty–full (since TOG-40 the floor is `2 × target retention − 1`, so a due topic is still half full at the 0.85 target). This is display and ordering only. The scheduler (levels, ease, FIRe) is unchanged. | It is a widely used, validated curve shape, and it needs no per-learner fitting. Reading t from the due date ties the picture exactly to the schedule, so the map can never disagree with what the app serves. |
| **Visible refill.** After a correct answer, Togi compares fill levels before and after for the topic and for every prerequisite that got FIRe credit. The session summary and the "All caught up" panel say "Also refreshed: Integer exponents… no separate review is needed." The next map view animates those nodes refilling (SMIL, skipped under reduced motion) and shows "↑ 2 topics refilled by your last practice". | It makes implicit review (FIRe; Math Academy) understandable, so learners know why they see fewer reviews. Informative feedback about the learner's own progress is the motivating part of gamified designs, more than points (Sailer & Homner, 2020). |
| **Shortest path to any topic.** Tap a topic in the graph, or open "Path here" on a topic page, to see the remaining chain in learnable order. It shows the time left (same 1 XP ≈ 1 minute numbers as `Pace`), how many course topics *aren't* needed, and any due reviews on the way. | Prerequisite structure (knowledge spaces; Doignon & Falmagne, 1985) means only the ancestors matter. For NSC exam preparation that is often far less than the whole course (16 of 89 topics in the screenshots). |
| **Set as my goal.** One goal per course, stored on the progress document (`progress.goals[courseId]`). The Today panel shows a goal bar ("5 of 16 topics on the path done · 11 to go, about 2 h") with a Next button. "Up next" and new-topic choice prefer the goal's path while any of it is open. Repairs, shore-ups, quizzes and due reviews still come first. | Specific, proximal goals raise effort and persistence (Locke & Latham, 2002). Effort rises as people near a goal (goal-gradient; Kivetz, Urminsky & Zheng, 2006). The bar measures the *path*, not the whole course, so progress is visibly fast. Progress bars that look slow can discourage people (Conrad et al., 2010). |
| **Lowest-memory reviews first.** Due reviews are now ordered by how overdue they are *relative to their interval* (`Mastery.overdueRatio`), which under the curve above is the same as lowest estimated recall first. Before, they were ordered by the earliest due date. This matters because sessions cap review work (`dueList().slice(0, 8)`). | When not everything can be reviewed, the item closest to being forgotten benefits most. Spacing effects depend on the gap relative to retention (Cepeda et al., 2006). This is the scheduler priority FSRS-style systems use. |

## What we skipped, and why

- **Per-learner fitted forgetting models** (FSRS parameter optimisation, half-life regression; Settles & Meeder, 2016). These need answer-time logging and much more review data per learner than Togi has. Revisit after the answer-time logging next step from TOG-38.
- **Showing implicit *penalties* as drains.** A visible drop on topics you didn't touch reads as punishment and adds noise. Penalties still move due dates, as before.
- **Points or XP for fill, or "unlock the map" rewards.** Extra game layers without information add little (Sailer & Homner, 2020), and XP already exists.
- **Forcing the order to the goal.** The goal only biases the choice of new work. It never skips repairs, reviews or the quiz, so mastery rules stay intact.
- **A new graph layout.** The existing layered layout already works on mobile with zoom. Fill and path highlighting fit into it.

## Content rules kept

This uses the single master topic graph (`pre` edges and catalogue `encompassing` weights) with no new content. Dipalo memos stay the source of truth for questions. No university names are shown.

## References (DOIs checked on Crossref, 5 Dec 2026)

- Bull, S. (2020). There are open learner models about! *IEEE Transactions on Learning Technologies, 13*(2), 425–448. https://doi.org/10.1109/TLT.2020.2978473
- Bull, S., & Kay, J. (2016). SMILI☺: A framework for interfaces to learning data in open learner models, learning analytics and related fields. *International Journal of Artificial Intelligence in Education, 26*(1), 293–331. https://doi.org/10.1007/s40593-015-0090-8
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. https://doi.org/10.1037/0033-2909.132.3.354
- Conrad, F. G., Couper, M. P., Tourangeau, R., & Peytchev, A. (2010). The impact of progress indicators on task completion. *Interacting with Computers, 22*(5), 417–427. https://doi.org/10.1016/j.intcom.2010.03.001
- Doignon, J.-P., & Falmagne, J.-C. (1985). Spaces for the assessment of knowledge. *International Journal of Man-Machine Studies, 23*(2), 175–196. https://doi.org/10.1016/S0020-7373(85)80031-6
- Kivetz, R., Urminsky, O., & Zheng, Y. (2006). The goal-gradient hypothesis resurrected: Purchase acceleration, illusionary goal progress, and customer retention. *Journal of Marketing Research, 43*(1), 39–58. https://doi.org/10.1509/jmkr.43.1.39
- Locke, E. A., & Latham, G. P. (2002). Building a practically useful theory of goal setting and task motivation: A 35-year odyssey. *American Psychologist, 57*(9), 705–717. https://doi.org/10.1037/0003-066X.57.9.705
- Long, Y., & Aleven, V. (2017). Enhancing learning outcomes through self-regulated learning support with an open learner model. *User Modeling and User-Adapted Interaction, 27*(1), 55–88. https://doi.org/10.1007/s11257-016-9186-6
- Murre, J. M. J., & Dros, J. (2015). Replication and analysis of Ebbinghaus' forgetting curve. *PLOS ONE, 10*(7), e0120644. https://doi.org/10.1371/journal.pone.0120644
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review, 32*(1), 77–112. https://doi.org/10.1007/s10648-019-09498-w
- Settles, B., & Meeder, B. (2016). A trainable spaced repetition model for language learning. *Proceedings of the 54th Annual Meeting of the ACL*, 1848–1858. https://doi.org/10.18653/v1/P16-1174
- Wixted, J. T., & Ebbesen, E. B. (1991). On the form of forgetting. *Psychological Science, 2*(6), 409–415. https://doi.org/10.1111/j.1467-9280.1991.tb00175.x
- Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of the 28th ACM SIGKDD Conference*, 4381–4390. https://doi.org/10.1145/3534678.3539081
- Skycak, J. *The Math Academy Way* (working draft), ch. 29 on FIRe. No DOI. https://www.justinmath.com/files/the-math-academy-way.pdf
- Physics Graph, "How the Knowledge Graph Works" and "Adaptive Review and Spaced Repetition" (accessed 5 Dec 2026). Used for ideas only, with no content copied.
