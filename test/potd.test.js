// Problem of the day (TOG-44): one open past-paper question a day, no account, never a model.
// Covers the deterministic daily pick, no answer leakage, marking, the repair subgraph, rate
// limiting, a guard that the feature cannot reach the tutor or any LLM code, and the browser
// side (one attempt a day, carry-over into an account, the small map's layout).
'use strict';
const tmpDir = require('./tmpdir.js');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
process.env.DATA_DIR = tmpDir('togisumasu-potd-');
process.env.QUESTION_SEED_PER_SKILL = '1';
process.env.RESEND_API_KEY = '';
process.env.REQUIRE_EMAIL_VERIFICATION = 'false';
delete process.env.TRUST_PROXY;

const ROOT = path.join(__dirname, '..');
const { server, db } = require('../server.js');
const potd = require('../potd.js');
const keys = require('../keys.js');
const catalog = require('../catalog.js');
const quiz = require('../quiz.js');
const Potd = require('../public/potd.js');

const COURSE = 'gr12-caps';
const results = [];
const t = async (name, fn) => { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
const DAY0 = Date.UTC(2026, 11, 6, 8, 0, 0);       // 6 Dec 2026, 10:00 in South Africa
const dayAt = n => potd.sastDay(DAY0 + n * 86400000);
const pool = potd.poolFor(db, COURSE);
const spec = id => JSON.parse(db.prepare('SELECT answer_json FROM nsc_answer_keys WHERE node_id = ?').get(id).answer_json);
const correctFor = id => String(spec(id).val);

let base;
async function call(method, url, body, raw, tries = 3) {
  try {
    const r = await fetch(base + url, { method, headers: body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}, body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined });
    let json = null; try { json = await r.json(); } catch { json = null; }
    return { status: r.status, json };
  } catch (e) {
    if (tries > 1) return call(method, url, body, raw, tries - 1);   // a reset keep-alive socket on a busy machine
    throw e;
  }
}
const fakeStorage = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; };

server.listen(0, async () => {
  base = `http://127.0.0.1:${server.address().port}`;

  /* ---------- the pool ---------- */
  await t('the pool is large, auto-markable, memo-checked, covered and never from the 2022+ exam pool', () => {
    assert.ok(pool.length >= 100, 'pool size ' + pool.length);
    const exam = require('../nsc.js').EXAM_FROM_YEAR;
    const coverage = require('../coverage.js');
    for (const p of pool) {
      const row = db.prepare('SELECT k.provenance, p.year FROM nsc_answer_keys k JOIN nsc_practice_leaves n ON n.id = k.node_id JOIN nsc_papers p ON p.id = n.paper_id WHERE k.node_id = ?').get(p.id);
      assert.ok(row, p.id + ' is a practice part');
      assert.equal(row.provenance, 'memo', p.id);
      assert.ok(row.year < exam, p.id + ' is before the exam pool');
      assert.ok(!coverage.isHeld(p.id), p.id + ' is not held back');
      assert.ok(['num', 'expr'].includes(spec(p.id).type), p.id);
      assert.ok(quiz.paperSolution(db, p.id), p.id + ' has a memo solution to show');
      assert.ok(!/university|varsity|\bUCT\b|\bWits\b/i.test(p.label + quiz.promptHtml(db, p.id)), p.id);
    }
  });

  await t('a figure contains every point its stem and question name, or the part is not in the pool', () => {
    const quiz = require('../quiz.js');
    assert.equal(pool.some(p => p.id === '2020-nov-p2-6.1.3'), false, 'today’s old pick (T and S missing from the figure) is out');
    assert.equal(pool.some(p => p.id === '2012-nov-p2-10.1'), false, 'P and Q named but not labelled on the trig graphs');
    assert.equal(pool.some(p => p.id === '2014-nov-p2-5.2'), false, 'in the figure, but the drawing is only a caption');
    assert.equal(pool.some(p => p.id === '2013-nov-p1-3.2.1'), false, 'a pattern of dots that is not actually drawn');
    assert.ok(pool.some(p => p.id === '2013-nov-p2-13.1'), 'pyramid ABCD, E are all labelled');
    assert.ok(pool.some(p => p.id === '2013-nov-p2-10.1'), 'O, P and T are all labelled');
    assert.ok(pool.some(p => p.id === '2012-nov-p2-2.1'), 'a list of scores "shown below" is not a missing figure');
    assert.ok(pool.some(p => p.id === '2018-nov-p2-1.2.1.1'), 'a table "given below" is not a missing figure');
    assert.ok(pool.some(p => p.id === '2014-nov-p2-2.3'), 'a histogram with no named points stays');
    assert.ok(pool.some(p => p.id === '2014-nov-p1-6.1'), 'S, K, Q and T are labelled');
    assert.ok(pool.some(p => p.id === '2020-nov-p2-5.1'), 'A is labelled on the intersecting graphs');
    for (const p of pool) {
      const html = quiz.promptHtml(db, p.id);
      const missing = potd.missingPoints(html);
      assert.deepEqual(missing, [], p.id + ' names ' + potd.namedPoints(html).join(', ') + ' but the figure only has ' + potd.drawnPoints(html).join(', '));
      if (potd.refersToFigure(html)) assert.ok(potd.figureDrawn(html), p.id + ' refers to a figure that is not drawn');
    }
  });
  await t('point names come from the stem and the part, including angles and P(a; b), and punctuation stays with the math', () => {
    const html = '<p>In the diagram, $\\mathrm{P}(-5\\,;\\,12)$ and T lies on the positive $x$-axis. $\\mathrm{P}\\hat{\\mathrm{O}}\\mathrm{T}=\\theta$</p><p>$\\mathrm{S}(a\\,;\\,b)$ is a point such that $\\mathrm{T}\\hat{\\mathrm{O}}\\mathrm{S}=\\theta+90^{\\circ}$ and $\\mathrm{OS}=6,5$.</p><svg class="fig"><line x1="0" y1="0" x2="1" y2="1"/><text>x</text><text>y</text><text>O</text><text>P(-5 ; 12)</text></svg>';
    assert.deepEqual(potd.namedPoints(html), ['O', 'P', 'S', 'T']);
    assert.deepEqual(potd.drawnPoints(html), ['O', 'P']);
    assert.deepEqual(potd.missingPoints(html).sort(), ['S', 'T']);
    assert.equal(potd.figureFits(html), false);
    const ok = html.replace('</svg>', '<text>T</text><text>S</text></svg>');
    assert.deepEqual(potd.drawnPoints(ok).sort(), ['O', 'P', 'S', 'T']);
    assert.equal(potd.figureFits(ok), true);
    const list = '<p>The scores are shown below.</p><p>$21\\qquad 8\\qquad 19$</p>';
    assert.equal(potd.refersToFigure(list), false);
    assert.equal(potd.figureFits(list), true);
    const captionOnly = '<p>In the figure below, $\\mathrm{ACP}$ is a triangle.</p><svg class="fig"><text>Triangles ACP and ADP sharing side AP.</text></svg>';
    assert.equal(potd.figureDrawn(captionOnly), false);
    assert.ok(potd.missingPoints(captionOnly).length > 0);
    assert.ok(potd.tidyPrompt('Calculate the value of $b$.').includes('class="mjglue">$b$.</span>'));
  });

  /* ---------- the daily pick ---------- */
  await t('the same day gives the same question, for everyone and on every call', () => {
    for (let i = 0; i < 20; i++) assert.equal(potd.pickFor(db, COURSE, dayAt(i)).id, potd.pickFor(db, COURSE, dayAt(i)).id);
    const a = potd.today(db, COURSE, DAY0), b = potd.today(db, COURSE, DAY0 + 3600e3);
    assert.deepEqual(a, b);
    assert.equal(a.date, '2026-12-06');
  });
  await t('the day turns over at midnight South African time (22:00 UTC)', () => {
    assert.equal(potd.sastDay(Date.UTC(2026, 11, 5, 21, 59, 59)), '2026-12-05');
    assert.equal(potd.sastDay(Date.UTC(2026, 11, 5, 22, 0, 0)), '2026-12-06');
    assert.equal(potd.sastDay(Date.UTC(2026, 11, 6, 21, 59, 59)), '2026-12-06');
    const before = potd.today(db, COURSE, Date.UTC(2026, 11, 5, 21, 59, 59)), after = potd.today(db, COURSE, Date.UTC(2026, 11, 5, 22, 0, 0));
    assert.equal(before.date, '2026-12-05');
    assert.equal(after.date, '2026-12-06');
    assert.notEqual(before.id, after.id);
  });
  await t('no question repeats until the whole pool has been used, and cycles do not repeat at the seam', () => {
    const n = pool.length, start = potd.dayNumber('2026-12-06') - (potd.dayNumber('2026-12-06') % n);   // a cycle boundary
    const day = k => new Date((start + k) * 86400000).toISOString().slice(0, 10);
    for (const c of [0, 1, 2]) {
      const ids = []; for (let k = 0; k < n; k++) ids.push(potd.pickFor(db, COURSE, day(c * n + k)).id);
      assert.equal(new Set(ids).size, n, 'cycle ' + c + ' uses every part exactly once');
    }
    for (const c of [1, 2]) assert.notEqual(potd.pickFor(db, COURSE, day(c * n - 1)).id, potd.pickFor(db, COURSE, day(c * n)).id, 'seam ' + c);
    const o0 = potd.cycleOrder(pool.map(p => p.id), COURSE, 0), o1 = potd.cycleOrder(pool.map(p => p.id), COURSE, 1);
    assert.notDeepEqual(o0, o1, 'each cycle reshuffles');
  });
  await t('a course must be valid and enabled', () => {
    assert.equal(potd.courseFor(undefined).id, COURSE);
    assert.throws(() => potd.courseFor('gr11-caps'), e => e.status === 404);
    assert.throws(() => potd.courseFor('../etc'), e => e.status === 400);
    assert.throws(() => potd.courseFor('x'.repeat(80)), e => e.status === 400);
  });

  /* ---------- the public API ---------- */
  await t('GET /api/potd needs no account and returns the question without answer or memo', async () => {
    const r = await call('GET', '/api/potd?course=' + COURSE);
    assert.equal(r.status, 200);
    const p = r.json.potd;
    assert.deepEqual(Object.keys(p).sort(), ['course', 'courseName', 'date', 'id', 'kind', 'label', 'marks', 'poolSize', 'prompt']);
    assert.equal(p.id, potd.today(db, COURSE).id);
    assert.equal(p.poolSize, pool.length);
    assert.ok(p.prompt.length > 20);
    const wire = JSON.stringify(r.json);
    assert.ok(!/answer_md|working_md|answer_json|memo_notes|"steps"|"val"|"ans"/.test(wire));
  });
  await t('across the next 60 days no memo line or answer is in the question payload', () => {
    for (let i = 0; i < 60; i++) {
      const p = potd.today(db, COURSE, DAY0 + i * 86400000);
      const sol = quiz.paperSolution(db, p.id), wire = JSON.stringify(p);
      const k = spec(p.id);
      for (const line of sol.lines) {
        const txt = String(line.tex || line.text || line.md || line).trim();
        if (txt.length >= 8 && !p.prompt.includes(txt)) assert.ok(!wire.includes(txt), p.id + ' leaks a memo line: ' + txt);
      }
      assert.ok(!wire.includes(String(k.answer_md || '@@')), p.id + ' leaks the answer');
    }
  });
  await t('GET /api/potd rejects a bad or unavailable course', async () => {
    assert.equal((await call('GET', '/api/potd?course=nope')).status, 404);
    assert.equal((await call('GET', '/api/potd?course=Bad_Course')).status, 400);
    assert.equal((await call('GET', '/api/potd')).status, 200);
  });

  /* ---------- marking ---------- */
  const today = potd.today(db, COURSE);
  await t('every part in the pool is marked correct by its own memo value and wrong by a nonsense value', () => {
    for (const p of pool) {
      assert.equal(keys.markNode(db, p.id, correctFor(p.id)).ok, true, p.id + ' correct');
      assert.equal(keys.markNode(db, p.id, '987654.321').ok, false, p.id + ' wrong');
    }
  });
  await t('a correct answer returns correct and nothing more', async () => {
    const r = await call('POST', '/api/potd/check', { course: COURSE, id: today.id, answer: correctFor(today.id) });
    assert.equal(r.status, 200);
    assert.equal(r.json.correct, true);
    assert.ok(!('solution' in r.json) && !('repair' in r.json) && !('answer' in r.json));
  });
  await t('a wrong answer returns the full memo solution and the repair path', async () => {
    const r = await call('POST', '/api/potd/check', { course: COURSE, id: today.id, answer: '987654.321' });
    assert.equal(r.status, 200);
    assert.equal(r.json.correct, false);
    assert.ok(r.json.solution && r.json.solution.lines.length > 0 && r.json.solution.marks === today.marks);
    assert.ok(r.json.answer);
    assert.ok(r.json.repair.nodes.length >= 2 && r.json.repair.repair.length >= 1);
  });
  await t('only today’s question (or yesterday’s) can be marked, so the endpoint is no memo oracle', async () => {
    // Use the real clock, as the server does: DAY0 is a fixed day and drifts away from today.
    const now = Date.now();
    const yesterday = potd.pickFor(db, COURSE, potd.sastDay(now - 86400000));
    const older = [2, 3, 4].map(k => potd.pickFor(db, COURSE, potd.sastDay(now - k * 86400000)))
      .find(p => p.id !== today.id && p.id !== yesterday.id);
    assert.ok(older, 'a part from before yesterday that is not live');
    const r = await call('POST', '/api/potd/check', { course: COURSE, id: older.id, answer: '1' });
    assert.equal(r.status, 404);
    assert.ok(!JSON.stringify(r.json).includes('solution'));
    const y = yesterday;
    assert.equal((await call('POST', '/api/potd/check', { course: COURSE, id: y.id, answer: '1' })).status, 200);
  });
  await t('input is validated: shape, length, characters, course, size', async () => {
    const post = (b, raw) => call('POST', '/api/potd/check', b, raw);
    assert.equal((await post({ course: COURSE, id: today.id })).status, 400);
    assert.equal((await post({ course: COURSE, id: today.id, answer: 12 })).status, 400);
    assert.equal((await post({ course: COURSE, id: today.id, answer: '   ' })).status, 400);
    assert.equal((await post({ course: COURSE, id: today.id, answer: '9'.repeat(121) })).status, 400);
    assert.equal((await post({ course: COURSE, id: today.id, answer: '1\u0000' })).status, 400);
    assert.equal((await post({ course: COURSE, id: "x'; DROP TABLE users;--", answer: '1' })).status, 400);
    assert.equal((await post({ course: COURSE, id: ['a'], answer: '1' })).status, 400);
    assert.equal((await post({ course: 'nope', id: today.id, answer: '1' })).status, 404);
    assert.equal((await post(undefined, '[1,2]')).status, 400);
    assert.equal((await post(undefined, '{not json')).status, 400);
    // An oversized body is refused outright: a 413, or the connection is cut (the server destroys the request).
    const big = await post({ course: COURSE, id: today.id, answer: '1', pad: 'x'.repeat(5000) }).then(r => r.status, () => 'cut');
    assert.ok(big === 413 || big === 'cut', 'oversized body: ' + big);
    assert.equal((await post({ course: COURSE, id: today.id, answer: correctFor(today.id) })).status, 200, 'and the server carries on');
    assert.equal((await post({ course: COURSE, id: today.id, answer: '((((' })).status, 422);
  });
  await t('nothing is written: no account, no attempt, no personal data is stored', async () => {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '%fts%'").all().map(r => r.name);
    const counts = () => Object.fromEntries(tables.map(n => [n, db.prepare(`SELECT COUNT(*) c FROM "${n}"`).get().c]));
    const before = counts();
    await call('GET', '/api/potd?course=' + COURSE);
    await call('POST', '/api/potd/check', { course: COURSE, id: today.id, answer: '987654.321' });
    await call('POST', '/api/potd/check', { course: COURSE, id: today.id, answer: correctFor(today.id) });
    assert.deepEqual(counts(), before);
  });

  /* ---------- the repair path ---------- */
  const ancestors = (byId, ids) => { const out = new Set(ids), st = [...ids]; while (st.length) for (const p of ((byId.get(st.pop()) || {}).pre || [])) if (byId.has(p) && !out.has(p)) { out.add(p); st.push(p); } return out; };
  const topics = catalog.learner(db, COURSE).topics, byId = new Map(topics.map(x => [x.id, x]));
  await t('the repair path holds the tagged topics and exactly their prerequisite ancestors, foundations first', () => {
    for (const p of pool) {
      const r = potd.repairPath(db, p.id, COURSE);
      if (!r) continue;
      const need = quiz.requiredTopics(db, p.id, new Set(byId.keys()));
      const tagged = [...new Set([...need.own, ...need.extra])].filter(id => byId.has(id));
      const want = ancestors(byId, tagged), got = new Set(r.nodes.map(n => n.id));
      assert.deepEqual([...got].sort(), [...want].sort(), p.id + ' is the tagged topics plus their ancestors only');
      assert.ok(r.total < r.courseTopics, p.id + ' is a subgraph, not the whole map');
      const pos = new Map(r.nodes.map((n, i) => [n.id, i]));
      for (const n of r.nodes) {
        assert.deepEqual(n.pre.slice().sort(), (byId.get(n.id).pre || []).filter(x => got.has(x)).sort(), p.id + ' edges stay inside the subgraph');
        for (const x of n.pre) assert.ok(pos.get(x) < pos.get(n.id), p.id + ': a prerequisite comes before what needs it');
      }
      assert.equal(r.primary, tagged[0]);
      assert.ok(r.repair.includes(r.primary) && r.repair.length <= 2);
      if (r.nearest) assert.ok((byId.get(r.primary).pre || []).includes(r.nearest), p.id + ': the nearest is a direct prerequisite of the question’s topic');
      assert.equal(r.nodes.filter(n => n.repair).length, r.repair.length);
      assert.deepEqual(r.nodes.filter(n => n.repair).map(n => n.id), r.repair);
      assert.deepEqual(r.nodes.filter(n => n.repair).map(n => n.step), r.repair.map((_, i) => i + 1));
    }
  });
  await t('the repair marks are deterministic', () => {
    for (const p of pool.slice(0, 40)) assert.deepEqual(potd.repairPath(db, p.id, COURSE), potd.repairPath(db, p.id, COURSE));
  });

  /* ---------- no model, anywhere ---------- */
  await t('the potd module loads no tutor or LLM code, even transitively (fresh process)', () => {
    const out = execFileSync(process.execPath, ['--no-warnings=ExperimentalWarning', '-e',
      "require('./potd.js'); console.log(JSON.stringify(Object.keys(require.cache).map(f => require('path').basename(f))))"],
      { cwd: ROOT, env: { ...process.env, DATA_DIR: process.env.DATA_DIR }, encoding: 'utf8' });
    const loaded = JSON.parse(out.trim().split('\n').pop());
    for (const bad of ['ai.js', 'tutor-context.js', 'ai-log.js', 'skills-review.js', 'email.js']) assert.ok(!loaded.includes(bad), bad + ' must not be loaded by potd.js');
    assert.ok(loaded.includes('potd.js') && loaded.includes('keys.js'));
  });
  await t('potd.js requires only the question-bank readers, and its routes never mention the tutor', () => {
    const src = fs.readFileSync(path.join(ROOT, 'potd.js'), 'utf8');
    const reqs = [...src.matchAll(/require\('([^']+)'\)/g)].map(m => m[1]).sort();
    assert.deepEqual(reqs, ['./catalog.js', './coverage.js', './keys.js', './nsc.js', './prereq-tags.js', './public/core.js', './quiz.js', 'node:crypto']);
    assert.ok(!/\b(fetch|XMLHttpRequest|https?:\/\/|tutor|complete\()/i.test(src.replace(/^\/\/.*$/gm, '')), 'no network or tutor calls in potd.js');
    const keysSrc = fs.readFileSync(path.join(ROOT, 'keys.js'), 'utf8');
    assert.ok(!/^\s*(const|let|var)\s+\w+\s*=\s*require\('\.\/ai\.js'\)/m.test(keysSrc), 'keys.js must load ai.js lazily');
    const srv = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
    const a = srv.indexOf("route === 'GET /api/potd'"), b = srv.indexOf("route === 'GET /api/auth/config'");
    assert.ok(a > 0 && b > a);
    assert.ok(!/\b(ai|tutor|llm)\b/i.test(srv.slice(a, b)), 'the potd routes must not touch ai or tutor code');
  });
  await t('the whole flow runs with the network and the tutor stubbed to fail', async () => {
    const ai = require('../ai.js'), tutorCtx = require('../tutor-context.js');
    const realFetch = globalThis.fetch, saved = {};
    let touched = 0;
    for (const m of Object.keys(ai)) if (typeof ai[m] === 'function') { saved[m] = ai[m]; ai[m] = () => { touched++; throw new Error('LLM touched: ' + m); }; }
    const savedT = {};
    for (const m of Object.keys(tutorCtx)) if (typeof tutorCtx[m] === 'function') { savedT[m] = tutorCtx[m]; tutorCtx[m] = () => { touched++; throw new Error('tutor touched: ' + m); }; }
    globalThis.fetch = () => { touched++; throw new Error('network touched'); };
    try {
      const p = potd.today(db, COURSE);
      assert.equal(potd.checkAnswer(db, { id: p.id, answer: correctFor(p.id) }, COURSE).correct, true);
      assert.equal(potd.checkAnswer(db, { id: p.id, answer: '987654.321' }, COURSE).correct, false);
    } finally { globalThis.fetch = realFetch; Object.assign(ai, saved); Object.assign(tutorCtx, savedT); }
    assert.equal(touched, 0);
  });

  /* ---------- the browser side ---------- */
  await t('one attempt a day per browser: it is kept, shown again, and gone the next day', () => {
    const st = fakeStorage();
    assert.equal(Potd.readAttempt(st, '2026-12-06', COURSE), null);
    const wrong = { correct: false, answer: '$b=-\\dfrac{5}{2}$', solution: { lines: [] }, repair: { primary: 'reduction', repair: ['special-angles', 'reduction'], nodes: [] } };
    const rec = Potd.saveAttempt(st, '2026-12-06', COURSE, { id: today.id, label: today.label }, '7/3', wrong);
    assert.equal(rec.correct, false);
    const back = Potd.readAttempt(st, '2026-12-06', COURSE);
    assert.equal(back.answer, '7/3');
    assert.equal(back.id, today.id);
    assert.equal(back.repair.primary, 'reduction');
    assert.equal(Potd.readAttempt(st, '2026-12-07', COURSE), null);
    assert.equal(Potd.readAttempt(st, '2026-12-06', 'other'), null);
    st.setItem(Potd.ATTEMPT_KEY, '{broken'); assert.equal(Potd.readAttempt(st, '2026-12-06', COURSE), null);
    const ok = Potd.saveAttempt(fakeStorage(), '2026-12-06', COURSE, { id: today.id, label: 'x' }, 'y'.repeat(500), { correct: true, solution: { lines: [1] } });
    assert.equal(ok.answer.length, 120);
    assert.equal(ok.solution, null, 'a correct answer stores no memo');
  });
  await t('a wrong answer’s path is handed to the account once, and only if fresh and well-formed', () => {
    const st = fakeStorage(), repair = { primary: 'reduction', repair: ['special-angles', 'reduction'] };
    const note = Potd.makeHandoff(COURSE, repair, 1000);
    assert.deepEqual(note, { v: 1, course: COURSE, topic: 'reduction', repair: ['special-angles', 'reduction'], at: 1000 });
    assert.equal(Potd.makeHandoff(COURSE, null), null);
    Potd.saveHandoff(st, note);
    assert.deepEqual(Potd.takeHandoff(st, 2000), note);
    assert.equal(Potd.takeHandoff(st, 2000), null, 'it is used once');
    Potd.saveHandoff(st, note);
    assert.equal(Potd.takeHandoff(st, 1000 + 8 * 86400000), null, 'older than a week is dropped');
    assert.equal(st.getItem(Potd.HANDOFF_KEY), null, 'and cleared');
    Potd.saveHandoff(st, { ...note, topic: '<img onerror=x>' });
    assert.equal(Potd.takeHandoff(st, 2000), null);
    st.setItem(Potd.HANDOFF_KEY, 'nope'); assert.equal(Potd.takeHandoff(st, 2000), null);
  });
  await t('carry-over: a path the question’s own topic starts is a real goal on the real graph', () => {
    const MemoryMap = require('../public/memory-map.js');
    const r = potd.repairPath(db, today.id, COURSE), note = Potd.makeHandoff(COURSE, r);
    assert.ok(byId.has(note.topic));
    const data = MemoryMap.setGoalTopic({}, COURSE, note.topic);
    assert.equal((data.goals || data.goal || {})[COURSE] || data[COURSE], note.topic, JSON.stringify(data));
  });
  await t('the small map shows only the path, with a repair highlight, and nothing overlaps (every pool part, phone to desktop)', () => {
    const { NW, NH } = Potd.MAP;
    const textW = (s, em) => s.length * em;
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const p of pool) {
      const r = potd.repairPath(db, p.id, COURSE); if (!r) continue;
      const svg = Potd.mapSVG(r, 320);
      assert.equal((svg.match(/class="node repair/g) || []).length, r.repair.length, p.id);
      assert.equal((svg.match(/<g class="node/g) || []).length, r.nodes.length, p.id + ' draws every path node and no others');
      for (const w of [290, 330, 720]) {
        const L = Potd.layout(r.nodes, w);
        assert.ok(L.W <= Math.max(w, NW + 2 * Potd.MAP.PAD), `${p.id}: width ${L.W} fits ${w}`);
        const boxes = L.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, w: NW, h: NH }));
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(!hit(boxes[i], boxes[j]), `${p.id}@${w}: nodes ${boxes[i].id}/${boxes[j].id} overlap`);
        const tags = [];
        for (const n of L.nodes) {
          assert.ok(n.lines.every(l => l.length <= 20) && n.lines.length <= 3, `${p.id}: label fits its box`);
          for (const tg of Potd.tagsOf(n)) { const tw = textW(tg.text, 6.2); tags.push({ n, x: tg.side === 'left' ? n.x + 2 : n.x + NW - 2 - tw, y: n.y - 15, w: tw, h: 11 }); }
        }
        for (let i = 0; i < tags.length; i++) {
          for (let j = i + 1; j < tags.length; j++) assert.ok(!hit(tags[i], tags[j]), `${p.id}@${w}: tags overlap`);
          for (const b of boxes) assert.ok(!hit(tags[i], b), `${p.id}@${w}: a tag sits on a node`);
          for (const e of L.edges) for (const [x, y] of e.pts) assert.ok(!(x > tags[i].x - 1 && x < tags[i].x + tags[i].w + 1 && y > tags[i].y && y < tags[i].y + tags[i].h), `${p.id}@${w}: an edge runs through a tag`);
        }
        for (const e of L.edges) for (const b of boxes) if (b.id !== e.from && b.id !== e.to) for (const [x, y] of e.pts) assert.ok(!(x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h), `${p.id}@${w}: an edge crosses node ${b.id}`);
      }
    }
  });
  await t('map labels are plain words (no LaTeX) and the explanation names the repair topics', () => {
    assert.equal(Potd.plainName('Solving $\\frac{a}{b}$ {x}'), 'Solving a/b x');
    const r = potd.repairPath(db, today.id, COURSE), s = Potd.explain(r);
    for (const id of r.repair) assert.ok(s.includes(Potd.plainName(byId.get(id).name)), s);
  });

  /* ---------- rate limiting (last: it uses up this process's budget) ---------- */
  await t('a client that keeps asking is rate limited with 429 on both endpoints', async () => {
    let got429 = false;
    for (let i = 0; i < 80 && !got429; i++) got429 = (await call('POST', '/api/potd/check', { course: COURSE, id: today.id, answer: '1' })).status === 429;
    assert.ok(got429, 'check is limited');
    got429 = false;
    for (let i = 0; i < 320 && !got429; i++) got429 = (await call('GET', '/api/potd?course=' + COURSE)).status === 429;
    assert.ok(got429, 'GET is limited');
  });

  const failed = results.filter(row => row[0] === 'FAIL');
  for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
  console.log(`\npotd: ${results.length - failed.length} passed, ${failed.length} failed`);
  server.close();
  process.exit(failed.length ? 1 : 0);
});
