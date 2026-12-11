// TOG-54: the exam-skills (competency) layer. Evidence only: it never changes topic state, XP or locks;
// a weak skill steers which part of a MASTERED topic a review serves; the offline map is up to date.
'use strict';
const tmpDir = require('./tmpdir.js');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
process.env.DATA_DIR = tmpDir('togisumasu-competencies-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { db } = require('../server.js');
const catalog = require('../catalog.js');
const Mastery = require('../public/mastery.js');
const C = require('../public/competencies.js');
const adminGraph = require('../admin-graph.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const DAY = 864e5, NOW = Date.UTC(2026, 11, 11, 8, 0, 0);
const view = catalog.learner(db, 'gr12-caps');

t('nine skills (notation added by decision J4), each tagged on knowledge points and past-paper parts', () => {
  assert.equal(C.DEFS.length, 9);
  for (const d of C.DEFS) {
    assert.ok(Object.values(C.MAP.kp).some(l => l.includes(d.id)), `${d.id} has no knowledge point`);
    assert.ok(Object.values(C.MAP.parts).some(l => l.includes(d.id)), `${d.id} has no past-paper part`);
  }
  for (const l of [...Object.values(C.MAP.kp), ...Object.values(C.MAP.parts), ...Object.values(C.MAP.topic)]) for (const c of l) assert.ok(C.BY_ID[c], c);
  assert.ok(C.forKp('euc-proof-chains', 0).includes('proof-reasons'));
});
t('an answer adds skill evidence and changes nothing else (no topic state, XP or due date)', () => {
  let p = Mastery.emptyProgress();
  p = { ...p, skills: { 'euc-cyclic': { lv: 3, a: 10, c: 9, due: NOW + 5 * DAY } }, xp: 123 };
  const before = JSON.stringify({ ...p, comp: undefined });
  const q = C.noteAnswer(p, { topicId: 'euc-cyclic', kp: 0, ok: false, now: NOW });
  assert.equal(JSON.stringify({ ...q, comp: undefined }), before);
  assert.equal(q.comp.v, 1);
  assert.ok(q.comp.by['proof-reasons'].m > 0);
});
t('strength decays to neutral and a skill is weak only with enough evidence', () => {
  let p = Mastery.emptyProgress();
  p = C.noteAnswer(p, { topicId: 'euc-cyclic', kp: 0, ok: false, now: NOW });
  assert.equal(C.strengths(p, NOW).find(s => s.id === 'proof-reasons').weak, false, 'one miss is not enough');
  for (let i = 0; i < 3; i++) p = C.noteAnswer(p, { topicId: 'euc-cyclic', kp: 0, ok: false, now: NOW });
  assert.ok(C.weakIds(p, NOW).includes('proof-reasons'));
  const later = C.strengths(p, NOW + 365 * DAY).find(s => s.id === 'proof-reasons');
  assert.equal(later.weak, false, 'a year later the evidence has faded');
});
t('existing learners start from evidence already logged, at half weight, without writing', () => {
  const p = { ...Mastery.emptyProgress(), skills: { 'euc-cyclic': { lv: 2, a: 4, c: 1, last: NOW } } };
  const s = C.strengths(p, NOW).find(x => x.id === 'proof-reasons');
  assert.ok(s.evidence > 0 && s.strength < 0.5);
  assert.equal(p.comp, undefined);
});
// A mastered topic with parts that differ in the skills they exercise.
const pickTopic = () => {
  for (const tp of view.topics) {
    const kps = Mastery.stagedKps(tp); if (kps.length < 2) continue;
    for (const c of C.IDS) { const hit = kps.filter(k => C.forKp(tp.id, k.position).includes(c)); if (hit.length && hit.length < kps.length) return { tp, c, hit, kps }; }
  }
  return null;
};
t('a weak skill steers every other review of a mastered topic to a part that exercises it', () => {
  const x = pickTopic(); assert.ok(x, 'no topic with differing parts');
  let p = { ...Mastery.emptyProgress(), skills: { [x.tp.id]: { lv: 3, a: 0, c: 0, due: NOW } }, t: NOW };
  for (let i = 0; i < 5; i++) p = C.noteAnswer(p, { topicId: x.tp.id, kp: x.hit[0].position, ok: false, now: NOW });
  const weak = C.weakIds(p, NOW);
  assert.ok(weak.length);
  const served = [];
  for (let a = 0; a < 8; a++) { p.skills[x.tp.id].a = a; served.push(Mastery.questionKp(p, x.tp.id, view).position); }
  const target = C.IDS.find(c => weak.includes(c) && x.kps.some(k => C.forKp(x.tp.id, k.position).includes(c)) && !x.kps.every(k => C.forKp(x.tp.id, k.position).includes(c)));
  for (let a = 0; a < 8; a += 2) assert.ok(C.forKp(x.tp.id, served[a]).some(c => weak.includes(c)), `answer ${a} served part ${served[a]}`);
  assert.ok(target);
  // Without weak skills the old rotation is unchanged.
  const plain = { ...Mastery.emptyProgress(), skills: { [x.tp.id]: { lv: 3, a: 0, due: NOW } } };
  for (let a = 0; a < 6; a++) { plain.skills[x.tp.id].a = a; assert.equal(Mastery.questionKp(plain, x.tp.id, view).position, x.kps[a % x.kps.length].position); }
});
t('skills never steer a topic that is still being learnt or repaired', () => {
  const x = pickTopic();
  let p = { ...Mastery.emptyProgress(), skills: { [x.tp.id]: { lv: 0, a: 0, kp: 0 } } };
  for (let i = 0; i < 5; i++) p = C.noteAnswer(p, { topicId: x.tp.id, kp: x.hit[0].position, ok: false, now: NOW });
  assert.equal(Mastery.questionKp(p, x.tp.id, view).position, x.kps[0].position);
});
t('a skill-targeted set and mixed review only use the topics they are given', () => {
  const ids = ['euc-cyclic', 'lines'];
  const set = C.targetSet(Mastery.emptyProgress(), 'proof-reasons', ids);
  assert.ok(set.length > 0 && set.every(s => ids.includes(s.id)));
  let p = Mastery.emptyProgress();
  for (let i = 0; i < 5; i++) p = C.noteAnswer(p, { topicId: 'euc-cyclic', kp: 0, ok: false, now: NOW });
  assert.deepEqual(C.weakTopics(p, ['lines', 'euc-cyclic'], NOW)[0], 'euc-cyclic');
});
t('mock-exam rows add skill evidence only for answered, auto-marked parts', () => {
  const part = Object.keys(C.MAP.parts).find(k => C.MAP.parts[k].includes('graph-reading'));
  const p = C.noteExam(Mastery.emptyProgress(), [{ id: part, ok: false, checkable: true, answered: true }, { id: part, ok: false, checkable: false, answered: true }, { id: part, ok: false, checkable: true, answered: false }], NOW);
  assert.equal(p.comp.by['graph-reading'].m, 1);
});
t('admin graph: skill nodes, topic -> skill links, skill detail, minimal support and learner strength', () => {
  const g = adminGraph.graph(db);
  assert.equal(g.nodes.filter(n => n.skill).length, 9);
  assert.ok(g.links.some(l => l.kind === 'skill' && l.from === 'euc-proof-chains' && l.to === 'skill-proof-reasons'));
  const d = adminGraph.node(db, 'skill-proof-reasons');
  assert.ok(d.links.supportIn.length > 5 && d.parts.length > 20);
  const t2 = adminGraph.node(db, 'circles');
  assert.ok(t2.minimal && t2.minimal.minimal.length);
  assert.ok(t2.skills.some(s => s.id === 'skill-diagram-reading'));
  let p = Mastery.emptyProgress();
  for (let i = 0; i < 5; i++) p = C.noteAnswer(p, { topicId: 'euc-cyclic', kp: 0, ok: false, now: NOW });
  const ov = adminGraph.learnerOverlay(db, p, 'gr12-caps', NOW);
  assert.equal(ov.states['skill-proof-reasons'].weak, true);
});
t('decision J4: notation is tagged narrowly; decision J6: multi-step is a hand-picked list, not every multi-topic type', () => {
  const kpN = l => Object.values(C.MAP.kp).filter(x => x.includes(l)).length, partN = l => Object.values(C.MAP.parts).filter(x => x.includes(l)).length;
  assert.ok(kpN('notation') > 0 && kpN('notation') <= 15, 'notation KPs ' + kpN('notation'));
  assert.ok(partN('notation') > 20 && partN('notation') < 120, 'notation parts ' + partN('notation'));
  assert.ok(kpN('multi-step') < 60, 'multi-step KPs ' + kpN('multi-step'));
  assert.ok(partN('multi-step') < 120, 'multi-step parts ' + partN('multi-step'));
  assert.ok(C.forKp('special-angles', 0).includes('notation'));
});
t('the committed competency map is up to date (npm run tag:competencies)', () => {
  const out = spawnSync(process.execPath, ['--no-warnings=ExperimentalWarning', path.join(__dirname, '..', 'scripts', 'tag-competencies.js'), '--check'], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
});

let failed = 0;
for (const [s, n, m] of results) { console.log(`${s === 'ok' ? 'ok  ' : 'FAIL'} ${n}${m ? ' :: ' + m : ''}`); if (s !== 'ok') failed++; }
console.log(`\n${results.length - failed}/${results.length} competency tests passed`);
process.exit(failed ? 1 : 0);
