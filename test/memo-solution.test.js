// Quiz results show a worked solution for past-paper questions, from the marking guideline's own working.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-memosol-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();
const { server, db } = require('../server.js');
const quiz = require('../quiz.js');
const nsc = require('../nsc.js');
const MS = require('../public/memo-solution.js');

const results = [];
function t(name, fn) { return Promise.resolve().then(fn).then(() => results.push(['ok', name]), e => results.push(['FAIL', name, e.message])); }

const quizzable = db.prepare(`
  SELECT n.id FROM nsc_practice_leaves n
  JOIN nsc_papers p ON p.id = n.paper_id
  JOIN nsc_answer_keys k ON k.node_id = n.id
  WHERE p.pool = 'practice' AND p.year < ${nsc.EXAM_FROM_YEAR} AND COALESCE(n.on_syllabus, 1) != 0
    AND k.provenance IN ('memo', 'llm_double')
    AND COALESCE(json_extract(k.answer_json, '$.checkable'), 1) != 0
    AND COALESCE(json_extract(k.answer_json, '$.type'), '') != 'memo'
`).all().map(r => r.id);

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

(async () => {
  await t('every quiz-eligible past-paper part has a worked solution from its memo', () => {
    assert.ok(quizzable.length > 700, 'quizzable parts: ' + quizzable.length);
    const missing = quizzable.filter(id => { const s = quiz.paperSolution(db, id); return !s || !s.lines.length; });
    assert.deepEqual(missing, []);
  });

  await t('2015 P1 1.1.3 (2x^(-5/3) = 64) shows the memo working, other methods and the mark allocation', () => {
    const s = quiz.paperSolution(db, '2015-nov-p1-1.1.3');
    assert.equal(s.marks, 4);
    assert.equal(s.lines.length, 4);
    assert.match(s.lines[1], /x\^\{-\\frac\{5\}\{3\}\}=32/);
    assert.match(s.lines[3], /0,125/);
    assert.ok(s.alternatives.length >= 3);
    assert.equal(s.marking.length, 4);
    assert.equal(s.marking[0].text, 'dividing both sides by $2$');
  });

  await t('Nov 2022 and later never leave through the quiz solution', () => {
    const exam = db.prepare(`SELECT n.id FROM nsc_nodes n JOIN nsc_papers p ON p.id = n.paper_id WHERE p.year >= ${nsc.EXAM_FROM_YEAR} AND n.is_leaf = 1 LIMIT 5`).all();
    assert.ok(exam.length);
    for (const row of exam) assert.equal(quiz.paperSolution(db, row.id), null);
    assert.equal(quiz.paperSolution(db, 'nope'), null);
    assert.equal(quiz.paperSolution(db, ''), null);
  });

  await t('the renderer escapes everything and lays out steps, alternatives, marks and notes', () => {
    const html = MS.html({ marks: 2, lines: ['$x<0$ <img src=x onerror=1>', 'Any one of:\n- Median $=18,5$\n- $Q_1=14$'], alternatives: [{ label: 'OR', lines: ['$x=1$'] }], marking: [{ marks: 1, text: 'factors <b>' }], notes: [{ where: 'step 1', text: 'typo & fix' }] }, true);
    assert.match(html, /<details class="mswork" open><summary>Worked solution<\/summary><ol class="steps"><li>/);
    assert.ok(!/<img/.test(html) && /factors &lt;b&gt;/.test(html));
    assert.match(html, /\$x&lt;0\$ &lt;img/);
    assert.match(html, /Any one of:<ul><li>Median \$=18,5\$<\/li><li>\$Q_1=14\$<\/li><\/ul>/);
    assert.match(html, /Another method<\/summary><ol class="steps"><li>\$x=1\$/);
    assert.match(html, /Where the 2 marks go/);
    assert.match(html, /Memo note: step 1: typo &amp; fix/);
    assert.ok(!/ open>/.test(MS.html({ lines: ['a'] }, false)));
    assert.equal(MS.html(null, true), '');
    assert.equal(MS.html({ lines: [] }, true), '');
  });

  await t('the quiz results page renders it for papers, and the mark route sends it', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
    assert.match(html, /<script src="\/memo-solution.js"><\/script>/);
    assert.match(html, /it\.solution=r\.solution\|\|null/);
    assert.match(html, /\$\{paper\?MemoSolution\.html\(x\.solution,!x\.ok\)/);
  });

  server.listen(0, async () => {
    base = `http://127.0.0.1:${server.address().port}`;
    const user = client();
    await t('POST /api/quiz/mark returns the official answer and the solution; 2022+ gets none', async () => {
      assert.equal((await registerVerified(user, { email: 'memosol@example.com', name: 'Memo', password: 'long-password' }, sent)).status, 200);
      const r = await user('POST', '/api/quiz/mark', { nodeId: '2015-nov-p1-1.1.3', answer: '1' });
      assert.equal(r.status, 200);
      assert.equal(r.json.ok, false);
      assert.match(r.json.answer, /0,125/);
      assert.equal(r.json.solution.lines.length, 4);
      const ex = await user('POST', '/api/quiz/mark', { nodeId: '2025-nov-p2-2.1.1', answer: '70' });
      assert.equal(ex.status, 200);
      assert.equal(ex.json.solution, null);
    });
    const failed = results.filter(row => row[0] === 'FAIL');
    for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
    console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
    server.close();
    process.exit(failed.length ? 1 : 0);
  });
})();
