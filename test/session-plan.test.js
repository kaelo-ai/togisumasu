// The daily session ends at its cap whatever is queued (TOG-30), and review-type
// work is capped per topic, while new learning keeps its own rule.
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const P = require('../public/session-plan.js');

const fresh = (max = 12) => ({ n: 0, max, repTries: {}, perTopic: {} });
// Run a session the way sessionStep does: take items until null or stop, answering each.
function run(sess, src, guard = 200) {
  const items = [];
  for (let i = 0; i < guard; i++) {
    const it = typeof src === 'function' ? P.next(sess, src()) : P.next(sess, src);
    if (!it || it.stop || it.quiz) { items.end = it; break; }
    items.push(it); sess.n++;
  }
  return items;
}

test('repairs and shore-ups never run a session past its cap', () => {
  const sess = fresh(12);
  // Shore-ups and repairs that never clear, across many topics: the old code ran on and on.
  const shore = Array.from({ length: 20 }, (_, i) => ({ id: 's' + i, from: 'x', reason: 'miss' }));
  const repairs = [{ id: 'exp-int' }, { id: 'euc-revision' }];
  const items = run(sess, { shore, repairs, quizDue: true, rest: () => ({ id: 'n', kind: 'new' }) });
  assert.equal(items.length, 12);
  assert.equal(sess.n, sess.max);
  assert.equal(items.end, null, 'ends quietly at the cap, no quiz card');
  assert.equal(P.next(sess, { shore, repairs, quizDue: true }), null, 'stays ended');
});

test('a due quiz is not offered once the cap is reached', () => {
  const sess = { ...fresh(12), n: 12 };
  assert.equal(P.next(sess, { shore: [], repairs: [], quizDue: true }), null);
  const open = fresh(12);
  assert.deepEqual(P.next(open, { shore: [], repairs: [], quizDue: true }), { quiz: true });
});

test('a fluency set is cut off at the cap', () => {
  const sess = { ...fresh(12), n: 10, fluency: ['a', 'b', 'c', 'd'] };
  const items = run(sess, { shore: [], repairs: [], quizDue: false });
  assert.deepEqual(items.map(i => i.kind), ['fluency', 'fluency']);
  assert.equal(sess.n, 12);
});

test('a repair that keeps failing stops after five tries on that topic', () => {
  const sess = fresh(24);
  const items = run(sess, { shore: [], repairs: [{ id: 'exp-int' }], quizDue: false });
  assert.equal(items.length, P.PER_TOPIC);
  assert.ok(items.every(i => i.kind === 'repair' && i.id === 'exp-int'));
  assert.equal(items[0].first, true);
  assert.deepEqual(items.end, { stop: 'exp-int' });
});

test('shore-ups on a topic past its cap are skipped, the next topic goes ahead', () => {
  const sess = fresh(24);
  sess.perTopic = { a: P.PER_TOPIC };
  const it = P.next(sess, { shore: [{ id: 'a' }, { id: 'b' }], repairs: [] });
  assert.equal(it.id, 'b');
  assert.equal(it.kind, 'shore');
});

test('review and mixed review count towards the per-topic cap', () => {
  const sess = fresh(24);
  const items = run(sess, { shore: [], repairs: [], quizDue: false, rest: () => ({ id: 'r', kind: 'mixed' }) });
  assert.equal(items.length, P.PER_TOPIC);
  assert.equal(P.used(sess, 'r'), P.PER_TOPIC);
});

test('new learning is not limited per topic, only by the session cap', () => {
  const sess = fresh(12);
  const items = run(sess, { shore: [], repairs: [], quizDue: false, rest: () => ({ id: 'quad-factor', kind: 'new' }) });
  assert.equal(items.length, 12);
  assert.equal(P.used(sess, 'quad-factor'), 0);
  const ex = fresh(12);
  assert.equal(P.next(ex, { rest: () => ({ id: 'q', kind: 'example', first: true }) }).kind, 'example');
  assert.equal(P.used(ex, 'q'), 0);
});

test('the counter never shows more than the cap', () => {
  assert.equal(P.counter({ n: 0, max: 12 }), '1 / 12');
  assert.equal(P.counter({ n: 11, max: 12 }), '12 / 12');
  assert.equal(P.counter({ n: 30, max: 12 }), '12 / 12');
});

test('the summary says what carries over when the cap ended the session', () => {
  const capped = { n: 12, max: 12 };
  assert.equal(P.leftover(capped, { repairs: [{ id: 'a' }, { id: 'b' }] }), "That's today's session. 2 topics still need repair; they'll be first next time.");
  assert.equal(P.leftover(capped, { repairs: [{ id: 'a' }] }), "That's today's session. 1 topic still needs repair; it'll be first next time.");
  assert.match(P.leftover(capped, { repairs: [], shore: [{ id: 's' }] }), /shore up will be first next time/);
  assert.match(P.leftover(capped, { repairs: [], shore: [], quizDue: true }), /quiz will be waiting/);
  assert.equal(P.leftover(capped, { repairs: [], shore: [] }), '');
  assert.equal(P.leftover({ n: 5, max: 12 }, { repairs: [{ id: 'a' }] }), '', 'only when the cap ended it');
});
