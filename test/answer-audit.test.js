// Reference answers must satisfy the equation the question displays: node test/answer-audit.test.js
// Born from a live bug (11 Dec 2026): "Solve: 3x^2 - 17x + 17 = 3" shipped with the answer x = 5/3 or 4,
// which solves 3x^2 - 17x + 20 = 0. The student's correct 14/3 and 1 was marked wrong.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const core = require('../public/core.js');
const questions = require('../questions.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (err) { results.push(['FAIL', name, err.message]); } }

const BUG_PROMPT = 'Solve: $$3x^{2} - 17x + 17=3$$';
const badItem = { type: 'set', exact: true, vals: [5 / 3, 4], ans: '5/3, 4', prompt: BUG_PROMPT };
const goodItem = { type: 'set', exact: true, vals: [14 / 3, 1], ans: '14/3, 1', prompt: BUG_PROMPT };

// Run a generator with a seeded Math.random so a failure reproduces.
function seeded(seed, fn) {
  const orig = Math.random; let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = orig; }
}

t('the auditor flags the reported item and accepts the corrected one', () => {
  assert.equal(core.auditEquation(badItem).status, 'fail');
  assert.equal(core.auditEquation(goodItem).status, 'ok');
});

t('REGRESSION: "Quadratics by factoring" part 1 answers satisfy the displayed equation (every variant, every key point)', () => {
  const sk = core.SKM['quad-factor'];
  let checked = 0; const bad = [];
  seeded(20261211, () => {
    for (let i = 0; i < 400; i++) for (const kp of [undefined, 0, 1, 2, 3, 4, 5]) {
      let q; try { q = sk.gen(kp); } catch { continue; }
      const r = core.auditEquation(q);
      if (r.status === 'ok') checked++;
      if (r.status === 'fail') bad.push(q.prompt + ' -> ' + q.ans);
    }
  });
  assert.ok(checked > 500, 'expected many equation items, saw ' + checked);
  assert.deepEqual(bad.slice(0, 5), []);
});

t('REGRESSION: a quad-factor item with a non-zero right-hand side shows the right worked constant', () => {
  let seen = 0;
  seeded(7, () => {
    for (let i = 0; i < 300; i++) {
      const q = core.SKM['quad-factor'].gen(0);
      const m = /=(-?\d+)\$\$$/.exec(q.prompt);
      if (!m || m[1] === '0') continue;
      seen++;
      const eq = core.equationOf(q.prompt);
      for (const v of q.vals) assert.ok(core.satisfiesEq(eq, v), q.prompt + ' vs ' + v);
    }
  });
  assert.ok(seen > 20, 'saw ' + seen + ' items with a right-hand side');
});

t('GENERAL INVARIANT: no generator anywhere produces an answer that contradicts its own equation (scripts/audit-answers.js)', () => {
  const r = spawnSync(process.execPath, ['--no-warnings', path.join(__dirname, '..', 'scripts', 'audit-answers.js'), '--draws', '40', '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, 'audit failed:\n' + String(r.stdout).slice(0, 1500) + String(r.stderr).slice(0, 500));
  const out = JSON.parse(r.stdout);
  const gens = Object.values(out.generators);
  const checked = gens.reduce((n, g) => n + g.checked, 0), failed = gens.reduce((n, g) => n + g.fail, 0);
  assert.ok(checked > 1500, 'only ' + checked + ' equation items were checked');
  assert.equal(failed, 0);
  assert.ok(gens.reduce((n, g) => n + (g.errors || 0), 0) === 0, 'generator errors');
});

t('auditEquation covers the other equation shapes', () => {
  assert.equal(core.auditEquation({ type: 'num', val: 3, prompt: 'Solve: $$2x+1=7$$' }).status, 'ok');
  assert.equal(core.auditEquation({ type: 'num', val: 4, prompt: 'Solve: $$2x+1=7$$' }).status, 'fail');
  assert.equal(core.auditEquation({ type: 'set', vals: [], prompt: 'Solve: $$|2x + 8|=-4$$' }).status, 'ok');
  assert.equal(core.auditEquation({ type: 'set', vals: [], prompt: 'Solve: $$|2x + 8|=4$$' }).status, 'fail');
  assert.equal(core.auditEquation({ type: 'fields', fields: [{ name: 'x', ans: 6 }, { name: 'y', ans: 2 }], prompt: 'Solve the system: $$\\begin{aligned}x+y&=8\\\\x-y&=4\\end{aligned}$$' }).status, 'ok');
  assert.equal(core.auditEquation({ type: 'fields', fields: [{ name: 'x', ans: 5 }, { name: 'y', ans: 2 }], prompt: 'Solve the system: $$\\begin{aligned}x+y&=8\\\\x-y&=4\\end{aligned}$$' }).status, 'fail');
  assert.equal(core.auditEquation({ type: 'num', val: 1, prompt: 'What is $2+3$?' }).status, 'skip');
});

t('marking: roots that satisfy the equation are accepted even when the stored reference is wrong', () => {
  assert.equal(core.check(badItem, '14/3, 1').ok, true);
  assert.equal(core.check(badItem, '1, 14/3').ok, true, 'order does not matter');
  assert.equal(core.check(badItem, '1').ok, false, 'a partial set is not enough');
  assert.equal(core.check(badItem, '2, 3').ok, false, 'roots that do not satisfy it are still wrong');
  assert.equal(core.check(badItem, '5/3, 4').ok, true, 'a student who matched the old reference is not penalised either');
});

t('marking: a correct reference marks exactly as before', () => {
  assert.equal(core.check(goodItem, '14/3, 1').ok, true);
  assert.equal(core.check(goodItem, '1').ok, false);
  assert.equal(core.check(goodItem, '5/3, 4').ok, false);
  const num = { type: 'num', val: 3, tol: 0.01, prompt: 'Solve: $$2x+1=7$$' };
  assert.equal(core.check(num, '3').ok, true);
  assert.equal(core.check(num, '4').ok, false);
});

function freshDb() { const db = new DatabaseSync(':memory:'); questions.init(db); return db; }
const row = (db, fp) => db.prepare('SELECT status FROM questions WHERE fingerprint = ?').get(fp).status;

t('boot sweep: stored items with a contradicted answer are retired; good items and manual fixes are kept', () => {
  const db = freshDb();
  const ins = db.prepare(`INSERT INTO questions (skill_id, unit, type, prompt, prompt_text, steps, data, fingerprint, created_at, source, status, kp)
    VALUES ('quad-factor', 'c0', 'set', ?, ?, '[]', ?, ?, 1, ?, 'active', 1)`);
  ins.run(badItem.prompt, badItem.prompt, JSON.stringify(badItem), 'bad-gen', 'generated');
  ins.run(badItem.prompt + ' ', badItem.prompt, JSON.stringify(badItem), 'bad-man', 'manual');
  ins.run(goodItem.prompt + '  ', goodItem.prompt, JSON.stringify(goodItem), 'good-gen', 'generated');
  ins.run('Name the shape', 'Name the shape', JSON.stringify({ type: 'num', val: 1, prompt: 'Name the shape' }), 'not-eq', 'generated');
  const retired = questions.retireWrongAnswers(db);
  assert.equal(retired.length, 2);
  assert.equal(row(db, 'bad-gen'), 'deleted');
  assert.equal(row(db, 'bad-man'), 'hidden');
  assert.equal(row(db, 'good-gen'), 'active');
  assert.equal(row(db, 'not-eq'), 'active');
  assert.deepEqual(questions.retireWrongAnswers(db), [], 'idempotent');
  db.close();
});

t('flagWrongAnswer hides one active question and is a no-op the second time', () => {
  const db = freshDb();
  const id = Number(db.prepare(`INSERT INTO questions (skill_id, unit, type, prompt, prompt_text, steps, data, fingerprint, created_at, source, status, kp)
    VALUES ('quad-factor', 'c0', 'set', 'p', 'p', '[]', '{}', 'fp-x', 1, 'generated', 'active', 1)`).run().lastInsertRowid);
  assert.equal(questions.flagWrongAnswer(db, id), true);
  assert.equal(questions.flagWrongAnswer(db, id), false);
  assert.equal(db.prepare('SELECT status FROM questions WHERE id = ?').get(id).status, 'hidden');
  db.close();
});

for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
