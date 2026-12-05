// Quiz assembly must include a gated pre-2022 past-paper question, never a 2022+ paper.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-quiz-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();
const { server, db } = require('../server.js');
const quiz = require('../quiz.js');
const coverage = require('../coverage.js');
const nsc = require('../nsc.js');
const catalog = require('../catalog.js');
const keys = require('../keys.js');

keys.init(db);
const stamp = db.prepare(`
  INSERT OR REPLACE INTO nsc_answer_keys
    (node_id, provenance, answer_json, steps_json, solver_a, solver_b, updated_at)
  VALUES (?, 'llm_double', ?, '[]', NULL, NULL, ?)
`);
const stampedAt = Date.now();
for (const leaf of nsc.practiceLeaves(db)) {
  stamp.run(leaf.id, JSON.stringify({ type: 'text', ans: '0', ansTex: '0', steps: ['test key'] }), stampedAt);
}

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}

const capsIds = catalog.learner(db, 'gr12-caps').topics.map(topic => topic.id);

t('a past-paper question is locked until its topics and prerequisites are mastered', () => {
  // 2013 P1 Q4.2: x-intercepts of a parabola, checked and covered by func-eval + quad-factor.
  const blocked = quiz.eligibleLeaves(db, ['quad-factor', 'factoring', 'poly-mult'], 'gr12-caps');
  assert.ok(!blocked.some(leaf => leaf.id === '2013-nov-p1-4.2'));
  const open = quiz.eligibleLeaves(db, ['quad-factor', 'factoring', 'poly-mult', 'func-eval'], 'gr12-caps');
  assert.ok(open.some(leaf => leaf.id === '2013-nov-p1-4.2'));
  const none = quiz.assembleQuiz(db, { mastered: ['quad-factor'], courseId: 'gr12-caps', shuffle: false });
  assert.equal(none.ok, true, 'the quiz still runs on generated questions');
  assert.equal(none.paper, false);
  assert.equal(none.reason, 'no-eligible-past-paper');
  assert.ok(!none.items.some(item => item.kind === 'paper'));
  assert.ok(none.items.length >= 1);
  const empty = quiz.assembleQuiz(db, { mastered: [], courseId: 'gr12-caps' });
  assert.equal(empty.ok, false);
});

const preOf = new Map(catalog.learner(db, 'gr12-caps').topics.map(topic => [topic.id, topic.pre]));
function closure(ids) {
  const need = new Set(ids);
  const stack = [...need];
  while (stack.length) for (const p of preOf.get(stack.pop()) || []) if (!need.has(p)) { need.add(p); stack.push(p); }
  return [...need];
}
const open = (mastered, opts) => new Set(quiz.eligibleLeaves(db, mastered, 'gr12-caps', opts).map(leaf => leaf.id));

t('a part on a shared diagram waits for every topic its sibling parts use', () => {
  // 2016 P2 9.1.2 asks only for a parallel-lines reason, but the diagram is a tangent
  // and cyclic-quad rider; its siblings use the tan-chord theorem and cyclic quads.
  const id = '2016-nov-p2-9.1.2';
  const need = quiz.requiredTopics(db, id);
  assert.deepEqual(need.own, ['euc-revision']);
  assert.ok(need.context.includes('euc-tan-chord') && need.context.includes('euc-cyclic'), need.context.join(','));
  assert.ok(!open(closure(['euc-revision'])).has(id));
  assert.ok(!open(closure(['euc-revision', 'euc-tan-chord'])).has(id), 'one diagram topic is not enough');
  assert.ok(open(closure(need.all)).has(id));
});

t('a proportionality diagram part waits for proportionality and similar triangles', () => {
  const id = '2016-nov-p2-10.2.1';
  assert.ok(!open(closure(['euc-revision'])).has(id));
  assert.ok(open(closure(['euc-revision', 'euc-proportion', 'euc-similar'])).has(id));
});

t('memo extras: a part needs the topic its memo method uses even when the tags miss it', () => {
  assert.ok(quiz.requiredTopics(db, '2019-nov-p2-8.1.3').all.includes('euc-cyclic'));
  assert.ok(!open(closure(['exp-int'])).has('2015-nov-p1-1.1.3'), 'x^(-5/3) needs rational exponents');
  // TOG-41: evaluating rational exponents is not solving with them; the equation lesson must come first.
  assert.ok(!open(closure(['exp-int', 'exp-rat'])).has('2015-nov-p1-1.1.3'), 'solving 2x^(-5/3)=64 needs exp-rat-eq');
  assert.ok(open(closure(['exp-rat-eq'])).has('2015-nov-p1-1.1.3'));
  assert.ok(!open(capsIds).has('2018-nov-p1-1.3'), 'no knowledge point teaches it yet, so it is held back');
});

t('stand-alone parts under "Solve for x:" do not inherit their siblings\' topics', () => {
  assert.equal(quiz.contextRoot(db, '2014-nov-p1-1.1.3'), null);
  assert.ok(open(closure(['exp-solve'])).has('2014-nov-p1-1.1.3'));
});

t('Kaelo\'s progress: no Euclidean rider parts open on triangles revision alone', () => {
  const mastered = ['exp-int', 'exp-rat', 'euc-revision', 'radicals'];
  const ids = [...open(mastered)];
  for (const id of ['2016-nov-p2-9.1.2', '2016-nov-p2-10.2.1', '2018-nov-p2-8.2.1', '2019-nov-p2-8.1.3', '2015-nov-p2-3.3']) {
    assert.ok(!ids.includes(id), id + ' should wait');
  }
  for (const id of ids) {
    const need = closure(quiz.requiredTopics(db, id).all);
    assert.ok(need.every(topic => mastered.includes(topic)), id + ' needs ' + need.join(','));
  }
});

t('with levels, a raw paper part waits until its topics have passed two reviews', () => {
  const mastered = closure(['exp-solve']);
  const levels = Object.fromEntries(mastered.map(id => [id, 1]));
  assert.ok(open(mastered).has('2014-nov-p1-1.1.3'));
  assert.ok(!open(mastered, { levels }).has('2014-nov-p1-1.1.3'));
  assert.equal(quiz.PAPER_MIN_LEVEL, 3, 'mastered (1) plus two passed reviews');
  levels['exp-solve'] = 2;
  assert.ok(!open(mastered, { levels }).has('2014-nov-p1-1.1.3'), 'one review is not enough');
  levels['exp-solve'] = 3;
  assert.ok(open(mastered, { levels }).has('2014-nov-p1-1.1.3'));
  const built = quiz.assembleQuiz(db, { mastered, levels: Object.fromEntries(mastered.map(id => [id, 1])), courseId: 'gr12-caps' });
  assert.equal(built.ok, true);
  assert.equal(built.paper, false);
});

t('quiz geometry: Save and continue with no step added submits the picked step, not an empty answer', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const save = html.slice(html.indexOf("$('#paperSave').onclick"), html.indexOf("$('#paperSave').onclick") + 400);
  assert.match(save, /if\(it\.geom&&!chain\.length\)\{chain\.push\(\{statement:\$\('#paperStmt'\)\.value,reason:\$\('#paperReason'\)\.value\}\)/);
  // The picked pair is then marked like any added step.
  const leaf = quiz.eligibleLeaves(db, capsIds, 'gr12-caps').find(l => l.form === 'geom');
  if (leaf) {
    const key = JSON.parse(db.prepare('SELECT answer_json FROM nsc_answer_keys WHERE node_id = ?').get(leaf.id).answer_json);
    if (key.chain && key.chain.length === 1) assert.equal(keys.markNode(db, leaf.id, [key.chain[0]]).ok, true);
  }
});

t('every quiz-eligible part has all its needed topics mastered (whole bank)', () => {
  const sample = [['exp-int', 'exp-rat', 'radicals'], ['euc-revision', 'euc-proportion'], capsIds.slice(0, 20)];
  for (const mastered of sample) {
    const have = new Set(mastered);
    for (const leaf of quiz.eligibleLeaves(db, mastered, 'gr12-caps')) {
      const missing = closure(quiz.requiredTopics(db, leaf.id).all).filter(id => !have.has(id) && preOf.has(id));
      assert.deepEqual(missing, [], leaf.id);
    }
  }
});

t('a question tagged with two topics waits for both', () => {
  const leaves = nsc.practiceLeaves(db);
  let multi = null;
  for (const leaf of leaves) {
    if (coverage.isHeld(leaf.id)) continue;
    const topics = coverage.coversFor(db, leaf.id);
    if (new Set(topics).size >= 2) { multi = { id: leaf.id, topics }; break; }
  }
  assert.ok(multi, 'expected a practice leaf tagged with two topics');
  const one = quiz.eligibleLeaves(db, [multi.topics[0]], 'gr12-caps');
  assert.ok(!one.some(leaf => leaf.id === multi.id));
  const both = quiz.eligibleLeaves(db, capsIds, 'gr12-caps');
  assert.ok(both.some(leaf => leaf.id === multi.id));
});

t('every quiz includes a practice-pool paper and never a 2022+ paper', () => {
  const built = quiz.assembleQuiz(db, { mastered: capsIds, courseId: 'gr12-caps', shuffle: false, choice: 0 });
  assert.equal(built.ok, true);
  const papers = built.items.filter(item => item.kind === 'paper');
  assert.ok(papers.length >= 1);
  for (const item of papers) {
    assert.ok(item.year < 2022, item.id);
    assert.equal(db.prepare('SELECT pool FROM nsc_papers WHERE id = ?').get(item.paperId).pool, 'practice');
    assert.equal(db.prepare('SELECT id FROM nsc_exam_papers WHERE id = ?').get(item.paperId), undefined);
  }
  const years = db.prepare(`
    SELECT DISTINCT year FROM nsc_papers WHERE id IN (${papers.map(() => '?').join(',')})
  `).all(...papers.map(item => item.paperId));
  assert.ok(years.every(row => row.year < 2022));
});

t('eligible leaves are read from the practice view', () => {
  const sql = quiz.eligibleLeaves.toString();
  assert.match(sql, /nsc_practice_leaves/);
  assert.match(sql, /llm_double/);
  assert.match(sql, /memo/);
  const leaked = quiz.eligibleLeaves(db, capsIds, 'gr12-caps').filter(leaf => leaf.year >= 2022);
  assert.equal(leaked.length, 0);
});

t('exams are the 2022+ papers and practice papers are not exams', () => {
  const exams = quiz.listExams(db);
  assert.equal(exams.length, 8);
  assert.ok(exams.every(paper => paper.year >= 2022 && paper.pool === 'exam'));
  assert.equal(quiz.examPaper(db, '2016-nov-p1'), null);
  const paper = quiz.examPaper(db, '2022-nov-p1');
  assert.ok(paper);
  assert.equal(paper.pool, 'exam');
  assert.equal(paper.year, 2022);
  const marks = paper.questions.reduce((sum, q) => sum + q.marks, 0);
  assert.equal(marks, 150);
  assert.ok(paper.questions.every(q => typeof q.html === 'string' && q.group));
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
  await http('quiz and exams require sign-in', async () => {
    assert.equal((await anon('POST', '/api/quiz', { mastered: capsIds, courseId: 'gr12-caps' })).status, 401);
    assert.equal((await anon('GET', '/api/exams')).status, 401);
  });
  await http('signed-in quiz refuses 2022 papers and exam route serves them', async () => {
    assert.equal((await registerVerified(user, { email: 'quiz@example.com', name: 'Quiz', password: 'long-password' }, sent)).status, 200);
    const built = await user('POST', '/api/quiz', { mastered: capsIds, courseId: 'gr12-caps', shuffle: false, choice: 0 });
    assert.equal(built.status, 200);
    assert.equal(built.json.ok, true);
    const papers = built.json.items.filter(item => item.kind === 'paper');
    assert.ok(papers.length >= 1);
    assert.ok(papers.every(item => item.year < 2022));
    const exams = await user('GET', '/api/exams');
    assert.equal(exams.status, 200);
    assert.ok(exams.json.exams.every(paper => paper.year >= 2022));
    assert.equal((await user('GET', '/api/exams/2016-nov-p1')).status, 404);
    const one = await user('GET', '/api/exams/2024-nov-p2');
    assert.equal(one.status, 200);
    assert.equal(one.json.exam.year, 2024);
    assert.equal(one.json.exam.questions.reduce((sum, q) => sum + q.marks, 0), 150);
  });
  await http('finishing an exam posts to its mark route and gets every part back', async () => {
    const marked = await user('POST', '/api/exams/2025-nov-p2/mark', { answers: { '2025-nov-p2-2.1.1': '70', '2025-nov-p2-2.1.2': '28', '2025-nov-p2-5.1.3': '1 - 2/(k^2+1)' } });
    assert.equal(marked.status, 200);
    const byId = Object.fromEntries(marked.json.results.map(item => [item.id, item]));
    assert.equal(byId['2025-nov-p2-2.1.1'].ok, true);
    assert.equal(byId['2025-nov-p2-2.1.2'].ok, false);
    assert.equal(byId['2025-nov-p2-5.1.3'].ok, true);
    assert.equal(byId['2025-nov-p2-6.1'].checkable, false);
    assert.ok(byId['2025-nov-p2-6.1'].answer);
    assert.equal((await user('POST', '/api/exams/2016-nov-p1/mark', { answers: {} })).status, 404);
  });
  const failed = results.filter(row => row[0] === 'FAIL');
  for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  server.close();
  process.exit(failed.length ? 1 : 0);
});
