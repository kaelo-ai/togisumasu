// Exam-style step: every topic has scaffolded items, no 2022+ paper leaks in, every
// original marks its own answer right, provenance travels with every item.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-xs-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();
const { server, db } = require('../server.js');
const xs = require('../exam-style.js');
const figures = require('../exam-style-figures.js');
const ui = require('../public/exam-style-ui.js');
const keys = require('../keys.js');
const quizEngine = require('../quiz.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}

const cov = xs.coverage(db, 'gr12-caps');

// TOG-41: only past-paper parts checked against their memo and covered are offered, so a
// topic whose parts are still unchecked has few or no items. This is a tracked ceiling that
// must only go down as batches are checked and originals are written.
// TOG-42: +1 for basic-graphs, a new topic no exam skill maps to yet (practice and lessons only).
// TOG-51: +1 for euc-proof-chains, a format bridge whose practice is generated (the past-paper
// chain questions stay with the topics that teach their theorems).
const MAX_SHORT_TOPICS = 30;
t('topics short of three exam-style items are tracked and only shrink', () => {
  assert.ok(cov.length > 50);
  const short = cov.filter(row => row.total < 3).map(row => `${row.id}:${row.total}`);
  console.log(`  short of 3 items: ${short.length} topics`);
  assert.ok(short.length <= MAX_SHORT_TOPICS, short.join(' '));
});

t('geometry topics get the most items, with our own diagrams', () => {
  for (const id of ['euc-revision', 'euc-proportion', 'euc-similar']) {
    const row = cov.find(r => r.id === id);
    assert.ok(row.original >= 5, id + ' originals');
    // TOG-41: a paper part belongs to the topic that teaches it and must be checked and
    // covered, so riders that need circle theorems no longer pad the Unit 0 revision set.
    assert.ok(row.total >= (id === 'euc-revision' ? 7 : 10), id + ' total');
  }
});

t('no item comes from a November 2022 or later paper', () => {
  for (const row of cov) {
    for (const item of xs.itemsFor(db, row.id).filter(i => i.kind === 'paper')) {
      const year = Number((item.source.ref.match(/\b(20\d\d)\b/) || [])[1]);
      assert.ok(year >= 2008 && year < 2022, item.id + ' ' + item.source.ref);
    }
  }
  const late = db.prepare("SELECT n.id FROM nsc_nodes n JOIN nsc_papers p ON p.id = n.paper_id WHERE p.year >= 2022 AND n.marks >= 2 LIMIT 5").all();
  assert.ok(late.length > 0);
  for (const row of late) {
    assert.equal(xs.serve(db, 'nsc:' + row.id, quizEngine.promptHtml), null);
    assert.equal(xs.check(db, 'nsc:' + row.id, '1', keys.markNode), null);
  }
});

t('every item records its source and licence', () => {
  for (const row of cov) {
    for (const item of xs.itemsFor(db, row.id)) {
      assert.ok(item.source && item.source.kind && item.source.licence, item.id);
      if (item.kind === 'paper') assert.equal(item.source.kind, 'nsc-memo');
      else assert.ok(item.source.modelledOn, item.id + ' modelledOn');
      assert.doesNotMatch(JSON.stringify(item.source), /algebrica|gloss|brilliant|angler/i);
    }
  }
});

t('every scaffold step has a statement and a reason', () => {
  for (const row of cov) for (const item of xs.itemsFor(db, row.id)) {
    assert.ok(item.steps.length >= 1, item.id);
    for (const st of item.steps) { assert.ok(String(st.s).trim(), item.id); assert.ok(String(st.r).trim(), item.id); }
  }
});

t('every original marks its own answer right and a wrong one wrong', () => {
  for (const o of xs.originals().filter(o => o.answer)) {
    const typed = String(o.answer.ans).replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
    const right = xs.check(db, 'og:' + o.id, typed, keys.markNode);
    assert.equal(right.ok, true, o.id);
    assert.equal(xs.check(db, 'og:' + o.id, '123456.789', keys.markNode).ok, false, o.id);
  }
});

t('learners can write answers the way they would on paper', () => {
  assert.equal(xs.tidyAnswer('x = 7 or x = -1', 'set'), '7; -1');
  assert.equal(xs.tidyAnswer('12,68', 'num'), '12.68');
  assert.equal(xs.tidyAnswer('45°', 'num'), '45');
});

t('served items carry three choices per step, the right one included', () => {
  const item = xs.serve(db, 'og:rev-midpoints-perimeter', quizEngine.promptHtml);
  assert.ok(item.figure.startsWith('<svg'));
  assert.equal(item.answer, undefined, 'the final answer stays on the server');
  for (const st of item.steps) {
    for (const block of [st.statement, st.reason]) {
      assert.equal(block.options.length, 3);
      assert.equal(new Set(block.options).size, 3);
      assert.ok(block.answer >= 0 && block.answer < 3);
    }
  }
  const paper = xs.itemsFor(db, 'euc-similar').find(i => i.kind === 'paper');
  assert.ok(paper, 'a scaffolded paper part on similarity');
  const served = xs.serve(db, paper.id, quizEngine.promptHtml, 'euc-similar');
  assert.ok(served.prompt && served.prompt.length > 20);
});

t('every diagram renders as an svg with labelled points', () => {
  for (const o of xs.originals().filter(o => o.figure)) {
    const svg = figures.render(o.figure);
    assert.match(svg, /^<svg[^>]*class="xsfig"/, o.id);
    assert.doesNotMatch(svg, /NaN|undefined/, o.id);
  }
});

t('help fades over passes and history is kept', () => {
  let p = {};
  assert.equal(ui.levelOf(p, 'euc-similar'), 0);
  p = ui.withResult(p, 'euc-similar', { t: 1, id: 'a', ok: false });
  assert.equal(ui.levelOf(p, 'euc-similar'), 0);
  p = ui.withResult(p, 'euc-similar', { t: 2, id: 'a', ok: true });
  assert.equal(ui.levelOf(p, 'euc-similar'), 1);
  p = ui.withResult(p, 'euc-similar', { t: 3, id: 'b', ok: true });
  p = ui.withResult(p, 'euc-similar', { t: 4, id: 'c', ok: true });
  assert.equal(ui.levelOf(p, 'euc-similar'), 2, 'caps at On your own');
  assert.deepEqual(ui.topicState(p, 'euc-similar').a, 4);
  assert.deepEqual([...ui.passedIds(p, 'euc-similar')].sort(), ['a', 'b', 'c']);
  assert.equal(ui.levelOf(p, 'euc-proportion'), 0, 'per topic');
});

t('a pass needs two thirds of picks right first time and the final answer', () => {
  const picks = [{ ok: true }, { ok: true }, { ok: false }];
  assert.equal(ui.passed(ui.scoreOf(picks), true), true);
  assert.equal(ui.passed(ui.scoreOf(picks), false), false);
  assert.equal(ui.passed(ui.scoreOf([{ ok: true }, { ok: false }, { ok: false }]), true), false);
  assert.equal(ui.passed(ui.scoreOf([{ ok: false }, { ok: true }, { ok: true }]), null), true, 'proofs have no typed answer');
});

let base;
function client() {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
    let json = null; try { json = await r.json(); } catch (err) { json = null; }
    return { status: r.status, json };
  };
}

server.listen(0, async () => {
  base = `http://127.0.0.1:${server.address().port}`;
  const anon = client(), user = client();
  const http = async (name, fn) => {
    try { await fn(); results.push(['ok', name]); }
    catch (e) { results.push(['FAIL', name, e.message]); }
  };
  await http('exam-style routes require sign-in', async () => {
    assert.equal((await anon('GET', '/api/exam-style?topic=euc-similar')).status, 401);
    assert.equal((await anon('GET', '/api/exam-style/item?id=og:rev-midpoints-perimeter')).status, 401);
    assert.equal((await anon('POST', '/api/exam-style/check', { id: 'og:rev-midpoints-perimeter', answer: '18' })).status, 401);
  });
  await http('signed in: list, open and check an exam-style item', async () => {
    assert.equal((await registerVerified(user, { email: 'xs@example.com', name: 'XS', password: 'long-password' }, sent)).status, 200);
    const list = await user('GET', '/api/exam-style?topic=euc-revision');
    assert.equal(list.status, 200);
    assert.ok(list.json.items.length >= 5);
    const item = await user('GET', '/api/exam-style/item?id=og:rev-midpoints-perimeter&topic=euc-revision');
    assert.equal(item.status, 200);
    assert.ok(item.json.item.steps.length >= 3);
    const right = await user('POST', '/api/exam-style/check', { id: 'og:rev-midpoints-perimeter', answer: '18' });
    assert.equal(right.json.ok, true);
    const wrong = await user('POST', '/api/exam-style/check', { id: 'og:rev-midpoints-perimeter', answer: '20' });
    assert.equal(wrong.json.ok, false);
    assert.equal((await user('GET', '/api/exam-style/item?id=nsc:2024-nov-p2-2.1.1')).status, 404);
    assert.equal((await user('GET', '/api/exam-style?topic=%3Cx%3E')).status, 400);
  });
  await http('the app page links the exam-style step', async () => {
    const html = await (await fetch(base + '/')).text();
    assert.match(html, /exam-style-ui\.js/);
    assert.match(html, /data-tab="exam"/);
    const js = await fetch(base + '/exam-style-ui.js');
    assert.equal(js.status, 200);
  });
  const failed = results.filter(row => row[0] === 'FAIL');
  for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
  console.log(`\nexam-style: ${results.length - failed.length} passed, ${failed.length} failed`);
  server.close();
  process.exit(failed.length ? 1 : 0);
});
