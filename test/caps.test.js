// Master graph, CAPS course slice, and NSC import.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-caps-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();
const { server, db } = require('../server.js');
const catalog = require('../catalog.js');
const Mastery = require('../public/mastery.js');
const caps = require('../caps.js');
const nsc = require('../nsc.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}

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

t('the page footer carries no outside links on any course', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const foot = html.slice(html.indexOf('function renderFoot'), html.indexOf('function homeHTML'));
  assert.ok(foot.length > 0);
  assert.doesNotMatch(foot, /<a\s|lamar\.edu|openstax/i);
});

t('exp-int is one node shared by both courses', () => {
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM topics WHERE id = 'exp-int'`).get().n, 1);
  const courses = db.prepare(`SELECT course_id FROM course_topics WHERE topic_id = 'exp-int' ORDER BY course_id`).all().map(r => r.course_id);
  assert.deepEqual(courses, ['algebra', 'gr12-caps']);
});

t('CAPS slice has Unit 0 and units 1–10, and Unit 0 is required', () => {
  const course = catalog.learner(db, 'gr12-caps');
  assert.equal(course.course.id, 'gr12-caps');
  assert.equal(course.units.length, 11);
  assert.equal(course.units[0].id, 'c0');
  assert.equal(course.units[0].required, true);
  assert.equal(course.units.map(u => u.id).join(','), 'c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,c10');
  assert.ok(course.topics.filter(topic => topic.unit === 'c0').length >= 18);
  assert.equal(new Set(course.topics.map(topic => topic.id)).size, course.topics.length);
});

t('off-CAPS topics stay in algebra and are not CAPS prerequisites', () => {
  const algebra = catalog.learner(db, 'algebra');
  const course = catalog.learner(db, 'gr12-caps');
  const capsIds = new Set(course.topics.map(topic => topic.id));
  for (const id of caps.OFF_CAPS) {
    assert.ok(algebra.topics.some(topic => topic.id === id), id);
    assert.ok(!capsIds.has(id), id);
  }
  for (const topic of course.topics) {
    for (const pre of topic.pre) assert.ok(!caps.OFF_CAPS.includes(pre), `${topic.id} → ${pre}`);
  }
  assert.ok(!algebra.topics.some(topic => topic.id === 'seq-linear'));
  assert.ok(algebra.topics.some(topic => topic.id === 'special-angles'));
});

t('CAPS prerequisite projection has no cycles and only in-course targets', () => {
  const course = catalog.learner(db, 'gr12-caps');
  const ids = new Set(course.topics.map(topic => topic.id));
  const pre = new Map(course.topics.map(topic => [topic.id, topic.pre]));
  for (const [id, list] of pre) for (const p of list) assert.ok(ids.has(p), `${id} → ${p}`);
  const visiting = new Set(), done = new Set();
  const visit = id => {
    if (visiting.has(id)) throw new Error('cycle at ' + id);
    if (done.has(id)) return;
    visiting.add(id);
    for (const p of pre.get(id) || []) visit(p);
    visiting.delete(id);
    done.add(id);
  };
  for (const id of ids) visit(id);
  assert.ok(db.prepare('SELECT COUNT(*) AS n FROM topic_prereqs').get().n > 40);
});

function openTopics(course, progress) {
  const skill = id => Mastery.skillOf(progress, id);
  return course.topics.filter(topic => skill(topic.id).lv === 0 && (topic.pre || []).every(p => skill(p).lv > 0));
}
function ancestorSet(course, id) {
  const byId = new Map(course.topics.map(topic => [topic.id, topic]));
  const out = new Set();
  const walk = x => {
    for (const p of (byId.get(x) && byId.get(x).pre) || []) {
      if (!out.has(p)) { out.add(p); walk(p); }
    }
  };
  walk(id);
  return out;
}
function independentPair(ids, course) {
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j];
      if (!ancestorSet(course, a).has(b) && !ancestorSet(course, b).has(a)) return [a, b];
    }
  }
  return null;
}

t('a fresh learner has several independent topics open at once, not a single linear path', () => {
  const empty = Mastery.emptyProgress();
  for (const id of ['algebra', 'gr12-caps']) {
    const course = catalog.learner(db, id);
    const open = openTopics(course, empty);
    assert.ok(open.length > 1, `${id}: expected several starting topics, got ${open.map(t => t.id).join(',') || 'none'}`);
    const pair = independentPair(open.map(t => t.id), course);
    assert.ok(pair, `${id}: starting topics should include two independent branches, got ${open.map(t => t.id).join(',')}`);
    // TOC order is display only: a later root stays open even if earlier listed topics are still unmastered.
    const later = open.filter(t => t.id !== course.topics[0].id);
    assert.ok(later.length >= 1, `${id}: topics after the first in the TOC can still be open`);
  }

  const capsCourse = catalog.learner(db, 'gr12-caps');
  let progress = Mastery.writeSkill(empty, 'exp-int', { ...Mastery.skillOf(empty, 'exp-int'), lv: 1, due: 1 });
  const open = openTopics(capsCourse, progress).map(t => t.id);
  assert.ok(open.includes('exp-rat') || open.includes('growth-decay'), 'a child of the mastered root can open');
  assert.ok(open.includes('linear-eq') && open.includes('euc-revision'), 'independent algebra and geometry branches stay open together');
  const pair = independentPair(['linear-eq', 'euc-revision'], capsCourse);
  assert.ok(pair, 'linear-eq and euc-revision must not depend on each other');
});

t('every course lists topics in topological order of its projected prerequisites', () => {
  for (const row of catalog.courses(db)) {
    const course = catalog.learner(db, row.id);
    const pos = new Map(course.topics.map((topic, i) => [topic.id, i]));
    for (const topic of course.topics) {
      for (const pre of topic.pre) {
        assert.ok(pos.has(pre), `${row.id}: ${topic.id} lists ${pre}, which is not in the course`);
        assert.ok(pos.get(pre) < pos.get(topic.id), `${row.id}: ${topic.id} appears before prerequisite ${pre}`);
      }
    }
  }
});

t('CAPS Units 0, 1 and 3 follow the intended teaching order', () => {
  const course = catalog.learner(db, 'gr12-caps');
  const idsIn = unit => course.topics.filter(topic => topic.unit === unit).map(topic => topic.id);
  const c0 = idsIn('c0');
  assert.deepEqual(c0.slice(c0.indexOf('special-angles'), c0.indexOf('euc-revision') + 1), [
    'special-angles', 'right-tri', 'basic-identities', 'oblique', 'area-rule', 'euc-revision',
  ]);
  assert.deepEqual(idsIn('c1').slice(0, 4), ['quad-factor', 'complete-square', 'quad-formula', 'nature-of-roots']);
  assert.deepEqual(idsIn('c3'), [
    'basic-graphs', 'transform', 'vertex', 'hyperbola', 'exp-graph', 'log-eval', 'log-graph', 'inverse', 'cubic-graph', 'graph-ineq',
  ]);
});

t('re-seeding CAPS updates stored topic positions', () => {
  db.prepare(`UPDATE course_topics SET position = 99 WHERE course_id = 'gr12-caps' AND topic_id = 'transform'`).run();
  caps.seed(db);
  const ids = catalog.learner(db, 'gr12-caps').topics.filter(topic => topic.unit === 'c3').map(topic => topic.id);
  assert.deepEqual(ids, [
    'basic-graphs', 'transform', 'vertex', 'hyperbola', 'exp-graph', 'log-eval', 'log-graph', 'inverse', 'cubic-graph', 'graph-ineq',
  ]);
});

t('default catalog is still the algebra course', () => {
  const course = catalog.learner(db);
  assert.equal(course.course.id, 'algebra');
  assert.ok(course.units.some(unit => unit.id === 'A'));
  assert.ok(course.topics.some(topic => topic.id === 'exp-int' && topic.unit === 'A'));
  assert.ok(!course.units.some(unit => unit.id === 'c0'));
});

function masterAncestors(progress, topicId, course, except) {
  const skip = except || new Set();
  const byId = new Map(course.topics.map(topic => [topic.id, topic]));
  const walk = id => {
    if (skip.has(id)) return;
    const topic = byId.get(id);
    if (topic) for (const pre of topic.pre || []) walk(pre);
    const cur = Mastery.skillOf(progress, id);
    if (cur.lv <= 0) progress = Mastery.writeSkill(progress, id, { a: 6, c: 6, s: 0, lv: 1, due: 1 });
  };
  walk(topicId);
  return progress;
}

t('Inverse mastered without Composition is held in Algebra & Trig but mastered in CAPS', () => {
  const algebra = catalog.learner(db, 'algebra');
  const capsCourse = catalog.learner(db, 'gr12-caps');
  const invAlg = algebra.topics.find(topic => topic.id === 'inverse');
  const invCaps = capsCourse.topics.find(topic => topic.id === 'inverse');
  assert.ok(invAlg && invAlg.pre.includes('composition'));
  assert.ok(invCaps && !invCaps.pre.includes('composition'));

  let p = Mastery.emptyProgress();
  p = masterAncestors(p, 'func-eval', algebra);
  p = masterAncestors(p, 'literal', algebra);
  p = Mastery.writeSkill(p, 'inverse', { a: 6, c: 6, s: 0, lv: 1, due: 1 });

  assert.equal(Mastery.skillOf(p, 'inverse').lv, 1);
  assert.equal(Mastery.skillOf(p, 'composition').lv, 0);
  assert.equal(Mastery.isCourseMastered(p, 'inverse', algebra), false);
  assert.deepEqual(Mastery.missingCoursePrereqs(p, 'inverse', algebra), ['composition']);
  assert.ok(!Mastery.courseMasteredIds(p, algebra).includes('inverse'));
  assert.equal(Mastery.isCourseMastered(p, 'inverse', capsCourse), true);
  assert.ok(Mastery.courseMasteredIds(p, capsCourse).includes('inverse'));

  const composition = algebra.topics.find(topic => topic.id === 'composition');
  assert.ok(composition);
  const skill = id => Mastery.skillOf(p, id);
  assert.equal(skill('composition').lv, 0);
  assert.ok((composition.pre || []).every(pre => Mastery.isCourseMastered(p, pre, algebra)), 'Composition should be open');
  const holds = Mastery.holdingPrereqIds(p, algebra);
  assert.ok(holds.includes('composition'));
  const candidates = algebra.topics
    .filter(topic => skill(topic.id).lv === 0 && !skill(topic.id).fix)
    .filter(topic => (topic.pre || []).every(pre => Mastery.isCourseMastered(p, pre, algebra)))
    .map(topic => ({ ...topic, inProgress: skill(topic.id).a > 0, holds: holds.includes(topic.id), core: !!topic.core, coreScore: topic.coreScore || 0 }));
  assert.ok(candidates.some(topic => topic.id === 'composition'));
  assert.equal(Mastery.pickRecommended(candidates).id, 'composition');
  assert.equal(Mastery.skillOf(p, 'inverse').lv, 1, 'Inverse progress is kept');
});

t('Graphs of basic functions comes before Transformations in both courses, and Transformations needs it and Lines', () => {
  for (const id of ['algebra', 'gr12-caps']) {
    const course = catalog.learner(db, id);
    const ids = course.topics.map(topic => topic.id);
    const bg = course.topics.find(topic => topic.id === 'basic-graphs');
    const tr = course.topics.find(topic => topic.id === 'transform');
    assert.ok(bg && tr, `${id} has both topics`);
    assert.deepEqual(bg.pre.slice().sort(), ['func-eval', 'lines'], `${id} basic-graphs pre`);
    assert.deepEqual(tr.pre.slice().sort(), ['basic-graphs', 'func-eval', 'lines'], `${id} transform pre`);
    assert.ok(ids.indexOf('basic-graphs') < ids.indexOf('transform'), `${id} order`);
    for (const dep of tr.pre) assert.ok(ids.indexOf(dep) < ids.indexOf('transform'), `${id}: ${dep} comes before transform`);
    for (const dep of bg.pre) assert.ok(ids.indexOf(dep) < ids.indexOf('basic-graphs'), `${id}: ${dep} comes before basic-graphs`);
  }
  assert.ok(catalog.learner(db, 'gr12-caps').topics.find(topic => topic.id === 'basic-graphs').unit === 'c3');
  assert.ok(catalog.learner(db, 'algebra').topics.find(topic => topic.id === 'basic-graphs').unit === 'D');
});

t('Graphs of basic functions has three knowledge points, graph edges and key prerequisites', () => {
  const kps = db.prepare(`SELECT name, key_prereq FROM lesson_kps WHERE topic_id = 'basic-graphs' ORDER BY position`).all();
  assert.equal(kps.length, 3);
  assert.deepEqual(kps.map(kp => kp.key_prereq), ['func-eval', 'lines', 'func-eval']);
  assert.equal(db.prepare(`SELECT key_prereq FROM lesson_kps WHERE topic_id = 'transform'`).get().key_prereq, 'basic-graphs');
  const edge = (from, to) => db.prepare('SELECT weight FROM encompassing WHERE from_id = ? AND to_id = ?').get(from, to);
  assert.equal(edge('transform', 'basic-graphs').weight, 0.7);
  const stored = db.prepare('SELECT 1 FROM topic_prereqs WHERE topic_id = ? AND prereq_id = ?');
  for (const [from, to] of [['transform', 'lines'], ['transform', 'basic-graphs'], ['basic-graphs', 'func-eval'], ['basic-graphs', 'lines']]) assert.ok(stored.get(from, to), `${from} needs ${to}`);
});

t('a database from before this change picks up the new topic and prerequisites, and an edited one is left alone', () => {
  const pre = () => JSON.parse(db.prepare(`SELECT pre FROM topics WHERE id = 'transform'`).get().pre);
  const setPre = value => db.prepare(`UPDATE topics SET pre = ? WHERE id = 'transform'`).run(JSON.stringify(value));
  // An admin has edited the prerequisites: the migration must not overwrite that.
  setPre(['func-eval', 'circles']);
  catalog.init(db);
  assert.deepEqual(pre(), ['func-eval', 'circles']);
  // The old default, with the new topic missing: both are filled in.
  setPre(['func-eval']);
  db.prepare(`DELETE FROM course_topics WHERE topic_id = 'basic-graphs'`).run();
  db.prepare(`DELETE FROM topics WHERE id = 'basic-graphs'`).run();
  catalog.init(db);
  assert.deepEqual(pre(), ['func-eval', 'lines', 'basic-graphs']);
  for (const id of ['algebra', 'gr12-caps']) {
    const course = catalog.learner(db, id);
    assert.ok(course.topics.some(topic => topic.id === 'basic-graphs'), `${id} has basic-graphs again`);
    assert.ok(course.topics.some(topic => topic.id === 'transform'), `${id} still has transform`);
  }
});

t('a learner part-way through Transformations keeps their progress; it asks for Lines and Graphs of basic functions first', () => {
  const algebra = catalog.learner(db, 'algebra');
  let p = Mastery.emptyProgress();
  p = masterAncestors(p, 'func-eval', algebra);
  p = masterAncestors(p, 'linear-eq', algebra);
  p = Mastery.writeSkill(p, 'transform', { a: 7, c: 5, s: 0, lv: 0, due: 0 });
  assert.deepEqual(Mastery.missingCoursePrereqs(p, 'transform', algebra).sort(), ['basic-graphs', 'lines']);
  const skill = id => Mastery.skillOf(p, id);
  assert.equal(skill('transform').a, 7, 'answers kept');
  assert.equal(skill('transform').c, 5, 'correct count kept');
  // Lines opens first, because Linear equations is mastered.
  const open = algebra.topics.filter(topic => skill(topic.id).lv === 0 && (topic.pre || []).every(pre => Mastery.isCourseMastered(p, pre, algebra))).map(topic => topic.id);
  assert.ok(open.includes('lines'));
  assert.ok(!open.includes('basic-graphs') && !open.includes('transform'));
  // After Lines, Graphs of basic functions opens; after that, Transformations.
  p = Mastery.writeSkill(p, 'lines', { a: 6, c: 6, s: 0, lv: 1, due: 1 });
  assert.deepEqual(Mastery.missingCoursePrereqs(p, 'transform', algebra), ['basic-graphs']);
  p = Mastery.writeSkill(p, 'basic-graphs', { a: 6, c: 6, s: 0, lv: 1, due: 1 });
  assert.deepEqual(Mastery.missingCoursePrereqs(p, 'transform', algebra), []);
  assert.equal(skill('transform').a, 7, 'still kept');
  // A learner who had already mastered Transformations keeps it as held, not wiped.
  let q = masterAncestors(Mastery.emptyProgress(), 'func-eval', algebra);
  q = Mastery.writeSkill(q, 'transform', { a: 6, c: 6, s: 0, lv: 1, due: 1 });
  assert.equal(Mastery.skillOf(q, 'transform').lv, 1);
  assert.equal(Mastery.isCourseMastered(q, 'transform', algebra), false);
  assert.ok(!Mastery.courseMasteredIds(q, algebra).includes('transform'));
});

t('NSC import is idempotent and every paper is 150 marks', () => {
  const first = db.prepare('SELECT COUNT(*) AS n FROM nsc_papers').get().n;
  assert.equal(first, 28);
  const again = nsc.importAll(db);
  assert.equal(again.unchanged, 28);
  assert.equal(again.inserted, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM nsc_papers').get().n, 28);
  const bad = db.prepare(`
    SELECT p.id, p.total_marks, COALESCE(SUM(n.marks), 0) AS got
    FROM nsc_papers p JOIN nsc_nodes n ON n.paper_id = p.id AND n.is_leaf = 1
    GROUP BY p.id HAVING got <> 150 OR p.total_marks <> 150
  `).all();
  assert.deepEqual(bad, []);
});

t('2016 Paper 2 Q2.2 keeps the histogram reading note', () => {
  const row = db.prepare(`SELECT notes FROM nsc_nodes WHERE id = '2016-nov-p2-2.2'`).get();
  assert.match(row.notes, /1,39/);
  const figure = db.prepare(`SELECT caption FROM nsc_figures WHERE id = '2016-nov-p2-fig-2'`).get();
  assert.match(figure.caption, /histogram/i);
});

t('practice and exam pools are enforced in the schema and the views', () => {
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_papers WHERE year < 2022 AND pool <> 'practice'`).get().n, 0);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_papers WHERE year >= 2022 AND pool <> 'exam'`).get().n, 0);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_papers WHERE pool = 'practice'`).get().n, 20);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_papers WHERE pool = 'exam'`).get().n, 8);
  const practiceSql = db.prepare(`SELECT sql FROM sqlite_master WHERE name = 'nsc_practice_leaves'`).get().sql;
  assert.match(practiceSql, /pool = 'practice'/);
  assert.match(practiceSql, /year < 2022/);
  const examSql = db.prepare(`SELECT sql FROM sqlite_master WHERE name = 'nsc_exam_papers'`).get().sql;
  assert.match(examSql, /pool = 'exam'/);
  assert.match(examSql, /year >= 2022/);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM nsc_practice_leaves WHERE paper_id IN (SELECT id FROM nsc_papers WHERE year >= 2022)`).get().n, 0);
  assert.equal(nsc.examPapers(db).length, 8);
  assert.ok(nsc.practiceLeaves(db).length > 100);
  assert.throws(() => nsc.recordPaper(db, {
    id: '2099-nov-p1', year: 2099, session: 'november', paper: 1, totalMarks: 150, pool: 'practice', contentHash: 'x',
  }));
  assert.throws(() => db.prepare(`UPDATE nsc_papers SET pool = 'practice' WHERE year >= 2022`).run());
  assert.equal(db.prepare(`SELECT pool FROM nsc_papers WHERE year >= 2022 LIMIT 1`).get().pool, 'exam');
});

t('question skills map to topics through the lookup, not a foreign key', () => {
  assert.deepEqual(nsc.topicsForNode(db, '2016-nov-p1-1.1.1'), ['quad-factor']);
  const orphans = db.prepare(`
    SELECT DISTINCT s.bank_code AS bank_code FROM nsc_node_skills s
    LEFT JOIN bank_skill_map m ON m.bank_code = s.bank_code
    WHERE m.bank_code IS NULL
  `).all().map(row => row.bank_code).sort();
  assert.deepEqual(orphans, ['ageo.transformation-geometry', 'fn.linear-programming']);
  db.prepare(`UPDATE bank_skill_map SET topic_id = 'quad-formula' WHERE bank_code = 'alg.zero-product'`).run();
  assert.deepEqual(nsc.topicsForNode(db, '2016-nov-p1-1.1.1'), ['quad-formula']);
  assert.ok(db.prepare(`SELECT 1 AS ok FROM nsc_node_skills WHERE node_id = '2016-nov-p1-1.1.1' AND bank_code = 'alg.zero-product'`).get());
  db.prepare(`UPDATE bank_skill_map SET topic_id = 'quad-factor' WHERE bank_code = 'alg.zero-product'`).run();
});

server.listen(0, async () => {
  base = `http://127.0.0.1:${server.address().port}`;
  const anon = client(), user = client();
  const http = async (name, fn) => {
    try { await fn(); results.push(['ok', name]); }
    catch (e) { results.push(['FAIL', name, e.message]); }
  };
  await http('catalog requires sign-in', async () => {
    assert.equal((await anon('GET', '/api/catalog?course=gr12-caps')).status, 401);
  });
  await http('signed-in learner can load the CAPS course', async () => {
    assert.equal((await registerVerified(user, { email: 'caps@example.com', name: 'Caps', password: 'long-password' }, sent)).status, 200);
    const r = await user('GET', '/api/catalog?course=gr12-caps');
    assert.equal(r.status, 200);
    assert.equal(r.json.course.id, 'gr12-caps');
    assert.ok(r.json.topics.some(topic => topic.id === 'exp-int' && topic.unit === 'c0'));
    assert.equal((await user('GET', '/api/catalog?course=nope')).status, 404);
    const courses = await user('GET', '/api/courses');
    assert.ok(courses.json.courses.some(course => course.id === 'gr12-caps'));
    assert.ok(courses.json.courses.some(course => course.id === 'algebra'));
  });
  const failed = results.filter(r => r[0] === 'FAIL');
  for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  server.close();
  process.exit(failed.length ? 1 : 0);
});
