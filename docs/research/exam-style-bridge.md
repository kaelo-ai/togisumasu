# Bridging practice and past-paper questions

Kaelo, 30 Nov 2026: practice questions feel much easier than the NSC questions in quizzes, worst in Euclidean geometry.

## The gap, measured

The data is the live question bank and the pre-2022 practice papers, as of 30 Nov 2026. Columns:

- Generated: the app's own practice items for the topic.
- NSC: the paper parts tagged to the topic.
- Steps: worked-solution steps for generated items, and memo mark allocations for NSC parts.
- Reason: the share of items that need a written reason or proof.
- Shared diagram: the share of NSC parts whose diagram also needs other topics.

| Topic | Generated items | Generated steps | Generated reason/proof | NSC parts | NSC marks | NSC steps | NSC reason | NSC proof | Shared diagram |
|---|---|---|---|---|---|---|---|---|---|
| Triangles, congruence and the midpoint theorem (euc-revision) | 19 | 2.4 | 21% | 74 | 2.9 | 2.8 | 92% | 16% | 78% |
| Proportionality (euc-proportion) | 12 | 2.1 | 8% | 32 | 3.8 | 3.8 | 53% | 22% | 84% |
| Similar triangles (euc-similar) | 8 | 2.3 | 0% | 35 | 3.7 | 3.6 | 51% | 31% | 83% |
| Cyclic quads (euc-cyclic) | 8 | 1.6 | 13% | 46 | 2.7 | 2.7 | 83% | 24% | 74% |
| Tan-chord (euc-tan-chord) | 8 | 1.6 | 0% | 33 | 3.0 | 3.0 | 91% | 30% | 85% |
| Circle riders (euc-circle-riders) | 8 | 2.3 | 13% | 17 | 2.6 | 2.6 | 100% | 47% | 94% |
| Integer exponents (exp-int) | 31 | 2.5 | 0% | 15 | 3.4 | 3.4 | 0% | 0% | 20% |

What this shows for geometry:

- The steps are similar. The real gap is elsewhere.
- About 9 in 10 NSC geometry marks need a reason in exam wording. Practice rarely asks for one.
- About 8 in 10 NSC geometry parts sit on a diagram that mixes several theorems, such as circles, parallel lines and similarity together. Every generated item tests one idea on a clean figure.
- Proportionality practice is the same item ("DE ∥ BC, find EC") with different numbers.

## Proposal: an exam-style tier per topic

Ladder per topic: **practice → exam-style → raw past paper**.

1. **Exam-style items.** These are our own scaffolded versions of real pre-2022 parts, with the same diagram and wording style:
   - The question is broken into its marked steps, each a statement plus a reason chosen from the CAPS acceptable-reasons list.
   - There is a hint per step.
   - "Name the theorem" and "which given do you use" prompts come before the calculation.
   - The scaffolds fade over about 3 passes: full scaffold, then reasons only, then bare.
2. **Gate.** Raw paper parts on a topic enter quizzes only after the learner passes that topic's exam-style set, for example 4 of 5, at least once after mastery.
3. **Slower ramp.** This PR ships a stand-in: a topic must be mastered *and* have passed one spaced review before raw paper parts on it appear.

Choices for Kaelo:

- **A. Source of exam-style items:**
  - (1) Scaffold real pre-2022 parts from their memos. This is fastest and closest to the exam. Our own wording only; we copy no Gloss, Brilliant or algebrica content.
  - (2) Write new diagram riders.
  - (3) Both, starting with geometry.
- **B. Gate strength:**
  - (1) Must pass the tier before raw parts appear.
  - (2) The tier is offered but optional.
  - (3) Raw parts appear with scaffolds on until the tier is passed.
- **C. Ramp:**
  - (1) Mastered and one review passed, as shipped.
  - (2) Two reviews passed.
  - (3) Mastered only, as before.
- **D. Order:**
  - (1) Geometry first: euc-revision, then euc-proportion, then euc-similar.
  - (2) All topics at once.

## Research links (to read)

- Renkl & Atkinson (2003), fading worked-example steps. *Educational Psychologist* 38(1). https://doi.org/10.1207/S15326985EP3801_3
- Sweller, van Merriënboer & Paas (1998), cognitive load and instructional design. *Educational Psychology Review* 10. https://doi.org/10.1023/A:1022193728205
- Koedinger & Aleven (2007), the assistance dilemma. *Educational Psychology Review* 19. https://doi.org/10.1007/s10648-007-9049-0
