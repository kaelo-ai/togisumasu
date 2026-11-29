# "Explain my mistake": what the research says, and what we built from it

Togisumasu, 29 Nov 2026. Scope: one-shot written feedback after a wrong answer (or "Show solution") in a mastery-learning maths app for CAPS Grade 12. The learner already sees the correct answer and worked solution when they ask.

## 1. Feedback: what kind helps

- **Hattie & Timperley (2007), "The power of feedback"**, Review of Educational Research 77(1). https://doi.org/10.3102/003465430298487
  Feedback works when it answers "where am I going, how am I going, where to next", aimed at the *task* and the *process* (how to do it). Feedback about the *self* ("you're great at this") has little or negative effect.
- **Wisniewski, Zierer & Hattie (2020), "The power of feedback revisited"**, Frontiers in Psychology 10:3087. https://doi.org/10.3389/fpsyg.2019.03087
  Meta-analysis of 435 studies: feedback has a medium average effect (d ≈ 0.48); the more information it carries (process, not just correct/incorrect), the larger the effect.
- **Kluger & DeNisi (1996)**, Psychological Bulletin 119(2). https://doi.org/10.1037/0033-2909.119.2.254
  About a third of feedback interventions *reduce* performance, mostly when feedback draws attention to the self rather than the task.
- **Shute (2008), "Focus on formative feedback"**, Review of Educational Research 78(1). https://doi.org/10.3102/0034654307313795
  Guidelines: make feedback elaborated (explain *why*), specific and clear, focused on the task, and as short and simple as possible ("too long or too complicated, and learners won't use it"). Give elaborated feedback after an error, scaffold lower-achieving learners more.
- **Van der Kleij, Feskens & Eggen (2015)**, Review of Educational Research 85(4). https://doi.org/10.3102/0034654314564881
  In computer-based learning, elaborated feedback beats knowledge-of-correct-response, especially for higher-order learning outcomes.

**Design choice:** task/process feedback only; no praise or blame; specific diagnosis plus a short "why"; hard word cap for mobile.

## 2. Diagnosing errors and misconceptions

- **Brown & VanLehn (1980), "Repair theory"**, Cognitive Science 4(4). https://doi.org/10.1207/s15516709cog0404_3
  Many maths errors are systematic "bugs" (a wrong rule applied consistently), not random slips. Fixing the rule is what transfers.
- **Booth, Lange, Koedinger & Newton (2013)**, Learning and Instruction 25. https://doi.org/10.1016/j.learninstruc.2012.11.002
  In algebra, explaining *incorrect* worked examples (why a wrong step is wrong) improved conceptual understanding and reduced misconceptions more than correct examples alone.
- **Wang, Zhang, Robinson, Loeb & Demszky (2024), "Bridging the Novice-Expert Gap via Models of Decision-Making: A Case Study on Remediating Math Mistakes"**, NAACL 2024. https://aclanthology.org/2024.naacl-long.120/
  Expert teachers first *infer the error*, then pick a strategy, then an intention. Giving an LLM that error-first decision process made its remediation measurably better; random decisions made it worse.
- **Daheim et al. (2024), "Stepwise Verification and Remediation of Student Reasoning Errors with LLM Tutors"**, EMNLP 2024. https://arxiv.org/abs/2407.09136
  LLMs are good at solving but poor at locating a student's error. Grounding the response in an explicit verification of where the student went wrong gives more targeted, less hallucinated feedback.

**Design choice:** the prompt makes the model diagnose first (name the single most likely error, slip vs misconception, using what the student actually wrote), and say so if it can't tell, rather than invent one.

## 3. Worked examples and self-explanation

- **Atkinson, Derry, Renkl & Wortham (2000), "Learning from examples"**, Review of Educational Research 70(2). https://doi.org/10.3102/00346543070002181
  Worked examples help novices most; their benefit depends on learners actively processing them.
- **Chi, Bassok, Lewis, Reimann & Glaser (1989)**, Cognitive Science 13(2). https://doi.org/10.1207/s15516709cog1302_1
  Students who explain worked-example steps to themselves learn more.
- **Rittle-Johnson, Loehr & Durkin (2017), "Promoting self-explanation to improve mathematics learning: a meta-analysis and instructional design principles"**, ZDM 49. https://doi.org/10.1007/s11858-017-0834-z
  Self-explanation prompts give a small-to-moderate benefit in maths; prompts should be focused on the key idea, not open-ended.

**Design choice:** don't repeat the whole worked solution (the learner already sees it); fix from the step that went wrong; end with one focused "Ask yourself:" self-explanation question.

## 4. Prerequisites, retrieval and the knowledge graph

- **Math Academy, "How our AI works"** https://mathacademy.com/how-our-ai-works and **Skycak, *The Math Academy Way*** https://www.justinmath.com/files/the-math-academy-way.pdf
  Knowledge is a prerequisite graph; a failure on an advanced topic often traces to a weak prerequisite, and FIRe (Fractional Implicit Repetition) propagates review credit down and failure penalties up that graph. Remediation targets the specific weak prerequisite ("shore up the foundation") rather than re-teaching everything.
- **Roediger & Karpicke (2006), "Test-enhanced learning"**, Psychological Science 17(3). https://doi.org/10.1111/j.1467-9280.2006.01693.x
  Retrieving something you know strengthens it more than restudying. Pointing at a topic the learner already mastered ("this uses X, which you have mastered") cues retrieval of existing knowledge instead of new teaching.

**Design choice:** the server walks the course's prerequisite graph back from the topic (BFS, nearest first, capped at 3 nodes, 4 hops, 60 visits), prefers mastered topics, keeps the nearest weak one (flagged for repair, shaky recent accuracy, or not mastered) because it is the likeliest cause, and the prompt links to at most one, only when relevant. Progress comes from the server's own progress row.

## 5. LLM tutors: what works and what goes wrong

- **Bastani et al. (2025), "Generative AI without guardrails can harm learning: Evidence from high school mathematics"**, PNAS 122(26). https://doi.org/10.1073/pnas.2422633122
  RCT, ~1,000 students. Plain GPT-4 improved practice scores 48% but *lowered* later unassisted exam scores 17% (students used it as a crutch). A guardrailed "GPT Tutor", prompted not to hand out answers and given teacher-written correct solutions and common mistakes, removed the harm.
- **Macina et al. (2023), "MathDial"**, Findings of EMNLP 2023. https://arxiv.org/abs/2305.14536
  Prompted as tutors, LLMs often reveal the solution early and give incorrect feedback; pedagogy has to be specified explicitly.
- **Pardos & Bhandari (2024), "ChatGPT-generated help produces learning gains equivalent to human tutor-authored help on mathematics skills"**, PLOS ONE 19(5). https://doi.org/10.1371/journal.pone.0304013
  LLM hints produced learning gains like human-written hints, but 32% failed quality checks before mitigation. Errors are the main risk.
- **LearnLM Team, Google (2024), "LearnLM: Improving Gemini for Learning"**. https://arxiv.org/abs/2412.16429
  Pedagogy is best specified per product in system instructions ("pedagogical instruction following"), with hard rules (e.g. don't reveal the answer, stay on topic) plus softer guidance.
- **Khan Academy, Khanmigo**: "How we built AI tutoring tools" https://blog.khanacademy.org/how-we-built-ai-tutoring-tools/ and "Khanmigo math computation and tutoring updates" https://blog.khanacademy.org/khanmigo-math-computation-and-tutoring-updates/
  Khanmigo grounds the model in the exercise's own hints, steps and solutions, and tracks maths error rates and "giving away the answer" as guardrail metrics.
- **Kestin, Miller et al. (2025), "AI tutoring outperforms in-class active learning"**, Scientific Reports 15. https://doi.org/10.1038/s41598-025-97652-6
  A tutor built on research-based pedagogy (scaffolded, concise, self-paced, grounded in instructor-written solutions) beat active-learning lectures in an RCT.

**Socratic vs direct:** the evidence against giving away answers (Bastani; MathDial) is about the model solving *before* the learner has tried. In our flow the learner has already attempted and already sees the memo, so a direct, short explanation is appropriate. We keep the learner active with the "Next time" self-check and a self-explanation question instead of withholding.

**Hallucination risk:** LLMs grading maths can disagree with a correct key, mis-locate the error, or "correct" a correct answer. Mitigations used: the memo answer and worked solution are labelled authoritative and must never be contradicted; if unsure the model says "check this one with your teacher"; it must say when the student's answer is actually equivalent (a marking-form issue) instead of inventing an error; it must not invent a different question; instructions inside the question/answer text are ignored. The UI already says "AI can make mistakes; the worked solution is the reference". Possible later step (Pardos & Bhandari): self-consistency, i.e. sample 2–3 diagnoses and keep the agreed one, at 2–3x cost.

## 6. What went into the build

1. Context: course (CAPS Grade 12, NSC Paper 1/2), topic name, unit, its knowledge points (the learning objectives) and the lesson step the learner is on; the learner's standing on the topic (mastered / not yet / flagged for repair / shaky; wrong count over the last 6); up to 3 nearest prerequisites with their state, distance and key-prerequisite flag.
2. No personal data: no name, email or user id leaves the server.
3. Output: under 170 words (was 220), diagnosis → prerequisite link (at most one) → 2–4 fix steps → "Next time:" → "Ask yourself:". `max_tokens` stays 700: 170 words with LaTeX is roughly 300–400 tokens, so 700 is about 2x headroom with thinking disabled on DeepSeek; raising it would only add latency on mobile.
