// TOG-41 gap KPs: each new KP has a generator branch and a lesson at its own
// position, the lesson is complete, records where its method and structure
// came from, and every generated item computes a checkable answer.
'use strict';
const assert = require('node:assert/strict');
const core = require('../public/core.js');
const CapsGen = require('../public/caps-gen.js');
const KpLessons = require('../public/kp-lessons.js');
const GAPS = require('../public/kp-lessons-gaps.js');
const { CAPS_KPS } = require('../caps-kps.js');
const questions = require('../questions.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (err) { results.push(['FAIL', name, err.message]); } }
const plain = s => String(s).replace(/<[^>]+>/g, '');
const entries = () => Object.entries(GAPS).flatMap(([id, list]) => list.map((L, kp) => L && { id, kp, L }).filter(Boolean));

t('every gap lesson sits at a KP of its topic and is named after it', () => {
  assert.ok(entries().length >= 1);
  for (const { id, kp, L } of entries()) {
    assert.ok(CAPS_KPS[id] && CAPS_KPS[id][kp], `${id} kp${kp} is a KP`);
    assert.equal(L.title, CAPS_KPS[id][kp].name, `${id} kp${kp} title`);
    assert.equal(KpLessons.get(id, kp), L, `${id} kp${kp} served by get()`);
    assert.equal(CapsGen.BRANCHED[id], CAPS_KPS[id].length, `${id} has a generator branch per KP`);
  }
});

t('every gap lesson step is complete: words, explanation, reasons, three examples, tip', () => {
  for (const { id, kp, L } of entries()) for (const S of L.steps) {
    const w = `${id} kp${kp}`;
    assert.ok(S.words.length >= 2 && S.words.every(([a, d]) => a && d.length > 20), w + ' words');
    assert.ok(plain(S.explain).length > 200, w + ' explain');
    assert.ok(S.reasons.length >= 2, w + ' reasons');
    assert.ok(S.examples.length >= 3, w + ' examples');
    for (const e of S.examples) assert.ok(e.q && e.rows.length && e.answer, w + ' example ' + e.q);
    assert.ok(S.tip.length > 60, w + ' tip');
  }
});

t('every gap lesson records its provenance: the memos for method, open sources for structure only', () => {
  for (const { id, kp, L } of entries()) for (const S of L.steps) {
    const src = S.sources.join(' | ');
    assert.match(src, /marking memoranda/, `${id} kp${kp} cites the memos`);
    assert.match(src, /Siyavula.*\(CC BY\)/, `${id} kp${kp} cites Siyavula (CC BY)`);
    assert.doesNotMatch(src, /universit/i, `${id} kp${kp} names no university`);
  }
});

t('every new KP generates items with a checkable answer', () => {
  for (const { id, kp } of entries()) for (let i = 0; i < 40; i++) {
    const q = CapsGen.GENERATORS[id](kp);
    assert.ok(q && q.prompt && q.type && q.steps && q.steps.length, `${id} kp${kp} incomplete`);
    if (q.type === 'mc') assert.equal(q.options.filter(o => o.ok).length, 1, `${id} kp${kp} one right option`);
    if (q.type === 'mc') assert.equal(new Set(q.options.map(o => o.tex)).size, q.options.length, `${id} kp${kp} distinct options: ${q.options.map(o => o.tex)}`);
    const inp = q.type === 'mc' ? q.options.findIndex(o => o.ok) : q.type === 'fields' ? q.fields.map(f => String(f.ans)) : q.type === 'geom' ? q.chain : q.ans;
    const r = core.check(q, inp);
    assert.ok(r && r.ok, `${id} kp${kp}: ${q.ans} does not check (${r && r.err})`);
    questions.normalizeQuestion(q);
  }
});

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) process.exit(1);
