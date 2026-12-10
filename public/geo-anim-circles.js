/* Circle-geometry and similarity animations for the Grade 12 lessons (TOG-48),
   built on geo-anim.js: each scene is a pure state(t) plus draw(state), so the
   facts can be checked frame by frame in Node. Loaded after geo-anim.js.
   Reduced motion shows the last frame, which is the complete marked figure.

   'radii-isos'   Worked example: O is the centre and OÂB = 25°. Two radii make
                  △OAB isosceles, the 25° copies to B, 180° − 2 × 25° = 130° at O,
                  and half of that, 65°, at C.
   'centre-double' Why the angle at the centre is twice the angle at the circle:
                  join CO and extend it; two isosceles triangles; each exterior
                  angle is double; then C slides and both angles stay the same.
   'cyclic-opp'   Opposite angles of a cyclic quad: their centre angles go all the
                  way round O, 2x + 2y = 360°, so x + y = 180°.
   'tan-chord'    The tangent–chord angle equals the angle in the alternate segment:
                  B slides round that segment and the angle never changes; then the
                  reason, through the diameter from T.
   'sim-scale'    Similar triangles: one triangle is enlarged by 1.5; the angles
                  do not change, every side is multiplied by the same number. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  const { lerp, phase, sample, polar, angleOf, between, dist, apex } = G;
  const { f, seg, dot, txt, wedge, ticks, square, readout, poly } = G.svgKit;

  const O = { x: 150, y: 112 }, R = 82;
  const on = d => polar(O, R, d);
  const op = (v, inner) => (v <= 0 ? '' : v >= 1 ? inner : `<g opacity="${Math.round(v * 100) / 100}">${inner}</g>`);
  const circle = k => (k <= 0 ? '' : `<circle class="ga-ln" cx="${O.x}" cy="${O.y}" r="${R}" fill="none" pathLength="100" stroke-dasharray="${f(k * 100)} 101" transform="rotate(-90 ${O.x} ${O.y})"/>`);
  // A point and its name, pushed out from the centre (or from `away`).
  function pt(p, s, away = O, d = 13) {
    const dx = p.x - away.x, dy = p.y - away.y, L = Math.hypot(dx, dy) || 1;
    return dot(p) + txt({ x: p.x + dx / L * d, y: p.y + dy / L * d }, s, 'ga-pt');
  }
  // The angle p-v-q (smaller side) as a coloured wedge with an optional label.
  // The label sits on the bisector just past the arc (lr beyond it), not pushed
  // out by the span, so a narrow angle's label stays by its own corner.
  function ang(v, p, q, r, colour, label, lr = 11) {
    const [a1, a2] = between(v, p, q);
    return wedge(v, r, a1, a2, colour, '') + (label ? txt(polar(v, r + lr, (a1 + a2) / 2), label) : '');
  }
  // Size of angle p-v-q in degrees (0..180).
  function size(v, p, q) { const [a1, a2] = between(v, p, q); return a2 - a1; }
  const SCENES = {};

  // ---------- radii-isos: the worked example Kaelo asked about ----------
  {
    const A = on(270 - 65), B = on(270 + 65), C = on(100);
    const T = { radii: 0.2, copy: 0.42, centre: 0.62, half: 0.82 };
    SCENES['radii-isos'] = {
      title: 'Two radii make an isosceles triangle',
      view: '40 4 220 236', dur: 12000,
      alt: 'Circle with centre O and points A, B, C on it. OA and OB are radii, so they get equal tick marks and triangle OAB is isosceles. The 25 degree angle at A is copied to B. The angle at O is 180 minus 2 times 25, which is 130 degrees, and the angle at C is half of that, 65 degrees.',
      steps: [
        { t: 0, text: 'Given: O is the centre and ∠OAB = 25°. We want ∠ACB.' },
        { t: T.radii, text: 'OA and OB both go from the centre to the circle: they are radii, so OA = OB (one tick each).' },
        { t: T.copy, text: 'Equal sides face equal angles, so ∠OBA = ∠OAB = 25°. That is the second 25°.' },
        { t: T.centre, text: 'The three angles of △OAB add up to 180°: ∠AOB = 180° − 2 × 25° = 130°.' },
        { t: T.half, text: 'C stands on the same arc AB, so it is half the centre angle: ∠ACB = ½ × 130° = 65°.' },
      ],
      T, A, B, C,
      state(t) {
        return { t, circ: phase(t, 0, 0.1), radii: phase(t, T.radii, T.radii + 0.1), fill: phase(t, T.copy - 0.04, T.copy + 0.04),
          copy: phase(t, T.copy, T.copy + 0.1), centre: phase(t, T.centre, T.centre + 0.1), half: phase(t, T.half, T.half + 0.1) };
      },
      draw(s) {
        let g = circle(s.circ);
        if (s.fill > 0) g += op(s.fill * (1 - 0.6 * s.half), poly([O, A, B], 'ga-w ga-c2'));
        g += seg(C, A) + seg(C, B) + seg(A, B);
        g += ang(A, O, B, 24, 1, '25°', 18);
        if (s.radii > 0) {
          const k = s.radii, cls = s.half > 0 ? 'ga-ln' : 'ga-ln ga-k2';
          g += seg(O, { x: lerp(O.x, A.x, k), y: lerp(O.y, A.y, k) }, cls) + seg(O, { x: lerp(O.x, B.x, k), y: lerp(O.y, B.y, k) }, cls);
          if (k > 0.99) g += ticks(O, A, 1) + ticks(O, B, 1);
        }
        if (s.copy > 0) g += op(s.copy, ang(B, A, O, 24, 1, '25°', 18));
        if (s.centre > 0) g += op(s.centre, ang(O, A, B, 14, 3, '130°', 13));
        if (s.half > 0) g += op(s.half, ang(C, A, B, 22, 4, '65°'));
        g += pt(O, 'O', { x: O.x, y: O.y + 30 }) + pt(A, 'A') + pt(B, 'B') + pt(C, 'C');
        const say = s.t >= T.half ? '∠ACB = ½ × 130° = 65°' : s.t >= T.centre ? '∠AOB = 180° − 2 × 25° = 130°' : s.t >= T.copy ? 'OA = OB, so ∠OBA = ∠OAB = 25°' : s.t >= T.radii ? 'OA = OB (radii)' : 'Given ∠OAB = 25°';
        return g + readout(say, 150, 226);
      },
    };
  }

  // ---------- centre-double: why the centre angle is twice ----------
  {
    const A = on(222), B = on(318);
    const T = { split: 0.18, left: 0.34, right: 0.54, sum: 0.72, slide: 0.84 };
    const cAt = t => sample([[T.slide, 112], [T.slide + 0.05, 80], [T.slide + 0.1, 130], [T.slide + 0.15, 112]], t);
    SCENES['centre-double'] = {
      title: 'The angle at the centre is twice the angle at the circle',
      view: '40 0 220 250', dur: 16000,
      alt: 'Circle with centre O. A and B are on the circle and C is on the major arc. Joining C to O and extending it splits the figure into two isosceles triangles made of radii. Each base angle pair gives an exterior angle at O that is double, so angle AOB is twice angle ACB. C then slides along the arc and both angles stay the same.',
      steps: [
        { t: 0, text: 'A and B on the circle, C on the big arc. ∠ACB is at the circle; ∠AOB is at the centre. Both stand on arc AB.' },
        { t: T.split, text: 'Join C to O and carry on to D. Now OA, OB and OC are all radii (one tick each).' },
        { t: T.left, text: 'OA = OC, so △OAC is isosceles: its base angles are equal (call each a). The outside angle AOD = a + a = 2a.' },
        { t: T.right, text: 'The same on the right: OB = OC, base angles b and b, so ∠DOB = 2b.' },
        { t: T.sum, text: 'Add them: ∠AOB = 2a + 2b = 2(a + b) = 2 × ∠ACB.' },
        { t: T.slide, text: 'Slide C along the big arc: ∠ACB never changes, and the centre angle is always twice it.' },
      ],
      T, A, B, cAt,
      state(t) {
        const C = on(cAt(t)), D = polar(O, R, cAt(t) + 180);
        return { t, A, B, C, D, circ: phase(t, 0, 0.1), split: phase(t, T.split, T.split + 0.08) * (1 - phase(t, T.slide - 0.04, T.slide)),
          left: phase(t, T.left, T.left + 0.1), right: phase(t, T.right, T.right + 0.1), sum: phase(t, T.sum, T.sum + 0.08),
          acb: size(C, A, B), aob: size(O, A, B) };
      },
      draw(s) {
        const { A, B, C, D } = s;
        let g = circle(s.circ);
        const fade = 1 - phase(s.t, T.slide - 0.04, T.slide);
        if (s.left > 0) g += op(s.left * fade * 0.9, poly([O, A, C], 'ga-w ga-c1'));
        if (s.right > 0) g += op(s.right * fade * 0.9, poly([O, B, C], 'ga-w ga-c3'));
        g += seg(C, A) + seg(C, B) + seg(O, A) + seg(O, B);
        if (s.split > 0) g += op(s.split, seg(C, O) + seg(O, D, 'ga-ln ga-dash') + ticks(O, A, 1) + ticks(O, B, 1) + ticks(O, C, 1) + pt(D, 'D'));
        if (s.left > 0) g += op(s.left * fade, ang(A, O, C, 20, 1, 'a') + ang(C, A, O, 18, 1, 'a', 9) + ang(O, A, D, 14, 1, '2a', 10));
        if (s.right > 0) g += op(s.right * fade, ang(B, C, O, 20, 3, 'b') + ang(C, O, B, 26, 3, 'b', 9) + ang(O, D, B, 22, 3, '2b', 10));
        if (s.sum > 0 && fade < 1) g += op(1 - fade, ang(O, A, B, 16, 2, `${Math.round(s.aob)}°`, 12) + ang(C, A, B, 24, 2, `${Math.round(s.acb)}°`));
        g += pt(O, 'O', { x: O.x + 20, y: O.y - 20 }) + pt(A, 'A') + pt(B, 'B') + pt(C, 'C');
        const say = s.t >= T.slide ? `∠ACB = ${Math.round(s.acb)}° · ∠AOB = ${Math.round(s.aob)}° = 2 × ${Math.round(s.acb)}°` : s.t >= T.sum ? '∠AOB = 2a + 2b = 2(a + b) = 2∠ACB' : s.t >= T.right ? '∠DOB = b + b = 2b' : s.t >= T.left ? '∠AOD = a + a = 2a (ext ∠ of △)' : s.t >= T.split ? 'OA = OB = OC (radii)' : 'Both angles stand on arc AB';
        return g + readout(say, 150, 238);
      },
    };
  }

  // ---------- cyclic-opp: opposite angles of a cyclic quad ----------
  {
    const A = on(150), B = on(250), C = on(340), D = on(60);
    const T = { centre: 0.25, other: 0.48, round: 0.72 };
    SCENES['cyclic-opp'] = {
      title: 'Opposite angles of a cyclic quadrilateral add up to 180°',
      view: '40 4 220 240', dur: 12000,
      alt: 'Cyclic quadrilateral ABCD with centre O. The angle at the centre standing on the same arc as angle A is twice A. The reflex angle at the centre standing on the same arc as angle C is twice C. Together the two centre angles make a full turn of 360 degrees, so angle A plus angle C is 180 degrees.',
      steps: [
        { t: 0, text: 'ABCD has all four corners on the circle: it is a cyclic quadrilateral. Look at the opposite angles A and C.' },
        { t: T.centre, text: 'Join OB and OD. The centre angle on the same arc as A (arc BCD) is twice A: 2 × 85° = 170°.' },
        { t: T.other, text: 'The other side of O stands on arc BAD, the same arc as C: it is twice C, 2 × 95° = 190°.' },
        { t: T.round, text: 'The two centre angles make a full turn: 170° + 190° = 360°. Halve everything: Â + Ĉ = 180°.' },
      ],
      T,
      state(t) { return { t, circ: phase(t, 0, 0.1), centre: phase(t, T.centre, T.centre + 0.1), other: phase(t, T.other, T.other + 0.1), round: phase(t, T.round, T.round + 0.08),
        a: size(A, B, D), c: size(C, B, D) }; },
      draw(s) {
        let g = circle(s.circ);
        g += seg(A, B) + seg(B, C) + seg(C, D) + seg(D, A);
        g += ang(A, B, D, 20, 1, '85°') + ang(C, B, D, 20, 3, '95°');
        if (s.centre > 0) g += op(s.centre, seg(O, B) + seg(O, D) + wedge(O, 18, 250, 250 + 170 * s.centre, 1, s.centre > 0.95 ? '170°' : '', 10));
        if (s.other > 0) g += op(s.other, wedge(O, 13, 60, 60 + 190 * s.other, 3, s.other > 0.95 ? '190°' : '', 12));
        g += dot(O) + txt(polar(O, 22, 205), 'O', 'ga-pt') + pt(A, 'A') + pt(B, 'B') + pt(C, 'C') + pt(D, 'D');
        const say = s.t >= T.round ? '2Â + 2Ĉ = 360°, so Â + Ĉ = 180°' : s.t >= T.other ? 'Centre angle on arc BAD = 2Ĉ = 190°' : s.t >= T.centre ? 'Centre angle on arc BCD = 2Â = 170°' : 'Â = 85° · Ĉ = 95°';
        return g + readout(say, 150, 230);
      },
    };
  }

  // ---------- tan-chord: the alternate segment ----------
  {
    const T0 = on(270), A = on(10), S = { x: T0.x + 95, y: T0.y }, Q = { x: T0.x - 95, y: T0.y }, Rr = on(90);
    const T = { seg: 0.2, slide: 0.38, why: 0.6, done: 0.82 };
    const bAt = t => sample([[T.slide, 150], [T.slide + 0.06, 115], [T.slide + 0.12, 200], [T.slide + 0.18, 150]], t);
    SCENES['tan-chord'] = {
      title: 'The tan-chord theorem',
      view: '40 0 220 240', dur: 15000,
      alt: 'A circle with tangent QS touching at T and chord TA. The angle between the tangent and the chord is 50 degrees. A point B on the other side of the chord makes angle TBA, which is also 50 degrees wherever B is on that arc. The reason: draw the diameter TR; the tangent is at 90 degrees to it, the angle in the semicircle at A is 90 degrees, so angle TRA is 50 degrees, and angle TBA equals angle TRA.',
      steps: [
        { t: 0, text: 'QS touches the circle at T: it is a tangent. TA is a chord from the point of contact. The angle between them: ∠STA = 50°.' },
        { t: T.seg, text: 'Across the chord TA (the alternate segment) pick any point B. ∠TBA = 50° as well.' },
        { t: T.slide, text: 'Move B round that segment: the angle stays 50°. Every angle standing on TA from that side is equal.' },
        { t: T.why, text: 'Why: draw the diameter TR. ∠RTS = 90° (tan ⊥ radius), so ∠RTA = 90° − 50° = 40°, and ∠TAR = 90° (∠ in semi-circle).' },
        { t: T.done, text: 'So ∠TRA = 180° − 90° − 40° = 50°, and ∠TBA = ∠TRA (∠s in the same seg). The tangent angle has moved across the chord.' },
      ],
      T, bAt,
      state(t) { const B = on(bAt(t)); return { t, B, circ: phase(t, 0, 0.1), seg: phase(t, T.seg, T.seg + 0.08), why: phase(t, T.why, T.why + 0.1), done: phase(t, T.done, T.done + 0.08), tba: size(B, T0, A) }; },
      draw(s) {
        const B = s.B;
        let g = circle(s.circ);
        g += seg(Q, S) + seg(T0, A) + ang(T0, S, A, 26, 1, '50°');
        if (s.seg > 0) g += op(s.seg * (1 - 0.7 * s.why), seg(B, T0) + seg(B, A) + ang(B, T0, A, 22, 1, `${Math.round(s.tba)}°`) + pt(B, 'B'));
        if (s.why > 0) g += op(s.why, seg(T0, Rr, 'ga-ln ga-k2') + seg(Rr, A) + dot(O) + square(T0, Rr, S, 9) + square(A, T0, Rr, 8) + ang(T0, Rr, A, 40, 3, '40°', 8) + pt(Rr, 'R'));
        if (s.done > 0) g += op(s.done, ang(Rr, T0, A, 24, 1, '50°'));
        g += pt(T0, 'T', { x: T0.x, y: T0.y - 30 }) + pt(A, 'A') + txt({ x: S.x + 4, y: S.y - 10 }, 'S', 'ga-pt') + txt({ x: Q.x - 4, y: Q.y - 10 }, 'Q', 'ga-pt');
        const say = s.t >= T.done ? '∠TBA = ∠TRA = 50° = ∠STA' : s.t >= T.why ? '∠RTA = 90° − 50° = 40° · ∠TAR = 90°' : s.t >= T.slide ? `∠TBA = ${Math.round(s.tba)}° wherever B is` : s.t >= T.seg ? '∠TBA = ∠STA = 50°' : 'Tangent angle ∠STA = 50°';
        return g + readout(say, 150, 230);
      },
    };
  }

  // ---------- sim-scale: similar triangles ----------
  {
    const B1 = { x: 30, y: 170 }, C1 = { x: 110, y: 170 }, A1 = apex(B1, C1, 60, 50);
    const K = 1.5, B2 = { x: 140, y: 170 };
    const T = { grow: 0.25, sides: 0.6 };
    SCENES['sim-scale'] = {
      title: 'Similar triangles: same angles, sides in one ratio',
      view: '10 30 280 200', dur: 10000,
      alt: 'Triangle ABC is copied and enlarged by a scale factor of 1.5 to make triangle DEF. The angles stay 60, 50 and 70 degrees. Side BC of 4 becomes EF of 6: each side of DEF is 1.5 times the matching side of ABC.',
      steps: [
        { t: 0, text: '△ABC has angles 60°, 50° and 70°.' },
        { t: T.grow, text: 'Enlarge a copy by 1.5. Every angle stays the same: the triangles are equiangular, so they are similar (∠∠∠).' },
        { t: T.sides, text: 'Every side is multiplied by the same number. BC = 4 becomes EF = 6, so DE/AB = EF/BC = DF/AC = 6/4 = 1.5.' },
      ],
      T, K,
      state(t) { return { t, k: lerp(1, K, phase(t, T.grow, T.grow + 0.25)), copy: phase(t, T.grow - 0.06, T.grow), sides: phase(t, T.sides, T.sides + 0.1) }; },
      tri2(k) { const C2 = { x: B2.x + (C1.x - B1.x) * k, y: 170 }; return { B: B2, C: C2, A: apex(B2, C2, 60, 50) }; },
      draw(s) {
        const t2 = SCENES['sim-scale'].tri2(s.k);
        let g = poly([A1, B1, C1], 'ga-w ga-c2') + seg(A1, B1) + seg(B1, C1) + seg(C1, A1);
        g += ang(B1, A1, C1, 14, 1, '60°') + ang(C1, A1, B1, 14, 3, '50°') + ang(A1, B1, C1, 12, 4, '70°', 10);
        const below = P => ({ x: P.x, y: P.y - 50 });
        g += pt(A1, 'A', { x: A1.x, y: 200 }) + pt(B1, 'B', below(B1)) + pt(C1, 'C', below(C1));
        if (s.copy > 0) {
          const { A, B, C } = t2;
          g += op(s.copy, poly([A, B, C], 'ga-w ga-c2') + seg(A, B) + seg(B, C) + seg(C, A) + ang(B, A, C, 14, 1, '60°') + ang(C, A, B, 14, 3, '50°') + ang(A, B, C, 12, 4, '70°', 10) +
            pt(A, 'D', { x: A.x, y: 200 }) + pt(B, 'E', below(B)) + pt(C, 'F', below(C)));
        }
        if (s.sides > 0) {
          const L = (p, q, v) => txt({ x: (p.x + q.x) / 2, y: p.y + 14 }, v, 'ga-t ga-len');
          const { B, C } = t2;
          g += op(s.sides, L(B1, C1, '4') + L(B, C, '6'));
        }
        const say = s.t >= T.sides ? 'EF/BC = 6/4 = 1.5, and so for every pair' : s.t >= T.grow ? `Scale ×${(Math.round(s.k * 10) / 10).toFixed(1)}: the angles do not change` : '△ABC: 60°, 50°, 70°';
        return g + readout(say, 150, 220);
      },
    };
  }

  Object.assign(G.SCENES, SCENES);
  const GeoAnimCircles = { O, R, on, size, SCENES };
  if (typeof module !== 'undefined' && module.exports) module.exports = GeoAnimCircles;
  root.GeoAnimCircles = GeoAnimCircles;
})(typeof globalThis !== 'undefined' ? globalThis : this);
