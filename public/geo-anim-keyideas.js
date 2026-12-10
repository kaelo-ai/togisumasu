/* Key idea figures for the just-in-time foundation cards (TOG-47), built on geo-anim.js
   (same scene shape: pure state(t) + draw(state), tested in Node). Loaded after geo-anim.js.

   'pyth-squares': Pythagoras' theorem as areas.
     1. a right triangle with shorter sides 3 and 4 and the right angle at C;
     2. a square grows on the side of length 3: area 9;
     3. a square grows on the side of length 4: area 16;
     4. a square grows on the hypotenuse: area 25;
     5. 9 + 16 = 25, so 3² + 4² = 5².
   The hypotenuse square is drawn from the triangle's own vertices, so its side is the
   hypotenuse on screen (5 units), not a separately chosen length. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  const { phase, polar } = G;
  const { seg, txt, square, readout, poly } = G.svgKit;

  const U = 22;                                  // px per unit
  const C = { x: 110, y: 150 };                  // right angle
  const B = { x: C.x, y: C.y - 3 * U };          // side CB = 3
  const A = { x: C.x + 4 * U, y: C.y };          // side CA = 4, so AB = 5
  // Square on side p->q, grown a fraction k outwards (away from the triangle's third vertex).
  function grow(p, q, away, k) {
    const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
    let nx = -dy / L, ny = dx / L;
    if ((away.x - p.x) * nx + (away.y - p.y) * ny > 0) { nx = -nx; ny = -ny; }
    return [p, q, { x: q.x + nx * k, y: q.y + ny * k }, { x: p.x + nx * k, y: p.y + ny * k }];
  }
  const centre = pts => ({ x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length });

  const SCENE = {
    title: 'Pythagoras’ theorem as areas',
    view: '30 -14 250 280', dur: 9000,
    alt: 'A right triangle with shorter sides 3 and 4. Squares grow on each side: areas 9 and 16 on the shorter sides and 25 on the hypotenuse, and 9 plus 16 equals 25.',
    steps: [
      { t: 0, text: 'A right triangle: the right angle is at C, and the shorter sides are 3 and 4.' },
      { t: 0.18, text: 'A square on the side of length 3 has area 3² = 9.' },
      { t: 0.4, text: 'A square on the side of length 4 has area 4² = 16.' },
      { t: 0.62, text: 'A square on the hypotenuse, the side opposite the right angle, has area 25.' },
      { t: 0.84, text: 'The two small squares fill the big one: 9 + 16 = 25, so 3² + 4² = 5².' },
    ],
    state(t) {
      return { t, a: phase(t, 0.18, 0.34), b: phase(t, 0.4, 0.56), c: phase(t, 0.62, 0.78), sum: phase(t, 0.84, 0.95) };
    },
    draw(s) {
      let g = '';
      const sqA = grow(C, B, A, 3 * U * s.a), sqB = grow(C, A, B, 4 * U * s.b), sqC = grow(B, A, C, 5 * U * s.c);
      if (s.a > 0) g += poly(sqA, 'ga-w ga-c1') + (s.a > 0.95 ? txt(centre(sqA), '9', 'ga-t ga-len') : '');
      if (s.b > 0) g += poly(sqB, 'ga-w ga-c3') + (s.b > 0.95 ? txt(centre(sqB), '16', 'ga-t ga-len') : '');
      if (s.c > 0) g += poly(sqC, 'ga-w ga-c2') + (s.c > 0.95 ? txt(centre(sqC), '25', 'ga-t ga-len') : '');
      g += seg(C, B, s.a > 0 ? 'ga-ln ga-k1' : 'ga-ln') + seg(C, A, s.b > 0 ? 'ga-ln ga-k3' : 'ga-ln') + seg(B, A, s.c > 0 ? 'ga-ln ga-k2' : 'ga-ln');
      g += square(C, B, A, 9);
      g += txt({ x: C.x + 9, y: B.y + 1.5 * U }, '3', 'ga-t') + txt({ x: C.x + 2 * U, y: C.y - 9 }, '4', 'ga-t') + txt({ x: (A.x + B.x) / 2 - 9, y: (A.y + B.y) / 2 + 9 }, '5', 'ga-t');
      g += txt({ x: C.x - 8, y: C.y + 10 }, 'C', 'ga-pt');
      const say = s.t >= 0.84 ? '3² + 4² = 9 + 16 = 25 = 5²' : s.t >= 0.62 ? 'Hypotenuse: 5² = 25' : s.t >= 0.4 ? '3² = 9 · 4² = 16' : s.t >= 0.18 ? '3² = 9' : 'Right angle at C';
      g += readout(say, 155, 256);
      return g;
    },
  };
  G.SCENES['pyth-squares'] = SCENE;

  // ---------- small kit shared by the key-idea scene files (geo-anim-ki-*.js) ----------
  const { f, plane } = G.svgKit;
  // Text that goes into an SVG <text>: escape the three characters markup cares about.
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // A number with d decimals and a true minus sign, never "−0".
  function num(v, d = 0) {
    const k = Math.pow(10, d), r = Math.round(v * k) / k;
    return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d);
  }
  const say = (s, x = 150, y = 226) => readout(esc(s), x, y);
  const label = (p, s, cls = 'ga-t') => txt(p, esc(s), cls);
  // Fade a group in or out; nothing at all when it is (almost) invisible.
  const fade = (w, g) => (w > 0.02 ? (w > 0.98 ? g : `<g opacity="${f(w)}">${g}</g>`) : '');
  const curve = (pl, fn, xa, xb, lo, hi, cls = 'ga-ln ga-k2', n = 90) => `<path class="${cls}" fill="none" d="${pl.path(fn, xa, xb, lo, hi, n)}"/>`;
  // A polyline through screen points, lifting the pen outside the box [x0,x1]×[y0,y1].
  function trace(pts, box, cls = 'ga-ln ga-k2') {
    let d = '', pen = false;
    for (const p of pts) {
      if (!(p.x >= box[0] && p.x <= box[1] && p.y >= box[2] && p.y <= box[3])) { pen = false; continue; }
      d += (pen ? ' L' : 'M') + f(p.x) + ',' + f(p.y); pen = true;
    }
    return `<path class="${cls}" fill="none" d="${d}"/>`;
  }
  const rect = (x, y, w, h, cls = 'ga-face') => `<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}"/>`;
  const ring = (p, r = 3.4, cls = 'ga-dot ga-c2') => `<circle class="${cls}" cx="${f(p.x)}" cy="${f(p.y)}" r="${r}"/>`;
  const hollow = (p, r = 3.4) => `<circle class="ga-mk" fill="var(--paper-input,#fff)" cx="${f(p.x)}" cy="${f(p.y)}" r="${r}"/>`;
  // Circle (or arc a0→a1, degrees anticlockwise) as a path.
  function arcPath(c, r, a0 = 0, a1 = 360, cls = 'ga-ln ga-circ', n = 72) {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(polar(c, r, a0 + (a1 - a0) * i / n));
    return `<path class="${cls}" fill="none" d="${pts.map((p, i) => (i ? 'L' : 'M') + f(p.x) + ',' + f(p.y)).join(' ')}"/>`;
  }
  G.kiKit = { esc, num, say, label, fade, curve, trace, rect, ring, hollow, arcPath, plane };

  // ---------- which animation opens each topic's key idea card (TOG-50) ----------
  // Keyed by topic id, not stored on the topic: the session page rebuilds its topics
  // from the server catalog, which carries names and notes but no animations.
  // Every topic in the course must appear in exactly one of KEY_IDEAS or
  // KEY_IDEA_SKIP (a test enforces it), so a new topic cannot ship without a decision.
  const KEY_IDEAS = {
    // Unit 0 and algebra
    'exp-int': ['power-count'], 'poly-mult': ['area-model'], factoring: ['area-model'],
    'linear-ineq': ['ineq-flip'], systems: ['systems-meet'], 'seq-linear': ['seq-steps'],
    'func-eval': ['func-machine'], domain: ['domain-holes'], lines: ['slope-lines'],
    'midpoint-distance': ['midpoint-distance'], 'special-angles': ['cast'], 'right-tri': ['trig-ratios'],
    'basic-identities': ['unit-point'], oblique: ['sine-rule-h'], 'area-rule': ['area-rule-h'],
    'euc-revision': ['tri-sum'], 'growth-decay': ['simple-compound'], 'five-number': ['box-whisker'], venn: ['venn-add'],
    'quad-factor': ['zero-product'], 'complete-square': ['complete-square'], 'nature-of-roots': ['discriminant'],
    'simultaneous-nonlinear': ['line-parabola'], 'poly-ineq': ['sign-chart'],
    // sequences
    'seq-quadratic': ['seq-diffs'], 'seq-arithmetic': ['gauss-pair'], 'seq-geometric': ['seq-ratio'],
    'seq-infinite': ['half-square'], 'seq-sum-proof': ['gauss-pair'],
    // functions
    'basic-graphs': ['basic-shapes'], transform: ['graph-transform'], vertex: ['parabola-vertex'],
    hyperbola: ['hyperbola-shift'], 'exp-graph': ['exp-shift'], 'log-eval': ['log-read'], 'log-graph': ['log-mirror'],
    inverse: ['log-mirror'], 'cubic-graph': ['cubic-shape'], 'graph-ineq': ['graph-above'],
    // finance
    'annuity-fv': ['annuity-fv'], 'annuity-pv': ['annuity-pv'],
    // calculus
    'avg-gradient': ['secant-tangent'], 'first-principles': ['secant-tangent'], 'power-rule': ['slope-trace'],
    'tangent-calc': ['tangent-roll'], 'cubic-derivative': ['f-and-fprime'], 'derivative-graph': ['f-and-fprime'],
    optimisation: ['optimise-box'],
    // probability and statistics
    'dep-indep': ['prob-tree'], 'trees-tables': ['prob-tree'], counting: ['count-slots'], 'word-arrangements': ['count-slots'],
    histograms: ['hist-skew'], 'variance-sd': ['sd-spread'], 'scatter-ls': ['least-squares'], correlation: ['corr-morph'],
    // analytical geometry
    inclination: ['inclination-angle'], circles: ['circle-eq'], 'tangents-circle': ['tangent-radius'], 'collinear-proof': ['collinear'],
    // trigonometry
    'trig-graphs-deg': ['sine-unwrap'], reduction: ['reduction-mirror'], 'double-angle': ['ref-triangle'],
    'general-solution': ['general-sol'], 'graph-intersections': ['trig-meet'], 'trig-3d': ['trig-3d'],
    // Euclidean geometry
    'euc-chords': ['chord-perp'], 'euc-cyclic': ['centre-twice'], 'euc-tan-chord': ['tan-chord'],
    'euc-proof-chains': ['chain-build'], 'euc-proportion': ['prop-parallel'], 'euc-similar': ['similar-grow'], 'euc-similar-riders': ['similar-grow'],
    // algebra-course topics outside the CAPS slice
    'unit-circle': ['unit-point'], identities: ['unit-point'], 'trig-graphs': ['sine-unwrap'], 'trig-eq': ['general-sol'],
    discriminant: ['discriminant'], interest: ['simple-compound'],
  };
  // Topics whose key idea is a procedure or a mix of earlier ideas: a moving picture adds nothing.
  const KEY_IDEA_SKIP = {
    'exp-rat': 'procedure: roots and powers of numbers',
    'exp-solve': 'procedure: rewrite both sides with one base',
    'exp-rat-eq': 'procedure: raise both sides to the reciprocal power',
    radicals: 'procedure: simplify and rationalise surds',
    'rational-expr': 'procedure: factor and cancel',
    'linear-eq': 'procedure: undo operations in order',
    literal: 'procedure: change the subject of a formula',
    'quad-formula': 'procedure: substitute into the formula (the picture is on Quadratics by factoring)',
    'quad-k': 'procedure: substitute k, solve, substitute back',
    'radical-eq': 'procedure: isolate, square, check',
    remainder: 'procedure: synthetic division',
    zeros: 'procedure: rational root candidates',
    'seq-mixed': 'mix of the sequence ideas, each animated on its own card',
    'nominal-effective': 'procedure: one conversion formula',
    'finance-n': 'procedure: logs on the annuity formulas, whose cards are animated',
    'count-prob': 'procedure: favourable over possible, built on the counting cards',
    'ageo-riders': 'mix of the analytical geometry ideas, each animated on its own card',
    'sum-diff': 'formula bookwork; a compound-angle proof figure is deferred',
    'trig-2d': 'choosing a rule; the rules are animated on their own cards',
    'euc-circle-riders': 'mix of the circle theorems, each animated on its own card',
    'euc-mixed': 'mix of the geometry ideas, each animated on its own card',
    // algebra course only
    complex: 'procedure: arithmetic with i', 'abs-eq': 'procedure: split into two cases', 'abs-ineq': 'procedure: one interval or two rays',
    'deg-rad': 'procedure: one conversion factor', 'inv-trig': 'procedure: calculator ranges', composition: 'procedure: inside-out substitution',
    'log-props': 'procedure: log laws', 'log-eq': 'procedure: convert to exponential form', 'exp-eq': 'procedure: same base or take logs',
    asymptotes: 'procedure: compare degrees',
  };
  const keyIdeaAnims = S => (S && (KEY_IDEAS[S.id] || S.anims)) || [];
  // The figure that opens a topic's key idea card: its animations, or nothing.
  function keyIdeaFigure(S) {
    const have = keyIdeaAnims(S).filter(id => G.SCENES[id]);
    return have.length ? `<div class="ganims">${have.map(G.slot).join('')}</div>` : '';
  }
  Object.assign(G, { KEY_IDEAS, KEY_IDEA_SKIP, keyIdeaAnims, keyIdeaFigure });
  if (typeof module !== 'undefined' && module.exports) module.exports = { SCENE, A, B, C, U, grow, KEY_IDEAS, KEY_IDEA_SKIP, keyIdeaFigure };
})(typeof globalThis !== 'undefined' ? globalThis : this);
