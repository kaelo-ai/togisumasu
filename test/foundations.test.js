'use strict';
// The just-in-time "Key idea" layer (TOG-47): evidence scoring and the trigger, the probe and
// check rules, the no-relock invariant, and the check-question generators.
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
  assert.equal(r.fired, 'f-pythagoras');
  return r.progress;
}

/* ---------- evidence scoring ---------- */
t('a step tagged "(Pythagoras)" counts +2 on a miss and -1 on a right answer', () => {
  const miss1 = F.evidenceOf(chordQ(1), 'euc-chords', false).find(e => e.fid === 'f-pythagoras');
  assert.deepEqual([miss1.s, miss1.kind], [2, 'step']);
  const right = F.evidenceOf(chordQ(1), 'euc-chords', true).find(e => e.fid === 'f-pythagoras');
  assert.equal(right.s, -1);
});
t('an untagged miss on a linked topic counts its edge weight; a right answer takes it off', () => {
  const e = F.evidenceOf(plainQ(1), 'euc-chords', false).find(x => x.fid === 'f-pythagoras');
  assert.deepEqual([e.s, e.kind], [0.6, 'edge']);
  assert.equal(F.evidenceOf(plainQ(1), 'euc-chords', true).find(x => x.fid === 'f-pythagoras').s, -0.6);
  assert.equal(F.evidenceOf(plainQ(1), 'exp-int', false).length, 0);
});
t('a chosen multiple-choice distractor tagged with a foundation counts +2', () => {
  const q = { type: 'mc', options: [{ tex: '14', ok: false, mis: 'f-pythagoras' }, { tex: '10', ok: true }], steps: [] };
  assert.equal(F.evidenceOf(q, 'exp-int', false, 0)[0].s, 2);
  assert.equal(F.evidenceOf(q, 'exp-int', false, 1).length, 0);
});
t('real chord questions from the generator carry the Pythagoras tag', () => {
  let tagged = 0;
  for (let i = 0; i < 40; i++) { const q = CapsGen.GENERATORS['euc-chords'](0); if (F.evidenceOf(q, 'euc-chords', false).some(e => e.fid === 'f-pythagoras' && e.kind === 'step')) tagged++; }
  assert.ok(tagged > 0, 'no generated chord question named Pythagoras in its steps');
});

/* ---------- the trigger ---------- */
t('two tagged misses on two different questions fire a probe (score 4, 2 questions)', () => {
  const p = triggered();
  const on = p.jit.on;
  assert.deepEqual([on.fid, on.stage, on.from], ['f-pythagoras', 'probe', 'euc-chords']);
  assert.equal(F.task(p, NOW + 120e3).stage, 'probe');
});
t('the same question missed twice does not fire (needs 2 different questions)', () => {
  let r = miss(learner(), chordQ(1));
  r = miss(r.progress, chordQ(1), NOW + 60e3);
  assert.equal(r.fired, null);
  assert.equal(F.scoreOf(F.jitOf(r.progress), 'f-pythagoras', NOW + 60e3).score, 4);
});
t('one tagged miss alone (score 2) does not fire; right answers pull the score down', () => {
  let r = miss(learner(), chordQ(1));
  assert.equal(r.fired, null);
  r = hit(r.progress, chordQ(5), NOW + 1000);
  r = hit(r.progress, chordQ(6), NOW + 1500);
  r = miss(r.progress, chordQ(2), NOW + 2000);
  assert.equal(r.fired, null);
  assert.equal(F.scoreOf(F.jitOf(r.progress), 'f-pythagoras', NOW + 2000).score, 2);
  assert.equal(F.jitOf(r.progress).on, null);
});
t('evidence older than the 21-day window is ignored', () => {
  let r = miss(learner(), chordQ(1), NOW - 22 * DAY);
  r = miss(r.progress, chordQ(2), NOW);
  assert.equal(r.fired, null);
  assert.equal(F.scoreOf(F.jitOf(r.progress), 'f-pythagoras', NOW).score, 2);
  r = miss(learner(), chordQ(1), NOW - 20 * DAY);
  r = miss(r.progress, chordQ(2), NOW);
  assert.equal(r.fired, 'f-pythagoras');
});
t('weak edge evidence alone needs many misses: five untagged misses (5 x 0.6) reach 3', () => {
  let r = { progress: learner() };
  for (let i = 0; i < 4; i++) { r = miss(r.progress, plainQ(i), NOW + i * 1000); assert.equal(r.fired, null); }
  r = miss(r.progress, plainQ(9), NOW + 9000);
  assert.equal(r.fired, 'f-pythagoras');
});
t('an in-graph cause comes first: no probe while the key prerequisite is in repair, due or queued', () => {
  const pre = Mastery.keyPrereqsOf(caps.TOPICS.find(x => x.id === 'euc-chords'), 0);
  assert.ok(pre.includes('euc-revision'));
  const cases = [
    Mastery.writeSkill(learner(), 'euc-revision', { lv: 3, fix: 1, due: NOW + DAY }),
    Mastery.writeSkill(learner(), 'euc-revision', { lv: 3, due: NOW - DAY }),
    Mastery.queueShore(learner(), [{ id: 'euc-revision', from: 'euc-chords' }]),
  ];
  for (const p0 of cases) {
    let r = miss(p0, chordQ(1));
    r = miss(r.progress, chordQ(2), NOW + 1000);
    assert.equal(r.fired, null);
  }
  // Once the prerequisite is fine again, the next check fires on the evidence already there.
  let r = miss(cases[0], chordQ(1)); r = miss(r.progress, chordQ(2), NOW + 1000);
  const healed = Mastery.writeSkill(r.progress, 'euc-revision', { lv: 3, fix: 0, due: NOW + 5 * DAY });
  assert.equal(F.maybeFire(healed, NOW + 2000, CAT).fired, 'f-pythagoras');
});
t('never in quizzes, tests or mock exams', () => {
  for (const mode of ['quiz', 'test', 'nsc', 'exam', 'mock', 'placement']) {
    let r = miss(learner(), chordQ(1), NOW, 'euc-chords', mode);
    r = miss(r.progress, chordQ(2), NOW + 1000, 'euc-chords', mode);
    assert.equal(r.fired, null, mode);
    assert.equal(F.scoreOf(F.jitOf(r.progress), 'f-pythagoras', NOW + 1000).score, 0, mode);
  }
});
t('one active foundation at a time, and at most one new probe a day', () => {
  let p = triggered();
  // Fractions evidence while Pythagoras is active: no second probe.
  const fq = n => ({ key: 'fr' + n, steps: ['Find the LCD first'], prompt: 'f' + n });
  let r = miss(p, fq(1), NOW + 1000, 'exp-int'); r = miss(r.progress, fq(2), NOW + 2000, 'exp-int');
  assert.equal(r.fired, null);
  // Clear Pythagoras with a passed probe, same day: still no new probe today.
  p = F.answer(r.progress, true, NOW + 3000).progress; p = F.answer(p, true, NOW + 4000).progress;
  assert.equal(F.jitOf(p).on, null);
  assert.equal(F.maybeFire(p, NOW + 5000, CAT).fired, null);
  assert.equal(F.maybeFire(p, NOW + DAY + 5000, CAT).fired, 'f-fractions');
});
t('a repair that fails twice while its prerequisites are fresh adds +1', () => {
  let p = Mastery.writeSkill(learner(), 'euc-chords', { lv: 1, fix: 1, repairFails: 2, due: NOW });
  const r = F.noteAnswer(p, { topicId: 'euc-chords', ok: false, q: plainQ(1), mode: 'repair', now: NOW }, CAT);
  const rows = F.jitOf(r.progress).ev['f-pythagoras'];
  assert.deepEqual(rows.map(x => x.kind).sort(), ['edge', 'repair']);
});

/* ---------- probe, card, checks ---------- */
t('probe: both right means no card, the evidence is cleared and the episode ends', () => {
  let p = triggered();
  let a = F.answer(p, true, NOW + 1000); assert.equal(a.outcome, 'next');
  a = F.answer(a.progress, true, NOW + 2000); assert.equal(a.outcome, 'clear');
  const j = F.jitOf(a.progress);
  assert.equal(j.on, null); assert.equal(j.cards['f-pythagoras'], undefined); assert.deepEqual(j.ev['f-pythagoras'], []);
  // Fresh evidence inside the cooldown does not reopen it.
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
    [[1, 1, 0, 1], 'retry'], [[0, 0], 'retry'], [[1, 0, 0], 'retry'], [[1, 1, 1, 0].slice(0, 3), 'pass'],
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
  const later = F.task(p, NOW + DAY + 5000);
  assert.equal(later.stage, 'card');
});
t('a pass schedules the card with FSRS, logs a review and returns to the triggering topic', () => {
  const { p } = runChecks([true, true, true]);
  const card = p.jit.cards['f-pythagoras'];
  assert.ok(card.fs && card.due > NOW + 3000 && card.from === 'euc-chords');
  assert.equal(F.task(p, NOW + 4000).stage, 'return');
  assert.equal(F.task(p, NOW + 4000).from, 'euc-chords');
  const row = p.rlq[p.rlq.length - 1];
  assert.deepEqual([row[0], row[9]], ['f-pythagoras', 'jit']);
  const done = F.finishReturn(p, NOW + 5000);
  assert.equal(F.jitOf(done).on, null);
  assert.equal(F.mapItems(done, NOW + 6000)[0].fid, 'f-pythagoras');
  // Later chord answers are review credit, and a due card comes back as a single question.
  const credited = hit(done, chordQ(30), NOW + DAY).progress;
  assert.ok(credited.jit.cards['f-pythagoras'].due >= card.due);
  const due = F.task(done, card.due + 1, { reviews: true });
  assert.equal(due.stage, 'review');
  assert.ok(F.question(due).prompt);
  const rev = F.review(done, 'f-pythagoras', true, card.due + 1, 9000);
  assert.ok(rev.jit.cards['f-pythagoras'].due > card.due);
});

/* ---------- the no-relock invariant ---------- */
t('no foundation id appears in any course prerequisite list', () => {
  const lists = [caps.TOPICS, core.SK];
  for (const list of lists) for (const topic of list) for (const pre of topic.pre || []) assert.ok(!F.isFoundation(pre), `${topic.id} -> ${pre}`);
  for (const topic of caps.TOPICS) for (const kp of topic.kps || []) assert.ok(!F.isFoundation(kp.keyPrereq), topic.id);
});
t('a whole episode leaves course progress untouched: skills, shore queue, holds and the next task', () => {
  const p0 = learner();
  const before = { skills: JSON.stringify(p0.skills), shore: JSON.stringify(p0.shore), hold: JSON.stringify(Mastery.holdingPrereqIds(p0, CAT)), next: JSON.stringify(Mastery.pickNextTask(p0, CAT, NOW + 10 * DAY)) };
  let r = miss(p0, chordQ(1)); r = miss(r.progress, chordQ(2), NOW + 1000);
  let p = F.answer(r.progress, false, NOW + 2000).progress;
  p = F.cardSeen(p, NOW + 3000);
  for (let i = 0; i < 3; i++) p = F.answer(p, true, NOW + 4000 + i).progress;
  p = F.finishReturn(p, NOW + 9000);
  p = F.review(p, 'f-pythagoras', false, NOW + 5 * DAY, 9000);
  assert.equal(JSON.stringify(p.skills), before.skills);
  assert.equal(JSON.stringify(p.shore), before.shore);
  assert.equal(JSON.stringify(Mastery.holdingPrereqIds(p, CAT)), before.hold);
  assert.equal(JSON.stringify(Mastery.pickNextTask(p, CAT, NOW + 10 * DAY)), before.next);
  assert.ok(!Object.keys(p.skills).some(F.isFoundation));
});
t('every hidden edge points at a real course topic and carries a weight in (0, 1]', () => {
  const ids = new Set([...caps.TOPICS, ...core.SK].map(x => x.id));
  for (const f of F.FOUNDATIONS) for (const u of f.uses) { assert.ok(ids.has(u.topic), `${f.id} -> ${u.topic}`); assert.ok(u.w > 0 && u.w <= 1); }
  const py = F.BY_ID['f-pythagoras'].uses.map(u => u.topic).sort();
  assert.deepEqual(py, ['circles', 'euc-chords', 'euc-mixed', 'euc-similar', 'euc-tan-chord', 'midpoint-distance', 'reduction', 'right-tri', 'tangents-circle', 'trig-2d', 'trig-3d']);
});
t('cards carry a rule, one worked example, the classic mistake and their sources; no university names', () => {
  for (const f of F.FOUNDATIONS) {
    assert.ok(f.rule && f.example.prompt && f.example.steps.length && f.mistake.wrong && f.mistake.why, f.id);
    assert.ok(f.sources.length >= 2 && f.sources.every(s => s.name && s.url && s.use), f.id);
    const text = JSON.stringify(f);
    assert.doesNotMatch(text, /universit|UNISA|Wits\b|UCT\b|Stellenbosch|Pretoria|Rhodes/i, f.id);
  }
  const alg = F.FOUNDATIONS.flatMap(f => f.sources).filter(s => /algebrica/.test(s.url));
  assert.ok(alg.every(s => /link only/.test(s.use)));
});

/* ---------- generators ---------- */
const RECOMPUTE = {
  'f-pythagoras': { hyp: m => Math.hypot(m.a, m.b), leg: m => Math.sqrt(m.c ** 2 - m.a ** 2), point: m => Math.hypot(m.x, m.y), surd: m => Math.hypot(m.p, m.q), rect: m => Math.hypot(m.a, m.b) },
  'f-fractions': { add: m => m.a / m.b + m.c / m.d, sub: m => m.a / m.b - m.c / m.d, div: m => (m.a / m.b) / (m.c / m.d), whole: m => m.n - m.a / m.b },
  'f-signs': { negsq: m => -((-m.k) ** 2), brsq: m => (-m.k) ** 2, coef: m => -m.m * m.x ** 2, subneg: m => -m.a - (-m.b) },
  'f-area': { tri: m => 0.5 * m.b * m.h, perim: m => 2 * m.l + 2 * m.w, circ: m => Math.PI * (m.d / 2) ** 2, prism: m => m.l * m.w * m.h, cyl: m => Math.PI * m.r ** 2 * m.h },
  'f-ratio': { share: m => m.N / (m.a + m.b) * m.b, prop: m => m.a * m.b / m.c, scale: m => m.b * m.k, rate: m => m.D / m.t * m.t2 },
};
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
for (const f of F.FOUNDATIONS) {
  t(`${f.id}: 150 generated checks have verified answers, accept the answer and reject every trap`, () => {
    let seed = 1;
    const seen = new Set();
    for (let i = 0; i < 150; i++) {
      const variant = f.variants[i % f.variants.length];
      const q = f.gen(F.rng(seed++ * 7919), variant);
      seen.add(q.variant);
      assert.equal(q.fid, f.id);
      assert.ok(q.prompt && q.steps.length && q.hint, q.key);
      assert.ok(q.traps.length >= 1, `${q.key} has no classic-mistake trap`);
      assert.equal(core.check(q, q.ans).ok, true, `${q.key}: own answer ${q.ans} rejected`);
      if (q.type === 'set') {
        assert.deepEqual(q.vals.slice().sort((a, b) => a - b), [-q.meta.k, q.meta.k]);
        for (const tr of q.traps) { assert.equal(core.check(q, tr.vals.join(', ')).ok, false); assert.equal(F.trapFor(q, tr.vals), tr.why); }
        continue;
      }
      const want = RECOMPUTE[f.id][q.variant](q.meta);
      assert.ok(near(q.val, want, 1e-9), `${q.key}: ${q.val} vs ${want}`);
      if (q.exact && /\//.test(q.ans)) { const [n, d] = q.ans.split('/').map(Number); assert.equal(gcd(n, d), 1, `${q.ans} not simplest`); }
      for (const tr of q.traps) {
        assert.equal(core.check(q, String(tr.val)).ok, false, `${q.key}: trap ${tr.val} accepted`);
        assert.equal(F.trapFor(q, tr.val), tr.why);
      }
      assert.equal(F.trapFor(q, q.val), null);
    }
    assert.deepEqual([...seen].sort(), f.variants.slice().sort());
  });
}
t('stage questions are reproducible from the seed and the probe does not repeat a variant', () => {
  const a = F.questionFor('f-pythagoras', 'probe', 0, 123), b = F.questionFor('f-pythagoras', 'probe', 0, 123), c = F.questionFor('f-pythagoras', 'probe', 1, 123);
  assert.equal(a.prompt, b.prompt);
  assert.notEqual(a.variant, c.variant);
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
  assert.equal(F.potdKeyIdea({ correct: false, solution: { steps: ['$OM^2+AM^2=OA^2$ (Pythagoras)'] } }).id, 'f-pythagoras');
  assert.equal(F.potdKeyIdea({ correct: false, repair: { nodes: [{ id: 'euc-proportion', role: 'question' }] } }).id, 'f-ratio');
  assert.equal(F.potdKeyIdea({ correct: true, solution: 'Pythagoras' }), null);
  assert.equal(F.potdKeyIdea({ correct: false, solution: 'x = 3' }), null);
});
t('the page loads the layer after mastery.js, labels it "Key idea" and never calls a model from it', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const at = s => html.indexOf(`<script src="/${s}"></script>`);
  assert.ok(at('foundations.js') > at('mastery.js') && at('mastery.js') > 0);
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
