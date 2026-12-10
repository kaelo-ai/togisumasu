'use strict';
// TOG-51: the statement-and-reason ladder (euc-proof-chains). Generation, marking and
// review scheduling for the topic that teaches the proof format past papers expect.
const tmpDir = require('./tmpdir.js');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const core = require('../public/core.js');
const Mastery = require('../public/mastery.js');
const CapsGen = require('../public/caps-gen.js');
const PC = require('../public/proof-chains.js');
const caps = require('../caps.js');
const { CAPS_KPS } = require('../caps-kps.js');
const data = require('../mastery-data.js');
const questions = require('../questions.js');
const catalog = require('../catalog.js');
const KpLessons = require('../public/kp-lessons.js');
require('../public/geo-key-ideas.js');
const GeoAnim = require('../public/geo-anim.js');
require('../public/geo-anim-ki-euclid.js');

const ID = 'euc-proof-chains';
const CH = CapsGen.CHAINS;
const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (err) { results.push(['FAIL', name, err.message]); }
}
// Seeded Math.random, so a sweep visits every row of every template.
function seeded(fn, s = 0x5EED51) {
  const real = Math.random;
  Math.random = () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = real; }
}
const answerOf = q => q.type === 'mc' ? q.options.findIndex(o => o.ok) : q.chain;

// ---- the topic ---------------------------------------------------------------
t('the topic sits first in Unit 10, after euc-revision, with five rungs as knowledge points', () => {
  const topic = caps.TOPICS.find(x => x.id === ID);
  assert.ok(topic, 'in caps.TOPICS');
  assert.equal(topic.unit, 'c10');
  assert.deepEqual(topic.pre, ['euc-revision']);
  assert.equal(caps.TOPICS.filter(x => x.unit === 'c10')[0].id, ID);
  assert.deepEqual(CAPS_KPS[ID].map(k => k.name), ['Pick the reason for a statement', 'Pick the statement a reason proves', 'Fill in the missing row', 'Put the rows in order', 'Write the whole chain']);
  assert.equal(CapsGen.BRANCHED[ID], PC.RUNGS.length);
  assert.deepEqual(data.TOPIC_KEY_PREREQS[ID], ['euc-revision']);
  // A bridge, not a gate: nothing else needs it, so mastered circle topics never lock.
  for (const other of caps.TOPICS) assert.ok(!(other.pre || []).includes(ID), other.id + ' must not require ' + ID);
});

// ---- generation ----------------------------------------------------------------
t('every rung on every template generates an item that marks its own answer right', () => {
  seeded(() => {
    for (let rung = 0; rung < PC.RUNGS.length; rung++) for (const key of CH.KEYS) for (let row = 0; row < 4; row++) for (let n = 0; n < 6; n++) {
      const q = CH.item(rung, { key, row });
      const tag = `${key} rung ${rung} row ${row}`;
      assert.equal(q.kp, rung, tag);
      assert.equal(q.genRev, PC.REV, tag);
      assert.deepEqual(q.ladder, { rung: PC.RUNGS[rung], template: key }, tag);
      assert.ok(/<svg/i.test(q.prompt), tag + ' draws the diagram');
      assert.ok(q.steps.length >= 3 && q.steps.every(s => /\(.+\)\.$/.test(s)), tag + ' steps carry reasons');
      assert.equal(core.check(q, answerOf(q)).ok, true, tag);
      questions.normalizeQuestion(q);
      if (rung <= 2) assert.equal(q.type, 'mc', tag);
      else assert.equal(q.type, 'geom', tag);
    }
  });
});

t('the generator serves the rung asked for, and the bank revision is chains-v1', () => {
  for (let kp = 0; kp < PC.RUNGS.length; kp++) for (let i = 0; i < 10; i++) assert.equal(CapsGen.GENERATORS[ID](kp).kp, kp);
  assert.equal(questions.GEN_REVISIONS ? questions.GEN_REVISIONS[ID] : 'chains-v1', 'chains-v1');
});

t('diagrams mark every given: ticks for equal sides, arrows for parallels, numbers for split angles', () => {
  seeded(() => {
    for (const key of CH.KEYS) for (let n = 0; n < 30; n++) {
      const T = CH.TEMPLATES[key]();
      const f = T.figSpec;
      const given = T.given;
      if (/AB=AC/.test(given)) assert.deepEqual((f.ticks || []).map(x => x[0]).sort(), ['AB', 'AC'], key + ' ticks');
      const par = [...given.matchAll(/([A-Z]{2})\\parallel ([A-Z]{2})/g)];
      for (const [, a, b] of par) for (const s of [a, b]) assert.ok((f.arrows || []).some(([seg]) => seg === s), `${key} arrow on ${s}`);
      if (key === 'parallelogram') assert.equal((f.arrows || []).length, 4, 'both pairs of sides carry arrows');
      // Every numbered angle a row or the givens name (X̂₂) is drawn at X with its number.
      const text = given + T.goal + T.rows.map(r => r.s).join(' ');
      for (const [, v, k] of text.matchAll(/\\hat\{([A-Z])\}_(\d)/g)) {
        assert.ok(f.arcs.some(([abc, lab]) => abc[1] === v && (lab === k || /°/.test(lab) || lab === '?')), `${key}: ${v}${k} is not marked`);
      }
      // Every angle a row uses is drawn at its vertex.
      for (const [, v] of text.matchAll(/\\hat\{([A-Z])\}/g)) assert.ok(f.arcs.some(([abc]) => abc[1] === v), `${key}: no arc at ${v}`);
      assert.ok(f.arcs.some(a => a[2] && a[2].ask) || f.arcs.some(a => a[1] === '?'), key + ' marks the angle asked for');
    }
  });
});

t('no wrong statement is accidentally true, on any random figure', () => {
  const val = s => { const m = String(s).match(/^\$\\hat\{([A-Z])\}(?:_(\d))?=(?:.*=)?(\d+)\^\\circ\$$/); return m ? [m[1] + (m[2] || ''), +m[3]] : null; };
  seeded(() => {
    for (const key of CH.KEYS) for (let n = 0; n < 200; n++) {
      const T = CH.TEMPLATES[key]();
      for (const [i, row] of T.rows.entries()) {
        const right = val(row.s);
        if (right) assert.equal(T.truth[right[0]], right[1], `${key} row ${i + 1} is itself right`);
        for (const [s, why] of row.wrongS.concat(T.extraS)) {
          const v = val(s);
          // Restating a given is true but does not move the proof on; its why must say so.
          if (v && T.given.includes(s.slice(1, -1))) { assert.ok(/given/.test(why), s); continue; }
          if (v && T.truth[v[0]] != null) assert.notEqual(T.truth[v[0]], v[1], `${key}: “${s}” is true here`);
        }
        assert.ok(!row.wrongR.some(([r]) => r === row.r), `${key} row ${i + 1} lists its own reason as wrong`);
        // A wrong statement must not be another row that the same reason proves (two right answers).
        for (const [s] of row.wrongS) assert.ok(!T.rows.some(o => o.s === s), `${key} row ${i + 1}: “${s}” is another row`);
      }
    }
  });
});

t('the past-paper memo answer is not copied into the ladder (2019 Nov P2 Q8.1.1 stays a past-paper item)', () => {
  seeded(() => {
    for (const key of CH.KEYS) for (let n = 0; n < 30; n++) {
      const T = CH.TEMPLATES[key]();
      assert.ok(!/QW|RK/.test(T.given + T.rows.map(r => r.r).join(' ')), key);
    }
  });
});

// ---- marking -------------------------------------------------------------------
t('a wrong multiple-choice option says what is wrong with it', () => {
  seeded(() => {
    for (let rung = 0; rung <= 2; rung++) for (const key of CH.KEYS) for (let row = 0; row < 4; row++) {
      const q = CH.item(rung, { key, row });
      assert.equal(q.options.filter(o => o.ok).length, 1);
      assert.equal(new Set(q.options.map(o => o.tex)).size, q.options.length, `${key} rung ${rung}: options repeat`);
      q.options.forEach((o, i) => {
        if (o.ok) return;
        const r = core.check(q, i);
        assert.equal(r.ok, false);
        assert.ok(r.why && r.why.length > 20, `${key} rung ${rung} option ${i} has no why`);
      });
    }
  });
});

function geomItem(rung, key) {
  return seeded(() => CH.item(rung, { key }), 0xAB51 + rung);
}
const verdict = (q, chain) => core.check(q, chain);
const reorder = (q, order) => order.map(i => q.chain[i]);

t('order rung: any order that respects the dependencies is right', () => {
  const q = geomItem(3, 'parallelogram');
  assert.ok(q.paired && q.anyOrder);
  // Rows 1 and 2 need only the givens, so they can swap.
  assert.equal(verdict(q, reorder(q, [1, 0, 2, 3])).ok, true);
  assert.equal(verdict(q, q.chain).ok, true);
  // Every statement's reason is paired, so the UI can add whole rows.
  for (const c of q.chain) assert.equal(q.pairs[c.statement], c.reason);
});

t('order rung: a row placed before the row it needs is named, with what it is waiting for', () => {
  const q = geomItem(3, 'parallelogram');
  const r = verdict(q, reorder(q, [0, 2, 1, 3]));
  assert.equal(r.ok, false);
  assert.ok(/^Row 2/.test(r.why) && /not written above it yet/.test(r.why), r.why);
  assert.equal(r.per[0], true);
  assert.equal(r.per[1], false);
});

t('order rung: a missing row or a repeated row is named', () => {
  const q = geomItem(3, 'bowtie');
  const short = verdict(q, q.chain.slice(0, 3));
  assert.equal(short.ok, false);
  assert.ok(/missing|still needs|not finished|left out/i.test(short.why), short.why);
  const rep = verdict(q, [q.chain[0], q.chain[0], ...q.chain.slice(1)]);
  assert.equal(rep.ok, false);
  assert.ok(/twice|again|already/i.test(rep.why), rep.why);
});

t('build rung: a distractor statement is named with why it does not belong', () => {
  const q = geomItem(4, 'parallelogram');
  const extra = q.statements.find(s => !q.chain.some(c => c.statement === s.id));
  assert.ok(extra, 'has a distractor statement');
  const r = verdict(q, [{ statement: extra.id, reason: q.chain[0].reason }, ...q.chain]);
  assert.equal(r.ok, false);
  assert.equal(r.per[0], false);
  assert.ok(r.why.includes(q.whyNot[extra.id]), r.why);
});

t('build rung: the right statement with the wrong reason is named with why the reason does not fit', () => {
  const q = geomItem(4, 'iso-parallel');
  const target = q.chain[2];
  const key = Object.keys(q.whyNot).find(k => k.startsWith(target.statement + '|') && q.reasons.some(r => r.text === k.split('|')[1]));
  const chain = q.chain.slice();
  let r;
  if (key) {
    const wrong = q.reasons.find(x => x.text === key.split('|')[1]);
    chain[2] = { statement: target.statement, reason: wrong.id };
    r = verdict(q, chain);
    assert.ok(r.why.includes(q.whyNot[key]), r.why);
  } else {
    const wrong = q.reasons.find(x => x.id !== target.reason);
    chain[2] = { statement: target.statement, reason: wrong.id };
    r = verdict(q, chain);
  }
  assert.equal(r.ok, false);
  assert.equal(r.per[2], false);
  assert.ok(/^Row 3/.test(r.why) && /reason/i.test(r.why), r.why);
});

t('build rung: the exact right chain passes and the past-paper exact-chain marking is untouched', () => {
  for (const key of CH.KEYS) { const q = geomItem(4, key); assert.equal(verdict(q, q.chain).ok, true, key); }
  // An item without anyOrder (past papers, other geometry) still needs the memo order.
  const q = geomItem(4, 'parallelogram');
  const plain = { ...q, anyOrder: false, deps: null };
  assert.equal(verdict(plain, reorder(q, [1, 0, 2, 3])).ok, false);
});

// ---- reviews -------------------------------------------------------------------
const dir = tmpDir('togisumasu-chains-');
const db = new DatabaseSync(path.join(dir, 't.sqlite'));
catalog.init(db);
questions.init(db);
const course = catalog.learner(db, 'gr12-caps');
const NOW = 7_000_000_000_000;
const mastered = (a = 0) => Mastery.asSkill({ lv: 2, a, c: a, s: 3, due: NOW + 5 * 86400000, last: NOW - 86400000 });

t('the CAPS course stages the topic with its five knowledge points', () => {
  const topic = course.topics.find(x => x.id === ID);
  assert.ok(topic && topic.staged, 'staged');
  assert.equal(Mastery.stagedKps(topic).length, 5);
  assert.ok(topic.core, 'offered as core exam work');
});

t('reviews of a mastered topic rotate through every knowledge point, not just the first', () => {
  for (const id of [ID, 'euc-revision', 'euc-proportion', 'euc-similar']) {
    const topic = course.topics.find(x => x.id === id);
    const n = Mastery.stagedKps(topic).length;
    const seen = new Set();
    for (let a = 0; a < n; a++) {
      const p = Mastery.writeSkill(Mastery.emptyProgress(), id, mastered(a));
      seen.add(Mastery.questionKp(p, id, course).position);
    }
    assert.equal(seen.size, n, id + ' reviews reach every knowledge point');
  }
  // Learning (not yet mastered) still follows the lesson order.
  const p = Mastery.writeSkill(Mastery.emptyProgress(), ID, Mastery.asSkill({ lv: 0, a: 3, kp: 2 }));
  assert.equal(Mastery.questionKp(p, ID, course).position, Mastery.currentKp(p, ID, course).position);
});

t('answering reviews moves the next review to another rung of the ladder', () => {
  let p = Mastery.writeSkill(Mastery.emptyProgress(), ID, mastered(0));
  const rungs = [];
  for (let i = 0; i < 5; i++) {
    rungs.push(Mastery.questionKp(p, ID, course).position);
    p = Mastery.applyAnswer(p, { id: ID, ok: true, mode: 'review', now: NOW + i * 1000 }, course).progress;
  }
  assert.equal(new Set(rungs).size, 5, rungs.join(','));
});

t('a learner who already mastered geometry keeps it, and the ladder opens as new work', () => {
  let p = Mastery.emptyProgress();
  for (const id of ['euc-revision', 'euc-proportion', 'euc-similar']) p = Mastery.writeSkill(p, id, mastered(4));
  p = Mastery.migrateProgress(p) || p;
  for (const id of ['euc-revision', 'euc-proportion', 'euc-similar']) {
    assert.ok(Mastery.skillOf(p, id).lv > 0, id + ' kept');
    assert.ok(Mastery.isCourseMastered(p, id, course), id + ' still counts as mastered');
  }
  assert.deepEqual(Mastery.missingCoursePrereqs(p, ID, course), []);
  assert.equal(Mastery.isOpenForNew(p, ID, course, NOW, 'gr12-caps'), true);
});

t('the question bank serves each rung on request and keeps the feedback fields', () => {
  for (let kp = 0; kp < 5; kp++) {
    const q = questions.next(db, ID, [], { kp });
    assert.ok(q, 'kp ' + kp);
    assert.equal(q.kp, kp);
    assert.equal(core.check(q, answerOf(q)).ok, true);
    if (q.type === 'mc') assert.ok(q.options.some(o => !o.ok && o.why), 'kp ' + kp + ' keeps whys');
    else { assert.ok(q.deps && q.anyOrder, 'kp ' + kp + ' keeps deps'); if (kp === 3) assert.ok(q.paired && q.pairs); }
  }
});

// ---- lessons -------------------------------------------------------------------
t('the lessons teach the format step by step, with a key idea and Togi’s own animation first', () => {
  const L = KpLessons.LESSONS[ID];
  assert.equal(L.length, 5);
  assert.deepEqual(L.map(l => l.title), CAPS_KPS[ID].map(k => k.name));
  const first = L[0].steps[0];
  assert.ok(/statement/i.test(first.explain) && /reason/i.test(first.explain) && /mark/i.test(first.explain));
  assert.deepEqual(first.anims, ['chain-build']);
  assert.ok(GeoAnim.SCENES['chain-build'], 'chain-build scene is registered');
  assert.ok(first.examples.some(e => e.build), 'a worked chain revealed row by row');
  for (const lesson of L) for (const S of lesson.steps) {
    assert.ok(S.key && S.key.rule && S.key.use && S.key.look.length, `${lesson.title} / ${S.title} key idea`);
    assert.ok(S.examples.length >= 3, S.title + ' examples');
    assert.ok((S.sources || []).length, S.title + ' sources');
    for (const e of S.examples) {
      assert.ok(/<svg/i.test(e.fig()), `${S.title} / ${e.level} diagram`);
      for (const [s, r] of e.rows) { assert.ok(s && !/\$/.test(s), `${e.level}: row TeX without dollars`); assert.ok(r, `${e.level}: every row has a reason`); }
    }
  }
  assert.ok(!/universit/i.test(JSON.stringify(L)), 'no university names');
});

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(`\nproof-chains: ${results.length - failed.length} passed, ${failed.length} failed`);
db.close();
try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
if (failed.length) process.exit(1);
