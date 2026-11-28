/* Geometry animations for the Unit 0 lessons. Dependency-free: each scene is a
   pure state(t) -> numbers function plus a draw(state) -> SVG string, so the
   maths can be tested in Node and the browser just repaints an <svg> per frame.
   Conventions match the static figures (caps-gen.js FIG): angles in degrees,
   measured anticlockwise from the positive x-axis with y pointing up; arcs,
   tick marks, parallel arrows and right-angle squares drawn the same way.
   The controller (play/replay, step, scrub, auto-play once when scrolled into
   view, reduced motion = final frame) only runs where there is a document. */
(function (root) {
  'use strict';

  // ---------- pure helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rad = d => d * Math.PI / 180;
  // Phase progress: 0 before a, 1 after b, eased in between.
  const phase = (t, a, b) => ease(clamp((t - a) / (b - a)));
  // Keyframes [[t, value], ...] sorted by t; eased between neighbours, held outside.
  function sample(keys, t) {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1];
        return t1 === t0 ? v1 : lerp(v0, v1, ease((t - t0) / (t1 - t0)));
      }
    }
    return keys[keys.length - 1][1];
  }
  // Index of the step that is showing at time t (steps sorted by t).
  function stepAt(steps, t) {
    let i = 0;
    for (let k = 0; k < steps.length; k++) if (t >= steps[k].t - 1e-9) i = k;
    return i;
  }
  // Where the next / previous step boundary is, for the step buttons.
  function nextStop(steps, t) {
    for (const s of steps) if (s.t > t + 1e-6) return s.t;
    return 1;
  }
  function prevStop(steps, t) {
    let out = 0;
    for (const s of steps) if (s.t < t - 1e-6) out = s.t;
    return out;
  }
  const polar = (c, r, deg) => ({ x: c.x + r * Math.cos(rad(deg)), y: c.y - r * Math.sin(rad(deg)) });
  const angleOf = (v, p) => Math.atan2(-(p.y - v.y), p.x - v.x) * 180 / Math.PI;
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  // Rotate p about c by deg anticlockwise (maths sense, so clockwise on screen is negative).
  function rotate(p, c, deg) {
    const a = rad(deg), dx = p.x - c.x, dy = -(p.y - c.y);
    return { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y - (dx * Math.sin(a) + dy * Math.cos(a)) };
  }
  // Apex of a triangle on base BC (B left) with base angles b and c.
  function apex(B, C, b, c) {
    const base = C.x - B.x, tb = Math.tan(rad(b)), tc = Math.tan(rad(c));
    const x = base * tc / (tb + tc);
    return { x: B.x + x, y: B.y - x * tb };
  }
  // The angle at v between rays to p and q, as [from, to] with to - from in (0, 180].
  function between(v, p, q) {
    let a = angleOf(v, p), b = angleOf(v, q);
    let d = b - a;
    while (d <= -180) d += 360;
    while (d > 180) d -= 360;
    return d >= 0 ? [a, a + d] : [b, b - d];
  }
  const deg = d => Math.round(d) + '°';
  // Radius from the vertex for a wedge label. Grows as the angle narrows so
  // the digit stays clear of the two rays, and is never closer than `base`.
  function labelR(span, base, minClear = 11) {
    const need = minClear / Math.sin(rad(Math.max(span, 8) / 2));
    const extra = span < 55 ? (55 - span) * 0.55 : 0;
    return Math.min(72, Math.max(base, need) + extra);
  }

  // ---------- SVG pieces (strings) ----------
  const f = n => (Math.round(n * 10) / 10).toString();
  const seg = (p, q, cls = 'ga-ln') => `<line class="${cls}" x1="${f(p.x)}" y1="${f(p.y)}" x2="${f(q.x)}" y2="${f(q.y)}"/>`;
  const dot = p => `<circle class="ga-dot" cx="${f(p.x)}" cy="${f(p.y)}" r="2.4"/>`;
  const txt = (p, s, cls = 'ga-t') => `<text class="${cls}" x="${f(p.x)}" y="${f(p.y)}" text-anchor="middle" dominant-baseline="middle">${s}</text>`;
  function name(p, s, away, d = 13) {
    const dx = p.x - away.x, dy = p.y - away.y, L = Math.hypot(dx, dy) || 1;
    return dot(p) + txt({ x: p.x + dx / L * d, y: p.y + dy / L * d }, s, 'ga-pt');
  }
  // Filled sector plus its arc, from a1 to a2 anticlockwise (degrees).
  function wedge(v, r, a1, a2, colour, label, lr = 15) {
    const span = a2 - a1;
    if (!(span > 0.2)) return '';
    const p1 = polar(v, r, a1), p2 = polar(v, r, a2), big = span > 180 ? 1 : 0;
    const arcD = `M${f(p1.x)},${f(p1.y)} A${r},${r} 0 ${big} 0 ${f(p2.x)},${f(p2.y)}`;
    let s = `<path class="ga-w ga-c${colour}" d="M${f(v.x)},${f(v.y)} L${f(p1.x)},${f(p1.y)} A${r},${r} 0 ${big} 0 ${f(p2.x)},${f(p2.y)} Z"/>`;
    s += `<path class="ga-arc ga-s${colour}" d="${arcD}"/>`;
    if (label && span > 12) s += txt(polar(v, labelR(span, r + lr), a1 + span / 2), label);
    return s;
  }
  function ticks(p, q, n = 1) {
    const m = mid(p, q), L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const u = { x: (q.x - p.x) / L, y: (q.y - p.y) / L }, nr = { x: -u.y, y: u.x };
    let s = '';
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 4, c = { x: m.x + u.x * o, y: m.y + u.y * o };
      s += seg({ x: c.x - nr.x * 5, y: c.y - nr.y * 5 }, { x: c.x + nr.x * 5, y: c.y + nr.y * 5 }, 'ga-mk');
    }
    return s;
  }
  function arrow(p, q, at = 0.5) {
    const L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const u = { x: (q.x - p.x) / L, y: (q.y - p.y) / L }, nr = { x: -u.y, y: u.x };
    const tip = { x: lerp(p.x, q.x, at), y: lerp(p.y, q.y, at) }, back = { x: tip.x - u.x * 6, y: tip.y - u.y * 6 };
    return `<polyline class="ga-mk" points="${f(back.x + nr.x * 4)},${f(back.y + nr.y * 4)} ${f(tip.x)},${f(tip.y)} ${f(back.x - nr.x * 4)},${f(back.y - nr.y * 4)}"/>`;
  }
  function square(v, p, q, s = 9) {
    const u = (a) => { const L = Math.hypot(a.x - v.x, a.y - v.y) || 1; return { x: (a.x - v.x) / L, y: (a.y - v.y) / L }; };
    const a = u(p), b = u(q);
    const P1 = { x: v.x + a.x * s, y: v.y + a.y * s }, P2 = { x: P1.x + b.x * s, y: P1.y + b.y * s }, P3 = { x: v.x + b.x * s, y: v.y + b.y * s };
    return `<polyline class="ga-mk" points="${f(P1.x)},${f(P1.y)} ${f(P2.x)},${f(P2.y)} ${f(P3.x)},${f(P3.y)}"/>`;
  }
  const readout = (s, x = 150, y = 0) => txt({ x, y }, s, 'ga-read');

  // ---------- scenes ----------
  const SCENES = {};

  SCENES['vert-opp'] = {
    title: 'Vertically opposite angles',
    view: '8 -16 284 250', dur: 7000,
    alt: 'Two lines cross at O. As one line turns, angles 1 and 3 stay equal, and so do angles 2 and 4.',
    steps: [
      { t: 0, text: 'Lines AB and CD cross at O, making four angles.' },
      { t: 0.25, text: 'Turn line CD. Angles 1 and 3 change together; so do 2 and 4.' },
      { t: 0.85, text: 'At every position ∠1 = ∠3 and ∠2 = ∠4: vertically opposite angles are equal.' },
    ],
    state(t) {
      const th = sample([[0, 35], [0.25, 35], [0.5, 135], [0.72, 80], [0.85, 60], [1, 60]], t);
      return { th, a1: th, a2: 180 - th, a3: th, a4: 180 - th };
    },
    draw(s) {
      const O = { x: 150, y: 100 }, A = polar(O, 120, 180), B = polar(O, 120, 0), C = polar(O, 96, 180 + s.th), D = polar(O, 96, s.th);
      let g = wedge(O, 26, 0, s.th, 1, '1') + wedge(O, 26, 180, 180 + s.th, 1, '3') +
        wedge(O, 20, s.th, 180, 2, '2') + wedge(O, 20, 180 + s.th, 360, 2, '4');
      g += seg(A, B) + seg(C, D);
      const away = { x: O.x, y: O.y };
      const cap = (p, s) => name(p, s, { x: p.x - (p.x >= O.x ? 20 : -20), y: p.y });
      g += name(A, 'A', away) + name(B, 'B', away) + cap(C, 'C') + cap(D, 'D') + name(O, 'O', { x: O.x + 30, y: O.y + 60 }, 16);
      g += readout(`∠1 = ∠3 = ${deg(s.a1)}    ∠2 = ∠4 = ${deg(s.a2)}`, 150, 222);
      return g;
    },
  };

  const RP = [80, 110, 70, 100], RP0 = 20;
  SCENES['round-point'] = {
    title: 'Angles round a point',
    view: '20 -8 260 222', dur: 6500,
    alt: 'Four angles round a point O fill in one after another and add up to 360 degrees.',
    steps: [
      { t: 0, text: 'Four angles share the corner O.' },
      { t: 0.08, text: 'Sweep a ray once round O, adding each angle as it passes.' },
      { t: 0.86, text: 'One full turn: angles round a point add up to 360°.' },
    ],
    state(t) {
      const S = sample([[0, 0], [0.08, 0], [0.86, 360], [1, 360]], t);
      let cum = 0;
      const filled = RP.map(a => { const v = clamp(S - cum, 0, a); cum += a; return v; });
      return { S, filled, sum: filled.reduce((x, y) => x + y, 0) };
    },
    draw(s) {
      const O = { x: 150, y: 98 };
      let g = '', cum = 0;
      RP.forEach((a, i) => { g += wedge(O, 24 + (i % 2) * 6, RP0 + cum, RP0 + cum + s.filled[i], i + 1, s.filled[i] >= a - 0.5 ? deg(a) : '', 18); cum += a; });
      cum = 0;
      RP.forEach((a, i) => { if (s.S >= cum - 1e-6) g += seg(O, polar(O, 82, RP0 + cum)); cum += a; });
      if (s.S > 0 && s.S < 360) g += seg(O, polar(O, 82, RP0 + s.S), 'ga-ln ga-hot');
      g += name(O, 'O', { x: O.x + 40, y: O.y + 70 }, 14);
      const parts = s.filled.map((v, i) => (v >= RP[i] - 0.5 ? deg(RP[i]) : v > 0.5 ? deg(v) : null)).filter(Boolean);
      g += readout(parts.length ? `${parts.join(' + ')} = ${deg(s.sum)}${s.sum >= 359.5 ? ', a full turn' : ''}` : 'Angles round O', 150, 206);
      return g;
    },
  };

  SCENES['straight-line'] = {
    title: 'Angles on a straight line',
    view: '0 26 300 152', dur: 6500,
    alt: 'A ray swings on a straight line. The two angles it makes always add up to 180 degrees.',
    steps: [
      { t: 0, text: 'Ray BD stands on the straight line AC.' },
      { t: 0.15, text: 'Swing the ray: one angle grows as the other shrinks.' },
      { t: 0.82, text: 'Together they always fill a half turn: ∠s on a str line add up to 180°.' },
    ],
    state(t) {
      const th = sample([[0, 140], [0.15, 140], [0.45, 30], [0.7, 115], [0.82, 50], [1, 50]], t);
      return { th, x: th, y: 180 - th, sum: 180 };
    },
    draw(s) {
      const B = { x: 150, y: 140 }, A = { x: 20, y: 140 }, C = { x: 280, y: 140 }, D = polar(B, 96, s.th);
      let g = wedge(B, 22, 0, s.th, 1, deg(s.x), 17) + wedge(B, 30, s.th, 180, 2, deg(s.y), 17);
      g += seg(A, C) + seg(B, D);
      g += name(A, 'A', { x: 40, y: 100 }) + name(C, 'C', { x: 260, y: 100 }) + name(B, 'B', { x: 150, y: 100 }, 14) + name(D, 'D', B);
      g += readout(`${deg(s.y)} + ${deg(s.x)} = 180°`, 150, 168);
      return g;
    },
  };

  // AB ∥ CD with a transversal through M at angle th; G on AB, H on CD.
  function parallelFrame(th) {
    const M = { x: 160, y: 105 }, k = 45 / Math.tan(rad(th));
    const G = { x: M.x + k, y: 60 }, H = { x: M.x - k, y: 150 };
    return { M, G, H, E: polar(G, 42, th), F: polar(H, 42, th + 180) };
  }
  SCENES['parallel'] = {
    title: 'Parallel lines: corresponding, alternate and co-interior angles',
    view: '10 6 300 230', dur: 11000,
    alt: 'An angle slides down a transversal between parallel lines to show corresponding angles, turns half a turn to show alternate angles, and the co-interior pair always adds up to 180 degrees.',
    steps: [
      { t: 0, text: 'AB ∥ CD, cut by the transversal EF.' },
      { t: 0.05, text: 'Slide the angle at G down the transversal: it fits exactly at H. Corresponding ∠s are equal (F shape).' },
      { t: 0.36, text: 'Turn it half a turn about the middle of GH: it fits on the other side. Alternate ∠s are equal (Z shape).' },
      { t: 0.66, text: 'The two inside angles on one side always make 180°, however EF tilts. Co-interior ∠s (C shape).' },
    ],
    state(t) {
      const th = t < 0.66 ? 60 : sample([[0.66, 60], [0.78, 78], [0.9, 48], [1, 60]], t);
      const ph = t < 0.36 ? 1 : t < 0.66 ? 2 : 3;
      return { t, ph, th, u: phase(t, 0.08, 0.3), phi: 180 * phase(t, 0.4, 0.6), corr: th, alt: th, coG: 180 - th, coH: th };
    },
    draw(s) {
      const { M, G, H, E, F } = parallelFrame(s.th);
      const A = { x: 20, y: 60 }, B = { x: 300, y: 60 }, C = { x: 20, y: 150 }, D = { x: 300, y: 150 };
      let g = '';
      if (s.ph === 1) {
        g += wedge(G, 22, 0, s.th, 1, deg(s.th));
        const P = { x: lerp(G.x, H.x, s.u), y: lerp(G.y, H.y, s.u) };
        g += wedge(P, 22, 0, s.th, 1, s.u > 0.98 ? deg(s.th) : '');
      } else if (s.ph === 2) {
        g += wedge(H, 22, 0, s.th, 1, deg(s.th));
        const P = rotate(H, M, s.phi);
        g += wedge(P, 22, s.phi, s.th + s.phi, 1, s.phi > 179 ? deg(s.th) : '');
      } else {
        g += wedge(G, 20, 180 + s.th, 360, 2, deg(s.coG), 16) + wedge(H, 22, 0, s.th, 1, deg(s.coH));
      }
      g += seg(A, B) + seg(C, D) + seg(E, F) + arrow(A, B, 0.88) + arrow(C, D, 0.88);
      g += name(A, 'A', { x: 40, y: 0 }) + name(B, 'B', { x: 280, y: 0 }) + name(C, 'C', { x: 40, y: 400 }) + name(D, 'D', { x: 280, y: 400 });
      g += name(G, 'G', { x: G.x + 20, y: 20 }, 13) + name(H, 'H', { x: H.x - 20, y: 190 }, 13) + name(E, 'E', G) + name(F, 'F', { x: F.x + 30, y: F.y });
      const r = s.ph === 1 ? `corresp ∠s: ${deg(s.th)} = ${deg(s.th)}` : s.ph === 2 ? `alt ∠s: ${deg(s.th)} = ${deg(s.th)}` : `co-int ∠s: ${deg(s.coG)} + ${deg(s.coH)} = 180°`;
      g += readout(r, 160, 222);
      return g;
    },
  };

  // Triangle ABC on base BC with base angles 55° and 65°.
  const TB = 55, TC = 65;
  function triFrame() {
    const B = { x: 40, y: 190 }, C = { x: 250, y: 190 };
    return { B, C, A: apex(B, C, TB, TC) };
  }
  SCENES['tri-sum'] = {
    title: 'The angles of a triangle add up to 180°',
    view: '0 -20 300 248', dur: 10000,
    alt: 'Copies of the two base angles of a triangle turn up to the top corner, where with the top angle they make a straight line: 180 degrees.',
    steps: [
      { t: 0, text: 'Any triangle, with angles a, b and c.' },
      { t: 0.12, text: 'Draw a line through A parallel to BC.' },
      { t: 0.28, text: 'Turn ∠B half a turn about the middle of AB: it fits at A (alternate ∠s).' },
      { t: 0.56, text: 'Do the same with ∠C, about the middle of AC.' },
      { t: 0.84, text: 'b, a and c now sit along a straight line, so a + b + c = 180°.' },
    ],
    state(t) {
      return { t, a: 180 - TB - TC, b: TB, c: TC, line: phase(t, 0.12, 0.26), pb: 180 * phase(t, 0.3, 0.52), pc: 180 * phase(t, 0.58, 0.8) };
    },
    draw(s) {
      const { A, B, C } = triFrame();
      let g = wedge(B, 22, 0, s.b, 1, 'b') + wedge(C, 22, 180 - s.c, 180, 3, 'c') + wedge(A, 20, 180 + s.b, 360 - s.c, 2, 'a', 13);
      if (s.pb > 0) g += wedge(rotate(B, mid(A, B), s.pb), 22, s.pb, s.b + s.pb, 1, s.pb > 179 ? 'b' : '');
      if (s.pc > 0) g += wedge(rotate(C, mid(A, C), s.pc), 22, 180 - s.c + s.pc, 180 + s.pc, 3, s.pc > 179 ? 'c' : '');
      if (s.line > 0) {
        const L = 125 * s.line;
        g += seg({ x: A.x - L, y: A.y }, { x: A.x + L, y: A.y }, 'ga-ln ga-dash');
        if (s.line > 0.99) g += arrow({ x: A.x - L, y: A.y }, { x: A.x + L, y: A.y }, 0.8) + arrow(B, C, 0.62);
      }
      g += seg(A, B) + seg(B, C) + seg(C, A);
      const cen = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
      g += name(A, 'A', { x: A.x, y: A.y + 40 }, 13) + name(B, 'B', cen) + name(C, 'C', cen);
      const done = s.t >= 0.84;
      g += readout(done ? `${deg(s.b)} + ${deg(s.a)} + ${deg(s.c)} = 180°` : `a = ${deg(s.a)}   b = ${deg(s.b)}   c = ${deg(s.c)}`, 150, 220);
      return g;
    },
  };

  SCENES['ext-angle'] = {
    title: 'The exterior angle of a triangle',
    view: '0 -20 330 248', dur: 10000,
    alt: 'The two interior opposite angles of a triangle move to the outside corner and exactly fill the exterior angle.',
    steps: [
      { t: 0, text: 'Extend BC to D. ∠ACD is an exterior angle of △ABC.' },
      { t: 0.14, text: 'Draw CE parallel to BA.' },
      { t: 0.3, text: 'Slide ∠B along BD to C: it fits under CE (corresponding ∠s).' },
      { t: 0.56, text: 'Turn ∠A half a turn about the middle of AC: it fits above CE (alternate ∠s).' },
      { t: 0.84, text: 'Together they fill ∠ACD: exterior ∠ = the sum of the two interior opposite ∠s.' },
    ],
    state(t) {
      const a = 180 - TB - TC;
      return { t, a, b: TB, c: TC, ext: 180 - TC, line: phase(t, 0.14, 0.28), u: phase(t, 0.32, 0.52), pa: 180 * phase(t, 0.58, 0.8) };
    },
    draw(s) {
      const { A, B, C } = triFrame();
      const D = { x: 320, y: C.y };
      let g = wedge(C, 34, 0, s.ext, 4, s.t >= 0.84 ? deg(s.ext) : '', 14);
      g += wedge(B, 22, 0, s.b, 1, 'b') + wedge(A, 20, 180 + s.b, 360 - s.c, 2, 'a', 13);
      if (s.u > 0) g += wedge({ x: lerp(B.x, C.x, s.u), y: B.y }, 22, 0, s.b, 1, s.u > 0.99 ? 'b' : '');
      if (s.pa > 0) g += wedge(rotate(A, mid(A, C), s.pa), 20, 180 + s.b + s.pa, 360 - s.c + s.pa, 2, s.pa > 179 ? 'a' : '', 13);
      if (s.line > 0) {
        const E = polar(C, 95 * s.line, s.b);
        g += seg(C, E, 'ga-ln ga-dash');
        if (s.line > 0.99) g += name(E, 'E', C) + arrow(C, E, 0.75) + arrow(B, A, 0.55);
      }
      g += seg(A, B) + seg(B, C) + seg(C, A) + seg(C, D);
      const cen = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
      g += name(A, 'A', { x: A.x, y: A.y + 40 }, 13) + name(B, 'B', cen) + name(C, 'C', { x: C.x - 10, y: C.y - 40 }) + name(D, 'D', { x: D.x - 20, y: D.y - 20 });
      g += readout(s.t >= 0.84 ? `∠ACD = ${deg(s.b)} + ${deg(s.a)} = ${deg(s.ext)}` : `a = ${deg(s.a)}   b = ${deg(s.b)}`, 165, 220);
      return g;
    },
  };

  const IB = 65;
  function isoFrame() {
    const B = { x: 70, y: 190 }, C = { x: 230, y: 190 };
    const A = apex(B, C, IB, IB);
    return { A, B, C, D: { x: A.x, y: B.y } };
  }
  SCENES['iso-fold'] = {
    title: 'Isosceles triangle: the base angles are equal',
    view: '30 -6 240 236', dur: 8000,
    alt: 'An isosceles triangle is folded along its line of symmetry; the left base angle lands exactly on the right base angle.',
    steps: [
      { t: 0, text: 'AB = AC. AD is the line of symmetry, at right angles to BC.' },
      { t: 0.14, text: 'Fold along AD. AB lands exactly on AC…' },
      { t: 0.5, text: '…so B lands on C, and ∠B sits exactly on ∠C.' },
      { t: 0.72, text: 'Base angles of an isosceles triangle are equal: ∠s opp equal sides.' },
    ],
    state(t) {
      const k = sample([[0, 1], [0.14, 1], [0.5, -1], [0.72, -1], [1, 1]], t);
      const { B, D } = isoFrame();
      return { t, k, Bx: D.x + (B.x - D.x) * k, angle: IB };
    },
    draw(s) {
      const { A, C, D } = isoFrame();
      const Bp = { x: s.Bx, y: C.y };
      let g = `<polygon class="ga-face${s.k < 0 ? ' back' : ''}" points="${f(A.x)},${f(A.y)} ${f(Bp.x)},${f(Bp.y)} ${f(D.x)},${f(D.y)}"/>`;
      g += wedge(C, 22, 180 - IB, 180, 1, deg(IB));
      if (Math.abs(s.k) > 0.12) { const [a1, a2] = between(Bp, D, A); g += wedge(Bp, 22, a1, a2, 1, Math.abs(s.k) > 0.98 && s.k > 0 ? deg(IB) : ''); }
      g += seg(A, C) + seg(D, C) + seg(A, D, 'ga-ln ga-dash') + square(D, C, A);
      g += seg(A, Bp) + seg(Bp, D) + ticks(A, Bp) + ticks(A, C);
      g += name(A, 'A', { x: A.x, y: A.y + 40 }, 13) + name(C, 'C', { x: C.x - 20, y: C.y - 20 }) + name(D, 'D', { x: D.x, y: D.y - 30 }, 13);
      if (Math.abs(s.k) > 0.2) g += name(Bp, 'B', { x: Bp.x + (s.k > 0 ? 20 : -20), y: Bp.y - 20 });
      g += readout(s.t >= 0.72 ? `∠B = ∠C = ${deg(IB)}` : 'AB = AC', 150, 222);
      return g;
    },
  };

  // ---------- markup ----------
  function svgOf(sc, t) {
    return `<svg class="ga-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${sc.view}" role="img" aria-label="${sc.alt.replace(/"/g, '')}">${sc.draw(sc.state(t))}</svg>`;
  }
  // Placeholder with the final frame, so the figure reads correctly before (or without) scripting.
  function slot(id) {
    const sc = SCENES[id];
    if (!sc) return '';
    const last = sc.steps[sc.steps.length - 1].text;
    return `<figure class="ganim" data-geo-anim="${id}" aria-label="Animation: ${sc.title}">${svgOf(sc, 1)}` +
      `<figcaption class="ga-cap">${last}</figcaption>` +
      `<div class="ga-bar"><button class="btn sm ga-play" type="button">Play</button>` +
      `<button class="btn ghost sm ga-prev" type="button" aria-label="Previous step">‹</button>` +
      `<button class="btn ghost sm ga-next" type="button" aria-label="Next step">›</button>` +
      `<input class="ga-scrub" type="range" min="0" max="1000" step="1" value="1000" aria-label="Scrub: ${sc.title}"></div></figure>`;
  }

  // ---------- browser controller ----------
  function mount(el) {
    if (!el || el.dataset.gaOn) return;
    const sc = SCENES[el.dataset.geoAnim];
    if (!sc) return;
    el.dataset.gaOn = '1';
    const svg = el.querySelector('.ga-svg'), cap = el.querySelector('.ga-cap');
    const play = el.querySelector('.ga-play'), prev = el.querySelector('.ga-prev'), next = el.querySelector('.ga-next'), scrub = el.querySelector('.ga-scrub');
    const reduced = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t = reduced() ? 1 : 0, playing = false, stopAt = 1, last = 0, shownStep = -1, autoplayed = false;
    cap.setAttribute('aria-live', 'polite');
    function paint() {
      svg.innerHTML = sc.draw(sc.state(t));
      scrub.value = String(Math.round(t * 1000));
      const i = stepAt(sc.steps, t);
      if (i !== shownStep) { shownStep = i; cap.textContent = sc.steps[i].text; }
      play.textContent = playing ? 'Pause' : t >= 1 ? 'Replay' : t > 0 ? 'Play' : 'Play';
      el.classList.toggle('is-playing', playing);
    }
    function tick(now) {
      if (!playing) return;
      const dt = Math.min(64, now - last); last = now;
      t = Math.min(stopAt, t + dt / sc.dur);
      if (t >= stopAt - 1e-9) playing = false;
      paint();
      if (playing) root.requestAnimationFrame(tick);
    }
    function run(to) {
      if (reduced()) { t = to; playing = false; paint(); return; }
      stopAt = to; playing = true; last = root.performance.now(); paint(); root.requestAnimationFrame(tick);
    }
    play.onclick = () => {
      if (playing) { playing = false; paint(); return; }
      if (t >= 1) t = 0;
      run(1);
    };
    next.onclick = () => { playing = false; run(nextStop(sc.steps, t)); };
    prev.onclick = () => { playing = false; t = prevStop(sc.steps, t); paint(); };
    scrub.oninput = () => { playing = false; t = Number(scrub.value) / 1000; paint(); };
    paint();
    if (!reduced() && root.IntersectionObserver) {
      const io = new root.IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6 && !autoplayed) { autoplayed = true; io.disconnect(); if (t === 0) run(1); }
        }
      }, { threshold: [0, 0.6, 1] });
      io.observe(el);
    }
  }
  function mountAll(scope) {
    const r = scope || (root.document && root.document);
    if (!r || !r.querySelectorAll) return;
    if (r.matches && r.matches('[data-geo-anim]')) mount(r);
    r.querySelectorAll('[data-geo-anim]:not([data-ga-on])').forEach(mount);
  }
  if (root.document && root.MutationObserver) {
    const start = () => {
      mountAll(root.document);
      new root.MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) mountAll(n); })
        .observe(root.document.body, { childList: true, subtree: true });
    };
    if (root.document.body) start(); else root.document.addEventListener('DOMContentLoaded', start);
  }

  const GeoAnim = { SCENES, slot, mount, mountAll, svgOf, clamp, lerp, ease, phase, sample, stepAt, nextStop, prevStop, polar, angleOf, rotate, apex, between, mid, labelR };
  if (typeof module !== 'undefined' && module.exports) module.exports = GeoAnim;
  root.GeoAnim = GeoAnim;
})(typeof globalThis !== 'undefined' ? globalThis : this);
