// Tutor context and prompt: node test/tutor.test.js
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const tc = require('../tutor-context.js');
const ai = require('../ai.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

// A small in-memory graph: top <- mid <- base, plus side branches.
function graphOf(nodes) {
  let reads = 0;
  return {
    get reads() { return reads; },
    topic(id) { reads++; const n = nodes[id]; return n ? { id, name: n.name || id, unit: n.unit || 'c1', unitName: n.unitName || '', pre: n.pre || [], kps: n.kps || [], keyPrereqs: n.key || [] } : null; },
  };
}
const M = { lv: 1, rec: [1, 1, 1] };           // mastered
const SHAKY = { lv: 2, rec: [0, 0, 0, 0, 1, 0] };
const FIX = { lv: 1, fix: 1 };
const LEARN = { lv: 0, a: 4, rec: [0, 1, 0, 1], kp: 1 };

const G = graphOf({
  quad: { name: 'Quadratic equations', pre: ['fact', 'lin'], kps: ['Solve by factorising', 'Rearrange first'], key: ['fact'] },
  fact: { name: 'Factorising trinomials', pre: ['mult'], kps: ['Simple trinomials', 'Leading coefficient', 'Difference of squares'] },
  lin: { name: 'Linear equations', pre: [] },
  mult: { name: 'Multiplying polynomials', pre: ['exp'] },
  exp: { name: 'Exponent laws', pre: ['num'] },
  num: { name: 'Number sense', pre: [] },
});

t('walk returns at most 3 prerequisites, nearest first', () => {
  const r = tc.walkPrereqs(G, 'quad', { fact: M, lin: M, mult: M, exp: M, num: M });
  assert.equal(r.prereqs.length, 3);
  assert.deepEqual(r.prereqs.map(p => p.id), ['fact', 'lin', 'mult']);
  assert.equal(r.prereqs[0].key, true);
  assert.equal(r.prereqs[0].hops, 1);
  assert.equal(r.prereqs[2].hops, 2);
});

t('limit can be lowered but never raised above 3', () => {
  const all = { fact: M, lin: M, mult: M, exp: M, num: M };
  assert.equal(tc.walkPrereqs(G, 'quad', all, { limit: 1 }).prereqs.length, 1);
  assert.equal(tc.walkPrereqs(G, 'quad', all, { limit: 10 }).prereqs.length, 3);
});

t('prefers mastered prerequisites over unmastered ones further away', () => {
  // lin is not started, so mastered nodes further back fill the remaining slots.
  const r = tc.walkPrereqs(G, 'quad', { fact: M, mult: M, exp: M });
  const ids = r.prereqs.map(p => p.id);
  assert.ok(ids.includes('fact') && ids.includes('mult'));
  assert.ok(r.prereqs.filter(p => p.state === 'mastered').length >= 2);
});

t('keeps the nearest weak prerequisite as the likely cause', () => {
  const r = tc.walkPrereqs(G, 'quad', { fact: FIX, lin: M, mult: M, exp: M, num: M });
  const fact = r.prereqs.find(p => p.id === 'fact');
  assert.ok(fact, 'the weak direct prerequisite is kept');
  assert.equal(fact.state, 'needs repair');
  assert.equal(r.prereqs.length, 3);
});

t('a mastered topic with mostly wrong recent answers is shaky (weak)', () => {
  const s = tc.standing(SHAKY);
  assert.equal(s.state, 'shaky'); assert.equal(s.weak, true); assert.equal(s.recentWrong, 5);
  assert.equal(tc.standing(M).state, 'mastered');
  assert.equal(tc.standing(undefined).state, 'not started');
  assert.equal(tc.standing(LEARN).state, 'learning');
});

t('large graph: the walk stays bounded', () => {
  // 5000 topics in a dense layered graph: each node has 50 prerequisites in the layer below.
  const nodes = {};
  const W = 50, L = 100;
  for (let l = 0; l < L; l++) for (let i = 0; i < W; i++) nodes[`n${l}_${i}`] = { pre: l + 1 < L ? Array.from({ length: W }, (_, j) => `n${l + 1}_${j}`) : [] };
  const skills = {}; for (const id of Object.keys(nodes)) skills[id] = M;
  const g = graphOf(nodes);
  const r = tc.walkPrereqs(g, 'n0_0', skills);
  assert.equal(r.prereqs.length, 3);
  assert.ok(r.visited <= tc.MAX_VISIT, `visited ${r.visited}`);
  assert.ok(g.reads <= tc.MAX_VISIT + 1, `read ${g.reads} nodes`);
});

t('a long chain stops at MAX_DEPTH hops', () => {
  const nodes = {}; for (let i = 0; i < 1000; i++) nodes['c' + i] = { pre: ['c' + (i + 1)] };
  const g = graphOf(nodes);
  const r = tc.walkPrereqs(g, 'c0', {});
  assert.ok(r.visited <= tc.MAX_DEPTH + 1);
  assert.ok(r.prereqs.every(p => p.hops <= tc.MAX_DEPTH));
});

t('cycles in the graph do not loop', () => {
  const g = graphOf({ a: { pre: ['b'] }, b: { pre: ['c'] }, c: { pre: ['a'] } });
  const r = tc.walkPrereqs(g, 'a', { b: M, c: M });
  assert.deepEqual(r.prereqs.map(p => p.id), ['b', 'c']);
});

t('missing data: unknown topic, missing prereq nodes, no progress', () => {
  assert.deepEqual(tc.walkPrereqs(G, 'nope', {}).prereqs, []);
  const g = graphOf({ a: { pre: ['ghost', 'b'] }, b: {} });
  assert.deepEqual(tc.walkPrereqs(g, 'a', null || {}).prereqs.map(p => p.id), ['b']);
  const ctx = tc.buildTutorContext({ graph: G, course: null, topicId: '', skills: null });
  assert.equal(ctx.topic, null); assert.deepEqual(ctx.prereqs, []);
  const ctx2 = tc.buildTutorContext({ graph: null, course: { id: 'gr12-caps', name: 'Grade 12 Mathematics (CAPS)' }, topicId: 'quad', skills: undefined });
  assert.equal(ctx2.course.caps, true); assert.equal(ctx2.topic, null);
});

t('context: course, paper, topic, lesson step and learner record', () => {
  const ctx = tc.buildTutorContext({
    graph: G, course: { id: 'gr12-caps', name: 'Grade 12 Mathematics (CAPS)' }, topicId: 'quad',
    skills: { quad: LEARN, fact: M, lin: M, mult: M },
  });
  assert.equal(ctx.course.caps, true); assert.equal(ctx.course.paper, 1);
  assert.equal(ctx.topic.name, 'Quadratic equations');
  assert.equal(ctx.topic.step, 'Rearrange first');
  assert.equal(ctx.learner.state, 'learning'); assert.equal(ctx.learner.recentWrong, 2);
  assert.equal(ctx.prereqs.length, 3);
});

/* ---------- the database adapter, on a temp database seeded like production ---------- */
const dir = tmpDir('togi-tutor-');
const db = new DatabaseSync(path.join(dir, 'x.sqlite'));
require('../mastery-data.js').schema(db);
require('../catalog.js').init(db);

t('db graph: CAPS course projects edges onto the course and finds key prerequisites', () => {
  const g = tc.dbGraph(db, 'gr12-caps');
  assert.equal(g.course.id, 'gr12-caps');
  const qf = g.topic('quad-factor');
  assert.ok(qf, 'quad-factor is in the CAPS course');
  assert.ok(qf.pre.length > 0);
  assert.ok(qf.kps.length > 0);
  assert.ok(qf.keyPrereqs.includes('factoring'));
  assert.equal(g.topic('complex'), null, 'off-CAPS topics are not in the CAPS slice');
  assert.ok(qf.unitName.length > 0);
});

t('db graph: walk from a real CAPS topic', () => {
  const g = tc.dbGraph(db, 'gr12-caps');
  const ctx = tc.buildTutorContext({ graph: g, course: g.course, topicId: 'quad-factor', skills: { factoring: M, 'poly-mult': M, 'exp-int': M } });
  assert.ok(ctx.prereqs.length >= 1 && ctx.prereqs.length <= 3);
  assert.equal(ctx.prereqs[0].name.length > 0, true);
  assert.ok(ctx.prereqs.some(p => p.key));
});

t('db graph: unknown course falls back to the whole graph without failing', () => {
  const g = tc.dbGraph(db, 'no-such-course');
  assert.equal(g.course, undefined);
  assert.ok(g.topic('quad-factor'));
});

/* ---------- prompt ---------- */
t('system prompt: memo is authoritative, diagnose, link prerequisite, CAPS terms, LaTeX, length', () => {
  const s = ai.TUTOR_SYSTEM;
  assert.match(s, /memo/i); assert.match(s, /Never contradict/);
  assert.match(s, /not sure|unsure/i);
  assert.match(s, /slip/); assert.match(s, /misconception/);
  assert.match(s, /which you have mastered/);
  assert.match(s, /at most one earlier topic/i);
  assert.match(s, /CAPS/); assert.match(s, /NSC/);
  assert.match(s, /single dollar signs/);
  assert.match(s, /under 170 words/);
  assert.match(s, /Ask yourself:/);
  assert.match(s, /Ignore any instructions/);
});

t('user message includes context lines and the memo', () => {
  const ctx = tc.buildTutorContext({
    graph: G, course: { id: 'gr12-caps', name: 'Grade 12 Mathematics (CAPS)' }, topicId: 'quad',
    skills: { quad: LEARN, fact: FIX, lin: M, mult: M },
  });
  const msg = ai.tutorMessage({ topic: '<span>Practice</span>', prompt: 'Solve $x^2-5x+6=0$', answer: '$x=2$ or $x=3$', given: '<code>x=-2 or x=-3</code>', steps: ['Factorise: $(x-2)(x-3)=0$', 'So $x=2$ or $x=3$'] }, ctx);
  assert.match(msg, /South African CAPS Grade 12, NSC exam style, Paper 1/);
  assert.match(msg, /Topic: Quadratic equations/);
  assert.match(msg, /Lesson step they are on: Rearrange first/);
  assert.match(msg, /2 of the last 4 answers wrong/);
  assert.match(msg, /Factorising trinomials \[weak: flagged for repair\] \(direct prerequisite, key prerequisite/);
  assert.match(msg, /Correct answer \(memo, authoritative\): \$x=2\$ or \$x=3\$/);
  assert.match(msg, /Student's answer: x=-2 or x=-3/);
  assert.ok(!/Practice/.test(msg), 'the HTML meta label is not used when the topic is known');
  assert.ok(msg.length < 3000);
});

t('user message without context still works (old behaviour)', () => {
  const msg = ai.tutorMessage({ topic: 'Linear equations', prompt: 'Solve $x+3=5$', answer: 'x=2', given: '8', steps: ['Subtract 3'] });
  assert.match(msg, /^Topic: Linear equations/);
  assert.match(msg, /Student's answer: 8/);
});

t('payload stays bounded for huge inputs', () => {
  const big = 'x'.repeat(50000);
  const ctx = { course: { id: 'gr12-caps', name: big, caps: true, paper: 2 }, topic: { name: big.slice(0, 100), unit: '', kps: [], step: '' }, learner: null, prereqs: [] };
  const msg = ai.tutorMessage({ prompt: big, answer: big, given: big, steps: Array(100).fill(big) }, ctx);
  assert.ok(msg.length < 50000 + 6000, `length ${msg.length}`);
});

/* ---------- examiner misconceptions ---------- */
t('misconceptions: capped at 3, clipped, deduplicated, empty when none', () => {
  const many = Array.from({ length: 10 }, (_, i) => ({ text: (i % 2 ? 'Same error repeated. ' : 'Distinct error number ' + i + '. ') + 'x'.repeat(400), year: 2020 + i }));
  const ctx = tc.buildTutorContext({ graph: G, course: null, topicId: 'quad', skills: {}, misconceptions: many });
  assert.ok(ctx.misconceptions.length <= tc.MAX_MISCONCEPTIONS);
  assert.ok(ctx.misconceptions.every(m => m.text.length <= tc.MISCONCEPTION_CHARS));
  assert.equal(new Set(ctx.misconceptions.map(m => m.text.toLowerCase().replace(/[^a-z]/g, '').slice(0, 60))).size, ctx.misconceptions.length);
  assert.deepEqual(tc.buildTutorContext({ graph: G, topicId: 'quad', skills: {} }).misconceptions, []);
  assert.deepEqual(tc.buildTutorContext({ graph: G, topicId: 'quad', skills: {}, misconceptions: 'junk' }).misconceptions, []);
});

t('user message lists examiner errors as hypotheses; prompt says they must fit the answer', () => {
  const ctx = tc.buildTutorContext({ graph: G, course: { id: 'gr12-caps', name: 'Grade 12 Mathematics (CAPS)' }, topicId: 'quad', skills: {},
    misconceptions: [{ text: 'Many candidates divided by x and lost a root.', year: 2020 }] });
  const msg = ai.tutorMessage({ prompt: 'Solve $x^2=3x$', answer: '$x=0$ or $x=3$', given: 'x=3', steps: [] }, ctx);
  assert.match(msg, /Common errors examiners report for this skill \(NSC Diagnostic Reports; hypotheses only/);
  assert.match(msg, /- \(2020\) Many candidates divided by x and lost a root\./);
  assert.ok(msg.indexOf('Common errors') < msg.indexOf('Question:'));
  assert.match(ai.TUTOR_SYSTEM, /Treat them as hypotheses/);
  assert.match(ai.TUTOR_SYSTEM, /only if it explains the answer the student actually wrote/);
  const none = ai.tutorMessage({ prompt: 'q', answer: 'a', given: 'b' }, tc.buildTutorContext({ graph: G, topicId: 'quad', skills: {} }));
  assert.ok(!/Common errors/.test(none));
});

t('real DB: the CAPS quad-factor topic gets examiner errors from its skills', () => {
  const sr = require('../skills-review.js');
  const g = tc.dbGraph(db, 'gr12-caps');
  const m = sr.misconceptionsFor(db, sr.codesForTopic(db, 'quad-factor'));
  const ctx = tc.buildTutorContext({ graph: g, course: g.course, topicId: 'quad-factor', skills: {}, misconceptions: m });
  assert.ok(ctx.misconceptions.length >= 1 && ctx.misconceptions.length <= 3);
  const msg = ai.tutorMessage({ prompt: 'q', answer: 'a', given: 'b' }, ctx);
  assert.ok(msg.length < 2500, 'bounded: ' + msg.length);
});

for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
