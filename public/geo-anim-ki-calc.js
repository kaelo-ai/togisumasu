/* Key-idea animations for differential calculus (TOG-50). Same scene shape as
   geo-anim.js: pure state(t) + draw(state) -> SVG. Loaded after geo-anim-keyideas.js. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  if (!G.kiKit && typeof require === 'function') require('./geo-anim-keyideas.js');
  const { lerp, phase, sample } = G;
  const { f, seg, dot, txt, square, arrow } = G.svgKit;
  const { num, say, label, fade, curve, trace, rect, ring, hollow, plane } = G.kiKit;
  const S = G.SCENES;
  const V = '0 0 300 240';

  // Axes with separate x and y scales (for graphs whose values outgrow their inputs).
  function axes2(OX, OY, UX, UY, o) {
    const P = (x, y) => ({ x: OX + x * UX, y: OY - y * UY });
    let g = seg(P(o.x[0], 0), P(o.x[1], 0), 'ga-ln') + seg(P(0, o.y[0]), P(0, o.y[1]), 'ga-ln');
    for (const x of o.tx || []) g += seg({ x: P(x, 0).x, y: OY - 3 }, { x: P(x, 0).x, y: OY + 3 }, 'ga-mk') + label({ x: P(x, 0).x, y: OY + 12 }, num(x));
    for (const y of o.ty || []) g += seg({ x: OX - 3, y: P(0, y).y }, { x: OX + 3, y: P(0, y).y }, 'ga-mk') + label({ x: OX - 14, y: P(0, y).y }, num(y));
    if (o.xl) g += label({ x: P(o.x[1], 0).x - 2, y: OY - 10 }, o.xl);
    if (o.yl) g += label({ x: OX + 14, y: P(0, o.y[1]).y + 2 }, o.yl);
    const path = (fn, xa, xb, cls = 'ga-ln ga-k2', n = 100) => {
      const pts = []; for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n; pts.push(P(x, fn(x))); }
      return trace(pts, [P(o.x[0], 0).x - 1, P(o.x[1], 0).x + 1, P(0, o.y[1]).y - 1, P(0, o.y[0]).y + 1], cls);
    };
    return { P, g, path };
  }
  // A tangent segment through (a, fa) with gradient m, half-length L in screen px.
  function tangent(P, a, fa, m, L, ux, uy, cls = 'ga-ln ga-k1') {
    const dx = 1, dy = m, n = Math.hypot(dx * ux, dy * uy) || 1;
    const k = L / n, A = P(a - dx * k, fa - dy * k), B = P(a + dx * k, fa + dy * k);
    return seg(A, B, cls);
  }

  // ---------- secant to tangent: the limit ----------
  S['secant-tangent'] = {
    title: 'From average gradient to the derivative',
    view: V, dur: 12000,
    alt: 'On y = x²/2, a secant joins P at x = 1 to Q at x = 1 + h. As h shrinks from 2 towards 0, Q slides down to P, the secant turns into the tangent, and the average gradient 1 + h/2 approaches 1, the derivative at x = 1.',
    steps: [
      { t: 0, text: 'The average gradient between P (x = 1) and Q (x = 1 + h) is the slope of the secant PQ: (f(1 + h) − f(1))/h.' },
      { t: 0.18, text: 'Make h smaller. Q slides towards P and the secant turns.' },
      { t: 0.72, text: 'As h → 0 the secant becomes the tangent at P. Its gradient is the limit, f′(1) = 1.' },
    ],
    state(t) { return { t, h: sample([[0, 2.2], [0.18, 2.2], [0.68, 0.02], [1, 0.02]], t), tan: phase(t, 0.72, 0.82) }; },
    draw(s) {
      const fx = x => x * x / 2, A = axes2(96, 196, 34, 34, { x: [-2.4, 5.4], y: [-0.4, 5.3], tx: [1, 2, 3, 4], ty: [1, 2, 3, 4, 5], xl: 'x', yl: 'y' });
      const { P } = A, h = s.h, m = (fx(1 + h) - fx(1)) / h;
      let g = A.g + A.path(fx, -2.4, 3.25);
      const p = P(1, fx(1)), q = P(1 + h, fx(1 + h));
      g += seg(P(-1.5, fx(1) - 2.5 * m), P(4.4, fx(1) + 3.4 * m), s.tan > 0.5 ? 'ga-ln ga-k1' : 'ga-ln ga-k4');
      if (h > 0.25) g += seg(p, { x: q.x, y: p.y }, 'ga-ln ga-dash') + seg({ x: q.x, y: p.y }, q, 'ga-ln ga-dash') + label({ x: (p.x + q.x) / 2, y: p.y + 11 }, 'h');
      g += ring(p, 3.6, 'ga-dot ga-c1') + label({ x: p.x - 12, y: p.y - 10 }, 'P', 'ga-pt');
      if (h > 0.08) g += ring(q, 3.4, 'ga-dot ga-c4') + label({ x: q.x - 12, y: q.y - 4 }, 'Q', 'ga-pt');
      return g + say(s.t >= 0.72 ? 'h → 0:  f′(1) = 1' : `h = ${num(h, 2)}:  gradient = ${num(m, 2)}`, 150, 224);
    },
  };

  // ---------- the tangent rolls along a curve ----------
  S['tangent-roll'] = {
    title: 'The tangent and its gradient f′(a)',
    view: V, dur: 13000,
    alt: 'A tangent line rolls along y = (x³ − 3x)/2. Its gradient f′(a) is shown at each point. At x = −1 and x = 1 the tangent is horizontal: f′ = 0, stationary points.',
    steps: [
      { t: 0, text: 'The tangent at x = a touches the curve at (a ; f(a)). Its gradient is f′(a).' },
      { t: 0.08, text: 'Roll the point along the curve. Where the curve climbs, f′(a) is positive; where it falls, negative.' },
      { t: 0.3, text: 'At x = −1 the tangent is flat: f′(−1) = 0. That is a stationary point, here a local maximum.' },
      { t: 0.7, text: 'At x = 1, f′(1) = 0 again: a local minimum. The tangent’s equation is y − f(a) = f′(a)(x − a).' },
    ],
    state(t) { return { t, a: sample([[0, -2.2], [0.08, -2.2], [0.3, -1], [0.42, -1], [0.7, 1], [0.82, 1], [1, 2]], t) }; },
    draw(s) {
      const pl = plane(150, 118, 26, { x: [-4.2, 4.2], y: [-3.4, 3.6], tx: [-4, 4], ty: [-3, 3] });
      const { P } = pl, fx = x => (x * x * x - 3 * x) / 2, d = x => (3 * x * x - 3) / 2;
      let g = pl.axes() + curve(pl, fx, -2.55, 2.55, -3.4, 3.6);
      if (s.t >= 0.3) g += ring(P(-1, 1), 3, 'ga-dot ga-c3');
      if (s.t >= 0.7) g += ring(P(1, -1), 3, 'ga-dot ga-c3');
      const a = s.a, m = d(a);
      g += tangent(P, a, fx(a), m, 70, 26, 26) + ring(P(a, fx(a)), 3.8, 'ga-dot ga-c1');
      const flat = Math.abs(m) < 0.01;
      return g + say(flat ? `f′(${num(a)}) = 0: stationary point` : `a = ${num(a, 2)}:  f′(a) = ${num(m, 2)}`, 150, 226);
    },
  };

  // ---------- tracing the gradient: f(x) = x² gives f′(x) = 2x ----------
  S['slope-trace'] = {
    title: 'The gradient of x² traces 2x',
    view: V, dur: 13000,
    alt: 'A tangent rolls along y = x². At each x its gradient is plotted as a point. The points line up on y = 2x, the derivative: bring the power down and lower it by one.',
    steps: [
      { t: 0, text: 'Roll a tangent along y = x² and read off its gradient at each x.' },
      { t: 0.08, text: 'Plot each gradient as a point (x ; gradient). At x = 1 the gradient is 2, at x = −1 it is −2.' },
      { t: 0.72, text: 'The points lie on the line y = 2x. So if f(x) = x², f′(x) = 2x.' },
      { t: 0.86, text: 'The power rule: f(x) = axⁿ gives f′(x) = anxⁿ⁻¹. Multiply by the power, then lower the power by 1.' },
    ],
    state(t) { return { t, a: sample([[0, -1.8], [0.08, -1.8], [0.68, 2], [1, 2]], t), line: phase(t, 0.72, 0.82) }; },
    draw(s) {
      const pl = plane(150, 128, 24, { x: [-4.2, 4.6], y: [-3.9, 4.4], tx: [-4, 4], ty: [-3, 4] });
      const { P } = pl, a = s.a;
      let g = pl.axes() + curve(pl, x => x * x, -2.15, 2.15, -3.9, 4.4) + label(P(-2.7, 4.0), 'y = x²');
      if (s.line > 0.01) g += fade(s.line, curve(pl, x => 2 * x, -1.95, 2.2, -3.9, 4.4, 'ga-ln ga-k4') + label(P(3.1, 3.4), 'y = 2x'));
      for (let x = -1.8; x <= a + 1e-9; x += 0.2) g += dot(P(x, 2 * x));
      g += tangent(P, a, a * a, 2 * a, 54, 24, 24) + ring(P(a, a * a), 3.6, 'ga-dot ga-c1') + ring(P(a, 2 * a), 3.4, 'ga-dot ga-c4');
      return g + say(s.t >= 0.72 ? 'f(x) = x²  ⇒  f′(x) = 2x' : `x = ${num(a, 1)}:  gradient ${num(2 * Math.round(a * 10) / 10, 1)}`, 150, 226);
    },
  };

  // ---------- f and f′ stacked ----------
  S['f-and-fprime'] = {
    title: 'A graph and its derivative',
    view: V, dur: 13000,
    alt: 'The cubic f(x) = (x³ − 3x)/2 on top and its derivative f′(x) = (3x² − 3)/2 below. A guide line sweeps across: where f rises, f′ is above the axis; where f falls, f′ is below. The turning points of f at x = −1 and x = 1 line up with the x-intercepts of f′.',
    steps: [
      { t: 0, text: 'Top: a cubic f. Bottom: its derivative f′, a parabola. Same x-axis scale.' },
      { t: 0.08, text: 'Sweep across. Where f is increasing, f′ is positive (above its axis).' },
      { t: 0.28, text: 'At the turning point x = −1, f′(x) = 0: the parabola cuts its axis.' },
      { t: 0.45, text: 'Where f is decreasing, f′ is negative.' },
      { t: 0.66, text: 'At x = 1 the other turning point, f′ = 0 again. Turning points of f are the x-intercepts of f′.' },
    ],
    state(t) { return { t, x: sample([[0, -2.3], [0.08, -2.3], [0.28, -1], [0.4, -1], [0.66, 1], [0.78, 1], [1, 2.3]], t) }; },
    draw(s) {
      const fx = x => (x * x * x - 3 * x) / 2, d = x => (3 * x * x - 3) / 2;
      const T = axes2(150, 64, 52, 18, { x: [-2.6, 2.7], y: [-2.3, 2.6], tx: [-2, -1, 1, 2] });
      const B = axes2(150, 176, 52, 14, { x: [-2.6, 2.7], y: [-1.8, 3.6] });
      let g = T.g + B.g + T.path(fx, -2.5, 2.5) + B.path(d, -2.6, 2.6, 'ga-ln ga-k4');
      g += label({ x: 34, y: 22 }, 'f') + label({ x: 34, y: 140 }, 'f′');
      const x = s.x, up = d(x) > 0.02, down = d(x) < -0.02;
      g += seg({ x: T.P(x, 0).x, y: 18 }, { x: T.P(x, 0).x, y: 214 }, 'ga-ln ga-dash ga-k3');
      for (const r of [-1, 1]) if ((r === -1 && s.t >= 0.28) || (r === 1 && s.t >= 0.66)) g += ring(T.P(r, fx(r)), 3, 'ga-dot ga-c3') + ring(B.P(r, 0), 3, 'ga-dot ga-c3');
      g += ring(T.P(x, fx(x)), 3.6, 'ga-dot ga-c1') + ring(B.P(x, d(x)), 3.6, 'ga-dot ga-c4');
      const r = up ? 'f increasing  ⇔  f′(x) > 0' : down ? 'f decreasing  ⇔  f′(x) < 0' : 'turning point  ⇔  f′(x) = 0';
      return g + say(r, 150, 228);
    },
  };

  // ---------- optimisation: an open box ----------
  S['optimise-box'] = {
    title: 'Optimisation: the biggest box',
    view: V, dur: 13000,
    alt: 'Squares of side x are cut from the corners of a 12 by 12 sheet to fold an open box with volume V(x) = x(12 − 2x)². As x changes, a point moves along the graph of V. The maximum is at x = 2, where V′(x) = 0 and V = 128.',
    steps: [
      { t: 0, text: 'Cut a square of side x from each corner of a 12 × 12 sheet and fold up the sides. The volume is V(x) = x(12 − 2x)².' },
      { t: 0.1, text: 'Try different cuts. Too small and the box is flat; too big and the base vanishes.' },
      { t: 0.62, text: 'The best cut is where the graph turns: V′(x) = 0. V′(x) = 12(x − 2)(x − 6), so x = 2 (x = 6 leaves no base).' },
      { t: 0.82, text: 'V(2) = 2 × 8² = 128 is the maximum volume. Check it is a maximum, not a minimum.' },
    ],
    state(t) { return { t, x: sample([[0, 0.6], [0.1, 0.6], [0.32, 4.2], [0.42, 4.2], [0.6, 2], [1, 2]], t), tan: phase(t, 0.62, 0.72) }; },
    draw(s) {
      const x = s.x, V = v => v * (12 - 2 * v) * (12 - 2 * v);
      const k = 7, ox = 12, oy = 36, side = 12 * k, c = x * k;
      let g = `<rect class="ga-mk" x="${ox}" y="${oy}" width="${side}" height="${side}"/>` + rect(ox + c, oy + c, side - 2 * c, side - 2 * c, 'ga-w ga-c2');
      for (const [cx, cy] of [[ox, oy], [ox + side - c, oy], [ox, oy + side - c], [ox + side - c, oy + side - c]]) g += rect(cx, cy, c, c, 'ga-w ga-c1') + `<rect class="ga-mk" stroke-dasharray="3 2" x="${f(cx)}" y="${f(cy)}" width="${f(c)}" height="${f(c)}"/>`;
      g += label({ x: ox + side / 2, y: oy - 10 }, '12') + label({ x: ox + c / 2, y: oy + side + 12 }, 'x');
      const A = axes2(128, 196, 25, 1.1, { x: [0, 6.4], y: [0, 142], tx: [2, 4, 6], ty: [], xl: 'x', yl: 'V' });
      g += A.g + A.path(V, 0, 6) + label({ x: 116, y: A.P(0, 128).y }, '128') + seg({ x: 125, y: A.P(0, 128).y }, { x: 131, y: A.P(0, 128).y }, 'ga-mk');
      if (s.tan > 0.01) g += fade(s.tan, seg(A.P(1, 128), A.P(3, 128), 'ga-ln ga-k1') + seg(A.P(2, 0), A.P(2, 128), 'ga-ln ga-dash'));
      g += ring(A.P(x, V(x)), 3.8, 'ga-dot ga-c4');
      return g + say(s.t >= 0.62 ? 'V′(2) = 0:  V(2) = 128, the maximum' : `x = ${num(x, 1)}:  V = ${num(V(x), 0)}`, 150, 226);
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
