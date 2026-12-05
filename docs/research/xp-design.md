# How XP works in Togi (TOG-38)

*Research note, December 2026. Overview of the whole review system: [review-system.md](review-system.md). Code: `public/mastery.js` (`Mastery.DAILY.xp`, `taskXp`, `completeTask`), `public/session-plan.js` (`reviewItem`, `afterReviews`), `public/index.html` (feedback and the "All caught up" panel). Tests: `test/xp.test.js`, `test/session-plan.test.js`.*

## In one paragraph

XP is Togi's **daily effort meter**: one XP is about one minute of focused work for a serious (but not perfect) learner, and the daily goal is 20, 30, 45 or 60 XP. XP is earned per **task**, when the task is **finished**, not per correct answer. Each task is worth roughly the minutes it should take. How well you did scales the award, a perfect hint-free run earns a small bonus, and answers that look like rapid guessing cost XP. **XP never decides mastery or what unlocks next**: that is still done by the mastery rules (2 in a row per knowledge point, spaced reviews, repairs, FIRe). When your due reviews are done, Togi now stops and asks what you want to do next instead of quietly serving more questions.

## Why change it

Before TOG-38, every *correct item* earned a fixed amount (new 3, review 2, mixed 1, quiz 5, and so on), the moment it was answered. That had three problems:

1. **It rewarded items, not work.** Ten easy mixed-review hits earned the same as about three new-topic items, though they take very different effort.
2. **Nothing reflected quality.** A clean run and a struggle earned the same per hit, and rushing cost nothing.
3. **It invited the wrong habit.** Fixed XP per hit rewards answering fast, which is the behaviour Math Academy found it had to penalise ("XP hackers", Skycak 2024).

## What the research says

**Math Academy's design** (Skycak 2024, ch. "Incentivizing Quantity and Quality of Work"; Math Academy, *How it works* and *FAQ*):
- XP is calibrated so that 1 XP ≈ 1 minute of fully focused work for an average serious student, which makes a daily XP target meaningful.
- XP is earned on **completing a task** (lesson, review, multistep, quiz), and the amount depends on performance: *bonus* XP for perfect work, *full* XP for nearly perfect, *most* for passable, *a little* for nearly passable, *zero* for poor, and a *negative* penalty for blowing off a task. Lessons run to about 7-15 XP.
- Penalties exist because, without them, some students do easy tasks properly and guess through hard ones to fail out quickly. With penalties, those students' pass rates went from under 50% to over 90%, while students who tried properly almost never saw one. Penalties grow when the pattern repeats.
- Quizzes are graded, and missed topics become reviews. Advancement comes from passing tasks, not from XP.

**Gaming the system** (Baker et al. 2004; Baker et al. 2006): learners in tutoring systems systematically exploit feedback and hints to get through items without thinking, and that behaviour is linked to lower learning. The fix that works is to change the incentive so that gaming creates more work, not less.

**Detecting rapid guesses from response time** (Wise & Kong 2005; Wise & Ma 2012; Wise 2017; Wise & Kuhfeld 2020): a response much faster than anyone could read and solve the item is a "rapid guess". The normative-threshold method sets the cut-off at about 10% of the item's mean response time, capped at 10 s (NT10). Rapid guesses are correct at about chance rates, which validates the cut-off. NT10 under-flags somewhat, so a cut-off this short is conservative: it seldom catches an honest learner.

**Effortful retrieval is the thing to reward** (Roediger & Karpicke 2006; Bjork & Bjork 2011; Rohrer & Taylor 2007): testing yourself, desirable difficulties and interleaved (mixed) practice improve long-term retention even though they feel slower. So XP should pay for honest attempts at the right work, not for speed, and should not punish mistakes.

**Rewards and Goodhart risks** (Kerr 1975; Strathern 1997; Deci, Koestner & Ryan 1999; Hanus & Fox 2015; Sailer & Homner 2020; Pershan 2025): when a number becomes a target it stops measuring what it was meant to. Rewards that feel controlling can crowd out interest, and competitive leaderboards can lower motivation, while informational feedback helps. Gamification has small positive effects on learning on average, but the design matters. For Togi this means: keep XP an *effort meter* separate from mastery, explain every award, keep penalties rare and small, and don't add competition.

## The design

### What a task is, and when it pays

| Task | Finishes when | Base XP (expected minutes) |
|---|---|---|
| Knowledge point (a lesson part) | the part is passed (2 in a row after its worked example) | 6 |
| Topic without knowledge points | the topic is mastered (3 in a row) | 7 |
| Repair | the topic is repaired (2 in a row after the refresher) | 5 |
| Due review | its one question is answered | 2 |
| Shore-up (key prerequisite) | its one question is answered | 2 |
| Mixed-review set | 4 questions, or the session ends (paid pro rata) | 1 per question |
| Fluency set | 5 questions, or the session ends (paid pro rata) | 0.4 per question (2 a set) |
| Quiz | the results page | 2 per generated question, plus 1.2 per mark on an NSC question |
| Mock exam, diagnostic | (no XP, unchanged) | 0 |

Reading the worked example no longer pays 1 XP on its own: it is part of the knowledge-point task. Practice on a topic page counts as whatever the topic needs: a lesson part if it is new, a repair if it is in repair, a review if it is due, and mixed practice otherwise.

**Calibration.** Togi doesn't yet store per-answer times (they are only used in the moment to adjust review spacing), so the bases are documented defaults, not fitted values. They come from Togi's own timing settings and the exam:
- Togi treats an answer under 45 s as quick and over 90 s as slow (`Mastery.SPACING`), so a typical question is about 1-1.5 minutes.
- A knowledge point is a worked example (about 2 minutes) plus about 3 questions at 1.5 minutes, which comes to about 6.
- A fluency question has a 20 s target (`Mastery.FLUENCY`).
- An NSC paper is 150 marks in 3 hours, which is 1.2 minutes per mark.

These are about the same as the old per-item weights added up over a task (an old knowledge point was 1 + 2 × 3 = 7), so the 20/30/45/60 goals and the finish-date estimate keep their meaning. `Pace.remaining` (11 XP per unmastered topic, 6 per repair, 2 per due review) still fits the new bases.

### How performance scales it

Accuracy is right answers over attempts within the task.

| Accuracy | Share of base | Math Academy band |
|---|---|---|
| 80% or more | 100% | full |
| 60-79% | 75% | most |
| 40-59% | 50% | a little |
| under 40% | 25% | (MA gives 0, but MA cuts a failing lesson short; a Togi task always continues until it is passed, so honest struggle still earns a little) |

**Perfect run bonus:** every answer right, no hint, no "Show solution", no guess, and at least 2 questions: +20% of the base, at least +1 XP. Single-question tasks (one review) get no bonus, since one right answer isn't a "run".

Examples: a knowledge point passed 2 of 2, clean, is 6 + 1 = **7**. Passed at 3 of 5 it is 75% of 6 = **5**. A due review answered right is **2**; missed honestly it is **1**, and the topic goes into repair, which then pays its own 5.

### Quick guesses

- **What counts as a guess:** a *wrong* answer given in under 5 s (2 s on a fluency question), in line with the NT10 rule. "Show solution", the hint, and "I don't know" on a quiz are honest and never count. A slow wrong answer is an honest mistake and costs nothing.
- **Each guess** takes 1 XP off that task, and the task loses its perfect bonus.
- **A blown-off task** is one where guesses make up at least half the attempts. It earns **0**. If the next task is also blown off it costs **−1**, then −2, capped at −3. Any honest task resets the run.
- **Today's total never goes below 0.**
- The feedback line always says why, e.g. "Mostly quick guesses, so no XP this time. Take your time; honest mistakes never cost anything."

### Past progress is safe

XP is only ever added to *today's* entry in `progress.log`. Past days are never rewritten, so streaks, the pace estimate and Kaelo's history carry on unchanged. Open task tallies live in `progress.xpt` (at most 40, oldest dropped), and the blown-off run in `progress.xpLow`. Older progress documents without these fields work as they are.

### What you see

When a task finishes, the feedback shows a chip on the verdict ("+7 XP") and a line such as **Part complete +7 XP**, with "6 base · 2 of 2 right · perfect run +1" underneath. Questions in the middle of a task show no XP. The session summary and the quiz results show the XP earned.

## The review-done stop

Kaelo's request: *"If I have review due and I master the review, don't just let me continue... ask if I want to move on to today's session."*

**What used to happen:**
- On a topic page, a due review ("This counts as your review") passed, and then the page kept serving "Next question" as extra practice, without end.
- In a session with no new topic open, the session padded itself with mixed review up to its 12-24 question cap after the due reviews ran out.

**What happens now:**
- **"Just my reviews (N)"** on the Today card starts a review-only run. It serves repairs and shore-ups first, then each due review once, and never a quiz or new work.
- When nothing due is left, it **stops** and shows **All caught up**: what you did (reviews passed, repaired, still needs repair), the XP earned and today's total against your goal. Then it asks what next:
  - If new learning is open: **Start today's session** (primary), **Finish for today**, or **Keep practising**.
  - If not: **Finish for today** (primary) or **Keep practising**.
- **On a topic page,** passing a due review (or finishing a repair) now replaces "Next question":
  - with **Next review (N left)** if more are due,
  - or with the All caught up panel if that was the last one.
- **In a normal session** with no new topic open, once the reviews it started with are done, it stops with All caught up instead of padding with mixed review. A session that started with nothing due is still a mixed-review session, as before. "Keep practising" turns the stop off for the rest of that session.
- **When the daily goal is reached,** the session summary's primary button becomes **Finish for today**, and "Another session" moves to second place.

On phones, the panel's buttons stack full width.

## How this relates to mastery and advancement

| | Decides | Uses XP? |
|---|---|---|
| Knowledge points and topics | 2 in a row per part after its example (3 in a row for plain topics), then the topic is mastered and later topics unlock | No |
| Reviews | spaced levels (1, 3, 7, 16, 35, 70 days × personal ease); misses go to repair | No |
| FIRe | success on an advanced topic counts as partial review of the topics under it | No |
| Quizzes | missed topics go to repair | No (the quiz *pays* XP, but its effect on mastery is unchanged) |
| Daily goal, streak, finish-date estimate | how much focused work you're doing | Yes |

So the XP rework changes how effort is *counted*, not how learning is *judged*. A learner who guesses loses XP, but the mastery engine already treats the misses as misses.

## Suggested next steps (not built yet)

1. **Log answer times.** Store per-answer time and task kind, so the bases can be fitted to real data and the guess cut-off set per question type (NT10, or NT20 as Wise & Kuhfeld suggest). This is the biggest gap.
2. **Per-type guess thresholds.** Multiple choice can be answered faster than typed algebra, so one 5 s cut-off is a compromise.
3. **Soft quiz timing.** Math Academy counts slow quiz answers as needing review. Togi could flag answers well past a target time without failing them.
4. **Quiz retake.** After the repairs from a quiz are done, offer an optional retake on the same topics for XP, as Math Academy does.
5. **Check XP on the server.** XP is worked out in the browser and saved with the progress document. This is fine for now, but it would matter for any shared league or teacher dashboard.
6. **No leaderboards by default.** If competition is ever added, make it opt-in and league-based (Hanus & Fox 2015).
7. **Refit the pace estimate** (`Pace.XP`) from logged task XP once there is enough data.

## References

- Baker, R. S., Corbett, A. T., Koedinger, K. R., & Wagner, A. Z. (2004). Off-task behavior in the cognitive tutor classroom: When students "game the system". *Proceedings of CHI 2004*, 383-390. https://doi.org/10.1145/985692.985741
- Baker, R. S. J. d., Corbett, A. T., Koedinger, K. R., Evenson, S., Roll, I., Wagner, A. Z., Naim, M., Raspat, J., Baker, D. J., & Beck, J. E. (2006). Adapting to when students game an intelligent tutoring system. *Intelligent Tutoring Systems (ITS 2006)*, LNCS 4053, 392-401. https://doi.org/10.1007/11774303_39
- Bjork, E. L., & Bjork, R. A. (2011). Making things hard on yourself, but in a good way: Creating desirable difficulties to enhance learning. In M. A. Gernsbacher et al. (Eds.), *Psychology and the real world* (pp. 56-64). Worth. https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627-668. https://doi.org/10.1037/0033-2909.125.6.627
- Department of Basic Education (South Africa). NSC past examination papers (Mathematics P1 and P2: 150 marks, 3 hours each). https://www.education.gov.za/Curriculum/NationalSeniorCertificate(NSC)Examinations/NSCPastExaminationpapers.aspx
- Hanus, M. D., & Fox, J. (2015). Assessing the effects of gamification in the classroom: A longitudinal study on intrinsic motivation, social comparison, satisfaction, effort, and academic performance. *Computers & Education, 80*, 152-161. https://doi.org/10.1016/j.compedu.2014.08.019
- Hecker, F. (2025). Math Academy, part 5: Product features. https://frankhecker.com/2025/02/12/math-academy-part-5/
- Kerr, S. (1975). On the folly of rewarding A, while hoping for B. *Academy of Management Journal, 18*(4), 769-783. https://doi.org/10.2307/255378
- Math Academy. How it works ("It's all about the XP"; quizzes). https://mathacademy.com/how-it-works
- Math Academy. FAQ ("How does XP work?"). https://mathacademy.com/faq
- Pershan, M. (2025). Math Academy wants to supercharge your learning (a critical review). https://pershmail.substack.com/p/math-academy-wants-to-supercharge
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science, 17*(3), 249-255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science, 35*, 481-498. https://doi.org/10.1007/s11251-007-9015-8
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review, 32*, 77-112. https://doi.org/10.1007/s10648-019-09498-w
- Skycak, J. (2024). *The Math Academy Way* (working draft), chapters "Gamification" and "Incentivizing Quantity and Quality of Work" (XP-time equivalence, performance bands, XP penalties, "XP hackers"). https://www.justinmath.com/files/the-math-academy-way.pdf
- Strathern, M. (1997). 'Improving ratings': Audit in the British University system. *European Review, 5*(3), 305-321 (the usual source of the general form of Goodhart's law). https://doi.org/10.1002/(SICI)1234-981X(199707)5:3%3C305::AID-EURO184%3E3.0.CO;2-4
- Wise, S. L. (2017). Rapid-guessing behavior: Its identification, interpretation, and implications. *Educational Measurement: Issues and Practice, 36*(4), 52-61. https://doi.org/10.1111/emip.12165
- Wise, S. L., & Kong, X. (2005). Response time effort: A new measure of examinee motivation in computer-based tests. *Applied Measurement in Education, 18*(2), 163-183. https://doi.org/10.1207/s15324818ame1802_2
- Wise, S. L., & Kuhfeld, M. R. (2020). Using retest data to evaluate and improve effort-moderated scoring. *Journal of Educational Measurement, 58*(1), 130-149. https://doi.org/10.1111/jedm.12275
- Wise, S. L., & Ma, L. (2012). Setting response time thresholds for a CAT item pool: The normative threshold method. Paper presented at the NCME annual meeting, Vancouver. https://www.nwea.org/resources/setting-response-time-thresholds-cat-item-pool-normative-threshold-method/
