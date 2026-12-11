# 02 · Market, similar apps and gaps

*Sources: Patlisiso's research on the shared box (`/workspace/research/competitors/`, compiled 18–19 Nov 2026; `/workspace/research/learners/`, 19 Nov 2026), the Patlisiso transcript, and Togi's [just-in-time-prerequisites.md](../research/just-in-time-prerequisites.md). Prices are dated 18 Nov 2026 at US$1 = R17.07. Patlisiso's conventions apply: profile facts are sourced; "take/beat" and positioning scores are opinion; Dipalo's chart position is a target, not a measurement; sign-up flows came from public sources and were not tested hands-on. No accounts were created and nothing was paid for.*

## 1. Who was researched

22 competitors (`competitors.csv`, ~33 columns each, one profile per app in `profiles/`, 88 screenshots):

- **Global:** Khan Academy (incl. Khanmigo), Math Academy, Brilliant, Duolingo Math, Photomath, Gauth, Question.AI, Synthesis (reference only, K–5).
- **South Africa:** Siyavula, Matric Live, Matric Ready (Sep 2026; same Play developer as Matric Live, SAADC Pty Ltd), Mindset Learn, Snapplify, Paper Video, SiyaTutor, ExamAI, LearningLoop.
- **Rest of Africa:** uLesson, Eneza, M-Shule, Kytabu/Somanasi, Ubongo (reference only).
- Also profiled in the learning-science brief: Kevin Math & Science (video-first CAPS/IEB course, R359/month, not adaptive).

## 2. The headline story (Patlisiso)

> "Downloads go to apps that just give answers, while good learning science is priced out of reach."

- Photomath has **283 million** Google Play installs against Matric Live's **714,000**.
- Math Academy costs about **R836 a month** ($49), needs a US card and only works in a web browser.
- **No South African competitor publicly says it uses spaced repetition or a map of linked skills.** This is inference from their public pages, not a verified fact.
- Matric Live reliability: 136 of 300 recent Play reviews are 1–2 stars (crashes, OTP/login). *(Patlisiso flagged a conflict: the Page says 189 of 400; use one pull consistently.)*
- Siyavula has no Life Sciences practice. App reviews across SA apps mostly complain about logins failing and needing mobile data.

## 3. Ideas worth taking (opinion, ranked for Grade 12 exam prep)

From `best_ideas_and_weaknesses.md`:

| # | Idea | Who does it | How Dipalo could use it |
|---|---|---|---|
| 1 | Knowledge graph, diagnostic placement, spaced repetition | Math Academy (knowledge graph, FIRe, 30–45 min diagnostic) | A CAPS Gr 10–12 graph; a **10-minute exam-topic diagnostic**; spaced reviews of the weakest NSC topics |
| 2 | Mastery re-testing | Khan Academy Mastery Challenges | A "keep it mastered" re-test before each paper |
| 3 | Effort before the account | Brilliant; LearningLoop (3 real questions, no sign-up) | First 3 NSC questions with no sign-up; phone number only to save progress |
| 4 | Zero-friction "I'm stuck" | Photomath scan; SiyaTutor on WhatsApp | Snap a past-paper question → memo-style hint ladder, not the answer |
| 5 | Local rewards | Matric Ready (airtime, data, electricity, vouchers) | Sponsor-funded data rewards for streaks |
| 6 | Unlimited varied questions with solutions | Siyavula Intelligent Practice | NSC-style variants, marked memo-style |
| 7 | Exam-weighted prioritisation | LearningLoop (expected marks) | Expected marks × DBE weak areas × learner gaps |
| 8 | Sponsor and school routes | Matric Live sponsorship; Paper Video school codes | Free for learners, paid by sponsors, schools, CSI |
| 9 | SMS / feature-phone learning science | M-Shule (IRT-adaptive SMS + spaced "Refresh"); Eneza USSD | WhatsApp/SMS daily review for learners without data |
| 10 | Local payment rails | uLesson (card, USSD, bank transfer, scratch cards) | Airtime billing and till vouchers (to validate) |

## 4. Weaknesses Dipalo can beat (opinion; facts in profiles)

| Competitor | Weakness | Dipalo's counter |
|---|---|---|
| Math Academy | ~R836/month, US card, web only, Common Core | Same learning-science depth for CAPS at a matric budget, Android first |
| Khan / Khanmigo | Khanmigo learner tier US-only; Android 9+; US curriculum | AI help available to SA learners; Android Go; NSC-shaped content |
| Brilliant / Duolingo | Expensive in ZAR (Brilliant ~R4,097/yr); Duolingo iOS app 513 MB (proxy); not CAPS | Small app, exam-level content |
| Photomath / Gauth / Question.AI | Answer-first (copying risk); Gauth free plan = 1 search; ads/wrong answers | Hint ladder: attempt → hint → worked memo step |
| Siyavula | No Life Sciences practice; not built around past papers; ~10-field sign-up; English/Afrikaans | Life Sciences, past-paper mode, 1-field start, African languages |
| Matric Live | Crashes, OTP/login; little evidence of adaptivity | Offline-first, crash-free on Android Go; adaptive with spaced review |
| Paper Video / Mindset | Passive video, data-heavy | Retrieval practice first; text + SVG solutions measured in KB |
| uLesson | Not CAPS; video-heavy; R1,495/yr in SA | CAPS-native, low data |

## 5. How others handle missing foundations (from Togi's research)

| System | Approach | What Togi borrowed |
|---|---|---|
| Math Academy | Hand-built graph (~2,500 topics, 3–4 KPs each, weighted "encompassings"); diagnostic tests lower-grade foundations; remedial reviews target key prerequisites "even if those topics lie several steps back" | Key prerequisite per KP; FIRe; fall back only on repeated failure |
| ALEKS | Knowledge-space theory; outer/inner fringe | Fall back to the highest thing below the failure, not the bottom |
| Khan Academy | Skill levels move up and down after mixed assessments | Small up/down evidence steps; foundations don't count towards course % |
| ASSISTments PLACEments | Miss → test prerequisite → practise from the lowest gap | Probe before teaching; prune edges with data |
| Carnegie Learning | Fine-grained skill models with knowledge tracing | Step-level tags ("this memo step uses Pythagoras") |

## 6. Learning-science evidence used in the pitch (Patlisiso, verified citations)

From `learning-science-methods.md` (16 methods rated):
- **Strong:** retrieval practice (g = 0.499, 222 classroom studies), spacing, worked examples for novices (g = 0.48 in maths).
- **Moderate:** interleaving, mastery learning, placement, step-level feedback, automaticity.
- **Limited:** a knowledge graph on its own, layering, chunking, focused/diffuse mode (a framing, not a tested intervention).
- **Mixed:** gamification; one study found badges and leaderboards lowered motivation.
- **VanLehn (2011):** step-based tutoring software d = 0.76 vs human tutoring d = 0.79, vs answer-only checking d = 0.31. STEM only, pre-LLM. → argues for marking each step against the memo. https://doi.org/10.1080/00461520.2011.611369
- **De Simone et al. (World Bank WPS 11125, 2025):** 0.31 SD is a *combined* English + AI-knowledge + digital-skills score from 6 weeks of after-school GPT-4 sessions in computer labs in Benin City, Nigeria (~650 learners); English alone +0.24 SD. **Not maths, not phones.** https://doi.org/10.1596/1813-9450-11125
- **Bastani et al. (2025, PNAS):** unguarded GPT-4 help cut later exam scores by 17% in Türkiye high-school maths; a grounded version removed the harm. https://doi.org/10.1073/pnas.2422633122
- **Henkel et al. (2024):** Rori AI maths tutor in Ghana on basic phones, effect size 0.37. https://arxiv.org/abs/2402.09809
- Mindspark (India): +0.37σ in maths in 4.5 months (as cited by Patlisiso).
- Patlisiso excluded Math Academy's "4x faster" claim as unverified. Drop any "2-sigma for AI" claim.

## 7. The South African problem, in numbers (Patlisiso, sourced)

From `/workspace/research/learners/README.md` (DR = NSC Diagnostic Report, ER = NSC Examination Report; printed pages):
1. **Fewer learners take Maths.** Maths' share of Maths + Maths Literacy writers fell from 42.3% (2016) to 34.8% (2025) (DR2016 p.151/132; DR2025 p.227/208).
2. **Passing is not readiness.** 2025: 64.0% of Maths writers got 30%+, **25.1% got 50%+**, 1.9% a distinction (ER2025 Tables 6.3.6, 6.3.4). Distinctions halved in a year (9,752 → 4,900). The 50%+ rate was ~20–23% in 2016–22, then 27.5% → 30.2% → 25.1%.
3. **The same errors recur.** Over 2016–2025, probability and counting was the weakest Maths topic in 8 of 10 years; optimisation scored 8–38%; four problems were flagged every year (cyclic quadrilaterals, similar triangles, double-angle identities, swapping a and b in the regression line); assuming facts from diagrams and missing geometry reasons run through the decade. DBE 2025: errors were "highlighted in previous diagnostic reports. This indicates that this document is not being used as a remedial tool" (DR2025 p.199).
4. **DBE warns about over-reliance on past papers** ("a culture of predictability", DR2025 pp.7–8). Opportunity: fresh NSC-style questions with memo-style marking.
5. **Physical Sciences loses marks in chemistry** (electrolytic cells 35%, acids & bases 41%, equilibrium 42%); 28% of PS examiner recommendations are about maths skills (DR2025 p.254). **Life Sciences:** the investigation question was the lowest-scoring question in all 10 papers 2021–25.
6. **Equity:** 2025 Maths 30%+: fee-paying 72.3% vs no-fee 59.9%; no-fee schools write 67.5% of Maths papers. 50%+: Western Cape 39.0% vs Eastern Cape 18.8%.
7. **Extra lessons are the norm:** 61% of Grade 9s attended extra maths lessons outside class (TIMSS 2019).
8. **Language:** only 13% of Grade 9s always speak the test language at home; science gap 121 points, maths 67 (TIMSS 2023 Highlights §9.4).
9. **Materials alone barely help; an explainer helps more** (Mind the Gap trial; IkamvaYouth; Botswana SMS + tutor call +0.12 SD vs SMS alone no effect).
10. **Learners already revise with AI and YouTube** (OUP SA survey, 74%, not representative; Kevinmathscience 1.15M YouTube subscribers).

Caveats Patlisiso attached: the DBE per-question data is a sample of about **900 scripts per paper (100 per province)**; science per-question values were hand-read from graphs; error themes are keyword-coded; the 2016–2024 skill mapping was keyword-matched and needs a manual check. Patlisiso said **not** to make load-shedding a headline pain point (Eskom reported 546 days without national load-shedding), and not to use ER2025 Tables 6.3.8/6.3.9 (misprint).

## 8. Phones, data and access (Africa context)

From `device_data/device_data.md` (each claim sourced in `device_stats.csv`):
1. **96% of SA households own a cellphone; 26% own a computer** (10.8% rural) — Stats SA GHS 2025.
2. **Internet means mobile:** 78.9% of households get online via mobile; 20.6% have home internet; 2.7% of rural households.
3. **82% of Grade 12 learners owned a cellphone** (2019, stale).
4. Computer ownership by income quintile: Q1 7.9% vs Q5 79.4% (2020).
5. **~74% of SA web traffic is mobile, ~85% across Africa**; Android is 82% of SA mobile web traffic (Statcounter 2025).
6. **Data punishes the poor:** cheapest 30-day 1 GB R79; 100 MB R15 (~R154/GB) vs 20 GB R599 (~R30/GB) (ICASA 2025).
7. **Device floor:** cheapest smartphone R399; Vodacom's best-selling prepaid phone in early 2025 had **1 GB RAM, 8 GB storage, Android 11 Go**.
8. **70% of SA internet users say data cost is what limits them** (RIA After Access 2022).
- **Zero-rating constraint:** ICASA's official zero-rating route excludes commercial content; Dipalo would need a public-benefit partner or entity, SA hosting and 480p video caps. Do not assume zero-rating.

**Design implication:** the reference device is a ~R400–R1,500 Android Go phone with 1–2 GB RAM, intermittent prepaid data bought in small bundles. Text + SVG, not video. Offline first.

## 9. Market gaps Dipalo can fill (synthesis)

1. **Learning science at a matric budget**: knowledge graph + spaced review + mastery, for CAPS, priced for SA families (no SA competitor publicly claims this).
2. **Step-level, memo-style marking** instead of answer-only checking.
3. **Practice built from examiner evidence**: 10 years of Diagnostic Reports turned into skills and misconceptions.
4. **Offline-first and reliable on low-end Android**, where the local leader's reviews are dominated by crashes and logins.
5. **Bridging practice and exam format** (Togi's own finding, [exam-style-bridge.md](../research/exam-style-bridge.md)): ~9 in 10 NSC geometry marks need a reason in exam wording; ~8 in 10 NSC geometry parts sit on a mixed diagram, while generated practice tested one idea on a clean figure.
6. **Finding gaps below the curriculum** without re-teaching everything (Togi's trace-down; `04` §6).
7. **Life Sciences and Physical Sciences practice** (Siyavula has no Life Sciences practice).
8. **AI help with guardrails** for SA learners (Khanmigo's learner tier is US-only).
9. **No-data channels** (WhatsApp/SMS review) for learners without bundles.

## 10. Freemium model (Kaelo's brief) and how it fits the market

- **Free:** exam papers (past papers and mocks); the first ~20% of each course.
- **Decisions (11 December 2026, decided by Kaelo):**
  1. **"First 20% of a course" is measured in topics, not time:** the first 20% of a course's topics, in course order, are free.
  2. **Exams and memos are free:** past papers, memos, and exam-style/mock exams (mocks count as "exams" per Kaelo).
  3. **Gap repair cannot use content behind the paywall.** For a free user, repair and trace-down may only serve free content (free topics, Key idea cards that are free, exam papers and memos). When the real gap sits in paywalled content, it is shown as found but locked behind the subscription, not served.
  4. **Reviews of free topics stay free forever:** yes.
  5. **Past-paper practice inside course quizzes (2012–2021 parts) is free:** yes.
  6. **Key idea cards are free if they fall within the first 20% of the course:** a card is free in a course when it is attached to, or reached by tracing from, one of that course's free first-20% topics. *Interpretation (AGY/handover, not stated by Kaelo):* for a card shared across topics, the card is **free in a course if any free topic in that course uses it**; it is paywalled in that course only if every topic there that uses it is paid. Entitlement to a card is therefore decided per course.
  7. **The exam-style step inside a lesson of a paid topic is free**, because it counts as an "exam". *Implication:* a free user can reach the exam-style step of a paid topic, but not that topic's lesson or teaching content (Key idea card opening the lesson, KP worked examples and practice), unless the topic is in the free first 20%. The entitlement check must therefore be able to open one step of a paid topic's lesson without opening the rest.
  8. **The problem of the day is free and public.**
  - Full wording and design implications: [09 §2](09-dipalo-rebuild-brief-for-agy.md).
- **Subscription:** the rest of each course; **AI explanations**. One subscription unlocks the **platform** (all courses), not per course.
- **Price anchors from the research** (not decisions): Math Academy ~R836/month; Kevin Math & Science R359/month; ExamAI R150–R250/month; Brilliant ~R4,097/year; uLesson R1,495/year; Patlisiso's suggested counter to Math Academy was "≤ R0–R50/mo". Sponsor/school/CSI-paid seats and airtime billing are channels to validate.
- Status of the other freemium items (11 December 2026): offline entitlement is **AGY to decide** (delegated by Kaelo); the pricing and cost study is **done** ([10](10-pricing-and-cost-per-user.md)): it recommends keeping R59/month as the headline price with term and annual passes, but the price is **not yet decided by Kaelo** (open decisions in `10` §5.6); research participants and the paywall are **still open** (Kaelo is not sure). See [09 §2](09-dipalo-rebuild-brief-for-agy.md).
- Remaining open questions for Kaelo and AGY are in `09` §2 and `09` §3.

*Gap:* Kaelo planned to hands-on test the top five apps (Matric Live, Siyavula, Matric Ready, SiyaTutor, Brilliant; `testing_checklist.md`, 14 points). Whether he did, and his findings, are not in the sources read.
