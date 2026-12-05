// Official November memos 2012–2025: schema, full leaf coverage, idempotent import,
// practice memos open quizzes behind prerequisites, 2022+ stays in the exam pool.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-memo-');
process.env.QUESTION_SEED_PER_SKILL = '1';
delete process.env.LLM_PROVIDER;
const { server, db } = require('../server.js');
const keys = require('../keys.js');
const quiz = require('../quiz.js');
const nsc = require('../nsc.js');
const catalog = require('../catalog.js');
const core = require('../public/core.js');

const MEMOS = path.join(__dirname, '..', 'data', 'nsc', 'memos');
const PAPERS = [];
for (let year = 2012; year <= 2025; year++) for (const p of [1, 2]) PAPERS.push(`${year}-nov-p${p}`);
const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}
const spec = id => JSON.parse(keys.keyRow(db, id).answer_json);

t('the memo schema accepts all 28 files and rejects a broken part', () => {
  for (const id of PAPERS) {
    const name = id + '.json';
    const memo = JSON.parse(fs.readFileSync(path.join(MEMOS, name), 'utf8'));
    assert.equal(keys.validateMemo(memo, name).paper_id, id);
    assert.equal(memo.parts.reduce((sum, part) => sum + part.marks, 0), 150, name);
  }
  const bad = JSON.parse(fs.readFileSync(path.join(MEMOS, '2025-nov-p1.json'), 'utf8'));
  bad.parts[0].steps = [];
  assert.throws(() => keys.validateMemo(bad, 'bad.json'), /steps/);
});

t('every leaf of all 28 papers has one memo key and each paper totals 150', () => {
  for (const paperId of PAPERS) {
    const leaves = db.prepare('SELECT id, marks FROM nsc_nodes WHERE paper_id = ? AND is_leaf = 1').all(paperId);
    assert.ok(leaves.length, paperId);
    assert.equal(leaves.reduce((sum, leaf) => sum + leaf.marks, 0), 150, paperId);
    for (const leaf of leaves) {
      const key = keys.keyRow(db, leaf.id);
      assert.ok(key, leaf.id);
      assert.equal(key.provenance, 'memo', leaf.id);
      assert.equal(db.prepare('SELECT memo_ref FROM nsc_nodes WHERE id = ?').get(leaf.id).memo_ref, leaf.id);
      const s = JSON.parse(key.answer_json);
      assert.equal(s.marks, leaf.marks, leaf.id);
      assert.ok(Array.isArray(s.steps) && s.steps.length, leaf.id);
      assert.ok(Array.isArray(s.alternatives), leaf.id);
      assert.ok(Array.isArray(s.memo_notes), leaf.id);
    }
    const keyed = db.prepare(`
      SELECT COALESCE(SUM(n.marks), 0) AS marks FROM nsc_nodes n
      JOIN nsc_answer_keys k ON k.node_id = n.id
      WHERE n.paper_id = ? AND k.provenance = 'memo'
    `).get(paperId).marks;
    assert.equal(keyed, 150, paperId);
  }
});

t('every scored key marks its own memo answer correct', () => {
  const rows = db.prepare(`SELECT node_id, answer_json FROM nsc_answer_keys WHERE provenance = 'memo'`).all();
  let scored = 0;
  for (const row of rows) {
    const s = JSON.parse(row.answer_json);
    if (!s.checkable || !core.FORMS[s.type]) continue;
    scored++;
    assert.equal(core.check(s, s.ans).ok, true, row.node_id);
  }
  assert.ok(scored > 200, 'only ' + scored + ' new-form keys');
});

t('memo answers in the new forms are scored', () => {
  assert.equal(spec('2025-nov-p1-5.3.2').type, 'region');
  assert.equal(keys.markNode(db, '2025-nov-p1-5.3.2', 'x < 1 or x > 5').ok, true);
  assert.equal(keys.markNode(db, '2025-nov-p1-5.3.2', 'x <= 1 or x > 5').ok, false);
  assert.equal(spec('2025-nov-p2-4.5').type, 'points');
  assert.equal(keys.markNode(db, '2025-nov-p2-4.5', '(-3; 0) and (-9; 0)').ok, true);
  assert.equal(spec('2020-nov-p2-6.3').type, 'trig');
  assert.equal(keys.markNode(db, '2020-nov-p2-6.3', 'x = 109,47 + k.360 or x = 250,53 + k.360, k ∈ Z').ok, true);
  assert.equal(keys.markNode(db, '2020-nov-p2-6.3', 'x = 109,47').ok, false);
  assert.equal(spec('2025-nov-p2-5.1.3').type, 'expr');
  assert.equal(keys.markNode(db, '2025-nov-p2-5.1.3', '1 - 2/(k^2+1)').ok, true);
  const before = { scored: 69, unscored: 34 };
  const now = db.prepare(`
    SELECT SUM(CASE WHEN json_extract(k.answer_json, '$.checkable') THEN 1 ELSE 0 END) AS scored, COUNT(*) AS n
    FROM nsc_answer_keys k JOIN nsc_nodes n ON n.id = k.node_id WHERE n.paper_id LIKE '2025-%' AND n.is_leaf = 1
  `).get();
  assert.equal(now.n, before.scored + before.unscored);
  assert.ok(now.scored >= 90, '2025 scored only ' + now.scored);
});

t('a sketch is stored but not auto-marked, and memo notes travel with the key', () => {
  const sketch = spec('2025-nov-p1-4.5');
  assert.equal(sketch.checkable, false);
  const marked = keys.markNode(db, '2025-nov-p1-4.5', 'a decreasing graph');
  assert.equal(marked.checkable, false);
  assert.equal(marked.ok, null);
  assert.match(marked.answer, /exponential/);
  const typo = spec('2016-nov-p2-4.4.2');
  assert.ok(typo.memo_notes.some(note => /printed/.test(note.text)));
  const alt = spec('2017-nov-p1-2.2.2');
  assert.ok(alt.memo_notes.some(note => /T_\{30\}=94/.test(note.text) && /alternative/.test(note.where)));
});

t('import is idempotent and a memo replaces llm_double and flagged keys', () => {
  const count = () => db.prepare(`SELECT COUNT(*) AS n, GROUP_CONCAT(answer_json) AS j FROM (SELECT answer_json FROM nsc_answer_keys WHERE provenance = 'memo' ORDER BY node_id)`).get();
  const before = count();
  const again = keys.importMemos(db, MEMOS);
  const after = count();
  assert.equal(after.n, before.n);
  assert.equal(after.j, before.j);
  assert.equal(again.keys, before.n);
  assert.equal(Object.keys(again.papers).length, 28);
  db.prepare(`UPDATE nsc_answer_keys SET provenance = 'flagged', answer_json = NULL WHERE node_id = '2021-nov-p1-1.1.3'`).run();
  db.prepare(`UPDATE nsc_answer_keys SET provenance = 'llm_double' WHERE node_id = '2025-nov-p1-2.2.1'`).run();
  keys.importMemos(db, MEMOS);
  assert.equal(keys.keyRow(db, '2021-nov-p1-1.1.3').provenance, 'memo');
  assert.equal(keys.keyRow(db, '2025-nov-p1-2.2.1').provenance, 'memo');
  assert.equal(keys.markNode(db, '2025-nov-p1-2.2.1', '32').ok, true);
});

function closure(topics) {
  const course = catalog.learner(db, 'gr12-caps');
  const pre = new Map(course.topics.map(topic => [topic.id, topic.pre]));
  const members = new Set(course.topics.map(topic => topic.id));
  const need = new Set(topics.filter(id => members.has(id)));
  const stack = [...need];
  while (stack.length) for (const p of pre.get(stack.pop()) || []) if (!need.has(p)) { need.add(p); stack.push(p); }
  return [...need];
}

t('a memo-keyed 2021 leaf enters a quiz only once its prerequisites are mastered', () => {
  const leafId = '2021-nov-p1-1.1.3';
  assert.equal(spec(leafId).type, 'region');
  const need = closure(nsc.topicsForNode(db, leafId));
  assert.ok(need.length >= 2, 'needs prerequisites');
  assert.ok(!quiz.eligibleLeaves(db, [], 'gr12-caps').some(leaf => leaf.id === leafId));
  const leaf = nsc.topicsForNode(db, leafId)[0];
  const missing = need.filter(id => id !== leaf).concat([]);
  assert.ok(!quiz.eligibleLeaves(db, need.filter(id => id !== missing[0]), 'gr12-caps').some(l => l.id === leafId));
  const open = quiz.eligibleLeaves(db, need, 'gr12-caps');
  const index = open.findIndex(l => l.id === leafId);
  assert.ok(index >= 0);
  assert.equal(open[index].form, 'region');
  const built = quiz.assembleQuiz(db, { mastered: need, choice: index, shuffle: false });
  const paper = (built.items || []).find(item => item.kind === 'paper') || { error: JSON.stringify(built).slice(0, 300) };
  assert.ok(!paper.error, paper.error);
  assert.equal(paper.id, leafId);
  assert.ok(paper.hint);
  assert.equal(keys.markNode(db, leafId, '-4 <= x <= -1').ok, true);
});

t('practice memos make 2012–2021 leaves quiz-servable; unscored memo parts are not served', () => {
  const all = db.prepare('SELECT id FROM topics').all().map(row => row.id);
  const open = quiz.eligibleLeaves(db, all, 'gr12-caps');
  // Only checked-and-covered parts are served (TOG-41); exam-coverage.test.js tracks the floor.
  assert.ok(open.length >= 100, 'only ' + open.length);
  for (const leaf of open) {
    assert.ok(leaf.year <= 2021, leaf.id);
    assert.equal(spec(leaf.id).checkable, true, leaf.id);
  }
  assert.ok(!open.some(leaf => leaf.id === '2021-nov-p2-2.1'), 'a scatter-plot sketch is not served in a quiz');
});

t('a geometry past-paper question in a quiz carries its statement and reason choices', () => {
  const all = db.prepare('SELECT id FROM topics').all().map(row => row.id);
  const open = quiz.eligibleLeaves(db, all, 'gr12-caps');
  const index = open.findIndex(leaf => {
    if (leaf.form !== 'geom') return false;
    const key = spec(leaf.id);
    return Array.isArray(key.chain) && key.chain.length > 1 && keys.markNode(db, leaf.id, [...key.chain].reverse()).ok === false;
  });
  assert.ok(index >= 0);
  const built = quiz.assembleQuiz(db, { mastered: all, choice: index, shuffle: false });
  const paper = built.items.find(item => item.kind === 'paper');
  assert.ok(paper.geom && paper.geom.statements.length && paper.geom.reasons.length, 'geometry choices');
  const key = spec(paper.id);
  assert.equal(keys.markNode(db, paper.id, key.chain).ok, true);
  assert.equal(keys.markNode(db, paper.id, [...key.chain].reverse()).ok, false);
  const plain = open.find(leaf => leaf.form === 'region');
  const other = quiz.assembleQuiz(db, { mastered: all, choice: open.indexOf(plain), shuffle: false }).items.find(item => item.kind === 'paper');
  assert.equal(other.geom, null);
});

t('2014 and 2015 typo notes and the derived 2015 P2 3.4 answer travel with the key', () => {
  const derived = spec('2015-nov-p2-3.4');
  assert.equal(derived.marks, 1);
  assert.match(derived.ansTex || derived.answer_md, /7\\sqrt\{2\}/);
  assert.ok(derived.memo_notes.some(note => /omit/.test(note.text) && /149/.test(note.text)));
  const typo2014p1 = spec('2014-nov-p1-3.1.3');
  assert.ok(typo2014p1.memo_notes.some(note => /T_\{32\}/.test(note.text) && /n=52/.test(note.text)));
  const typo2014p2 = spec('2014-nov-p2-3.4.1');
  assert.ok(typo2014p2.memo_notes.some(note => /m_\{\\mathrm\{MB\}\}/.test(note.text) && /-4\/3/.test(note.text)));
  const typo2015p1 = spec('2015-nov-p1-9.5');
  assert.ok(typo2015p1.memo_notes.some(note => /x\^2-x-6=0/.test(note.text)));
  const typo2015p2 = spec('2015-nov-p2-6.1');
  assert.ok(typo2015p2.memo_notes.some(note => /q=\\frac\{1\}\{2\}/.test(note.text) && /alternative/.test(note.where)));
  const mapped = db.prepare(`SELECT topic_id FROM bank_skill_map WHERE bank_code = 'fn.reflect-in-axes'`).get();
  assert.equal(mapped.topic_id, 'transform');
  assert.ok(db.prepare(`SELECT 1 AS ok FROM nsc_node_skills WHERE node_id = '2015-nov-p1-4.3' AND bank_code = 'fn.reflect-in-axes'`).get());
  assert.equal(db.prepare(`SELECT pool FROM nsc_papers WHERE id = '2014-nov-p1'`).get().pool, 'practice');
  assert.equal(db.prepare(`SELECT pool FROM nsc_papers WHERE id = '2015-nov-p2'`).get().pool, 'practice');
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_papers WHERE year IN (2012, 2013)`).get().n, 4);
  assert.equal(db.prepare(`SELECT pool FROM nsc_papers WHERE id = '2012-nov-p1'`).get().pool, 'practice');
  const angle = spec('2014-nov-p2-8.1.2');
  assert.notEqual(angle.type, 'geom');
  assert.equal(angle.checkable, true);
  assert.equal(keys.markNode(db, '2014-nov-p2-8.1.2', '42').ok, true);
  const length = spec('2015-nov-p2-11.2.2');
  assert.notEqual(length.type, 'geom');
  assert.equal(length.checkable, true);
  assert.equal(keys.markNode(db, '2015-nov-p2-11.2.2', '4,67').ok, true);
  const reasons = spec('2014-nov-p2-10.1');
  assert.notEqual(reasons.type, 'geom');
  assert.equal(reasons.checkable, false);
});


t('2012 typo notes and the split-mark notes travel with the key', () => {
  const typo = spec('2012-nov-p1-1.3.2');
  assert.ok(typo.memo_notes.some(note => /p<5\/2/.test(note.text) && /p<-5\/2/.test(note.text)));
  const split334 = spec('2012-nov-p1-3.3.4');
  assert.equal(split334.marks, 6);
  assert.ok(split334.memo_notes.some(note => /allocated 4 marks/.test(note.text) && /printed total/.test(note.text)));
  const split112 = spec('2012-nov-p1-11.2');
  assert.equal(split112.marks, 6);
  assert.ok(split112.memo_notes.some(note => /four ticks/.test(note.text) && /allocated 2 marks each/.test(note.text)));
  const split92 = spec('2012-nov-p2-9.2');
  assert.equal(split92.marks, 8);
  assert.ok(split92.memo_notes.some(note => /nine visible ticks/.test(note.text) && /combined into one mark/.test(note.text)));
  const typo2013 = spec('2013-nov-p1-4.3');
  assert.ok(typo2013.memo_notes.some(note => /-b\/\(2a\)/.test(note.text)));
  const typoTheta = spec('2013-nov-p2-9.1');
  assert.ok(typoTheta.memo_notes.some(note => /345/.test(note.text) && /195/.test(note.text)));
});

t('linear programming and transformation geometry are stored but flagged out of the syllabus', () => {
  const off = [
    '2012-nov-p1-11.1', '2012-nov-p1-11.2', '2012-nov-p1-11.3.1', '2012-nov-p1-11.3.2', '2012-nov-p1-11.3.3',
    '2013-nov-p1-11.1', '2013-nov-p1-11.2', '2013-nov-p1-11.3.1', '2013-nov-p1-11.3.2', '2013-nov-p1-11.4',
    '2012-nov-p2-6.10', '2012-nov-p2-7.1', '2012-nov-p2-7.2', '2012-nov-p2-7.3', '2012-nov-p2-7.4',
    '2012-nov-p2-7.5.1', '2012-nov-p2-7.5.2', '2012-nov-p2-7.5.3', '2012-nov-p2-13.1', '2012-nov-p2-13.2',
    '2013-nov-p2-7.1', '2013-nov-p2-7.2', '2013-nov-p2-7.3', '2013-nov-p2-8.1', '2013-nov-p2-8.2',
    '2013-nov-p2-8.3.1', '2013-nov-p2-8.3.2', '2013-nov-p2-8.4', '2013-nov-p2-9.1', '2013-nov-p2-9.2',
  ];
  for (const id of off) {
    const row = db.prepare('SELECT is_leaf, on_syllabus FROM nsc_nodes WHERE id = ?').get(id);
    assert.ok(row, id);
    assert.equal(row.is_leaf, 1, id);
    assert.equal(row.on_syllabus, 0, id);
  }
  assert.equal(db.prepare("SELECT on_syllabus FROM nsc_nodes WHERE id = '2012-nov-p2-6.1'").get().on_syllabus, 1);
  assert.ok(db.prepare("SELECT 1 AS ok FROM nsc_node_skills WHERE node_id = '2012-nov-p1-11.2' AND bank_code = 'fn.linear-programming'").get());
  assert.ok(db.prepare("SELECT 1 AS ok FROM nsc_node_skills WHERE node_id = '2012-nov-p2-7.1' AND bank_code = 'ageo.transformation-geometry'").get());
  assert.equal(db.prepare("SELECT topic_id FROM bank_skill_map WHERE bank_code = 'fn.linear-programming'").get(), undefined);
  assert.equal(db.prepare("SELECT topic_id FROM bank_skill_map WHERE bank_code = 'ageo.transformation-geometry'").get(), undefined);
  const mastered = db.prepare('SELECT id FROM topics').all().map(row => row.id);
  const open = quiz.eligibleLeaves(db, mastered, 'gr12-caps');
  const leaked = open.filter(leaf => off.includes(leaf.id)).map(leaf => leaf.id);
  assert.deepEqual(leaked, []);
  assert.ok(open.some(leaf => leaf.id.startsWith('2012-nov-p1-4.')), 'on-syllabus 2012 leaves still enter quizzes');
  // 2012 and 2013 Paper 2 have no Euclidean geometry riders. 2012 P2 fig-11 is a
  // parallelogram drawn for the area-rule trig question, and 2012 P2 6.1 only uses
  // tangent ⊥ radius as a reason in an analytic-geometry figure.
  const eucLeaves = db.prepare(`
    SELECT n.id AS id FROM nsc_nodes n
    JOIN nsc_node_skills s ON s.node_id = n.id
    WHERE n.paper_id IN ('2012-nov-p2', '2013-nov-p2') AND n.is_leaf = 1 AND s.bank_code LIKE 'euc.%'
    ORDER BY n.id
  `).all().map(row => row.id);
  assert.deepEqual(eucLeaves, ['2012-nov-p2-6.1']);
  assert.equal(db.prepare("SELECT kind FROM nsc_figures WHERE id = '2012-nov-p2-fig-11'").get().kind, 'euclidean');
  assert.ok(db.prepare("SELECT 1 AS ok FROM nsc_node_skills WHERE node_id = '2012-nov-p2-11.1' AND bank_code = 'trig.area-rule'").get());
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM nsc_figures WHERE paper_id = '2013-nov-p2' AND kind = 'euclidean'").get().n, 0);
});

t('2022+ stays in the exam pool and out of quizzes', () => {
  const papers = db.prepare(`SELECT id, pool, year FROM nsc_papers WHERE year >= 2022 ORDER BY id`).all();
  assert.equal(papers.length, 8);
  assert.ok(papers.every(paper => paper.pool === 'exam'));
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_practice_leaves WHERE paper_id IN (SELECT id FROM nsc_papers WHERE year >= 2022)`).get().n, 0);
  const mastered = db.prepare('SELECT id FROM topics').all().map(row => row.id);
  const leaked = quiz.eligibleLeaves(db, mastered, 'gr12-caps').filter(leaf => leaf.year >= 2022);
  assert.deepEqual(leaked, []);
  for (let i = 0; i < 40; i++) {
    const built = quiz.assembleQuiz(db, { mastered, choice: i * 7 });
    assert.ok(built.items.filter(item => item.kind === 'paper').every(item => item.year <= 2021));
  }
  const exam = quiz.examPaper(db, '2025-nov-p1');
  assert.equal(exam.pool, 'exam');
  assert.equal(exam.questions.reduce((sum, question) => sum + question.marks, 0), 150);
  const sketch = exam.questions.find(question => question.id === '2025-nov-p1-4.5');
  assert.equal(sketch.checkable, false);
  assert.equal(sketch.servable, true);
  const region = exam.questions.find(question => question.id === '2025-nov-p1-5.3.2');
  assert.equal(region.form, 'region');
  assert.ok(region.hint);
  const marked = quiz.markExam(db, '2025-nov-p1', { '2025-nov-p1-1.1.1': '-5, 2', '2025-nov-p1-4.5': 'sketch', '2025-nov-p1-5.3.2': 'x<1 or x>5' });
  assert.equal(marked.find(item => item.id === '2025-nov-p1-1.1.1').ok, true);
  assert.equal(marked.find(item => item.id === '2025-nov-p1-5.3.2').ok, true);
  const drawn = marked.find(item => item.id === '2025-nov-p1-4.5');
  assert.equal(drawn.checkable, false);
  assert.match(drawn.answer, /exponential/);
});

const failed = results.filter(row => row[0] === 'FAIL');
for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
server.close();
process.exit(failed.length ? 1 : 0);
