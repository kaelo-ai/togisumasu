/* Grade 12 circle-geometry animations, built on geo-anim.js (same scene shape:
   pure state(t, model) + draw(state), tested in Node). Loaded after geo-anim.js.

   'chord-perp': the perpendicular from the centre bisects a chord.
     1. the circle and its centre O draw in;
     2. chord AB draws across;
     3. a perpendicular drops from O and meets AB at M (right-angle square);
     4. radii OA and OB join; △OMA folds over OM and lands on △OMB (RHS), so AM = MB;
     5. the learner drags A or B round the circle: M is always the foot of the
        perpendicular from O, and the right angle and equal halves update live;
     6. Pythagoras in △OMA with live lengths (r = 5): OM² + AM² = r².
   M is computed as the foot of the perpendicular from O, never as the midpoint,
   so AM = MB on screen is the theorem, not an assumption. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  const { clamp, lerp, phase, sample, polar, angleOf, dist, fold3, projectFold } = G;
  const { f, seg, dot, txt, ticks, square, readout, poly } = G.svgKit;

  // ---------- geometry (pure, exported for tests) ----------
  const O = { x: 150, y: 104 }, R = 86, UNIT = 5, K = R / UNIT; // r = 5 units on screen
  const MIN_GAP = 60;                                            // keep A and B at least 60° apart (AM ≥ 2.5)
  const H34 = Math.atan2(4, 3) * 180 / Math.PI;                  // 53.13°: OM = 3, AM = 4
  const A0 = 270 - H34, B0 = 270 + H34;                          // the static lesson figure's 3-4-5 chord
  const norm = d => ((d % 360) + 360) % 360;
  // Snap targets for the gap ∠AOB: the two 3-4-5 chords and the diameter.
  const MAGNETS = [2 * (90 - H34), 2 * H34, 180, 360 - 2 * H34, 360 - 2 * (90 - H34)];

  function chordAt(a1, a2) {
    const A = polar(O, R, a1), B = polar(O, R, a2);
    const L = dist(A, B) || 1, u = { x: (B.x - A.x) / L, y: (B.y - A.y) / L };
    const k = (O.x - A.x) * u.x + (O.y - A.y) * u.y;
    const M = { x: A.x + u.x * k, y: A.y + u.y * k };          // foot of the perpendicular from O
    const om = dist(O, M);
    // n: unit normal from O towards the chord (for a diameter, the side away from... below).
    let n = om > 0.5 ? { x: (M.x - O.x) / om, y: (M.y - O.y) / om } : { x: -u.y, y: u.x };
    if (om <= 0.5 && n.y < 0) n = { x: -n.x, y: -n.y };
    const dot2 = (M.x - O.x) * (B.x - M.x) + (M.y - O.y) * (B.y - M.y);
    const right = om > 0.5 ? Math.acos(clamp(dot2 / (om * (dist(M, B) || 1)), -1, 1)) * 180 / Math.PI : 90;
    return { A, B, M, u, n, om, am: dist(A, M), mb: dist(M, B), right, diameter: om < 0.5 };
  }
  // Gap from A to B going anticlockwise, in [0, 360).
  const gapOf = (a1, a2) => norm(a2 - a1);
  // Keep the gap inside [MIN_GAP, 360 - MIN_GAP] without letting a point jump past
  // the other (stay on the side it came from), then snap to the nice chords.
  function settle(prevGap, gap) {
    if (gap < MIN_GAP || gap > 360 - MIN_GAP) gap = prevGap < 180 ? MIN_GAP : 360 - MIN_GAP;
    for (const m of MAGNETS) if (Math.abs(gap - m) < 1.6) return m;
    return gap;
  }
  // Move one end to angle `a`, keeping the other end fixed.
  function place(which, a, a1, a2) {
    if (which === 'A') { const g = settle(gapOf(a1, a2), gapOf(a, a2)); return { a1: norm(a2 - g), a2 }; }
    const g = settle(gapOf(a1, a2), gapOf(a1, a)); return { a1, a2: norm(a1 + g) };
  }
  const len = px => px / K;
  const one = v => (Math.round(v * 10) / 10).toFixed(1);

  // Timeline marks (fractions of dur), shared by steps, state and tests.
  const T = { chord: 0.16, perp: 0.3, rhs: 0.44, fold: [0.53, 0.6], live: 0.64, pyth: 0.84 };

  const SCENE = {
    title: 'The perpendicular from the centre bisects a chord',
    view: '14 -10 272 250', dur: 19000,
    alt: 'A circle with centre O and a chord AB. A perpendicular from O meets AB at M. Triangle OMA folds over OM onto triangle OMB, so AM equals MB. Drag A or B: the right angle and the equal halves hold for every chord, and OM squared plus AM squared equals the radius squared.',
    steps: [
      { t: 0, text: 'Start with a circle and its centre O.' },
      { t: T.chord, text: 'Join two points A and B on the circle: AB is a chord.' },
      { t: T.perp, text: 'Drop a perpendicular from O to the chord. It meets AB at M, at 90°.' },
      { t: T.rhs, text: 'Join the radii OA and OB. Fold △OMA over OM: it lands exactly on △OMB (RHS), so AM = MB.' },
      { t: T.live, text: 'Your turn: drag A or B. Wherever the chord goes, OM ⊥ AB and AM = MB.' },
      { t: T.pyth, text: 'Radius, half the chord and OM make a right triangle: OM² + AM² = r². Drag to test it.' },
    ],
    model: () => ({ a1: null, a2: null }),
    state(t, m) {
      m = m || {};
      // Beat 5 demo: the chord wanders by itself until the learner takes over.
      const a1 = m.a1 != null ? m.a1 : sample([[0.66, A0], [0.72, 197], [0.78, 236], [0.83, A0]], t);
      const a2 = m.a2 != null ? m.a2 : sample([[0.66, B0], [0.72, 322], [0.78, 352], [0.83, B0]], t);
      const c = chordAt(a1, a2);
      return Object.assign(c, {
        t, a1, a2, user: m.a1 != null,
        o: phase(t, 0.0, 0.04), circ: phase(t, 0.03, 0.14),
        chord: phase(t, 0.17, 0.27),
        guide: phase(t, 0.31, 0.34) * (1 - phase(t, 0.42, 0.45)), perp: phase(t, 0.33, 0.4), sq: phase(t, 0.39, 0.43),
        radii: phase(t, 0.45, 0.51), fill: phase(t, 0.5, 0.53),
        theta: 180 * phase(t, T.fold[0], T.fold[1]), flap: 1 - phase(t, 0.61, 0.64),
        halves: phase(t, 0.58, 0.62), live: t >= T.live - 1e-9,
        pyth: phase(t, T.pyth + 0.01, T.pyth + 0.08),
      });
    },
    // Label anchors, exported so tests can check they stay apart and in view.
    labels(s) {
      const { A, B, M, n } = s, out = { O: { x: O.x - n.x * 15, y: O.y - n.y * 15 } };
      const radial = (P, d) => ({ x: P.x + (P.x - O.x) / R * d, y: P.y + (P.y - O.y) / R * d });
      // Once A and B become draggable their names step out past the handle rings.
      const d = s.live ? 20 : 14;
      if (s.chord > 0) { out.A = radial(A, d); out.B = radial(B, d); }
      // M sits just past the chord, nudged towards B so AM's length label has room.
      if (s.perp > 0.98) out.M = { x: M.x + n.x * 13 + s.u.x * 6, y: M.y + n.y * 13 + s.u.y * 6 };
      if (s.pyth > 0.02) {
        const am = { x: (A.x + M.x) / 2 + n.x * 15 - s.u.x * 3, y: (A.y + M.y) / 2 + n.y * 15 - s.u.y * 3 };
        // OM's length sits on the B side of OM (outside △OMA); OA's outside △OMA too.
        const toB = { x: s.u.x, y: s.u.y };
        const omP = { x: (O.x + M.x) / 2 + toB.x * 15, y: (O.y + M.y) / 2 + toB.y * 15 };
        // Past the equal-radii ticks (which sit at the middle of OA).
        const oaMid = { x: lerp(O.x, A.x, 0.66), y: lerp(O.y, A.y, 0.66) }, L = dist(O, A) || 1;
        let p = { x: -(A.y - O.y) / L, y: (A.x - O.x) / L };
        if ((M.x - oaMid.x) * p.x + (M.y - oaMid.y) * p.y > 0) p = { x: -p.x, y: -p.y };
        out.lenAM = am; out.lenOA = { x: oaMid.x + p.x * 13, y: oaMid.y + p.y * 13 };
        if (!s.diameter) out.lenOM = omP;
      }
      return out;
    },
    draw(s) {
      const { A, B, M, n } = s, Lb = SCENE.labels(s);
      const op = (v, inner) => (v <= 0 ? '' : v >= 1 ? inner : `<g opacity="${f(v * 100) / 100}">${inner}</g>`);
      let g = '';
      // 1. circle draws from the top, clockwise; O fades in first.
      if (s.circ > 0) g += `<circle class="ga-ln ga-circ" cx="${O.x}" cy="${O.y}" r="${R}" pathLength="100" stroke-dasharray="${f(s.circ * 100)} 101" transform="rotate(-90 ${O.x} ${O.y})"/>`;
      // 4. congruent triangles (under the lines).
      if (s.fill > 0) {
        const fadeB = s.pyth > 0 ? 1 - s.pyth : 1;
        g += op(s.fill, `<polygon class="ga-w ga-c2" points="${f(O.x)},${f(O.y)} ${f(M.x)},${f(M.y)} ${f(A.x)},${f(A.y)}"/>`);
        g += op(s.fill * fadeB, `<polygon class="ga-w ga-c3" points="${f(O.x)},${f(O.y)} ${f(M.x)},${f(M.y)} ${f(B.x)},${f(B.y)}"/>`);
      }
      // 2. chord AB draws from A to B.
      if (s.chord > 0) g += seg(A, { x: lerp(A.x, B.x, s.chord), y: lerp(A.y, B.y, s.chord) }, s.live ? 'ga-ln ga-chord' : 'ga-ln');
      // 3. dashed guide along the normal, then the solid perpendicular grows from O.
      if (s.guide > 0 && !s.diameter) g += op(s.guide, seg(O, M, 'ga-ln ga-dash'));
      if (s.perp > 0 && !s.diameter) g += seg(O, { x: lerp(O.x, M.x, s.perp), y: lerp(O.y, M.y, s.perp) }, s.pyth > 0 ? 'ga-ln ga-k1' : 'ga-ln ga-k2');
      if (s.sq > 0) {
        const up = s.diameter ? { x: M.x - n.x * 10, y: M.y - n.y * 10 } : O;
        g += op(s.sq, square(M, up, B, 9));
      }
      // 4. radii, equal (two ticks each).
      if (s.radii > 0) {
        const r1 = { x: lerp(O.x, A.x, s.radii), y: lerp(O.y, A.y, s.radii) }, r2 = { x: lerp(O.x, B.x, s.radii), y: lerp(O.y, B.y, s.radii) };
        // In the Pythagoras beat △OMB steps back so △OMA reads on its own.
        const back = 1 - 0.7 * s.pyth;
        g += seg(O, r1, s.pyth > 0 ? 'ga-ln ga-k1' : 'ga-ln') + op(back, seg(O, r2));
        if (s.radii > 0.99) g += ticks(O, A, 2) + op(back, ticks(O, B, 2));
      }
      // 4. the fold: a copy of △OMA turns over OM in 3D and lands on △OMB.
      if (s.theta > 0 && s.flap > 0 && s.om > 4) {
        const Ap = projectFold(fold3(A, O, M, s.theta), O, M);
        g += op(s.flap, poly([O, M, Ap], 'ga-w ga-c2 ga-flap') + seg(O, Ap, 'ga-ln ga-k2') + seg(M, Ap, 'ga-ln ga-k2'));
      }
      if (s.halves > 0) g += op(s.halves, ticks(A, M, 1)) + op(s.halves * (1 - 0.7 * s.pyth), ticks(M, B, 1));
      if (s.pyth > 0) g += op(s.pyth, seg(A, M, 'ga-ln ga-k1'));
      // Points and names.
      g += op(s.o, dot(O) + txt(Lb.O, 'O', 'ga-pt'));
      if (Lb.A) g += op(Math.min(1, s.chord * 4), dot(A) + txt(Lb.A, 'A', 'ga-pt') + dot(B) + txt(Lb.B, 'B', 'ga-pt'));
      if (Lb.M) g += dot(M) + txt(Lb.M, 'M', 'ga-pt');
      if (Lb.lenAM) {
        g += op(s.pyth, txt(Lb.lenAM, one(len(s.am)), 'ga-t ga-len') + txt(Lb.lenOA, one(UNIT), 'ga-t ga-len') + (Lb.lenOM ? txt(Lb.lenOM, one(len(s.om)), 'ga-t ga-len') : ''));
      }
      g += readout(SCENE.say(s), 150, 228);
      return g;
    },
    // The readout line under the figure for state s.
    say(s) {
      const om = one(len(s.om)), am = one(len(s.am)), mb = one(len(s.mb));
      if (s.t >= T.pyth) {
        const exact = Math.abs(Number(om) ** 2 + Number(am) ** 2 - UNIT * UNIT) < 0.005;
        return s.diameter ? `AB is a diameter: OM = 0, AM = 5 = r` : `OM² + AM² = ${om}² + ${am}² ${exact ? '=' : '≈'} 5²`;
      }
      if (s.live) return s.diameter ? `AB is a diameter: M = O, AM = MB = ${am}` : `∠OMB = ${Math.round(s.right)}° · AM = ${am} · MB = ${mb}`;
      if (s.t >= 0.58) return '△OMA ≡ △OMB (RHS), so AM = MB';
      if (s.t >= T.rhs) return 'OA = OB (radii), OM common, ∠M = 90°';
      if (s.t >= T.perp) return s.perp > 0.98 ? 'OM ⊥ AB at M' : 'From O, straight down to AB…';
      if (s.t >= T.chord) return `Chord AB = ${one(len(dist(s.A, s.B)))} · radius r = 5`;
      return 'Centre O, radius r = 5';
    },
    handles(s) {
      const v = id => (id === 'A' ? s.a1 : s.a2);
      const text = id => `${id} at ${Math.round(norm(v(id)))}°. AM = ${one(len(s.am))}, MB = ${one(len(s.mb))}, angle OMB = ${Math.round(s.right)}°`;
      return ['A', 'B'].map(id => ({ id, x: (id === 'A' ? s.A : s.B).x, y: (id === 'A' ? s.A : s.B).y, on: s.live, value: norm(v(id)),
        label: `Point ${id} on the circle. Drag, or use the arrow keys, to move it.`, text: text(id) }));
    },
    move(id, p, m, s) { return place(id, angleOf(O, p), s.a1, s.a2); },
    nudge(id, d, m, s) { return place(id, (id === 'A' ? s.a1 : s.a2) + d, s.a1, s.a2); },
  };
  G.SCENES['chord-perp'] = SCENE;

  const GeoAnimGr12 = { O, R, UNIT, K, A0, B0, MIN_GAP, MAGNETS, T, chordAt, gapOf, settle, place, len };
  if (typeof module !== 'undefined' && module.exports) module.exports = GeoAnimGr12;
  root.GeoAnimGr12 = GeoAnimGr12;
})(typeof globalThis !== 'undefined' ? globalThis : this);
