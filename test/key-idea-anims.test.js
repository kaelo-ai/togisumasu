// TOG-50: every key idea card opens with one of Togi's own animations where a picture helps.
// The registry in geo-anim-keyideas.js decides per topic; these tests keep it complete,
// keep every scene loadable and well-formed, and check reduced motion shows the final frame.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); } catch (err) { results.push(['FAIL', name, err.message]); }
}

const PUB = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
// Load the scene files in the order the page loads them.
const animFiles = [...html.matchAll(/<script src="\/(geo-anim[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const G = require(path.join(PUB, 'geo-anim.js'));
for (const file of animFiles.slice(1)) require(path.join(PUB, file));
const core = require('../public/core.js');
const caps = require('../caps.js');
const F = require('../public/foundations.js');
const { KEY_IDEAS, KEY_IDEA_SKIP } = G;

const topicIds = [...new Set([...caps.TOPICS.map(x => x.id), ...core.SK.map(s => s.id)])];
const keyScenes = [...new Set(Object.values(KEY_IDEAS).flat())];
const foundationScenes = [...new Set(F.FOUNDATIONS.flatMap(x => x.anims))];
const allScenes = [...new Set([...keyScenes, ...foundationScenes])];

t('the page loads every key-idea scene file, after geo-anim.js and the registry', () => {
  const ki = fs.readdirSync(PUB).filter(f => /^geo-anim-ki-.*\.js$/.test(f));
  assert.ok(ki.length >= 6, 'scene files exist');
  for (const f of ki) assert.ok(animFiles.includes(f), `index.html loads ${f}`);
  assert.equal(animFiles[0], 'geo-anim.js');
  assert.ok(animFiles.indexOf('geo-anim-keyideas.js') < Math.min(...ki.map(f => animFiles.indexOf(f))), 'the kit loads before the scenes');
});

t('every topic has a decision: an animation or a stated reason to skip, never both', () => {
  for (const id of topicIds) {
    const has = Object.prototype.hasOwnProperty.call(KEY_IDEAS, id), skip = Object.prototype.hasOwnProperty.call(KEY_IDEA_SKIP, id);
    assert.ok(has !== skip, `${id}: ${has ? 'both animated and skipped' : 'no decision'}`);
    if (skip) assert.ok(String(KEY_IDEA_SKIP[id]).length > 8, `${id}: give a reason`);
  }
  for (const id of [...Object.keys(KEY_IDEAS), ...Object.keys(KEY_IDEA_SKIP)]) assert.ok(topicIds.includes(id), `${id} is a real topic`);
  assert.equal(caps.TOPICS.length, 94); // TOG-51: euc-proof-chains
});

t('most of the course gets a picture, and every geometry, trig, calculus and graph topic does', () => {
  const capsIds = caps.TOPICS.map(x => x.id), animated = capsIds.filter(id => KEY_IDEAS[id]);
  assert.ok(animated.length >= 70, `${animated.length} of ${caps.TOPICS.length} CAPS topics animated`);
  const must = ['lines', 'midpoint-distance', 'inclination', 'circles', 'tangents-circle', 'right-tri', 'special-angles', 'reduction', 'trig-graphs-deg',
    'general-solution', 'oblique', 'area-rule', 'basic-graphs', 'transform', 'vertex', 'hyperbola', 'exp-graph', 'log-graph', 'cubic-graph',
    'avg-gradient', 'first-principles', 'power-rule', 'tangent-calc', 'derivative-graph', 'optimisation', 'seq-arithmetic', 'seq-geometric',
    'venn', 'trees-tables', 'histograms', 'scatter-ls', 'correlation', 'euc-chords', 'euc-cyclic', 'euc-tan-chord', 'euc-similar'];
  for (const id of must) assert.ok(KEY_IDEAS[id], id);
});

t('every listed animation is registered, including the foundation cards', () => {
  for (const id of allScenes) assert.ok(G.SCENES[id], `scene ${id} is loaded`);
  for (const fd of F.FOUNDATIONS) assert.ok(fd.anims.length >= 1 || (typeof fd.fig === "string" && fd.fig.includes("<svg")), `${fd.id} has a picture (animation or figure)`);
});

t('every scene is well formed: title, alt text, view box, steps from t = 0, no markup in plain text', () => {
  for (const id of allScenes) {
    const sc = G.SCENES[id];
    assert.ok(sc.title && sc.alt && sc.dur > 0, id);
    const v = sc.view.split(/\s+/).map(Number);
    assert.ok(v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0, `${id} view`);
    assert.equal(sc.steps[0].t, 0, `${id} starts at 0`);
    for (let i = 1; i < sc.steps.length; i++) assert.ok(sc.steps[i].t > sc.steps[i - 1].t, `${id} step times increase`);
    // Captions are plain text; maths may use < and >, which the placeholder must escape.
    const cap = G.slot(id).match(/<figcaption class="ga-cap">([^<]*)<\/figcaption>/);
    assert.ok(cap, `${id}: caption is plain text`);
    assert.equal(cap[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), sc.steps[sc.steps.length - 1].text, id);
  }
});

t('every frame draws cleanly, and every label sits inside the view box', () => {
  for (const id of allScenes) {
    const sc = G.SCENES[id];
    const [vx, vy, vw, vh] = sc.view.split(/\s+/).map(Number);
    for (let i = 0; i <= 100; i++) {
      const svg = sc.draw(sc.state(i / 100));
      assert.doesNotMatch(svg, /NaN|Infinity|="[^"]*undefined/, `${id} at ${i}`);
      assert.doesNotMatch(svg, /text-anchor="(start|end)"/);
      for (const m of svg.matchAll(/<text[^>]* x="([-\d.]+)" y="([-\d.]+)"[^>]*>([^<]*)<\/text>/g)) {
        const x = +m[1], y = +m[2], half = [...m[3]].length * 3.6;
        if (!m[3]) continue;
        assert.ok(x - half >= vx - 2 && x + half <= vx + vw + 2 && y >= vy + 3 && y <= vy + vh - 4, `${id} at ${i}: "${m[3]}" at (${x}, ${y})`);
      }
    }
  }
});

t('scenes animate: the first and last frames differ', () => {
  for (const id of allScenes) {
    const sc = G.SCENES[id];
    assert.notEqual(sc.draw(sc.state(0)), sc.draw(sc.state(1)), id);
  }
});

t('the figure comes from the topic id, so catalog topics (which carry no anims) still get it', () => {
  // applyCatalog rebuilds SK as {id, unit, name, pre, notes, ...}: no anims field.
  for (const [id, scenes] of Object.entries(KEY_IDEAS)) {
    const h = G.keyIdeaFigure({ id, name: id, notes: '<p>notes</p>' });
    assert.match(h, /^<div class="ganims">/, id);
    assert.equal((h.match(/data-geo-anim=/g) || []).length, scenes.length, id);
    for (const sid of scenes) assert.ok(h.includes(`data-geo-anim="${sid}"`), `${id} → ${sid}`);
  }
  for (const id of Object.keys(KEY_IDEA_SKIP)) assert.equal(G.keyIdeaFigure({ id }), '', id);
  assert.equal(G.keyIdeaFigure({ id: 'not-a-topic' }), '');
  assert.equal(G.keyIdeaFigure({ id: 'not-a-topic', anims: ['pyth-squares'] }).includes('pyth-squares'), true, 'falls back to the topic’s own anims');
});

t('the key idea card opens with the figure, before the notes', () => {
  const card = html.slice(html.indexOf('const keyIdeaHTML='), html.indexOf('const failQuestion='));
  assert.match(card, /<p class="keyidea-topic">\$\{esc\(s\.name\)\}<\/p>\$\{window\.GeoAnim\?GeoAnim\.keyIdeaFigure\(s\):''\}<div class="notes">/);
});

t('animation colours are not redefined in terms of themselves (that blanks every colour)', () => {
  assert.doesNotMatch(html, /--(ga\d):\s*var\(--\1\)/);
  assert.match(html, /--ga1:oklch/);
});

t('reduced motion: the figure ships its final frame, and the controller never animates', () => {
  for (const id of allScenes) {
    const sc = G.SCENES[id], h = G.slot(id);
    assert.ok(h.includes(G.svgOf(sc, 1)), `${id}: placeholder is the final frame`);
    assert.match(h, /value="1000"/);
  }
  // Drive the real controller with a tiny fake DOM and prefers-reduced-motion on.
  const saved = { matchMedia: globalThis.matchMedia, raf: globalThis.requestAnimationFrame };
  let frames = 0;
  globalThis.matchMedia = q => ({ matches: /reduce/.test(q) });
  globalThis.requestAnimationFrame = () => { frames++; };
  try {
    for (const id of ['slope-lines', 'secant-tangent', 'unit-point', 'venn-add', 'frac-bars']) {
      const sc = G.SCENES[id];
      const node = () => ({ textContent: '', innerHTML: '', value: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, classList: { toggle() {}, remove() {} } });
      const parts = { '.ga-svg': node(), '.ga-cap': node(), '.ga-play': node(), '.ga-prev': node(), '.ga-next': node(), '.ga-scrub': node() };
      const el = { dataset: { geoAnim: id }, querySelector: s => parts[s], classList: { toggle() {}, remove() {} } };
      G.mount(el);
      const finalFrame = sc.draw(sc.state(1));
      assert.equal(parts['.ga-svg'].innerHTML, finalFrame, `${id}: mounts on the final frame`);
      assert.equal(parts['.ga-play'].textContent, 'Replay');
      parts['.ga-play'].onclick();
      assert.equal(parts['.ga-svg'].innerHTML, finalFrame, `${id}: Replay jumps straight to the end`);
      parts['.ga-prev'].onclick();
      assert.notEqual(parts['.ga-svg'].innerHTML, '', `${id}: stepping back still paints a frame`);
    }
    assert.equal(frames, 0, 'no animation frames were requested');
  } finally {
    globalThis.matchMedia = saved.matchMedia; globalThis.requestAnimationFrame = saved.raf;
  }
});

t('a few scenes teach the right numbers', () => {
  const S = G.SCENES;
  assert.match(S['slope-lines'].draw(S['slope-lines'].state(1)), /1\/2 × \(−2\) = −1/);
  assert.match(S['secant-tangent'].draw(S['secant-tangent'].state(1)), /f′\(1\) = 1/);
  assert.match(S['discriminant'].draw(S['discriminant'].state(0)), /Δ = 16\.0, two roots/);
  assert.match(S['discriminant'].draw(S['discriminant'].state(0.5)), /one root/);
  assert.match(S['discriminant'].draw(S['discriminant'].state(1)), /no real roots/);
  const cc = S['centre-twice'].draw(S['centre-twice'].state(1));
  assert.ok(cc.includes('>100°<') && cc.includes('>50°<') && cc.includes('>130°<'), 'centre 100°, circumference 50°, opposite 130°');
  const tc = S['tan-chord'].draw(S['tan-chord'].state(1));
  assert.equal((tc.match(/>55°</g) || []).length, 2, 'tan-chord angle equals the alternate-segment angle');
  assert.match(S['least-squares'].draw(S['least-squares'].state(1)), /ŷ = 1\.33 \+ 0\.71x/);
  assert.match(S['corr-morph'].draw(S['corr-morph'].state(0)), /r = 0\.95/);
  assert.match(S['corr-morph'].draw(S['corr-morph'].state(1)), /r = −0\.95/);
  assert.match(S['annuity-fv'].draw(S['annuity-fv'].state(1)), /R6 105\.10/);
  assert.match(S['annuity-pv'].draw(S['annuity-pv'].state(1)), /R3 790\.79/);
  assert.match(S['optimise-box'].draw(S['optimise-box'].state(1)), /V\(2\) = 128/);
});

const failed = results.filter(row => row[0] === 'FAIL');
for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
console.log(`\nkey-idea-anims: ${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) process.exit(1);
