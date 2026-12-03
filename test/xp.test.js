// XP per task, at completion (TOG-38): node test/xp.test.js
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const M = require('../public/mastery.js');
const X = M.DAILY.xp;
const { DAY } = M;

const NOW = new Date(2026, 11, 3, 15, 0).getTime();
const TODAY = M.dayKey(NOW);
const CAT = { topics: [
  { id: 'a', name: 'Staged', pre: [], kps: [{ id: 'a.0', position: 0, name: 'p1', staged: true }, { id: 'a.1', position: 1, name: 'p2', staged: true }] },
  { id: 'b', name: 'Plain', pre: [], kps: [], fallback: true },
  { id: 'c', name: 'Mastered', pre: [], kps: [], fallback: true },
  { id: 'd', name: 'Mastered 2', pre: [], kps: [], fallback: true },
] };
const SLOW = 60000, FAST = 1500;
const mastered = (due, extra) => ({ a: 6, c: 6, lv: 2, due, ...(extra || {}) });
function answer(p, id, ok, mode, ms, extra) {
  return M.applyAnswer(p, { id, ok, mode, now: NOW, ms, ...(extra || {}) }, CAT);
}
function base() {
  const p = M.emptyProgress();
  return { ...p, skills: { c: mastered(NOW - DAY), d: mastered(NOW + 5 * DAY) } };
}
const bonusOf = b => Math.max(1, Math.round(b * X.perfectBonus));

test('a knowledge point pays once, when it is passed, with a perfect-run bonus', () => {
  let p = M.markExampleSeen(M.emptyProgress(), 'a', NOW);
  let out = answer(p, 'a', true, 'new', SLOW);
  assert.equal(out.xp, null, 'mid-task: no XP yet');
  assert.equal(out.progress.log[TODAY], undefined);
  out = answer(out.progress, 'a', true, 'new', SLOW);
  assert.equal(out.event.k, 'kp-passed');
  assert.equal(out.xp.kind, 'kp');
  assert.equal(out.xp.xp, X.base.kp + bonusOf(X.base.kp));
  assert.equal(out.event.xp.xp, out.xp.xp, 'the event carries the award for the feedback line');
  assert.equal(out.progress.log[TODAY], X.base.kp + bonusOf(X.base.kp));
  assert.equal(out.progress.xpt['kp:a:0'], undefined, 'the tally is closed');
});

test('accuracy bands scale the award; a hint removes the bonus', () => {
  let p = M.markExampleSeen(M.emptyProgress(), 'a', NOW);
  // wrong, right, wrong, right, right: 3 of 5 = 60% -> 75% of base
  for (const ok of [false, true, false, true]) p = answer(p, 'a', ok, 'new', SLOW).progress;
  const out = answer(p, 'a', true, 'new', SLOW);
  assert.equal(out.xp.acc, 0.6);
  assert.equal(out.xp.scale, 0.75);
  assert.equal(out.xp.bonus, 0);
  assert.equal(out.xp.xp, Math.round(X.base.kp * 0.75));
  // all right but with a hint: full base, no bonus
  let q = M.markExampleSeen(M.emptyProgress(), 'a', NOW);
  q = answer(q, 'a', true, 'new', SLOW, { hint: true }).progress;
  const h = answer(q, 'a', true, 'new', SLOW);
  assert.equal(h.xp.perfect, false);
  assert.equal(h.xp.xp, X.base.kp);
  assert.deepEqual(X.bands.map(b => b[1]), [1, 0.75, 0.5, 0.25]);
});

test('a plain topic pays at mastery, a repair at repaired, and a review on its one answer', () => {
  let p = M.emptyProgress();
  p = answer(p, 'b', true, 'new', SLOW).progress;
  p = answer(p, 'b', true, 'new', SLOW).progress;
  let out = answer(p, 'b', true, 'new', SLOW);
  assert.equal(out.event.k, 'mastered');
  assert.equal(out.xp.kind, 'topic');
  assert.equal(out.xp.xp, X.base.topic + bonusOf(X.base.topic));

  out = answer(base(), 'c', true, 'review', SLOW);
  assert.equal(out.event.k, 'reviewed');
  assert.equal(out.xp.kind, 'review');
  assert.equal(out.xp.xp, X.base.review, 'one question: no perfect bonus');

  const failed = answer(base(), 'c', false, 'review', SLOW);
  assert.equal(failed.event.k, 'failedReview');
  assert.equal(failed.xp.xp, Math.round(X.base.review * 0.25), 'an honest miss still earns a little');
  let r = answer(failed.progress, 'c', true, 'repair', SLOW);
  assert.equal(r.xp, null);
  r = answer(r.progress, 'c', true, 'repair', SLOW);
  assert.equal(r.event.k, 'repaired');
  assert.equal(r.xp.kind, 'repair');
  assert.equal(r.xp.xp, X.base.repair + bonusOf(X.base.repair));
});

test('skill-page practice maps to the right task from the skill state', () => {
  assert.equal(M.xpKind('practice', { lv: 0 }, true, NOW), 'kp');
  assert.equal(M.xpKind('practice', { lv: 0 }, false, NOW), 'topic');
  assert.equal(M.xpKind('practice', { lv: 2, due: NOW - 1 }, false, NOW), 'review');
  assert.equal(M.xpKind('practice', { lv: 2, due: NOW + DAY }, false, NOW), 'mixed');
  assert.equal(M.xpKind('practice', { lv: 1, fix: 1 }, false, NOW), 'repair');
  assert.equal(M.xpKind('nsc', {}, false, NOW), 'quiz');
  assert.equal(M.xpKind('place', {}, false, NOW), null);
});

test('mixed sets pay at the set size; an unfinished set is paid pro rata at the end', () => {
  let p = base();
  for (let i = 0; i < X.setSize.mixed - 1; i++) {
    const out = answer(p, 'd', true, 'mixed', SLOW);
    assert.equal(out.xp, null);
    p = out.progress;
  }
  const done = answer(p, 'd', true, 'mixed', SLOW);
  assert.equal(done.xp.kind, 'mixed');
  assert.equal(done.xp.xp, X.base.mixed * X.setSize.mixed + bonusOf(X.base.mixed * X.setSize.mixed));
  // two items then the session ends
  let q = answer(base(), 'd', true, 'mixed', SLOW).progress;
  q = answer(q, 'd', false, 'mixed', SLOW).progress;
  const f = M.flushSets(q, NOW);
  assert.equal(f.awards.length, 1);
  assert.equal(f.xp, Math.round(2 * X.base.mixed * 0.5));
  assert.equal(f.progress.xpt['set:mixed'], undefined);
  assert.equal(M.flushSets(f.progress, NOW).xp, 0, 'flushing twice pays nothing more');
});

test('a quiz pays once at the results page, NSC questions by marks', () => {
  let p = base();
  p = M.resetTask(p, 'quiz');
  p = answer(p, 'c', true, 'quiz', SLOW).progress;
  p = answer(p, 'd', false, 'quiz', SLOW).progress;
  p = answer(p, 'c', true, 'nsc', undefined, { marks: 5 }).progress;
  assert.equal(p.log[TODAY], undefined, 'nothing until the quiz is finished');
  const out = M.completeQuiz(p, NOW);
  const b = 2 * X.base.quiz + 5 * X.base.paperMark;
  assert.equal(out.xp.kind, 'quiz');
  assert.equal(out.xp.base, Math.round(b * 10) / 10);
  assert.equal(out.xp.xp, Math.round(b * 0.75), '2 of 3: 75% of base');
  assert.equal(M.completeQuiz(out.progress, NOW).xp, null, 'paid once');
});

test('a quick wrong answer costs 1 XP; slow honest mistakes and "show solution" cost nothing', () => {
  let p = M.markExampleSeen(M.emptyProgress(), 'a', NOW);
  p = answer(p, 'a', false, 'new', FAST).progress;          // a quick miss: looks like a guess
  assert.equal(p.xpt['kp:a:0'].guess, 1);
  p = answer(p, 'a', true, 'new', SLOW).progress;
  const passed = answer(p, 'a', true, 'new', SLOW);
  assert.equal(passed.xp.guesses, 1);
  assert.equal(passed.xp.bonus, 0, 'no perfect bonus with a guess');
  assert.equal(passed.xp.xp, Math.round(X.base.kp * 0.75) - X.guessCost);
  const t = M.taskXp({ kind: 'kp', n: 4, ok: 3, hint: 0, guess: 1 }, 0);
  assert.equal(t.guesses, 1);
  assert.equal(t.low, false);
  assert.equal(t.xp, Math.round(X.base.kp * 0.75) - 1);
  const honest = M.taskXp({ kind: 'kp', n: 4, ok: 3, hint: 0, guess: 0 }, 0);
  assert.equal(honest.xp, Math.round(X.base.kp * 0.75));
  // "Show solution" quickly is honest: hint flag, never a guess
  let q = M.markExampleSeen(M.emptyProgress(), 'a', NOW);
  q = answer(q, 'a', false, 'new', FAST, { hint: true }).progress;
  assert.equal(q.xpt['kp:a:0'].guess, 0);
  q = answer(q, 'a', false, 'new', SLOW).progress;
  assert.equal(q.xpt['kp:a:0'].guess, 0, 'a slow miss is an honest mistake');
  q = answer(q, 'a', false, 'quiz', FAST, { idk: true }).progress;
  assert.equal(q.xpt.quiz.guess, 0, '"I don\'t know" on a quiz is honest');
});

test('blown-off tasks earn 0, then repeated ones go negative, but today never drops below 0', () => {
  const low = { kind: 'review', n: 1, ok: 0, hint: 0, guess: 1 };
  const first = M.taskXp(low, 0);
  assert.equal(first.low, true);
  assert.equal(first.xp, 0);
  assert.equal(M.taskXp(low, 1).xp, -1);
  assert.equal(M.taskXp(low, 2).xp, -2);
  assert.equal(M.taskXp(low, 9).xp, -X.maxPenalty);
  // through applyAnswer: three quick-guessed reviews in a row
  let p = { ...base(), skills: { c: mastered(NOW - DAY), d: mastered(NOW - DAY), b: mastered(NOW - DAY) }, log: { [TODAY]: 1 } };
  const a1 = answer(p, 'c', false, 'review', FAST); assert.equal(a1.xp.xp, 0);
  const a2 = answer(a1.progress, 'd', false, 'review', FAST); assert.equal(a2.xp.xp, -1);
  assert.equal(a2.progress.log[TODAY], 0, 'floored at zero');
  const a3 = answer(a2.progress, 'b', false, 'review', FAST); assert.equal(a3.xp.xp, -2);
  assert.equal(a3.progress.log[TODAY], 0);
  // an honest task resets the streak
  const ok = answer({ ...a3.progress, skills: { ...a3.progress.skills, d: mastered(NOW - DAY) } }, 'd', true, 'review', SLOW);
  assert.equal(ok.xp.xp, X.base.review);
  assert.equal(ok.progress.xpLow, 0);
});

test('past log days are never touched; XP only lands on today', () => {
  const past = { '2026-11-30': 41, '2026-12-01': 17, '2026-12-02': 33 };
  let p = { ...base(), log: { ...past } };
  p = answer(p, 'c', true, 'review', SLOW).progress;
  p = answer({ ...p, skills: { ...p.skills, d: mastered(NOW - DAY) } }, 'd', false, 'review', FAST).progress;
  for (let i = 0; i < 3; i++) p = answer(p, 'c', true, 'mixed', SLOW).progress;
  p = M.flushSets(p, NOW).progress;
  for (const [k, v] of Object.entries(past)) assert.equal(p.log[k], v, k + ' unchanged');
  assert.deepEqual(Object.keys(p.log).sort(), [...Object.keys(past), TODAY].sort());
  // an old progress document with no task fields still works
  const old = { skills: { c: mastered(NOW - DAY) }, log: { ...past }, t: 0, qz: { recent: [], last: 0, hist: [] } };
  const out = answer(old, 'c', true, 'review', SLOW);
  assert.equal(out.progress.log[TODAY], X.base.review);
});

test('the scale stays near 1 XP per minute, so goals and the pace estimate still fit', () => {
  // expected minutes: a knowledge point is an example (~2 min) and ~3 questions at ~1.5 min
  assert.ok(X.base.kp >= 5 && X.base.kp <= 8);
  assert.ok(X.base.review >= 1 && X.base.review <= 3);
  // NSC timing: 150 marks in 180 minutes
  assert.equal(X.base.paperMark, 1.2);
  const Pace = require('../public/pace.js');
  const p = { ...M.emptyProgress(), log: { [M.dayKey(NOW)]: 30, [M.dayKey(NOW - DAY)]: 30, [M.dayKey(NOW - 2 * DAY)]: 30 } };
  const e = Pace.estimate(p, CAT, { now: NOW, goal: 30 });
  assert.ok(e.remainingXp > 0 && Number.isFinite(e.goalDays));
});
