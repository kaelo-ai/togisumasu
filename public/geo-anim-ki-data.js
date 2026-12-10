/* Key-idea animations for sequences, finance, probability and statistics (TOG-50).
   Same scene shape as geo-anim.js: pure state(t) + draw(state) -> SVG.
   Loaded after geo-anim-keyideas.js. */
(function (root) {
  'use strict';
  const G = root.GeoAnim || (typeof require === 'function' ? require('./geo-anim.js') : null);
  if (!G.kiKit && typeof require === 'function') require('./geo-anim-keyideas.js');
  const { lerp, phase, sample, clamp } = G;
  const { f, seg, dot, txt, arrow } = G.svgKit;
  const { num, say, label, fade, trace, rect, ring, hollow } = G.kiKit;
  const S = G.SCENES;
  const V = '0 0 300 240';
  const SUB = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const SUP = n => String(n).replace(/-/g, '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const box = (x, y, w, h, cls = 'ga-mk') => `<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`;
  const money = v => 'R' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  // ---------- arithmetic sequence: a constant step ----------
  S['seq-steps'] = {
    title: 'A linear sequence climbs in equal steps',
    view: V, dur: 11000,
    alt: 'Bars for the terms 3, 5, 7, 9, 11, 13, 15 appear one by one, each 2 taller than the last. The term number n gives Tₙ = 3 + (n − 1) × 2.',
    steps: [
      { t: 0, text: 'The first term is a = 3.' },
      { t: 0.1, text: 'Each term adds the same common difference d = 2: 3, 5, 7, 9, …' },
      { t: 0.7, text: 'To reach term n you take n − 1 steps of d from a: Tₙ = a + (n − 1)d. Here T₇ = 3 + 6 × 2 = 15.' },
    ],
    state(t) { return { t, n: t < 0.1 ? 1 : Math.min(7, 2 + Math.floor((t - 0.1) / 0.085)) }; },
    draw(s) {
      const base = 194, k = 9.4, W = 26, X = i => 34 + i * 36;
      let g = seg({ x: 20, y: base }, { x: 284, y: base }, 'ga-ln');
      for (let i = 0; i < s.n; i++) {
        const v = 3 + 2 * i, top = base - v * k;
        g += rect(X(i), top, W, v * k, 'ga-w ga-c2') + box(X(i), top, W, v * k) + label({ x: X(i) + W / 2, y: top - 9 }, String(v)) + label({ x: X(i) + W / 2, y: base + 11 }, 'T' + SUB(i + 1));
        if (i > 0) g += rect(X(i), top, W, 2 * k, 'ga-w ga-c1');
      }
      const n = s.n;
      return g + say(`T${SUB(n)} = 3 + (${n} − 1) × 2 = ${3 + 2 * (n - 1)}`, 150, 228);
    },
  };

  // ---------- quadratic sequence: constant second difference ----------
  S['seq-diffs'] = {
    title: 'A quadratic sequence has a constant second difference',
    view: V, dur: 13000,
    alt: 'The terms 2, 5, 10, 17, 26. Their first differences are 3, 5, 7, 9 and the second differences are all 2. From 2a = 2, 3a + b = 3 and a + b + c = 2 we get Tₙ = n² + 1.',
    steps: [
      { t: 0, text: 'Take the sequence 2; 5; 10; 17; 26.' },
      { t: 0.18, text: 'The first differences, 3; 5; 7; 9, are not constant, so it is not linear.' },
      { t: 0.4, text: 'The second differences are all 2. A constant second difference means Tₙ = an² + bn + c.' },
      { t: 0.62, text: 'Match: 2a = second difference = 2, so a = 1. 3a + b = first first-difference = 3, so b = 0. a + b + c = T₁ = 2, so c = 1.' },
      { t: 0.88, text: 'So Tₙ = n² + 1. Check: T₄ = 16 + 1 = 17.' },
    ],
    state(t) { return { t, r1: phase(t, 0, 0.12), r2: phase(t, 0.18, 0.32), r3: phase(t, 0.4, 0.52) }; },
    draw(s) {
      const T = [2, 5, 10, 17, 26], X = i => 50 + i * 50, Y = [56, 108, 160];
      let g = label({ x: 18, y: Y[0] }, 'Tₙ') + label({ x: 18, y: Y[1] }, '1st') + label({ x: 18, y: Y[2] }, '2nd');
      g += fade(s.r1, T.map((v, i) => label({ x: X(i), y: Y[0] }, String(v), 'ga-big')).join(''));
      if (s.r2 > 0.01) g += fade(s.r2, T.slice(1).map((v, i) => seg({ x: X(i) + 6, y: Y[0] + 12 }, { x: X(i) + 22, y: Y[1] - 12 }, 'ga-mk') + seg({ x: X(i + 1) - 6, y: Y[0] + 12 }, { x: X(i) + 28, y: Y[1] - 12 }, 'ga-mk') + label({ x: X(i) + 25, y: Y[1] }, String(v - T[i]), 'ga-big')).join(''));
      if (s.r3 > 0.01) g += fade(s.r3, [0, 1, 2].map(i => seg({ x: X(i) + 31, y: Y[1] + 12 }, { x: X(i) + 47, y: Y[2] - 12 }, 'ga-mk') + seg({ x: X(i + 1) + 19, y: Y[1] + 12 }, { x: X(i) + 53, y: Y[2] - 12 }, 'ga-mk') + ring({ x: X(i) + 50, y: Y[2] }, 13, 'ga-w ga-c3') + label({ x: X(i) + 50, y: Y[2] }, '2', 'ga-big')).join(''));
      const r = s.t >= 0.88 ? 'Tₙ = n² + 1' : s.t >= 0.79 ? 'a + b + c = 2  ⇒  c = 1' : s.t >= 0.7 ? '3a + b = 3  ⇒  b = 0' : s.t >= 0.62 ? '2a = 2  ⇒  a = 1' : s.t >= 0.4 ? 'constant 2nd difference: quadratic' : s.t >= 0.18 ? 'first differences: 3; 5; 7; 9' : '2; 5; 10; 17; 26';
      return g + say(r, 150, 210);
    },
  };

  // ---------- arithmetic series: pair the terms ----------
  S['gauss-pair'] = {
    title: 'Adding a series by pairing terms',
    view: V, dur: 12000,
    alt: 'The sum 1 + 2 + 3 + 4 + 5 is a staircase of blocks. A second copy, turned upside down, fits on top to make a 5 by 6 rectangle of 30 blocks, so the sum is 15. In general Sₙ = n/2 (a + l).',
    steps: [
      { t: 0, text: 'S = 1 + 2 + 3 + 4 + 5 is a staircase of blocks.' },
      { t: 0.2, text: 'Write the sum again backwards, 5 + 4 + 3 + 2 + 1, and turn that staircase upside down on top.' },
      { t: 0.55, text: 'Every column now holds 6 = first + last. There are 5 columns, so 2S = 5 × 6 = 30.' },
      { t: 0.78, text: 'S = 15. In general Sₙ = n/2 (a + l) = n/2 (2a + (n − 1)d).' },
    ],
    state(t) { return { t, up: phase(t, 0, 0.15), copy: phase(t, 0.2, 0.48) }; },
    draw(s) {
      const B = 24, base = 188, X = i => 88 + i * B;
      let g = seg({ x: 70, y: base }, { x: 230, y: base }, 'ga-ln');
      for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) g += fade(s.up, rect(X(i) + 1, base - (j + 1) * B + 1, B - 2, B - 2, 'ga-w ga-c2') + box(X(i) + 1, base - (j + 1) * B + 1, B - 2, B - 2));
      if (s.copy > 0.01) {
        const dy = -70 * (1 - s.copy);
        for (let i = 0; i < 5; i++) for (let j = i + 1; j <= 5; j++) g += fade(Math.min(1, s.copy * 2), rect(X(i) + 1, base - (j + 1) * B + 1 + dy, B - 2, B - 2, 'ga-w ga-c1') + box(X(i) + 1, base - (j + 1) * B + 1 + dy, B - 2, B - 2));
      }
      if (s.t >= 0.55) g += label({ x: 148, y: base + 12 }, 'n = 5 columns') + label({ x: 252, y: base - 3 * B }, '6 high');
      const r = s.t >= 0.78 ? 'S = 30/2 = 15 = 5/2 (1 + 5)' : s.t >= 0.55 ? '2S = 5 × 6 = 30' : s.t >= 0.2 ? '+ 5 + 4 + 3 + 2 + 1' : 'S = 1 + 2 + 3 + 4 + 5';
      return g + say(r, 150, 222);
    },
  };

  // ---------- geometric sequence: a constant ratio ----------
  S['seq-ratio'] = {
    title: 'A geometric sequence multiplies by the same ratio',
    view: V, dur: 10000,
    alt: 'Bars for 1, 2, 4, 8, 16 appear one by one, each twice the one before. The ratio r = 2, and Tₙ = 1 × 2ⁿ⁻¹.',
    steps: [
      { t: 0, text: 'Start at a = 1.' },
      { t: 0.1, text: 'Each term is the one before times the same ratio r = 2. Check: r = T₂/T₁ = T₃/T₂.' },
      { t: 0.7, text: 'Term n has been multiplied by r n − 1 times: Tₙ = a·rⁿ⁻¹. Here T₅ = 1 × 2⁴ = 16.' },
    ],
    state(t) { return { t, n: t < 0.1 ? 1 : Math.min(5, 2 + Math.floor((t - 0.1) / 0.14)) }; },
    draw(s) {
      const base = 192, k = 9, W = 32, X = i => 42 + i * 48;
      let g = seg({ x: 24, y: base }, { x: 286, y: base }, 'ga-ln');
      for (let i = 0; i < s.n; i++) {
        const v = Math.pow(2, i), top = base - v * k;
        g += rect(X(i), top, W, v * k, 'ga-w ga-c2') + box(X(i), top, W, v * k) + label({ x: X(i) + W / 2, y: top - 9 }, String(v)) + label({ x: X(i) + W / 2, y: base + 11 }, 'T' + SUB(i + 1));
        if (i > 0) g += label({ x: X(i) - 8, y: top - 26 }, '×2');
      }
      return g + say(`T${SUB(s.n)} = 1 × 2${SUP(s.n - 1)} = ${Math.pow(2, s.n - 1)}`, 150, 226);
    },
  };

  // ---------- infinite geometric series: halves fill a square ----------
  S['half-square'] = {
    title: 'An infinite series can have a finite sum',
    view: V, dur: 12000,
    alt: 'A unit square is filled by a half, then a quarter, then an eighth, and so on. The pieces never overflow the square, so 1/2 + 1/4 + 1/8 + … = 1, which is a/(1 − r) with a = 1/2 and r = 1/2.',
    steps: [
      { t: 0, text: 'Start with a square of area 1. Shade a half.' },
      { t: 0.12, text: 'Add a quarter, then an eighth: each piece is half the last, so r = 1/2. What is left keeps halving.' },
      { t: 0.7, text: 'The pieces fill the square but never overflow it: 1/2 + 1/4 + 1/8 + … = 1.' },
      { t: 0.84, text: 'Because −1 < r < 1, S∞ = a/(1 − r) = (1/2)/(1 − 1/2) = 1. If |r| ≥ 1 the sum grows without limit.' },
    ],
    state(t) { return { t, n: t < 0.12 ? 1 : Math.min(9, 2 + Math.floor((t - 0.12) / 0.07)) }; },
    draw(s) {
      const x0 = 66, y0 = 22, Z = 168;
      let g = '', x = x0, y = y0, w = Z, h = Z;
      for (let i = 0; i < s.n; i++) {
        let px, py, pw, ph;
        if (i % 2 === 0) { pw = w / 2; ph = h; px = x; py = y; x += pw; w -= pw; }
        else { pw = w; ph = h / 2; px = x; py = y; y += ph; h -= ph; }
        g += rect(px, py, pw, ph, `ga-w ga-c${i % 2 ? 1 : 2}`) + box(px, py, pw, ph);
        if (i < 4) g += label({ x: px + pw / 2, y: py + ph / 2 }, `1/${Math.pow(2, i + 1)}`);
      }
      g += `<rect class="ga-mk" stroke-width="2.2" x="${x0}" y="${y0}" width="${Z}" height="${Z}"/>`;
      const sum = 1 - Math.pow(2, -s.n);
      return g + say(s.t >= 0.84 ? 'S∞ = a/(1 − r) = 1' : `S${SUB(s.n)} = ${num(sum, 4)}`, 150, 214);
    },
  };

  // ---------- Venn diagram: the addition rule ----------
  S['venn-add'] = {
    title: 'The addition rule in a Venn diagram',
    view: V, dur: 12000,
    alt: 'A Venn diagram of 20 people: 12 in A, 9 in B and 4 in both. Adding 12 and 9 counts the 4 in the middle twice, so n(A or B) = 12 + 9 − 4 = 17 and P(A or B) = 17/20.',
    steps: [
      { t: 0, text: 'Of 20 people, 12 are in A, 9 are in B, and 4 are in both.' },
      { t: 0.15, text: 'Shade A: 12 people.' },
      { t: 0.3, text: 'Shade B: 9 people.' },
      { t: 0.46, text: 'The overlap is shaded twice. 12 + 9 = 21 counts the 4 people in both two times.' },
      { t: 0.66, text: 'Subtract the overlap once: n(A or B) = 12 + 9 − 4 = 17, so P(A or B) = P(A) + P(B) − P(A and B) = 17/20.' },
    ],
    state(t) { return { t, a: phase(t, 0.15, 0.25), b: phase(t, 0.3, 0.4), twice: phase(t, 0.46, 0.56) }; },
    draw(s) {
      const A = { x: 118, y: 108 }, Bc = { x: 182, y: 108 }, R = 62;
      let g = box(18, 30, 264, 160) + label({ x: 30, y: 42 }, 'S');
      if (s.a > 0.01) g += fade(s.a, `<circle class="ga-w ga-c1" cx="${A.x}" cy="${A.y}" r="${R}"/>`);
      if (s.b > 0.01) g += fade(s.b, `<circle class="ga-w ga-c2" cx="${Bc.x}" cy="${Bc.y}" r="${R}"/>`);
      g += `<circle class="ga-ln ga-circ" fill="none" cx="${A.x}" cy="${A.y}" r="${R}"/><circle class="ga-ln ga-circ" fill="none" cx="${Bc.x}" cy="${Bc.y}" r="${R}"/>`;
      if (s.twice > 0.01) g += fade(s.twice, '<path class="ga-arc ga-s4" stroke-width="3" fill="none" d="M150,54.9 A62,62 0 0 1 150,161.1 A62,62 0 0 1 150,54.9 Z"/>');
      g += label({ x: 84, y: 108 }, '8', 'ga-big') + label({ x: 150, y: 108 }, '4', 'ga-big') + label({ x: 216, y: 108 }, '5', 'ga-big') + label({ x: 262, y: 176 }, '3', 'ga-big');
      g += label({ x: 74, y: 52 }, 'A', 'ga-pt') + label({ x: 228, y: 52 }, 'B', 'ga-pt');
      const r = s.t >= 0.66 ? 'P(A ∪ B) = 12/20 + 9/20 − 4/20 = 17/20' : s.t >= 0.46 ? '12 + 9 = 21: the 4 counted twice' : s.t >= 0.3 ? 'n(B) = 9' : s.t >= 0.15 ? 'n(A) = 12' : 'n(S) = 20';
      return g + say(r, 150, 214);
    },
  };

  // ---------- tree diagram without replacement ----------
  const TREE = {
    root: { x: 26, y: 112 },
    l1: [{ x: 104, y: 64, c: 'R', p: '3/5' }, { x: 104, y: 160, c: 'B', p: '2/5' }],
    l2: [[{ x: 196, y: 38, c: 'R', p: '2/4' }, { x: 196, y: 88, c: 'B', p: '2/4' }], [{ x: 196, y: 136, c: 'R', p: '3/4' }, { x: 196, y: 186, c: 'B', p: '1/4' }]],
    out: [['RR', '6/20'], ['RB', '6/20'], ['BR', '6/20'], ['BB', '2/20']],
  };
  S['prob-tree'] = {
    title: 'A tree diagram without replacement',
    view: V, dur: 13000,
    alt: 'A bag has 3 red and 2 blue balls; two are taken without replacement. The tree shows 3/5 and 2/5 for the first draw, then 2/4 and 2/4 after a red, or 3/4 and 1/4 after a blue. Multiply along a path: P(red, red) = 3/5 × 2/4 = 6/20. Add paths: P(one of each) = 6/20 + 6/20 = 12/20.',
    steps: [
      { t: 0, text: 'A bag has 3 red and 2 blue balls. Take one: P(red) = 3/5, P(blue) = 2/5.' },
      { t: 0.15, text: 'Do not put it back. After a red, 4 balls are left and 2 are red: the second probabilities change.' },
      { t: 0.36, text: 'Multiply along a path: P(red then red) = 3/5 × 2/4 = 6/20.' },
      { t: 0.56, text: 'Each path’s probability is the product along it. The four paths add up to 1.' },
      { t: 0.76, text: 'Add the paths you want: P(one of each colour) = P(RB) + P(BR) = 6/20 + 6/20 = 12/20.' },
    ],
    state(t) { return { t, l1: phase(t, 0, 0.12), l2: phase(t, 0.15, 0.3), rr: phase(t, 0.36, 0.44), all: phase(t, 0.56, 0.66), mix: phase(t, 0.76, 0.84) }; },
    draw(s) {
      const { root: R0, l1, l2, out } = TREE;
      let g = dot(R0);
      const hot = (i, j) => (j === undefined ? (s.rr > 0.5 && s.mix < 0.5 && i === 0) || (s.mix > 0.5) : (s.rr > 0.5 && s.mix < 0.5 && i === 0 && j === 0) || (s.mix > 0.5 && i !== j));
      l1.forEach((n, i) => {
        if (s.l1 < 0.01) return;
        const end = { x: lerp(R0.x, n.x, s.l1), y: lerp(R0.y, n.y, s.l1) };
        g += seg(R0, end, hot(i) ? 'ga-ln ga-k1' : 'ga-ln') + label({ x: (R0.x + n.x) / 2 - 2, y: (R0.y + n.y) / 2 + (i ? 12 : -12) }, n.p);
        if (s.l1 > 0.98) g += ring(n, 9, `ga-w ga-c${n.c === 'R' ? 1 : 2}`) + label(n, n.c);
        l2[i].forEach((m, j) => {
          if (s.l2 < 0.01) return;
          const e2 = { x: lerp(n.x + 9, m.x, s.l2), y: lerp(n.y, m.y, s.l2) };
          g += seg({ x: n.x + 9, y: n.y }, e2, hot(i, j) ? 'ga-ln ga-k1' : 'ga-ln') + label({ x: (n.x + m.x) / 2 + 4, y: (n.y + m.y) / 2 + (j ? 10 : -10) }, m.p);
          if (s.l2 > 0.98) g += ring(m, 9, `ga-w ga-c${m.c === 'R' ? 1 : 2}`) + label(m, m.c);
          const k = i * 2 + j, show = k === 0 ? s.rr : s.all;
          if (show > 0.01) g += fade(show, label({ x: 254, y: m.y }, `${out[k][0]}  ${out[k][1]}`));
        });
      });
      const r = s.t >= 0.76 ? 'P(RB) + P(BR) = 12/20 = 3/5' : s.t >= 0.56 ? '6 + 6 + 6 + 2 = 20 twentieths' : s.t >= 0.36 ? 'P(RR) = 3/5 × 2/4 = 6/20' : s.t >= 0.15 ? 'without replacement: 4 left' : '3 red, 2 blue';
      return g + say(r, 150, 222);
    },
  };

  // ---------- counting arrangements: fill the slots ----------
  S['count-slots'] = {
    title: 'Counting arrangements slot by slot',
    view: '0 20 300 200', dur: 11000,
    alt: 'Four letters A, B, C, D fill four slots. The first slot has 4 choices, the next 3, then 2, then 1, so there are 4 × 3 × 2 × 1 = 4! = 24 arrangements.',
    steps: [
      { t: 0, text: 'How many ways can A, B, C and D be arranged in a row? Fill the slots one at a time.' },
      { t: 0.1, text: 'The first slot can take any of the 4 letters. Once one is used, the next slot has 3 choices, then 2, then 1.' },
      { t: 0.72, text: 'Multiply the choices: 4 × 3 × 2 × 1 = 4! = 24. With repeated letters, divide by the factorial of each repeat: AABC gives 4!/2! = 12.' },
    ],
    state(t) { return { t, k: [0, 1, 2, 3].map(i => phase(t, 0.1 + i * 0.15, 0.2 + i * 0.15)) }; },
    draw(s) {
      const L = ['A', 'B', 'C', 'D'], SX = i => 60 + i * 60, sy = 124, px = i => 96 + i * 36, py = 58;
      let g = '', done = 0;
      for (let i = 0; i < 4; i++) {
        g += box(SX(i) - 22, sy - 22, 44, 44);
        if (s.k[i] > 0.01) { done = i + 1; g += label({ x: SX(i), y: sy + 36 }, String(4 - i), 'ga-big'); }
        const k = s.k[i], p = { x: lerp(px(i), SX(i), k), y: lerp(py, sy, k) };
        g += ring(p, 15, `ga-w ga-c${(i % 4) + 1}`) + label(p, L[i], 'ga-pt');
      }
      const prod = [4, 3, 2, 1].slice(0, done);
      const r = done === 4 && s.t >= 0.72 ? '4 × 3 × 2 × 1 = 4! = 24' : done ? prod.join(' × ') + ' …' : '_ _ _ _';
      return g + say(r, 150, 196);
    },
  };

  // ---------- five-number summary and box plot ----------
  const BW = [2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 19];
  S['box-whisker'] = {
    title: 'From data to a box-and-whisker plot',
    view: V, dur: 13000,
    alt: 'Eleven sorted values from 2 to 19 sit on a number line. The median 9 splits them in half; the quartiles 5 and 14 are the medians of each half. A box from 5 to 14 with a line at 9 and whiskers to 2 and 19 is drawn.',
    steps: [
      { t: 0, text: 'Sort the data: 2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 19 (11 values).' },
      { t: 0.15, text: 'The median is the middle value, the 6th: 9.' },
      { t: 0.32, text: 'The quartiles are the medians of each half: Q₁ = 5 and Q₃ = 14.' },
      { t: 0.5, text: 'Minimum 2 and maximum 19 complete the five-number summary.' },
      { t: 0.66, text: 'Draw the box from Q₁ to Q₃ with a line at the median, and whiskers out to the minimum and maximum.' },
    ],
    state(t) { return { t, med: phase(t, 0.15, 0.22), q: phase(t, 0.32, 0.4), mm: phase(t, 0.5, 0.58), box: phase(t, 0.66, 0.8) }; },
    draw(s) {
      const X = v => 30 + v * 12, ly = 186, dy = 72, by = 122;
      let g = seg({ x: 24, y: ly }, { x: 276, y: ly }, 'ga-ln');
      for (let v = 0; v <= 20; v += 2) g += seg({ x: X(v), y: ly - 3 }, { x: X(v), y: ly + 3 }, 'ga-mk') + (v % 4 === 0 ? label({ x: X(v), y: ly + 13 }, String(v)) : '');
      const mark = (v, k, c, lab) => (k > 0.01 ? fade(k, ring({ x: X(v), y: dy }, 7.5, `ga-w ga-c${c}`) + seg({ x: X(v), y: dy + 9 }, { x: X(v), y: ly }, 'ga-ln ga-dash') + label({ x: X(v), y: dy - 16 }, lab)) : '');
      g += mark(9, s.med, 2, 'median') + mark(5, s.q, 3, 'Q₁') + mark(14, s.q, 3, 'Q₃') + mark(2, s.mm, 1, 'min') + mark(19, s.mm, 1, 'max');
      BW.forEach(v => { g += dot({ x: X(v), y: dy }); });
      if (s.box > 0.01) g += fade(s.box, `<rect class="ga-w ga-c3" x="${X(5)}" y="${by - 16}" width="${X(14) - X(5)}" height="32"/>` + box(X(5), by - 16, X(14) - X(5), 32) + seg({ x: X(9), y: by - 16 }, { x: X(9), y: by + 16 }, 'ga-ln ga-k2') + seg({ x: X(2), y: by }, { x: X(5), y: by }, 'ga-ln') + seg({ x: X(14), y: by }, { x: X(19), y: by }, 'ga-ln') + seg({ x: X(2), y: by - 8 }, { x: X(2), y: by + 8 }, 'ga-ln') + seg({ x: X(19), y: by - 8 }, { x: X(19), y: by + 8 }, 'ga-ln'));
      return g + say(s.t >= 0.5 ? '2;  5;  9;  14;  19' : s.t >= 0.32 ? 'Q₁ = 5,  Q₃ = 14' : s.t >= 0.15 ? 'median = 9' : '11 values, sorted', 150, 224);
    },
  };

  // ---------- histogram and skewness ----------
  const HF = [3, 9, 12, 8, 4, 2, 1];
  S['hist-skew'] = {
    title: 'A histogram and its skew',
    view: V, dur: 11000,
    alt: 'A histogram with classes of width 10 from 0 to 70 rises to a peak in the 20–30 class and has a long tail to the right. The mean, 27.8, is pulled to the right of the median, 26.3: the data is skewed right.',
    steps: [
      { t: 0, text: 'A histogram: class intervals of equal width along the bottom, frequency as the height of each bar.' },
      { t: 0.36, text: 'This one has a long tail to the right. That is positively skewed, or skewed right.' },
      { t: 0.58, text: 'The few large values pull the mean up: mean 27.8 is right of the median 26.3. Skewed right: mean > median.' },
    ],
    state(t) { return { t, grow: phase(t, 0, 0.3), tail: phase(t, 0.36, 0.46), mm: phase(t, 0.58, 0.68) }; },
    draw(s) {
      const base = 190, W = 32, X = v => 38 + v * 3.2, k = 10;
      let g = seg({ x: 30, y: base }, { x: 274, y: base }, 'ga-ln') + seg({ x: 38, y: base }, { x: 38, y: 50 }, 'ga-ln');
      HF.forEach((fr, i) => {
        const h = fr * k * s.grow;
        g += rect(X(i * 10), base - h, W, h, `ga-w ga-c${i >= 4 && s.tail > 0.5 ? 1 : 2}`) + box(X(i * 10), base - h, W, h);
      });
      for (let v = 0; v <= 70; v += 10) g += label({ x: X(v), y: base + 12 }, String(v));
      if (s.tail > 0.01) g += fade(s.tail, arrow({ x: X(42), y: 120 }, { x: X(70), y: 150 }, 1) + seg({ x: X(42), y: 120 }, { x: X(70), y: 150 }, 'ga-ln ga-k1') + label({ x: X(58), y: 118 }, 'tail'));
      if (s.mm > 0.01) {
        const med = 26.25, mean = 1085 / 39;
        g += fade(s.mm, seg({ x: X(med), y: 54 }, { x: X(med), y: base }, 'ga-ln ga-dash ga-k3') + seg({ x: X(mean), y: 54 }, { x: X(mean), y: base }, 'ga-ln ga-k4') + label({ x: X(med) - 22, y: 46 }, 'median') + label({ x: X(mean) + 22, y: 46 }, 'mean'));
      }
      return g + say(s.t >= 0.58 ? 'mean 27.8 > median 26.3: skewed right' : s.t >= 0.36 ? 'long tail to the right' : 'frequency = height', 150, 224);
    },
  };

  // ---------- standard deviation as spread ----------
  const SD = [4, 6, 7, 8, 9, 10, 12, 16];
  S['sd-spread'] = {
    title: 'Standard deviation measures spread',
    view: V, dur: 12000,
    alt: 'Eight values from 4 to 16 with mean 9. Each value’s distance from the mean is drawn. The standard deviation, the root of the mean squared distance, is 3.5. The band from 5.5 to 12.5, one standard deviation either side of the mean, holds 6 of the 8 values.',
    steps: [
      { t: 0, text: 'Eight values on a number line. Their mean is x̄ = 72/8 = 9.' },
      { t: 0.18, text: 'Measure each value’s distance from the mean, x − x̄. Some are negative, some positive.' },
      { t: 0.42, text: 'Square them, average, and take the root: σ = √(98/8) = 3.5. Far-out values count most.' },
      { t: 0.64, text: 'The interval (x̄ − σ ; x̄ + σ) = (5.5 ; 12.5) holds 6 of the 8 values.' },
    ],
    state(t) { return { t, mean: phase(t, 0.04, 0.14), dev: phase(t, 0.18, 0.36), band: phase(t, 0.64, 0.76) }; },
    draw(s) {
      const X = v => 30 + v * 13.3, ly = 184;
      let g = seg({ x: 24, y: ly }, { x: 276, y: ly }, 'ga-ln');
      for (let v = 0; v <= 18; v += 2) g += seg({ x: X(v), y: ly - 3 }, { x: X(v), y: ly + 3 }, 'ga-mk') + label({ x: X(v), y: ly + 13 }, String(v));
      if (s.band > 0.01) g += fade(s.band, rect(X(5.5), 36, X(12.5) - X(5.5), ly - 36, 'ga-w ga-c3') + label({ x: X(5.5), y: 28 }, 'x̄ − σ') + label({ x: X(12.5), y: 28 }, 'x̄ + σ'));
      if (s.mean > 0.01) g += fade(s.mean, seg({ x: X(9), y: 40 }, { x: X(9), y: ly }, 'ga-ln ga-k2') + label({ x: X(9) + 16, y: 46 }, 'x̄'));
      SD.forEach((v, i) => {
        const y = 60 + i * 15;
        if (s.dev > 0.01) g += seg({ x: X(9), y }, { x: lerp(X(9), X(v), s.dev), y }, v < 9 ? 'ga-ln ga-k1' : 'ga-ln ga-k4');
        g += ring({ x: X(v), y }, 3.4, 'ga-dot') + (s.dev > 0.98 && v !== 9 ? label({ x: X(v) + (v < 9 ? -14 : 14), y }, num(v - 9)) : '');
      });
      return g + say(s.t >= 0.64 ? '6 of 8 values within one σ' : s.t >= 0.42 ? 'σ = √(98/8) = 3.5' : s.t >= 0.18 ? 'x − x̄' : 'x̄ = 72/8 = 9', 150, 222);
    },
  };

  // ---------- least squares ----------
  const LS = [[1, 2.2], [2, 2.8], [3, 3.1], [4, 4.4], [5, 4.6], [6, 5.9], [7, 6.3]];
  const LSM = (() => {
    const n = LS.length, mx = LS.reduce((a, p) => a + p[0], 0) / n, my = LS.reduce((a, p) => a + p[1], 0) / n;
    const B = LS.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / LS.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    return { mx, my, B, A: my - B * mx };
  })();
  S['least-squares'] = {
    title: 'The least-squares line',
    view: V, dur: 12000,
    alt: 'Seven points in a scatter plot and a line through their mean point. As the line turns, the vertical gaps from the points to the line change. The least-squares line is the one where the sum of the squared gaps is smallest, here ŷ = 1.31 + 0.71x.',
    steps: [
      { t: 0, text: 'Plot the pairs. Any straight line through the middle of the data leaves vertical gaps, called residuals.' },
      { t: 0.12, text: 'Turn the line. Too flat or too steep and the gaps grow.' },
      { t: 0.66, text: 'The least-squares line makes the sum of the squared residuals as small as possible: ŷ = A + Bx. Your calculator finds A and B.' },
      { t: 0.84, text: 'Use the line to estimate inside the data. Beyond the data you are extrapolating, and the estimate is less reliable.' },
    ],
    state(t) { return { t, b: sample([[0, -0.1], [0.12, -0.1], [0.36, 1.5], [0.42, 1.5], [0.64, LSM.B], [1, LSM.B]], t) }; },
    draw(s) {
      const P = (x, y) => ({ x: 34 + x * 32, y: 196 - y * 24 });
      let g = seg(P(0, 0), P(8, 0), 'ga-ln') + seg(P(0, 0), P(0, 7.4), 'ga-ln');
      for (let x = 1; x <= 8; x++) g += seg({ x: P(x, 0).x, y: 193 }, { x: P(x, 0).x, y: 199 }, 'ga-mk');
      const line = x => LSM.my + s.b * (x - LSM.mx);
      let ss = 0;
      LS.forEach(([x, y]) => { const yl = line(x); ss += (y - yl) ** 2; g += seg(P(x, y), P(x, yl), 'ga-ln ga-dash ga-k4'); });
      // Clip the line to the plot: 0.2 ≤ x ≤ 7.8 and 0 ≤ y ≤ 7.4.
      let xa = 0.2, xb = 7.8;
      if (Math.abs(s.b) > 1e-6) for (const yy of [0, 7.4]) { const xx = LSM.mx + (yy - LSM.my) / s.b; if (s.b > 0 ? yy === 0 : yy === 7.4) xa = Math.max(xa, xx); else xb = Math.min(xb, xx); }
      g += seg(P(xa, line(xa)), P(xb, line(xb)), s.t >= 0.66 ? 'ga-ln ga-k2' : 'ga-ln ga-k1');
      LS.forEach(([x, y]) => { g += ring(P(x, y), 3.4, 'ga-dot'); });
      g += ring(P(LSM.mx, LSM.my), 3, 'ga-dot ga-c3');
      return g + say(s.t >= 0.66 ? `ŷ = ${num(LSM.A, 2)} + ${num(LSM.B, 2)}x   (sum ${num(ss, 2)})` : `B = ${num(s.b, 2)}: sum of squares ${num(ss, 2)}`, 150, 222);
    },
  };

  // ---------- correlation coefficient ----------
  const CX = [-1.5, -1.3, -1.1, -0.9, -0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5];
  const CN = (() => {
    const raw = [0.9, -1.2, 0.3, 1.4, -0.6, -1.5, 0.8, 0.1, -0.4, 1.1, -0.9, 0.5, -1.3, 1.2, -0.2, 0.0];
    const mean = raw.reduce((a, b) => a + b, 0) / raw.length, c = raw.map(v => v - mean);
    const dot2 = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    const proj = dot2(c, CX) / dot2(CX, CX), o = c.map((v, i) => v - proj * CX[i]);
    const k = Math.sqrt(dot2(CX, CX) / dot2(o, o));
    return o.map(v => v * k);                 // mean 0, same spread as CX, uncorrelated with it
  })();
  const corr = (xs, ys) => {
    const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
    return sxy / Math.sqrt(sxx * syy);
  };
  S['corr-morph'] = {
    title: 'What the correlation coefficient r measures',
    view: V, dur: 12000,
    alt: 'A scatter plot of 16 points changes from a tight upward band (r = 0.95) to a shapeless cloud (r = 0) to a tight downward band (r = −0.95).',
    steps: [
      { t: 0, text: 'r close to 1: the points lie close to a line going up. Strong positive correlation.' },
      { t: 0.15, text: 'As the band loosens, r drops towards 0: little linear relationship.' },
      { t: 0.55, text: 'Close to −1: the points lie close to a line going down. Strong negative correlation.' },
      { t: 0.82, text: 'r measures how close the points are to a straight line, not causation: two things can move together without one causing the other.' },
    ],
    state(t) { return { t, rho: sample([[0, 0.95], [0.15, 0.95], [0.36, 0], [0.48, 0], [0.75, -0.95], [1, -0.95]], t) }; },
    draw(s) {
      const P = (x, y) => ({ x: 150 + x * 64, y: 112 - y * 46 });
      const ys = CX.map((x, i) => s.rho * x + Math.sqrt(1 - s.rho * s.rho) * CN[i]);
      let g = seg({ x: 40, y: 200 }, { x: 266, y: 200 }, 'ga-ln') + seg({ x: 40, y: 200 }, { x: 40, y: 20 }, 'ga-ln') + label({ x: 262, y: 190 }, 'x') + label({ x: 50, y: 24 }, 'y');
      CX.forEach((x, i) => { g += ring(P(x, ys[i]), 3.6, 'ga-dot ga-c2'); });
      const r = corr(CX, ys), word = Math.abs(r) > 0.8 ? (r > 0 ? 'strong positive' : 'strong negative') : Math.abs(r) > 0.4 ? (r > 0 ? 'moderate positive' : 'moderate negative') : 'weak or none';
      return g + say(`r = ${num(r, 2)}: ${word}`, 150, 222);
    },
  };

  // ---------- simple versus compound growth ----------
  S['simple-compound'] = {
    title: 'Simple versus compound growth',
    view: V, dur: 11000,
    alt: 'R1 000 grows at 10% a year for 8 years. With simple interest it gains R100 every year, reaching R1 800. With compound interest each year’s interest earns interest, reaching R2 143.59.',
    steps: [
      { t: 0, text: 'Invest R1 000 at 10% a year.' },
      { t: 0.08, text: 'Simple interest adds 10% of the original amount every year: R100 each time. A = P(1 + in) is a straight line.' },
      { t: 0.4, text: 'Compound interest adds 10% of the current amount, so the interest earns interest. A = P(1 + i)ⁿ curves upward.' },
      { t: 0.76, text: 'After 8 years: simple R1 800, compound R2 143.59. Depreciation runs the same rules downward with (1 − i).' },
    ],
    state(t) { return { t, n: Math.min(8, Math.floor(phase(t, 0.08, 0.72) * 8 + 1e-9)) }; },
    draw(s) {
      const base = 196, k = 0.072, X = n => 40 + n * 29;
      let g = seg({ x: 30, y: base }, { x: 290, y: base }, 'ga-ln');
      for (let n = 0; n <= s.n; n++) {
        const a = 1000 + 100 * n, b = 1000 * Math.pow(1.1, n);
        g += rect(X(n) - 11, base - a * k, 11, a * k, 'ga-w ga-c1') + rect(X(n), base - b * k, 11, b * k, 'ga-w ga-c2');
        g += label({ x: X(n), y: base + 11 }, String(n));
      }
      g += rect(44, 22, 10, 10, 'ga-w ga-c1') + label({ x: 82, y: 27 }, 'simple') + rect(44, 38, 10, 10, 'ga-w ga-c2') + label({ x: 90, y: 43 }, 'compound');
      const n = s.n;
      return g + say(`n = ${n}:  ${money(1000 + 100 * n)}  vs  ${money(1000 * Math.pow(1.1, n))}`, 150, 224);
    },
  };

  // ---------- annuities on a timeline ----------
  function annuity(kind) {
    const fv = kind === 'fv';
    const parts = [1, 2, 3, 4, 5].map(k => (fv ? 1000 * Math.pow(1.1, 5 - k) : 1000 * Math.pow(1.1, -k)));
    const total = parts.reduce((a, b) => a + b, 0);
    return {
      title: fv ? 'A future-value annuity on a timeline' : 'A present-value annuity on a timeline',
      view: V, dur: 14000,
      alt: fv ? 'Five deposits of R1 000 at the end of each year, at 10% a year. Each one grows to year 5 for the years it has left: 1 000 × 1.1⁴ for the first, down to 1 000 for the last. Stacked, they make R6 105.10.'
        : 'Five payments of R1 000 at the end of each year, at 10% a year. Each one is discounted back to now for the years it is away: 1 000 × 1.1⁻¹ for the first, down to 1 000 × 1.1⁻⁵. Stacked, they make R3 790.79, the loan you can repay.',
      steps: fv ? [
        { t: 0, text: 'Pay R1 000 at the end of each year for 5 years, at 10% a year. What is it all worth at year 5?' },
        { t: 0.06, text: 'Move each deposit to year 5. It grows for the years it has left: the first for 4 years, the last for none.' },
        { t: 0.8, text: 'Add them: a geometric series. F = x[(1 + i)ⁿ − 1]/i = 1 000 × (1.1⁵ − 1)/0.1 = R6 105.10.' },
      ] : [
        { t: 0, text: 'A loan is repaid by R1 000 at the end of each year for 5 years, at 10% a year. How big was the loan?' },
        { t: 0.06, text: 'Move each payment back to now. It is discounted for the years it is away: the first by 1 year, the last by 5.' },
        { t: 0.8, text: 'Add them: P = x[1 − (1 + i)⁻ⁿ]/i = 1 000 × (1 − 1.1⁻⁵)/0.1 = R3 790.79.' },
      ],
      state(t) { return { t, k: [0, 1, 2, 3, 4].map(i => phase(t, 0.06 + i * 0.14, 0.18 + i * 0.14)) }; },
      draw(s) {
        const ly = 196, X = fv ? (k => 32 + k * 44) : (k => 72 + k * 42), sx = fv ? 262 : 22, sc = fv ? 0.021 : 0.034;
        let g = seg({ x: X(0) - 6, y: ly }, { x: X(5) + 6, y: ly }, 'ga-ln');
        for (let k = 0; k <= 5; k++) g += seg({ x: X(k), y: ly - 4 }, { x: X(k), y: ly + 4 }, 'ga-mk') + label({ x: X(k), y: ly + 13 }, String(k));
        let top = ly - 4, cur = -1;
        parts.forEach((v, i) => {
          const k = i + 1, p = s.k[i], h = v * sc;
          if (p < 0.98) g += ring({ x: X(k), y: ly - 12 }, 9, 'ga-w ga-c1') + label({ x: X(k), y: ly - 12 }, '1k');
          if (p > 0.01 && p < 0.98) { cur = i; const end = { x: sx + 10, y: top - h / 2 }; const st = { x: X(k), y: ly - 22 }; g += `<path class="ga-ln ga-dash ga-k2" fill="none" d="M${f(st.x)},${f(st.y)} Q${f((st.x + end.x) / 2)},${f(Math.min(st.y, end.y) - 40)} ${f(lerp(st.x, end.x, p))},${f(lerp(st.y, end.y, p))}"/>`; }
          if (p >= 0.98) { g += hollow({ x: X(k), y: ly - 12 }, 4) + rect(sx, top - h, 20, h, `ga-w ga-c${i % 2 ? 2 : 4}`) + box(sx, top - h, 20, h); top -= h; cur = i; }
        });
        const pow = i => (fv ? SUP(4 - i) : SUP(-(i + 1)));
        const r = s.t >= 0.8 ? (fv ? 'F = R6 105.10' : 'P = R3 790.79') : cur >= 0 ? `1 000 × 1.1${pow(cur)} = ${money(parts[cur])}` : (fv ? 'value at year 5?' : 'value now?');
        return g + label({ x: fv ? sx - 22 : sx + 14, y: top - 10 }, s.t >= 0.8 ? money(total) : '') + say(r, 150, 226);
      },
    };
  }
  S['annuity-fv'] = annuity('fv');
  S['annuity-pv'] = annuity('pv');

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
