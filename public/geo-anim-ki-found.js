/* Key-idea animations for the just-in-time foundations (TOG-47 cards, TOG-50 pictures):
   fractions, signs, area and ratio. Same scene shape as geo-anim.js. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  if (!G.kiKit && typeof require === 'function') require('./geo-anim-keyideas.js');
  const { lerp, phase, sample } = G;
  const { f, seg, dot, txt, square } = G.svgKit;
  const { num, say, label, fade, rect, ring } = G.kiKit;
  const S = G.SCENES;
  const box = (x, y, w, h, cls = 'ga-mk') => `<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`;

  // ---------- fractions: only same-size pieces add ----------
  S['frac-bars'] = {
    title: 'Adding fractions needs same-size pieces',
    view: '0 20 300 200', dur: 11000,
    alt: 'A bar shows 2/3 and another shows 1/4. Both are cut into twelfths: 2/3 = 8/12 and 1/4 = 3/12. Together they fill 11 twelfths, so 2/3 + 1/4 = 11/12.',
    steps: [
      { t: 0, text: '2/3 is two of three equal pieces; 1/4 is one of four. The pieces are different sizes, so they cannot be counted together yet.' },
      { t: 0.25, text: 'Cut both bars into twelfths, the lowest common denominator: 2/3 = 8/12 and 1/4 = 3/12.' },
      { t: 0.55, text: 'Now the pieces match: 8 twelfths + 3 twelfths = 11 twelfths. 2/3 + 1/4 = 11/12, not 3/7.' },
    ],
    state(t) { return { t, cut: phase(t, 0.25, 0.4), sum: phase(t, 0.55, 0.72) }; },
    draw(s) {
      const x0 = 70, W = 204, H = 30, rows = [46, 96, 154];
      const bar = (y, parts, shaded, c) => { let g = ''; for (let i = 0; i < parts; i++) g += (i < shaded ? rect(x0 + i * W / parts, y, W / parts, H, `ga-w ga-c${c}`) : '') + box(x0 + i * W / parts, y, W / parts, H); return g; };
      let g = bar(rows[0], 3, 2, 2) + bar(rows[1], 4, 1, 1);
      if (s.cut > 0.01) for (const y of rows.slice(0, 2)) for (let i = 1; i < 12; i++) g += fade(s.cut, seg({ x: x0 + i * W / 12, y }, { x: x0 + i * W / 12, y: y + H }, 'ga-mk'));
      g += label({ x: 36, y: rows[0] + H / 2 }, s.cut > 0.5 ? '8/12' : '2/3', 'ga-big') + label({ x: 36, y: rows[1] + H / 2 }, s.cut > 0.5 ? '3/12' : '1/4', 'ga-big');
      if (s.sum > 0.01) {
        let h = '';
        for (let i = 0; i < 12; i++) h += (i < 11 ? rect(x0 + i * W / 12, rows[2], W / 12, H, `ga-w ga-c${i < 8 ? 2 : 1}`) : '') + box(x0 + i * W / 12, rows[2], W / 12, H);
        g += fade(s.sum, h + label({ x: 36, y: rows[2] + H / 2 }, '11/12', 'ga-big'));
      }
      return g + say(s.t >= 0.55 ? '8/12 + 3/12 = 11/12' : s.t >= 0.25 ? '2/3 = 8/12,  1/4 = 3/12' : '2/3 + 1/4 = ?', 150, 208);
    },
  };

  // ---------- integers: moves on a number line ----------
  const HOPS = [[-3, 2, '−3 + 5 = 2', 3, 'up'], [-3, -8, '−3 − 5 = −8', 1, 'down'], [-3, 2, '−3 − (−5) = −3 + 5 = 2', 4, 'up']];
  S['sign-line'] = {
    title: 'Adding and subtracting integers on a number line',
    view: '0 40 300 170', dur: 12000,
    alt: 'Start at −3 on a number line. Adding 5 moves 5 right to 2. Subtracting 5 moves 5 left to −8. Subtracting −5 is the same as adding 5, back to 2.',
    steps: [
      { t: 0, text: 'Adding a positive number moves right: −3 + 5 = 2.' },
      { t: 0.33, text: 'Subtracting a positive number moves left: −3 − 5 = −8.' },
      { t: 0.66, text: 'Subtracting a negative undoes a move left, so it moves right: −3 − (−5) = −3 + 5 = 2.' },
    ],
    state(t) { const i = t < 0.33 ? 0 : t < 0.66 ? 1 : 2; return { t, i, k: phase(t, [0.04, 0.37, 0.7][i], [0.24, 0.57, 0.9][i]) }; },
    draw(s) {
      const y = 140, X = v => 150 + v * 16;
      let g = seg({ x: 12, y }, { x: 288, y }, 'ga-ln');
      const [a, b, eq, c, dir] = HOPS[s.i];
      for (let v = -8; v <= 8; v++) g += seg({ x: X(v), y: y - 4 }, { x: X(v), y: y + 4 }, 'ga-mk') + (v % 4 === 0 || v === a || v === b ? label({ x: X(v), y: y + 15 }, num(v)) : '');
      const p0 = { x: X(a), y }, p1 = { x: X(b), y }, ctl = { x: (p0.x + p1.x) / 2, y: y - 70 };
      const pts = []; for (let i = 0; i <= 40; i++) { const u = s.k * i / 40; pts.push({ x: (1 - u) * (1 - u) * p0.x + 2 * u * (1 - u) * ctl.x + u * u * p1.x, y: (1 - u) * (1 - u) * p0.y + 2 * u * (1 - u) * ctl.y + u * u * p1.y }); }
      if (s.k > 0.01) g += `<path class="ga-ln ga-k${c}" fill="none" d="${pts.map((p, i) => (i ? 'L' : 'M') + f(p.x) + ',' + f(p.y)).join(' ')}"/>`;
      g += ring(p0, 4, 'ga-dot') + (s.k > 0.98 ? ring(p1, 5, `ga-dot ga-c${c}`) : '') + label({ x: ctl.x, y: y - 44 }, dir === 'up' ? 'move 5 right' : 'move 5 left');
      return g + say(eq, 150, 190);
    },
  };

  // ---------- area: a triangle is half its rectangle ----------
  S['area-tri'] = {
    title: 'A triangle is half of its rectangle',
    view: '0 20 300 200', dur: 11000,
    alt: 'A 6 by 4 rectangle has area 24. A triangle with the same base and height fills exactly half of it, 12. Its top corner slides along the top edge and the area stays 12.',
    steps: [
      { t: 0, text: 'A rectangle 6 by 4: area = length × breadth = 24 square units.' },
      { t: 0.2, text: 'A triangle with the same base and height fills half the rectangle: area = ½ × base × height = 12.' },
      { t: 0.5, text: 'Slide the top corner along the top edge. Base and height do not change, so the area stays 12.' },
    ],
    state(t) { return { t, tri: phase(t, 0.2, 0.32), x: sample([[0, 3], [0.5, 3], [0.68, 0.5], [0.76, 0.5], [0.94, 5.5], [1, 5.5]], t) }; },
    draw(s) {
      const U = 24, x0 = 78, y0 = 46, P = (x, y) => ({ x: x0 + x * U, y: y0 + (4 - y) * U });
      let g = '';
      for (let i = 0; i <= 6; i++) g += seg(P(i, 0), P(i, 4), 'ga-ln ga-dash');
      for (let j = 0; j <= 4; j++) g += seg(P(0, j), P(6, j), 'ga-ln ga-dash');
      g += box(x0, y0, 6 * U, 4 * U);
      if (s.tri > 0.01) {
        const A = P(0, 0), B = P(6, 0), C = P(s.x, 4);
        g += fade(s.tri, `<polygon class="ga-w ga-c2" points="${f(A.x)},${f(A.y)} ${f(B.x)},${f(B.y)} ${f(C.x)},${f(C.y)}"/>` + seg(A, C, 'ga-ln ga-k2') + seg(B, C, 'ga-ln ga-k2') + seg(C, P(s.x, 0), 'ga-ln ga-k1') + square(P(s.x, 0), B, C, 7));
      }
      g += label({ x: x0 + 3 * U, y: y0 + 4 * U + 13 }, 'base 6') + label({ x: x0 - 36, y: y0 + 2 * U }, 'height 4');
      return g + say(s.t >= 0.2 ? 'triangle = ½ × 6 × 4 = 12' : 'rectangle = 6 × 4 = 24', 150, 200);
    },
  };

  // ---------- ratio: count parts ----------
  S['ratio-bar'] = {
    title: 'Sharing in a ratio: count the parts',
    view: '0 20 300 180', dur: 11000,
    alt: 'R50 is shared in the ratio 2 : 3. The bar is cut into 2 + 3 = 5 equal parts of R10 each, so the first share is 2 parts, R20, and the second is 3 parts, R30.',
    steps: [
      { t: 0, text: 'Share R50 in the ratio 2 : 3.' },
      { t: 0.18, text: 'A ratio counts parts: 2 parts and 3 parts make 5 equal parts in all.' },
      { t: 0.42, text: 'One part is R50 ÷ 5 = R10.' },
      { t: 0.64, text: 'The shares are 2 × R10 = R20 and 3 × R10 = R30. Check: R20 + R30 = R50.' },
    ],
    state(t) { return { t, cut: phase(t, 0.18, 0.3), part: phase(t, 0.42, 0.52), share: phase(t, 0.64, 0.74) }; },
    draw(s) {
      const x0 = 40, W = 44, y = 80, H = 40;
      let g = '';
      for (let i = 0; i < 5; i++) g += rect(x0 + i * W, y, W, H, `ga-w ga-c${s.cut > 0.5 ? (i < 2 ? 1 : 2) : 3}`);
      g += box(x0, y, 5 * W, H);
      if (s.cut > 0.01) for (let i = 1; i < 5; i++) g += fade(s.cut, seg({ x: x0 + i * W, y }, { x: x0 + i * W, y: y + H }, i === 2 ? 'ga-ln' : 'ga-mk'));
      g += label({ x: x0 + 2.5 * W, y: y - 14 }, 'R50');
      if (s.part > 0.01) for (let i = 0; i < 5; i++) g += fade(s.part, label({ x: x0 + (i + 0.5) * W, y: y + H / 2 }, 'R10'));
      if (s.share > 0.01) g += fade(s.share, label({ x: x0 + W, y: y + H + 18 }, '2 parts: R20', 'ga-t') + label({ x: x0 + 3.5 * W, y: y + H + 18 }, '3 parts: R30', 'ga-t'));
      const r = s.t >= 0.64 ? 'R20 : R30 = 2 : 3' : s.t >= 0.42 ? 'one part = R50 ÷ 5 = R10' : s.t >= 0.18 ? '2 + 3 = 5 parts' : '2 : 3';
      return g + say(r, 150, 180);
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
