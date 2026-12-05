// Exam coverage report (TOG-41): every quiz-eligible pre-2022 NSC part, the skill type
// it tests, the knowledge points that teach it, and whether that teaching is at exam
// level. Writes docs/content/exam-coverage.md and docs/content/exam-coverage.csv.
//
// Checked parts take their type and status from data/nsc/taxonomy/exam-coverage.json.
// Only checked AND covered parts are served. Unchecked parts are held back; the report
// still gives them a first-pass estimate from their first skill tag, to plan batches.
//
//   npm run coverage:report
'use strict';
const tmpDir = require('../test/tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path');
process.env.DATA_DIR = process.env.DATA_DIR || tmpDir('togi-coverage-');
process.env.QUESTION_SEED_PER_SKILL = process.env.QUESTION_SEED_PER_SKILL || '1';
process.env.RESEND_API_KEY = '';
const ROOT = path.join(__dirname, '..');
const { db, server } = require(path.join(ROOT, 'server.js'));
const quiz = require(path.join(ROOT, 'quiz.js'));
const catalog = require(path.join(ROOT, 'catalog.js'));
const coverage = require(path.join(ROOT, 'coverage.js'));
const nsc = require(path.join(ROOT, 'nsc.js'));

// First-pass estimate per skill tag: does the mapped topic's knowledge points practise
// this kind of exam part at exam difficulty? C covered, P partial, M missing.
const ESTIMATE = {
  'euc.circle-angle-theorems': ['P', 'KPs drill one theorem at a time; exam parts chain several in an unseen diagram'],
  'ageo.distance-formula': ['C', ''],
  'euc.similar-triangles': ['P', 'KPs: AAA and side ratios; exam parts prove similarity with full reasons'],
  'fn.intercepts': ['P', 'func-eval evaluates functions; intercepts of a given graph are not drilled'],
  'calc.power-rule': ['C', 'part 2 rewrites roots and squared brackets (TOG-41)'],
  'seq.arithmetic-general-term': ['C', ''],
  'ageo.circle-equation': ['C', ''],
  'ageo.inclination-angle': ['C', ''],
  'stat.mean-standard-deviation': ['C', ''],
  'calc.stationary-points': ['C', ''],
  'stat.ogive': ['P', 'histograms KPs do not read or draw an ogive'],
  'trig.reduction-formulae': ['C', ''],
  'seq.quadratic-general-term': ['C', ''],
  'fn.inequality-from-graph': ['P', 'poly-ineq solves algebraically; reading f(x)·g(x) ≤ 0 off two graphs is not drilled'],
  'trig.ratios-from-definition': ['P', 'right-tri finds sides; ratios from a point (x; y) or a given ratio with CAST are not drilled'],
  'trig.double-angle': ['C', ''],
  'count.fundamental-counting-principle': ['C', ''],
  'ageo.circle-tangent-equation': ['C', ''],
  'seq.arithmetic-series-sum': ['C', ''],
  'fn.domain-range': ['P', 'domain covers algebraic domains; range of a drawn graph is not drilled'],
  'calc.first-principles': ['C', ''],
  'ageo.gradient-formula': ['C', ''],
  'euc.tangent-chord-theorem': ['C', ''],
  'alg.quadratic-formula': ['C', ''],
  'alg.quadratic-inequality': ['C', ''],
  'seq.quadratic-second-difference': ['C', ''],
  'calc.concavity': ['M', 'derivative-graph has no concavity or point-of-inflection KP'],
  'trig.compound-angle': ['C', ''],
  'ageo.line-equation': ['C', ''],
  'alg.zero-product': ['C', ''],
  'alg.simultaneous-linear-quadratic': ['C', ''],
  'fn.exponential-graph-properties': ['C', 'part 3 finds a parameter from a point (TOG-41)'],
  'fin.present-value-annuity': ['C', ''],
  'calc.tangent-equation': ['C', ''],
  'trig.right-triangle-solve': ['C', ''],
  'trig.3d-problem': ['P', 'two fixed scenarios; exam figures vary'],
  'fn.inverse-exp-log': ['P', 'inverse KPs are linear/quadratic; inverse of b^x as a log is not drilled'],
  'fn.translate-graph': ['C', ''],
  'euc.proportionality-theorem': ['C', ''],
  'euc.converse-theorems': ['P', 'proving a cyclic quad or a tangent by a converse is not its own KP'],
  'alg.nature-of-roots': ['C', ''],
  'seq.geometric-general-term': ['C', ''],
  'seq.geometric-sum-to-infinity': ['C', ''],
  'fn.hyperbola-asymptotes': ['C', ''],
  'trig.general-solution': ['C', ''],
  'stat.regression-predict': ['C', ''],
  'euc.cyclic-quad': ['C', ''],
  'calc.rate-of-change': ['P', 'tangent-calc finds gradients; rate of change in context is not drilled'],
  'fn.quadratic-turning-point': ['C', ''],
  'fin.future-value-annuity': ['C', ''],
  'exp.laws-of-exponents': ['P', 'audited part by part in TOG-41'],
  'alg.surd-equation': ['C', 'audited in TOG-41'],
  'ageo.parallelogram-fourth-vertex': ['C', ''],
  'fin.depreciation': ['C', ''],
  'fin.compound-growth': ['C', ''],
  'stat.five-number-summary': ['C', ''],
  'ageo.intersection-of-lines': ['C', ''],
  'seq.geometric-series-sum': ['C', ''],
  'trig.amplitude-range': ['C', ''],
  'fn.log-definition': ['C', ''],
  'stat.regression-line-calculator': ['C', ''],
  'fin.outstanding-balance': ['C', ''],
  'euc.prove-theorem': ['P', 'only the chord theorem proof is a worked lesson; the other examinable proofs are not'],
  'count.counting-probability': ['C', ''],
  'ageo.midpoint-formula': ['C', ''],
  'alg.factorise-trinomial': ['C', ''],
  'calc.optimisation-model': ['P', 'KPs: rectangle area and number product; exam models (boxes, cylinders) differ'],
  'prob.contingency-table': ['C', ''],
  'fn.vertical-distance-between-graphs': ['M', 'no KP maximises the vertical distance between two graphs'],
  'stat.within-one-sd': ['C', ''],
  'stat.correlation-coefficient': ['C', ''],
  'ageo.reflect-in-y-equals-x': ['P', 'reflection in y = x is taught only through inverses'],
  'fn.linear-function-gradient-intercept': ['C', ''],
  'trig.sine-rule': ['C', ''],
  'trig.cosine-rule': ['C', ''],
  'seq.sigma-notation': ['M', 'no KP reads or writes sigma notation'],
  'trig.graph-period': ['C', ''],
  'ageo.parallel-perpendicular-gradients': ['C', ''],
  'fn.inverse-linear': ['C', ''],
  'euc.parallel-line-angles': ['C', ''],
  'trig.identity-simplify': ['P', 'basic-identities simplifies; multi-step proofs of identities are not drilled'],
  'trig.basic-graphs': ['C', ''],
  'stat.scatter-plot': ['P', 'drawing a scatter plot is not practised'],
  'trig.area-rule': ['C', ''],
  'fn.hyperbola-axes-of-symmetry': ['M', 'no KP on the axes of symmetry y = ±(x + p) + q'],
  'stat.grouped-data-mean': ['M', 'no KP on the mean of grouped data'],
  'ageo.circle-intercepts': ['C', ''],
  'euc.tangent-perpendicular-radius': ['C', ''],
  'prob.tree-diagram': ['C', ''],
  'prob.addition-rule': ['C', ''],
  'ageo.circles-touching': ['M', 'no KP on circles touching (distance between centres)'],
  'euc.tangents-from-point': ['C', ''],
  'fn.parabola-equation-from-points': ['P', 'vertex form from the turning point only'],
  'seq.geometric-common-ratio': ['C', ''],
  'fn.hyperbola-equation-from-conditions': ['P', 'finding a, p, q from conditions is not drilled'],
  'calc.optimisation-solve': ['P', 'see optimisation model'],
  'stat.outliers': ['P', 'the outlier fences are not drilled'],
  'trig.horizontal-shift': ['M', 'no KP on horizontal shifts of trig graphs'],
  'count.arrangements-with-restrictions': ['P', 'repeated letters only; restrictions (ends, together) partly'],
  'fn.parabola-symmetry': ['C', ''],
  'euc.midpoint-theorem': ['C', ''],
  'fin.solve-n-with-logs': ['C', ''],
  'prob.venn-diagram': ['C', ''],
  'ageo.radius-equal-distances': ['P', ''],
  'prob.independence-test': ['C', ''],
  'trig.special-angles': ['C', ''],
  'trig.undefined-values': ['M', 'no KP on where tan or a quotient is undefined'],
  'fin.nominal-effective': ['C', ''],
  'alg.words-to-equations': ['P', ''],
  'count.arrangements-with-blocks': ['C', ''],
  'alg.algebraic-fractions': ['C', ''],
  'euc.ratio-manipulation': ['C', ''],
  'euc.area-ratio-triangles': ['P', 'area ratios are in the notes, not a practised KP'],
  'alg.simultaneous-linear': ['C', ''],
  'fn.reflect-in-axes': ['C', ''],
  'alg.factorise-cubes-grouping': ['P', 'factoring KPs stop at trinomials and difference of squares'],
  'calc.cubic-equation-from-roots': ['C', ''],
  'stat.frequency-from-cumulative': ['P', 'reading a frequency off an ogive is not drilled'],
  'gen.rounding-precision': ['C', ''],
};
const STATUS = { C: 'covered', P: 'partial', M: 'missing' };

const course = catalog.learner(db, 'gr12-caps');
const names = new Map(course.topics.map(t => [t.id, t.name]));
const all = db.prepare(`
  SELECT n.id, p.year, n.number, n.marks FROM nsc_practice_leaves n JOIN nsc_papers p ON p.id = n.paper_id
  JOIN nsc_answer_keys k ON k.node_id = n.id
  WHERE k.provenance IN ('memo','llm_double') AND COALESCE(n.on_syllabus,1) != 0
    AND COALESCE(json_extract(k.answer_json,'$.checkable'),1) != 0 AND COALESCE(json_extract(k.answer_json,'$.type'),'') != 'memo'
    AND p.year < ${nsc.EXAM_FROM_YEAR}`).all();
const skillsOf = db.prepare('SELECT bank_code FROM nsc_node_skills WHERE node_id = ? ORDER BY position');
const node = db.prepare('SELECT text_md, caps_topic FROM nsc_nodes WHERE id = ?');

const rows = all.map(l => {
  const skills = skillsOf.all(l.id).map(r => r.bank_code);
  const type = coverage.typeOf(l.id);
  const n = node.get(l.id) || {};
  let status, typeId, typeName, covers, kps, note, audited;
  if (type) {
    audited = 'yes'; status = type.status; typeId = type.id; typeName = type.name; covers = type.covers; kps = type.kps || [];
    note = type.gap || type.note || '';
  } else {
    audited = 'no'; typeId = 'skill:' + (skills[0] || 'none'); typeName = skills[0] || '';
    covers = coverage.coversFor(db, l.id); kps = [];
    const est = ESTIMATE[skills[0]] || ['P', 'no estimate yet'];
    status = 'unchecked:' + STATUS[est[0]]; note = est[1];
  }
  return { id: l.id, year: l.year, paper: l.id.split('-')[2], number: l.number, marks: l.marks, unit: n.caps_topic || '',
    skills: skills.join(' '), typeId, typeName, covers: covers.join(' '), kps: kps.join(' '), audited, status, note,
    text: String(n.text_md || '').replace(/\s+/g, ' ').slice(0, 120) };
});
rows.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

const outDir = path.join(ROOT, 'docs', 'content');
fs.mkdirSync(outDir, { recursive: true });
const cols = ['id', 'year', 'paper', 'number', 'marks', 'unit', 'skills', 'typeId', 'typeName', 'covers', 'kps', 'audited', 'status', 'note', 'text'];
const cell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
fs.writeFileSync(path.join(outDir, 'exam-coverage.csv'), [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n') + '\n');

const bucket = s => s.replace('unchecked:', '');
const count = (list, f) => list.filter(f).length;
const total = rows.length;
const by = key => {
  const m = new Map();
  for (const r of rows) { const k = r[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return m;
};
const line = list => `${list.length} | ${count(list, r => bucket(r.status) === 'covered')} | ${count(list, r => bucket(r.status) === 'partial')} | ${count(list, r => bucket(r.status) === 'missing')}`;
const UNIT = { M1: 'Exponents & surds', M2: 'Algebra', M3: 'Sequences & series', M4: 'Functions', M5: 'Trig functions', M6: 'Finance', M7: 'Calculus', M8: 'Probability', M9: 'Analytical geometry', M10: 'Trigonometry', M11: 'Sine, cosine & area rules', M12: 'Euclidean geometry', M13: 'Statistics' };

const gaps = [...by('typeId').entries()].map(([typeId, list]) => ({ typeId, list, st: bucket(list[0].status), name: list[0].typeName, note: list[0].note, covers: list[0].covers, marks: list.reduce((s, r) => s + (r.marks || 0), 0) }))
  .filter(g => g.st !== 'covered').sort((a, b) => b.list.length - a.list.length || b.marks - a.marks);

const audited = rows.filter(r => r.audited === 'yes');
let md = `# Exam coverage: do the lessons teach every past-paper question?

Generated by \`npm run coverage:report\` (scripts/exam-coverage-report.js). Data: [exam-coverage.csv](exam-coverage.csv), one row per part.

**Rule (Kaelo, TOG-41):** a learner must never get an exam question unless they have solved a similar one during learning or practice. A part is served (quiz or exam-style step) only when it has been **checked** against its memo, its skill type is **covered** by a knowledge point, and every topic in its \`covers\` list is mastered (quiz) or comes before the topic it is listed under (exam-style). Unchecked, partial and missing parts are held back.

**Scope:** the ${total} quiz-eligible parts from the November 2012–2021 papers (pre-2022, memo-keyed, on syllabus). Nov 2022 and later are exam-only and are not in quizzes. The Dipalo memo working decides what a part really tests.

## Root cause: "2x^(3/2) = 64" under Integer exponents

The question was **Nov 2015 Paper 1 Q1.1.3**, solve $2x^{-\\frac{5}{3}}=64$, 4 marks. The memo answer is $x=\\frac{1}{8}$. Its only bank tag was \`exp.laws-of-exponents\`, and \`caps.js\` SKILL_TOPIC maps that tag to \`exp-int\`.

**1. Why the exam-style step served a type nobody taught.** It came from \`exam-style.js\`, function \`paperItems(db, topicId)\`, which \`itemsFor\` / \`list\` / \`serve\` call. Its SQL joined \`nsc_node_skills\` to \`bank_skill_map\` on \`b.topic_id = ?\`. So any part with any tag mapping to the topic qualified, ordered by \`n.marks DESC, n.id\`, which put this 4-mark part first for exp-int. The step checked no mastery, ignored the memo-derived extra topics in \`gating-extra-topics.json\`, and never asked whether a lesson teaches the move. The old exp-int list also held series, graph and calculus parts. The quiz path (\`quiz.js\` \`eligibleLeaves\`) did require exp-rat for this part, but exp-rat only evaluates numbers such as $8^{2/3}$. A learner with exp-rat mastered could still be served it.

**2. Where problems like $2x^{p/q}=c$ were taught before this change.** Nowhere. exp-int's KPs (mastery-data.js) and its generator in core.js only simplify. exp-rat's two KPs ("Positive/Negative rational exponents") and its generator only evaluate $b^{m/n}$. No exponent lesson file existed. The only solve-type item was the exam-style original \`xr-solve-power\` ($x^{3/2}=27$), and no KP stood behind it.

**Now:**
- New topic \`exp-rat-eq\` (after exp-rat). Its KPs are "Solve $x^{p/q}=c$ with the reciprocal power" and "Divide first: $a\\,x^{\\pm p/q}=c$". Lessons are in \`public/kp-lessons-exp.js\` and the generator is \`genExpRatEq\` in \`public/caps-gen.js\`.
- New topic \`exp-solve\` (after exp-int) covers same-base equations, taking out the smallest power, and solving by taking out a common power. Its generator is \`genExpSolve\`.
- Every audited part carries a \`covers\` list in \`data/nsc/taxonomy/exam-coverage.json\`, read through \`coverage.js\`. The quiz and the exam-style step both gate on it, and parts whose type is held are never served.
- 2015-1.1.3 now needs \`exp-rat-eq\`.
- Gap KPs (lessons in \`public/kp-lessons-gaps.js\`, generators in \`public/caps-gen.js\`): \`histograms.kp2\` ogives; new topic \`graph-ineq\` (unit c3, after poly-ineq, vertex and hyperbola) for inequalities read from graphs and the sign of a product; \`derivative-graph.kp2–3\` concavity, inflection and $f''$ as a rate; \`seq-arithmetic.kp3\` sub-sequences; \`reduction.kp2\` ratios from a point; \`inclination.kp2\` the angle between two lines; \`word-arrangements.kp2\` arrangements with restrictions.

## How to read the status

- **covered**: a knowledge point has a worked example and a practice generator for this type at about this difficulty.
- **partial**: a knowledge point teaches the idea, but the exam part adds a step or a form the lessons never practise.
- **missing**: nothing in the course practises it.
- **checked** parts (${audited.length}) were classified one by one from the question and the memo working. The other ${total - audited.length} are **unchecked** and held back; the tables give them a first-pass estimate from their first skill tag, only to plan the next batches.

## Totals

| | parts | covered | partial | missing |
|---|---|---|---|---|
| All (checked + first-pass estimate) | ${line(rows)} |
| Checked (gates quizzes) | ${line(audited)} |
| Unchecked (estimate only, held) | ${line(rows.filter(r => r.audited === 'no'))} |

Served now: ${count(audited, r => r.status === 'covered')} parts. Held back: ${total - count(audited, r => r.status === 'covered')} (${total - audited.length} unchecked, ${count(audited, r => r.status !== 'covered')} checked with a gap).

## Batches

| Batch | scope | checked | covered | partial | missing |
|---|---|---|---|---|---|
${(coverage.data().batches || []).map(b => { const list = rows.filter(r => b.ids.includes(r.id)); return `| ${b.batch} | ${b.scope} | ${line(list)} |`; }).join('\n')}

## By CAPS unit

| Unit | parts | covered | partial | missing |
|---|---|---|---|---|
${[...by('unit').entries()].sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1))).map(([u, list]) => `| ${u} ${UNIT[u] || ''} | ${line(list)} |`).join('\n')}

## Top gaps (partial or missing), most parts first

| Skill type | parts | marks | status | taught by now | what's missing |
|---|---|---|---|---|---|
${gaps.slice(0, 30).map(g => `| ${g.name || g.typeId} | ${g.list.length} | ${g.marks} | ${g.st}${g.list[0].audited === 'no' ? ' (est.)' : ''} | ${g.covers.split(' ').map(id => names.get(id) || id).join(', ')} | ${g.note} |`).join('\n')}

## Checked parts

| Part | Question | Type | Covered by | Status |
|---|---|---|---|---|
${audited.map(r => `| ${r.id} | ${r.text.replace(/\|/g, '\\|')} | ${r.typeName} | ${r.kps || r.covers} | ${r.status} |`).join('\n')}

## Plan for the rest

1. ${audited.length === rows.length ? "Every part is checked. Re-check a part when its memo, its covers list or the knowledge point it relies on changes, and record that as a new batch." : "Check the remaining parts in batches of about 100 (topics nearest the learner's frontier first, then the heaviest gaps), moving each into \`data/nsc/taxonomy/exam-coverage.json\` with the batch recorded. The coverage test then pins each one and its floor of servable parts rises."}
2. For each partial or missing type, add a knowledge point with a worked lesson and a generator, then flip the type to covered. Work down the Top gaps table above, largest first.
3. Topics already mastered get new knowledge points appended at the end: a mastered topic stays mastered, and its reviews start drawing the new part. Where the new skill is big enough, it becomes its own small topic (as exp-solve and exp-rat-eq did), which simply opens as new work.

## Sources

Exam parts and working: DBE NSC Mathematics November papers 2012–2021 and the Dipalo memos (authoritative). New lessons draw on Siyavula Everything Maths Gr 10–11 (CC BY, structure only), OpenStax College Algebra 2e 1.3 (ideas only) and Paul's Online Notes (pacing). Wording and examples are our own.
`;
fs.writeFileSync(path.join(outDir, 'exam-coverage.md'), md);
console.log(JSON.stringify({ total, audited: audited.length, covered: count(rows, r => bucket(r.status) === 'covered'), partial: count(rows, r => bucket(r.status) === 'partial'), missing: count(rows, r => bucket(r.status) === 'missing') }));
if (server && server.close) server.close();
db.close();
process.exit(0);
