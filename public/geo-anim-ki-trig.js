/* Key-idea animations for trigonometry (TOG-50). Same scene shape as geo-anim.js:
   pure state(t) + draw(state) -> SVG. Angles in degrees, anticlockwise from the
   positive x-axis, y up. Loaded after geo-anim-keyideas.js. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  if (!G.kiKit && typeof require === 'function') require('./geo-anim-keyideas.js');
  const { lerp, phase, sample, polar, between } = G;
  const { f, seg, dot, txt, square, wedge, name } = G.svgKit;
  const { num, say, label, fade, curve, trace, rect, ring, hollow, arcPath, plane } = G.kiKit;
  const S = G.SCENES;
  const V = '0 0 300 240';
  const rad = d => d * Math.PI / 180;
  const sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d));

  // ---------- sin, cos, tan as ratios of sides ----------
  S['trig-ratios'] = {
    title: 'Trig ratios compare sides',
    view: V, dur: 11000,
    alt: 'A right triangle with angle θ at A. As θ grows from 30° to 50° the opposite side grows and sin θ = opposite/hypotenuse is shown. Then the triangle shrinks with θ fixed: the sides change but the ratio does not.',
    steps: [
      { t: 0, text: 'In a right triangle, name the sides from the angle θ: opposite faces it, adjacent is next to it, the hypotenuse faces the right angle.' },
      { t: 0.15, text: 'sin θ = opp/hyp, cos θ = adj/hyp, tan θ = opp/adj. As θ grows, the opposite side grows, so sin θ grows.' },
      { t: 0.55, text: 'Shrink the triangle and keep θ: every side changes, but the ratio stays the same. The ratio depends only on the angle.' },
    ],
    state(t) { return { t, th: sample([[0, 30], [0.15, 30], [0.45, 50], [1, 50]], t), H: sample([[0, 170], [0.58, 170], [0.82, 110], [1, 110]], t) }; },
    draw(s) {
      const A = { x: 52, y: 186 }, adj = s.H * cos(s.th), opp = s.H * sin(s.th);
      const C = { x: A.x + adj, y: A.y }, B = { x: C.x, y: A.y - opp };
      const u = 17;                  // px per unit: the hypotenuse is 10 units at full size
      let g = G.kiKit.fade(1, `<polygon class="ga-face" points="${f(A.x)},${f(A.y)} ${f(B.x)},${f(B.y)} ${f(C.x)},${f(C.y)}"/>`);
      g += seg(A, C, 'ga-ln ga-k1') + seg(C, B, 'ga-ln ga-k3') + seg(A, B, 'ga-ln ga-k2') + square(C, A, B, 8) + wedge(A, 26, 0, s.th, 4, 'θ');
      g += label({ x: (A.x + C.x) / 2, y: A.y + 13 }, `adj ${num(adj / u, 1)}`) + label({ x: C.x + 30, y: (C.y + B.y) / 2 }, `opp ${num(opp / u, 1)}`);
      g += label({ x: (A.x + B.x) / 2 - 22, y: (A.y + B.y) / 2 - 10 }, `hyp ${num(s.H / u, 1)}`);
      return g + say(`sin ${Math.round(s.th)}° = ${num(opp / u, 1)}/${num(s.H / u, 1)} = ${num(sin(s.th), 2)}`, 150, 222);
    },
  };

  // ---------- the unit circle: (cos θ ; sin θ) and sin² + cos² = 1 ----------
  S['unit-point'] = {
    title: 'The point at angle θ is (cos θ ; sin θ)',
    view: V, dur: 12000,
    alt: 'A circle of radius 1. A point P at angle θ moves round it. Its x-coordinate is cos θ and its y-coordinate is sin θ; in the second and third quadrants they turn negative. The right triangle with legs cos θ and sin θ and hypotenuse 1 gives sin²θ + cos²θ = 1.',
    steps: [
      { t: 0, text: 'On a circle of radius 1, the point P at angle θ has x = cos θ and y = sin θ.' },
      { t: 0.15, text: 'Move P round. In the second quadrant x is negative, so cos θ is negative; in the third both are negative.' },
      { t: 0.72, text: 'The legs cos θ and sin θ and the radius 1 make a right triangle, so sin²θ + cos²θ = 1 for every θ.' },
    ],
    state(t) { return { t, th: sample([[0, 35], [0.15, 35], [0.68, 215], [0.72, 215], [0.95, 320], [1, 320]], t) }; },
    draw(s) {
      const O = { x: 108, y: 112 }, R = 78, P = polar(O, R, s.th), F = { x: P.x, y: O.y };
      let g = seg({ x: O.x - 98, y: O.y }, { x: O.x + 98, y: O.y }, 'ga-ln') + seg({ x: O.x, y: O.y - 98 }, { x: O.x, y: O.y + 98 }, 'ga-ln');
      g += arcPath(O, R) + seg(O, F, 'ga-ln ga-k1') + seg(F, P, 'ga-ln ga-k3') + seg(O, P, 'ga-ln ga-k2');
      if (Math.abs(cos(s.th)) > 0.12 && Math.abs(sin(s.th)) > 0.12) g += square(F, O, P, 7);
      g += wedge(O, 18, 0, s.th, 4, '') + ring(P) + label({ x: P.x + (cos(s.th) >= 0 ? 12 : -12), y: P.y + (sin(s.th) >= 0 ? -10 : 12) }, 'P', 'ga-pt');
      g += label({ x: (O.x + P.x) / 2 - 8 * sin(s.th), y: (O.y + P.y) / 2 - 8 * cos(s.th) }, '1');
      const c = cos(s.th), sn = sin(s.th);
      g += label({ x: 252, y: 70 }, `θ = ${Math.round(s.th)}°`) + label({ x: 252, y: 96 }, `cos θ = ${num(c, 2)}`) + label({ x: 252, y: 120 }, `sin θ = ${num(sn, 2)}`);
      return g + say(s.t >= 0.72 ? `(${num(sn, 2)})² + (${num(c, 2)})² = 1` : `P = (${num(c, 2)} ; ${num(sn, 2)})`, 150, 226);
    },
  };

  // ---------- CAST and the reference angle ----------
  const QUAD = th => (th < 90 ? 0 : th < 180 ? 1 : th < 270 ? 2 : 3);
  S['cast'] = {
    title: 'CAST and the reference angle',
    view: V, dur: 13000,
    alt: 'A ray turns through 30°, 150°, 210° and 330°. In each quadrant the reference angle to the x-axis is 30°, and the letters A, S, T, C show which ratios are positive: all, sine, tangent, cosine.',
    steps: [
      { t: 0, text: 'In the first quadrant All three ratios are positive. Here θ = 30°.' },
      { t: 0.22, text: 'At 150° the angle to the x-axis, the reference angle, is still 30°. In this quadrant only Sine is positive: sin 150° = sin 30° = 1/2.' },
      { t: 0.47, text: 'At 210°: reference angle 30°, only Tangent is positive. sin 210° = −1/2.' },
      { t: 0.72, text: 'At 330°: reference angle 30°, only Cosine is positive. Same size of value, sign from CAST.' },
    ],
    state(t) { return { t, th: sample([[0, 30], [0.12, 30], [0.22, 150], [0.37, 150], [0.47, 210], [0.62, 210], [0.72, 330], [1, 330]], t) }; },
    draw(s) {
      const O = { x: 150, y: 108 }, R = 74, th = s.th, q = QUAD(th % 360);
      let g = seg({ x: O.x - 100, y: O.y }, { x: O.x + 100, y: O.y }, 'ga-ln') + seg({ x: O.x, y: O.y - 96 }, { x: O.x, y: O.y + 96 }, 'ga-ln') + arcPath(O, R, 0, 360, 'ga-ln ga-dash');
      const L = [['A', 1, -1], ['S', -1, -1], ['T', -1, 1], ['C', 1, 1]];
      L.forEach(([l, sx, sy], i) => { g += label({ x: O.x + sx * 62, y: O.y + sy * 66 }, l, i === q ? 'ga-big' : 'ga-t'); if (i === q) g += ring({ x: O.x + sx * 62, y: O.y + sy * 66 }, 12, 'ga-w ga-c1'); });
      const P = polar(O, R, th);
      g += wedge(O, 16, 0, th, 4, '');
      const ref = [[0, th], [th, 180], [180, th], [th, 360]][q];
      if (ref[1] - ref[0] > 1) g += wedge(O, 40, ref[0], ref[1], 3, Math.round(ref[1] - ref[0]) + '°');
      g += seg(O, P, 'ga-ln ga-k2') + ring(P);
      const sgn = ['sin +, cos +, tan +', 'sin +, cos −, tan −', 'sin −, cos −, tan +', 'sin −, cos +, tan −'][q];
      return g + say(`θ = ${Math.round(th)}°:  ${sgn}`, 150, 226);
    },
  };

  // ---------- reduction formulae as reflections ----------
  S['reduction-mirror'] = {
    title: 'Reduction formulae are reflections',
    view: V, dur: 13000,
    alt: 'The point P at 30° on a circle has coordinates (x ; y). Reflected to 180° − 30° it becomes (−x ; y), to 180° + 30° it becomes (−x ; −y), and to 360° − 30° it becomes (x ; −y). So sin(180° − θ) = sin θ, cos(180° + θ) = −cos θ, and tan(360° − θ) = −tan θ.',
    steps: [
      { t: 0, text: 'P at angle θ has coordinates (x ; y): cos θ = x/r, sin θ = y/r.' },
      { t: 0.15, text: '180° − θ mirrors P in the y-axis: (−x ; y). The y stays, so sin(180° − θ) = sin θ, and cos(180° − θ) = −cos θ.' },
      { t: 0.42, text: '180° + θ sends P through the origin: (−x ; −y). So sin(180° + θ) = −sin θ, cos(180° + θ) = −cos θ, tan stays the same.' },
      { t: 0.69, text: '360° − θ mirrors P in the x-axis: (x ; −y). So sin(360° − θ) = −sin θ and cos(360° − θ) = cos θ.' },
    ],
    state(t) { return { t, a: phase(t, 0.15, 0.3), b: phase(t, 0.42, 0.57), c: phase(t, 0.69, 0.84) }; },
    draw(s) {
      const O = { x: 150, y: 108 }, R = 72, th = 30, P = polar(O, R, th);
      const dx = P.x - O.x, dy = P.y - O.y;
      let g = seg({ x: O.x - 100, y: O.y }, { x: O.x + 100, y: O.y }, 'ga-ln') + seg({ x: O.x, y: O.y - 96 }, { x: O.x, y: O.y + 96 }, 'ga-ln') + arcPath(O, R, 0, 360, 'ga-ln ga-dash');
      g += seg(O, P, 'ga-ln ga-k2') + wedge(O, 24, 0, th, 4, 'θ') + ring(P) + label({ x: P.x + 22, y: P.y - 10 }, '(x ; y)');
      const img = (k, tx, ty, lab, c) => {
        if (k < 0.01) return '';
        const Q = { x: lerp(P.x, O.x + tx * dx, k), y: lerp(P.y, O.y + ty * dy, k) };
        return seg(P, Q, 'ga-ln ga-dash') + (k > 0.98 ? seg(O, Q, 'ga-ln ga-k1') + label({ x: Q.x + (tx > 0 ? 26 : -26), y: Q.y + (ty > 0 ? -10 : 12) }, lab) : '') + ring(Q, 3.4, `ga-dot ga-c${c}`);
      };
      g += img(s.a, -1, 1, '(−x ; y)', 1) + img(s.b, -1, -1, '(−x ; −y)', 3) + img(s.c, 1, -1, '(x ; −y)', 4);
      const r = s.t >= 0.69 ? 'sin(360° − θ) = −sin θ' : s.t >= 0.42 ? 'cos(180° + θ) = −cos θ' : s.t >= 0.15 ? 'sin(180° − θ) = sin θ' : 'θ = 30°';
      return g + say(r, 150, 226);
    },
  };

  // ---------- a reference triangle from one ratio (double angles) ----------
  S['ref-triangle'] = {
    title: 'A reference triangle from one ratio',
    view: V, dur: 11000,
    alt: 'Given sin θ = 3/5 with θ obtuse, a point at height 3 on a circle of radius 5 in the second quadrant is drawn. Pythagoras gives x = −4, so cos θ = −4/5, and sin 2θ = 2 sin θ cos θ = −24/25.',
    steps: [
      { t: 0, text: 'Given sin θ = 3/5 and 90° ≤ θ ≤ 180°. sin θ = y/r, so take y = 3 and r = 5 in the second quadrant.' },
      { t: 0.25, text: 'Drop a perpendicular to the x-axis: x² + 3² = 5², so x = ±4. In the second quadrant x is negative: x = −4.' },
      { t: 0.55, text: 'Now every ratio is a fraction of the sides: cos θ = −4/5 and tan θ = −3/4.' },
      { t: 0.78, text: 'Then the double angle: sin 2θ = 2 sin θ cos θ = 2(3/5)(−4/5) = −24/25.' },
    ],
    state(t) { return { t, p: phase(t, 0.05, 0.22), tri: phase(t, 0.25, 0.45) }; },
    draw(s) {
      const pl = plane(184, 150, 20, { x: [-6.2, 5.4], y: [-1.8, 5.6], tx: [-5, 5], ty: [-1, 5] });
      const { P } = pl, O = P(0, 0), Q = P(-4, 3), F = P(-4, 0);
      let g = pl.axes() + arcPath(O, 100, 0, 180, 'ga-ln ga-dash');
      const th = 180 - Math.atan2(3, 4) * 180 / Math.PI;
      g += wedge(O, 20, 0, th, 4, '');
      const Qk = P(-4 * s.p, 3 + 2 * (1 - s.p));
      g += seg(O, s.p > 0.01 ? Qk : O, 'ga-ln ga-k2') + (s.p > 0.98 ? label(P(-2.8, 2.2), 'r = 5') : '');
      if (s.tri > 0.01) g += fade(s.tri, seg(Q, F, 'ga-ln ga-k3') + seg(F, O, 'ga-ln ga-k1') + square(F, O, Q, 7) + label(P(-4.7, 1.5), '3') + label(P(-2, -0.6), '−4'));
      if (s.p > 0.98) g += ring(Q) + label(P(-4.5, 3.6), '(−4 ; 3)');
      const r = s.t >= 0.78 ? 'sin 2θ = 2(3/5)(−4/5) = −24/25' : s.t >= 0.55 ? 'cos θ = −4/5   tan θ = −3/4' : s.t >= 0.25 ? 'x² + 3² = 5²  ⇒  x = −4' : 'sin θ = 3/5 = y/r';
      return g + say(r, 150, 226);
    },
  };

  // ---------- the sine graph unwraps the circle ----------
  S['sine-unwrap'] = {
    title: 'The sine graph unwraps the circle',
    view: V, dur: 14000,
    alt: 'A point goes round a circle of radius 1 while its height is traced to the right against the angle, drawing y = sin θ from 0° to 360°. Then the amplitude doubles to y = 2 sin θ, and the period halves to y = 2 sin 2θ.',
    steps: [
      { t: 0, text: 'As a point goes round a circle of radius 1, its height is sin θ.' },
      { t: 0.05, text: 'Plot that height against the angle: one full turn, 0° to 360°, draws one wave of y = sin θ.' },
      { t: 0.62, text: 'y = a sin θ stretches the wave vertically: a = 2 gives amplitude 2.' },
      { t: 0.8, text: 'y = a sin bθ squeezes it sideways: b = 2 makes the period 360°/2 = 180°.' },
    ],
    state(t) { return { t, th: lerp(0, 360, phase(t, 0.05, 0.58)), a: sample([[0, 1], [0.64, 1], [0.76, 2], [1, 2]], t), b: sample([[0, 1], [0.82, 1], [0.95, 2], [1, 2]], t) }; },
    draw(s) {
      const C = { x: 46, y: 112 }, R = 34, X0 = 98, KX = 186 / 360;
      const Y = v => C.y - v * R, X = d => X0 + d * KX;
      const circ = 1 - phase(s.t, 0.6, 0.66);
      let g = seg({ x: X0 - 4, y: C.y }, { x: 292, y: C.y }, 'ga-ln') + seg({ x: X0, y: C.y - 84 }, { x: X0, y: C.y + 84 }, 'ga-ln');
      for (const d of [90, 180, 270, 360]) g += seg({ x: X(d), y: C.y - 3 }, { x: X(d), y: C.y + 3 }, 'ga-mk') + label({ x: X(d), y: C.y + 13 }, d + '°');
      for (const v of [-2, -1, 1, 2]) g += seg({ x: X0 - 3, y: Y(v) }, { x: X0 + 3, y: Y(v) }, 'ga-mk') + label({ x: X0 - 11, y: Y(v) }, num(v));
      const pts = [];
      const end = s.t < 0.6 ? s.th : 360;
      for (let i = 0; i <= 180; i++) { const d = end * i / 180; pts.push({ x: X(d), y: Y(s.a * sin(s.b * d)) }); }
      g += trace(pts, [0, 300, 0, 240], 'ga-ln ga-k2');
      if (circ > 0.02) {
        const P = polar(C, R, s.th), Q = { x: X(s.th), y: Y(sin(s.th)) };
        g += fade(circ, arcPath(C, R) + seg({ x: C.x - 40, y: C.y }, { x: C.x + 40, y: C.y }, 'ga-ln') + seg(C, P, 'ga-ln ga-k1') + seg(P, Q, 'ga-ln ga-dash') + ring(P, 3, 'ga-dot ga-c1') + ring(Q, 3));
      }
      const r = s.t >= 0.8 ? 'y = 2 sin 2θ: period 180°' : s.t >= 0.62 ? 'y = 2 sin θ: amplitude 2' : `θ = ${Math.round(s.th)}°  sin θ = ${num(sin(s.th), 2)}`;
      return g + say(r, 150, 222);
    },
  };

  // ---------- general solution: the solutions repeat every period ----------
  S['general-sol'] = {
    title: 'The general solution repeats every period',
    view: V, dur: 11000,
    alt: 'y = sin x from −360° to 720° with the line y = 1/2. In 0° to 360° it meets the curve at 30° and 150°. The same pattern repeats every 360°, so x = 30° + k·360° or x = 150° + k·360°.',
    steps: [
      { t: 0, text: 'Solve sin x = 1/2: where does y = sin x meet the line y = 1/2?' },
      { t: 0.2, text: 'In one turn, 0° to 360°: the reference angle is 30°, and sine is positive in quadrants 1 and 2, so x = 30° or x = 180° − 30° = 150°.' },
      { t: 0.5, text: 'The graph repeats every 360°, so every solution comes back 360° later and 360° earlier.' },
      { t: 0.8, text: 'General solution: x = 30° + k·360° or x = 150° + k·360°, k an integer. For tan the period is 180°.' },
    ],
    state(t) { return { t, one: phase(t, 0.2, 0.32), rep: phase(t, 0.5, 0.72) }; },
    draw(s) {
      const X = d => 30 + (d + 360) * (240 / 1080), Y = v => 110 - v * 52;
      let g = seg({ x: 20, y: Y(0) }, { x: 282, y: Y(0) }, 'ga-ln') + seg({ x: X(0), y: Y(1.4) }, { x: X(0), y: Y(-1.4) }, 'ga-ln');
      for (const d of [-360, -180, 180, 360, 540, 720]) g += seg({ x: X(d), y: Y(0) - 3 }, { x: X(d), y: Y(0) + 3 }, 'ga-mk') + (d % 360 === 0 ? label({ x: X(d), y: Y(0) + 14 }, num(d) + '°') : '');
      const pts = []; for (let i = 0; i <= 240; i++) { const d = -360 + 1080 * i / 240; pts.push({ x: X(d), y: Y(sin(d)) }); }
      g += trace(pts, [0, 300, 0, 240], 'ga-ln ga-k2') + seg({ x: 20, y: Y(0.5) }, { x: 282, y: Y(0.5) }, 'ga-ln ga-dash ga-k1') + label({ x: 262, y: Y(0.5) - 10 }, 'y = 1/2');
      if (s.one > 0.01) g += fade(s.one, ring({ x: X(30), y: Y(0.5) }, 3.6, 'ga-dot ga-c3') + ring({ x: X(150), y: Y(0.5) }, 3.6, 'ga-dot ga-c3') + label({ x: X(30) - 2, y: Y(0.5) + 52 }, '30°') + label({ x: X(150) + 2, y: Y(0.5) + 52 }, '150°') + seg({ x: X(30), y: Y(0.5) }, { x: X(30), y: Y(0) }, 'ga-ln ga-dash') + seg({ x: X(150), y: Y(0.5) }, { x: X(150), y: Y(0) }, 'ga-ln ga-dash'));
      if (s.rep > 0.01) for (const d of [-330, -210, 390, 510]) g += fade(s.rep, ring({ x: X(d), y: Y(0.5) }, 3.4, 'ga-dot ga-c4'));
      const r = s.t >= 0.8 ? 'x = 30° + k·360°  or  150° + k·360°' : s.t >= 0.5 ? '± 360°, ± 720°, …' : s.t >= 0.2 ? 'x = 30° or x = 150°' : 'sin x = 1/2';
      return g + say(r, 150, 222);
    },
  };

  // ---------- where two trig graphs meet ----------
  S['trig-meet'] = {
    title: 'Where two trig graphs meet',
    view: V, dur: 10000,
    alt: 'y = sin x and y = cos x from 0° to 360°. They meet at 45° and 225°, where sin x = cos x, so tan x = 1. Between those points sin x is above cos x.',
    steps: [
      { t: 0, text: 'Draw y = sin x and y = cos x on the same axes, 0° to 360°.' },
      { t: 0.3, text: 'They meet where sin x = cos x. Divide by cos x: tan x = 1, so x = 45° or x = 225°.' },
      { t: 0.6, text: 'Read inequalities off the same picture: sin x ≥ cos x from 45° to 225°, where the sine graph is on top.' },
    ],
    state(t) { return { t, d: phase(t, 0, 0.26), m: phase(t, 0.3, 0.42), band: phase(t, 0.6, 0.74) }; },
    draw(s) {
      const X = d => 46 + d * (230 / 360), Y = v => 110 - v * 66;
      let g = seg({ x: 38, y: Y(0) }, { x: 284, y: Y(0) }, 'ga-ln') + seg({ x: X(0), y: Y(1.3) }, { x: X(0), y: Y(-1.3) }, 'ga-ln');
      for (const d of [90, 180, 270, 360]) g += seg({ x: X(d), y: Y(0) - 3 }, { x: X(d), y: Y(0) + 3 }, 'ga-mk') + label({ x: X(d), y: Y(0) + 13 }, d + '°');
      g += label({ x: X(0) - 12, y: Y(1) }, '1') + label({ x: X(0) - 14, y: Y(-1) }, '−1');
      if (s.band > 0.01) g += fade(s.band, seg({ x: X(45), y: Y(0) }, { x: X(225), y: Y(0) }, 'ga-ln ga-k3'));
      const end = 360 * s.d, ps = [], pc = [];
      for (let i = 0; i <= 120; i++) { const d = end * i / 120; ps.push({ x: X(d), y: Y(sin(d)) }); pc.push({ x: X(d), y: Y(cos(d)) }); }
      g += trace(ps, [0, 300, 0, 240], 'ga-ln ga-k2') + trace(pc, [0, 300, 0, 240], 'ga-ln ga-k1');
      if (s.d > 0.98) g += label({ x: X(100), y: Y(1) - 10 }, 'sin x') + label({ x: X(330), y: Y(0.9) - 12 }, 'cos x');
      if (s.m > 0.01) g += fade(s.m, ring({ x: X(45), y: Y(sin(45)) }, 3.6, 'ga-dot ga-c4') + ring({ x: X(225), y: Y(sin(225)) }, 3.6, 'ga-dot ga-c4') + label({ x: X(45), y: Y(sin(45)) - 14 }, '45°') + label({ x: X(225), y: Y(sin(225)) + 14 }, '225°'));
      const r = s.t >= 0.6 ? 'sin x ≥ cos x for 45° ≤ x ≤ 225°' : s.t >= 0.3 ? 'tan x = 1: x = 45° or 225°' : 'sin x = cos x ?';
      return g + say(r, 150, 222);
    },
  };

  // ---------- sine rule and area rule from one altitude ----------
  const TA = { x: 34, y: 180 }, TB = { x: 268, y: 180 }, TC = { x: 182, y: 58 }, TD = { x: 182, y: 180 };
  function triBase(s, show) {
    let g = `<polygon class="ga-face" points="${[TA, TB, TC].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`;
    g += seg(TA, TB, 'ga-ln') + seg(TA, TC, 'ga-ln ga-k1') + seg(TB, TC, 'ga-ln ga-k3');
    const [a1, a2] = between(TA, TB, TC), [b1, b2] = between(TB, TA, TC);
    g += wedge(TA, 26, a1, a2, 1, 'A') + wedge(TB, 26, b1, b2, 3, 'B');
    g += name(TC, 'C', { x: 160, y: 140 }) + label({ x: (TA.x + TC.x) / 2 - 12, y: (TA.y + TC.y) / 2 - 8 }, 'b') + label({ x: (TB.x + TC.x) / 2 + 12, y: (TB.y + TC.y) / 2 - 6 }, 'a') + label({ x: 120, y: TA.y + 13 }, 'c');
    if (show > 0.01) g += fade(show, seg(TC, { x: TD.x, y: lerp(TC.y, TD.y, show) }, 'ga-ln ga-k2') + (show > 0.98 ? square(TD, TA, TC, 8) + label({ x: TD.x + 10, y: 124 }, 'h') : ''));
    return g;
  }
  S['sine-rule-h'] = {
    title: 'The sine rule from one altitude',
    view: V, dur: 11000,
    alt: 'Triangle ABC with the altitude h from C. In the left right triangle h = b sin A; in the right one h = a sin B. So b sin A = a sin B, which is the sine rule a/sin A = b/sin B.',
    steps: [
      { t: 0, text: 'Any triangle ABC, with side a opposite A and side b opposite B.' },
      { t: 0.12, text: 'Drop the altitude h from C. It makes two right triangles.' },
      { t: 0.34, text: 'In the left one, sin A = h/b, so h = b sin A.' },
      { t: 0.56, text: 'In the right one, sin B = h/a, so h = a sin B.' },
      { t: 0.78, text: 'Both equal h: b sin A = a sin B, so a/sin A = b/sin B. Use it when you know an angle and its opposite side.' },
    ],
    state(t) { return { t, h: phase(t, 0.12, 0.28), L: phase(t, 0.34, 0.42) * (1 - phase(t, 0.56, 0.6)), R: phase(t, 0.56, 0.64) * (1 - phase(t, 0.78, 0.82)) }; },
    draw(s) {
      let g = '';
      if (s.L > 0.01) g += fade(s.L, `<polygon class="ga-w ga-c1" points="${[TA, TD, TC].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`);
      if (s.R > 0.01) g += fade(s.R, `<polygon class="ga-w ga-c3" points="${[TB, TD, TC].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`);
      g += triBase(s, s.h);
      const r = s.t >= 0.78 ? 'a/sin A = b/sin B' : s.t >= 0.56 ? 'h = a sin B' : s.t >= 0.34 ? 'h = b sin A' : 'a/sin A = b/sin B ?';
      return g + say(r, 150, 218);
    },
  };
  S['area-rule-h'] = {
    title: 'The area rule from one altitude',
    view: V, dur: 10000,
    alt: 'Triangle ABC with base c and the altitude h from C. The area is half base times height. Since h = b sin A, the area is ½ bc sin A.',
    steps: [
      { t: 0, text: 'Area of a triangle = ½ × base × height. Take base c = AB.' },
      { t: 0.15, text: 'The height is the altitude h from C.' },
      { t: 0.4, text: 'In the left right triangle, sin A = h/b, so h = b sin A.' },
      { t: 0.7, text: 'Area = ½ c × b sin A = ½ bc sin A: two sides and the angle between them.' },
    ],
    state(t) { return { t, h: phase(t, 0.15, 0.3), L: phase(t, 0.4, 0.5) * (1 - phase(t, 0.7, 0.75)), all: phase(t, 0.7, 0.8) }; },
    draw(s) {
      let g = '';
      if (s.all > 0.01) g += fade(s.all, `<polygon class="ga-w ga-c2" points="${[TA, TB, TC].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`);
      if (s.L > 0.01) g += fade(s.L, `<polygon class="ga-w ga-c1" points="${[TA, TD, TC].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`);
      g += triBase(s, s.h);
      const r = s.t >= 0.7 ? 'Area = ½ bc sin A' : s.t >= 0.4 ? 'h = b sin A' : 'Area = ½ × c × h';
      return g + say(r, 150, 218);
    },
  };

  // ---------- 3D: a vertical triangle and a horizontal one ----------
  S['trig-3d'] = {
    title: 'Two planes in a 3D problem',
    view: V, dur: 11000,
    alt: 'A vertical pole TB stands on flat ground. From A on the ground the angle of elevation to the top T is θ, in the vertical triangle ABT with its right angle at B. A second point C on the ground makes the horizontal triangle ABC. Each triangle is solved on its own.',
    steps: [
      { t: 0, text: 'A pole TB stands upright on flat ground. A and C are points on the ground.' },
      { t: 0.15, text: 'The vertical triangle ABT has its right angle at B, on the ground. The angle of elevation θ at A is measured up from the horizontal AB.' },
      { t: 0.45, text: 'The horizontal triangle ABC lies flat on the ground. It is usually not right-angled: use the sine, cosine or area rule there.' },
      { t: 0.75, text: 'Solve one triangle, carry the shared side (here AB) to the other. Never mix lengths from different planes in one ratio.' },
    ],
    state(t) { return { t, v: phase(t, 0.15, 0.28) * (1 - 0.6 * phase(t, 0.45, 0.52)), h: phase(t, 0.45, 0.58) }; },
    draw(s) {
      const ground = [{ x: 20, y: 196 }, { x: 214, y: 196 }, { x: 290, y: 128 }, { x: 96, y: 128 }];
      const A = { x: 52, y: 184 }, B = { x: 200, y: 160 }, C = { x: 150, y: 140 }, T = { x: 200, y: 38 };
      let g = `<polygon class="ga-face back" points="${ground.map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`;
      if (s.h > 0.01) g += fade(s.h, `<polygon class="ga-w ga-c3" points="${[A, B, C].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`);
      if (s.v > 0.01) g += fade(s.v, `<polygon class="ga-w ga-c2" points="${[A, B, T].map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`);
      g += seg(A, B, 'ga-ln') + seg(B, C, 'ga-ln ga-dash') + seg(A, C, 'ga-ln ga-dash') + seg(B, T, 'ga-ln ga-k2') + seg(A, T, 'ga-ln');
      const [e1, e2] = between(A, B, T);
      g += wedge(A, 30, e1, e2, 4, 'θ') + square(B, { x: B.x, y: B.y - 10 }, A, 8);
      g += name(A, 'A', { x: 120, y: 120 }) + name(B, 'B', { x: 150, y: 120 }) + name(C, 'C', { x: 160, y: 200 }) + name(T, 'T', { x: 150, y: 120 });
      const r = s.t >= 0.75 ? 'shared side: AB' : s.t >= 0.45 ? 'horizontal: △ABC' : s.t >= 0.15 ? 'vertical: tan θ = TB/AB' : 'pole TB on flat ground';
      return g + say(r, 150, 222);
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
