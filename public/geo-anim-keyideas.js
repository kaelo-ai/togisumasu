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
  const { phase } = G;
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
  if (typeof module !== 'undefined' && module.exports) module.exports = { SCENE, A, B, C, U, grow };
})(typeof globalThis !== 'undefined' ? globalThis : this);
