'use strict';
// TOG-48: geometry teaching is readable. Every '?' on a figure is highlighted, worked-example
// animations exist and stay finite, past-paper diagrams carry their givens and numbered angles,
// and one-line memo working gets a step-by-step explanation that keeps the memo's answer.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const CapsGen = require('../public/caps-gen.js');
const KpLessons = require('../public/kp-lessons.js');
const G = require('../public/geo-anim.js');
try { require('../public/geo-anim-gr12.js'); } catch { /* optional scene pack */ }
require('../public/geo-anim-circles.js');
const WE = require('../public/worked-example.js');
const marks = require('../figure-marks.js');
const diagrams = require('../diagrams.js');
const MS = require('../public/memo-solution.js');
const KEYS = require('../public/geo-key-ideas.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const root = path.join(__dirname, '..');
const json = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const GEO = ['euc-revision', 'euc-chords', 'euc-cyclic', 'euc-tan-chord', 'euc-similar', 'euc-circle-riders', 'euc-mixed'];
const examples = () => GEO.flatMap(id => (KpLessons.LESSONS[id] || []).flatMap(L => L.steps.flatMap(S => S.examples.map(e => ({ id, L, S, e })))));

t('circle worked example 2 marks the radii, both 25° angles and the 130°, with no 180° − 50° jump', () => {
  const ex = KpLessons.LESSONS['euc-cyclic'][0].steps[0].examples.find(e => e.level === 'A step up');
  const svg = ex.fig();
  assert.equal((svg.match(/25°/g) || []).length, 2, 'two 25° arcs');
  assert.match(svg, /130°/);
  assert.match(svg, /class="fig-ask"/, 'the asked angle is highlighted');
  const tex = ex.rows.map(r => r[0]).join(' ');
  assert.match(tex, /2\\times25/);
  assert.doesNotMatch(tex, /180\^\\circ-50/);
  assert.equal(ex.anim, 'radii-isos');
});

t("every '?' arc in a geometry worked example is drawn in the highlight class", () => {
  for (const { id, e } of examples()) {
    const svg = e.fig();
    const asks = (svg.match(/>\?</g) || []).length;
    if (asks) assert.ok((svg.match(/fig-ask/g) || []).length >= asks, `${id} ${e.level}: '?' not highlighted`);
  }
});

t('every worked-example animation exists and every frame draws finite numbers', () => {
  const used = examples().map(x => x.e.anim).filter(Boolean);
  assert.ok(used.length >= 1);
  for (const id of new Set(used)) {
    const S = G.SCENES[id];
    assert.ok(S, `scene ${id} exists`);
    assert.ok(S.alt && S.alt.length > 40, `${id} has alt text`);
    for (let i = 0; i <= 40; i++) {
      const svg = S.draw(S.state(i / 40));
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${id} frame ${i}`);
    }
  }
});

t('the key-idea box renders the rule, when to use it and what to look for', () => {
  const html = WE.keyIdea({ rule: 'The angle at the centre is twice the angle at the circle.', use: 'An angle at O and one on the circle stand on the same arc.', look: ['the centre O', 'two lines from the ends of one arc'] });
  assert.match(html, /Key idea/);
  assert.match(html, /twice/);
  assert.match(html, /the centre O/);
  assert.equal(WE.keyIdea(null), '');
});

t('every figure-marks overlay angle and segment uses points the figure has', () => {
  const store = json('data/nsc/figure-marks.json');
  for (const [id, o] of Object.entries(store)) {
    if (id.startsWith('_')) continue;
    const pts = new Set(Object.keys(o.points || {}));
    if (!pts.size) continue;
    for (const [name, def] of Object.entries(o.angles || {})) {
      const rays = Array.isArray(def) ? def : def.rays;
      assert.match(name, /^[A-Z](_\d)?$/, `${id} ${name}`);
      assert.equal(rays[1], name[0], `${id} ${name}: the vertex is the angle's letter`);
      for (const p of rays) assert.ok(pts.has(p), `${id} ${name}: ${p}`);
    }
    for (const s of o.segments || []) for (const p of s) assert.ok(pts.has(p), `${id} segment ${s}`);
  }
});

t('2019 P2 Q8.1 shows the parallelogram arrows, Q̂1 = 100°, PŜT = 136° and the numbered angles', () => {
  const paper = json('data/nsc/papers/2019-nov-p2.json');
  const fig = paper.figures.find(f => f.id === '2019-nov-p2-fig-8.1');
  const svg = String(diagrams.render(fig));
  assert.match(svg, /100°/);
  assert.match(svg, /136°/);
  assert.ok((svg.match(/class="fig-mk"/g) || []).length >= 4, 'parallel arrows on all four sides of QRKW');
  assert.ok((svg.match(/class="fig-num"/g) || []).length >= 9, 'Q1 Q2 U1 U2 U3 K1 K2 S1 S2');
  const got = marks.collect(fig);
  assert.equal(got.parallel.length, 2, 'QR ∥ WK and RK ∥ QW');
});

t('memo explanations are practice-pool Euclidean parts and end on the memo answer', () => {
  const ex = json('data/nsc/memo-explain.json');
  for (const [id, steps] of Object.entries(ex)) {
    if (id.startsWith('_')) continue;
    const pid = id.replace(/-\d+(\.\d+)*$/, '');
    assert.ok(Number(pid.slice(0, 4)) < 2022, `${id} is practice pool`);
    const memo = json(`data/nsc/memos/${pid}.json`).parts.find(p => p.id === id);
    assert.ok(memo, `${id} has a memo part`);
    assert.ok(Array.isArray(steps) && steps.length >= 2, `${id} has steps`);
    const nums = (String(memo.answer_md || memo.working_md).match(/\d+/g) || []).filter(n => n.length > 1);
    for (const n of nums) assert.ok(steps.join(' ').includes(n), `${id}: memo number ${n} appears in the steps`);
  }
});

t('the worked solution shows the step-by-step explanation above the memo working and the marks', () => {
  const html = MS.html({ marks: 2, explain: ['first', 'then'], lines: ['memo line'], marking: [{ marks: 1, text: 'S' }] }, true);
  assert.ok(html.indexOf('Step by step') < html.indexOf('memo line'));
  assert.match(html, /The memo’s working/);
  assert.match(html, /Where the 2 marks go/);
  assert.doesNotMatch(MS.html({ lines: ['memo line'] }, true), /Step by step/);
});

t('every geometry lesson step opens with a key idea: rule, when to use it, what to look for', () => {
  for (const id of GEO.concat(['euc-similar-riders', 'inclination', 'midpoint-distance'])) for (const L of KpLessons.LESSONS[id] || []) for (const S of L.steps) {
    assert.ok(S.key, `${id} / ${S.title}`);
    assert.ok(S.key.rule.length > 30 && S.key.use.length > 15 && S.key.look, `${id} / ${S.title}`);
  }
  assert.ok(KEYS.attached >= 20);
});

t('worked-example rows show the halving and the subtraction, never a bare ÷2 or ½ of a sum', () => {
  for (const { id, e } of examples()) for (const [tex] of e.rows) {
    assert.doesNotMatch(tex, /\(180\^\\circ-\d+\^\\circ\)\\div2=\d+\^\\circ$/, `${id} ${e.level}: ${tex}`);
  }
  for (const id of ['euc-cyclic', 'euc-tan-chord', 'euc-circle-riders', 'circles', 'tangents-circle']) {
    const gen = CapsGen.GENERATORS[id];
    if (!gen) continue;
    for (let kp = 0; kp < 3; kp++) for (let i = 0; i < 80; i++) {
      let q; try { q = gen(kp); } catch { continue; }
      for (const st of q.steps || []) assert.doesNotMatch(String(st), /\(180\^\\circ-\d+\^\\circ\)\\div2=\d+\^\\circ\$/, `${id}: ${st}`);
    }
  }
});

t('the generated radii riders tick both radii on their figure', () => {
  const lines = svg => (svg.match(/<line/g) || []).length;
  const plain = lines(CapsGen.FIG.centre(120, { ab: true }));
  let seen = 0;
  for (const id of ['euc-cyclic', 'euc-circle-riders']) for (let i = 0; i < 300; i++) {
    const q = CapsGen.GENERATORS[id](0);
    if (!/OA=OB/.test(q.steps.join(' ')) || !/O\\hat AB|O\\hat BA/.test(q.prompt)) continue;
    seen++;
    const svg = q.prompt.slice(q.prompt.indexOf('<svg'), q.prompt.indexOf('</svg>'));
    assert.ok(lines(svg) >= plain + 2, `${id}: radii ticks on ${q.prompt.slice(-90)}`);
  }
  assert.ok(seen > 0);
});

t('every numbered angle a practice-pool question names is labelled on its diagram', () => {
  const store = json('data/nsc/figure-marks.json');
  const missing = [];
  for (const file of fs.readdirSync(path.join(root, 'data/nsc/papers'))) {
    const paper = json('data/nsc/papers/' + file);
    if (paper.year >= 2022) continue;
    const byId = new Map(paper.questions.map(q => [q.id, q]));
    const figOf = q => { for (let x = q; x; x = byId.get(x.parent)) if ((x.figure_ids || []).length) return x.figure_ids; return []; };
    for (const q of paper.questions) {
      const text = (q.stem_md || '') + ' ' + (q.text_md || '');
      const names = [...text.matchAll(/\\hat\{(?:\\mathrm\{)?([A-Z])\}?\}_\{?(\d)/g)].map(m => m[1] + '_' + m[2]);
      for (const fid of figOf(q)) {
        const fig = (paper.figures || []).find(f => f.id === fid);
        if (!fig || fig.kind !== 'euclidean') continue;
        const have = new Set(marks.collect(fig).angles.filter(a => a.n).map(a => a.rays[1] + '_' + a.n));
        for (const n of names) if (!have.has(n)) missing.push(`${fid} ${n}`);
      }
    }
  }
  assert.deepEqual(missing, []);
  for (const [id, o] of Object.entries(store)) if (o.points) assert.ok((o.segments || []).length >= 3, `${id} draws its lines`);
});

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
