/* Key-idea animations for Grade 12 Euclidean geometry (TOG-50): the angle at the centre,
   the tan-chord theorem, proportionality and similarity. Same scene shape as
   geo-anim.js: pure state(t) + draw(state) -> SVG. Equal angles are computed from the
   drawn points, never typed in, so a label always matches the picture. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  if (!G.kiKit && typeof require === 'function') require('./geo-anim-keyideas.js');
  const { lerp, phase, sample, polar, between } = G;
  const { f, seg, dot, txt, square, wedge, name, arrow, ticks } = G.svgKit;
  const { num, say, label, fade, ring, arcPath } = G.kiKit;
  const S = G.SCENES;
  const V = '0 0 300 240';
  const ang = (v, p, q) => { const [a, b] = between(v, p, q); return b - a; };
  const wedgeAt = (v, p, q, r, c, lab, lr) => { const [a, b] = between(v, p, q); return wedge(v, r, a, b, c, lab, lr); };
  const tri = (P, cls = 'ga-face') => `<polygon class="${cls}" points="${P.map(p => f(p.x) + ',' + f(p.y)).join(' ')}"/>`;

  // ---------- angle at the centre = 2 × angle at the circumference ----------
  S['centre-twice'] = {
    title: 'The angle at the centre is twice the angle at the circle',
    view: V, dur: 14000,
    alt: 'A circle with centre O and chord AB. The angle AOB at the centre is 100°. A point P on the major arc makes angle APB = 50°, half of it, and stays 50° as P moves. A point Q on the minor arc makes 130°, so opposite angles of the cyclic quadrilateral APBQ add to 180°.',
    steps: [
      { t: 0, text: 'Arc AB subtends ∠AOB = 100° at the centre O.' },
      { t: 0.15, text: 'From a point P on the circle, the same arc subtends ∠APB = 50°: half the angle at the centre (∠ at centre = 2 × ∠ at circumference).' },
      { t: 0.35, text: 'Move P along the major arc: ∠APB stays 50°. Angles in the same segment are equal.' },
      { t: 0.7, text: 'Q on the other arc sees 180° − 50° = 130°. Opposite angles of a cyclic quadrilateral add to 180°.' },
    ],
    state(t) { return { t, p: phase(t, 0.15, 0.25), a: sample([[0, 90], [0.35, 90], [0.48, 40], [0.56, 40], [0.68, 140], [1, 140]], t), q: phase(t, 0.7, 0.8) }; },
    draw(s) {
      const O = { x: 150, y: 104 }, R = 80, A = polar(O, R, 220), B = polar(O, R, 320);
      let g = arcPath(O, R) + seg(A, B, 'ga-ln ga-dash');
      g += seg(O, A, 'ga-ln ga-k2') + seg(O, B, 'ga-ln ga-k2') + wedgeAt(O, A, B, 22, 2, Math.round(ang(O, A, B)) + '°');
      if (s.p > 0.01) {
        const P = polar(O, R, s.a);
        g += fade(s.p, seg(P, A, 'ga-ln ga-k1') + seg(P, B, 'ga-ln ga-k1') + wedgeAt(P, A, B, 24, 1, Math.round(ang(P, A, B)) + '°') + name(P, 'P', O));
      }
      if (s.q > 0.01) {
        const Q = polar(O, R, 270);
        g += fade(s.q, seg(Q, A, 'ga-ln ga-k3') + seg(Q, B, 'ga-ln ga-k3') + wedgeAt(Q, A, B, 16, 3, '') + label({ x: Q.x, y: Q.y - 26 }, Math.round(ang(Q, A, B)) + '°') + name(Q, 'Q', O));
      }
      g += name(A, 'A', O) + name(B, 'B', O) + dot(O) + label({ x: O.x - 10, y: O.y - 8 }, 'O', 'ga-pt');
      const r = s.t >= 0.7 ? '50° + 130° = 180°' : s.t >= 0.15 ? `∠AOB = 2∠APB: 100° = 2 × ${Math.round(s.p > 0.01 ? ang(polar(O, R, s.a), A, B) : 50)}°` : '∠AOB = 100°';
      return g + say(r, 150, 222);
    },
  };

  // ---------- tangent ⊥ radius and the tan-chord theorem ----------
  S['tan-chord'] = {
    title: 'The tan-chord theorem',
    view: V, dur: 13000,
    alt: 'A circle with a tangent at A, perpendicular to the radius OA. Chord AB makes an angle of 55° with the tangent. A point C on the other arc makes angle ACB = 55° too, and stays 55° as C moves: the angle between a tangent and a chord equals the angle in the alternate segment.',
    steps: [
      { t: 0, text: 'The tangent at A touches the circle once. It is perpendicular to the radius OA.' },
      { t: 0.2, text: 'Draw a chord AB. It makes an angle with the tangent.' },
      { t: 0.4, text: 'Take C on the arc on the other side of the chord (the alternate segment). ∠ACB equals the tangent–chord angle.' },
      { t: 0.6, text: 'Move C round its arc: ∠ACB stays equal to the angle between the tangent and the chord (tan-chord theorem).' },
    ],
    state(t) { return { t, ch: phase(t, 0.2, 0.3), c: phase(t, 0.4, 0.5), a: sample([[0, 150], [0.6, 150], [0.75, 90], [0.82, 90], [0.96, 205], [1, 205]], t) }; },
    draw(s) {
      const O = { x: 150, y: 94 }, R = 70, A = polar(O, R, 270), B = polar(O, R, 20), T = { x: 270, y: A.y }, T0 = { x: 30, y: A.y };
      let g = arcPath(O, R) + seg(T0, T, 'ga-ln ga-k2') + seg(O, A, 'ga-ln') + square(A, O, T, 8) + dot(O) + label({ x: O.x - 10, y: O.y - 8 }, 'O', 'ga-pt');
      if (s.ch > 0.01) g += fade(s.ch, seg(A, B, 'ga-ln ga-k1') + wedgeAt(A, T, B, 30, 1, Math.round(ang(A, T, B)) + '°') + name(B, 'B', O));
      if (s.c > 0.01) {
        const C = polar(O, R, s.a);
        g += fade(s.c, seg(C, A, 'ga-ln ga-k3') + seg(C, B, 'ga-ln ga-k3') + wedgeAt(C, A, B, 24, 1, Math.round(ang(C, A, B)) + '°') + name(C, 'C', O));
      }
      g += name(A, 'A', O);
      const r = s.t >= 0.4 ? `tangent–chord ${Math.round(ang(A, T, B))}° = ∠ACB ${Math.round(ang(polar(O, R, s.a), A, B))}°` : s.t >= 0.2 ? 'chord AB' : 'OA ⊥ tangent';
      return g + say(r, 150, 222);
    },
  };

  // ---------- proportionality: a line parallel to one side ----------
  S['prop-parallel'] = {
    title: 'A line parallel to one side divides the others in proportion',
    view: V, dur: 11000,
    alt: 'In triangle ABC, DE is parallel to BC with D on AB and E on AC. As DE slides up and down, AD/DB and AE/EC change together and always stay equal.',
    steps: [
      { t: 0, text: 'In △ABC draw DE parallel to BC, with D on AB and E on AC.' },
      { t: 0.12, text: 'Slide DE. The two sides are cut in the same ratio: AD/DB = AE/EC.' },
      { t: 0.78, text: 'The converse also holds: if AD/DB = AE/EC, then DE ∥ BC. Write the ratios in matching order.' },
    ],
    state(t) { return { t, k: sample([[0, 0.4], [0.12, 0.4], [0.36, 0.7], [0.46, 0.7], [0.68, 0.25], [0.9, 0.5], [1, 0.5]], t) }; },
    draw(s) {
      const A = { x: 150, y: 26 }, B = { x: 34, y: 196 }, C = { x: 270, y: 196 }, k = s.k;
      const D = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k) }, E = { x: lerp(A.x, C.x, k), y: lerp(A.y, C.y, k) };
      let g = tri([A, B, C]) + seg(A, D, 'ga-ln ga-k1') + seg(D, B, 'ga-ln ga-k3') + seg(A, E, 'ga-ln ga-k1') + seg(E, C, 'ga-ln ga-k3') + seg(B, C, 'ga-ln');
      g += seg(D, E, 'ga-ln ga-k2') + arrow(D, E, 0.55) + arrow(B, C, 0.55);
      const c = { x: 150, y: 140 };
      g += name(A, 'A', c) + name(B, 'B', c) + name(C, 'C', c) + name(D, 'D', { x: 200, y: D.y }) + name(E, 'E', { x: 100, y: E.y });
      const r = k / (1 - k);
      return g + say(`AD/DB = AE/EC = ${num(r, 2)}`, 150, 222);
    },
  };

  // ---------- similar triangles: same angles, sides in one ratio ----------
  S['similar-grow'] = {
    title: 'Similar triangles: same angles, sides in proportion',
    view: V, dur: 11000,
    alt: 'A 3-4-5 triangle is enlarged by a factor 2 to a 6-8-10 triangle. The angles stay the same, every side doubles so the ratios 6/3 = 8/4 = 10/5 = 2 are equal, and the area is multiplied by 4.',
    steps: [
      { t: 0, text: 'Triangles are similar when one is an enlargement of the other, like a photo and its blow-up.' },
      { t: 0.1, text: 'Enlarge by 2. Every angle stays the same: equal angles means the triangles are similar.' },
      { t: 0.5, text: 'Every side is multiplied by the same factor: 6/3 = 8/4 = 10/5 = 2. Name the triangles in matching order so the ratios line up.' },
      { t: 0.76, text: 'Areas scale by the square of the factor: 2² = 4 times the area.' },
    ],
    state(t) { return { t, k: sample([[0, 1], [0.1, 1], [0.45, 2], [1, 2]], t), area: phase(t, 0.76, 0.86) }; },
    draw(s) {
      const U = 21, B = { x: 44, y: 196 }, k = s.k;
      const pt = (x, y, kk) => ({ x: B.x + x * U * kk, y: B.y - y * U * kk });
      const one = [pt(0, 0, 1), pt(4, 0, 1), pt(0, 3, 1)], big = [pt(0, 0, k), pt(4, 0, k), pt(0, 3, k)];
      let g = '';
      if (k > 1.02) g += tri(one, 'ga-face back') + seg(one[1], one[2], 'ga-ln ga-dash');
      g += tri(big, s.area > 0.5 ? 'ga-w ga-c2' : 'ga-face') + seg(big[0], big[1], 'ga-ln ga-k1') + seg(big[0], big[2], 'ga-ln ga-k3') + seg(big[1], big[2], 'ga-ln ga-k2');
      g += square(big[0], big[1], big[2], 9) + wedgeAt(big[1], big[0], big[2], 26, 4, Math.round(ang(big[1], big[0], big[2])) + '°') + wedgeAt(big[2], big[0], big[1], 22, 1, Math.round(ang(big[2], big[0], big[1])) + '°');
      g += label({ x: (big[0].x + big[1].x) / 2, y: B.y + 12 }, num(4 * k, k % 1 ? 1 : 0)) + label({ x: B.x - 14, y: (big[0].y + big[2].y) / 2 }, num(3 * k, k % 1 ? 1 : 0)) + label({ x: (big[1].x + big[2].x) / 2 + 14, y: (big[1].y + big[2].y) / 2 - 8 }, num(5 * k, k % 1 ? 1 : 0));
      const r = s.t >= 0.76 ? 'area: 6 → 24, × 2² = × 4' : s.t >= 0.5 ? '6/3 = 8/4 = 10/5 = 2' : `scale × ${num(k, 2)}: angles unchanged`;
      return g + say(r, 150, 222);
    },
  };

  // ---------- TOG-51: a proof written row by row, each row lighting up the fact it uses ----------
  S['chain-build'] = {
    title: 'A proof, one statement and one reason at a time',
    view: V, dur: 16000,
    alt: 'Triangle ABC with AB = AC marked by ticks, DE parallel to BC marked by arrows, and angle A = 40°. Row 1: angle B = angle C because the angles opposite equal sides are equal. Row 2: angle B = half of 180° minus 40°, which is 70°, by the angle sum of a triangle. Row 3: angle D1 = 70° by corresponding angles, DE parallel to BC. Row 4: angle E1 = 180° − 40° − 70° = 70° by the angle sum of triangle ADE.',
    steps: [
      { t: 0, text: 'Givens first: AB = AC (one tick each), DE ∥ BC (one arrow each) and Â = 40°. Each row of the proof adds one fact, and each fact needs a reason.' },
      { t: 0.2, text: 'Row 1: B̂ = Ĉ, reason “∠s opp equal sides”. The equal sides AB and AC face the angles at C and B.' },
      { t: 0.42, text: 'Row 2: B̂ = ½(180° − 40°) = 70°, reason “sum of ∠s in △”. B̂ and Ĉ share what is left after Â.' },
      { t: 0.62, text: 'Row 3: D̂₁ = 70°, reason “corresp ∠s; DE ∥ BC”. D̂₁ and B̂ make an F shape with the parallel lines.' },
      { t: 0.82, text: 'Row 4: Ê₁ = 180° − 40° − 70° = 70°, reason “sum of ∠s in △” in △ADE. Every row has a reason, and each row only uses rows above it.' },
    ],
    state(t) { return { t, r1: phase(t, 0.2, 0.3), r2: phase(t, 0.42, 0.52), r3: phase(t, 0.62, 0.72), r4: phase(t, 0.82, 0.92) }; },
    draw(s) {
      const B = { x: 90, y: 192 }, C = { x: 210, y: 192 }, A = { x: 150, y: 192 - 60 * Math.tan(70 * Math.PI / 180) };
      const k = 0.6, D = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k) }, E = { x: lerp(A.x, C.x, k), y: lerp(A.y, C.y, k) };
      const mid = { x: 150, y: 140 };
      let g = tri([A, B, C]);
      if (s.r4 > 0.01) g += fade(s.r4, tri([A, D, E], 'ga-w ga-c4'));
      g += seg(A, B, s.r1 > 0.5 && s.r3 < 0.5 ? 'ga-ln ga-k1' : s.r3 > 0.5 && s.r4 < 0.5 ? 'ga-ln ga-k3' : 'ga-ln');
      g += seg(A, C, s.r1 > 0.5 && s.r3 < 0.5 ? 'ga-ln ga-k1' : 'ga-ln');
      g += seg(B, C, s.r3 > 0.5 && s.r4 < 0.5 ? 'ga-ln ga-k3' : 'ga-ln') + seg(D, E, s.r3 > 0.5 && s.r4 < 0.5 ? 'ga-ln ga-k3' : 'ga-ln');
      g += ticks({ x: lerp(A.x, B.x, 0.7), y: lerp(A.y, B.y, 0.7) }, { x: lerp(A.x, B.x, 0.9), y: lerp(A.y, B.y, 0.9) }) + ticks({ x: lerp(A.x, C.x, 0.7), y: lerp(A.y, C.y, 0.7) }, { x: lerp(A.x, C.x, 0.9), y: lerp(A.y, C.y, 0.9) });
      g += arrow(D, E) + arrow(B, C);
      g += wedgeAt(A, B, C, 16, 2, '40°');
      if (s.r1 > 0.01) g += fade(s.r1, wedgeAt(B, C, A, 20, 1, s.r2 > 0.5 ? '70°' : '') + wedgeAt(C, A, B, 20, 1, s.r2 > 0.5 ? '70°' : ''));
      if (s.r3 > 0.01) g += fade(s.r3, wedgeAt(D, E, A, 12, 3, '1', 9));
      if (s.r4 > 0.01) g += fade(s.r4, wedgeAt(E, A, D, 12, 4, '1', 9));
      g += name(A, 'A', mid) + name(B, 'B', mid) + name(C, 'C', mid) + name(D, 'D', { x: 200, y: D.y }) + name(E, 'E', { x: 100, y: E.y });
      const r = s.t >= 0.82 ? 'Row 4: Ê₁ = 70°  (sum of ∠s in △)' : s.t >= 0.62 ? 'Row 3: D̂₁ = 70°  (corresp ∠s; DE ∥ BC)' : s.t >= 0.42 ? 'Row 2: B̂ = 70°  (sum of ∠s in △)' : s.t >= 0.2 ? 'Row 1: B̂ = Ĉ  (∠s opp equal sides)' : 'Given: AB = AC, DE ∥ BC, Â = 40°';
      return g + say(r, 150, 226);
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
