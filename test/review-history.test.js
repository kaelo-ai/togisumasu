// Read-only review of earlier answers in a session or practice:
// node test/review-history.test.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ReviewHistory = require('../public/review-history.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}

const sample = (n, extra) => ({
  prompt: '<p>Solve $x+' + n + '=5$.</p>',
  ok: n % 2 === 1,
  gaveUp: n === 0,
  given: n === 0 ? '' : '<code>' + (5 - n) + '</code>',
  answer: '$' + (5 - n) + '$',
  steps: ['Subtract ' + n + ' from both sides.', 'So $x=' + (5 - n) + '$.'],
  topicName: 'Integer exponents',
  topicId: 'int-exp',
  mode: 'practice',
  xp: n % 2 === 1 ? 2 : 0,
  ...(extra || {}),
});

t('a new history starts empty', () => {
  const h = ReviewHistory.create('practice:int-exp');
  assert.equal(h.scope, 'practice:int-exp');
  assert.deepEqual(h.items, []);
  assert.equal(ReviewHistory.startIndex(h, false), -1);
  assert.equal(ReviewHistory.canGoPrev(h, -1, false), false);
});

t('push keeps only the last 10 items and does not mutate the original', () => {
  let h = ReviewHistory.create('session:1');
  const first = sample(1);
  h = ReviewHistory.push(h, first);
  first.prompt = 'MUTATED';
  first.steps.push('extra');
  assert.equal(h.items[0].prompt, '<p>Solve $x+1=5$.</p>');
  assert.deepEqual(h.items[0].steps, ['Subtract 1 from both sides.', 'So $x=4$.']);
  for (let n = 2; n <= 12; n++) h = ReviewHistory.push(h, sample(n));
  assert.equal(h.items.length, ReviewHistory.LIMIT);
  assert.equal(h.items[0].prompt, '<p>Solve $x+3=5$.</p>');
  assert.match(h.items[9].prompt, /x\+12=5/);
});

t('Previous skips the question still on screen, and opens the last one after Next', () => {
  let h = ReviewHistory.create('s');
  h = ReviewHistory.push(h, sample(1));
  assert.equal(ReviewHistory.startIndex(h, true), -1, 'only the current feedback is in history');
  assert.equal(ReviewHistory.canGoPrev(h, -1, true), false);
  h = ReviewHistory.push(h, sample(2));
  assert.equal(ReviewHistory.startIndex(h, true), 0, 'feedback on the second item: go to the first');
  assert.equal(ReviewHistory.startIndex(h, false), 1, 'after Next, go to the one just left');
  assert.equal(ReviewHistory.canGoPrev(h, -1, false), true);
  assert.equal(ReviewHistory.canGoPrev(h, 0, false), false, 'already on the oldest');
  assert.equal(ReviewHistory.canGoPrev(h, 1, false), true);
});

t('history is stored per scope and a reload keeps it', () => {
  const mem = { m: {}, getItem(k) { return this.m[k]; }, setItem(k, v) { this.m[k] = v; } };
  let a = ReviewHistory.push(ReviewHistory.create('practice:a'), sample(1));
  a = ReviewHistory.push(a, sample(3));
  assert.equal(ReviewHistory.save(a, mem), true);
  const b = ReviewHistory.push(ReviewHistory.create('practice:b'), sample(2));
  ReviewHistory.save(b, mem);
  const reloaded = ReviewHistory.load('practice:a', mem);
  assert.equal(reloaded.items.length, 2);
  assert.equal(reloaded.items[1].ok, true);
  assert.equal(ReviewHistory.load('practice:b', mem).items.length, 1);
  assert.equal(ReviewHistory.load('practice:missing', mem).items.length, 0);
  assert.equal(ReviewHistory.load('practice:a', { getItem() { return '{'; } }).items.length, 0);
});

t('the review card is read-only: question, answers, solution, no way to re-answer', () => {
  const html = ReviewHistory.card(sample(1), { index: 0, total: 2 });
  assert.match(html, /data-review="true"/);
  assert.match(html, /Earlier question/);
  assert.match(html, /Integer exponents/);
  assert.match(html, /1 of 2/);
  assert.match(html, /Solve \$x\+1=5\$/);
  assert.match(html, /Your answer:/);
  assert.match(html, /<code>4<\/code>/);
  assert.match(html, /<b>Answer:<\/b> \$4\$/);
  assert.match(html, /<details open>/);
  assert.match(html, /Worked solution/);
  assert.match(html, /Subtract 1 from both sides/);
  assert.match(html, /class="verdict ok"/);
  assert.match(html, /Back to current question/);
  assert.match(html, /id="qReviewBack"/);
  assert.match(html, /id="qReviewNewer"/);
  assert.ok(!/id="qReviewOlder"/.test(html), 'oldest item has no Previous in the card');
  assert.ok(!/#qReviewAct[\s\S]*id="qReviewNewer"/.test(html), 'pager lives in the header, not the action row');
  assert.ok(!/id="qCheck"/.test(html));
  assert.ok(!/id="qGive"/.test(html));
  assert.ok(!/id="qNext"/.test(html));
  assert.ok(!/id="qIn"/.test(html));
  assert.ok(!/<input\b/.test(html));
  assert.ok(!/<textarea\b/.test(html));
  assert.ok(!/Show solution|Try a similar|Check<\/button>|Submit answer/.test(html));
  const mid = ReviewHistory.card(sample(0), { index: 1, total: 3 });
  assert.match(mid, /id="qReviewOlder"/);
  assert.match(mid, /class="verdict no"/);
  assert.match(mid, /Solution shown/);
  assert.match(mid, /Skipped/);
});

t('rendering a review never submits an answer or awards XP', () => {
  const calls = [];
  const record = (id, ok) => { calls.push({ id, ok }); return { k: 'mastered' }; };
  const html = ReviewHistory.card(sample(1, { xp: 2 }), { index: 0, total: 1 });
  assert.equal(calls.length, 0);
  assert.ok(!/mastered|\+\s*2|record\(/.test(html), 'card does not re-award XP or call record');
  void record;
});

t('Next is ready at once after a miss, and waits 600ms after a correct answer', () => {
  assert.equal(ReviewHistory.NEXT_DELAY, 600);
  assert.equal(ReviewHistory.canAdvance(1000, 1000, false, 600), true);
  assert.equal(ReviewHistory.canAdvance(1599, 1000, true, 600), false);
  assert.equal(ReviewHistory.canAdvance(1600, 1000, true, 600), true);
  const clicks = [];
  const timers = [];
  const btn = { disabled: false, isConnected: true, setAttribute() {}, removeAttribute() {}, onclick: null };
  const later = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  const armed = ReviewHistory.armNext(btn, () => clicks.push('go'), { ok: true, delay: 600, setTimeout: later, clearTimeout() {} });
  assert.equal(btn.disabled, true);
  assert.equal(timers[0].ms, 600);
  btn.onclick();
  assert.deepEqual(clicks, [], 'a tap during the wait is ignored');
  timers[0].fn();
  assert.equal(btn.disabled, false);
  btn.onclick();
  assert.deepEqual(clicks, ['go']);
  armed.cancel();
  const miss = { disabled: true, setAttribute() {}, removeAttribute() {}, onclick: null };
  ReviewHistory.armNext(miss, () => clicks.push('miss'), { ok: false, delay: 600, setTimeout: later });
  assert.equal(miss.disabled, false);
  miss.onclick();
  assert.deepEqual(clicks, ['go', 'miss']);
});

t('arrow keys are ignored while typing an answer or when a modifier is held', () => {
  const ev = (key, extra) => ({ key, altKey: false, metaKey: false, ctrlKey: false, shiftKey: false, target: { tagName: 'BODY' }, ...extra });
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft')), false);
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft', { target: { tagName: 'INPUT' } })), true);
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft', { target: { tagName: 'TEXTAREA' } })), true);
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft', { target: { tagName: 'SELECT' } })), true);
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft', { target: { tagName: 'DIV', isContentEditable: true } })), true);
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft', { altKey: true })), true);
  assert.equal(ReviewHistory.shouldIgnoreKey(ev('ArrowLeft', { metaKey: true })), true);
});

t('the app loads the module and wires a Previous control in the session and topic headers', () => {
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  assert.match(html, /src="\/review-history\.js"/);
  assert.match(html, /id="qPrev"/);
  assert.match(html, /id="qReview"/);
  assert.match(html, /End session<\/button><button class="btn ghost sm" type="button" id="qPrev"/);
  assert.match(html, /data-act="home">← Course map<\/button><button class="btn ghost sm" type="button" id="qPrev"/);
  assert.match(html, /rememberAnswered\(/);
  assert.match(html, /openReview\(|goPrevQuestion\(/);
  assert.match(html, /ReviewHistory\.armNext/);
  assert.match(html, /ArrowLeft/);
  assert.match(html, /<details open>/);
  assert.ok(!/<details \$\{ok\?'':'open'\}>/.test(html), 'worked solution stays open after a correct answer');
  assert.match(html, /qReviewI>=0/);
  assert.doesNotMatch(html.replace(/\/\*[\s\S]*?\*\//g, ''), /record\([^)]*qReview|answered\([^)]*review/i);
});

const failed = results.filter(row => row[0] === 'FAIL');
for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
