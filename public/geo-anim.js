/* Animations for the Unit 0 geometry lessons and the graph-transform key-idea card. Dependency-free: each scene is a
   pure state(t) -> numbers function plus a draw(state) -> SVG string, so the
   maths can be tested in Node and the browser just repaints an <svg> per frame.
   Conventions match the static figures (caps-gen.js FIG): angles in degrees,
   measured anticlockwise from the positive x-axis with y pointing up; arcs,
   tick marks, parallel arrows and right-angle squares drawn the same way.
   The controller (play/replay, step, scrub, auto-play once when scrolled into
   view, reduced motion = final frame) only runs where there is a document.
   Interactive scenes add a model: state(t, model), plus handles(state) for the
   draggable points and move(id, point, model, state) / nudge(id, deg, model,
   state) that return the next model. Handles are real focusable sliders that
   survive repaints, so mouse, touch and the arrow keys all work. */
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
  // Rigid 3D fold of P about the axis a→c by theta degrees (0 = as is,
  // 180 = reflection). The result is the unprojected point {x,y,z}; z is
  // the height off the page. Side lengths in 3D stay constant.
  function fold3(P, a, c, theta) {
    const ux = c.x - a.x, uy = c.y - a.y, L = Math.hypot(ux, uy) || 1;
    const u = { x: ux / L, y: uy / L };
    const t = (P.x - a.x) * u.x + (P.y - a.y) * u.y;
    const F = { x: a.x + u.x * t, y: a.y + u.y * t };
    const vx = P.x - F.x, vy = P.y - F.y, w = Math.hypot(vx, vy);
    const th = rad(theta), cth = Math.cos(th), sth = Math.sin(th);
    if (w < 1e-9) return { x: P.x, y: P.y, z: 0, F, w: 0, vx: 0, vy: 0, ux: u.x, uy: u.y };
    return { x: F.x + vx * cth, y: F.y + vy * cth, z: w * sth, F, w, vx: vx / w, vy: vy / w, ux: u.x, uy: u.y };
  }
  const dist3 = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, (p.z || 0) - (q.z || 0));
  // Skewed projection so a mid-fold flap stays visible (not a line). The
  // "height" leans along the axis toward the midpoint of a—c.
  function projectFold(P3, a, c, tilt = 58) {
    if (Math.abs(P3.z) < 1e-9) return { x: P3.x, y: P3.y };
    const M = mid(a, c);
    let sx = P3.ux, sy = P3.uy;
    if ((M.x - P3.F.x) * sx + (M.y - P3.F.y) * sy < 0) { sx = -sx; sy = -sy; }
    const aT = rad(tilt);
    return { x: P3.x + (P3.vx * Math.cos(aT) + sx * Math.sin(aT)) * P3.z, y: P3.y + (P3.vy * Math.cos(aT) + sy * Math.sin(aT)) * P3.z };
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
  function paraSign(x, y) {
    const h = 5.6, g = 1.7;
    return `<g class="ga-par" aria-hidden="true"><line x1="${f(x - g)}" y1="${f(y - h)}" x2="${f(x - g)}" y2="${f(y + h)}"/><line x1="${f(x + g)}" y1="${f(y - h)}" x2="${f(x + g)}" y2="${f(y + h)}"/></g>`;
  }
  function readout(s, x = 150, y = 0) {
    const parts = String(s).split('∥');
    if (parts.length === 1) return txt({ x, y }, s, 'ga-read');
    const cw = 7.2, mark = 12;
    const widths = parts.map(p => [...p].length * cw);
    const total = widths.reduce((a, b) => a + b, 0) + mark * (parts.length - 1);
    let g = '', cx = x - total / 2;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i]) g += txt({ x: cx + widths[i] / 2, y }, parts[i], 'ga-read');
      cx += widths[i];
      if (i < parts.length - 1) { g += paraSign(cx + mark / 2, y); cx += mark; }
    }
    return g;
  }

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
      const theta = sample([[0, 0], [0.14, 0], [0.5, 180], [0.72, 180], [1, 0]], t);
      const { A, B, C, D } = isoFrame(), B3 = fold3(B, A, D, theta), Bp = projectFold(B3, A, D);
      return { t, theta, Bp, B3, A, B, C, D, Bx: Bp.x, By: Bp.y, lenAB: dist3(A, B3), lenDB: dist3(D, B3) };
    },
    draw(s) {
      const { A, C, D, Bp, theta } = s, back = theta > 90;
      let g = `<polygon class="ga-face${back ? ' back' : ''}" points="${f(A.x)},${f(A.y)} ${f(Bp.x)},${f(Bp.y)} ${f(D.x)},${f(D.y)}"/>`;
      g += wedge(C, 22, 180 - IB, 180, 1, deg(IB));
      if (Math.abs(Math.cos(rad(theta))) > 0.2) { const [a1, a2] = between(Bp, D, A); g += wedge(Bp, 22, a1, a2, 1, theta < 8 || (theta > 172 && theta < 188) ? deg(IB) : ''); }
      if (theta > 2 && theta < 178) g += seg(A, s.B, 'ga-ln ga-dash') + seg(s.B, D, 'ga-ln ga-dash');
      g += seg(A, C) + seg(D, C) + seg(A, D, 'ga-ln ga-dash') + square(D, C, A);
      g += seg(A, Bp) + seg(Bp, D) + ticks(A, Bp) + ticks(A, C);
      g += name(A, 'A', { x: A.x, y: A.y + 40 }, 13) + name(C, 'C', { x: C.x - 20, y: C.y - 20 }) + name(D, 'D', { x: D.x, y: D.y - 30 }, 13);
      if (theta < 75 || theta > 105) g += name(Bp, 'B', { x: Bp.x + (theta < 90 ? 20 : -20), y: Bp.y - 20 });
      g += readout(s.t >= 0.72 ? `∠B = ∠C = ${deg(IB)}` : 'AB = AC', 150, 222);
      return g;
    },
  };

  // ---------- part 2 (congruence, quadrilaterals) and part 3 (midpoints) ----------
  const poly = (pts, cls = 'ga-face') => `<polygon class="${cls}" points="${pts.map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`;
  const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
  const centroid = P => ({ x: P.reduce((a, p) => a + p.x, 0) / P.length, y: P.reduce((a, p) => a + p.y, 0) / P.length });
  const along = (p, q, r) => ({ x: lerp(p.x, q.x, r), y: lerp(p.y, q.y, r) });
  // Where line p1p2 meets line p3p4 (null if parallel).
  function meet(p1, p2, p3, p4) {
    const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
    if (Math.abs(d) < 1e-12) return null;
    const a = p1.x * p2.y - p1.y * p2.x, b = p3.x * p4.y - p3.y * p4.x;
    return { x: (a * (p3.x - p4.x) - (p1.x - p2.x) * b) / d, y: (a * (p3.y - p4.y) - (p1.y - p2.y) * b) / d };
  }
  // Place a shape given in local coordinates: mirror x by k (1 as is, -1 flipped),
  // turn it rot degrees on screen (clockwise), then move its origin to (cx, cy).
  function place(shape, o) {
    const a = rad(o.rot || 0), c = Math.cos(a), s = Math.sin(a), k = o.k == null ? 1 : o.k;
    return shape.map(p => { const x = p.x * k, y = p.y; return { x: o.cx + x * c - y * s, y: o.cy + x * s + y * c }; });
  }
  // The inside angle at corner i of polygon P, as a filled wedge.
  function corner(P, i, r, colour, label = '') {
    const n = P.length, [a1, a2] = between(P[i], P[(i + n - 1) % n], P[(i + 1) % n]);
    return wedge(P[i], r, a1, a2, colour, label, 13);
  }
  const big = (s, x, y) => txt({ x, y }, s, 'ga-big');
  const names = (P, letters, d = 13) => { const c = centroid(P); return P.map((p, i) => name(p, letters[i], c, d)).join(''); };
  const outline = (P, cls = 'ga-ln') => P.map((p, i) => seg(p, P[(i + 1) % P.length], cls)).join('');

  // Four congruence tests. Each moves a copy of ABC onto DEF: slide, turn, flip, turn.
  const TRI = [{ x: -42, y: 30 }, { x: 46, y: 34 }, { x: 2, y: -40 }];
  const RTRI = [{ x: -30, y: -40 }, { x: 40, y: 32 }, { x: -30, y: 32 }];
  const CONG_L = { cx: 80, cy: 108, rot: 0, k: 1 };
  const CONG = [
    { id: 'SSS', shape: TRI, to: { cx: 222, cy: 108, rot: 0, k: 1 },
      parts: [['s', 0, 1, 1, 'S'], ['s', 1, 2, 2, 'S'], ['s', 2, 0, 3, 'S']] },
    { id: 'SAS', shape: TRI, to: { cx: 222, cy: 110, rot: 180, k: 1 },
      parts: [['s', 0, 1, 1, 'S'], ['a', 0, 0, 1, 'A'], ['s', 2, 0, 2, 'S']] },
    { id: 'AAS', shape: TRI, to: { cx: 222, cy: 108, rot: 0, k: -1 },
      parts: [['a', 0, 0, 1, 'A'], ['a', 1, 1, 2, 'A'], ['s', 1, 2, 3, 'S']] },
    { id: 'RHS', shape: RTRI, to: { cx: 222, cy: 108, rot: -90, k: 1 },
      parts: [['r', 2, 2, 0, 'R'], ['s', 0, 1, 1, 'H'], ['s', 1, 2, 2, 'S']] },
  ];
  SCENES['cong-tests'] = {
    title: 'Congruence tests: SSS, SAS, AAS and RHS',
    view: '0 30 300 196', dur: 16000,
    alt: 'For each congruence test, the matching parts of two triangles light up, then a copy of the first triangle slides, turns or flips and lands exactly on the second.',
    steps: [
      { t: 0, text: 'SSS: all three sides match. Slide △ABC across: it lands exactly on △DEF.' },
      { t: 0.25, text: 'SAS: two sides and the angle between them. Turn the copy half a turn and it fits.' },
      { t: 0.5, text: 'AAS: two angles and a side in the same position. Flip the copy over and it fits.' },
      { t: 0.75, text: 'RHS: a right angle, the hypotenuse and one more side. Turn the copy a quarter turn and it fits.' },
    ],
    state(t) {
      const i = Math.min(3, Math.floor(t * 4)), u = clamp(t * 4 - i), c = CONG[i];
      const reveal = clamp((u - 0.04) / 0.36), mv = phase(u, 0.44, 0.84);
      const o = { cx: lerp(CONG_L.cx, c.to.cx, mv), cy: lerp(CONG_L.cy, c.to.cy, mv), rot: lerp(0, c.to.rot, mv), k: lerp(1, c.to.k, mv) };
      return { t, i, u, id: c.id, reveal, mv, shown: Math.floor(reveal * c.parts.length + 1e-9), done: u >= 0.88,
        L: place(c.shape, CONG_L), R: place(c.shape, c.to), M: place(c.shape, o) };
    },
    draw(s) {
      const c = CONG[s.i], { L, R, M } = s;
      let g = poly(L) + poly(R);
      const mark = P => c.parts.slice(0, s.shown).map(([kind, i, j, col]) =>
        kind === 's' ? seg(P[i], P[j], 'ga-ln ga-k' + col) + ticks(P[i], P[j], col) :
        kind === 'a' ? corner(P, i, 16, col) : square(P[i], P[(i + 2) % 3], P[(i + 1) % 3])).join('');
      g += mark(L) + mark(R) + outline(L) + outline(R);
      if (s.mv > 0 && !s.done) g += poly(M, 'ga-face back') + outline(M, 'ga-ln ga-dash');
      g += names(L, 'ABC') + names(R, 'DEF');
      g += big(c.parts.slice(0, s.shown).map(p => p[4]).join(' '), 150, 46);
      g += readout(s.done ? `△ABC ≡ △DEF (${c.id})` : `test ${s.i + 1} of 4: ${c.id}`, 150, 212);
      return g;
    },
  };

  // AAA and SSA do not prove congruence.
  const FA = { b: 50, c: 65 }, SSA = { B: { x: 40, y: 190 }, ang: 35, ba: 150, ac: 100 };
  function ssaFrame() {
    const { B, ang, ba, ac } = SSA, A = polar(B, ba, ang), h = B.y - A.y, dx = Math.sqrt(ac * ac - h * h);
    return { B, A, C1: { x: A.x - dx, y: B.y }, C2: { x: A.x + dx, y: B.y } };
  }
  SCENES['cong-fail'] = {
    title: 'Why AAA and SSA are not congruence tests',
    view: '8 30 288 200', dur: 13000,
    alt: 'A triangle grows and shrinks while its angles stay the same, so equal angles do not fix the size. Then a side swings to two different positions, so two sides and a non-included angle can make two different triangles.',
    steps: [
      { t: 0, text: 'AAA: these triangles have the same three angles…' },
      { t: 0.08, text: '…but the size can change freely. Equal angles fix the shape, not the size: AAA is not a test.' },
      { t: 0.5, text: 'SSA: fix ∠B, side BA and the length AC. Swing AC round A…' },
      { t: 0.74, text: '…it meets the base at two places. Two different triangles fit, so SSA is not a test (unless the angle is 90°: RHS).' },
    ],
    state(t) {
      const sc = sample([[0, 1], [0.08, 1], [0.2, 1.55], [0.32, 0.7], [0.42, 1.4], [0.5, 1.4]], t);
      const { A, C1, C2 } = ssaFrame();
      const a1 = angleOf(A, C1), a2 = angleOf(A, C2);
      const sw = sample([[0.5, a1 + 50], [0.56, a1 + 50], [0.64, a1], [0.7, a1], [0.78, a2], [0.84, a2], [0.9, a1], [1, a1]], t);
      return { t, ph: t < 0.5 ? 1 : 2, sc, sw, C1, C2, A };
    },
    draw(s) {
      let g = '';
      if (s.ph === 1) {
        const B0 = { x: 28, y: 186 }, C0 = { x: 104, y: 186 }, B1 = { x: 156, y: 186 }, C1 = { x: 156 + 76 * s.sc, y: 186 };
        const T0 = [B0, C0, apex(B0, C0, FA.b, FA.c)], T1 = [B1, C1, apex(B1, C1, FA.b, FA.c)];
        for (const T of [T0, T1]) g += poly(T) + corner(T, 0, 14, 1) + corner(T, 1, 14, 3) + corner(T, 2, 12, 2) + outline(T);
        g += names(T0, 'BCA') + names(T1, 'EFD');
        g += readout(`same angles, sides × ${s.sc.toFixed(2)}: not ≡`, 150, 214);
        g += big('A A A', 150, 46);
      } else {
        const { A, C1, C2 } = s, { B } = SSA, P = polar(A, SSA.ac, s.sw), end = s.t >= 0.9;
        g += seg(B, { x: 284, y: B.y }) + wedge(B, 26, 0, SSA.ang, 1, deg(SSA.ang), 14) + seg(B, A) + ticks(B, A, 1);
        const a1 = angleOf(A, C1) - 14, a2 = angleOf(A, C2) + 14, pts = [];
        for (let i = 0; i <= 24; i++) { const q = polar(A, SSA.ac, lerp(a1, a2, i / 24)); pts.push(f(q.x) + ',' + f(q.y)); }
        g += `<polyline class="ga-mk" points="${pts.join(' ')}" stroke-dasharray="3 4" opacity=".5"/>`;
        if (end) {
          g += poly([B, C1, A]) + poly([B, C2, A], 'ga-face back');
          g += seg(A, C1, 'ga-ln ga-k2') + ticks(A, C1, 2) + seg(A, C2, 'ga-ln ga-k2') + ticks(A, C2, 2);
          g += name(C1, 'C', { x: C1.x, y: C1.y - 30 }, 14) + name(C2, 'C′', { x: C2.x, y: C2.y - 30 }, 14);
        } else {
          g += seg(A, P, 'ga-ln ga-k2') + ticks(A, P, 2) + dot(P);
          if (Math.abs(P.y - B.y) < 0.6) g += name(P, P.x < A.x ? 'C' : 'C′', { x: P.x, y: P.y - 30 }, 14);
        }
        g += name(A, 'A', B, 13) + name(B, 'B', { x: B.x + 20, y: B.y - 20 }, 13);
        g += readout(end ? 'two triangles fit: SSA is not a test' : 'BA and AC fixed, ∠B fixed', 150, 220);
        g += big('S S A', 150, 46);
      }
      return g;
    },
  };

  // Kite ABCD (AB = AD, CB = CD): fold along AC and B lands on D.
  const KITE = { A: { x: 40, y: 110 }, B: { x: 130, y: 40 }, C: { x: 290, y: 110 }, D: { x: 130, y: 180 } };
  SCENES['kite-flip'] = {
    title: 'Kite: fold along the diagonal',
    view: '14 0 300 234', dur: 8000,
    alt: 'A kite is folded along its diagonal AC. Corner B lands exactly on corner D, so the two triangles are congruent and the angles at B and D are equal.',
    steps: [
      { t: 0, text: 'AB = AD and CB = CD, and AC belongs to both triangles.' },
      { t: 0.15, text: 'Fold △ABC over the diagonal AC…' },
      { t: 0.58, text: '…B lands exactly on D: △ABC ≡ △ADC (SSS), so ∠B = ∠D (≡△s).' },
    ],
    state(t) {
      const theta = sample([[0, 0], [0.15, 0], [0.56, 180], [1, 180]], t);
      const { A, B, C, D } = KITE, B3 = fold3(B, A, C, theta), Bp = projectFold(B3, A, C);
      return { t, theta, Bp, B3, A, B, C, D, lenAB: dist3(A, B3), lenCB: dist3(C, B3) };
    },
    draw(s) {
      const { A, B, C, D, Bp, theta } = s, done = s.t >= 0.58, back = theta > 90;
      let g = poly([A, D, C]) + poly([A, Bp, C], back ? 'ga-face back' : 'ga-face');
      g += corner([A, D, C], 1, 18, 1);
      if (Math.abs(Math.cos(rad(theta))) > 0.2) g += corner([A, Bp, C], 1, 18, 1);
      if (theta > 2 && theta < 178) g += seg(A, B, 'ga-ln ga-dash') + seg(B, C, 'ga-ln ga-dash');
      g += seg(A, D) + seg(D, C) + seg(A, C) + seg(A, Bp) + seg(Bp, C);
      g += ticks(A, Bp, 1) + ticks(A, D, 1) + ticks(C, Bp, 2) + ticks(C, D, 2);
      g += name(A, 'A', C) + name(C, 'C', A) + name(D, 'D', { x: D.x, y: D.y - 30 }, 14);
      if (theta < 80) g += name(Bp, 'B', { x: Bp.x, y: Bp.y + 30 }, 14);
      g += readout(done ? '△ABC ≡ △ADC (SSS)   ∠B = ∠D' : 'AB = AD   CB = CD   AC common', 152, 222);
      return g;
    },
  };

  // Bow-tie: AE and BD cross at C, AC = CE, BC = CD. A half-turn about C maps ABC onto EDC.
  const BOW = (() => { const C = { x: 160, y: 118 }, A = { x: 78, y: 68 }, B = { x: 78, y: 168 };
    return { A, B, C, D: { x: 2 * C.x - B.x, y: 2 * C.y - B.y }, E: { x: 2 * C.x - A.x, y: 2 * C.y - A.y } }; })();
  SCENES['bowtie-turn'] = {
    title: 'Bow-tie: half a turn about the crossing point',
    view: '16 8 288 236', dur: 8000,
    alt: 'Two lines cross at C. Triangle ABC turns half a turn about C and lands exactly on triangle EDC.',
    steps: [
      { t: 0, text: 'AE and BD cross at C, with AC = CE and BC = CD.' },
      { t: 0.12, text: '∠ACB = ∠ECD (vert opp ∠s): the angle sits between the equal sides, so this is SAS.' },
      { t: 0.32, text: 'Turn △ABC half a turn about C…' },
      { t: 0.76, text: '…A lands on E and B on D: △ABC ≡ △EDC (SAS), so AB = ED (≡△s).' },
    ],
    state(t) {
      const phi = 180 * phase(t, 0.34, 0.74);
      const { A, B, C } = BOW;
      return { t, phi, Ap: rotate(A, C, phi), Bp: rotate(B, C, phi), C };
    },
    draw(s) {
      const { A, B, C, D, E } = BOW, done = s.t >= 0.76;
      let g = poly([A, B, C]) + poly([E, D, C]);
      if (s.t >= 0.12) g += corner([A, C, B], 1, 18, 1) + corner([E, C, D], 1, 18, 1);
      g += seg(A, E) + seg(B, D) + seg(A, B, done ? 'ga-ln ga-k3' : 'ga-ln') + seg(D, E, done ? 'ga-ln ga-k3' : 'ga-ln');
      g += ticks(A, C, 1) + ticks(C, E, 1) + ticks(B, C, 2) + ticks(C, D, 2);
      if (s.phi > 0 && !done) g += poly([s.Ap, s.Bp, C], 'ga-face back') + outline([s.Ap, s.Bp, C], 'ga-ln ga-dash');
      g += name(A, 'A', C) + name(B, 'B', C) + name(D, 'D', C) + name(E, 'E', C) + name(C, 'C', { x: C.x, y: C.y + 40 }, 14);
      g += readout(done ? '△ABC ≡ △EDC (SAS)   AB = ED' : s.t >= 0.12 ? 'AC = CE   ∠ACB = ∠ECD   BC = CD' : 'AC = CE   BC = CD', 160, 232);
      return g;
    },
  };

  // Parallelogram ABCD: a half-turn about O (where the diagonals meet) maps it onto itself.
  const PARA = (() => {
    const O = { x: 155, y: 108 }, A = { x: O.x - 88, y: O.y + 40 }, B = { x: O.x + 52, y: O.y + 40 };
    return { A, B, C: { x: 2 * O.x - A.x, y: 2 * O.y - A.y }, D: { x: 2 * O.x - B.x, y: 2 * O.y - B.y }, O };
  })();
  SCENES['para-turn'] = {
    title: 'Parallelogram: half a turn about the centre',
    view: '20 -6 270 246', dur: 9000,
    alt: 'A parallelogram turns half a turn about the point where its diagonals meet and lands on itself: opposite sides and angles swap places, and each diagonal half lands on the other half.',
    steps: [
      { t: 0, text: 'ABCD is a parallelogram. Its diagonals meet at O.' },
      { t: 0.12, text: 'Turn a copy half a turn about O…' },
      { t: 0.56, text: '…it lands on itself: A goes to C, and B goes to D.' },
      { t: 0.74, text: 'So AB = CD, AD = CB and ∠A = ∠C, and OA = OC, OB = OD: the diagonals bisect each other.' },
    ],
    state(t) {
      const phi = 180 * phase(t, 0.14, 0.54), { A, B, C, D, O } = PARA;
      return { t, phi, P: [A, B, C, D].map(p => rotate(p, O, phi)) };
    },
    draw(s) {
      const { A, B, C, D, O } = PARA, Q = [A, B, C, D], done = s.t >= 0.74, P = s.P;
      let g = poly(Q);
      if (done) g += corner(Q, 0, 20, 1) + corner(Q, 2, 20, 1) + corner(Q, 1, 16, 2) + corner(Q, 3, 16, 2);
      g += seg(A, C, 'ga-ln ga-dash') + seg(B, D, 'ga-ln ga-dash');
      g += seg(A, B, done ? 'ga-ln ga-k1' : 'ga-ln') + seg(D, C, done ? 'ga-ln ga-k1' : 'ga-ln') + seg(A, D, done ? 'ga-ln ga-k3' : 'ga-ln') + seg(B, C, done ? 'ga-ln ga-k3' : 'ga-ln');
      g += arrow(A, B, 0.55) + arrow(D, C, 0.55) + arrow(A, D, 0.5) + arrow(B, C, 0.5);
      if (done) g += ticks(A, O, 1) + ticks(O, C, 1) + ticks(B, O, 2) + ticks(O, D, 2);
      if (s.phi > 0 && !done) {
        g += poly(P, 'ga-face back') + seg(P[0], P[1], 'ga-ln ga-k1') + seg(P[0], P[3], 'ga-ln ga-k3') + corner(P, 0, 20, 1);
      }
      if (s.phi === 0) g += corner(Q, 0, 20, 1);
      g += name(A, 'A', O) + name(B, 'B', O) + name(C, 'C', O) + name(D, 'D', O) + name(O, 'O', { x: O.x, y: O.y + 40 }, 14);
      g += readout(done ? 'AB = CD   AD = CB   OA = OC   OB = OD' : s.t >= 0.56 ? 'A → C   B → D   C → A   D → B' : `turned ${Math.round(s.phi)}°`, 155, 226);
      return g;
    },
  };

  // The quadrilateral family. Corners morph through five shapes; the readout measures the diagonals live.
  function rhomb(sd, angDeg) {
    const h = sd * Math.sin(rad(angDeg)), w = sd * Math.cos(rad(angDeg));
    const A = { x: -(sd + w) / 2, y: h / 2 };
    return [A, { x: A.x + sd, y: A.y }, { x: A.x + sd + w, y: A.y - h }, { x: A.x + w, y: A.y - h }];
  }
  const QF = {
    para: [{ x: -95, y: 45 }, { x: 55, y: 45 }, { x: 95, y: -45 }, { x: -55, y: -45 }],
    rect: [{ x: -80, y: 45 }, { x: 80, y: 45 }, { x: 80, y: -45 }, { x: -80, y: -45 }],
    rhombus: rhomb(104, 60),
    square: [{ x: -52, y: 52 }, { x: 52, y: 52 }, { x: 52, y: -52 }, { x: -52, y: -52 }],
    kite: [{ x: -82, y: 0 }, { x: 0, y: 56 }, { x: 62, y: 0 }, { x: 0, y: -56 }],
  };
  const QSTAGES = [['para', 0, 0.12, 'Parallelogram'], ['rect', 0.22, 0.36, 'Rectangle'], ['rhombus', 0.46, 0.58, 'Rhombus'], ['square', 0.68, 0.78, 'Square'], ['kite', 0.88, 1, 'Kite']];
  const QO = { x: 150, y: 116 };
  function quadAt(t) {
    let shape = QF.para, name = 'Parallelogram', hold = true;
    for (let i = 0; i < QSTAGES.length; i++) {
      const [id, a, b, nm] = QSTAGES[i];
      if (t >= a && t <= b) { shape = QF[id]; name = nm; hold = true; break; }
      const nx = QSTAGES[i + 1];
      if (nx && t > b && t < nx[1]) {
        const u = ease((t - b) / (nx[1] - b)), from = QF[id], to = QF[nx[0]];
        shape = from.map((p, j) => ({ x: lerp(p.x, to[j].x, u), y: lerp(p.y, to[j].y, u) }));
        name = nm + ' → ' + nx[3]; hold = false; break;
      }
    }
    return { P: shape.map(p => ({ x: QO.x + p.x, y: QO.y + p.y })), name, hold };
  }
  function quadFacts(P) {
    const [A, B, C, D] = P, O = meet(A, C, B, D);
    const ac = dist(A, C), bd = dist(B, D);
    let cross = Math.abs(angleOf(O, C) - angleOf(O, B)) % 180; if (cross > 90) cross = 180 - cross;
    return { O, ac, bd, cross, sides: [dist(A, B), dist(B, C), dist(C, D), dist(D, A)],
      bisect: dist(O, mid(A, C)) < 0.01 && dist(O, mid(B, D)) < 0.01 };
  }
  SCENES['quad-family'] = {
    title: 'The quadrilateral family and their diagonals',
    view: '20 18 260 210', dur: 15000,
    alt: 'A quadrilateral changes from a parallelogram to a rectangle, a rhombus, a square and a kite, and the diagonals are measured live at each stage.',
    steps: [
      { t: 0, text: 'Parallelogram: the diagonals bisect each other at O.' },
      { t: 0.16, text: 'Rectangle: add right angles, and the diagonals become equal.' },
      { t: 0.4, text: 'Rhombus: make all sides equal, and the diagonals cross at 90°.' },
      { t: 0.62, text: 'Square: a rectangle and a rhombus at once. Equal diagonals at 90°.' },
      { t: 0.82, text: 'Kite: two pairs of equal sides next to each other. The diagonals still cross at 90°.' },
    ],
    state(t) { const q = quadAt(t); return { t, ...q, ...quadFacts(q.P) }; },
    draw(s) {
      const P = s.P, [A, B, C, D] = P, O = s.O, nm = s.name;
      let g = poly(P) + seg(A, C, 'ga-ln ga-dash') + seg(B, D, 'ga-ln ga-dash') + outline(P);
      const eqd = Math.abs(s.ac - s.bd) < 0.5, perp = Math.abs(s.cross - 90) < 0.5;
      if (s.hold && eqd) g += seg(A, C, 'ga-ln ga-k3') + seg(B, D, 'ga-ln ga-k3');
      if (s.hold && perp) g += square(O, C, B, 8);
      if (s.hold && (nm === 'Rectangle' || nm === 'Square')) g += P.map((p, i) => square(p, P[(i + 1) % 4], P[(i + 3) % 4], 8)).join('');
      if (s.hold && (nm === 'Rhombus' || nm === 'Square')) g += P.map((p, i) => ticks(p, P[(i + 1) % 4], 1)).join('');
      if (s.hold && nm === 'Kite') g += ticks(A, B, 1) + ticks(A, D, 1) + ticks(C, B, 2) + ticks(C, D, 2);
      if (s.hold && (nm === 'Parallelogram' || nm === 'Rectangle')) g += ticks(A, O, 1) + ticks(O, C, 1) + ticks(B, O, 2) + ticks(O, D, 2);
      g += names(P, 'ABCD') + dot(O);
      g += big(nm, 150, 34);
      g += readout(`AC = ${(s.ac / 20).toFixed(1)}  BD = ${(s.bd / 20).toFixed(1)}  ∠ ${Math.round(s.cross)}°`, 150, 218);
      return g;
    },
  };

  // Midpoint theorem: D and E slide along AB and AC with DE ∥ BC; at the midpoints DE = ½BC.
  const MID = { A: { x: 120, y: 30 }, B: { x: 30, y: 170 }, C: { x: 290, y: 170 } }, CM = 20;
  SCENES['midpoint'] = {
    title: 'The midpoint theorem',
    view: '12 4 296 216', dur: 11000,
    alt: 'Points D and E slide along AB and AC so that DE stays parallel to BC, always the same fraction of BC. At the midpoints DE is half of BC, and two copies of DE fill BC exactly.',
    steps: [
      { t: 0, text: 'D on AB and E on AC cut both sides in the same ratio, so DE ∥ BC.' },
      { t: 0.08, text: 'Slide them: DE is always that same fraction of BC.' },
      { t: 0.6, text: 'Stop at the midpoints: AD = DB and AE = EC.' },
      { t: 0.66, text: 'Lay DE along BC twice: it fills BC exactly. DE ∥ BC and DE = ½BC (midpt theorem).' },
    ],
    state(t) {
      const r = sample([[0, 0.78], [0.08, 0.78], [0.26, 0.3], [0.42, 0.68], [0.58, 0.5], [1, 0.5]], t);
      const { A, B, C } = MID, D = along(A, B, r), E = along(A, C, r), v = { x: E.x - D.x, y: E.y - D.y };
      const c1 = phase(t, 0.68, 0.8), c2 = phase(t, 0.82, 0.94);
      const B2 = { x: B.x + v.x, y: B.y + v.y };
      return { t, r, D, E, de: dist(D, E), bc: dist(B, C), locked: t >= 0.6,
        K1: [along(D, B, c1), along(E, B2, c1)], K2: [along(D, B2, c2), along(E, { x: B2.x + v.x, y: B2.y + v.y }, c2)], c1, c2 };
    },
    draw(s) {
      const { A, B, C } = MID, { D, E } = s;
      let g = poly([A, B, C]) + seg(A, B) + seg(A, C) + seg(B, C) + seg(D, E, 'ga-ln ga-k2');
      g += arrow(D, E, 0.6) + arrow(B, C, 0.62);
      if (s.locked) g += ticks(A, D, 1) + ticks(D, B, 1) + ticks(A, E, 2) + ticks(E, C, 2);
      if (s.c1 > 0) g += seg(s.K1[0], s.K1[1], 'ga-ln ga-k1');
      if (s.c2 > 0) g += seg(s.K2[0], s.K2[1], 'ga-ln ga-k4');
      g += name(A, 'A', { x: A.x, y: A.y + 40 }, 13) + name(B, 'B', { x: B.x + 20, y: B.y - 20 }) + name(C, 'C', { x: C.x - 20, y: C.y - 20 });
      g += name(D, 'D', { x: D.x + 30, y: D.y + 6 }, 13) + name(E, 'E', { x: E.x - 30, y: E.y + 6 }, 13);
      const de = (s.de / CM).toFixed(1), bc = (s.bc / CM).toFixed(1);
      g += readout(s.t >= 0.94 ? `DE ∥ BC and DE = ½BC = ${de}` : s.locked ? `DE = ${de}   BC = ${bc}   DE ∥ BC` : `AD/AB = ${s.r.toFixed(2)}   DE = ${s.r.toFixed(2)} × BC`, 160, 206);
      return g;
    },
  };

  // Converse: through the midpoint D of AB, the line parallel to BC meets AC at its midpoint.
  SCENES['midpoint-converse'] = {
    title: 'The converse of the midpoint theorem',
    view: '12 4 296 216', dur: 9000,
    alt: 'A line through the midpoint of AB turns. Only when it is parallel to BC does it cut AC exactly in half.',
    steps: [
      { t: 0, text: 'D is the midpoint of AB. Turn a line through D and see where it meets AC.' },
      { t: 0.66, text: 'When the line is parallel to BC it meets AC at its midpoint: AE = EC (converse midpt theorem).' },
    ],
    state(t) {
      const phi = sample([[0, 24], [0.1, 24], [0.3, -18], [0.48, 10], [0.64, 0], [1, 0]], t);
      const { A, B, C } = MID, D = mid(A, B), dir = polar(D, 100, phi);
      const E = meet(D, dir, A, C);
      return { t, phi, D, E, ae: dist(A, E), ec: dist(E, C), locked: Math.abs(phi) < 0.05 && t >= 0.64 };
    },
    draw(s) {
      const { A, B, C } = MID, { D, E } = s;
      let g = poly([A, B, C]) + seg(A, B) + seg(A, C) + seg(B, C) + ticks(A, D, 1) + ticks(D, B, 1);
      g += seg(E, along(D, E, 1.14), 'ga-ln ga-dash') + seg(D, E, 'ga-ln ga-k2');
      if (s.locked) g += arrow(D, E, 0.6) + arrow(B, C, 0.62) + ticks(A, E, 2) + ticks(E, C, 2);
      g += name(A, 'A', { x: A.x, y: A.y + 40 }, 13) + name(B, 'B', { x: B.x + 20, y: B.y - 20 }) + name(C, 'C', { x: C.x - 20, y: C.y - 20 });
      g += name(D, 'D', { x: D.x + 30, y: D.y + 6 }, 13) + name(E, 'E', { x: E.x - 30, y: E.y + 6 }, 13);
      g += readout(s.locked ? `DE ∥ BC, so AE = EC = ${(s.ae / CM).toFixed(1)}` : `AE = ${(s.ae / CM).toFixed(1)}   EC = ${(s.ec / CM).toFixed(1)}`, 160, 206);
      return g;
    },
  };


  // ---------- graph scenes ----------
  // Shared coordinate plane: axes with arrowheads, tick marks, axis letters,
  // and a curve builder that lifts the pen when the curve leaves the window.
  function plane(OX, OY, U, o) {
    const P = (x, y) => ({ x: OX + x * U, y: OY - y * U });
    const arr = (p, q, cls) => {
      const L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const u = { x: (q.x - p.x) / L, y: (q.y - p.y) / L }, nr = { x: -u.y, y: u.x };
      const back = { x: q.x - u.x * 6, y: q.y - u.y * 6 };
      return seg(p, q, cls) + `<polyline class="${cls}" fill="none" points="${f(back.x + nr.x * 4)},${f(back.y + nr.y * 4)} ${f(q.x)},${f(q.y)} ${f(back.x - nr.x * 4)},${f(back.y - nr.y * 4)}"/>`;
    };
    const axes = () => {
      let g = arr(P(o.x[0], 0), P(o.x[1], 0), 'ga-ln') + arr(P(0, o.y[0]), P(0, o.y[1]), 'ga-ln');
      for (let i = o.tx[0]; i <= o.tx[1]; i++) if (i) g += seg(P(i, -0.14), P(i, 0.14), 'ga-mk');
      for (let i = o.ty[0]; i <= o.ty[1]; i++) if (i) g += seg(P(-0.14, i), P(0.14, i), 'ga-mk');
      return g + txt(P(o.x[1] + 0.3, 0.45), 'x') + txt(P(0.4, o.y[1] + 0.25), 'y') + txt(P(-0.4, -0.45), '0');
    };
    const path = (fn, xa, xb, yLo, yHi, n = 80) => {
      let d = '', pen = false;
      for (let i = 0; i <= n; i++) {
        const x = xa + (xb - xa) * i / n, y = fn(x);
        if (!(y >= yLo && y <= yHi)) { pen = false; continue; }
        const p = P(x, y);
        d += (pen ? ' L' : 'M') + f(p.x) + ',' + f(p.y);
        pen = true;
      }
      return d;
    };
    return { P, arr, axes, path };
  }
  const minus = v => (v < 0 ? '−' + (-v) : String(v));

  // Key idea for basic-graphs: the four shapes to know by sight, one at a time,
  // each with the features that identify it.
  SCENES['basic-shapes'] = {
    title: 'Graphs of basic functions',
    view: '0 0 300 240', dur: 12000,
    alt: 'Four basic graphs, one at a time: the line y = x, the parabola y = x², the hyperbola y = 1/x with the axes as asymptotes, and the exponential y = 2^x through (0; 1).',
    steps: [
      { t: 0, text: 'y = x is a straight line through the origin. It rises from left to right.' },
      { t: 0.25, text: 'y = x² is a parabola. Its turning point (a minimum) is the origin: it falls for x < 0 and rises for x > 0.' },
      { t: 0.5, text: 'y = 1/x has two pieces. The axes are its asymptotes: the graph gets close but never touches them, so it has no intercepts.' },
      { t: 0.75, text: 'y = 2ˣ always passes through (0; 1), rises for all x, and has the x-axis as its asymptote.' },
    ],
    state(t) {
      const b = [0, 0.25, 0.5, 0.75, 1];
      const w = b.slice(0, 4).map((s, i) => (i ? phase(t, s - 0.04, s) : 1) * (i < 3 ? 1 - phase(t, b[i + 1] - 0.04, b[i + 1]) : 1));
      return { t, w, i: stepAt(SCENES['basic-shapes'].steps, t) };
    },
    draw(s) {
      const pl = plane(150, 122, 26, { x: [-4.2, 4.3], y: [-3.2, 4.3], tx: [-4, 4], ty: [-3, 4] });
      const { P } = pl, lo = -3, hi = 4.1;
      const crv = (fn, xa, xb, n = 90) => `<path class="ga-ln ga-k2" fill="none" d="${pl.path(fn, xa, xb, lo, hi, n)}"/>`;
      const asym = seg(P(-4.2, 0), P(4.3, 0), 'ga-ln ga-dash ga-k3') + seg(P(0, -3.2), P(0, 4.3), 'ga-ln ga-dash ga-k3');
      const panels = [
        () => crv(x => x, -3, 4.1) + dot(P(0, 0)) + txt(P(1.0, -0.6), '(0 ; 0)'),
        () => crv(x => x * x, -2.02, 2.02) + dot(P(0, 0)) + txt(P(2.3, -0.75), 'turning point (0 ; 0)'),
        () => asym + crv(x => 1 / x, 0.24, 4.2, 140) + crv(x => 1 / x, -4.2, -0.24, 140) + txt(P(-0.95, 3.6), 'x = 0') + txt(P(3.3, -0.7), 'y = 0'),
        () => seg(P(-4.2, 0), P(4.3, 0), 'ga-ln ga-dash ga-k3') + crv(x => Math.pow(2, x), -4.2, 2.03) + dot(P(0, 1)) + txt(P(-1.05, 1.5), '(0 ; 1)') + txt(P(3.3, -0.7), 'y = 0'),
      ];
      let g = pl.axes();
      s.w.forEach((w, i) => { if (w > 0.02) g += `<g opacity="${f(w * 10) / 10}">${panels[i]()}</g>`; });
      g += readout(['y = x', 'y = x²', 'y = 1/x', 'y = 2ˣ'][s.i], 150, 226);
      return g;
    },
  };

  // Lesson scene: build a graph from a table of values.
  SCENES['plot-table'] = {
    title: 'Plot a graph from a table of values',
    view: '0 0 300 240', dur: 11000,
    alt: 'For y = x² − 1, the x-values −2, −1, 0, 1, 2 give y-values 3, 0, −1, 0, 3. The five points are plotted one at a time and joined by a smooth curve.',
    steps: [
      { t: 0, text: 'To graph y = x² − 1, choose some x-values: −2, −1, 0, 1 and 2.' },
      { t: 0.10, text: 'Put each x into the rule to find y, then plot the point (x ; y).' },
      { t: 0.74, text: 'Join the points with a smooth curve. This is the parabola y = x² − 1.' },
    ],
    state(t) {
      const n = Math.max(0, Math.min(5, Math.floor((t - 0.10) / 0.125) + 1));
      return { t, n, prog: phase(t, 0.74, 0.94) };
    },
    draw(s) {
      const pl = plane(150, 140, 26, { x: [-4.2, 4.3], y: [-2.3, 4.5], tx: [-4, 4], ty: [-2, 4] });
      const { P } = pl, xs = [-2, -1, 0, 1, 2], fy = x => x * x - 1;
      let g = pl.axes();
      if (s.prog > 0.01) g += `<path class="ga-ln ga-k2" fill="none" d="${pl.path(fy, -2.25, -2.25 + 4.5 * s.prog, -2.2, 4.3)}"/>`;
      xs.forEach((x, i) => {
        if (i >= s.n) return;
        const cur = i === s.n - 1 && s.t < 0.74;
        g += cur ? `<circle class="ga-dot ga-c2" cx="${f(P(x, fy(x)).x)}" cy="${f(P(x, fy(x)).y)}" r="3.4"/>` : dot(P(x, fy(x)));
        if (cur) g += txt(P(x + 1.0, fy(x) + 0.4), `(${minus(x)} ; ${minus(fy(x))})`);
      });
      const x = xs[Math.max(0, s.n - 1)];
      g += readout(s.n > 0 && s.t < 0.74 ? `x = ${minus(x)}:  y = ${x < 0 ? '(' + minus(x) + ')' : x}² − 1 = ${minus(fy(x))}` : 'y = x² − 1', 150, 226);
      return g;
    },
  };

  // Lesson scene: y = a^x. Slide the base from 2 down to 1/2 and watch the graph
  // flip from rising to falling while it stays pinned to (0; 1).
  SCENES['exp-shape'] = {
    title: 'The exponential graph y = aˣ',
    view: '0 0 300 240', dur: 9000,
    alt: 'The graph of y = a^x passes through (0; 1) for every base. For a = 2 it rises, for a = 1 it is the flat line y = 1, and for a = 1/2 it falls. The x-axis is always its asymptote.',
    steps: [
      { t: 0, text: 'y = aˣ with a > 1 (here a = 2) rises as x increases. Every such graph passes through (0 ; 1), because a⁰ = 1.' },
      { t: 0.48, text: 'Make the base smaller. At a = 1 the graph is the flat line y = 1.' },
      { t: 0.82, text: 'With 0 < a < 1 (here a = ½) the graph falls as x increases. It still passes through (0 ; 1) and never reaches the x-axis.' },
    ],
    state(t) {
      const sl = sample([[0, 1], [0.28, 1], [0.48, 0], [0.62, 0], [0.82, -1], [1, -1]], t);
      return { t, sl, a: Math.pow(2, sl) };
    },
    draw(s) {
      const pl = plane(150, 140, 26, { x: [-4.2, 4.3], y: [-2.3, 4.5], tx: [-4, 4], ty: [-2, 4] });
      const { P } = pl;
      let g = pl.axes() + seg(P(-4.2, 0), P(4.3, 0), 'ga-ln ga-dash ga-k3');
      g += `<path class="ga-ln ga-k2" fill="none" d="${pl.path(x => Math.exp(s.sl * Math.LN2 * x), -4.2, 4.3, -0.2, 4.2, 120)}"/>`;
      g += dot(P(0, 1)) + txt(P(-1.05 * clamp(s.sl * 2.5, -1, 1), 1.55), '(0 ; 1)') + txt(P(3.3, -0.7), 'y = 0');
      g += readout(s.sl > 0.97 ? 'a = 2 (a > 1): increasing' : s.sl < -0.97 ? 'a = ½ (0 < a < 1): decreasing' : `a = ${s.a.toFixed(2)}`, 150, 226);
      return g;
    },
  };

  // Key-idea card for `transform`. The faded parent f(x)=x² stays put while
  // g(x)=a f(x-h)+k is built one move at a time. The horizontal shift is the
  // one learners often get backwards: f(x-3) moves right, opposite the sign.
  SCENES['graph-transform'] = {
    title: 'Transformations of graphs',
    view: '0 -6 300 258', dur: 10000,
    alt: 'A faded parabola y = x². It shifts 3 units to the right, 2 units up, then reflects across the x-axis and stretches to become y = −2(x − 3)² + 2.',
    steps: [
      { t: 0, text: 'Start with the parent graph y = f(x). Here f(x) = x².' },
      { t: 0.16, text: 'h = 3: f(x − 3) shifts the graph right by 3, opposite to the sign you see.' },
      { t: 0.40, text: 'k = 2: adding k shifts the graph up.' },
      { t: 0.58, text: 'a < 0 reflects the graph across the x-axis.' },
      { t: 0.76, text: '|a| > 1 stretches the graph vertically. Here a = −2.' },
      { t: 0.92, text: 'Together: g(x) = a f(x − h) + k, here g(x) = −2f(x − 3) + 2.' },
    ],
    state(t) {
      const h = sample([[0, 0], [0.16, 0], [0.36, 3], [1, 3]], t);
      const k = sample([[0, 0], [0.40, 0], [0.56, 2], [1, 2]], t);
      const sgn = sample([[0, 1], [0.58, 1], [0.74, -1], [1, -1]], t);
      const mag = sample([[0, 1], [0.76, 1], [0.90, 2], [1, 2]], t);
      return { t, h, k, a: sgn * mag, sgn, mag };
    },
    draw(s) {
      const pl = plane(108, 148, 24, { x: [-3.2, 6.25], y: [-3.35, 5.2], tx: [-3, 6], ty: [-3, 5] });
      const { P, arr } = pl;
      const curve = (h, k, a) => pl.path(x => a * (x - h) * (x - h) + k, -3.2, 6.15, -3.25, 5.05);
      let g = pl.axes();
      const moving = s.h > 0.05 || s.k > 0.05 || s.a < 0.95;
      if (moving) g += `<path class="ga-ln ga-dash" fill="none" opacity=".4" d="${curve(0, 0, 1)}"/>`;
      g += `<path class="ga-ln ga-k2" fill="none" d="${curve(s.h, s.k, s.a)}"/>`;
      g += txt(P(-2.55, 2.85), 'f(x)');
      const V = P(s.h, s.k);
      g += `<circle class="ga-dot ga-c2" cx="${f(V.x)}" cy="${f(V.y)}" r="2.6"/>`;
      if (s.h > 0.12) {
        g += arr(P(0, -0.55), P(s.h, -0.55), 'ga-ln ga-k1');
        g += txt(P(s.h, -1.15), s.h > 2.85 ? 'h = 3' : 'h');
      }
      if (s.k > 0.12) {
        g += arr(P(s.h, 0), P(s.h, s.k), 'ga-ln ga-k3');
        // Label beside the arrow, on the side inside the curve. Once the graph is
        // reflected the curve crosses that height, so the label glides out past it.
        const lw = s.k > 1.85 ? 0.7 : 0.2, yk = s.k / 2;
        const cross = s.a < -0.05 ? Math.sqrt(yk / -s.a) : 0;
        g += txt(P(s.h + 0.3 + lw + (cross ? clamp(cross, 0, 2.2) * phase(s.t, 0.58, 0.74) : 0), yk), s.k > 1.85 ? 'k = 2' : 'k');
      }
      if (s.sgn < -0.15) {
        // Below the axis, beside the right branch, which the label tracks inwards as it narrows.
        const lab = s.mag > 1.85 ? 'a = −2' : s.mag > 1.15 ? '|a| &gt; 1' : 'a &lt; 0';
        const edge = Math.sqrt((s.k + 0.9) / -s.a);
        g += txt(P(Math.min(s.h + edge + 0.9, 6.0), -0.9), lab);
      }
      if (moving) g += txt(P(s.h + 2.15, s.k + 0.9), 'g(x)');
      const eq = s.t >= 0.76 ? 'y = −2f(x − 3) + 2'
        : s.t >= 0.58 ? 'y = −f(x − 3) + 2'
        : s.t >= 0.40 ? 'y = f(x − 3) + 2'
        : s.t >= 0.16 ? 'y = f(x − 3)'
        : 'y = f(x)';
      g += readout(eq, 150, 244);
      return g;
    },
  };

  // ---------- markup ----------
  const modelOf = sc => (sc.model ? sc.model() : undefined);
  // Interactive scenes are a group, not an image, so their handles stay reachable.
  function svgOf(sc, t) {
    const role = sc.handles ? 'group' : 'img';
    return `<svg class="ga-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${sc.view}" role="${role}" aria-label="${sc.alt.replace(/"/g, '')}">${sc.draw(sc.state(t, modelOf(sc)))}</svg>`;
  }
  // Placeholder with the final frame, so the figure reads correctly before (or without) scripting.
  function slot(id) {
    const sc = SCENES[id];
    if (!sc) return '';
    // Captions are plain text (the controller sets textContent), so escape them here too: maths uses < and >.
    const last = sc.steps[sc.steps.length - 1].text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<figure class="ganim${sc.handles ? ' ga-live' : ''}" data-geo-anim="${id}" aria-label="Animation: ${sc.title}">${svgOf(sc, 1)}` +
      `<figcaption class="ga-cap">${last}</figcaption>` +
      `<div class="ga-bar"><button class="btn sm ga-play" type="button">Play</button>` +
      `<button class="btn ghost sm ga-prev" type="button" aria-label="Previous step">‹</button>` +
      `<button class="btn ghost sm ga-next" type="button" aria-label="Next step">›</button>` +
      `<input class="ga-scrub" type="range" min="0" max="1000" step="1" value="1000" aria-label="Scrub: ${sc.title}"></div></figure>`;
  }

  // A lesson step's figure. When every animation it lists exists, the animations
  // replace the static figure and its note (the note describes the static
  // figure's labels, and each animation ends on the full figure anyway). Steps
  // without animations, or naming a scene that is not loaded, keep the static
  // figure, its note and whatever animations do exist.
  function lessonFigure(S) {
    const ids = (S && S.anims) || [], have = ids.filter(id => SCENES[id]);
    const anims = have.length ? `<div class="ganims">${have.map(slot).join('')}</div>` : '';
    if (ids.length && have.length === ids.length) return anims;
    const note = S.figNote ? `<p class="fignote"><span aria-hidden="true">↑ </span>${S.figNote}</p>` : '';
    return (S.fig ? S.fig() : '') + note + anims;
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
    let model = modelOf(sc), state = null, body = svg, hs = null;
    const hEls = {};
    cap.setAttribute('aria-live', 'polite');
    if (sc.handles) {
      const NS = 'http://www.w3.org/2000/svg';
      svg.innerHTML = '';
      body = root.document.createElementNS(NS, 'g'); body.setAttribute('class', 'ga-body');
      hs = root.document.createElementNS(NS, 'g'); hs.setAttribute('class', 'ga-hs');
      svg.appendChild(body); svg.appendChild(hs);
    }
    // Client (mouse/touch) coordinates to the scene's viewBox coordinates.
    function toScene(e) {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(m.inverse());
      return { x: q.x, y: q.y };
    }
    function handleEl(h) {
      const NS = 'http://www.w3.org/2000/svg', g = root.document.createElementNS(NS, 'g');
      g.setAttribute('class', 'ga-h'); g.setAttribute('role', 'slider'); g.setAttribute('tabindex', '0');
      g.setAttribute('aria-label', h.label); g.setAttribute('aria-valuemin', '0'); g.setAttribute('aria-valuemax', '360');
      g.innerHTML = '<circle class="ga-hhit" r="20"/><circle class="ga-hring" r="11"/><circle class="ga-hcore" r="4.2"/>';
      g.addEventListener('pointerdown', e => {
        e.preventDefault(); playing = false;
        try { g.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
        g.classList.add('is-drag'); el.classList.add('is-touched'); g.focus({ preventScroll: true });
      });
      g.addEventListener('pointermove', e => {
        if (!g.classList.contains('is-drag')) return;
        const p = toScene(e);
        if (p) { model = sc.move(h.id, p, model, state); paint(); }
      });
      // touch-action is ignored on SVG children, so stop the page scrolling under a drag here.
      const still = e => { if (e.cancelable) e.preventDefault(); };
      g.addEventListener('touchstart', still, { passive: false }); g.addEventListener('touchmove', still, { passive: false });
      const end = () => g.classList.remove('is-drag');
      g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); g.addEventListener('lostpointercapture', end);
      g.addEventListener('keydown', e => {
        const big = e.shiftKey || e.key === 'PageUp' || e.key === 'PageDown' ? 10 : 2;
        const dir = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[e.key];
        if (!dir) return;
        e.preventDefault(); playing = false; el.classList.add('is-touched');
        model = sc.nudge(h.id, dir * big, model, state); paint();
      });
      hs.appendChild(g);
      return g;
    }
    function paintHandles() {
      for (const h of sc.handles(state)) {
        const g = hEls[h.id] || (hEls[h.id] = handleEl(h));
        const on = !!h.on;
        g.style.display = on ? '' : 'none';
        g.setAttribute('tabindex', on ? '0' : '-1');
        g.setAttribute('aria-hidden', on ? 'false' : 'true');
        g.setAttribute('transform', `translate(${f(h.x)} ${f(h.y)})`);
        g.setAttribute('aria-valuenow', String(Math.round(h.value)));
        g.setAttribute('aria-valuetext', h.text);
      }
    }
    function paint() {
      state = sc.state(t, model);
      body.innerHTML = sc.draw(state);
      if (hs) paintHandles();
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
      if (t >= 1) { t = 0; model = modelOf(sc); el.classList.remove('is-touched'); }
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

  // SVG pieces for scenes that live in other files (geo-anim-gr12.js).
  const svgKit = { f, seg, dot, txt, name, wedge, ticks, arrow, square, readout, poly, plane, minus };
  const GeoAnim = { SCENES, svgKit, slot, lessonFigure, mount, mountAll, svgOf, clamp, lerp, ease, phase, sample, stepAt, nextStop, prevStop, polar, angleOf, rotate, apex, between, mid, labelR, place, meet, dist, dist3, fold3, projectFold, quadFacts, ssaFrame, isoFrame, BOW, PARA, KITE };
  if (typeof module !== 'undefined' && module.exports) module.exports = GeoAnim;
  root.GeoAnim = GeoAnim;
})(typeof globalThis !== 'undefined' ? globalThis : this);
