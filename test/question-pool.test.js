// A staged topic's key point must never run out of questions mid-session.
// Live bug (30 Nov 2026): euc-proportion kp 1 has a single fixed prompt, and the
// seeded copy of it was stored with kp NULL, so the kp-filtered pool was empty and
// INSERT OR IGNORE could never add it: "No questions are available for that topic yet."
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const bank = require('../questions.js');
const catalog = require('../catalog.js');
const core = require('../public/core.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name, e.message]); }
}
function quietly(fn) {
  const warn = console.warn, warns = [];
  console.warn = (...a) => warns.push(a.join(' '));
  try { return { value: fn(), warns }; } finally { console.warn = warn; }
}
function freshDb() { const db = new DatabaseSync(':memory:'); bank.init(db); return db; }
function storeAsLegacy(db, skillId, question) {
  // Same shape as a pre-key-point seed row: kp NULL.
  db.prepare(`INSERT INTO questions (skill_id, unit, type, prompt, prompt_text, steps, data, fingerprint, created_at, source, status, kp)
    VALUES (?, ?, ?, ?, ?, '[]', ?, ?, 0, 'generated', 'active', NULL)`)
    .run(skillId, core.SKM[skillId].unit, question.type, question.prompt, bank.searchText(question),
      JSON.stringify(bank.serialize(skillId, question)), bank.fingerprint(question.prompt));
}

t('kp 1 of Proportionality loads when its only prompt was seeded without a kp', () => {
  const db = freshDb();
  db.prepare("DELETE FROM questions WHERE skill_id = 'euc-proportion'").run();
  // kp 1 now varies its numbers (TOG-33), so pin the generator to one prompt to
  // keep the single-prompt case this test is about.
  const skill = core.SKM['euc-proportion'], gen = skill.gen;
  const only = gen(1);
  skill.gen = k => (k === 1 ? structuredClone(only) : gen(k));
  storeAsLegacy(db, 'euc-proportion', only);
  let q;
  try { q = bank.next(db, 'euc-proportion', [], { kp: 1 }); } finally { skill.gen = gen; }
  assert.ok(q, 'expected a question, got none');
  assert.equal(q.fingerprint, bank.fingerprint(only.prompt));
  const row = db.prepare("SELECT kp FROM questions WHERE skill_id = 'euc-proportion' AND fingerprint = ?").get(q.fingerprint);
  assert.equal(row.kp, 1, 'the reused row is tagged with its key point');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM questions WHERE skill_id = 'euc-proportion'").get().n, 1, 'no duplicate row');
});

t('a key point whose questions were all seen repeats one instead of failing', () => {
  const db = freshDb();
  const first = bank.next(db, 'euc-proportion', [], { kp: 1 });
  assert.ok(first);
  const again = bank.next(db, 'euc-proportion', [first.fingerprint], { kp: 1 });
  assert.ok(again, 'expected a repeat, got none');
});

t('a key point with no questions at all falls back to the topic, with a warning', () => {
  const db = freshDb();
  const skill = core.SKM['euc-proportion'];
  const gen = skill.gen;
  db.prepare("DELETE FROM questions WHERE skill_id = 'euc-proportion' AND (kp IS NULL OR kp <> 0)").run();
  bank.next(db, 'euc-proportion', [], { kp: 0 });
  skill.gen = k => { if (k === 1) throw new Error('no generator for kp 1'); return gen(k); };
  try {
    const { value, warns } = quietly(() => bank.next(db, 'euc-proportion', [], { kp: 1 }));
    assert.ok(value, 'expected a topic question, got none');
    assert.equal(value.skillId, 'euc-proportion');
    assert.ok(warns.some(w => w.includes('euc-proportion') && w.includes('kp 1')), 'logs a warning');
  } finally { skill.gen = gen; }
});

t('every course topic and key point has a question after a normal seed', () => {
  const db = freshDb();
  bank.seed(db, 8);
  const empty = [];
  let checked = 0;
  const { warns } = quietly(() => {
    for (const c of catalog.courses(db)) {
      for (const topic of catalog.learner(db, c.id).topics) {
        const kps = topic.staged ? topic.kps.map((_, i) => i) : [undefined];
        for (const kp of kps) {
          checked++;
          if (!bank.next(db, topic.id, [], { kp })) empty.push(`${c.id}/${topic.id}${kp == null ? '' : ' kp ' + kp}`);
        }
      }
    }
  });
  assert.ok(checked > 100, 'scanned ' + checked);
  assert.deepEqual(empty, [], 'empty pools: ' + empty.join(', '));
  assert.deepEqual(warns.filter(w => w.includes('empty pool')), []);
});

t('a session skips a topic that has no question instead of stopping', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const step = html.slice(html.indexOf('async function sessionStep'), html.indexOf('finally{sessBusy=false}'));
  assert.match(step, /sess\.noQ=\[\.\.\.\(sess\.noQ\|\|\[\]\),it\.id\]/);
  assert.match(step, /console\.warn\('\[session\] no question for'/);
  assert.match(step, /setTimeout\(sessionStep,0\)/);
  const pick = html.slice(html.indexOf('function nextItem'), html.indexOf('const KIND='));
  for (const part of ['shore:shoreQueue()', 'repairs:repairList()', ',ok,', 'isDue(id)&&ok(id)', 'recommended([...sess.tried,...noQ])'])
    assert.ok(pick.includes(part), 'nextItem skips no-question topics: ' + part);
  // Shore-ups, repairs and fluency go through session-plan.js, which drops topics ok() rejects.
  const plan = require('../public/session-plan.js');
  const ok = id => id !== 'empty';
  const sess = { n: 0, max: 12, repTries: {}, fluency: ['empty', 'f'] };
  assert.equal(plan.next(sess, { shore: [{ id: 'empty' }, { id: 's' }], repairs: [], ok }).id, 's');
  assert.equal(plan.next(sess, { shore: [], repairs: [{ id: 'empty' }, { id: 'r' }], ok }).id, 'r');
  assert.equal(plan.next(sess, { shore: [], repairs: [], ok }).id, 'f');
});

let failed = 0;
for (const [s, name, msg] of results) { console.log(`${s === 'ok' ? 'ok  ' : 'FAIL'} ${name}${msg ? ' — ' + msg : ''}`); if (s !== 'ok') failed++; }
console.log(`\nquestion-pool: ${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
