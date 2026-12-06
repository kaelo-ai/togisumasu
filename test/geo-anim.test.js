'use strict';
// Pure logic behind the Unit 0 geometry animations: timeline helpers, geometry
// helpers, and the fact each scene illustrates holding at every frame.
const assert = require('node:assert/strict');
const G = require('../public/geo-anim.js');
const KpLessons = require('../public/kp-lessons.js');
const caps = require('../caps.js');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); }
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
const frames = (n = 60) => Array.from({ length: n + 1 }, (_, i) => i / n);

t('ease and phase start at 0, end at 1 and never leave [0, 1]', () => {
  assert.equal(G.ease(0), 0); assert.equal(G.ease(1), 1); assert.ok(near(G.ease(0.5), 0.5));
  for (const x of frames()) { const v = G.phase(x, 0.2, 0.6); assert.ok(v >= 0 && v <= 1); }
  assert.equal(G.phase(0.1, 0.2, 0.6), 0); assert.equal(G.phase(0.7, 0.2, 0.6), 1);
});

t('sample holds outside the keys, hits every key and stays between neighbours', () => {
  const keys = [[0.2, 10], [0.5, 50], [1, 20]];
  assert.equal(G.sample(keys, 0), 10); assert.equal(G.sample(keys, 0.2), 10);
  assert.equal(G.sample(keys, 0.5), 50); assert.equal(G.sample(keys, 1), 20); assert.equal(G.sample(keys, 2), 20);
  for (const x of frames()) { const v = G.sample(keys, x); assert.ok(v >= 10 - 1e-9 && v <= 50 + 1e-9); }
});

t('step helpers find the showing step and the next and previous boundaries', () => {
  const steps = [{ t: 0 }, { t: 0.3 }, { t: 0.8 }];
  assert.equal(G.stepAt(steps, 0), 0); assert.equal(G.stepAt(steps, 0.3), 1); assert.equal(G.stepAt(steps, 0.99), 2);
  assert.equal(G.nextStop(steps, 0), 0.3); assert.equal(G.nextStop(steps, 0.3), 0.8); assert.equal(G.nextStop(steps, 0.9), 1);
  assert.equal(G.prevStop(steps, 0.5), 0.3); assert.equal(G.prevStop(steps, 0.3), 0); assert.equal(G.prevStop(steps, 0), 0);
});

t('geometry helpers: polar, angleOf, rotate and between agree with each other', () => {
  const O = { x: 100, y: 100 };
  const P = G.polar(O, 50, 30);
  assert.ok(near(G.angleOf(O, P), 30));
  assert.ok(P.y < O.y, 'positive angles point up on screen');
  const half = G.rotate(P, O, 180);
  assert.ok(near(G.angleOf(O, half), -150) || near(G.angleOf(O, half), 210));
  const [a1, a2] = G.between(O, G.polar(O, 10, 350), G.polar(O, 10, 20));
  assert.ok(near(a2 - a1, 30));
  const B = { x: 0, y: 100 }, C = { x: 200, y: 100 }, A = G.apex(B, C, 50, 70);
  assert.ok(near(G.angleOf(B, A), 50)); assert.ok(near(180 - G.angleOf(C, A), 70));
});

t('half a turn about the midpoint of a side swaps its ends (why the alternate-angle moves land exactly)', () => {
  const A = { x: 140, y: 30 }, B = { x: 40, y: 165 }, M = G.mid(A, B);
  const B2 = G.rotate(B, M, 180);
  assert.ok(near(B2.x, A.x) && near(B2.y, A.y));
});

t('every scene draws a finite SVG at every frame, and steps are ordered from 0', () => {
  for (const [id, sc] of Object.entries(G.SCENES)) {
    assert.equal(sc.steps[0].t, 0, id);
    for (let i = 1; i < sc.steps.length; i++) assert.ok(sc.steps[i].t > sc.steps[i - 1].t, id);
    for (const x of frames(40)) {
      const svg = sc.draw(sc.state(x));
      assert.ok(svg.length > 50, id);
      assert.ok(!/NaN|undefined|Infinity/.test(svg), `${id} at t=${x}`);
    }
    assert.match(G.slot(id), new RegExp(`data-geo-anim="${id}"`));
  }
  assert.equal(G.slot('nope'), '');
});

t('vertically opposite angles stay equal while the line turns', () => {
  const sc = G.SCENES['vert-opp'];
  const seen = new Set();
  for (const x of frames()) {
    const s = sc.state(x);
    assert.equal(s.a1, s.a3); assert.equal(s.a2, s.a4); assert.ok(near(s.a1 + s.a2, 180));
    seen.add(Math.round(s.th));
  }
  assert.ok(seen.size > 20, 'the line really turns');
  assert.equal(sc.state(1).th, 60, 'ends on the static figure angle');
});

t('angles round a point fill to exactly 360°', () => {
  const sc = G.SCENES['round-point'];
  let prev = -1;
  for (const x of frames()) { const s = sc.state(x); assert.ok(s.sum >= prev - 1e-9); prev = s.sum; }
  const end = sc.state(1);
  assert.ok(near(end.sum, 360)); assert.match(sc.draw(end), /= 360°, a full turn/);
});

t('angles on a straight line always add up to 180°', () => {
  const sc = G.SCENES['straight-line'];
  for (const x of frames()) { const s = sc.state(x); assert.ok(near(s.x + s.y, 180)); }
  assert.match(sc.draw(sc.state(1)), /130° \+ 50° = 180°/);
});

t('parallel lines: corresponding and alternate copies land on the right angle; co-interior pairs make 180°', () => {
  const sc = G.SCENES['parallel'];
  for (const x of frames()) { const s = sc.state(x); assert.ok(near(s.coG + s.coH, 180)); assert.equal(s.corr, s.alt); }
  assert.equal(sc.state(0.34).u, 1, 'the slid copy reaches H before the alternate phase');
  assert.equal(sc.state(0.64).phi, 180, 'the turned copy finishes a half turn');
});

t('triangle: the moved copies of b and c sit beside a on a straight line, summing to 180°', () => {
  const sc = G.SCENES['tri-sum'];
  for (const x of frames()) { const s = sc.state(x); assert.ok(near(s.a + s.b + s.c, 180)); }
  const s = sc.state(1);
  assert.equal(s.pb, 180); assert.equal(s.pc, 180);
  // The three wedges at A after the moves: [180, 180+b], [180+b, 360-c], [360-c, 360].
  assert.ok(near((180 + s.b) - 180 + (360 - s.c) - (180 + s.b) + 360 - (360 - s.c), 180));
  assert.match(sc.draw(s), /55° \+ 60° \+ 65° = 180°/);
});

t('exterior angle equals the sum of the two interior opposite angles', () => {
  const sc = G.SCENES['ext-angle'];
  for (const x of frames()) { const s = sc.state(x); assert.ok(near(s.ext, s.a + s.b)); }
  assert.match(sc.draw(sc.state(1)), /∠ACD = 55° \+ 60° = 115°/);
});

t('isosceles fold: at full fold B lands exactly on C; it unfolds back to the start', () => {
  const sc = G.SCENES['iso-fold'];
  const folded = sc.state(0.6), start = sc.state(0), end = sc.state(1);
  const same = (p, q) => near(p.x, q.x) && near(p.y, q.y);
  assert.ok(near(folded.theta, 180));
  assert.ok(same(folded.Bp, start.C), 'B lands on C');
  assert.ok(same(start.Bp, start.B) && same(end.Bp, start.B));
  assert.ok(near(start.theta, 0) && near(end.theta, 0));
});


t('wedge labels move out as the angle shrinks, and hide when the wedge is too tight', () => {
  assert.ok(G.labelR(30, 40) > G.labelR(60, 40) + 5);
  assert.equal(G.labelR(90, 40), 40);
  assert.ok(G.labelR(20, 40) >= G.labelR(30, 40));
  assert.ok(G.labelR(8, 40) <= 72);
  const sc = G.SCENES['vert-opp'];
  const O = { x: 150, y: 100 };
  const loc = (svg, label) => {
    const m = svg.match(new RegExp(`<text class="ga-t" x="([0-9.-]+)" y="([0-9.-]+)"[^>]*>${label}</text>`));
    assert.ok(m, label);
    return { x: +m[1], y: +m[2] };
  };
  const radOf = (svg, label) => { const p = loc(svg, label); return Math.hypot(p.x - O.x, p.y - O.y); };
  const tight = sc.draw(sc.state(0));   // θ = 35°
  const open = sc.draw(sc.state(1));    // θ = 60°
  assert.ok(radOf(tight, '1') > radOf(open, '1') + 4, 'label 1 moves out at 35°');
  assert.ok(radOf(tight, '3') > radOf(open, '3') + 4, 'label 3 moves out at 35°');
});


t('vert-opp: C and D stay in frame and clear of the readout at every angle', () => {
  const sc = G.SCENES['vert-opp'];
  const [vx, vy, vw, vh] = sc.view.split(/\s+/).map(Number);
  for (const x of frames(80)) {
    const svg = sc.draw(sc.state(x));
    const pts = {}, reads = [];
    for (const m of svg.matchAll(/<text class="(ga-pt|ga-read)" x="([0-9.-]+)" y="([0-9.-]+)"[^>]*>([^<]*)<\/text>/g)) {
      const p = { x: +m[2], y: +m[3], s: m[4] };
      if (m[1] === 'ga-read') reads.push(p); else pts[m[4]] = p;
    }
    assert.ok(pts.C && pts.D && pts.A && pts.B && reads.length === 1, 'labels at t=' + x);
    const R = reads[0];
    for (const k of ['A', 'B', 'C', 'D']) {
      const p = pts[k];
      assert.ok(p.x > vx + 6 && p.x < vx + vw - 6 && p.y > vy + 6 && p.y < vy + vh - 6, `${k} out of view at t=${x}: ${p.x},${p.y} view=${sc.view}`);
      assert.ok(p.y < R.y - 16, `${k} not above the readout at t=${x}: y=${p.y} vs ${R.y}`);
    }
  }
});

t('parallel readout stays clear of H and F at every frame', () => {
  const sc = G.SCENES['parallel'];
  const loc = (svg, label) => {
    const m = svg.match(new RegExp(`<text class="ga-pt" x="([0-9.-]+)" y="([0-9.-]+)"[^>]*>${label}</text>`));
    assert.ok(m, label);
    return { x: +m[1], y: +m[2] };
  };
  for (const x of frames(80)) {
    const svg = sc.draw(sc.state(x));
    const H = loc(svg, 'H'), F = loc(svg, 'F');
    const m = svg.match(/<text class="ga-read" x="([0-9.-]+)" y="([0-9.-]+)"/);
    assert.ok(m, 'readout at t=' + x);
    const R = { x: +m[1], y: +m[2] };
    const dH = Math.hypot(R.x - H.x, R.y - H.y), dF = Math.hypot(R.x - F.x, R.y - F.y);
    assert.ok(dH > 50, `readout too close to H at t=${x}: ${dH.toFixed(1)}`);
    assert.ok(dF > 36, `readout too close to F at t=${x}: ${dF.toFixed(1)}`);
    assert.ok(R.y > H.y + 40 && R.y > F.y + 16, `readout not below H and F at t=${x}`);
  }
});


// ---------- parts 2 and 3 ----------
const near2 = (p, q, eps = 1e-6) => Math.abs(p.x - q.x) < eps && Math.abs(p.y - q.y) < eps;
const NEW = ['cong-tests', 'cong-fail', 'kite-flip', 'bowtie-turn', 'para-turn', 'quad-family', 'midpoint', 'midpoint-converse'];

t('congruence tests: each moving copy starts on ABC and lands exactly on DEF', () => {
  const sc = G.SCENES['cong-tests'];
  const ids = [];
  for (let i = 0; i < 4; i++) {
    const start = sc.state(i * 0.25 + 0.01), end = sc.state(i * 0.25 + 0.25 * 0.92);
    ids.push(end.id);
    start.M.forEach((p, j) => assert.ok(near2(p, start.L[j]), `${end.id} copy starts on ABC`));
    end.M.forEach((p, j) => assert.ok(near2(p, end.R[j]), `${end.id} copy lands on DEF`));
    // Same size: every side of DEF equals the matching side of ABC.
    for (let j = 0; j < 3; j++) assert.ok(near(G.dist(end.L[j], end.L[(j + 1) % 3]), G.dist(end.R[j], end.R[(j + 1) % 3])));
    assert.match(sc.draw(end), new RegExp(`≡ △DEF \\(${end.id}\\)`));
  }
  assert.deepEqual(ids, ['SSS', 'SAS', 'AAS', 'RHS']);
  // The AAS copy is a mirror image (flip); the RHS triangle has a right angle at C.
  const aas = sc.state(0.5 + 0.25 * 0.86), cross = P => (P[1].x - P[0].x) * (P[2].y - P[0].y) - (P[1].y - P[0].y) * (P[2].x - P[0].x);
  assert.ok(Math.sign(cross(aas.L)) !== Math.sign(cross(aas.R)), 'AAS uses a flip');
  const r = sc.state(1).L, v1 = { x: r[0].x - r[2].x, y: r[0].y - r[2].y }, v2 = { x: r[1].x - r[2].x, y: r[1].y - r[2].y };
  assert.ok(near(v1.x * v2.x + v1.y * v2.y, 0), 'RHS has a right angle at C');
});

t('AAA keeps the angles while the size changes; SSA gives two different triangles', () => {
  const sc = G.SCENES['cong-fail'];
  const sizes = new Set();
  for (const x of frames(40)) { const s = sc.state(x); if (x < 0.5) sizes.add(s.sc.toFixed(2)); }
  assert.ok(sizes.size > 10, 'the AAA triangle really changes size');
  const { A, B, C1, C2 } = G.ssaFrame();
  assert.ok(near(G.dist(A, C1), 100) && near(G.dist(A, C2), 100), 'AC is the same length in both');
  assert.ok(near(C1.y, B.y) && near(C2.y, B.y), 'both C positions sit on the base line');
  assert.ok(G.dist(C1, C2) > 50, 'the two triangles are clearly different');
  assert.match(sc.draw(sc.state(1)), /two triangles fit/);
});

t("folds keep the flap side lengths at every frame, and land on the reflection", () => {
  for (const [id, endT, dest, lenKeys] of [
    ['iso-fold', 0.6, 'C', ['lenAB', 'lenDB']],
    ['kite-flip', 1, 'D', ['lenAB', 'lenCB']],
  ]) {
    const sc = G.SCENES[id], start = sc.state(0), end = sc.state(endT);
    const AB0 = start[lenKeys[0]], L20 = start[lenKeys[1]];
    assert.ok(AB0 > 10 && L20 > 10, id);
    for (const x of frames(80)) {
      const s = sc.state(x);
      assert.ok(near(s[lenKeys[0]], AB0, 1e-6), `${id} ${lenKeys[0]} at t=${x}`);
      assert.ok(near(s[lenKeys[1]], L20, 1e-6), `${id} ${lenKeys[1]} at t=${x}`);
    }
    assert.ok(near(end.theta, 180));
    assert.ok(near2({ x: end.B3.x, y: end.B3.y }, start[dest]), `${id} 3D landing`);
    assert.ok(near2(end.Bp, start[dest]), `${id} projected landing`);
    assert.ok(near2(start.Bp, start.B));
  }
});

t('bow-tie: half a turn about C sends A to E and B to D', () => {
  const s = G.SCENES['bowtie-turn'].state(0.75), { E, D } = G.BOW;
  assert.equal(s.phi, 180);
  assert.ok(near2(s.Ap, E) && near2(s.Bp, D));
});

t('parallelogram: half a turn about O maps it onto itself, swapping opposite corners', () => {
  const s = G.SCENES['para-turn'].state(0.6), { A, B, C, D } = G.PARA;
  assert.equal(s.phi, 180);
  assert.ok(near2(s.P[0], C) && near2(s.P[1], D) && near2(s.P[2], A) && near2(s.P[3], B));
});

t('turning copies in the bow-tie and the parallelogram stay in the frame and above the readout', () => {
  for (const id of ['bowtie-turn', 'para-turn']) {
    const sc = G.SCENES[id], [vx, vy, vw, vh] = sc.view.split(/\s+/).map(Number);
    for (const x of frames(180)) {
      const st = sc.state(x), svg = sc.draw(st);
      const m = svg.match(/<text class="ga-read" x="([0-9.-]+)" y="([0-9.-]+)"/);
      assert.ok(m, `${id} readout at t=${x}`);
      const Ry = +m[2];
      const pts = id === 'bowtie-turn' ? [st.Ap, st.Bp, st.C] : st.P;
      for (const p of pts) {
        assert.ok(p.x > vx + 4 && p.x < vx + vw - 4 && p.y > vy + 4 && p.y < vy + vh - 4, `${id} vertex out of view at t=${x}: ${p.x.toFixed(1)},${p.y.toFixed(1)} view=${sc.view}`);
        assert.ok(p.y < Ry - 14, `${id} vertex crosses the readout at t=${x}: y=${p.y.toFixed(1)} vs ${Ry}`);
      }
    }
  }
});

t('quadrilateral family: each stage shows its diagonal property', () => {
  const sc = G.SCENES['quad-family'], at = x => sc.state(x);
  const para = at(0.06), rect = at(0.3), rh = at(0.52), sq = at(0.73), kite = at(0.95);
  assert.equal(para.name, 'Parallelogram'); assert.ok(para.bisect); assert.ok(Math.abs(para.ac - para.bd) > 5);
  assert.equal(rect.name, 'Rectangle'); assert.ok(rect.bisect && near(rect.ac, rect.bd, 1e-9));
  assert.equal(rh.name, 'Rhombus'); assert.ok(rh.bisect && near(rh.cross, 90, 1e-6)); rh.sides.forEach(x => assert.ok(near(x, 104, 1e-6)));
  assert.equal(sq.name, 'Square'); assert.ok(near(sq.ac, sq.bd, 1e-9) && near(sq.cross, 90, 1e-6));
  assert.equal(kite.name, 'Kite'); assert.ok(near(kite.cross, 90, 1e-6));
  assert.ok(near(kite.sides[0], kite.sides[3]) && near(kite.sides[1], kite.sides[2]), 'kite: AB = AD and CB = CD');
  assert.ok(!kite.bisect, 'a kite is not a parallelogram');
  for (const x of frames(80)) {
    const s = at(x);
    assert.ok(s.name && s.name.length, 'stage name visible at t=' + x);
    if (!s.hold) assert.ok(s.name.includes('→'), 'morph shows both names at t=' + x);
  }
});

t('midpoint theorem: DE stays parallel to BC at the same ratio, and ends at exactly half', () => {
  const sc = G.SCENES['midpoint'];
  for (const x of frames(80)) {
    const s = sc.state(x), v = { x: s.E.x - s.D.x, y: s.E.y - s.D.y };
    assert.ok(near(v.y, 0, 1e-9), 'DE ∥ BC'); // BC is horizontal
    assert.ok(near(s.de, s.r * s.bc, 1e-9), 'DE = r × BC');
  }
  const end = sc.state(1);
  assert.ok(near(end.de, end.bc / 2, 1e-9), 'DE = ½BC');
  assert.ok(near2(end.D, G.mid({ x: 120, y: 30 }, { x: 30, y: 170 })) && near2(end.E, G.mid({ x: 120, y: 30 }, { x: 290, y: 170 })));
  assert.ok(near2(end.K1[0], { x: 30, y: 170 }) && near2(end.K2[1], { x: 290, y: 170 }), 'two copies of DE fill BC exactly');
});

t('midpoint converse: E always lies on AC, and the parallel line hits its midpoint', () => {
  const sc = G.SCENES['midpoint-converse'], A = { x: 120, y: 30 }, C = { x: 290, y: 170 };
  for (const x of frames(80)) {
    const s = sc.state(x), cr = (C.x - A.x) * (s.E.y - A.y) - (C.y - A.y) * (s.E.x - A.x);
    assert.ok(near(cr, 0, 1e-6), 'E on AC');
  }
  const end = sc.state(1);
  assert.ok(end.locked && near2(end.E, G.mid(A, C)) && near(end.ae, end.ec, 1e-9));
});

t('the midpoint readouts draw a parallel sign instead of using ||', () => {
  for (const id of ['midpoint', 'midpoint-converse']) {
    const svg = G.SCENES[id].draw(G.SCENES[id].state(1));
    assert.match(svg, /class="ga-par"/, id);
    assert.ok(!svg.includes('||'), id);
  }
});

// Labels must stay inside the frame, above the readout, and apart from each other.
function labels(svg) {
  const out = [];
  for (const m of svg.matchAll(/<text class="(ga-pt|ga-t|ga-read|ga-big)" x="([0-9.-]+)" y="([0-9.-]+)"[^>]*>([^<]*)<\/text>/g)) out.push({ cls: m[1], x: +m[2], y: +m[3], s: m[4] });
  return out;
}
t('parts 2 and 3: point labels stay in frame, clear of the readout and of each other at every frame', () => {
  for (const id of NEW) {
    const sc = G.SCENES[id], [vx, vy, vw, vh] = sc.view.split(/\s+/).map(Number);
    for (const x of frames(120)) {
      const L = labels(sc.draw(sc.state(x))), R = L.find(l => l.cls === 'ga-read');
      assert.ok(R, `${id} has a readout at t=${x}`);
      assert.ok(R.y < vy + vh - 6 && R.y > vy, `${id} readout in view`);
      const pts = L.filter(l => l.cls === 'ga-pt' || l.cls === 'ga-t');
      for (const p of pts) {
        assert.ok(p.x > vx + 5 && p.x < vx + vw - 5 && p.y > vy + 5 && p.y < vy + vh - 5, `${id} label ${p.s} out of view at t=${x}: ${p.x},${p.y}`);
        assert.ok(p.y < R.y - 13, `${id} label ${p.s} too close to the readout at t=${x}: ${p.y} vs ${R.y}`);
      }
      const big = L.find(l => l.cls === 'ga-big');
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          assert.ok(d > 12, `${id} labels ${pts[i].s} and ${pts[j].s} overlap at t=${x} (${d.toFixed(1)})`);
        }
        if (big && big.s) assert.ok(Math.abs(pts[i].y - big.y) > 12 || Math.abs(pts[i].x - big.x) > 60, `${id} label ${pts[i].s} under the heading at t=${x}`);
      }
    }
  }
});

t('Unit 0 parts 2 and 3 carry their animations', () => {
  const p2 = KpLessons.get('euc-revision', 1), p3 = KpLessons.get('euc-revision', 2);
  assert.deepEqual(p2.steps.map(s => s.anims), [['cong-tests', 'cong-fail', 'kite-flip', 'bowtie-turn'], ['para-turn', 'quad-family']]);
  assert.deepEqual(p3.steps.map(s => s.anims), [['midpoint', 'midpoint-converse']]);
});

t('Unit 0 part 1 lessons carry the animations, and every named scene exists', () => {
  const part1 = KpLessons.get('euc-revision', 0);
  const ids = part1.steps.flatMap(s => s.anims || []);
  assert.deepEqual(ids, ['straight-line', 'round-point', 'vert-opp', 'parallel', 'tri-sum', 'ext-angle', 'iso-fold']);
  for (const id of ids) assert.ok(G.SCENES[id], id);
});

t('the geometry intro is two short screens with plain-text degrees, and the old text is listed for refresh', () => {
  const topic = caps.TOPICS.find(x => x.id === 'euc-revision');
  assert.equal((topic.notes.match(/class="nscreen"/g) || []).length, 2);
  assert.ok(topic.notes.includes('add up to 180°') && topic.notes.includes('a right angle, 90°'));
  assert.ok(!topic.notes.includes('\\circ') && !topic.notes.includes('$'), 'no TeX degrees in the intro');
  assert.ok(topic.oldNotes.some(n => n.includes('Grade 12 geometry in Paper 2 is about circles')), 'seed() replaces the previous intro');
});

// ---------- Grade 12: the perpendicular from the centre bisects a chord ----------
const C12 = require('../public/geo-anim-gr12.js');
const CP = G.SCENES['chord-perp'];
// The learner's chords: every A, B pair the drag rules allow, in 7° steps.
function chords() {
  const out = [];
  for (let a1 = 0; a1 < 360; a1 += 7) for (let g = C12.MIN_GAP; g <= 360 - C12.MIN_GAP; g += 7) out.push({ a1, a2: (a1 + g) % 360 });
  return out;
}
function theorem(s, where) {
  const R = C12.R, { O } = C12;
  assert.ok(near(s.am, s.mb, 1e-6), `AM = MB ${where}`);
  assert.ok(near(s.right, 90, 1e-6), `∠OMB = 90° ${where}`);
  assert.ok(near(s.om * s.om + s.am * s.am, R * R, 1e-6), `OM² + AM² = r² ${where}`);
  const cross = (s.B.x - s.A.x) * (s.M.y - s.A.y) - (s.B.y - s.A.y) * (s.M.x - s.A.x);
  assert.ok(Math.abs(cross) < 1e-6, `M lies on AB ${where}`);
  assert.ok(near(G.dist(O, s.A), R) && near(G.dist(O, s.B), R), `A and B on the circle ${where}`);
}
function cpLayout(s, where) {
  const [vx, vy, vw, vh] = CP.view.split(/\s+/).map(Number), readY = 228;
  const pts = Object.entries(CP.labels(s));
  for (const [k, p] of pts) {
    assert.ok(p.x > vx + 8 && p.x < vx + vw - 8 && p.y > vy + 6 && p.y < vy + vh - 6, `${k} in view ${where}: ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    assert.ok(p.y < readY - 13, `${k} clear of the readout ${where}`);
  }
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const d = Math.hypot(pts[i][1].x - pts[j][1].x, pts[i][1].y - pts[j][1].y);
    assert.ok(d > 12, `${pts[i][0]} and ${pts[j][0]} overlap ${where} (${d.toFixed(1)})`);
  }
  if (s.live) for (const k of ['A', 'B']) assert.ok(G.dist(CP.labels(s)[k], s[k]) >= 18, `${k}'s name clears its drag handle ${where}`);
  const [rv] = CP.say(s).split('\n');
  assert.ok([...rv].length <= 38, `readout fits the frame ${where}: ${rv}`);
}

t('chord-perp: the Grade 12 chord lesson carries the animation', () => {
  const lesson = KpLessons.get('euc-chords', 0);
  assert.deepEqual(lesson.steps.map(s => s.anims), [['chord-perp']]);
  assert.ok(CP && CP.handles && CP.move && CP.nudge, 'interactive scene');
  assert.match(G.slot('chord-perp'), /class="ganim ga-live"/);
  assert.match(G.slot('chord-perp'), /role="group"/, 'interactive scenes are a group so their handles are reachable');
  assert.match(G.slot('vert-opp'), /role="img"/, 'plain scenes stay images');
});

t('chord-perp: six beats in order, ending on the 3-4-5 chord of the static figure', () => {
  assert.equal(CP.steps.length, 6);
  assert.deepEqual(CP.steps.map(s => s.t), [0, C12.T.chord, C12.T.perp, C12.T.rhs, C12.T.live, C12.T.pyth]);
  const s = CP.state(1, CP.model());
  assert.ok(near(C12.len(s.om), 3) && near(C12.len(s.am), 4), 'OM = 3, AM = 4, r = 5');
  assert.equal(CP.say(s), 'OM² + AM² = 3.0² + 4.0² = 5²');
  assert.equal(CP.say(CP.state(0, CP.model())), 'Centre O, radius r = 5');
});

t('chord-perp: at every frame M is the foot of the perpendicular and halves AB', () => {
  for (const x of frames(240)) {
    const s = CP.state(x, CP.model());
    theorem(s, `at t=${x}`);
    cpLayout(s, `at t=${x}`);
    assert.ok(!/NaN|undefined|Infinity/.test(CP.draw(s)), `finite SVG at t=${x}`);
  }
  const moved = new Set(frames(240).map(x => Math.round(CP.state(x, CP.model()).a1)));
  assert.ok(moved.size > 20, 'the chord moves by itself in the "your turn" beat');
});

t('chord-perp: for every chord the learner can drag to, the theorem holds and labels stay clear', () => {
  for (const m of chords()) for (const x of [C12.T.live + 0.02, 1]) {
    const s = CP.state(x, m), where = `for A=${m.a1}°, B=${m.a2}° at t=${x}`;
    theorem(s, where);
    cpLayout(s, where);
    assert.ok(!/NaN|undefined|Infinity/.test(CP.draw(s)), where);
  }
});

t('chord-perp: dragging keeps A and B apart, never lets one jump past the other, and snaps to nice chords', () => {
  const g = C12.gapOf;
  // Dragging A right up to B stops at the minimum gap on the side it came from.
  let m = C12.place('A', 300, 200, 310);
  assert.ok(near(g(m.a1, m.a2), C12.MIN_GAP) && m.a2 === 310);
  m = C12.place('A', 320, 200, 310);
  assert.ok(near(g(m.a1, m.a2), C12.MIN_GAP), 'still the near side after crossing B');
  m = C12.place('B', 205, 200, 310);
  assert.ok(near(g(m.a1, m.a2), C12.MIN_GAP) && m.a1 === 200);
  // Near the 3-4-5 chord the gap snaps exactly, so the readout shows 3.0 and 4.0.
  m = C12.place('B', C12.A0 + 2 * 53.13 + 1, C12.A0, 330);
  const s = CP.state(1, m);
  assert.ok(near(C12.len(s.om), 3, 1e-9) && near(C12.len(s.am), 4, 1e-9));
  // Near a diameter it snaps to the diameter: M is O, and the readout says so.
  m = C12.place('B', 10 + 179, 10, 150);
  const d = CP.state(1, m);
  assert.ok(d.diameter && near(g(m.a1, m.a2), 180));
  assert.match(CP.say(d), /diameter/);
  theorem(d, 'for a diameter');
});

t('chord-perp: handles appear for the "your turn" beat and drive the model', () => {
  const before = CP.handles(CP.state(C12.T.live - 0.01, CP.model()));
  assert.deepEqual(before.map(h => [h.id, h.on]), [['A', false], ['B', false]]);
  const s = CP.state(C12.T.live + 0.01, CP.model()), hs = CP.handles(s);
  assert.ok(hs.every(h => h.on && /Drag, or use the arrow keys/.test(h.label) && /AM = .*MB = /.test(h.text)));
  assert.ok(near(hs[0].x, s.A.x) && near(hs[1].y, s.B.y), 'handles sit on A and B');
  // Dragging A towards a point moves A onto the circle in that direction; B stays put.
  const { O } = C12, target = G.polar(O, 40, 200);
  const m1 = CP.move('A', target, CP.model(), s);
  assert.ok(near(m1.a1, 200, 1e-6) && near(m1.a2, s.a2), 'A follows the pointer, B stays');
  const s1 = CP.state(1, m1);
  assert.ok(s1.user && near(s1.a1, 200, 1e-6), 'the learner\'s chord holds through the Pythagoras beat');
  // Arrow keys nudge by the given number of degrees.
  const m2 = CP.nudge('B', -10, m1, s1);
  assert.ok(near(m2.a2, (s1.a2 - 10 + 360) % 360, 1e-6) && near(m2.a1, 200, 1e-6));
});

t('chord-perp: the Pythagoras readout says ≈ when the rounded lengths do not square to exactly 25', () => {
  const s = CP.state(1, { a1: 240, a2: 300 });
  assert.match(CP.say(s), /^OM² \+ AM² = 4\.3² \+ 2\.5² ≈ 5²$/);
  assert.match(CP.say(CP.state(0.7, { a1: 240, a2: 300 })), /^∠OMB = 90° · AM = 2\.5 · MB = 2\.5$/);
});


t('graph-transform: the parent stays put while g shifts right, up, then reflects and stretches', () => {
  const sc = G.SCENES['graph-transform'];
  assert.ok(sc);
  const s0 = sc.state(0);
  assert.equal(s0.h, 0); assert.equal(s0.k, 0); assert.equal(s0.a, 1);
  const midH = sc.state(0.26);
  assert.ok(midH.h > 0.5 && midH.h < 3 && midH.k === 0 && midH.a === 1, 'shifts right first');
  const afterH = sc.state(0.39);
  assert.ok(Math.abs(afterH.h - 3) < 1e-6 && afterH.k === 0 && afterH.a === 1);
  const midK = sc.state(0.48);
  assert.ok(Math.abs(midK.h - 3) < 1e-6 && midK.k > 0.3 && midK.k < 2 && midK.a === 1, 'then up');
  const midR = sc.state(0.66);
  assert.ok(Math.abs(midR.h - 3) < 1e-6 && Math.abs(midR.k - 2) < 1e-6 && midR.a < 0.9 && midR.a > -1.01, 'then reflects');
  const midS = sc.state(0.83);
  assert.ok(midS.a < -1.05 && midS.a > -2, 'then stretches');
  const end = sc.state(1);
  assert.ok(Math.abs(end.h - 3) < 1e-6 && Math.abs(end.k - 2) < 1e-6 && Math.abs(end.a + 2) < 1e-6);
  // The vertex of g is always (h, k), and f(x-3) is described as a move to the right.
  assert.match(sc.steps[1].text, /right/);
  assert.match(sc.steps[1].text, /opposite/);
  const d0 = sc.draw(s0), d1 = sc.draw(end);
  assert.match(d0, /f\(x\)/);
  assert.match(d1, /y = −2f\(x − 3\) \+ 2/);
  assert.match(d1, /h = 3/);
  assert.match(d1, /k = 2/);
  assert.match(d1, /a = −2/);
  for (const svg of [d0, sc.draw(midH), sc.draw(midK), d1]) {
    assert.doesNotMatch(svg, /text-anchor="(start|end)"/);
    assert.ok(!/NaN|undefined|Infinity/.test(svg));
  }
});

t('the transform key-idea uses the graph-transform animation', () => {
  const core = require('../public/core.js');
  const s = core.SKM.transform;
  assert.deepEqual(s.anims, ['graph-transform']);
  const html = G.lessonFigure(s);
  assert.match(html, /data-geo-anim="graph-transform"/);
  assert.match(html, /class="ganims"/);
});

t('graph-transform: the k label sits beside its arrow, and clear of the curve once reflected', () => {
  const sc = G.SCENES['graph-transform'];
  const label = (svg, text) => { const m = svg.match(new RegExp(`<text[^>]* x="([\\d.]+)" y="([\\d.]+)"[^>]*>${text}</text>`)); return m && { x: +m[1], y: +m[2] }; };
  const arrowX = 108 + 3 * 24;
  const mid = label(sc.draw(sc.state(0.5)), 'k');
  assert.ok(mid && mid.x > arrowX && mid.x - arrowX < 24, `mid-frame k label is within a unit of the arrow (x=${mid && mid.x})`);
  const end = sc.state(1), endK = label(sc.draw(end), 'k = 2'), endA = label(sc.draw(end), 'a = −2');
  assert.ok(endK && endA);
  // The curve g(x) = -2(x-3)^2 + 2 is at x = 3 + sqrt(1/2) where y = 1 (the label's height).
  const crossPx = 108 + (3 + Math.sqrt(0.5)) * 24;
  assert.ok(endK.x - 16 > crossPx, 'k label is right of the curve');
  assert.ok(Math.abs(endK.y - (148 - 24)) < 1, 'k label is at the arrow mid-height');
  assert.ok(endA.y > 148, 'a label is below the axis, away from the k label');
  for (let i = 0; i <= 100; i++) assert.ok(!/NaN|undefined|Infinity/.test(sc.draw(sc.state(i / 100))));
});

t('basic-graphs scenes: the four shapes, the table of values and the base of y = a^x', () => {
  const shapes = G.SCENES['basic-shapes'];
  assert.deepEqual(shapes.steps.map(s => s.t), [0, 0.25, 0.5, 0.75]);
  // At each step exactly one graph is showing, so its readout names it.
  ['y = x', 'y = x²', 'y = 1/x', 'y = 2ˣ'].forEach((name, i) => {
    const svg = shapes.draw(shapes.state(shapes.steps[i].t));
    assert.ok(svg.includes(name), name);
    assert.equal((svg.match(/<g opacity=/g) || []).length, 1, `${name}: one graph at a time`);
  });
  const hyper = shapes.draw(shapes.state(0.5)), expo = shapes.draw(shapes.state(0.75)), par = shapes.draw(shapes.state(0.25));
  assert.ok(hyper.includes('x = 0') && hyper.includes('y = 0'), 'asymptotes are labelled');
  assert.ok(expo.includes('(0 ; 1)'), 'the exponential shows its y-intercept');
  assert.ok(par.includes('turning point'), 'the parabola names its turning point');
  const table = G.SCENES['plot-table'];
  assert.equal(table.state(0).n, 0);
  assert.equal(table.state(0.5).n, 4);
  assert.equal(table.state(0.7).n, 5);
  assert.match(table.draw(table.state(0.3)), /x = −1:  y = \(−1\)² − 1 = 0/);
  assert.equal((table.draw(table.state(1)).match(/class="ga-dot"/g) || []).length, 5, 'five plotted points');
  const exp = G.SCENES['exp-shape'];
  assert.ok(Math.abs(exp.state(0).a - 2) < 1e-9 && Math.abs(exp.state(0.48).a - 1) < 1e-9 && Math.abs(exp.state(1).a - 0.5) < 1e-9);
  assert.match(exp.draw(exp.state(0.48)), /a = 1\.00/);
  for (const id of ['basic-shapes', 'plot-table', 'exp-shape']) {
    const sc = G.SCENES[id];
    for (let i = 0; i <= 100; i++) assert.ok(!/NaN|undefined|Infinity/.test(sc.draw(sc.state(i / 100))), `${id} at ${i}`);
    assert.doesNotMatch(sc.draw(sc.state(1)), /text-anchor="(start|end)"/);
  }
});

t('the basic-graphs key idea and its three lessons use the new scenes', () => {
  const core = require('../public/core.js');
  assert.deepEqual(core.SKM['basic-graphs'].anims, ['basic-shapes']);
  assert.match(G.lessonFigure(core.SKM['basic-graphs']), /data-geo-anim="basic-shapes"/);
  const want = ['plot-table', 'basic-shapes', 'exp-shape'];
  want.forEach((id, pos) => {
    const step = KpLessons.get('basic-graphs', pos).steps[0];
    assert.deepEqual(step.anims, [id]);
    const html = G.lessonFigure(step);
    assert.match(html, new RegExp(`data-geo-anim="${id}"`));
    assert.ok(!html.includes(step.fig()), 'the animation replaces the static figure');
  });
});

t('a lesson step with animations shows them instead of the static figure and its note', () => {
  const chord = KpLessons.get('euc-chords', 0).steps[0];
  const html = G.lessonFigure(chord);
  assert.match(html, /^<div class="ganims">/);
  assert.match(html, /data-geo-anim="chord-perp"/);
  assert.ok(!html.includes('class="fignote"'), 'no note about the removed static figure');
  assert.ok(!html.includes(chord.fig()), 'no static figure');
  // Every Unit 0 step with animations loses its static figure too.
  for (const pos of [0, 1, 2]) for (const S of KpLessons.get('euc-revision', pos).steps) {
    if (!S.anims) continue;
    const h = G.lessonFigure(S);
    assert.ok(!h.includes('class="fignote"') && (!S.fig || !h.includes(S.fig())), `euc-revision part ${pos + 1}: ${S.title}`);
    assert.equal((h.match(/data-geo-anim=/g) || []).length, S.anims.length);
  }
  // No animations: the static figure and its note stay.
  const plain = { fig: () => '<svg id="static"></svg>', figNote: 'note' };
  assert.equal(G.lessonFigure(plain), '<svg id="static"></svg><p class="fignote"><span aria-hidden="true">↑ </span>note</p>');
  // A scene that is not loaded keeps the static figure (and the scenes that do exist).
  const partial = G.lessonFigure({ ...plain, anims: ['chord-perp', 'not-a-scene'] });
  assert.ok(partial.startsWith('<svg id="static"></svg>') && partial.includes('data-geo-anim="chord-perp"'));
});

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(failed.length ? failed.length + ' failed' : results.length + ' passed');
if (failed.length) process.exit(1);
