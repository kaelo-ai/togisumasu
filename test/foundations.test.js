'use strict';
// The Key idea layer (TOG-47, extended by TOG-53): trace-down evidence and the trigger, the probe
// and check rules, the no-relock invariant, the legacy-key migration and the generators of all 31
// Key ideas below the course (Grade 9 and the hidden Grade 10 nodes).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Mastery = require('../public/mastery.js');
const core = require('../public/core.js');
const caps = require('../caps.js');
const CapsGen = require('../public/caps-gen.js');
const G = require('../public/geo-anim.js');
require('../public/geo-anim-keyideas.js');
const F = require('../public/foundations.js');
const GL = require('../public/graph-links.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); }
}
const DAY = 864e5;
const NOW = Date.UTC(2026, 11, 8, 8, 0, 0);
const CAT = { topics: caps.TOPICS, courseId: 'gr12-caps' };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
const chordQ = n => ({ key: 'chord-' + n, type: 'num', val: 4, steps: ['$OM\\perp AB$', `$AM^2=OA^2-OM^2$ (Pythagoras)`], prompt: 'chord ' + n });
const plainQ = n => ({ key: 'plain-' + n, type: 'num', val: 1, steps: ['Equal chords subtend equal angles'], prompt: 'plain ' + n });
// A learner who has euc-revision (the key prerequisite of euc-chords) fresh and euc-chords mastered.
function learner(extra) {
  let p = Mastery.emptyProgress();
  p = Mastery.writeSkill(p, 'euc-revision', { lv: 3, due: NOW + 10 * DAY, last: NOW - 2 * DAY });
  p = Mastery.writeSkill(p, 'euc-chords', { lv: 1, due: NOW + 3 * DAY, last: NOW - DAY });
  return { ...p, ...(extra || {}) };
}
const miss = (p, q, now = NOW, topicId = 'euc-chords', mode = 'practice') => F.noteAnswer(p, { topicId, ok: false, q, mode, now }, CAT);
const hit = (p, q, now = NOW, topicId = 'euc-chords', mode = 'practice') => F.noteAnswer(p, { topicId, ok: true, q, mode, now }, CAT);
function triggered() {
  let r = miss(learner(), chordQ(1));
  r = miss(r.progress, chordQ(2), NOW + 60e3);
  assert.equal(r.fired, 'g9-pythagoras');
  return r.progress;
}

// Miss/hit at a chosen knowledge point: euc-chords KP 0 and 1 always use Pythagoras (a KP-level
// support link, w 2); KP 2 only has the topic-level link (w 0.6).
const ans = (ok, p, q, now = NOW, topicId = 'euc-chords', mode = 'practice', kp = 0) => F.noteAnswer(p, { topicId, ok, q, mode, now, kp }, CAT);
const score = (p, id, now) => F.scoreOf(F.jitOf(p), id, now).score;
const find = (rows, id) => rows.find(e => e.id === id);

/* ---------- trace-down evidence (D2) ---------- */
t('a step that names the idea ("(Pythagoras)") is a tag: +2 on a miss, -1 when right', () => {
  const m = find(F.traceOf(chordQ(1), 'euc-chords', false, { catalog: CAT }), 'g9-pythagoras');
  assert.deepEqual([m.s, m.kind], [2, 'tag']);
  assert.equal(find(F.traceOf(chordQ(1), 'euc-chords', true, { catalog: CAT }), 'g9-pythagoras').s, -1);
});
t('static past-paper tags (q.gaps) are tags too, and old f-* ids are read as their Grade 9 node', () => {
  const rows = F.traceOf({ gaps: ['f-pythagoras', 'g9-similarity'] }, 'euc-similar', false, { catalog: CAT });
  assert.deepEqual(rows.filter(r => r.kind === 'tag').map(r => r.id).sort(), ['g9-pythagoras', 'g9-similarity']);
});
t('a KP that always uses the idea counts its link weight; a topic-level link counts only on a miss (cause 4)', () => {
  const kp0 = find(F.traceOf(plainQ(1), 'euc-chords', false, { catalog: CAT, kp: 0 }), 'g9-pythagoras');
  assert.deepEqual([kp0.s, kp0.kind], [2, 'kp']);
  assert.equal(find(F.traceOf(plainQ(1), 'euc-chords', true, { catalog: CAT, kp: 0 }), 'g9-pythagoras').s, -1);
  const kp2 = find(F.traceOf(plainQ(1), 'euc-chords', false, { catalog: CAT, kp: 2 }), 'g9-pythagoras');
  assert.deepEqual([kp2.s, kp2.kind], [0.6, 'edge']);
  // A right answer at a KP that does not use Pythagoras says nothing about it.
  assert.equal(find(F.traceOf(plainQ(1), 'euc-chords', true, { catalog: CAT, kp: 2 }), 'g9-pythagoras'), undefined);
});
t('a right answer on a different skill leaves the gap evidence alone (cause 4)', () => {
  let r = ans(false, learner(), plainQ(1), NOW, 'euc-chords', 'practice', 2);
  const before = score(r.progress, 'g9-pythagoras', NOW);
  for (let i = 0; i < 5; i++) r = ans(true, r.progress, plainQ(10 + i), NOW + (i + 1) * 1000, 'euc-chords', 'practice', 2);
  for (let i = 0; i < 5; i++) r = ans(true, r.progress, { key: 'int' + i, steps: ['$-3+5=2$'] }, NOW + 9000 + i, 'exp-int');
  assert.equal(score(r.progress, 'g9-pythagoras', NOW + 20000), before);
});
t('a chosen multiple-choice distractor tagged with a Key idea counts +2', () => {
  const q = { type: 'mc', options: [{ tex: '14', ok: false, mis: 'g9-pythagoras' }, { tex: '10', ok: true }], steps: [] };
  assert.equal(find(F.traceOf(q, 'exp-int', false, { catalog: CAT, given: 0 }), 'g9-pythagoras').s, 2);
  assert.equal(find(F.traceOf(q, 'exp-int', false, { catalog: CAT, given: 1 }), 'g9-pythagoras'), undefined);
});
t('real chord questions from the generator carry the Pythagoras tag', () => {
  let tagged = 0;
  for (let i = 0; i < 40; i++) { const q = CapsGen.GENERATORS['euc-chords'](0); if (F.traceOf(q, 'euc-chords', false, { catalog: CAT }).some(e => e.id === 'g9-pythagoras' && e.kind === 'tag')) tagged++; }
  assert.ok(tagged > 0, 'no generated chord question named Pythagoras in its steps');
});
t('the support link set reaches every one of the 31 Key ideas, and only Key ideas or course topics', () => {
  const ids = new Set(caps.TOPICS.map(x => x.id).concat(core.SK.map(x => x.id)));
  const reached = new Set();
  for (const e of GL.SUPPORT) { assert.ok(ids.has(e.from), e.from); assert.ok(F.isFoundation(e.to) || ids.has(e.to), e.to); if (F.isFoundation(e.to)) reached.add(e.to); }
  for (const n of GL.HIDDEN) for (const p of n.pre) if (F.isFoundation(p)) reached.add(p);
  assert.deepEqual(F.FOUNDATIONS.map(f => f.id).filter(id => !reached.has(id)), []);
});

t('cues stay narrow: ordinary course steps do not name a Key idea they do not use', () => {
  const steps = [
    '$OM\\perp AB$ (line from centre to midpoint of chord)', 'the midpoint $M$ of $AB$',
    '$x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$, so both roots are real', '$\\mathrm{LHS}=\\mathrm{RHS}$',
    'for all real numbers $x$', '$\\csc\\theta$ is the reciprocal of $\\sin\\theta$', 'correct trig ratio',
  ];
  for (const text of steps) {
    const rows = F.traceOf({ key: 'n', steps: [text] }, 'exp-int', false, { catalog: CAT, mode: 'quiz' });
    assert.deepEqual(rows.map(r => r.id), [], text);
  }
});

/* ---------- past papers, quizzes and mocks: tagged parts only (D3) ---------- */
t('an assessment miss counts only for tagged parts: no KP, edge or prerequisite evidence', () => {
  for (const mode of ['quiz', 'test', 'nsc', 'exam', 'mock']) {
    assert.deepEqual(F.traceOf(plainQ(1), 'euc-chords', false, { catalog: CAT, mode, kp: 0 }), [], mode);
    const rows = F.traceOf({ key: 'p', gaps: ['g9-pythagoras'] }, 'euc-chords', false, { catalog: CAT, mode, kp: 0 });
    assert.deepEqual(rows.map(r => [r.id, r.kind, r.s]), [['g9-pythagoras', 'tag', 2]], mode);
  }
});
t('two tagged past-paper misses build the evidence; the probe waits for practice', () => {
  let r = ans(false, learner(), { key: 'nsc:2014-nov-p2-8.3.2', gaps: ['g9-pythagoras'] }, NOW, 'euc-chords', 'nsc');
  r = ans(false, r.progress, { key: 'nsc:2018-nov-p2-4.5.1', gaps: ['g9-pythagoras'] }, NOW + 1000, 'euc-chords', 'mock');
  assert.equal(score(r.progress, 'g9-pythagoras', NOW + 1000), 4);
  assert.equal(F.jitOf(r.progress).on.fid, 'g9-pythagoras');
  assert.equal(F.task(r.progress, NOW + 2000).stage, 'probe');
});
t('placement and the Key idea\'s own questions never count', () => {
  for (const mode of ['place', 'placement', 'jit']) {
    let r = ans(false, learner(), chordQ(1), NOW, 'euc-chords', mode);
    r = ans(false, r.progress, chordQ(2), NOW + 1000, 'euc-chords', mode);
    assert.equal(r.fired, null, mode);
    assert.equal(score(r.progress, 'g9-pythagoras', NOW + 1000), 0, mode);
  }
});

/* ---------- the trigger ---------- */
t('two tagged misses on two different questions fire a probe (score 4, 2 questions)', () => {
  const p = triggered();
  const on = p.jit.on;
  assert.deepEqual([on.fid, on.stage, on.from], ['g9-pythagoras', 'probe', 'euc-chords']);
  assert.deepEqual(on.path, ['euc-chords', 'g9-pythagoras']);
  assert.equal(F.task(p, NOW + 120e3).stage, 'probe');
  assert.deepEqual(F.activeTrace(p).path, ['euc-chords', 'g9-pythagoras']);
});
t('the same question missed twice does not fire (needs 2 different questions)', () => {
  let r = miss(learner(), chordQ(1));
  r = miss(r.progress, chordQ(1), NOW + 60e3);
  assert.equal(r.fired, null);
  assert.equal(score(r.progress, 'g9-pythagoras', NOW + 60e3), 4);
});
t('one tagged miss alone (score 2) does not fire; right answers that use the idea pull it down', () => {
  let r = miss(learner(), chordQ(1));
  assert.equal(r.fired, null);
  r = hit(r.progress, chordQ(5), NOW + 1000);
  r = hit(r.progress, chordQ(6), NOW + 1500);
  r = miss(r.progress, chordQ(2), NOW + 2000);
  assert.equal(r.fired, null);
  assert.equal(score(r.progress, 'g9-pythagoras', NOW + 2000), 2);
  assert.equal(F.jitOf(r.progress).on, null);
});
t('evidence older than the 21-day window is ignored', () => {
  let r = miss(learner(), chordQ(1), NOW - 22 * DAY);
  r = miss(r.progress, chordQ(2), NOW);
  assert.equal(r.fired, null);
  assert.equal(score(r.progress, 'g9-pythagoras', NOW), 2);
  r = miss(learner(), chordQ(1), NOW - 20 * DAY);
  r = miss(r.progress, chordQ(2), NOW);
  assert.equal(r.fired, 'g9-pythagoras');
});
t('weak topic-level evidence alone needs many misses: five misses at 0.6 reach 3', () => {
  let r = { progress: learner() };
  for (let i = 0; i < 4; i++) { r = ans(false, r.progress, plainQ(i), NOW + i * 1000, 'euc-chords', 'practice', 2); assert.equal(r.fired, null); }
  r = ans(false, r.progress, plainQ(9), NOW + 9000, 'euc-chords', 'practice', 2);
  assert.equal(r.fired, 'g9-pythagoras');
});
t('a related in-course cause comes first: no probe while the KP\'s key prerequisite that uses the idea is in repair, due or queued', () => {
  // trig-3d leans on trig-2d, which itself uses Pythagoras: that is a related cause.
  const base = Mastery.writeSkill(Mastery.writeSkill(learner(), 'trig-2d', { lv: 3, due: NOW + 9 * DAY, last: NOW - DAY }), 'trig-3d', { lv: 1, due: NOW + 3 * DAY, last: NOW - DAY });
  assert.ok(Mastery.keyPrereqsOf(caps.TOPICS.find(x => x.id === 'trig-3d'), 0).includes('trig-2d'));
  const cases = [
    Mastery.writeSkill(base, 'trig-2d', { lv: 3, fix: 1, due: NOW + DAY }),
    Mastery.writeSkill(base, 'trig-2d', { lv: 3, due: NOW - DAY }),
    Mastery.queueShore(base, [{ id: 'trig-2d', from: 'trig-3d' }]),
  ];
  const tq = n => ({ key: 't3d-' + n, steps: ['$AC^2=AB^2+BC^2$ (Pythagoras)'] });
  for (const p0 of cases) {
    let r = ans(false, p0, tq(1), NOW, 'trig-3d');
    r = ans(false, r.progress, tq(2), NOW + 1000, 'trig-3d');
    assert.equal(r.fired, null);
  }
  let r = ans(false, cases[0], tq(1), NOW, 'trig-3d'); r = ans(false, r.progress, tq(2), NOW + 1000, 'trig-3d');
  const healed = Mastery.writeSkill(r.progress, 'trig-2d', { lv: 3, fix: 0, due: NOW + 5 * DAY });
  assert.equal(F.maybeFire(healed, NOW + 2000, CAT).fired, 'g9-pythagoras');
});
t('a key prerequisite that does not use the idea never holds it (cause 3: the lines / euc-revision shore-up)', () => {
  const cases = [
    Mastery.writeSkill(learner(), 'euc-revision', { lv: 3, fix: 1, due: NOW + DAY }),
    Mastery.queueShore(learner(), [{ id: 'euc-revision', from: 'euc-chords' }]),
  ];
  for (const p0 of cases) {
    let r = miss(p0, chordQ(1));
    r = miss(r.progress, chordQ(2), NOW + 1000);
    assert.equal(r.fired, 'g9-pythagoras');
  }
});
t('an unrelated review does not hold the card back (cause 3)', () => {
  let p0 = Mastery.writeSkill(learner(), 'exp-int', { lv: 3, due: NOW - 3 * DAY });
  p0 = Mastery.writeSkill(p0, 'seq-arithmetic', { lv: 2, fix: 1, due: NOW - DAY });
  p0 = Mastery.queueShore(p0, [{ id: 'linear-eq', from: 'seq-arithmetic' }]);
  let r = miss(p0, chordQ(1)); r = miss(r.progress, chordQ(2), NOW + 1000);
  assert.equal(r.fired, 'g9-pythagoras');
});
t('one active Key idea at a time, and at most one new probe a day', () => {
  let p = triggered();
  const fq = n => ({ key: 'fr' + n, steps: ['Find the LCD first'], prompt: 'f' + n });
  let r = miss(p, fq(1), NOW + 1000, 'exp-int'); r = miss(r.progress, fq(2), NOW + 2000, 'exp-int');
  assert.equal(r.fired, null);
  p = F.answer(r.progress, true, NOW + 3000).progress; p = F.answer(p, true, NOW + 4000).progress;
  assert.equal(F.jitOf(p).on, null);
  assert.equal(F.maybeFire(p, NOW + 5000, CAT).fired, null);
  assert.equal(F.maybeFire(p, NOW + DAY + 5000, CAT).fired, 'g9-fractions');
});
t('a topic just queued for shoring up adds repair evidence on its strongly linked Key ideas', () => {
  const r = F.noteAnswer(learner(), { topicId: 'euc-chords', ok: false, q: plainQ(1), mode: 'practice', now: NOW, kp: 2, event: { k: 'shore' } }, CAT);
  assert.deepEqual(F.jitOf(r.progress).ev['g9-pythagoras'].map(x => x.kind), ['edge']);
  assert.equal(score(r.progress, 'g9-pythagoras', NOW), 1.6);
});
t('a repair that fails twice while its prerequisites are fresh adds +1', () => {
  const p = Mastery.writeSkill(learner(), 'euc-chords', { lv: 1, fix: 1, repairFails: 2, due: NOW });
  const r = F.noteAnswer(p, { topicId: 'euc-chords', ok: false, q: plainQ(1), mode: 'repair', now: NOW, kp: 2 }, CAT);
  assert.equal(score(r.progress, 'g9-pythagoras', NOW), 1.6);
});
t('a Key idea missed in its own checks traces one step further down, to its own prerequisite', () => {
  let p = F.cardSeen(F.answer(triggered(), false, NOW + 1000).progress, NOW + 2000);
  p = F.answer(p, false, NOW + 3000).progress;
  assert.equal((F.jitOf(p).ev['g9-number-systems'] || []).length, 0, 'one miss can still pass');
  p = F.answer(p, false, NOW + 4000).progress;
  const below = GL.HIDDEN.find(n => n.id === 'g9-pythagoras').pre;
  assert.ok(below.length > 0);
  for (const id of below) assert.ok((F.jitOf(p).ev[id] || []).some(x => x.kind === 'g9pre'), id);
});

/* ---------- probe, card, checks ---------- */
t('probe: both right means no card, the evidence is cleared and the episode ends', () => {
  let p = triggered();
  let a = F.answer(p, true, NOW + 1000); assert.equal(a.outcome, 'next');
  a = F.answer(a.progress, true, NOW + 2000); assert.equal(a.outcome, 'clear');
  const j = F.jitOf(a.progress);
  assert.equal(j.on, null); assert.equal(j.cards['g9-pythagoras'], undefined); assert.deepEqual(j.ev['g9-pythagoras'], []);
  let r = miss(a.progress, chordQ(7), NOW + 2 * DAY); r = miss(r.progress, chordQ(8), NOW + 2 * DAY + 1000);
  assert.equal(r.fired, null);
});
t('probe: a miss on either question opens the Key idea card', () => {
  for (const seq of [[false], [true, false]]) {
    let p = triggered(), a;
    for (const ok of seq) { a = F.answer(p, ok, NOW + 1000); p = a.progress; }
    assert.equal(a.outcome, 'card'); assert.equal(F.task(p, NOW + 2000).stage, 'card');
    p = F.cardSeen(p, NOW + 3000);
    assert.equal(F.task(p, NOW + 4000).stage, 'checks');
  }
});
function runChecks(seq) {
  let p = F.cardSeen(F.answer(triggered(), false, NOW + 1000).progress, NOW + 2000), out = [];
  for (const ok of seq) { const a = F.answer(p, ok, NOW + 3000 + out.length); p = a.progress; out.push(a.outcome); }
  return { p, out };
}
t('checks: pass is 3 right with the last 2 right, within 4', () => {
  const cases = [
    [[1, 1, 1], 'pass'], [[0, 1, 1, 1], 'pass'], [[1, 0, 1, 1], 'pass'],
    [[1, 1, 0, 1], 'retry'], [[0, 0], 'retry'], [[1, 0, 0], 'retry'],
  ];
  for (const [seq, want] of cases) {
    const { out } = runChecks(seq.map(Boolean));
    assert.equal(out[out.length - 1], want, seq.join(''));
    assert.ok(out.slice(0, -1).every(o => o === 'next'), seq.join(''));
  }
});
t('a failed set of checks waits a day, then shows the card again', () => {
  const { p } = runChecks([false, false]);
  assert.equal(F.task(p, NOW + 5000), null);
  assert.equal(F.task(p, NOW + DAY + 5000).stage, 'card');
});
t('a pass schedules the card with FSRS, logs a review and returns to the triggering topic', () => {
  const { p } = runChecks([true, true, true]);
  const card = p.jit.cards['g9-pythagoras'];
  assert.ok(card.fs && card.due > NOW + 3000 && card.from === 'euc-chords');
  assert.equal(F.task(p, NOW + 4000).stage, 'return');
  assert.equal(F.task(p, NOW + 4000).from, 'euc-chords');
  const row = p.rlq[p.rlq.length - 1];
  assert.deepEqual([row[0], row[9]], ['g9-pythagoras', 'jit']);
  const done = F.finishReturn(p, NOW + 5000);
  assert.equal(F.jitOf(done).on, null);
  assert.equal(F.mapItems(done, NOW + 6000)[0].fid, 'g9-pythagoras');
  const credited = hit(done, chordQ(30), NOW + DAY).progress;
  assert.ok(credited.jit.cards['g9-pythagoras'].due >= card.due);
  const due = F.task(done, card.due + 1, { reviews: true });
  assert.equal(due.stage, 'review');
  assert.ok(F.question(due).prompt);
  const rev = F.review(done, 'g9-pythagoras', true, card.due + 1, 9000);
  assert.ok(rev.jit.cards['g9-pythagoras'].due > card.due);
});

/* ---------- legacy keys (the five TOG-47 cards became Grade 9 nodes) ---------- */
t('progress saved under f-* ids reads as the Grade 9 nodes, merged and without loss', () => {
  const legacy = { ...learner(), jit: {
    ev: { 'f-pythagoras': [{ t: NOW - 2000, s: 2, q: 'a', topic: 'euc-chords', kp: 0, kind: 'step' }], 'g9-pythagoras': [{ t: NOW - 1000, s: 2, q: 'b', topic: 'euc-chords', kp: 0, kind: 'tag' }], 'f-ratio': [] },
    on: { fid: 'f-signs', stage: 'card', from: 'exp-int' },
    cards: { 'f-area': { at: NOW - 5 * DAY, due: NOW + DAY, fs: { s: 3, d: 5 }, from: 'trig-2d' } },
    checked: { 'f-fractions': NOW - DAY, 'g9-fractions': NOW - 2 * DAY },
    day: '2026-12-07', log: [{ t: NOW - DAY, k: 'fire', fid: 'f-signs' }],
  } };
  const j = F.jitOf(legacy);
  assert.deepEqual(Object.keys(j.ev).sort(), ['g9-pythagoras', 'g9-ratio-rate']);
  assert.deepEqual(j.ev['g9-pythagoras'].map(r => r.q), ['a', 'b']);
  assert.equal(j.on.fid, 'g9-integers');
  assert.equal(j.cards['g9-area-perimeter'].due, NOW + DAY);
  assert.equal(j.checked['g9-fractions'], NOW - DAY);
  assert.equal(j.log.length, 1);
  assert.equal(F.task(legacy, NOW).fid, 'g9-integers');
  assert.equal(score(legacy, 'g9-pythagoras', NOW), 4);
  assert.deepEqual(Object.keys(GL.LEGACY).sort(), ['f-area', 'f-fractions', 'f-pythagoras', 'f-ratio', 'f-signs']);
  for (const [from, to] of Object.entries(GL.LEGACY)) { assert.equal(F.canon(from), to); assert.ok(F.isFoundation(to)); }
});

/* ---------- the no-relock invariant ---------- */
t('no Key idea appears in any course prerequisite list or as a KP key prerequisite', () => {
  for (const list of [caps.TOPICS, core.SK]) for (const topic of list) for (const pre of topic.pre || []) assert.ok(!F.isFoundation(pre), `${topic.id} -> ${pre}`);
  for (const topic of caps.TOPICS) for (const kp of topic.kps || []) assert.ok(!F.isFoundation(kp.keyPrereq), topic.id);
});
t('a whole episode leaves course progress untouched: skills, shore queue, holds and the next task', () => {
  const p0 = learner();
  const before = { skills: JSON.stringify(p0.skills), shore: JSON.stringify(p0.shore), hold: JSON.stringify(Mastery.holdingPrereqIds(p0, CAT)), next: JSON.stringify(Mastery.pickNextTask(p0, CAT, NOW + 10 * DAY)), log: JSON.stringify(p0.log), t: p0.t };
  let r = miss(p0, chordQ(1)); r = miss(r.progress, chordQ(2), NOW + 1000);
  let p = F.answer(r.progress, false, NOW + 2000).progress;
  p = F.cardSeen(p, NOW + 3000);
  for (let i = 0; i < 3; i++) p = F.answer(p, true, NOW + 4000 + i).progress;
  p = F.finishReturn(p, NOW + 9000);
  p = F.review(p, 'g9-pythagoras', false, NOW + 5 * DAY, 9000);
  assert.equal(JSON.stringify(p.skills), before.skills);
  assert.equal(JSON.stringify(p.shore), before.shore);
  assert.equal(JSON.stringify(Mastery.holdingPrereqIds(p, CAT)), before.hold);
  assert.equal(JSON.stringify(Mastery.pickNextTask(p, CAT, NOW + 10 * DAY)), before.next);
  assert.equal(JSON.stringify(p.log), before.log);
  assert.ok(!Object.keys(p.skills).some(F.isFoundation));
});
t('cards carry a rule, one worked example, the classic mistake and their sources; no university names', () => {
  for (const f of F.FOUNDATIONS) {
    assert.ok(f.short && f.rule && f.example.prompt && f.example.steps.length && f.mistake.wrong && f.mistake.why, f.id);
    assert.ok(f.sources.length >= 2 && f.sources.every(s => s.name && s.use), f.id);
    assert.doesNotMatch(JSON.stringify(f), /universit|\bUNISA\b|\bWits\b|\bUCT\b|Stellenbosch|\bPretoria\b|\bRhodes\b/i, f.id);
  }
  const alg = F.FOUNDATIONS.flatMap(f => f.sources).filter(s => /algebrica/.test(s.url || ''));
  assert.ok(alg.every(s => /link only/.test(s.use)));
});
t('every one of the 31 hidden nodes has a card and a 3-6 item bank', () => {
  assert.equal(GL.HIDDEN.length, 31);
  for (const n of GL.HIDDEN) {
    const f = F.BY_ID[n.id];
    assert.ok(f, n.id);
    assert.ok(f.variants.length >= 3 && f.variants.length <= 6, `${n.id}: ${f.variants.length} variants`);
  }
});

/* ---------- generators ---------- */
// The five TOG-47 banks are recomputed from their parameters; every bank is checked by the app's
// own checker, with no NaN/undefined anywhere and exactly one right option in a multiple choice.
const RECOMPUTE = {
  'g9-pythagoras': { hyp: m => Math.hypot(m.a, m.b), leg: m => Math.sqrt(m.c ** 2 - m.a ** 2), point: m => Math.hypot(m.x, m.y), surd: m => Math.hypot(m.p, m.q), rect: m => Math.hypot(m.a, m.b) },
  'g9-fractions': { add: m => m.a / m.b + m.c / m.d, sub: m => m.a / m.b - m.c / m.d, div: m => (m.a / m.b) / (m.c / m.d), whole: m => m.n - m.a / m.b },
  'g9-integers': { negsq: m => -((-m.k) ** 2), brsq: m => (-m.k) ** 2, coef: m => -m.m * m.x ** 2, subneg: m => -m.a - (-m.b) },
  'g9-area-perimeter': { tri: m => 0.5 * m.b * m.h, perim: m => 2 * m.l + 2 * m.w, circ: m => Math.PI * (m.d / 2) ** 2 },
  'g9-ratio-rate': { share: m => m.N / (m.a + m.b) * m.b, prop: m => m.a * m.b / m.c, scale: m => m.b * m.k, rate: m => m.D / m.t * m.t2 },
};
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
for (const f of F.FOUNDATIONS) {
  t(`${f.id}: 150 generated questions are well formed and the checker accepts their answer`, () => {
    let seed = 1;
    const seen = new Set();
    for (let i = 0; i < 150; i++) {
      const variant = f.variants[i % f.variants.length];
      const q = f.gen(F.rng(seed++ * 7919), variant);
      seen.add(q.variant);
      assert.equal(q.fid, f.id);
      assert.ok(q.prompt && q.steps.length && q.hint, q.key);
      assert.doesNotMatch(JSON.stringify(q), /NaN|undefined|Infinity/, q.key);
      if (q.type === 'mc') {
        assert.equal(q.options.filter(o => o.ok).length, 1, q.key);
        assert.equal(new Set(q.options.map(o => o.tex)).size, q.options.length, `${q.key}: repeated option`);
        q.options.forEach((o, k) => assert.equal(core.check(q, k).ok, o.ok, `${q.key}: option ${k}`));
        continue;
      }
      assert.equal(core.check(q, q.ans).ok, true, `${q.key}: own answer ${q.ans} rejected`);
      for (const tr of q.traps || []) {
        const given = q.type === 'set' ? tr.vals.join(', ') : String(tr.val);
        assert.equal(core.check(q, given).ok, false, `${q.key}: trap ${given} accepted`);
        assert.equal(F.trapFor(q, q.type === 'set' ? tr.vals : tr.val), tr.why);
      }
      if (q.type === 'num') assert.equal(F.trapFor(q, q.val), null);
      const re = RECOMPUTE[f.id];
      if (re && re[q.variant]) {
        assert.ok(q.traps.length >= 1, `${q.key} has no classic-mistake trap`);
        assert.ok(near(q.val, re[q.variant](q.meta), 1e-9), `${q.key}: ${q.val}`);
      }
      if (q.exact && /\//.test(q.ans)) { const [n, d] = q.ans.split('/').map(Number); assert.equal(gcd(n, d), 1, `${q.ans} not simplest`); }
    }
    assert.deepEqual([...seen].sort(), f.variants.slice().sort());
  });
}
t('stage questions are reproducible from the seed and the probe does not repeat a variant', () => {
  for (const f of F.FOUNDATIONS) {
    const a = F.questionFor(f.id, 'probe', 0, 123), b = F.questionFor(f.id, 'probe', 0, 123), c = F.questionFor(f.id, 'probe', 1, 123);
    assert.equal(a.prompt, b.prompt, f.id);
    assert.notEqual(a.variant, c.variant, f.id);
  }
});

/* ---------- figure, potd, page wiring ---------- */
t('the Pythagoras figure draws at every frame and its hypotenuse square has side 5', () => {
  const sc = G.SCENES['pyth-squares'];
  for (let i = 0; i <= 40; i++) { const svg = sc.draw(sc.state(i / 40)); assert.ok(svg.length > 50 && !/NaN|undefined|Infinity/.test(svg)); }
  const K = require('../public/geo-anim-keyideas.js');
  const sq = K.grow(K.B, K.A, K.C, 5 * K.U);
  assert.ok(near(Math.hypot(sq[2].x - sq[1].x, sq[2].y - sq[1].y) / K.U, 5, 1e-9));
  assert.ok(near(Math.hypot(K.A.x - K.B.x, K.A.y - K.B.y) / K.U, 5, 1e-9));
});
t('problem of the day: a static Key idea from the memo or the path, never for a right answer', () => {
  assert.equal(F.potdKeyIdea({ correct: false, solution: { steps: ['$OM^2+AM^2=OA^2$ (Pythagoras)'] } }).id, 'g9-pythagoras');
  assert.equal(F.potdKeyIdea({ correct: false, repair: { nodes: [{ id: 'euc-proportion', role: 'question' }] } }).id, 'g9-ratio-rate');
  // The part's static tags come first.
  assert.equal(F.potdKeyIdea({ correct: false, gaps: ['g9-similarity'], solution: 'Pythagoras' }).id, 'g9-similarity');
  assert.equal(F.potdKeyIdea({ correct: true, solution: 'Pythagoras' }), null);
  assert.equal(F.potdKeyIdea({ correct: false, solution: 'x = 3' }), null);
});
t('the page loads the layer after mastery.js, labels it "Key idea" and never calls a model from it', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const at = s => html.indexOf(`<script src="/${s}"></script>`);
  assert.ok(at('foundations.js') > at('mastery.js') && at('mastery.js') > 0);
  assert.ok(at('graph-links.js') > 0 && at('graph-links.js') < at('foundations.js') && at('g9-nodes.js') > at('foundations.js'));
  assert.ok(at('geo-anim-keyideas.js') > at('geo-anim.js'));
  const jit = html.slice(html.indexOf('/* ---------- just-in-time key ideas'), html.indexOf('/* ---------- end just-in-time key ideas'));
  assert.ok(jit.length > 500);
  assert.match(jit, /Key idea/);
  assert.doesNotMatch(jit, /\/api\/ai|askTutor|Grade \d/);
  assert.match(jit, /noAi:true/);
  assert.match(html, /Foundations\.noteAnswer\(/);
});

const failed = results.filter(row => row[0] === 'FAIL');
for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) process.exit(1);
