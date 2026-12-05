// Memory fill, visible implicit-review refills and goal paths (TOG-39): node --test test/memory-map.test.js
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../public/mastery.js');
const MM = require('../public/memory-map.js');
const { DAY } = M;

const NOW = new Date(2026, 11, 5, 9, 0).getTime();
// a <- b <- c (c builds on b, b on a); d and e stand alone.
const CAT = { courseId: 't', topics: [
  { id: 'a', name: 'A', pre: [] },
  { id: 'b', name: 'B', pre: ['a'] },
  { id: 'c', name: 'C', pre: ['b'] },
  { id: 'd', name: 'D', pre: [], core: true, coreScore: 99 },
  { id: 'e', name: 'E', pre: [] },
] };
const S = (lv) => M.intervalMs(lv, 1);
const mastered = (lv, dueIn, extra) => ({ a: 4, c: 4, lv, due: NOW + dueIn, last: NOW - (S(lv) - dueIn), ...(extra || {}) });
const prog = (skills) => ({ ...M.emptyProgress(), skills });

test('memory is full just after a review, the target retention at the due date, and keeps draining after it', () => {
  const lv = 3;
  const fresh = mastered(lv, S(lv));
  const atDue = mastered(lv, 0);
  const late = mastered(lv, -S(lv));
  assert.equal(MM.recall(fresh, NOW), 1);
  assert.equal(MM.fill(fresh, NOW), 1);
  const R = M.FSRS_CFG.retention;
  assert.equal(R, 0.85, 'target retention is 0.85');
  assert.ok(Math.abs(MM.recall(atDue, NOW) - R) < 1e-3);
  assert.ok(Math.abs(MM.fill(atDue, NOW) - 0.5) < 0.01, 'a due topic reads half full');
  assert.ok(MM.recall(late, NOW) < R && MM.fill(late, NOW) < MM.fill(atDue, NOW));
  assert.ok(MM.fill(mastered(lv, -50 * S(lv)), NOW) >= MM.MEMORY.minFill, 'never drawn as fully empty');
});

test('unstarted topics have no memory estimate, and a repair reads nearly empty', () => {
  assert.equal(MM.recall({}, NOW), null);
  assert.equal(MM.fill({}, NOW), 0);
  assert.equal(MM.memoryOf({}, NOW).pct, null);
  assert.equal(MM.fill({ lv: 0, fix: 1, a: 3 }, NOW), MM.MEMORY.repairFill);
});

test('memoryOf gives a percentage and days to the next review', () => {
  const m = MM.memoryOf(mastered(3, 2 * DAY), NOW);
  assert.ok(m.pct > 85 && m.pct <= 100);
  assert.equal(m.days, 2);
  assert.equal(m.due, false);
  assert.equal(MM.memoryOf(mastered(3, -DAY), NOW).due, true);
});

test('a correct review refills the topic and, through FIRe, the prerequisites it builds on', () => {
  // b is due; a is half-drained. Reviewing b sends implicit credit down to a.
  const before = prog({ a: mastered(4, S(4) * 0.2), b: mastered(3, 0), c: mastered(2, S(2)) });
  const out = M.applyAnswer(before, { id: 'b', ok: true, mode: 'review', now: NOW, ms: 60000 }, CAT);
  const credit = out.fire.filter(u => u.dir === 'credit').map(u => u.id);
  assert.ok(credit.includes('a'), 'FIRe credited the prerequisite');
  const direct = MM.refills(before, out.progress, ['b'], NOW);
  const implicit = MM.refills(before, out.progress, credit, NOW);
  assert.equal(direct.length, 1);
  assert.ok(direct[0].to > direct[0].from);
  assert.deepEqual(implicit.map(r => r.id), ['a']);
  assert.ok(implicit[0].to > implicit[0].from);
  assert.ok(!implicit.some(r => r.id === 'c'), 'topics built on top are not refilled by a review underneath');
});

test('refills skip topics that did not move, unstarted topics and repeats; merge keeps the first "from"', () => {
  const p = prog({ a: mastered(3, DAY), d: { a: 1 } });
  assert.deepEqual(MM.refills(p, p, ['a', 'a', 'd', 'zz'], NOW), []);
  const m = MM.mergeRefills(MM.mergeRefills({}, [{ id: 'a', from: 0.5, to: 0.7 }]), [{ id: 'a', from: 0.7, to: 0.9 }]);
  assert.deepEqual(m.a, { id: 'a', from: 0.5, to: 0.9 });
});

test('the goal path is the minimum prerequisite chain, in learnable order, with a time estimate', () => {
  const p = prog({ a: mastered(3, -DAY) });
  const g = MM.goalPath(p, CAT, 'c', NOW, 't');
  assert.deepEqual(g.ids, ['a', 'b', 'c'], 'd and e are not needed for c');
  assert.deepEqual(g.todo.map(x => x.id), ['b', 'c']);
  assert.deepEqual(g.done, ['a']);
  assert.deepEqual(g.refresh, ['a'], 'a due prerequisite is flagged for a refresh');
  assert.equal(g.minutes, 2 * MM.MEMORY.minutes.new);
  assert.equal(g.next, 'b', 'the first open step');
  assert.equal(g.complete, false);
  assert.equal(MM.goalPath(p, CAT, 'nope', NOW), null);
});

test('a repair on the path comes first and is costed as a repair', () => {
  const p = prog({ a: { a: 5, c: 2, lv: 0, fix: 1 } });
  const g = MM.goalPath(p, CAT, 'c', NOW, 't');
  assert.deepEqual(g.todo.map(x => x.kind), ['repair', 'new', 'new']);
  assert.equal(g.next, 'a');
  assert.equal(g.minutes, MM.MEMORY.minutes.repair + 2 * MM.MEMORY.minutes.new);
});

test('a goal is complete once the whole chain is mastered', () => {
  const p = prog({ a: mastered(3, DAY), b: mastered(2, DAY), c: mastered(1, DAY) });
  const g = MM.goalPath(p, CAT, 'c', NOW, 't');
  assert.equal(g.complete, true);
  assert.equal(g.next, null);
  assert.equal(g.minutes, 0);
});

test('goals are stored per course on the progress document and can be cleared', () => {
  let p = prog({});
  p = MM.setGoalTopic(p, 't', 'c');
  p = MM.setGoalTopic(p, 'other', 'x');
  assert.equal(MM.goalOf(p, 't'), 'c');
  assert.equal(MM.goalOf(p, 'other'), 'x');
  p = MM.setGoalTopic(p, 't', null);
  assert.equal(MM.goalOf(p, 't'), null);
  p = MM.setGoalTopic(p, 'other', null);
  assert.equal('goals' in p, false, 'no empty goals object left behind');
  assert.deepEqual(p.skills, {});
});

test('with a goal, new work comes from its path; without one, the usual core-first order', () => {
  const p = prog({ a: mastered(3, 5 * DAY) });
  assert.equal(M.pickNextTask(p, CAT, NOW, { courseId: 't' }).id, 'd', 'core topic first with no goal');
  const t = M.pickNextTask(p, CAT, NOW, { courseId: 't', goal: 'c' });
  assert.equal(t.kind, 'new');
  assert.equal(t.id, 'b');
  // Nothing on the path is open (all mastered): fall back to the usual order.
  const done = prog({ a: mastered(3, 5 * DAY), b: mastered(2, 5 * DAY), c: mastered(1, 5 * DAY) });
  assert.equal(M.pickNextTask(done, CAT, NOW, { courseId: 't', goal: 'c' }).id, 'd');
  // An unknown goal is ignored.
  assert.equal(M.pickNextTask(p, CAT, NOW, { courseId: 't', goal: 'gone' }).id, 'd');
});

test('a goal never jumps ahead of a due review', () => {
  const p = prog({ e: mastered(2, -DAY) });
  assert.deepEqual([M.pickNextTask(p, CAT, NOW, { courseId: 't', goal: 'c' }).kind, M.pickNextTask(p, CAT, NOW, { courseId: 't', goal: 'c' }).id], ['review', 'e']);
});

test('due reviews are served lowest-memory first (most overdue for their interval), not just earliest date', () => {
  // d: level 1 (1-day interval), 1 day late = a whole interval overdue.
  // e: level 5 (35-day interval), 3 days late = under a tenth of an interval.
  const p = prog({ d: mastered(1, -DAY), e: mastered(5, -3 * DAY) });
  assert.ok(MM.recall(p.skills.d, NOW) < MM.recall(p.skills.e, NOW));
  assert.equal(M.pickNextTask(p, CAT, NOW, { courseId: 't' }).id, 'd');
  assert.ok(M.overdueRatio(p.skills.d, NOW) > M.overdueRatio(p.skills.e, NOW));
  assert.equal(M.overdueRatio({}, NOW), 0);
});

test('minutesText reads naturally', () => {
  assert.equal(MM.minutesText(22), 'about 22 min');
  assert.equal(MM.minutesText(60), 'about 1 h');
  assert.equal(MM.minutesText(97), 'about 1 h 35 min');
});

test('the page loads memory-map.js right after mastery.js and wires the map, refill and goal UI', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /<script src="\/mastery\.js"><\/script>\n<script src="\/memory-map\.js"><\/script>/);
  for (const hook of ['function memRect(', 'function refreshLi(', 'function pathHTML(', 'function goalBoxHTML(', 'data-goal', 'pickRecommendedFor(', 'noteRefills(id,before,out)'])
    assert.ok(html.includes(hook), 'missing ' + hook);
  // The inline app script still parses.
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const src of scripts) assert.doesNotThrow(() => new Function(src));
});
