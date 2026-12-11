// TOG-54: the minimal-support audit. Hard errors (cycles, dangling ids) fail the suite; the committed
// report must match what the script would write now.
'use strict';
const tmpDir = require('./tmpdir.js');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
process.env.DATA_DIR = tmpDir('togisumasu-minimal-support-');
process.env.QUESTION_SEED_PER_SKILL = '1';
const { db } = require('../server.js');
const MS = require('../minimal-support.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const r = MS.audit(MS.inputsFromDb(db));

t('the live graph has no cycle and no dangling id', () => {
  assert.deepEqual(r.cycles, []);
  assert.deepEqual(r.hard, []);
});
t('every Grade 12 topic rests on at least one Grade 9-11 node', () => {
  assert.ok(r.topics.length >= 40);
  for (const x of r.topics) assert.ok(x.minimal.length > 0, x.id);
});
t('the minimal support is a frontier: no member depends on another member', () => {
  const inp = MS.inputsFromDb(db);
  const small = MS.audit({ nodes: [{ id: 'a', grade: '12' }, { id: 'b', grade: '11' }, { id: 'c', grade: '9' }, { id: 'd', grade: '9' }], rawPre: { a: ['b'], b: ['c'] }, support: [{ from: 'a', to: 'c', w: 0.3 }, { from: 'a', to: 'd', w: 0.2 }] });
  assert.deepEqual(small.topics[0].minimal, ['b', 'd']);
  assert.equal(small.redundant.length, 1, 'a -> c is implied through b');
  assert.ok(inp.nodes.length > 100);
});
t('decisions of 11 Dec 2026: no unreached lower-grade node (J1), only the 8 accepted redundant pre links (J2), no tag outside its closure (J3)', () => {
  assert.deepEqual(r.orphans, []);
  const pre = r.redundant.filter(x => x.kind === 'pre');
  assert.deepEqual(pre.filter(x => !x.accepted).map(x => x.from + '>' + x.to), []);
  assert.equal(pre.filter(x => x.accepted).length, MS.ACCEPTED_REDUNDANT_PRE.length);
  assert.deepEqual(r.tags.outside, []);
});
t('grade spans parse CAPS bands', () => {
  assert.deepEqual(MS.gradeSpan('9→10'), { min: 9, max: 10 });
  assert.deepEqual(MS.gradeSpan('11–12'), { min: 11, max: 12 });
  assert.equal(MS.gradeSpan('beyond'), null);
  assert.ok(MS.isGrade12('10–12') && MS.isLower('8–10') && !MS.isLower('beyond'));
});
t('cycles and dangling ids are caught', () => {
  const bad = MS.audit({ nodes: [{ id: 'a', grade: '12' }, { id: 'b', grade: '11' }], rawPre: { a: ['b'], b: ['a', 'zz'] }, support: [{ from: 'a', to: 'nope', w: 1 }], tags: { p: ['ghost'] } });
  assert.equal(bad.cycles.length, 1);
  assert.equal(bad.hard.filter(h => h.kind === 'dangling').length, 3);
});
t('the committed report is up to date (npm run audit:graph)', () => {
  const out = spawnSync(process.execPath, ['--no-warnings=ExperimentalWarning', path.join(__dirname, '..', 'scripts', 'audit-minimal-support.js'), '--check'], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
});

let failed = 0;
for (const [s, n, m] of results) { console.log(`${s === 'ok' ? 'ok  ' : 'FAIL'} ${n}${m ? ' :: ' + m : ''}`); if (s !== 'ok') failed++; }
console.log(`\n${results.length - failed}/${results.length} minimal-support tests passed`);
process.exit(failed ? 1 : 0);
