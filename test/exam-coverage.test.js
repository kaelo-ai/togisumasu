// Exam coverage (TOG-41): a learner never meets a past-paper part unlike anything a
// knowledge point taught them. Every quiz-eligible part resolves to the topics that teach
// it, the gate never serves a part before those topics are mastered, held-back parts are
// an explicit short list, and the exam-style step only offers a part under a topic that
// teaches it.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-cov-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { mailbox } = require('./helpers.js');
mailbox();
const { db } = require('../server.js');
const quiz = require('../quiz.js');
const nsc = require('../nsc.js');
const catalog = require('../catalog.js');
const coverage = require('../coverage.js');
const xs = require('../exam-style.js');
const CapsGen = require('../public/caps-gen.js');
const KpLessons = require('../public/kp-lessons.js');
const Mastery = require('../public/mastery.js');
const core = require('../public/core.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}

// Held back is a tracked report, not a hard cap: a part is served only once it has been
// checked against its memo and a knowledge point covers it. The floor below rises as
// batches are checked, so a change that silently un-covers checked parts fails here.
const MIN_SERVABLE = 605;
const KAELO = ['exp-int', 'exp-rat', 'euc-revision', 'radicals', 'euc-proportion', 'euc-similar', 'poly-mult', 'func-eval'];

const course = catalog.learner(db, 'gr12-caps');
const byId = new Map(course.topics.map(topic => [topic.id, topic]));
const capsIds = course.topics.map(topic => topic.id);
const preOf = new Map(course.topics.map(topic => [topic.id, topic.pre]));
function closure(ids) {
  const need = new Set(ids);
  const stack = [...need];
  while (stack.length) for (const p of preOf.get(stack.pop()) || []) if (!need.has(p)) { need.add(p); stack.push(p); }
  return need;
}
const keyed = db.prepare(`
  SELECT n.id FROM nsc_practice_leaves n
  JOIN nsc_papers p ON p.id = n.paper_id
  JOIN nsc_answer_keys k ON k.node_id = n.id
  WHERE k.provenance IN ('memo', 'llm_double') AND COALESCE(n.on_syllabus, 1) != 0
    AND COALESCE(json_extract(k.answer_json, '$.checkable'), 1) != 0
    AND COALESCE(json_extract(k.answer_json, '$.type'), '') != 'memo'
    AND p.year < ${nsc.EXAM_FROM_YEAR}`).all().map(r => r.id);
const teachable = id => {
  const topic = byId.get(id);
  return !!(topic && topic.staged && (topic.kps || []).length && core.SKM[id] && typeof core.SKM[id].gen === 'function');
};

t('every quiz-eligible part has a covering knowledge point, or is on the held list', () => {
  assert.ok(keyed.length >= 800, 'the pre-2022 pool is loaded: ' + keyed.length);
  const bad = [];
  for (const id of keyed) {
    if (coverage.isHeld(id)) continue;
    const covers = coverage.coversFor(db, id).filter(topic => byId.has(topic));
    if (!covers.length) { bad.push(id + ': no covering topic'); continue; }
    for (const topic of covers) if (!teachable(topic)) bad.push(`${id}: ${topic} has no staged lesson and generator`);
  }
  assert.deepEqual(bad, []);
});

t('held parts are tracked: unchecked, or checked with a recorded gap', () => {
  const report = { unchecked: 0, partial: 0, missing: 0, covered: 0 };
  for (const id of keyed) {
    const status = coverage.statusOf(id);
    report[status] = (report[status] || 0) + 1;
    if (status === 'unchecked') assert.ok(coverage.isHeld(id), id + ' is unchecked but served');
    else if (status !== 'covered') {
      assert.ok(coverage.isHeld(id), id + ' is ' + status + ' but served');
      assert.ok(coverage.typeOf(id).gap, id + ' needs a recorded gap');
    } else assert.ok(!coverage.isHeld(id), id + ' is covered but held');
  }
  console.log('  held report:', JSON.stringify(report));
  assert.ok(report.covered >= MIN_SERVABLE, `only ${report.covered} checked-and-covered parts (floor ${MIN_SERVABLE})`);
});

t('every audited type names real topics and knowledge points', () => {
  const data = coverage.data();
  for (const [typeId, type] of Object.entries(data.types)) {
    assert.ok(['covered', 'partial', 'missing'].includes(type.status), typeId + ' status');
    for (const topic of type.covers) assert.ok(byId.has(topic), `${typeId}: ${topic} is not a course topic`);
    if (type.status === 'covered') assert.ok(type.kps.length, typeId + ' covered but names no knowledge point');
    for (const kp of type.kps) {
      const [topic, pos] = kp.split('.kp');
      const kps = (byId.get(topic) || {}).kps || [];
      assert.ok(kps[Number(pos)], `${typeId}: ${kp} does not exist`);
    }
  }
  for (const [leaf, typeId] of Object.entries(data.leaves)) {
    assert.ok(data.types[typeId], leaf + ' -> ' + typeId);
    assert.ok(db.prepare('SELECT 1 FROM nsc_nodes WHERE id = ?').get(leaf), leaf + ' is not a paper part');
  }
});

t('the gate never serves a held part or one whose covering topics are not mastered', () => {
  let seed = 41;
  const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const sets = [capsIds, KAELO];
  for (let i = 0; i < 60; i++) sets.push([...closure(capsIds.filter(() => rand() < 0.3))]);
  for (const mastered of sets) {
    const have = new Set(mastered);
    for (const leaf of quiz.eligibleLeaves(db, mastered, 'gr12-caps')) {
      assert.ok(!coverage.isHeld(leaf.id), leaf.id + ' is held back');
      for (const topic of coverage.coversFor(db, leaf.id).filter(id => byId.has(id))) {
        assert.ok(have.has(topic), `${leaf.id} served without ${topic}`);
      }
    }
  }
});

t('2x^(-5/3) = 64: never under integer exponents, only after the equation lesson', () => {
  const id = '2015-nov-p1-1.1.3';
  assert.deepEqual(coverage.coversFor(db, id), ['exp-rat-eq']);
  assert.ok(!xs.list(db, 'exp-int').some(item => item.id === 'nsc:' + id));
  assert.ok(!xs.list(db, 'exp-rat').some(item => item.id === 'nsc:' + id));
  assert.ok(xs.list(db, 'exp-rat-eq').some(item => item.id === 'nsc:' + id));
  const kaelo = KAELO;
  assert.ok(!quiz.eligibleLeaves(db, kaelo, 'gr12-caps').some(leaf => leaf.id === id));
  assert.ok(quiz.eligibleLeaves(db, [...kaelo, 'exp-rat-eq'], 'gr12-caps').some(leaf => leaf.id === id));
});

t('exam-style offers an audited part only under a topic that teaches it, and never a held one', () => {
  for (const topicId of capsIds) {
    const below = closure(preOf.get(topicId) || []);
    for (const item of xs.itemsFor(db, topicId).filter(i => i.kind === 'paper')) {
      assert.ok(!coverage.isHeld(item.nodeId), item.id + ' is held back');
      const type = coverage.typeOf(item.nodeId);
      if (!type) continue;
      const ok = type.covers[0] === topicId || (type.covers.includes(topicId) && type.covers.every(c => c === topicId || below.has(c)));
      assert.ok(ok, `${item.id} (${type.id}) offered under ${topicId}`);
    }
  }
  // Integer exponents only offers questions its own knowledge points teach.
  const paper = xs.itemsFor(db, 'exp-int').filter(i => i.kind === 'paper');
  assert.deepEqual(paper.map(i => i.id), []);
});

t('every topic Kaelo has mastered still offers exam-style practice', () => {
  for (const topicId of KAELO) {
    const items = xs.itemsFor(db, topicId);
    assert.ok(items.length >= xs.MIN_PER_TOPIC, `${topicId}: ${items.length} exam-style items`);
  }
});

t('each new exponent knowledge point has a worked lesson and a generator with exact answers', () => {
  for (const topicId of ['exp-solve', 'exp-rat-eq']) {
    const kps = byId.get(topicId).kps;
    assert.ok(kps.length >= 2, topicId);
    kps.forEach((kp, i) => {
      const lesson = KpLessons.get(topicId, i);
      assert.ok(lesson, `${topicId} kp${i} lesson`);
      assert.equal(lesson.title, kp.name, `${topicId} kp${i} lesson title`);
      for (const step of lesson.steps) {
        assert.ok(step.explain.length > 200 && step.examples.length >= 3, `${topicId} kp${i} teaches before it tests`);
        assert.match(step.fig(), /<svg/);
        assert.ok(step.sources.some(s => /Siyavula/.test(s)) && !step.sources.some(s => /algebrica|university/i.test(s)));
      }
      for (let n = 0; n < 50; n++) {
        const q = CapsGen.GENERATORS[topicId](i);
        assert.equal(q.exact, true);
        assert.ok(core.check(q, q.ans).ok, `${topicId} kp${i}: ${q.prompt}`);
      }
    });
  }
  // The exam form 2x^(-5/3) = 64 is one the divide-first part can produce.
  const seen = new Set();
  for (let n = 0; n < 4000; n++) { const q = CapsGen.GENERATORS['exp-rat-eq'](1); if (/x\^\{-\\frac/.test(q.prompt) && q.val < 1) seen.add('neg-small'); }
  assert.ok(seen.has('neg-small'), 'a negative exponent with a fraction answer');
});

t('existing progress: new topics open as new work, nothing mastered is lost', () => {
  const now = Date.now(), DAY = 86400000;
  const mastered = KAELO;
  const progress = Mastery.emptyProgress();
  for (const id of mastered) progress.skills[id] = { a: 10, c: 9, lv: 2, due: now + 5 * DAY, last: now - DAY };
  const migrated = Mastery.migrateProgress(JSON.parse(JSON.stringify(progress))) || progress;
  for (const id of mastered) {
    assert.ok(Mastery.skillOf(migrated, id).lv > 0, id + ' stays mastered');
    assert.ok(Mastery.isCourseMastered(migrated, id, course), id + ' stays course-mastered');
  }
  assert.ok(Mastery.isOpenForNew(migrated, 'exp-rat-eq', course, now, 'gr12-caps'), 'exp-rat-eq opens');
  assert.ok(Mastery.isOpenForNew(migrated, 'exp-solve', course, now, 'gr12-caps'), 'exp-solve opens');
});

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(`\nexam-coverage: ${results.length - failed.length} passed, ${failed.length} failed`);
db.close();
process.exit(failed.length ? 1 : 0);
