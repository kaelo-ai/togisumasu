# FSRS scheduling, FIRe as partial reviews, and the review log (TOG-40)

*Design note, December 2026. Code: `public/mastery.js` (`FSRS_CFG`, `fsOf`, `fsrsReview`, `ratingFor`, `partialReview`, `migrateProgress`, `logReview`), `public/vendor/ts-fsrs.umd.js`, `server.js` (`review_log`), `scripts/fsrs-export.js`, `scripts/fsrs-bench.js`, `scripts/fsrs-migrate-check.js`. Tests: `test/fsrs.test.js`, `test/api.test.js`.*

## Was Togi's review ML-based?

No. Before TOG-40, spacing was a hand-set ladder (1, 3, 7, 16, 35, 70 days) times a per-topic "ease" that moved in fixed steps. Nothing was learned from data. FSRS is a memory model whose 21 weights were fitted by machine learning on hundreds of millions of reviews. Open Spaced Repetition publishes them, together with the [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark) comparison and the [srs-benchmark-weights](https://huggingface.co/open-spaced-repetition/srs-benchmark-weights) dataset. Togi now uses FSRS with the default (population-fitted) weights. Fitting Togi's own weights is the later, data-driven step, and this PR sets up the logging it needs.

## Design in plain words

1. **One memory card per mastered topic.** Each card stores stability (how many days until recall falls to 90%), difficulty (1–10) and the last review date (`skill.fs`). Retrievability, the chance of recall right now, is computed from the card by ts-fsrs. The memory map from PR #51 now draws exactly this number.
2. **Answers become FSRS ratings** (`ratingFor`):
   - A miss is **Again**.
   - A hint, or a pass slower than 90 s, is **Hard**.
   - A quiz or NSC answer, or one with no timing, is **Good**.
   - A quick (≤ 45 s), unhinted pass that follows another quick clean pass is **Easy**.
   - A pass under 5 s (2 s in fluency sets) could be a lucky guess on multiple choice, so it is **Good, never Easy**. A fast miss is still Again.
3. **When the card changes:**
   - First mastery starts the card with a Good review. With the default weights the first gap is about 2–3 days; it was 1 day before.
   - A due review updates the card, and its new due date comes from FSRS at 90% target recall.
   - A failed due review is a lapse: stability drops and the topic goes into repair as before. Finishing the repair (2 in a row) brings it back the next day, and the repair drills don't touch the card.
   - A miss on a topic that isn't due yet is also a lapse. It comes back within a day without going into repair, as before.
   - A correct answer before the topic is due isn't applied, because recall is near 100% then and FSRS would barely move. It is still logged.
   - Intervals are capped at 365 days (a school year).
4. **FIRe on top, as partial reviews** (`partialReview`). A success on an advanced topic moves each prerequisite's memory a fraction *w* of the way towards where a full Good review now would put it. Stability rises, the last-review date stays, and the due date moves by the same amount of time. *w* is the graph path weight × 0.85, and × 0.4 when the answered topic wasn't due. A failure moves the more advanced topics a fraction *w* (path weight × 0.5) towards a lapse. Implicit penalties still never cause a repair or change a level.
5. **Repairs, shore-ups, the quiz, exam evidence and XP are unchanged.** A test runs the same answers through migrated and unmigrated progress and checks that the XP awards, the XP log and the due dates are identical.

## Migration

Old progress has no cards. `fsOf` derives one on the fly, and `migrateProgress` (called when progress loads) writes it down:
- **stability** = the topic's current interval (ladder × ease), in days;
- **last review** = due date − interval, so recall at the existing due date is 90%;
- **difficulty** = 5 at ease 1, lower for a higher ease and higher for a lower one;
- **due date, level, repair flag and everything else are untouched.**

Running the migration twice changes nothing. `scripts/fsrs-migrate-check.js` dry-runs it on any progress document and prints only counts, never topic ids or account data. On a realistic test document (5 mastered topics at levels 1–4 with different eases, one due date moved by FIRe, one overdue, a topic in repair, one half-learned, plus XP, quiz and goal state), every due date shifted by 0 ms and the mastered list was identical.

## Review log

Every direct answer, and every implicit review, adds one compact row to `progress.rlq`, which keeps the latest 300. Each progress save copies the queue into SQLite `review_log` (`INSERT OR IGNORE` on user, topic, time and kind). The server validates each row. The table is deleted along with the account (`ON DELETE CASCADE`), and it holds the account id but no other personal data. The fields are `Mastery.REVLOG_FIELDS`:

| Field | Meaning |
|---|---|
| topic, t | topic id; time (ms) |
| rating | 1 Again, 2 Hard, 3 Good, 4 Easy |
| state | FSRS state before the review: 0 new, 1 learning, 2 review, 3 relearning |
| elapsed, scheduled | days since the last review; days the topic had been scheduled for |
| ms | answer time, or null for implicit rows |
| kind, weight | 0 direct (weight 1), 1 implicit credit, 2 implicit penalty (graph weight) |
| mode, applied | review, practice, quiz…; whether the row changed the card |

## Offline scripts (not part of the app)

- `node scripts/fsrs-export.js --db <copy of togisumasu.sqlite> --salt <secret>` writes:
  - `revlog.csv` in the FSRS optimizer format (card_id, review_time, review_rating, review_state, review_duration);
  - `fsrs-items.json` for fsrs-rs.

  Card ids are salted hashes of (account, topic). Implicit rows are left out unless `--include-implicit`, because they are inferred rather than observed.
- `--optimize` fits FSRS-6 weights with `fsrs-rs-nodejs` if it is installed (`npm i --no-save fsrs-rs-nodejs`).
- `--benchmark` compares Togi's old rules with FSRS on **log loss, RMSE and RMSE(bins)**, the srs-benchmark metrics, using each card's first answer per day. The old rules never produced probabilities, so they are scored with the same power-curve shape (90% at the end of each interval). That is the fairest reading of them, not a fitted model.

## What's needed before fitting weights

FSRS (and the optimizer) uses one review per topic per day. Anki asked for 400 such reviews before fitting (1,000 in older versions). Since 24.06 it fits partially (only the four initial-stability weights) on less data, and runs a health check once there are more than 300 items ([Anki/fsrs4anki tutorial](https://github.com/open-spaced-repetition/fsrs4anki/blob/main/docs/tutorial.md); Anki `rslib/src/scheduler/fsrs/params.rs`). A Togi course has about 90 topics, so one learner produces only a few hundred first-of-day reviews over several months. The practical plan:
1. **Now:** FSRS default weights, plus logging.
2. **At about 1,000 pooled direct reviews** (across learners, after first mastery): run `--benchmark` to see whether FSRS beats the old rules on Togi data.
3. **At several thousand pooled reviews:** fit one set of Togi-wide FSRS-6 weights with `--optimize`, check them with `evaluateWithTimeSeriesSplits`, and ship them as a constant only if log loss and RMSE(bins) improve.
4. **Per-learner weights:** only for learners with 400+ first-of-day reviews of their own.

## Risks and choices

- **New masteries come back after about 2–3 days instead of 1.** The FSRS default first Good interval is longer, and passed reviews generally space out faster than the old ladder.
- **FSRS works in whole days** (ts-fsrs `date_diff`), so the memory fill changes once a day rather than continuously.
- **FIRe-shifted due dates.** Where FIRe had already moved a due date, the derived last review is later than the real one. Recall at the due date is still 90% by construction, so this errs towards later forgetting estimates for those few topics.
- **An early miss is now a full FSRS lapse**, which shortens later intervals more than before.
- **Bundle size.** ts-fsrs's UMD build is about 196 KB unminified. It is cached like the other static files.

## References (DOIs checked on Crossref, 5 Dec 2026)

- Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of the 28th ACM SIGKDD Conference on Knowledge Discovery and Data Mining*, 4381–4390. https://doi.org/10.1145/3534678.3539081
- Su, J., Ye, J., Nie, L., Cao, Y., & Chen, Y. (2023). Optimizing spaced repetition schedule by capturing the dynamics of memory. *IEEE Transactions on Knowledge and Data Engineering, 35*(10), 10085–10097. https://doi.org/10.1109/TKDE.2023.3251721
- Settles, B., & Meeder, B. (2016). A trainable spaced repetition model for language learning (half-life regression). *Proceedings of the 54th Annual Meeting of the ACL*, 1848–1858. https://doi.org/10.18653/v1/P16-1174
- Open Spaced Repetition. *srs-benchmark: a benchmark for spaced repetition schedulers/algorithms.* No DOI. https://github.com/open-spaced-repetition/srs-benchmark, with weights at https://huggingface.co/open-spaced-repetition/srs-benchmark-weights
- Open Spaced Repetition. *ts-fsrs* 6.0.1 (MIT). https://github.com/open-spaced-repetition/ts-fsrs. *fsrs-rs-nodejs* 0.10.0. https://www.npmjs.com/package/fsrs-rs-nodejs
