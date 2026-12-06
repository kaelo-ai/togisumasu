// TOG-43: picture questions for Graphs of basic functions and Transformations of graphs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../public/core.js');
const CapsGen = require('../public/caps-gen.js');
const bank = require('../questions.js');
const { GQ, LAY } = CapsGen;
const { onCurve, decodeWin } = GQ;

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

const N = 150;
const KINDS = ['eq2graph', 'graph2eq', 'feature', 'readbase', 'tf-graph2eq', 'tf-hk', 'tf-eq2graph'];
const GENS = { gqEqToGraph: [['lin', 'sq', 'inv']], gqGraphToEq: [['lin', 'sq', 'inv']], gqFeature: [], gqLinQuad: [], gqReadBase: [], gqTfGraphToEq: [], gqTfHK: [], gqTfEqToGraph: [] };
const GENS2 = { gqEqToGraph: [['exp', 'dec']], gqGraphToEq: [['exp', 'dec']] };
const all = [];
for (const [name, args] of Object.entries(GENS)) for (let i = 0; i < N; i++) all.push([name, GQ[name](...args)]);
for (const [name, args] of Object.entries(GENS2)) for (let i = 0; i < N; i++) all.push([name, GQ[name](...args)]);

const svgsIn = html => String(html).match(/<svg[\s\S]*?<\/svg>/g) || [];
const solidPts = q => q.meta.pts;

t('every generator makes a valid, storable question with exactly one correct choice', () => {
  for (const [name, q] of all) {
    const n = bank.normalizeQuestion(Object.assign({}, q));
    assert.ok(q.steps.length >= 2 && q.hint, name + ' has steps and a hint');
    if (q.type === 'mc') {
      assert.equal(q.options.filter(o => o.ok).length, 1, name + ': one correct option');
      assert.equal(n.options.filter(o => o.ok).length, 1);
      q.options.forEach((o, i) => { if (o.fig) assert.ok(n.options[i].fig === o.fig, name + ': the picture survives storage'); });
      const i = q.options.findIndex(o => o.ok);
      assert.equal(core.check(q, i).ok, true);
      assert.equal(core.check(q, (i + 1) % q.options.length).ok, false);
    } else if (q.type === 'num') {
      assert.equal(core.check(q, String(q.ans)).ok, true, name + ': the stated answer is accepted');
      assert.equal(core.check(q, String(q.val + 1)).ok, false);
    } else if (q.type === 'fields') {
      assert.equal(core.check(q, q.fields.map(f => String(f.ans))).ok, true);
    }
  }
});

t('the choices of every picture question are four different things', () => {
  for (const [name, q] of all.filter(([, q]) => q.type === 'mc')) {
    assert.equal(q.options.length, 4, name);
    assert.equal(new Set(q.options.map(o => o.tex)).size, 4, name + ': distinct texts ' + q.options.map(o => o.tex).join(' | '));
    if (q.options.some(o => o.fig)) {
      assert.ok(q.options.every(o => o.fig), name + ': every choice has a picture');
      assert.equal(new Set(q.options.map(o => o.fig)).size, 4, name + ': distinct pictures');
      assert.ok(q.options.every(o => !/[$<>"\\]/.test(o.tex)), name + ': picture descriptions are plain words');
    }
  }
});

t('the correct picture passes through the expected points and every wrong one visibly misses', () => {
  for (const [name, q] of all.filter(([, q]) => q.meta && q.meta.alts)) {
    assert.ok(q.options.every(o => o.fig));
    for (const o of q.options) {
      const hits = solidPts(q).map(([x, y]) => onCurve(o.fig, 'ga-k2', x, y, 0.15));
      if (o.ok) assert.ok(hits.every(Boolean), name + ': correct graph misses a point ' + q.prompt);
      else assert.ok(solidPts(q).some(([x, y]) => !onCurve(o.fig, 'ga-k2', x, y, 0.4)), name + ': a wrong graph is too close to the right one: ' + o.tex);
    }
  }
});

t('graphs drawn in the question pass through the points the answer is built from', () => {
  for (const [name, q] of all.filter(([, q]) => q.meta && q.meta.svg)) {
    for (const [x, y] of solidPts(q)) assert.ok(onCurve(q.meta.svg, 'ga-k2', x, y, 0.15), `${name}: (${x}; ${y}) is not on the drawn graph`);
    assert.ok(q.prompt.includes(q.meta.svg), name + ': the prompt carries the picture');
  }
});

t('transform questions: h and k asked for are the corner of the solid graph, and f is drawn faded', () => {
  for (let i = 0; i < N; i++) {
    const q = GQ.gqTfHK(), [h, k] = q.meta.pts[0];
    assert.deepEqual(q.fields.map(f => f.ans), [h, k]);
    assert.ok(/ga-dash ga-f/.test(q.meta.svg), 'f is drawn faded');
    assert.ok(/f\(x\)/.test(q.meta.svg) && /g\(x\)/.test(q.meta.svg), 'f and g are named in the picture');
  }
});

t('sign traps: the flipped bracket and the missing reflection are always among the wrong choices', () => {
  const body = tex => tex.replace(/^\$g\(x\)=/, '').replace(/\$$/, '');
  for (let i = 0; i < N; i++) {
    const q = GQ.gqTfGraphToEq(), right = body(q.options.find(o => o.ok).tex), wrong = q.options.filter(o => !o.ok).map(o => body(o.tex));
    const neg = s => s.startsWith('-'), unneg = s => s.replace(/^-/, '');
    assert.ok(wrong.some(w => neg(w) !== neg(right) && unneg(w) === unneg(right)), 'reflection mistake: ' + right + ' vs ' + wrong);
    assert.ok(wrong.some(w => neg(w) === neg(right) && w.replace(/[+-] \d+$/, '') !== right.replace(/[+-] \d+$/, '') && /[+-] \d+$/.exec(w)[0] === /[+-] \d+$/.exec(right)[0]), 'shift direction mistake: ' + right + ' vs ' + wrong);
  }
});

t('labels never touch curves, axes, dots or each other in any question or choice picture', () => {
  for (const [name, q] of all) {
    const svgs = svgsIn(q.prompt).concat((q.options || []).flatMap(o => o.fig ? [o.fig] : []));
    for (const svg of svgs) {
      const w = LAY.read(svg);
      w.texts.forEach((a, i) => {
        const b = LAY.grow(a, 0.5);
        for (const [p, s] of w.segs) assert.ok(!LAY.segTouchesBox(p, s, b), `${name}: “${a.t}” touches a line`);
        for (const d of w.dots) assert.ok(!LAY.boxesTouch(b, { x0: d.x - d.r, y0: d.y - d.r, x1: d.x + d.r, y1: d.y + d.r }), `${name}: “${a.t}” touches a dot`);
        w.texts.forEach((o, j) => { if (j !== i) assert.ok(!LAY.boxesTouch(b, o), `${name}: “${a.t}” touches “${o.t}”`); });
        const win = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
        assert.ok(a.x0 >= 0 && a.y0 >= 0 && a.x1 <= +win[1] && a.y1 <= +win[2], `${name}: “${a.t}” is inside the picture`);
      });
    }
  }
});

t('pictures are well-formed and small enough to store', () => {
  for (const [name, q] of all) {
    const svgs = svgsIn(q.prompt).concat((q.options || []).flatMap(o => o.fig ? [o.fig] : []));
    for (const svg of svgs) {
      assert.ok(svg.length < 12000, name + ': picture size ' + svg.length);
      assert.ok(/role="img" aria-label="[^"<>]+"/.test(svg), name + ': the picture is described');
      assert.ok(!/NaN|undefined|Infinity/.test(svg), name + ': no bad numbers');
      assert.equal((svg.match(/<svg/g) || []).length, 1);
      const w = decodeWin(svg); assert.ok(w.ux > 0 && w.uy > 0);
    }
    assert.ok(q.prompt.length < 16000, name + ': prompt length');
  }
});

t('the app draws figure choices as a labelled 2x2 grid of buttons', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /class="opts\$\{q\.options\.some\(o=>o\.fig\)\?' figopts':''\}"/);
  assert.match(html, /class="opt hasfig"[^`]*aria-label="Graph \$\{'ABCD'\[i\]\}: \$\{esc\(o\.tex\)\}"/);
  assert.match(html, /\.opts\.figopts\{grid-template-columns:1fr 1fr\}/);
  assert.match(html, /\.opt\.hasfig\{[^}]*min-height:44px/);
  assert.match(html, /\.gfig,\.optfig\{--ga1:/);
  assert.match(html, /function ansDisplay\(q\)\{if\(q\.type==='mc'\)\{const i=[^}]*o\.fig\?/);
  assert.match(html, /function givenText\(q,inp\)\{[^}]*o\.fig\?/);
});

t('Graphs of basic functions: every key point mixes picture and text questions', () => {
  const gen = CapsGen.GENERATORS['basic-graphs'];
  for (let kp = 0; kp < 3; kp++) {
    let pics = 0, text = 0;
    for (let i = 0; i < 300; i++) { const q = gen(kp); if (/<svg/.test(q.prompt) || (q.options || []).some(o => o.fig)) pics++; else text++; }
    assert.ok(pics > 60 && text > 60, `kp ${kp}: ${pics} pictures, ${text} text`);
  }
});

t('Transformations of graphs: mostly picture questions, with the text version kept', () => {
  assert.equal(CapsGen.GENERATORS.transform, undefined, 'transform stays out of the caps-only generators');
  let pics = 0, text = 0;
  for (let i = 0; i < 400; i++) { const q = core.SKM.transform.gen(); if (/<svg/.test(q.prompt) || (q.options || []).some(o => o.fig)) pics++; else text++; }
  assert.ok(pics > 200 && text > 40, `${pics} pictures, ${text} text`);
});

t('every picture type turns up across the two topics', () => {
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    for (const q of [CapsGen.GENERATORS['basic-graphs'](i % 3), core.SKM.transform.gen()]) if (q.meta) seen.add(q.meta.kind);
  }
  for (const k of KINDS) assert.ok(seen.has(k), 'missing ' + k);
});

for (const [s, n, m] of results) console.log(`${s === 'ok' ? '✓' : '✗'} ${n}${m ? '\n    ' + m : ''}`);
const bad = results.filter(r => r[0] === 'FAIL');
console.log(`\n${results.length - bad.length}/${results.length} passed`);
process.exit(bad.length ? 1 : 0);
