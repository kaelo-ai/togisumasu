// TOG-53: the one graph (pre + support links, grades, the hidden Key-idea layer), the no-relock
// guard on the edge fixes, trace-down through real course views, and the offline past-paper tags.
'use strict';
const tmpDir = require('./tmpdir.js');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
process.env.DATA_DIR = tmpDir('togisumasu-engine-graph-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { db } = require('../server.js');
const catalog = require('../catalog.js');
const Mastery = require('../public/mastery.js');
const GL = require('../public/graph-links.js');
const F = require('../public/foundations.js');
const quiz = require('../quiz.js');
const prereqTags = require('../prereq-tags.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const DAY = 864e5, NOW = Date.UTC(2026, 11, 10, 8, 0, 0);
const jsonArray = raw => { try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const topics = () => db.prepare(`SELECT id, unit_id, name, pre, grade, status FROM topics WHERE status = 'active'`).all();
const views = () => ['algebra', 'gr12-caps'].map(id => catalog.learner(db, id));

/* ---------- graph integrity ---------- */
t('every node has a grade, and the grade table names only real nodes', () => {
  const rows = topics();
  const ids = new Set(rows.map(r => r.id));
  for (const r of rows) assert.ok(r.grade, `${r.id} has no grade`);
  for (const id of Object.keys(GL.GRADE)) assert.ok(ids.has(id), `GRADE names unknown ${id}`);
});
t('the 31 hidden Key ideas are graph nodes in unit kg, in no course, each with a card and a grade', () => {
  const rows = topics().filter(r => r.unit_id === 'kg');
  assert.equal(rows.length, 31);
  assert.deepEqual(rows.map(r => r.id).sort(), GL.HIDDEN.map(h => h.id).sort());
  const inCourse = db.prepare(`SELECT topic_id FROM course_topics WHERE topic_id IN (${rows.map(() => '?').join(',')})`).all(...rows.map(r => r.id));
  assert.deepEqual(inCourse, []);
  for (const r of rows) { assert.ok(F.BY_ID[r.id], `${r.id} has no card`); assert.match(r.grade, /^(9|10)/, r.id); }
});
t('support links join real nodes, never themselves, and never repeat a pre edge', () => {
  const rows = topics();
  const ids = new Set(rows.map(r => r.id));
  const pre = new Map(rows.map(r => [r.id, jsonArray(r.pre)]));
  const seen = new Set();
  for (const e of GL.SUPPORT) {
    assert.ok(ids.has(e.from) && ids.has(e.to), `${e.from} -> ${e.to}`);
    assert.notEqual(e.from, e.to);
    assert.ok(e.w > 0 && e.w <= 2, `${e.from} -> ${e.to} weight ${e.w}`);
    if (e.kp == null) assert.ok(!pre.get(e.from).includes(e.to), `${e.from} -> ${e.to} is already a pre edge`);
    const key = `${e.from}>${e.to}>${e.kp == null ? '' : e.kp}`;
    assert.ok(!seen.has(key), `duplicate ${key}`); seen.add(key);
  }
  const stored = db.prepare('SELECT COUNT(*) AS n FROM topic_links').get().n;
  assert.equal(stored, GL.SUPPORT.length);
});
t('a knowledge-point support link points at a knowledge point that exists', () => {
  const count = new Map(db.prepare('SELECT topic_id, COUNT(*) AS n FROM lesson_kps GROUP BY topic_id').all().map(r => [r.topic_id, r.n]));
  for (const e of GL.SUPPORT.filter(x => x.kp != null)) assert.ok(e.kp >= 0 && e.kp < (count.get(e.from) || 0), `${e.from} KP ${e.kp}`);
});
t('pre edges form no cycle across all nodes, hidden ones included', () => {
  const pre = new Map(topics().map(r => [r.id, jsonArray(r.pre)]));
  const state = new Map();
  const visit = (id, trail) => {
    if (state.get(id) === 2) return;
    assert.notEqual(state.get(id), 1, 'cycle: ' + trail.concat(id).join(' -> '));
    state.set(id, 1);
    for (const p of pre.get(id) || []) visit(p, trail.concat(id));
    state.set(id, 2);
  };
  for (const id of pre.keys()) visit(id, []);
});
t('no course topic has a hidden Key idea as a prerequisite or a KP key prerequisite (support only)', () => {
  const hidden = new Set(GL.HIDDEN_IDS);
  for (const r of topics().filter(x => x.unit_id !== 'kg')) for (const p of jsonArray(r.pre)) assert.ok(!hidden.has(p), `${r.id} -> ${p}`);
  for (const view of views()) for (const topic of view.topics) {
    for (const kp of topic.kps) assert.ok(!hidden.has(kp.keyPrereq), `${topic.id}: ${kp.keyPrereq}`);
    for (const p of topic.pre) assert.ok(!hidden.has(p));
  }
});
t('each course view: prerequisites stay in the course, lists are in prerequisite order, Key ideas sit below', () => {
  for (const view of views()) {
    const ids = view.topics.map(x => x.id);
    for (const topic of view.topics) for (const p of topic.pre) {
      assert.ok(ids.includes(p), `${view.course.id}: ${topic.id} -> ${p}`);
      assert.ok(ids.indexOf(p) < ids.indexOf(topic.id), `${view.course.id}: ${p} after ${topic.id}`);
    }
    assert.deepEqual(view.below.map(b => b.id).sort(), [...GL.HIDDEN_IDS].sort());
    assert.ok(view.topics.every(x => x.grade), view.course.id);
  }
});
t('H8: an off-course prerequisite becomes a support link and hides nothing', () => {
  const view = catalog.learner(db, 'algebra');
  const all = new Map(topics().map(r => [r.id, jsonArray(r.pre)]));
  const ids = new Set(view.topics.map(x => x.id));
  let off = 0;
  for (const topic of view.topics) for (const p of all.get(topic.id)) if (!ids.has(p)) { off++; assert.ok(topic.support.some(e => e.to === p), `${topic.id}: ${p}`); }
  const members = db.prepare(`SELECT COUNT(*) AS n FROM course_topics WHERE course_id = 'algebra'`).get().n;
  assert.equal(view.topics.length, members);
  assert.ok(off >= 0);
});

/* ---------- no relocking (D5) ---------- */
t('the edge fixes migrate a database that still holds the old defaults, and leave edited lists alone', () => {
  const set = db.prepare('UPDATE topics SET pre = ? WHERE id = ?');
  const get = id => jsonArray(db.prepare('SELECT pre FROM topics WHERE id = ?').get(id).pre);
  const want = { circles: get('circles'), 'general-solution': get('general-solution'), counting: get('counting') };
  set.run(JSON.stringify(['complete-square']), 'circles');
  set.run(JSON.stringify(['double-angle', 'reduction']), 'general-solution');
  set.run(JSON.stringify(['venn', 'probability']), 'counting'); // an admin edit: not an old default
  catalog.init(db);
  assert.deepEqual(get('circles'), want.circles);
  assert.deepEqual(get('general-solution'), want['general-solution']);
  assert.deepEqual(get('counting'), ['venn', 'probability']);
  set.run(JSON.stringify(want.counting), 'counting');
  catalog.init(db);
});
t('a topic already started never gains a lock from a new prerequisite; a fresh learner does', () => {
  let checked = 0;
  for (const view of views()) {
    for (const topic of view.topics.filter(x => x.preNew && x.preNew.length)) {
      const others = view.topics.filter(x => x.id !== topic.id && !topic.preNew.includes(x.id));
      let p = Mastery.emptyProgress();
      for (const o of others) p = Mastery.writeSkill(p, o.id, { lv: 3, due: NOW + 9 * DAY, last: NOW - DAY });
      const started = Mastery.writeSkill(p, topic.id, { lv: 3, due: NOW + 9 * DAY, last: NOW - DAY });
      assert.deepEqual(Mastery.missingCoursePrereqs(started, topic.id, view).filter(id => topic.preNew.includes(id)), [], `${view.course.id}: ${topic.id}`);
      assert.ok(Mastery.isCourseMastered(started, topic.id, view), `${view.course.id}: ${topic.id} relocked`);
      assert.ok(topic.preNew.some(id => Mastery.missingCoursePrereqs(p, topic.id, view).includes(id)), `${view.course.id}: ${topic.id} fresh`);
      checked++;
    }
  }
  assert.ok(checked >= 8, `only ${checked} new edges checked`);
});

/* ---------- trace-down through a real course view (D2) ---------- */
t('Scenario C: misses on the distance knowledge point trace to Pythagoras through keyBelow, no lines shore needed', () => {
  const view = { ...catalog.learner(db, 'gr12-caps') };
  const md = view.topics.find(x => x.id === 'midpoint-distance');
  const kp = md.kps.findIndex(k => k.keyBelow === 'g9-pythagoras');
  assert.ok(kp >= 0, 'distance KP has no keyBelow');
  let p = Mastery.writeSkill(Mastery.emptyProgress(), 'lines', { lv: 3, due: NOW + 9 * DAY, last: NOW - DAY });
  p = Mastery.writeSkill(p, 'midpoint-distance', { lv: 1, due: NOW + DAY, last: NOW - DAY });
  p = Mastery.queueShore(p, [{ id: 'lines', from: 'midpoint-distance' }]); // an unrelated shore-up is open
  const q = n => ({ key: 'dist-' + n, steps: ['$d=\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$'] });
  let r = F.noteAnswer(p, { topicId: 'midpoint-distance', kp, ok: false, q: q(1), mode: 'practice', now: NOW }, view);
  r = F.noteAnswer(r.progress, { topicId: 'midpoint-distance', kp, ok: false, q: q(2), mode: 'practice', now: NOW + 1000 }, view);
  assert.equal(r.fired, 'g9-pythagoras');
  assert.deepEqual(F.activeTrace(r.progress).path, ['midpoint-distance', 'g9-pythagoras']);
});
t('a course topic the trace reaches is reviewed now (shore-up, reason trace), not locked', () => {
  const view = catalog.learner(db, 'gr12-caps');
  let p = Mastery.writeSkill(Mastery.emptyProgress(), 'trig-2d', { lv: 3, due: NOW + 20 * DAY, last: NOW - DAY });
  p = Mastery.writeSkill(p, 'trig-3d', { lv: 1, due: NOW + DAY, last: NOW - DAY });
  let r = { progress: p };
  for (let i = 0; i < 4; i++) r = F.noteAnswer(r.progress, { topicId: 'trig-3d', kp: 0, ok: false, q: { key: 'x' + i, steps: [] }, mode: 'practice', now: NOW + i * 1000 }, view);
  const shore = Mastery.globalShore(r.progress);
  assert.ok(shore.some(s => s.id === 'trig-2d' && s.reason === 'trace'), JSON.stringify(shore));
  assert.ok(Mastery.skillOf(r.progress, 'trig-2d').lv > 0);
});

/* ---------- past-paper tags (D3) ---------- */
t('prereq-tags.json is what the tagging script builds today', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'tag-prereqs.js'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});
t('tags name only Key ideas and only real past-paper parts; a question takes its sub-parts\' tags', () => {
  const tags = prereqTags.tags();
  const parts = new Set(db.prepare('SELECT id FROM nsc_nodes').all().map(r => r.id));
  const hidden = new Set(GL.HIDDEN_IDS);
  let n = 0;
  for (const [id, list] of Object.entries(tags)) { assert.ok(parts.has(id), `unknown part ${id}`); for (const g of list) assert.ok(hidden.has(g), `${id}: ${g}`); n++; }
  assert.ok(n > 150, `${n} tagged parts`);
  assert.ok(prereqTags.gapsForNode('2014-nov-p2-8.3.2').includes('g9-pythagoras'));
  assert.ok(prereqTags.gapsForNode('2014-nov-p2-8.3').includes('g9-pythagoras'));
  assert.deepEqual(prereqTags.gapsForNode('no-such-part'), []);
});
t('the tags never pick up a trig "ratio" or an identity\'s "RHS"', () => {
  const tags = prereqTags.tags();
  for (const id of ['2014-nov-p2-5.1', '2016-nov-p2-5.2', '2012-nov-p2-8.2.1', '2021-nov-p2-5.2']) {
    const list = tags[id] || [];
    assert.ok(!list.includes('g9-ratio-rate') && !list.includes('g9-congruence'), `${id}: ${list}`);
  }
});
t('exam papers and their marking carry the tags; exam questions never enter practice', () => {
  const exam = quiz.examPaper(db, '2023-nov-p2');
  assert.ok(exam, 'no 2023 exam paper');
  const qn = exam.questions.find(q => q.id === '2023-nov-p2-8.3.2');
  assert.ok(qn && qn.gaps.includes('g9-pythagoras'), JSON.stringify(qn && qn.gaps));
  const rows = quiz.markExam(db, '2023-nov-p2', { '2023-nov-p2-8.3.2': '1' });
  assert.ok(rows.find(r => r.id === '2023-nov-p2-8.3.2').gaps.includes('g9-pythagoras'));
  assert.equal(quiz.examPaper(db, '2014-nov-p2'), null, 'a pre-2022 paper is not an exam paper');
  const leaves = require('../nsc.js').practiceLeaves(db);
  assert.ok(leaves.length > 0 && leaves.every(l => Number(String(l.paper_id).slice(0, 4)) < 2022), 'a 2022+ part is in practice');
});

const failed = results.filter(row => row[0] === 'FAIL');
for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
