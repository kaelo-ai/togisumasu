// FSRS scheduling, FIRe as partial reviews, the review log and the migration (TOG-40): node --test test/fsrs.test.js
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../public/mastery.js');
const MM = require('../public/memory-map.js');
const bench = require('../scripts/fsrs-bench.js');
const { DAY, RATING } = M;

const NOW = new Date(2026, 11, 5, 9, 0).getTime();
const CAT = { courseId: 'gr12-caps', topics: [
  { id: 'exp-int', name: 'Integer exponents', pre: [] },
  { id: 'exp-rat', name: 'Rational exponents', pre: ['exp-int'] },
  { id: 'radicals', name: 'Radicals', pre: ['exp-rat'] },
  { id: 'poly-mult', name: 'Multiplying polynomials', pre: [] },
  { id: 'factoring', name: 'Factoring', pre: ['poly-mult'] },
  { id: 'linear-eq', name: 'Linear equations', pre: [] },
  { id: 'quad-eq', name: 'Quadratic equations', pre: ['factoring', 'linear-eq'] },
  { id: 'new-one', name: 'Unstarted', pre: ['quad-eq'] },
] };

// A realistic pre-TOG-40 progress document: 5 mastered topics at different levels and eases (one due date
// moved by FIRe, one overdue), a topic in repair, one half-learned, plus XP, quiz and goal state.
function legacyDoc() {
  return {
    skills: {
      'exp-int': { a: 14, c: 13, s: 0, lv: 4, due: NOW + 9.3 * DAY, last: NOW - 2 * DAY, ease: 1.08, clean: 1, rec: [1, 1, 1, 1, 1, 1] },
      'exp-rat': { a: 9, c: 8, s: 0, lv: 3, due: NOW + 2.4 * DAY + 3_600_000, last: NOW - 3 * DAY, rec: [1, 0, 1, 1, 1] },
      'radicals': { a: 7, c: 6, s: 0, lv: 2, due: NOW - 0.6 * DAY, last: NOW - 4 * DAY, ease: 0.92 },
      'poly-mult': { a: 6, c: 6, s: 0, lv: 1, due: NOW + 0.4 * DAY, last: NOW - 0.6 * DAY, kp: 0 },
      'factoring': { a: 11, c: 9, s: 0, lv: 2, due: NOW + 1.1 * DAY, last: NOW - 1 * DAY, ease: 1.16 },
      'linear-eq': { a: 8, c: 5, s: 1, lv: 1, due: NOW, last: NOW - 3600_000, fix: 1, repairFails: 1 },
      'quad-eq': { a: 3, c: 2, s: 1, lv: 0, due: 0, last: NOW - 7200_000, kp: 1, kpS: 1 },
    },
    log: { '2026-12-03': 31, '2026-12-04': 49, '2026-12-05': 12 },
    xpt: { 'review:radicals:0': { kind: 'review', id: 'radicals', n: 1, ok: 1, last: NOW - 60_000 } },
    xpLow: 0, t: NOW - 60_000, goal: 30,
    qz: { recent: [], last: 0, hist: [] },
    qzByCourse: { 'gr12-caps': { recent: ['factoring'], last: NOW - 5 * DAY, hist: [{ score: 6, n: 8 }] } },
    seen: { 'exp-int': ['abc', 'def'] }, resetAt: 0, shore: [], goals: { 'gr12-caps': 'quad-eq' },
  };
}
const mastered = p => M.courseMasteredIds(p, CAT).slice().sort();

test('migration keeps every due date, the mastered list, XP and everything else exactly', () => {
  const before = legacyDoc();
  const snapshot = JSON.parse(JSON.stringify(before));
  const after = M.migrateProgress(before);
  assert.deepEqual(before, snapshot, 'the input is not mutated');
  for (const [id, s] of Object.entries(before.skills)) {
    assert.equal(after.skills[id].due, s.due, id + ' due date unchanged');
    assert.equal(after.skills[id].lv, s.lv, id + ' level unchanged');
    if (s.lv > 0) assert.ok(after.skills[id].fs && after.skills[id].fs.s > 0, id + ' has an FSRS card');
    else assert.equal(after.skills[id].fs, undefined, id + ' unmastered: no card');
  }
  assert.deepEqual(mastered(after), mastered(before));
  assert.deepEqual(mastered(after), ['exp-int', 'exp-rat', 'factoring', 'poly-mult', 'radicals']);
  for (const k of ['log', 'xpt', 'xpLow', 't', 'goal', 'qz', 'qzByCourse', 'seen', 'resetAt', 'shore', 'goals'])
    assert.deepEqual(after[k], before[k], k + ' unchanged');
  assert.equal(after.fsrs, 1);
  assert.deepEqual(M.migrateProgress(after), after, 'running it again changes nothing');
  assert.equal(M.migrateProgress(after), after, 'and returns the same object');
});

test('a migrated card starts from the old interval: stability = interval / intervalPerStability, recall = target at the due date', () => {
  const after = M.migrateProgress(legacyDoc());
  const s = after.skills['exp-int'];
  assert.equal(M.FSRS_CFG.retention, 0.85, 'target retention is one named constant');
  assert.equal(s.fs.s, Math.round(M.intervalMs(4, 1.08) / DAY / M.intervalPerStability * 1e4) / 1e4);
  assert.equal(s.fs.lr, s.due - M.intervalMs(4, 1.08));
  assert.equal(s.fs.st, M.FSTATE.review);
  assert.ok(s.fs.d > 0 && s.fs.d < 5, 'a higher ease reads as an easier card');
  assert.ok(Math.abs(M.retrievability(s, s.due) - M.FSRS_CFG.retention) < 0.01, 'about 0.85 at the existing due date');
  assert.ok(M.retrievability(s, NOW) > M.FSRS_CFG.retention, 'higher before it');
});

test('XP is the same whether or not the progress was migrated', () => {
  const answers = [
    { id: 'radicals', ok: true, mode: 'review', ms: 40_000 },
    { id: 'exp-rat', ok: true, mode: 'practice', ms: 30_000 },
    { id: 'quad-eq', ok: true, mode: 'practice', ms: 50_000 },
    { id: 'linear-eq', ok: true, mode: 'repair', ms: 20_000 },
    { id: 'linear-eq', ok: true, mode: 'repair', ms: 20_000 },
    { id: 'poly-mult', ok: false, mode: 'mixed', ms: 30_000 },
  ];
  const run = p => { let xp = []; answers.forEach((a, i) => { const o = M.applyAnswer(p, { ...a, now: NOW + i * 60_000 }, CAT); p = o.progress; xp.push(o.xp && o.xp.xp); }); return { p, xp }; };
  const a = run(legacyDoc()), b = run(M.migrateProgress(legacyDoc()));
  assert.deepEqual(a.xp, b.xp);
  assert.deepEqual(a.p.log, b.p.log);
  assert.deepEqual(a.p.xpt, b.p.xpt);
  assert.deepEqual(mastered(a.p), mastered(b.p));
  for (const id of Object.keys(a.p.skills)) assert.equal(a.p.skills[id].due, b.p.skills[id].due, id);
});

test('ratings: miss Again, hint or slow Hard, quiz or no timing Good, a possible guess never Easy', () => {
  const clean = { clean: 1 };
  assert.equal(M.ratingFor({ ok: false, ms: 30_000 }), RATING.again);
  assert.equal(M.ratingFor({ ok: false, ms: 1_000 }), RATING.again);
  assert.equal(M.ratingFor({ ok: true, hint: true, ms: 10_000 }, clean), RATING.hard);
  assert.equal(M.ratingFor({ ok: true, ms: M.SPACING.slowMs }), RATING.hard);
  assert.equal(M.ratingFor({ ok: true, mode: 'quiz', ms: 9_000 }, clean), RATING.good);
  assert.equal(M.ratingFor({ ok: true, mode: 'review' }, clean), RATING.good);
  assert.equal(M.ratingFor({ ok: true, ms: 2_000 }, clean), RATING.good, 'too fast to trust: not Easy');
  assert.equal(M.ratingFor({ ok: true, ms: 20_000 }, { clean: 0 }), RATING.good, 'first quick pass');
  assert.equal(M.ratingFor({ ok: true, ms: 20_000 }, clean), RATING.easy, 'second quick, clean pass in a row');
  assert.equal(M.ratingFor({ ok: true, ms: 60_000 }, clean), RATING.good, 'not quick');
  assert.equal(M.ratingFor({ ok: true, mode: 'fluency', ms: 3_000 }, clean), RATING.easy, 'fluency has its own guess cut-off');
});

test('first mastery starts an FSRS card with a Good review; due reviews follow FSRS', () => {
  let p = { ...M.emptyProgress(), skills: { 'poly-mult': { a: 2, c: 2, s: 2, lv: 0 } } };
  const out = M.applyAnswer(p, { id: 'poly-mult', ok: true, mode: 'practice', now: NOW, ms: 30_000 }, CAT);
  const s = out.progress.skills['poly-mult'];
  assert.equal(out.event.k, 'mastered');
  assert.equal(s.lv, 1);
  assert.equal(s.fs.n, 1);
  assert.equal(s.fs.st, M.FSTATE.review);
  assert.equal(s.fs.lr, NOW);
  assert.equal(s.due, NOW + out.event.d * DAY);
  assert.ok(out.event.d >= 4 && out.event.d <= 5, 'FSRS-6 default first Good interval at 0.85 target recall');
  const r = M.applyAnswer(out.progress, { id: 'poly-mult', ok: true, mode: 'review', now: s.due, ms: 30_000 }, CAT);
  const s2 = r.progress.skills['poly-mult'];
  assert.equal(r.event.k, 'reviewed');
  assert.ok(s2.fs.s > s.fs.s, 'a passed review raises stability');
  assert.ok(s2.due - s.due > s.due - NOW, 'and the next gap is longer');
});

test('a failed due review is a lapse and a repair; finishing the repair brings it back the next day', () => {
  const p = M.migrateProgress(legacyDoc());
  const out = M.applyAnswer(p, { id: 'radicals', ok: false, mode: 'review', now: NOW, ms: 40_000 }, CAT);
  const s = out.progress.skills.radicals;
  assert.equal(out.event.k, 'failedReview');
  assert.equal(s.fix, 1);
  assert.equal(s.fs.l, 1);
  assert.ok(s.fs.s < p.skills.radicals.fs.s);
  let q = out.progress;
  q = M.applyAnswer(q, { id: 'radicals', ok: true, mode: 'repair', now: NOW + 60_000, ms: 30_000 }, CAT).progress;
  const done = M.applyAnswer(q, { id: 'radicals', ok: true, mode: 'repair', now: NOW + 120_000, ms: 30_000 }, CAT);
  assert.equal(done.event.k, 'repaired');
  assert.equal(done.progress.skills.radicals.due, NOW + 120_000 + DAY);
  assert.deepEqual(done.progress.skills.radicals.fs, s.fs, 'repair drills do not touch the card');
});

test('a miss on a topic that is not due yet is a lapse but not a repair', () => {
  const p = M.migrateProgress(legacyDoc());
  const out = M.applyAnswer(p, { id: 'exp-int', ok: false, mode: 'mixed', now: NOW, ms: 30_000 }, CAT);
  const s = out.progress.skills['exp-int'];
  assert.equal(out.event.k, 'pulled');
  assert.ok(!s.fix);
  assert.equal(s.due, NOW + DAY);
  assert.equal(s.fs.l, 1);
});

test('FIRe credit is a partial review: prerequisites gain stability and recall, weighted by the graph', () => {
  const p = M.migrateProgress(legacyDoc());
  const out = M.applyAnswer(p, { id: 'radicals', ok: true, mode: 'review', now: NOW, ms: 40_000 }, CAT);
  const credit = out.fire.filter(u => u.dir === 'credit').map(u => u.id);
  assert.deepEqual(credit.sort(), ['exp-int', 'exp-rat']);
  for (const id of credit) {
    const a = p.skills[id], b = out.progress.skills[id];
    assert.ok(b.fs.s > a.fs.s, id + ' stability rises');
    assert.equal(b.fs.lr, a.fs.lr, id + ' last review date stays (it was not reviewed directly)');
    assert.ok(b.due > a.due, id + ' due date moves later');
    assert.ok(M.retrievability(b, NOW + 5 * DAY) > M.retrievability(a, NOW + 5 * DAY), id + ' recall rises');
  }
  const gain = id => out.progress.skills[id].fs.s / p.skills[id].fs.s;
  assert.ok(gain('exp-rat') > 1 && gain('exp-int') > 1);
  // The memory map reads the same number.
  assert.equal(MM.recall(out.progress.skills['exp-rat'], NOW + DAY), M.retrievability(out.progress.skills['exp-rat'], NOW + DAY));
});

test('FIRe penalty is a partial lapse: topics built on a missed one lose stability and come due sooner', () => {
  const p = M.migrateProgress(legacyDoc());
  const res = M.applyFire(p, 'exp-int', false, NOW, CAT, {});
  const hit = res.updates.filter(u => u.dir === 'penalty').map(u => u.id);
  assert.ok(hit.includes('exp-rat'));
  const a = p.skills['exp-rat'], b = res.progress.skills['exp-rat'];
  assert.ok(b.fs.s < a.fs.s);
  assert.ok(b.due < a.due && b.due >= NOW);
  assert.equal(b.fix, undefined, 'implicit penalties never cause a repair');
  assert.equal(b.lv, a.lv);
});

test('FIRe skips topics in repair and topics that are not mastered', () => {
  const p = M.migrateProgress(legacyDoc());
  const res = M.applyFire(p, 'quad-eq', true, NOW, CAT, {});
  const ids = res.updates.map(u => u.id);
  assert.ok(!ids.includes('linear-eq'), 'in repair');
  assert.ok(ids.includes('factoring'));
});

test('every answer and implicit review is logged in revlog form, and the queue stays small', () => {
  const p = M.migrateProgress(legacyDoc());
  const out = M.applyAnswer(p, { id: 'radicals', ok: true, mode: 'review', now: NOW, ms: 40_000 }, CAT);
  const rows = out.progress.rlq.map(M.revlogObject);
  const direct = rows.filter(r => r.kind === M.REVLOG_KIND.direct);
  assert.equal(direct.length, 1);
  const d = direct[0];
  assert.equal(d.topic, 'radicals');
  assert.equal(d.t, NOW);
  assert.equal(d.rating, RATING.good);
  assert.equal(d.state, M.FSTATE.review);
  assert.equal(d.ms, 40_000);
  assert.equal(d.applied, 1);
  assert.equal(d.mode, 'review');
  assert.ok(d.elapsed > d.scheduled, 'it was overdue: more days elapsed than scheduled');
  const implicit = rows.filter(r => r.kind === M.REVLOG_KIND.credit);
  assert.deepEqual(implicit.map(r => r.topic).sort(), ['exp-int', 'exp-rat']);
  assert.ok(implicit.every(r => r.weight > 0 && r.weight < 1 && r.ms === null));
  for (const r of out.progress.rlq) assert.equal(r.length, M.REVLOG_FIELDS.length);
  assert.ok(!JSON.stringify(out.progress.rlq).includes('@'), 'no personal data in rows');
  let q = p;
  for (let i = 0; i < M.FSRS_CFG.logMax + 40; i++) q = M.applyAnswer(q, { id: 'quad-eq', ok: i % 2 === 0, mode: 'practice', now: NOW + i * 1000, ms: 20_000 }, CAT).progress;
  assert.equal(q.rlq.length, M.FSRS_CFG.logMax);
  assert.equal(q.rlq[q.rlq.length - 1][1], NOW + (M.FSRS_CFG.logMax + 39) * 1000, 'keeps the newest');
});

test('learning answers before mastery are logged as new or learning, not applied to any card', () => {
  const p = M.migrateProgress(legacyDoc());
  const out = M.applyAnswer(p, { id: 'quad-eq', ok: false, mode: 'practice', now: NOW, ms: 20_000 }, CAT);
  const row = M.revlogObject(out.progress.rlq.at(-1));
  assert.equal(row.state, M.FSTATE.learning);
  assert.equal(row.rating, RATING.again);
  assert.equal(row.applied, 0);
});

test('benchmark: old rules vs FSRS give log loss, RMSE and RMSE(bins) on review-log rows', () => {
  // Two synthetic cards: one remembered at growing gaps, one forgotten after a long gap.
  const rows = [];
  const add = (card, day, rating, state, applied) => rows.push({ card, t: NOW + day * DAY, rating, state, kind: 0, applied });
  add(1, 0, 3, 0, 1); add(1, 0.01, 3, 2, 0); add(1, 3, 3, 2, 1); add(1, 10, 3, 2, 1); add(1, 30, 3, 2, 1);
  add(2, 0, 3, 0, 1); add(2, 2, 3, 2, 1); add(2, 40, 1, 2, 1); add(2, 41, 3, 3, 1);
  rows.push({ card: 2, t: NOW + 2 * DAY, rating: 3, state: 2, kind: 1, applied: 1 }); // implicit: ignored
  const seqs = bench.sequences(rows);
  assert.equal(seqs.length, 2);
  assert.equal(seqs[0].seq.length, 4, 'one answer per day');
  const out = bench.benchmark(rows);
  assert.equal(out.cards, 2);
  assert.equal(out.fsrs.n, 6);
  assert.equal(out.legacy.n, 6);
  for (const m of [out.fsrs, out.legacy]) for (const k of ['logLoss', 'rmse', 'rmseBins']) assert.ok(Number.isFinite(m[k]) && m[k] >= 0, k);
  assert.deepEqual(bench.metrics([]), { n: 0, logLoss: null, rmse: null, rmseBins: null });
  const items = bench.fsrsRsItems(rows);
  assert.equal(items.length, 6);
  assert.deepEqual(items[0], [{ rating: 3, deltaT: 0 }, { rating: 3, deltaT: 3 }]);
});

test('the export writes optimizer CSV with salted card ids and no account ids', () => {
  const ex = require('../scripts/fsrs-export.js');
  const rows = [{ card: ex.cardId('s', 1, 'a'), t: NOW, rating: 3, state: 2, kind: 0, ms: 1200 }, { card: ex.cardId('s', 1, 'b'), t: NOW, rating: 3, state: 2, kind: 1, ms: null }];
  const csv = ex.toCsv(rows, false).trim().split('\n');
  assert.equal(csv[0], 'card_id,review_time,review_rating,review_state,review_duration');
  assert.equal(csv.length, 2, 'implicit rows left out by default');
  assert.notEqual(ex.cardId('s', 1, 'a'), ex.cardId('t', 1, 'a'), 'salted');
  assert.equal(ex.toCsv(rows, true).trim().split('\n').length, 3);
});

test('the page loads ts-fsrs before mastery.js, and the vendored copy is recorded', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /<script src="\/vendor\/ts-fsrs\.umd\.js"><\/script>\n<script src="\/mastery\.js"><\/script>/);
  assert.match(html, /Mastery\.migrateProgress\(this\.data\)/);
  const readme = fs.readFileSync(path.join(__dirname, '..', 'public', 'vendor', 'README.md'), 'utf8');
  assert.match(readme, /ts-fsrs@6\.0\.1/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'public', 'vendor', 'ts-fsrs.LICENSE'), 'utf8'), /MIT License/);
});

test('the migration dry-run reports counts only, and passes on a realistic document', () => {
  const { check } = require('../scripts/fsrs-migrate-check.js');
  const out = check(legacyDoc());
  assert.deepEqual(out, { skills: 7, mastered: 5, masteredUnchanged: true, cardsCreated: 6, missingCards: 0, maxDueShiftMs: 0, otherFieldsChanged: [], idempotent: true });
  assert.ok(!JSON.stringify(out).includes('exp-'), 'no topic ids in the report');
});

test('a 0.85 target gives longer intervals than 0.9 from the same card, and legacy due dates do not move', () => {
  const F = require('../public/vendor/ts-fsrs.umd.js');
  const gap = r => {
    const f = F.fsrs(F.generatorParameters({ request_retention: r, maximum_interval: M.FSRS_CFG.maxIntervalDays, enable_fuzz: false, enable_short_term: false }));
    let card = F.createEmptyCard(new Date(NOW)), t = NOW; const out = [];
    for (let i = 0; i < 4; i++) { card = f.next(card, new Date(t), F.Rating.Good).card; out.push(card.scheduled_days); t = +card.due; }
    return out;
  };
  const a = gap(0.9), b = gap(0.85);
  assert.ok(b.every((d, i) => d > a[i]), `0.85 ${b} longer than 0.9 ${a}`);
  assert.equal(M.FSRS_CFG.retention, 0.85);
  const before = legacyDoc(), after = M.migrateProgress(legacyDoc());
  for (const id of Object.keys(before.skills)) assert.equal(after.skills[id].due, before.skills[id].due, id);
});
