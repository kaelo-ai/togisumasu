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
  assert.ok(near(folded.k, -1)); assert.ok(near(folded.Bx, 230), 'B lands on C');
  assert.ok(near(start.Bx, 70)); assert.ok(near(end.Bx, 70));
  for (const x of frames()) { const s = sc.state(x); assert.ok(s.k >= -1 - 1e-9 && s.k <= 1 + 1e-9); }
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

const failed = results.filter(r => r[0] === 'FAIL');
for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
console.log(failed.length ? failed.length + ' failed' : results.length + ' passed');
if (failed.length) process.exit(1);
