// Skill review and examiner misconceptions: node test/skills-review.test.js
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const sr = require('../skills-review.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

const file = path.join(tmpDir('togi-sr-'), 'x.sqlite');
function open() {
  const db = new DatabaseSync(file);
  require('../mastery-data.js').schema(db);
  require('../catalog.js').init(db);
  return db;
}
let db = open();
const topicOf = code => db.prepare('SELECT topic_id FROM bank_skill_map WHERE bank_code = ?').get(code).topic_id;

t('list covers all 136 skills with topic, prerequisites, leaf counts and a top misconception', () => {
  const items = sr.list(db);
  assert.equal(items.length, 136);
  assert.ok(items.every(x => x.status === 'proposed'), 'nothing is approved automatically');
  const tri = items.find(x => x.id === 'alg.quadratic-inequality');
  assert.equal(tri.topic.id, 'poly-ineq');
  assert.deepEqual(tri.prerequisites.map(p => p.id), ['alg.factorise-trinomial', 'alg.zero-product', 'fn.interval-notation']);
  assert.ok(tri.leaves.practice + tri.leaves.exam > 0);
  assert.ok(items.filter(x => x.topMisconception).length >= 100);
});

t('suspicious mappings are flagged, including gen.rounding-precision', () => {
  const items = sr.list(db);
  const flagged = items.filter(x => x.flags.length).map(x => x.id);
  for (const id of ['gen.rounding-precision', 'ageo.reflect-in-y-equals-x', 'fin.outstanding-balance', 'fn.linear-programming']) assert.ok(flagged.includes(id), id);
  assert.ok(!flagged.includes('alg.factorise-trinomial'));
});

t('approve and reject write the status; bad status and unknown skill are refused', () => {
  assert.equal(sr.update(db, 'alg.factorise-trinomial', { status: 'approved' }, 1).status, 'approved');
  assert.equal(sr.update(db, 'alg.zero-product', { status: 'rejected', note: 'merge into quad-factor' }, 1).note, 'merge into quad-factor');
  assert.throws(() => sr.update(db, 'alg.zero-product', { status: 'maybe' }), /Status must be/);
  assert.throws(() => sr.update(db, 'no.such-skill', { status: 'approved' }), /Unknown skill/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'nsc', 'taxonomy', 'skills.json'), 'utf8')).skills.find(s => s.id === 'alg.factorise-trinomial').status, 'proposed', 'skills.json is never written');
});

t('editing the topic remaps bank_skill_map and the remap survives a restart (re-seed)', () => {
  assert.equal(topicOf('gen.rounding-precision'), 'quad-formula');
  assert.throws(() => sr.update(db, 'gen.rounding-precision', { topicId: 'complex' }), /Grade 12 CAPS/);
  const item = sr.update(db, 'gen.rounding-precision', { topicId: 'quad-k', name: 'Round only at the end' }, 1);
  assert.equal(item.topic.id, 'quad-k'); assert.equal(item.name, 'Round only at the end');
  assert.equal(topicOf('gen.rounding-precision'), 'quad-k');
  db.close(); db = open();
  assert.equal(topicOf('gen.rounding-precision'), 'quad-k', 'caps.seed re-upserts SKILL_TOPIC, then the override is re-applied');
  assert.equal(sr.list(db).find(x => x.id === 'alg.factorise-trinomial').status, 'approved', 'decisions persist');
});

t('clearing the topic override restores the built-in mapping', () => {
  sr.update(db, 'gen.rounding-precision', { topicId: '' }, 1);
  assert.equal(topicOf('gen.rounding-precision'), 'quad-formula');
  sr.update(db, 'fin.outstanding-balance', { topicId: 'finance-n' }, 1);
  assert.equal(sr.list(db).find(x => x.id === 'fin.outstanding-balance').topicOverride, null, 'same as built-in is not an override');
});

t('export decisions lists only reviewed skills', () => {
  const d = sr.exportDecisions(db);
  assert.ok(d.some(x => x.id === 'alg.factorise-trinomial' && x.status === 'approved'));
  assert.ok(d.length < 10);
});

t('markdown export is grouped by topic with a flagged section', () => {
  const md = sr.markdown(db);
  assert.match(md, /^# NSC skill review/);
  assert.match(md, /## Mappings to check first/);
  assert.match(md, /gen\.rounding-precision/);
  assert.match(md, /## The quadratic formula \(`quad-formula`, c1\)/);
  assert.match(md, /\| Skill \| Status \| Prerequisites \| Leaves/);
});

t('misconceptions: cleaned of question numbers, at most 3, deduplicated, rejected skills skipped', () => {
  const codes = sr.codesForTopic(db, 'trig-graphs-deg');
  const m = sr.misconceptionsFor(db, codes, { limit: 10 });
  assert.ok(m.length > 0 && m.length <= 3);
  for (const x of m) { assert.ok(!/\bQ\d/.test(x.text), x.text); assert.ok(x.text.length <= 171, x.text); }
  assert.equal(new Set(m.map(x => x.text)).size, m.length);
  assert.deepEqual(sr.misconceptionsFor(db, ['alg.zero-product']), [], 'alg.zero-product was rejected above');
  assert.deepEqual(sr.misconceptionsFor(db, []), []);
  assert.deepEqual(sr.misconceptionsFor(db, ['no.such-skill']), []);
});

t('cleanMisconception strips question refs and clips on a boundary', () => {
  assert.equal(sr.cleanMisconception('In Q1.1.3 many candidates divided by x.'), 'Many candidates divided by x.');
  const long = sr.cleanMisconception('Candidates '.repeat(40));
  assert.ok(long.length <= 171 && long.endsWith('…'));
  assert.ok(sr.garbleScore('x 2 − 4 x = 0 ( x − 2)') > sr.garbleScore('Candidates confused the domain with the period.'));
});

t('codesForNode reads an NSC leaf\'s own skills', () => {
  const row = db.prepare("SELECT node_id FROM nsc_node_skills WHERE bank_code = 'trig.reduction-formulae' LIMIT 1").get();
  assert.ok(sr.codesForNode(db, row.node_id).includes('trig.reduction-formulae'));
  assert.deepEqual(sr.codesForNode(db, 'nope'), []);
});

t('a rejected skill stops mapping paper parts to topics (no quiz gating, no exam evidence); un-rejecting restores it', () => {
  const nsc = require('../nsc.js');
  const row = db.prepare("SELECT ns.node_id FROM nsc_node_skills ns WHERE ns.bank_code = 'trig.reduction-formulae' AND (SELECT COUNT(*) FROM nsc_node_skills x WHERE x.node_id = ns.node_id) = 1 LIMIT 1").get();
  assert.ok(row, 'a leaf tagged only with trig.reduction-formulae');
  const before = nsc.topicsForNode(db, row.node_id);
  assert.equal(before.length, 1);
  sr.update(db, 'trig.reduction-formulae', { status: 'rejected' }, 1);
  assert.deepEqual(nsc.topicsForNode(db, row.node_id), []);
  sr.update(db, 'trig.reduction-formulae', { status: 'proposed' }, 1);
  assert.deepEqual(nsc.topicsForNode(db, row.node_id), before);
});

for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
