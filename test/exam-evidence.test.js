// Mock-exam misses feed mastery: node test/exam-evidence.test.js
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-examev-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { db } = require('../server.js');
const quiz = require('../quiz.js');
const catalog = require('../catalog.js');
const Mastery = require('../public/mastery.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const DAY = 864e5, NOW = Date.UTC(2026, 10, 30, 8);

// Small catalog: power-rule <- tangent-calc (tangent-calc builds on power-rule).
const CAT = {
  topics: [
    { id: 'power-rule', name: 'Rules of differentiation', pre: [] },
    { id: 'tangent-calc', name: 'Equations of tangents', pre: ['power-rule'] },
    { id: 'vertex', name: 'Parabolas', pre: [] },
    { id: 'hyperbola', name: 'Hyperbolas', pre: [] },
  ],
  encompassing: [],
};
const mastered = (lv, due) => ({ lv, due, a: 5, c: 5, last: NOW - DAY });
function start() {
  const p = Mastery.emptyProgress();
  p.skills = {
    'power-rule': mastered(3, NOW + 5 * DAY),
    'tangent-calc': mastered(2, NOW + 3 * DAY),
    vertex: mastered(2, NOW + 4 * DAY),
    // hyperbola: not learned
  };
  return p;
}
const row = (id, marks, topics, extra = {}) => ({ id, marks, topics, ok: false, checkable: true, answered: true, ...extra });

t('one small miss on a mastered topic brings its review forward to now, nothing else', () => {
  const r = Mastery.applyExamEvidence(start(), { key: 'p1:1', paperId: 'p1', now: NOW, rows: [row('a', 2, ['vertex'])] }, CAT);
  assert.equal(r.applied, true);
  const s = r.progress.skills.vertex;
  assert.equal(s.due, NOW); assert.equal(s.lv, 2); assert.ok(!s.fix);
  assert.deepEqual(r.summary.topics.map(x => [x.id, x.action]), [['vertex', 'review']]);
  assert.equal(r.progress.skills['power-rule'].due, NOW + 5 * DAY);
});

t('strong evidence (4+ marks over 2+ parts) flags repair and FIRe pulls dependent topics earlier', () => {
  const rows = [row('a', 3, ['power-rule']), row('b', 2, ['power-rule'])];
  const r = Mastery.applyExamEvidence(start(), { key: 'p1:2', paperId: 'p1', now: NOW, rows }, CAT);
  const s = r.progress.skills['power-rule'];
  assert.equal(s.fix, 1); assert.equal(s.lv, 2); assert.equal(s.due, NOW);
  assert.ok(r.progress.skills['tangent-calc'].due < NOW + 3 * DAY, 'tangent-calc builds on power-rule, so its review moves earlier');
  assert.equal(r.summary.topics[0].action, 'repair'); assert.equal(r.summary.topics[0].lost, 5);
});

t('one big part alone is not strong evidence (could be a single slip)', () => {
  const r = Mastery.applyExamEvidence(start(), { key: 'p1:3', now: NOW, rows: [row('a', 6, ['power-rule'])] }, CAT);
  assert.ok(!r.progress.skills['power-rule'].fix);
  assert.equal(r.summary.topics[0].action, 'review');
});

t('blank parts, memo-judged parts, correct parts and unknown topics are ignored', () => {
  const rows = [
    row('a', 5, ['vertex'], { answered: false }),
    row('b', 5, ['vertex'], { checkable: false, ok: null }),
    row('c', 5, ['vertex'], { ok: true }),
    row('d', 5, ['not-in-course']),
  ];
  const before = start();
  const r = Mastery.applyExamEvidence(before, { key: 'p1:4', now: NOW, rows }, CAT);
  assert.deepEqual(r.summary.topics, []);
  assert.deepEqual(r.progress.skills, before.skills);
});

t('unlearned topics are reported but not changed', () => {
  const r = Mastery.applyExamEvidence(start(), { key: 'p1:5', now: NOW, rows: [row('a', 4, ['hyperbola']), row('b', 4, ['hyperbola'])] }, CAT);
  assert.equal(r.summary.topics[0].action, 'not-learned');
  assert.equal(r.progress.skills.hyperbola, undefined);
});

t('marks are split across the topics a part maps to', () => {
  const r = Mastery.applyExamEvidence(start(), { key: 'p1:6', now: NOW, rows: [row('a', 4, ['vertex', 'power-rule'])] }, CAT);
  assert.deepEqual(r.summary.topics.map(x => x.lost), [2, 2]);
});

t('idempotent: re-marking the same attempt changes nothing', () => {
  const rows = [row('a', 3, ['power-rule']), row('b', 2, ['power-rule'])];
  const first = Mastery.applyExamEvidence(start(), { key: 'p1:7', now: NOW, rows }, CAT);
  const again = Mastery.applyExamEvidence(first.progress, { key: 'p1:7', now: NOW + DAY, rows }, CAT);
  assert.equal(again.applied, false);
  assert.equal(again.progress, first.progress);
  assert.deepEqual(again.summary, first.summary);
  assert.equal(Mastery.examEvidenceFor(first.progress, 'p1:7').topics[0].id, 'power-rule');
});

t('a repeated miss in another attempt within 60 days is strong evidence', () => {
  const one = Mastery.applyExamEvidence(start(), { key: 'p1:8', now: NOW, rows: [row('a', 1, ['vertex'])] }, CAT);
  // Learner reviews vertex successfully in between (due pushed out again).
  const p = { ...one.progress, skills: { ...one.progress.skills, vertex: mastered(3, NOW + 10 * DAY) } };
  const two = Mastery.applyExamEvidence(p, { key: 'p2:9', now: NOW + 5 * DAY, rows: [row('x', 1, ['vertex'])] }, CAT);
  assert.equal(two.summary.topics[0].action, 'repair'); assert.equal(two.summary.topics[0].repeated, true);
  const late = Mastery.applyExamEvidence(p, { key: 'p2:10', now: NOW + 70 * DAY, rows: [row('x', 1, ['vertex'])] }, CAT);
  assert.equal(late.summary.topics[0].repeated, false, 'outside the window it is not a repeat');
  assert.notEqual(late.summary.topics[0].action, 'repair');
});

t('history is bounded', () => {
  let p = start();
  for (let i = 0; i < 30; i++) p = Mastery.applyExamEvidence(p, { key: 'k' + i, now: NOW + i, rows: [] }, CAT).progress;
  assert.equal(Object.keys(p.examEvidence.applied).length, Mastery.EXAM_EVIDENCE.keep);
  assert.ok(p.examEvidence.applied.k29 && !p.examEvidence.applied.k0);
});

t('real exam marking returns the course topics for each part', () => {
  const marked = quiz.markExam(db, '2024-nov-p1', {});
  assert.ok(marked.length > 20);
  assert.ok(marked.every(r => Array.isArray(r.topics)));
  assert.ok(marked.filter(r => r.topics.length).length > marked.length / 2);
});

t('end to end: a real paper with wrong answers schedules CAPS topics', () => {
  const cat = catalog.learner(db, 'gr12-caps');
  const view = { topics: cat.topics, encompassing: cat.encompassing };
  const marked = quiz.markExam(db, '2024-nov-p1', {}).map(r => ({ ...r, ok: r.checkable ? false : null, answered: true }));
  const p = Mastery.emptyProgress();
  for (const tp of cat.topics) p.skills[tp.id] = mastered(2, NOW + 7 * DAY);
  const r = Mastery.applyExamEvidence(p, { key: '2024-nov-p1:1', paperId: '2024-nov-p1', now: NOW, rows: marked }, view);
  assert.ok(r.summary.topics.length > 3);
  assert.ok(r.summary.topics.some(x => x.action === 'repair'));
  for (const x of r.summary.topics) assert.ok(cat.topics.some(tp => tp.id === x.id));
});

for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
