/* Key-idea animations for lines, analytical geometry, algebra on a graph and functions (TOG-50).
   Same scene shape as geo-anim.js: a pure state(t) and a draw(state) that returns SVG,
   so every frame can be checked in Node. Loaded after geo-anim-keyideas.js, which maps
   topics to these scenes. Coordinates are written (x ; y) as in CAPS. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  if (!G.kiKit && typeof require === 'function') require('./geo-anim-keyideas.js');
  const { lerp, phase, sample } = G;
  const { f, seg, dot, txt, square, wedge, ticks, arrow } = G.svgKit;
  const { num, say, label, fade, curve, trace, rect, ring, hollow, arcPath, plane } = G.kiKit;
  const S = G.SCENES;
  const V = '0 0 300 240';
  const coord = (x, y, d = 0) => `(${num(x, d)} ; ${num(y, d)})`;

  // ---------- slope: rise over run, parallel and perpendicular ----------
  S['slope-lines'] = {
    title: 'Slope as rise over run',
    view: V, dur: 13000,
    alt: 'A line with a rise-over-run triangle: run 4, rise 2, so the slope is 1/2. The triangle slides along the line and keeps the same shape. A parallel line has the same slope; a perpendicular line has slope −2, and 1/2 times −2 is −1.',
    steps: [
      { t: 0, text: 'Slope m is rise over run: from one point to another the line goes 4 across and 2 up, so m = 2/4 = 1/2.' },
      { t: 0.2, text: 'Slide the triangle along the line: it keeps the same shape. A straight line has the same slope everywhere.' },
      { t: 0.46, text: 'A parallel line climbs at the same rate, so parallel lines have equal slopes.' },
      { t: 0.7, text: 'A perpendicular line turns the triangle through 90°: run 1, rise −2, so its slope is −2.' },
      { t: 0.88, text: 'Perpendicular slopes multiply to −1: 1/2 × (−2) = −1, so m⊥ = −1/m.' },
    ],
    state(t) {
      return { t, a: sample([[0, -5], [0.2, -5], [0.42, 0.5], [1, 0.5]], t), par: phase(t, 0.46, 0.56), perp: phase(t, 0.7, 0.8), prod: phase(t, 0.88, 0.94) };
    },
    draw(s) {
      const pl = plane(150, 118, 22, { x: [-6.4, 6.4], y: [-4.2, 4.6], tx: [-6, 6], ty: [-4, 4] });
      const { P } = pl, f1 = x => 0.5 * x + 1, f2 = x => 0.5 * x - 2.5, f3 = x => -2 * x + 1;
      let g = pl.axes();
      const tri = (a, fn, run, c1, c2, rl, ul) => {
        const A = P(a, fn(a)), B = P(a + run, fn(a)), C = P(a + run, fn(a + run));
        return seg(A, B, 'ga-ln ga-k1') + seg(B, C, 'ga-ln ga-k3') + square(B, A, C, 7)
          + label({ x: (A.x + B.x) / 2, y: B.y + (fn(a + run) > fn(a) ? 11 : -11) }, rl) + label({ x: B.x + 24, y: (B.y + C.y) / 2 }, ul);
      };
      g += curve(pl, f1, -6.4, 6.4, -4.2, 4.6);
      g += tri(s.a, f1, 4, 1, 3, 'run 4', 'rise 2');
      g += label(P(3.4, 4.1), 'm = 1/2');
      g += fade(s.par, curve(pl, f2, -6.4, 6.4, -4.2, 4.6, 'ga-ln ga-k4') + label(P(5.3, 0.7), 'm = 1/2'));
      g += fade(s.par * (1 - s.perp), tri(0, f2, 4, 1, 3, 'run 4', 'rise 2'));
      if (s.perp > 0.02) {
        g += fade(s.perp, curve(pl, f3, -6.4, 6.4, -4.2, 4.6, 'ga-ln ga-k2') + tri(1, f3, 1, 1, 3, 'run 1', 'rise −2')
          + square(P(0, 1), P(2, 2), P(-1, 3), 8) + label(P(-2.6, 4.2), 'm = −2'));
      }
      const r = s.t >= 0.88 ? '1/2 × (−2) = −1' : s.t >= 0.7 ? 'perpendicular: m = −2' : s.t >= 0.46 ? 'parallel: m₁ = m₂ = 1/2' : s.t >= 0.2 ? 'same line, same slope: m = 1/2' : 'm = rise/run = 2/4 = 1/2';
      return g + say(r);
    },
  };

  // ---------- inclination: tan θ = m ----------
  S['inclination-angle'] = {
    title: 'Inclination and gradient',
    view: V, dur: 11000,
    alt: 'A line turns about the point where it meets the x-axis. Its angle of inclination θ grows from 30° to 135°, and the gradient m = tan θ is shown: positive for acute angles, undefined at 90°, negative for obtuse angles.',
    steps: [
      { t: 0, text: 'The angle of inclination θ is measured anticlockwise from the positive x-direction to the line.' },
      { t: 0.1, text: 'The gradient is tan θ. As θ grows towards 90° the line gets steeper and m grows.' },
      { t: 0.6, text: 'At 90° the line is vertical and its gradient is undefined.' },
      { t: 0.7, text: 'Past 90° the line falls from left to right: θ is obtuse and m = tan θ is negative. Here θ = 135° and m = −1.' },
    ],
    state(t) { return { t, th: sample([[0, 30], [0.1, 30], [0.35, 60], [0.5, 60], [0.62, 90], [0.68, 90], [0.86, 135], [1, 135]], t) }; },
    draw(s) {
      const pl = plane(110, 150, 26, { x: [-3.6, 6.2], y: [-1.2, 4.6], tx: [-3, 6], ty: [-1, 4] });
      const { P } = pl, I = P(1, 0), r = s.th * Math.PI / 180;
      const A = P(1 + 4.6 * Math.cos(r), 4.6 * Math.sin(r)), B = P(1 - 1.3 * Math.cos(r), -1.3 * Math.sin(r));
      let g = pl.axes() + wedge(I, 24, 0, s.th, 1, Math.round(s.th) + '°') + seg(B, A, 'ga-ln ga-k2') + dot(I);
      const vert = Math.abs(s.th - 90) < 0.6;
      const m = Math.tan(r);
      g += say(vert ? 'θ = 90°: vertical, m undefined' : `θ = ${Math.round(s.th)}°   m = tan θ = ${num(m, 2)}`, 150, 214);
      return g;
    },
  };

  // ---------- midpoint and distance ----------
  S['midpoint-distance'] = {
    title: 'Midpoint and distance',
    view: V, dur: 11000,
    alt: 'Points A(−3 ; −1) and B(3 ; 3). The midpoint M(0 ; 1) is found by averaging the x-values and the y-values. A right triangle under AB has legs 6 and 4, so AB = √52.',
    steps: [
      { t: 0, text: 'Take A(−3 ; −1) and B(3 ; 3).' },
      { t: 0.12, text: 'The midpoint averages the coordinates: x = (−3 + 3)/2 = 0 and y = (−1 + 3)/2 = 1, so M is (0 ; 1). AM = MB.' },
      { t: 0.5, text: 'For the distance, draw the right triangle under AB: it is 6 across and 4 up.' },
      { t: 0.8, text: 'Pythagoras gives AB = √(6² + 4²) = √52 ≈ 7.21. That is the distance formula.' },
    ],
    state(t) { return { t, ab: phase(t, 0, 0.1), m: phase(t, 0.14, 0.4), tri: phase(t, 0.5, 0.7) }; },
    draw(s) {
      const pl = plane(150, 140, 22, { x: [-5, 5.6], y: [-2.4, 4.6], tx: [-5, 5], ty: [-2, 4] });
      const { P } = pl, A = P(-3, -1), B = P(3, 3), C = P(3, -1);
      let g = pl.axes();
      g += seg(A, { x: lerp(A.x, B.x, s.ab), y: lerp(A.y, B.y, s.ab) }, 'ga-ln ga-k2');
      if (s.tri > 0.01) {
        const k = s.tri;
        g += seg(A, { x: lerp(A.x, C.x, k), y: C.y }, 'ga-ln ga-k1');
        if (k > 0.5) g += seg(C, { x: C.x, y: lerp(C.y, B.y, (k - 0.5) * 2) }, 'ga-ln ga-k3');
        if (k > 0.98) g += square(C, A, B, 7) + label({ x: (A.x + C.x) / 2, y: C.y + 12 }, '6') + label({ x: C.x + 12, y: (C.y + B.y) / 2 }, '4');
      }
      const M = P(lerp(-3, 0, s.m), lerp(-1, 1, s.m));
      if (s.m > 0.01) g += ring(M) + label({ x: M.x - 26, y: M.y - 10 }, s.m > 0.98 ? 'M(0 ; 1)' : 'M');
      if (s.m > 0.98) g += ticks(A, M, 1) + ticks(M, B, 1);
      g += dot(A) + dot(B) + label({ x: A.x - 4, y: A.y + 14 }, 'A(−3 ; −1)') + label({ x: B.x - 8, y: B.y - 12 }, 'B(3 ; 3)');
      const r = s.t >= 0.8 ? 'AB = √(6² + 4²) = √52 ≈ 7.21' : s.t >= 0.5 ? 'across 3 − (−3) = 6, up 3 − (−1) = 4' : s.t >= 0.12 ? 'M = ((−3 + 3)/2 ; (−1 + 3)/2) = (0 ; 1)' : 'A(−3 ; −1)  B(3 ; 3)';
      return g + say(r);
    },
  };

  // ---------- the equation of a circle ----------
  S['circle-eq'] = {
    title: 'The equation of a circle',
    view: V, dur: 11000,
    alt: 'A circle with centre (2 ; 1) and radius 3. A point P moves round it; the right triangle from the centre to P has legs x − 2 and y − 1 and hypotenuse 3, so (x − 2)² + (y − 1)² = 9 for every point.',
    steps: [
      { t: 0, text: 'A circle is every point at the same distance r from its centre. Here the centre is (2 ; 1) and r = 3.' },
      { t: 0.2, text: 'For any point P(x ; y) on it, the right triangle to the centre has legs x − 2 and y − 1, and hypotenuse 3.' },
      { t: 0.86, text: 'Pythagoras for every point: (x − 2)² + (y − 1)² = 3². In general (x − a)² + (y − b)² = r².' },
    ],
    state(t) { return { t, draw: phase(t, 0, 0.16), al: lerp(30, 330, phase(t, 0.2, 0.84)) }; },
    draw(s) {
      const pl = plane(130, 140, 20, { x: [-2.6, 7.2], y: [-3.4, 5.4], tx: [-2, 7], ty: [-3, 5] });
      const { P } = pl, C = P(2, 1), R = 3 * 20;
      let g = pl.axes() + arcPath(C, R, 0, 360 * s.draw, 'ga-ln ga-k2') + dot(C) + label({ x: C.x - 22, y: C.y + 4 }, '(2 ; 1)');
      if (s.t >= 0.2) {
        const a = s.al * Math.PI / 180, dx = 3 * Math.cos(a), dy = 3 * Math.sin(a);
        const Pp = P(2 + dx, 1 + dy), F = P(2 + dx, 1);
        g += seg(C, F, 'ga-ln ga-k1') + seg(F, Pp, 'ga-ln ga-k3') + seg(C, Pp, 'ga-ln');
        if (Math.abs(dx) > 0.3 && Math.abs(dy) > 0.3) g += square(F, C, Pp, 6);
        g += ring(Pp) + label({ x: Pp.x + (dx >= 0 ? 12 : -12), y: Pp.y + (dy >= 0 ? -10 : 12) }, 'P');
        g += say(s.t >= 0.86 ? '(x − 2)² + (y − 1)² = 3²' : `(${num(dx, 1)})² + (${num(dy, 1)})² = ${num(dx * dx + dy * dy, 1)}`);
      } else g += say('centre (2 ; 1), r = 3');
      return g;
    },
  };

  // ---------- tangent ⊥ radius ----------
  S['tangent-radius'] = {
    title: 'A tangent meets the radius at 90°',
    view: V, dur: 10000,
    alt: 'A circle with centre C and a point P on it. The tangent at P is perpendicular to the radius CP as P moves. Then a point T on the tangent: CT² = CP² + PT².',
    steps: [
      { t: 0, text: 'The radius CP goes to the point of contact P.' },
      { t: 0.12, text: 'The tangent at P is perpendicular to the radius, wherever P is. So their gradients multiply to −1.' },
      { t: 0.66, text: 'From an outside point T, the tangent length PT comes from the right triangle CPT: CT² = CP² + PT².' },
    ],
    state(t) { return { t, al: sample([[0, 300], [0.12, 300], [0.6, 400], [1, 400]], t), T: phase(t, 0.66, 0.8) }; },
    draw(s) {
      const C = { x: 128, y: 112 }, R = 62, a = s.al;
      const Pp = G.polar(C, R, a), u = { x: Math.cos((a + 90) * Math.PI / 180), y: -Math.sin((a + 90) * Math.PI / 180) };
      const T1 = { x: Pp.x + u.x * 96, y: Pp.y + u.y * 96 }, T2 = { x: Pp.x - u.x * 96, y: Pp.y - u.y * 96 };
      let g = arcPath(C, R) + seg(T2, T1, 'ga-ln ga-k2') + seg(C, Pp, 'ga-ln ga-k1') + square(Pp, C, T1, 8) + dot(C);
      g += label({ x: C.x - 12, y: C.y + 4 }, 'C', 'ga-pt') + G.svgKit.name(Pp, 'P', C, 13);
      if (s.T > 0.01) {
        const T = { x: Pp.x - u.x * 80, y: Pp.y - u.y * 80 };
        g += fade(s.T, seg(C, T, 'ga-ln ga-dash') + ring(T) + label({ x: T.x + 10, y: T.y - 10 }, 'T', 'ga-pt'));
      }
      return g + say(s.t >= 0.66 ? 'CT² = CP² + PT²' : 'radius ⊥ tangent: m₁ × m₂ = −1', 150, 222);
    },
  };

  // ---------- collinear points ----------
  S['collinear'] = {
    title: 'Collinear points share a gradient',
    view: V, dur: 9000,
    alt: 'Points A(−4 ; −2) and B(0 ; 0) are fixed. Point C moves until the gradient of BC equals the gradient of AB, 1/2. Then A, B and C lie on one line.',
    steps: [
      { t: 0, text: 'A and B fix a gradient: m(AB) = 2/4 = 0.5.' },
      { t: 0.15, text: 'Move C. While m(BC) differs from m(AB), the path A to B to C bends at B.' },
      { t: 0.72, text: 'When m(BC) = m(AB) and B is shared, there is no bend: A, B and C are collinear.' },
    ],
    state(t) { return { t, cy: sample([[0, 3.8], [0.15, 3.8], [0.4, -0.6], [0.5, -0.6], [0.7, 2], [1, 2]], t) }; },
    draw(s) {
      const pl = plane(140, 124, 22, { x: [-5.4, 6], y: [-3.6, 4.4], tx: [-5, 5], ty: [-3, 4] });
      const { P } = pl, A = P(-4, -2), B = P(0, 0), C = P(4, s.cy);
      const ok = Math.abs(s.cy - 2) < 0.02;
      let g = pl.axes() + seg(A, B, 'ga-ln ga-k2') + seg(B, C, ok ? 'ga-ln ga-k2' : 'ga-ln ga-k1');
      g += dot(A) + dot(B) + ring(C) + label({ x: A.x - 6, y: A.y + 13 }, 'A') + label({ x: B.x + 4, y: B.y + 13 }, 'B') + label({ x: C.x + 12, y: C.y - 8 }, 'C');
      return g + say(`m(AB) = 0.50   m(BC) = ${num(s.cy / 4, 2)}`, 150, 222);
    },
  };

  // ---------- parabola: roots, axis of symmetry, vertex ----------
  S['parabola-vertex'] = {
    title: 'The turning point of a parabola',
    view: V, dur: 12000,
    alt: 'The parabola y = x² − 2x − 3 cuts the x-axis at −1 and 3. Its axis of symmetry x = 1 is halfway between them, and the turning point (1 ; −4) is a minimum. When a becomes negative the parabola opens down and (1 ; 4) is a maximum.',
    steps: [
      { t: 0, text: 'y = x² − 2x − 3 is a parabola. It cuts the x-axis at x = −1 and x = 3.' },
      { t: 0.25, text: 'A parabola is symmetric. Its axis of symmetry is halfway between the roots: x = (−1 + 3)/2 = 1, the same as −b/(2a) = 2/2.' },
      { t: 0.55, text: 'The turning point lies on that axis: y = 1 − 2 − 3 = −4. With a positive, it is a minimum, (1 ; −4).' },
      { t: 0.76, text: 'With a negative, y = −x² + 2x + 3 opens down, and the turning point (1 ; 4) is a maximum.' },
    ],
    state(t) { return { t, draw: phase(t, 0, 0.18), d: sample([[0, 0], [0.3, 0], [0.4, 2.2], [0.5, 1], [1, 1]], t), a: sample([[0, 1], [0.78, 1], [0.92, -1], [1, -1]], t), v: phase(t, 0.55, 0.62) }; },
    draw(s) {
      const pl = plane(120, 120, 19, { x: [-3.4, 7.4], y: [-4.8, 4.8], tx: [-3, 7], ty: [-4, 4] });
      const { P } = pl, fy = x => s.a * (x * x - 2 * x - 3);
      let g = pl.axes();
      g += curve(pl, fy, -2.6, -2.6 + 7.2 * s.draw, -4.8, 4.8);
      if (s.t >= 0.25) {
        g += seg(P(1, -4.8), P(1, 4.8), 'ga-ln ga-dash ga-k3') + label(P(2.3, 4.4), 'x = 1');
        if (s.d > 0.05 && s.t < 0.55) g += ring(P(1 - s.d, fy(1 - s.d)), 3, 'ga-dot ga-c1') + ring(P(1 + s.d, fy(1 + s.d)), 3, 'ga-dot ga-c1');
      }
      if (s.draw > 0.98) g += dot(P(-1, 0)) + dot(P(3, 0)) + label(P(-1.6, 0.6), '−1') + label(P(3.5, 0.6), '3');
      if (s.v > 0.01) {
        const V0 = P(1, -4 * s.a);
        g += ring(V0) + label({ x: V0.x + 36, y: V0.y + (s.a > 0 ? -2 : 4) }, s.a > 0.95 ? '(1 ; −4)' : s.a < -0.95 ? '(1 ; 4)' : '');
      }
      const r = s.t >= 0.76 ? 'a < 0: maximum (1 ; 4)' : s.t >= 0.55 ? 'a > 0: minimum (1 ; −4)' : s.t >= 0.25 ? 'x = −b/(2a) = 2/2 = 1' : 'y = x² − 2x − 3';
      return g + say(r, 150, 228);
    },
  };

  // ---------- zero product: roots are where a factor is 0 ----------
  S['zero-product'] = {
    title: 'A product is zero when a factor is zero',
    view: V, dur: 12000,
    alt: 'A point moves along y = (x + 1)(x − 3). The two factors are shown at each x. The product is 0 only at x = −1 and x = 3, where the graph cuts the x-axis.',
    steps: [
      { t: 0, text: 'Follow a point along y = (x + 1)(x − 3) and watch the two factors.' },
      { t: 0.3, text: 'At x = −1 the factor x + 1 is 0, so the whole product is 0: the graph cuts the x-axis.' },
      { t: 0.5, text: 'In between, neither factor is 0, so the product is not 0.' },
      { t: 0.85, text: 'At x = 3 the factor x − 3 is 0. So (x + 1)(x − 3) = 0 gives x = −1 or x = 3.' },
    ],
    state(t) { return { t, x: sample([[0, -2.4], [0.08, -2.4], [0.3, -1], [0.44, -1], [0.62, 1], [0.7, 1], [0.85, 3], [1, 3]], t) }; },
    draw(s) {
      const pl = plane(120, 120, 21, { x: [-3.2, 7.4], y: [-4.6, 4.4], tx: [-3, 7], ty: [-4, 4] });
      const { P } = pl, fy = x => (x + 1) * (x - 3);
      let g = pl.axes() + curve(pl, fy, -3.2, 7.4, -4.6, 4.4);
      if (s.t >= 0.3) g += ring(P(-1, 0), 3.4, 'ga-dot ga-c3') + label(P(-1.6, -0.7), '−1');
      if (s.t >= 0.85) g += ring(P(3, 0), 3.4, 'ga-dot ga-c3') + label(P(3.6, -0.7), '3');
      const X = P(s.x, fy(s.x));
      g += seg(P(s.x, 0), X, 'ga-ln ga-dash') + ring(X, 3.6, 'ga-dot ga-c1');
      const a = s.x + 1, b = s.x - 3;
      return g + say(`(${num(a, 1)})(${num(b, 1)}) = ${num(a * b, 2)}`, 150, 222);
    },
  };

  // ---------- the discriminant ----------
  S['discriminant'] = {
    title: 'The discriminant counts the roots',
    view: V, dur: 12000,
    alt: 'The parabola y = x² − 2x + c moves up as c grows. With c = −3 the discriminant is 16 and there are two roots; with c = 1 it is 0 and there is one; with c = 3 it is −8 and there are none.',
    steps: [
      { t: 0, text: 'For y = x² − 2x + c, Δ = b² − 4ac = 4 − 4c. With c = −3, Δ = 16 is positive: two real, unequal roots.' },
      { t: 0.15, text: 'Raise the graph by increasing c. Δ shrinks as the two roots close in.' },
      { t: 0.4, text: 'At c = 1, Δ = 0: the graph touches the x-axis once. One real, equal root.' },
      { t: 0.6, text: 'Above that, Δ is negative: the graph misses the x-axis, so there are no real roots.' },
    ],
    state(t) { return { t, c: sample([[0, -3], [0.15, -3], [0.4, 1], [0.58, 1], [0.82, 3], [1, 3]], t) }; },
    draw(s) {
      const pl = plane(150, 120, 19, { x: [-3.8, 5.6], y: [-4.6, 4.6], tx: [-3, 5], ty: [-4, 4] });
      const { P } = pl, c = s.c, fy = x => x * x - 2 * x + c, D = 4 - 4 * c;
      let g = pl.axes() + curve(pl, fy, -3.8, 5.6, -4.6, 4.6);
      if (D > 0.05) { const r = Math.sqrt(D) / 2; g += ring(P(1 - r, 0), 3.4, 'ga-dot ga-c3') + ring(P(1 + r, 0), 3.4, 'ga-dot ga-c3'); }
      else if (D > -0.05) g += ring(P(1, 0), 3.8, 'ga-dot ga-c1');
      const kind = D > 0.05 ? 'two roots' : D > -0.05 ? 'one root' : 'no real roots';
      return g + say(`c = ${num(c, 1)}:  Δ = ${num(D, 1)}, ${kind}`, 150, 224);
    },
  };

  // ---------- completing the square ----------
  S['complete-square'] = {
    title: 'Completing the square',
    view: '20 0 260 240', dur: 11000,
    alt: 'A square of area x² and a rectangle of area 6x. The rectangle is cut into two strips of 3x, placed on two sides of the square. The missing corner is a 3 by 3 square of area 9, so x² + 6x + 9 = (x + 3)².',
    steps: [
      { t: 0, text: 'Picture x² + 6x as a square x by x and a rectangle 6 by x.' },
      { t: 0.18, text: 'Cut the rectangle in half: two strips, each 3 by x. Half of b = 6 is 3.' },
      { t: 0.36, text: 'Move one strip under the square. The shape is almost a bigger square, x + 3 on each side.' },
      { t: 0.66, text: 'Only a 3 by 3 corner is missing. Add (b/2)² = 9 to fill it.' },
      { t: 0.86, text: 'x² + 6x + 9 = (x + 3)², so x² + 6x = (x + 3)² − 9.' },
    ],
    state(t) { return { t, split: phase(t, 0.18, 0.32), move: phase(t, 0.38, 0.62), fill: phase(t, 0.68, 0.82) }; },
    draw(s) {
      const X = 96, T = 36, ox = 82, oy = 40;
      let g = rect(ox, oy, X, X, 'ga-w ga-c2') + `<rect class="ga-mk" x="${ox}" y="${oy}" width="${X}" height="${X}"/>` + label({ x: ox + X / 2, y: oy + X / 2 }, 'x²', 'ga-big');
      const gap = 6 * s.split * (1 - s.move);
      const strip = `<rect class="ga-w ga-c1" x="${ox + X}" y="${oy}" width="${T}" height="${X}"/><rect class="ga-mk" x="${ox + X}" y="${oy}" width="${T}" height="${X}"/>`;
      g += strip + label({ x: ox + X + T / 2, y: oy + X / 2 }, s.split > 0.5 ? '3x' : '');
      // The second strip: beside the first, then turned under the square.
      const c0 = { x: ox + X + T + gap + T / 2, y: oy + X / 2 }, c1 = { x: ox + X / 2, y: oy + X + T / 2 };
      const cx = lerp(c0.x, c1.x, s.move), cy = lerp(c0.y, c1.y, s.move), ang = 90 * s.move;
      g += `<g transform="translate(${f(cx - c0.x)} ${f(cy - c0.y)}) rotate(${f(ang)} ${f(c0.x)} ${f(c0.y)})"><rect class="ga-w ga-c1" x="${f(c0.x - T / 2)}" y="${oy}" width="${T}" height="${X}"/><rect class="ga-mk" x="${f(c0.x - T / 2)}" y="${oy}" width="${T}" height="${X}"/></g>`;
      g += label({ x: cx, y: cy }, s.split > 0.5 ? '3x' : '6x');
      if (s.move > 0.98) {
        g += s.fill > 0.01 ? fade(s.fill, rect(ox + X, oy + X, T, T, 'ga-w ga-c3')) : '';
        g += `<rect class="ga-mk" stroke-dasharray="4 3" x="${ox + X}" y="${oy + X}" width="${T}" height="${T}"/>`;
        if (s.fill > 0.5) g += label({ x: ox + X + T / 2, y: oy + X + T / 2 }, '9');
      }
      g += label({ x: ox + X / 2, y: oy - 9 }, 'x') + label({ x: ox - 9, y: oy + X / 2 }, 'x');
      g += label({ x: ox + X + T / 2, y: oy - 9 }, s.split > 0.5 ? '3' : '');
      if (s.split < 0.5) g += label({ x: ox + X + T, y: oy - 9 }, '6');
      if (s.move > 0.98) g += label({ x: ox - 9, y: oy + X + T / 2 }, '3');
      const r = s.t >= 0.86 ? 'x² + 6x + 9 = (x + 3)²' : s.t >= 0.66 ? 'add (6/2)² = 9' : s.t >= 0.18 ? 'x² + 3x + 3x' : 'x² + 6x';
      return g + say(r, 150, 226);
    },
  };

  // ---------- area model for multiplying and factorising ----------
  S['area-model'] = {
    title: 'Multiplying brackets as an area',
    view: '10 0 280 240', dur: 10000,
    alt: 'A rectangle x + 3 wide and x + 2 tall is split into four parts: x², 3x, 2x and 6. Together they make x² + 5x + 6. Factorising reads the same picture backwards.',
    steps: [
      { t: 0, text: '(x + 3)(x + 2) is the area of a rectangle x + 3 wide and x + 2 tall.' },
      { t: 0.12, text: 'Every term of one bracket multiplies every term of the other: x × x = x², 3 × x = 3x, x × 2 = 2x and 3 × 2 = 6.' },
      { t: 0.7, text: 'Collect like terms: 3x + 2x = 5x. So (x + 3)(x + 2) = x² + 5x + 6.' },
      { t: 0.86, text: 'Factorising reads the picture backwards: find two numbers that multiply to 6 and add to 5. They are 3 and 2.' },
    ],
    state(t) { return { t, c: [phase(t, 0.12, 0.2), phase(t, 0.26, 0.34), phase(t, 0.4, 0.48), phase(t, 0.54, 0.62)], sum: phase(t, 0.7, 0.78) }; },
    draw(s) {
      const X = 104, A = 42, B = 28, ox = 64, oy = 30;
      const cells = [[ox, oy, X, X, 'x²', 2], [ox + X, oy, A, X, '3x', 1], [ox, oy + X, X, B, '2x', 1], [ox + X, oy + X, A, B, '6', 3]];
      let g = '';
      cells.forEach(([x, y, w, h, t, c], i) => {
        g += `<rect class="ga-mk" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
        if (s.c[i] > 0.01) g += fade(s.c[i], rect(x, y, w, h, `ga-w ga-c${c}`) + label({ x: x + w / 2, y: y + h / 2 }, t, i ? 'ga-t' : 'ga-big'));
      });
      if (s.sum > 0.01) g += fade(s.sum, `<rect class="ga-mk" stroke-width="2.6" x="${ox + X}" y="${oy}" width="${A}" height="${X}" style="stroke:var(--ga1)"/><rect class="ga-mk" stroke-width="2.6" x="${ox}" y="${oy + X}" width="${X}" height="${B}" style="stroke:var(--ga1)"/>`);
      g += label({ x: ox + X / 2, y: oy - 10 }, 'x') + label({ x: ox + X + A / 2, y: oy - 10 }, '3') + label({ x: ox - 10, y: oy + X / 2 }, 'x') + label({ x: ox - 10, y: oy + X + B / 2 }, '2');
      const r = s.t >= 0.86 ? '3 × 2 = 6 and 3 + 2 = 5' : s.t >= 0.7 ? '(x + 3)(x + 2) = x² + 5x + 6' : '(x + 3)(x + 2)';
      return g + say(r, 150, 210);
    },
  };

  // ---------- two graphs meet: the solution of a system ----------
  function meetScene(o) {
    return {
      title: o.title, view: V, dur: 10000, alt: o.alt, steps: o.steps,
      state(t) { return { t, a: phase(t, 0, 0.2), b: phase(t, 0.22, 0.42), m: phase(t, 0.48, 0.6) }; },
      draw(s) {
        const pl = plane(o.O[0], o.O[1], o.U, o.box);
        const { P } = pl, X = o.box.x, Y = o.box.y;
        let g = pl.axes();
        g += curve(pl, o.f, X[0], lerp(X[0], X[1], s.a), Y[0], Y[1], 'ga-ln ga-k2') + curve(pl, o.g, X[0], lerp(X[0], X[1], s.b), Y[0], Y[1], 'ga-ln ga-k1');
        if (s.a > 0.98) g += label(P(...o.fl[0]), o.fl[1]);
        if (s.b > 0.98) g += label(P(...o.gl[0]), o.gl[1]);
        if (s.m > 0.01) for (const [x, y] of o.pts) g += fade(s.m, ring(P(x, y), 3.8, 'ga-dot ga-c4') + label(P(x + o.pl[0], y + o.pl[1]), coord(x, y)));
        return g + say(s.t >= 0.48 ? o.end : o.start, 150, 226);
      },
    };
  }
  S['systems-meet'] = meetScene({
    title: 'A system of equations is where two lines meet',
    alt: 'The lines y = 2x − 1 and y = −x + 5 are drawn. They cross at (2 ; 3), the one pair that satisfies both equations.',
    steps: [
      { t: 0, text: 'Every point on y = 2x − 1 satisfies the first equation.' },
      { t: 0.22, text: 'Every point on y = −x + 5 satisfies the second.' },
      { t: 0.48, text: 'Only the crossing point (2 ; 3) is on both lines, so x = 2, y = 3 solves both equations. Check it in each.' },
    ],
    O: [120, 140], U: 20, box: { x: [-3.6, 7.6], y: [-3.2, 6.4], tx: [-3, 7], ty: [-3, 6] },
    f: x => 2 * x - 1, g: x => -x + 5, fl: [[3.9, 5.6], 'y = 2x − 1'], gl: [[5.8, -1.8], 'y = −x + 5'], pts: [[2, 3]], pl: [1.6, 0.3],
    start: '2x − 1 = −x + 5', end: 'x = 2, y = 3',
  });
  S['line-parabola'] = meetScene({
    title: 'A line and a parabola meet twice',
    alt: 'The parabola y = x² − 1 and the line y = x + 1 cross at (−1 ; 0) and (2 ; 3). These are the two solutions of the system.',
    steps: [
      { t: 0, text: 'The quadratic y = x² − 1 is a parabola.' },
      { t: 0.22, text: 'The linear equation y = x + 1 is a line.' },
      { t: 0.48, text: 'The solutions are where they cross. Substitute: x² − 1 = x + 1, so x² − x − 2 = 0, x = −1 or x = 2. Pair each x with its y.' },
    ],
    O: [140, 150], U: 24, box: { x: [-3.4, 4.6], y: [-1.8, 4.6], tx: [-3, 4], ty: [-1, 4] },
    f: x => x * x - 1, g: x => x + 1, fl: [[-2.9, 3.4], 'y = x² − 1'], gl: [[3.6, 3.2], 'y = x + 1'], pts: [[-1, 0], [2, 3]], pl: [-1.4, 0.6],
    start: 'x² − 1 = x + 1', end: 'x = −1 or x = 2',
  });

  // ---------- sign of a quadratic: polynomial inequalities ----------
  S['sign-chart'] = {
    title: 'Where a quadratic is negative',
    view: V, dur: 10000,
    alt: 'The parabola y = (x + 1)(x − 3). The part below the x-axis, between −1 and 3, is highlighted: there the expression is negative. Outside the roots it is positive.',
    steps: [
      { t: 0, text: 'To solve (x + 1)(x − 3) < 0, draw y = (x + 1)(x − 3). Its roots −1 and 3 split the x-axis into three parts.' },
      { t: 0.3, text: 'Between the roots the graph is below the x-axis: the expression is negative there.' },
      { t: 0.6, text: 'Outside the roots it is above: positive.' },
      { t: 0.8, text: 'So (x + 1)(x − 3) < 0 for −1 < x < 3. The roots are not included because the inequality is strict.' },
    ],
    state(t) { return { t, neg: phase(t, 0.3, 0.45), pos: phase(t, 0.6, 0.72) }; },
    draw(s) {
      const pl = plane(120, 120, 21, { x: [-3.2, 7.4], y: [-4.6, 4.4], tx: [-3, 7], ty: [-4, 4] });
      const { P } = pl, fy = x => (x + 1) * (x - 3);
      let g = pl.axes() + curve(pl, fy, -3.2, 7.4, -4.6, 4.4, 'ga-ln');
      if (s.neg > 0.01) g += fade(s.neg, curve(pl, fy, -1, 3, -4.6, 4.4, 'ga-ln ga-k2') + seg(P(-1, 0), P(3, 0), 'ga-ln ga-k2') + label(P(1, 0.6), '−'));
      if (s.pos > 0.01) g += fade(s.pos, curve(pl, fy, -3.2, -1, -4.6, 4.4, 'ga-ln ga-k1') + curve(pl, fy, 3, 7.4, -4.6, 4.4, 'ga-ln ga-k1') + label(P(-2.2, 0.6), '+') + label(P(4.4, 0.6), '+'));
      g += hollow(P(-1, 0)) + hollow(P(3, 0)) + label(P(-1.5, -0.7), '−1') + label(P(3.5, -0.7), '3');
      return g + say(s.t >= 0.8 ? '(x + 1)(x − 3) < 0  ⇔  −1 < x < 3' : '(x + 1)(x − 3) < 0 ?', 150, 222);
    },
  };

  // ---------- f(x) > g(x) read off a graph ----------
  S['graph-above'] = {
    title: 'Reading f(x) > g(x) from a graph',
    view: V, dur: 10000,
    alt: 'The parabola f(x) = −x² + 4 and the line g(x) = x + 2 meet at x = −2 and x = 1. Between them the parabola is above the line, so f(x) > g(x) for −2 < x < 1.',
    steps: [
      { t: 0, text: 'f(x) > g(x) asks: where is the graph of f above the graph of g?' },
      { t: 0.3, text: 'Find where they meet: −x² + 4 = x + 2 gives x = −2 and x = 1. These are the boundaries.' },
      { t: 0.55, text: 'Between the meeting points the parabola is above the line.' },
      { t: 0.8, text: 'So f(x) > g(x) for −2 < x < 1. Use ≤ or ≥ only when equality is allowed.' },
    ],
    state(t) { return { t, m: phase(t, 0.3, 0.42), band: phase(t, 0.55, 0.7) }; },
    draw(s) {
      const pl = plane(150, 124, 22, { x: [-5, 5], y: [-3.8, 4.6], tx: [-4, 4], ty: [-3, 4] });
      const { P } = pl, fx = x => -x * x + 4, gx = x => x + 2;
      let g = pl.axes();
      if (s.band > 0.01) {
        let d = '';
        for (let i = 0; i <= 30; i++) { const x = -2 + 3 * i / 30, p = P(x, fx(x)); d += (i ? 'L' : 'M') + f(p.x) + ',' + f(p.y); }
        const q1 = P(1, gx(1)), q2 = P(-2, gx(-2));
        g += fade(s.band, `<path class="ga-w ga-c2" d="${d} L${f(q1.x)},${f(q1.y)} L${f(q2.x)},${f(q2.y)} Z"/>` + seg(P(-2, 0), P(1, 0), 'ga-ln ga-k2'));
      }
      g += curve(pl, fx, -5, 5, -3.8, 4.6, 'ga-ln ga-k2') + curve(pl, gx, -5, 5, -3.8, 4.6, 'ga-ln ga-k1');
      g += label(P(-3.4, -2.6), 'f') + label(P(3.4, 4.2), 'g');
      if (s.m > 0.01) g += fade(s.m, ring(P(-2, 0), 3.4, 'ga-dot ga-c4') + ring(P(1, 3), 3.4, 'ga-dot ga-c4') + seg(P(1, 3), P(1, 0), 'ga-ln ga-dash') + label(P(-2.3, -0.7), '−2') + label(P(1.3, -0.7), '1'));
      return g + say(s.t >= 0.8 ? 'f(x) > g(x) for −2 < x < 1' : s.t >= 0.3 ? '−x² + 4 = x + 2: x = −2 or 1' : 'f(x) > g(x) ?', 150, 222);
    },
  };

  // ---------- multiplying an inequality by a negative flips it ----------
  S['ineq-flip'] = {
    title: 'Multiplying by a negative flips the inequality',
    view: '0 40 300 160', dur: 9000,
    alt: 'On a number line, 2 is left of 5, so 2 is less than 5. Multiplying both by −1 mirrors them in 0: −2 is now right of −5, so −2 is greater than −5. The order has flipped.',
    steps: [
      { t: 0, text: 'On a number line, 2 is to the left of 5, so 2 is less than 5.' },
      { t: 0.2, text: 'Multiply both by −1. Each number is mirrored in 0.' },
      { t: 0.6, text: 'Now −2 is to the right of −5, so −2 is greater than −5. Multiplying or dividing by a negative flips the sign.' },
    ],
    state(t) { return { t, k: phase(t, 0.2, 0.55) }; },
    draw(s) {
      const y = 110, X = v => 150 + v * 21, k = s.k;
      let g = seg({ x: 18, y }, { x: 282, y }, 'ga-ln');
      for (let v = -6; v <= 6; v++) g += seg({ x: X(v), y: y - 4 }, { x: X(v), y: y + 4 }, 'ga-mk') + (v % 2 === 0 || Math.abs(v) === 5 ? label({ x: X(v), y: y + 15 }, num(v)) : '');
      const a = lerp(2, -2, k), b = lerp(5, -5, k), arcY = y - 24 * Math.sin(Math.PI * k);
      g += ring({ x: X(a), y: k > 0 && k < 1 ? y - 30 * Math.sin(Math.PI * k) * 0.5 : y }, 5, 'ga-dot ga-c1') + ring({ x: X(b), y: k > 0 && k < 1 ? arcY : y }, 5, 'ga-dot ga-c2');
      g += label({ x: X(a), y: y - 18 }, num(a, k > 0.02 && k < 0.98 ? 1 : 0)) + label({ x: X(b), y: y - 36 }, num(b, k > 0.02 && k < 0.98 ? 1 : 0));
      return g + say(s.t >= 0.6 ? '−2 > −5: the sign flipped' : s.t >= 0.2 ? '× (−1)' : '2 < 5', 150, 166);
    },
  };

  // ---------- hyperbola y = a/(x + p) + q ----------
  S['hyperbola-shift'] = {
    title: 'Shifting a hyperbola',
    view: V, dur: 11000,
    alt: 'The hyperbola y = 2/x with the axes as asymptotes. It moves 1 right and 1 up to become y = 2/(x − 1) + 1, carrying its asymptotes x = 1 and y = 1 with it. The axes of symmetry y = x and y = −x + 2 pass through where the asymptotes cross.',
    steps: [
      { t: 0, text: 'y = 2/x has two branches. Its asymptotes are the axes, x = 0 and y = 0.' },
      { t: 0.18, text: 'p = −1: y = 2/(x − 1) moves the graph 1 right. The vertical asymptote moves with it to x = 1.' },
      { t: 0.42, text: 'q = 1: adding 1 moves it up. The horizontal asymptote is now y = 1.' },
      { t: 0.68, text: 'The axes of symmetry cross where the asymptotes cross, at slopes 1 and −1: y = x and y = −x + 2.' },
    ],
    state(t) { return { t, p: sample([[0, 0], [0.18, 0], [0.36, -1], [1, -1]], t), q: sample([[0, 0], [0.42, 0], [0.58, 1], [1, 1]], t), sym: phase(t, 0.68, 0.8) }; },
    draw(s) {
      const pl = plane(140, 128, 22, { x: [-4.6, 6.4], y: [-3.6, 4.4], tx: [-4, 6], ty: [-3, 4] });
      const { P } = pl, h = -s.p, k = s.q, fy = x => 2 / (x - h) + k;
      let g = pl.axes();
      g += seg(P(h, -3.6), P(h, 4.4), 'ga-ln ga-dash ga-k3') + seg(P(-4.6, k), P(6.4, k), 'ga-ln ga-dash ga-k3');
      g += curve(pl, fy, h + 0.02, 6.4, -3.6, 4.4, 'ga-ln ga-k2', 160) + curve(pl, fy, -4.6, h - 0.02, -3.6, 4.4, 'ga-ln ga-k2', 160);
      if (s.t >= 0.18) g += label(P(h + 0.9, 4.0), `x = ${num(h, h % 1 ? 1 : 0)}`);
      if (s.t >= 0.42) g += label(P(5.3, k + 0.5), `y = ${num(k, k % 1 ? 1 : 0)}`);
      if (s.sym > 0.01) g += fade(s.sym, curve(pl, x => x - h + k, -4.6, 6.4, -3.6, 4.4, 'ga-ln ga-dash ga-k4', 2) + curve(pl, x => -(x - h) + k, -4.6, 6.4, -3.6, 4.4, 'ga-ln ga-dash ga-k4', 2));
      const r = s.t >= 0.68 ? 'y = x  and  y = −x + 2' : s.t >= 0.42 ? 'y = 2/(x − 1) + 1' : s.t >= 0.18 ? 'y = 2/(x − 1)' : 'y = 2/x';
      return g + say(r, 150, 228);
    },
  };

  // ---------- exponential graph: the asymptote moves with q ----------
  S['exp-shift'] = {
    title: 'Shifting an exponential graph',
    view: V, dur: 10000,
    alt: 'The graph y = 2ˣ with asymptote y = 0 moves down 2, so its asymptote becomes y = −2, then left 1 to give y = 2ˣ⁺¹ − 2, which passes through (0 ; 0).',
    steps: [
      { t: 0, text: 'y = 2ˣ passes through (0 ; 1), increases, and has the x-axis, y = 0, as its asymptote.' },
      { t: 0.2, text: 'q = −2 moves the graph down 2, and the asymptote with it: y = −2.' },
      { t: 0.5, text: 'p = 1 in 2ˣ⁺¹ moves the graph 1 left. The asymptote stays at y = q.' },
      { t: 0.8, text: 'y = 2ˣ⁺¹ − 2: asymptote y = −2, y-intercept 2¹ − 2 = 0.' },
    ],
    state(t) { return { t, q: sample([[0, 0], [0.2, 0], [0.4, -2], [1, -2]], t), p: sample([[0, 0], [0.5, 0], [0.7, 1], [1, 1]], t) }; },
    draw(s) {
      const pl = plane(150, 112, 22, { x: [-5.4, 4.6], y: [-3.6, 4.4], tx: [-5, 4], ty: [-3, 4] });
      const { P } = pl, fy = x => Math.pow(2, x + s.p) + s.q;
      let g = pl.axes() + seg(P(-5.4, s.q), P(4.6, s.q), 'ga-ln ga-dash ga-k3') + curve(pl, fy, -5.4, 4.6, -3.6, 4.4, 'ga-ln ga-k2', 120);
      const yi = fy(0);
      g += ring(P(0, yi), 3.2, 'ga-dot ga-c1') + label(P(1.6, yi + 0.4), coord(0, yi, Number.isInteger(Math.round(yi * 10) / 10) ? 0 : 1));
      g += label(P(-4.2, s.q + 0.45), `y = ${num(s.q, s.q % 1 ? 1 : 0)}`);
      const r = s.t >= 0.5 ? 'y = 2ˣ⁺¹ − 2' : s.t >= 0.2 ? 'y = 2ˣ − 2' : 'y = 2ˣ';
      return g + say(r, 150, 222);
    },
  };

  // ---------- log as the mirror image of an exponential ----------
  S['log-mirror'] = {
    title: 'The inverse is the mirror image in y = x',
    view: V, dur: 11000,
    alt: 'The graph y = 2ˣ is reflected in the line y = x. Each point swaps its coordinates: (0 ; 1) goes to (1 ; 0) and (1 ; 2) to (2 ; 1). The image is y = log₂ x, with asymptote x = 0.',
    steps: [
      { t: 0, text: 'Start with y = 2ˣ. It passes through (0 ; 1) and (1 ; 2).' },
      { t: 0.2, text: 'To find the inverse, swap x and y. On the graph that is a reflection in the line y = x.' },
      { t: 0.5, text: 'Every point swaps: (0 ; 1) goes to (1 ; 0) and (1 ; 2) to (2 ; 1). The asymptote y = 0 becomes x = 0.' },
      { t: 0.8, text: 'x = 2ʸ written as y = … is y = log₂ x, the inverse of y = 2ˣ.' },
    ],
    state(t) { return { t, k: phase(t, 0.3, 0.7) }; },
    draw(s) {
      const pl = plane(122, 140, 24, { x: [-3.6, 6.4], y: [-3.6, 4.4], tx: [-3, 6], ty: [-3, 4] });
      const { P } = pl, box = [P(-3.6, 0).x, P(6.4, 0).x, P(0, 4.4).y, P(0, -3.6).y];
      const pts = k => { const out = []; for (let i = 0; i <= 120; i++) { const u = -6 + 8.6 * i / 120, a = Math.pow(2, u); out.push(P(lerp(u, a, k), lerp(a, u, k))); } return out; };
      let g = pl.axes() + seg(P(-3.6, -3.6), P(4.4, 4.4), 'ga-ln ga-dash ga-k3') + label(P(3.4, 4.1), 'y = x');
      if (s.k > 0.01) g += `<g opacity=".35">${trace(pts(0), box, 'ga-ln ga-k2')}</g>`;
      g += trace(pts(s.k), box, s.k > 0.98 ? 'ga-ln ga-k4' : 'ga-ln ga-k2');
      for (const [x, y] of [[0, 1], [1, 2]]) {
        const p = P(lerp(x, y, s.k), lerp(y, x, s.k));
        g += ring(p, 3.2, 'ga-dot ga-c1');
        if (s.k < 0.02 || s.k > 0.98) g += label({ x: p.x + (s.k > 0.5 ? 26 : -28), y: p.y + (s.k > 0.5 ? 10 : -4) }, s.k > 0.5 ? coord(y, x) : coord(x, y));
      }
      const r = s.t >= 0.8 ? 'y = log₂ x' : s.t >= 0.2 ? 'swap x and y: x = 2ʸ' : 'y = 2ˣ';
      return g + say(r, 150, 226);
    },
  };

  // ---------- reading a log off the exponential ----------
  S['log-read'] = {
    title: 'A logarithm is an exponent',
    view: V, dur: 9000,
    alt: 'On the graph of y = 2ˣ, start at height 8 on the y-axis, go across to the curve and down to the x-axis at 3. So log₂ 8 = 3, because 2³ = 8.',
    steps: [
      { t: 0, text: 'log₂ 8 asks: 2 to what power gives 8? The graph of y = 2ˣ answers it.' },
      { t: 0.2, text: 'Start at 8 on the y-axis and go across to the curve.' },
      { t: 0.5, text: 'Drop down to the x-axis: the exponent is 3.' },
      { t: 0.75, text: 'So log₂ 8 = 3, because 2³ = 8. In general log_b a = c means bᶜ = a.' },
    ],
    state(t) { return { t, a: phase(t, 0.2, 0.45), b: phase(t, 0.5, 0.7) }; },
    draw(s) {
      const pl = plane(96, 200, 20, { x: [-3.4, 9.2], y: [-0.8, 8.8], tx: [-3, 9], ty: [-0, 8] });
      const { P } = pl;
      let g = pl.axes() + curve(pl, x => Math.pow(2, x), -3.4, 3.15, -0.8, 8.8, 'ga-ln ga-k2', 120) + label(P(4.4, 8.2), 'y = 2ˣ');
      g += label(P(-0.7, 8), '8') + label(P(-0.7, 4), '4') + label(P(-0.7, 2), '2');
      if (s.a > 0.01) g += seg(P(0, 8), P(3 * s.a, 8), 'ga-ln ga-k1') + (s.a > 0.98 ? arrow(P(0, 8), P(3, 8), 0.6) : '');
      if (s.b > 0.01) g += seg(P(3, 8), P(3, 8 - 8 * s.b), 'ga-ln ga-k1') + (s.b > 0.98 ? arrow(P(3, 8), P(3, 0), 0.6) + ring(P(3, 0), 3.6, 'ga-dot ga-c1') + label(P(3, -0.6), '3') : '');
      return g + say(s.t >= 0.75 ? 'log₂ 8 = 3  because  2³ = 8' : 'log₂ 8 = ?', 150, 228);
    },
  };

  // ---------- cubic graph from its factors ----------
  S['cubic-shape'] = {
    title: 'A cubic from its factors',
    view: V, dur: 10000,
    alt: 'The cubic y = (x + 2)(x − 1)(x − 3)/3 cuts the x-axis at −2, 1 and 3 and the y-axis at 2. With a negative leading coefficient the arms swap ends.',
    steps: [
      { t: 0, text: 'y = a(x + 2)(x − 1)(x − 3) is 0 when any factor is 0: it cuts the x-axis at −2, 1 and 3.' },
      { t: 0.3, text: 'The y-intercept is the value at x = 0. Here a = 1/3, so y = (2)(−1)(−3)/3 = 2.' },
      { t: 0.5, text: 'With a positive, the graph starts low on the left and ends high on the right.' },
      { t: 0.7, text: 'With a negative, the arms swap: high on the left, low on the right. The x-intercepts stay put.' },
    ],
    state(t) { return { t, draw: phase(t, 0, 0.25), a: sample([[0, 1], [0.7, 1], [0.86, -1], [1, -1]], t) }; },
    draw(s) {
      const pl = plane(130, 122, 24, { x: [-3.4, 4.6], y: [-3.8, 3.8], tx: [-3, 4], ty: [-3, 3] });
      const { P } = pl, fy = x => s.a * (x + 2) * (x - 1) * (x - 3) / 3;
      let g = pl.axes() + curve(pl, fy, -3.4, lerp(-3.4, 4.6, s.draw), -3.8, 3.8, 'ga-ln ga-k2', 120);
      for (const r of [-2, 1, 3]) g += ring(P(r, 0), 3.2, 'ga-dot ga-c3') + label(P(r + 0.25, s.a > 0 ? -0.6 : 0.6), num(r));
      if (s.t >= 0.3) g += ring(P(0, fy(0)), 3.2, 'ga-dot ga-c1') + label(P(-0.5, fy(0) + 0.1), num(fy(0), Math.abs(fy(0) % 1) > 0.05 ? 1 : 0));
      return g + say(s.t >= 0.7 ? 'a < 0: the arms swap' : s.t >= 0.5 ? 'a > 0: low left, high right' : 'x = −2, 1, 3', 150, 226);
    },
  };

  // ---------- function notation as a machine ----------
  S['func-machine'] = {
    title: 'Function notation: put the input in for x',
    view: '0 30 300 190', dur: 10000,
    alt: 'A machine labelled f(x) = 2x + 1. The input 3 goes in and 7 comes out. Then the input a + 1 goes in, in brackets, and 2a + 3 comes out.',
    steps: [
      { t: 0, text: 'f(x) = 2x + 1 is a rule: whatever goes in for x is doubled, then 1 is added.' },
      { t: 0.08, text: 'f(3): put 3 in place of x. f(3) = 2(3) + 1 = 7.' },
      { t: 0.5, text: 'f(a + 1): put the whole of a + 1 in place of x, in brackets.' },
      { t: 0.75, text: 'f(a + 1) = 2(a + 1) + 1 = 2a + 3. It is not f(a) + 1.' },
    ],
    state(t) { return { t, in1: phase(t, 0.08, 0.24), out1: phase(t, 0.26, 0.42), in2: phase(t, 0.5, 0.64), out2: phase(t, 0.66, 0.8) }; },
    draw(s) {
      const y = 104;
      let g = rect(105, 70, 90, 68, 'ga-w ga-c2') + `<rect class="ga-mk" x="105" y="70" width="90" height="68" rx="8"/>` + label({ x: 150, y: 96 }, 'f(x) = 2x + 1') + label({ x: 150, y: 116 }, 'double, add 1');
      g += arrow({ x: 30, y }, { x: 102, y }, 1) + seg({ x: 30, y }, { x: 102, y }, 'ga-ln') + seg({ x: 198, y }, { x: 270, y }, 'ga-ln') + arrow({ x: 198, y }, { x: 270, y }, 1);
      const chip = (x, s2, c) => rect(x - 26, y - 34, 52, 22, `ga-w ga-c${c}`) + label({ x, y: y - 23 }, s2);
      const second = s.t >= 0.5;
      const inn = second ? s.in2 : s.in1, out = second ? s.out2 : s.out1;
      if (inn < 0.98) g += chip(lerp(44, 150, inn), second ? '(a + 1)' : '3', 1);
      if (out > 0.02) g += chip(lerp(150, 252, out), second ? '2a + 3' : '7', 3);
      const r = s.t >= 0.75 ? 'f(a + 1) = 2(a + 1) + 1 = 2a + 3' : s.t >= 0.5 ? 'f(a + 1) = 2(a + 1) + 1' : s.t >= 0.26 ? 'f(3) = 2(3) + 1 = 7' : 'f(3) = ?';
      return g + say(r, 150, 172);
    },
  };

  // ---------- domain: what x is allowed ----------
  S['domain-holes'] = {
    title: 'The domain: which x-values are allowed',
    view: V, dur: 11000,
    alt: 'First y = √(x + 1): it starts at x = −1, and the allowed x-values, x ≥ −1, are highlighted on the x-axis. Then y = 1/(x − 2): x = 2 is excluded, shown as a gap with a vertical asymptote.',
    steps: [
      { t: 0, text: 'y = √(x + 1) needs x + 1 ≥ 0. The graph starts at x = −1 and the domain is x ≥ −1.' },
      { t: 0.5, text: 'y = 1/(x − 2) cannot divide by 0, so x ≠ 2. The graph breaks at the asymptote x = 2.' },
      { t: 0.8, text: 'Domain: every real x except 2.' },
    ],
    state(t) { return { t, a: 1 - phase(t, 0.42, 0.5), b: phase(t, 0.5, 0.58), sw: phase(t, 0.08, 0.36) }; },
    draw(s) {
      const pl = plane(120, 130, 22, { x: [-3.6, 7.6], y: [-3.6, 4.2], tx: [-3, 7], ty: [-3, 4] });
      const { P } = pl;
      let g = pl.axes();
      g += fade(s.a, curve(pl, x => Math.sqrt(x + 1), -1, lerp(-1, 7.6, s.sw), -3.6, 4.2, 'ga-ln ga-k2', 120) + seg(P(-1, 0), P(lerp(-1, 7.4, s.sw), 0), 'ga-ln ga-k3') + ring(P(-1, 0), 3.6, 'ga-dot ga-c3') + label(P(-1.4, -0.7), '−1'));
      if (s.b > 0.01) g += fade(s.b, seg(P(2, -3.6), P(2, 4.2), 'ga-ln ga-dash ga-k3') + curve(pl, x => 1 / (x - 2), 2.02, 7.6, -3.6, 4.2, 'ga-ln ga-k2', 160) + curve(pl, x => 1 / (x - 2), -3.6, 1.98, -3.6, 4.2, 'ga-ln ga-k2', 160)
        + seg(P(-3.4, 0), P(1.85, 0), 'ga-ln ga-k3') + seg(P(2.15, 0), P(7.4, 0), 'ga-ln ga-k3') + hollow(P(2, 0)) + label(P(2.9, 3.9), 'x = 2'));
      const r = s.t >= 0.5 ? 'x − 2 ≠ 0  ⇒  x ≠ 2' : 'x + 1 ≥ 0  ⇒  x ≥ −1';
      return g + say(r, 150, 226);
    },
  };

  // ---------- integer exponents: count the factors ----------
  S['power-count'] = {
    title: 'Exponent laws by counting factors',
    view: '0 30 300 190', dur: 10000,
    alt: 'a³ × a² is written out as three a’s times two a’s: five a’s in all, so a⁵. Then a⁵ ÷ a² cancels two a’s top and bottom, leaving a³.',
    steps: [
      { t: 0, text: 'An exponent counts factors: a³ = a × a × a.' },
      { t: 0.15, text: 'a³ × a² is three a’s then two more: five a’s. Same base, multiply: add the exponents.' },
      { t: 0.55, text: 'a⁵ ÷ a²: two a’s cancel top and bottom, leaving three. Divide: subtract the exponents.' },
    ],
    state(t) { return { t, join: phase(t, 0.15, 0.35), div: phase(t, 0.55, 0.62), cancel: phase(t, 0.66, 0.8) }; },
    draw(s) {
      const W = 34, x0 = 150 - 2 * W;
      let g = '';
      const tile = (x, y, c, op = 1) => fade(op, rect(x - 14, y - 14, 28, 28, `ga-w ga-c${c}`) + label({ x, y }, 'a', 'ga-pt'));
      if (s.t < 0.55) {
        for (let i = 0; i < 3; i++) g += tile(x0 + i * W - 14 * (1 - s.join), 96, 2);
        for (let i = 0; i < 2; i++) g += tile(x0 + (3 + i) * W + 14 * (1 - s.join), 96, 1);
        g += label({ x: x0 + W - 14 * (1 - s.join), y: 70 }, 'a³') + label({ x: x0 + 3.5 * W + 14 * (1 - s.join), y: 70 }, 'a²');
        return g + say(s.join > 0.98 ? 'a³ × a² = a³⁺² = a⁵' : 'a³ × a²', 150, 172);
      }
      for (let i = 0; i < 5; i++) g += tile(x0 + i * W, 82, i < 2 ? 1 : 2, i < 2 ? 1 - 0.65 * s.cancel : 1);
      for (let i = 0; i < 2; i++) g += tile(x0 + i * W, 130, 1, 1 - 0.65 * s.cancel);
      g += fade(s.div, seg({ x: x0 - 20, y: 106 }, { x: x0 + 4 * W + 20, y: 106 }, 'ga-ln'));
      if (s.cancel > 0.3) for (let i = 0; i < 2; i++) g += seg({ x: x0 + i * W - 12, y: 140 }, { x: x0 + i * W + 12, y: 72 }, 'ga-ln ga-k2');
      return g + say(s.cancel > 0.98 ? 'a⁵ ÷ a² = a⁵⁻² = a³' : 'a⁵ ÷ a²', 150, 172);
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
