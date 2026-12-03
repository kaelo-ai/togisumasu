// Labels in generated geometry figures never sit on a line, an arc, a dot or another label.
'use strict';
const assert = require('node:assert/strict');
const CapsGen = require('../public/caps-gen.js');
const KpLessons = require('../public/kp-lessons.js');
const { FIG, LAY, GF } = CapsGen;

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

const FIGURE = /<figure[\s\S]*?<\/figure>/g;
const svgOf = html => (String(html).match(FIGURE) || []).filter(f => /<svg/.test(f));

// Every label in the svg that touches a drawn line or arc, a dot, or another label.
function overlaps(svg) {
  const w = LAY.read(svg), bad = [];
  w.texts.forEach((a, i) => {
    const b = LAY.grow(a, 0.5);
    const touched = [];
    w.segs.forEach(([p, q]) => { if (LAY.segTouchesBox(p, q, b)) touched.push('line'); });
    w.dots.forEach(d => { if (LAY.boxesTouch(b, { x0: d.x - d.r, y0: d.y - d.r, x1: d.x + d.r, y1: d.y + d.r })) touched.push('dot'); });
    w.texts.forEach((o, j) => { if (j !== i && LAY.boxesTouch(b, o)) touched.push('label ' + o.t); });
    if (touched.length) bad.push(`“${a.t}” touches ${touched.join(', ')}`);
  });
  return bad;
}
function viewBoxOf(svg) { const m = svg.match(/viewBox="(-?\d+) (-?\d+) (\d+) (\d+)"/); return { x0: +m[1], y0: +m[2], x1: +m[1] + +m[3], y1: +m[2] + +m[4] }; }

t('the reader sees the marks it was given: lines, arcs, circles, dots and text', () => {
  const svg = FIG.centre(110, { arcs: [['AOB', '110°', { r: 16 }]] });
  const w = LAY.read(svg);
  assert.ok(w.segs.length > 20, 'the circle and lines are read');
  assert.ok(w.dots.length >= 4 && w.texts.some(x => x.t === '110°') && w.texts.some(x => x.t === 'O'));
  // The 16px arc around O is read as points 16px from O.
  const arcPts = LAY.read(GF.arcParts({ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 100, y: 0 }, { r: 16 }).stroke).segs.flat();
  assert.ok(arcPts.length > 4 && arcPts.every(p => Math.abs(Math.hypot(p.x - 100, p.y - 100) - 16) < 0.2), 'arc points lie on the arc');
});

t('the reported figure: 2x+15° and 3x+5° clear the arcs, the lines and the G and H labels', () => {
  const svg = FIG.parallel(180 - 79, [['BGH', '2x+15°'], ['GHD', '3x+5°']]);
  assert.deepEqual(overlaps(svg), []);
  const w = LAY.read(svg);
  for (const name of ['2x+15°', '3x+5°', 'G', 'H']) assert.ok(w.texts.some(x => x.t === name), name + ' is drawn');
});

t('an angle label sits beyond its arc, on the bisector', () => {
  const v = { x: 100, y: 100 }, p = { x: 200, y: 100 }, q = { x: 100, y: 0 };   // a right angle opening up and to the right
  const svg = GF.arc(v, p, q, '2x+15°', { r: 14, lr: 20 });
  const label = LAY.read(svg).texts[0], cx = (label.x0 + label.x1) / 2, cy = (label.y0 + label.y1) / 2;
  assert.ok(Math.abs((cx - 100) - (100 - cy)) < 0.2, 'on the bisector');
  assert.ok(Math.hypot(cx - 100, cy - 100) >= 14 + 20 - 0.2, 'beyond the arc by the offset asked for');
});

t('a long label in a 20° angle is pushed out along the wedge until it is clear', () => {
  const svg = CapsGen.scene({ P: { A: { x: 20, y: 120 }, C: { x: 260, y: 120 }, D: { x: 260, y: 33 } }, segs: ['AC', 'AD'], arcs: [['CAD', '3x−10°', { r: 14 }]] });
  assert.deepEqual(overlaps(svg), []);
  const lab = LAY.read(svg).texts.find(x => x.t === '3x−10°');
  assert.ok((lab.x0 + lab.x1) / 2 - 20 > 40, 'moved well out along the wedge');
});

t('a point label that would sit on a line or arc moves to a free spot', () => {
  // The old rule put G straight down-left of G, along the transversal itself.
  const svg = CapsGen.scene({ P: { A: { x: 20, y: 50 }, B: { x: 300, y: 50 }, G: { x: 160, y: 50 }, H: { x: 120, y: 140 } },
    segs: ['AB', 'GH'], arcs: [['BGH', '2x+15°', { r: 14 }]], away: { G: { x: 180, y: 30 } } });
  assert.deepEqual(overlaps(svg), []);
});

t('labels that fall outside the usual margin grow the view box instead of being clipped', () => {
  const svg = CapsGen.scene({ P: { A: { x: 20, y: 50 }, B: { x: 40, y: 50 }, C: { x: 30, y: 52 } }, segs: ['AB', 'AC'], arcs: [['BAC', 'a very long angle label 123°', { r: 14 }]] });
  const vb = viewBoxOf(svg);
  for (const l of LAY.read(svg).texts) assert.ok(l.x0 >= vb.x0 && l.x1 <= vb.x1 && l.y0 >= vb.y0 && l.y1 <= vb.y1, `“${l.t}” is inside the view box`);
});

t('every figure the generators draw has clear labels (all topics, all kinds of item)', () => {
  const bad = []; let figs = 0;
  for (const [id, gen] of Object.entries(CapsGen.GENERATORS)) {
    const n = CapsGen.BRANCHED[id] || 1;
    for (let kp = 0; kp < n; kp++) for (let i = 0; i < 60; i++) {
      let q; try { q = gen(kp); } catch (e) { continue; }
      for (const svg of svgOf(q.prompt)) { figs++; const o = overlaps(svg); if (o.length) bad.push(`${id} kp${kp}: ${o[0]}`); }
    }
  }
  assert.ok(figs > 1000, 'enough figures checked: ' + figs);
  assert.equal(bad.length, 0, `${bad.length} figures with overlapping labels, e.g. ` + bad.slice(0, 4).join('; '));
});

t('every figure in the lessons has clear labels', () => {
  const bad = []; let figs = 0;
  for (const list of Object.values(KpLessons.LESSONS)) for (const L of list) for (const S of L.steps) for (const f of [S.fig].concat(S.examples.map(e => e.fig))) {
    if (!f) continue;
    for (const svg of svgOf(f())) { figs++; const o = overlaps(svg); if (o.length) bad.push(`${L.title}: ${o[0]}`); }
  }
  assert.ok(figs > 40, 'enough figures checked: ' + figs);
  assert.equal(bad.length, 0, bad.slice(0, 4).join('; '));
});

t('every named figure shape has clear labels at a spread of angles', () => {
  const bad = [];
  const note = (name, svg) => { const o = overlaps(svg); if (o.length) bad.push(`${name}: ${o[0]}`); };
  for (let th = 25; th <= 155; th += 10) {
    note('parallel ' + th, FIG.parallel(th, [['EGB', `${th}°`], ['GHD', '?'], ['BGH', '2x+15°'], ['CHG', '3x−5°']]));
    note('parallel short ' + th, FIG.parallel(th, [['AGH', 'a'], ['GHD', 'b']]));
    note('line ' + th, FIG.line(th, '3x', '2x+10°'));
    note('cross ' + th, FIG.cross(th, { 1: `${th}°`, 3: 'x+20°' }));
    note('tri ' + th, FIG.tri(th / 2, th / 2 + 10, { ext: true, arcs: [['BAC', '50°'], ['ABC', 'x+20°'], ['ACD', '3x−30°']] }));
  }
  assert.equal(bad.length, 0, bad.slice(0, 5).join('; '));
});

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) process.exit(1);
