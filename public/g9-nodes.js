/* The Grade 9 and hidden Grade 10 Key ideas (TOG-53).
   Graph facts (id, name, grade, internal order, support links) live in graph-links.js; this file
   holds what a learner sees: a short card in Togi's own words, opened by a Togi figure where a
   picture helps, and a probe/practice bank of 3-6 generated question types per node.

   The five TOG-47 cards (Pythagoras, fractions, integers, area and perimeter, ratio) are defined in
   foundations.js; the other 26 register here. Card text is original Togi writing. The teacher
   guides were used only to check order, prerequisites and misconceptions; no guide text is used.
   Geometry figures mark every given and used fact (equal-side ticks, parallel arrows, numbered
   angles). No model calls; everything is deterministic given the random source. */
(function (root) {
  'use strict';
  const F = root.Foundations || (typeof require === 'function' ? require('./foundations.js') : null);
  const GL = root.GraphLinks || (typeof require === 'function' ? require('./graph-links.js') : null);
  if (!F || !GL) return;
  const { numQ } = F;
  const { ri, pick, gcd, lcm, fr, TRI, NAMES } = F.helpers;
  const nameOf = id => (GL.HIDDEN.find(n => n.id === id) || {}).name || id;
  const SRC = {
    caps: { name: 'DBE, CAPS Senior Phase Mathematics (Grades 7-9)', url: 'https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS)/CAPSSenior.aspx', use: 'scope and sequence' },
    capsFet: { name: 'DBE, CAPS FET Mathematics (Grades 10-12)', url: 'https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS)/CAPSFET.aspx', use: 'scope and sequence' },
    guides: { name: 'Kaelo’s teacher guides (Grades 9-12), checked for order, prerequisites and misconceptions only', url: '', use: 'order and named misconceptions; no text taken' },
    audit: { name: 'Togi research note: Grade 10-12 graph audit (TOG-52, section 7.2)', url: 'https://github.com/kaelo-ai/togisumasu/pull/63', use: 'nodes, edges and chapters' },
  };
  const SOURCES = [SRC.caps, SRC.guides, SRC.audit];

  function shuffle(a, rnd) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // Multiple choice: options [{tex, ok, why}], shuffled by the seeded source.
  function mcQ(fid, variant, rnd, o) {
    return { type: 'mc', fid, variant, key: `${fid}:${variant}:${o.key}`, prompt: o.prompt, options: shuffle(o.options, rnd), ansTex: o.ansTex, hint: o.hint, steps: o.steps, traps: [], meta: o.meta };
  }
  // Every value: e.g. both solutions of a product equal to zero.
  function setQ(fid, variant, o) {
    return { type: 'set', fid, variant, key: `${fid}:${variant}:${o.key}`, vals: o.vals, ans: o.ans, ansTex: o.ansTex || o.ans, prompt: o.prompt, hint: o.hint, steps: o.steps, traps: o.traps || [], meta: o.meta };
  }
  const sgn = n => (n < 0 ? `- ${-n}` : `+ ${n}`);
  const r2 = x => Math.round(x * 100) / 100;

  /* ---------- figures (static SVG, Togi's own) ---------- */
  const svg = (w, h, body, label) => `<figure class="ki-fig"><svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg><figcaption>${label}</figcaption></figure>`;
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" fill="currentColor" stroke="none" font-size="${o.size || 14}" ${o.anchor ? `text-anchor="${o.anchor}"` : 'text-anchor="middle"'} ${o.italic ? 'font-style="italic"' : ''}>${s}</text>`;
  const L = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${o.dash ? ' stroke-dasharray="5 4"' : ''}${o.w ? ` stroke-width="${o.w}"` : ''}/>`;
  // Tick marks across the middle of a segment (n ticks = this length class).
  function ticks(x1, y1, x2, y2, n) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy * 6, py = ux * 6;
    let s = '';
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 5; const cx = mx + ux * o, cy = my + uy * o; s += L(r2(cx - px), r2(cy - py), r2(cx + px), r2(cy + py), { w: 1.6 }); }
    return s;
  }
  // Parallel-line arrow(s) at the middle of a segment.
  function arrows(x1, y1, x2, y2, n) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    let s = '';
    for (let i = 0; i < n; i++) { const cx = mx + ux * (i * 7), cy = my + uy * (i * 7); s += `<polyline points="${r2(cx - ux * 6 - uy * 5)},${r2(cy - uy * 6 + ux * 5)} ${r2(cx)},${r2(cy)} ${r2(cx - ux * 6 + uy * 5)},${r2(cy - uy * 6 - ux * 5)}" stroke-width="1.6"/>`; }
    return s;
  }
  const arc = (cx, cy, r, a1, a2) => { const p = a => [r2(cx + r * Math.cos(a * Math.PI / 180)), r2(cy - r * Math.sin(a * Math.PI / 180))]; const [x1, y1] = p(a1), [x2, y2] = p(a2); return `<path d="M${x1} ${y1} A${r} ${r} 0 0 0 ${x2} ${y2}" stroke-width="1.5"/>`; };
  const rightMark = (x, y, dx, dy, s = 10) => `<polyline points="${x + dx * s},${y} ${x + dx * s},${y + dy * s} ${x},${y + dy * s}" stroke-width="1.5"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`;

  const FIG = {
    'g9-angles-lines': svg(320, 190,
      L(20, 60, 300, 60) + arrows(20, 60, 300, 60, 1) + L(20, 140, 300, 140) + arrows(20, 140, 300, 140, 1) + L(110, 180, 230, 20) +
      arc(200, 60, 18, 0, 53) + T(226, 50, '1', { size: 13 }) + arc(200, 60, 18, 180, 233) + T(176, 78, '2', { size: 13 }) +
      arc(140, 140, 18, 0, 53) + T(166, 130, '3', { size: 13 }) + arc(140, 140, 18, 180, 233) + T(116, 158, '4', { size: 13 }) +
      T(306, 64, 'AB', { anchor: 'start', size: 12 }) + T(306, 144, 'CD', { anchor: 'start', size: 12 }),
      'AB ∥ CD (arrows) cut by a transversal. ∠1 = ∠2 (vertically opposite), ∠1 = ∠3 (corresponding, AB ∥ CD), ∠2 = ∠3 (alternate, AB ∥ CD), ∠3 = ∠4 (vertically opposite).'),
    'g9-triangles': svg(320, 190,
      L(40, 160, 220, 160) + L(220, 160, 140, 40) + L(140, 40, 40, 160) + L(220, 160, 300, 160, { dash: true }) +
      arc(40, 160, 22, 0, 50) + T(72, 152, '1', { size: 13 }) + arc(140, 40, 20, 236, 304) + T(140, 74, '2', { size: 13 }) +
      arc(220, 160, 20, 124, 180) + T(196, 150, '3', { size: 13 }) + arc(220, 160, 26, 0, 124) + T(246, 144, '4', { size: 13 }) +
      T(32, 178, 'A') + T(140, 32, 'B') + T(220, 178, 'C'),
      '∠1 + ∠2 + ∠3 = 180° (angles in a triangle). The exterior angle ∠4 = ∠1 + ∠2.'),
    'g9-quadrilaterals': svg(320, 180,
      L(40, 150, 220, 150) + L(220, 150, 280, 40) + L(280, 40, 100, 40) + L(100, 40, 40, 150) +
      arrows(40, 150, 220, 150, 1) + arrows(100, 40, 280, 40, 1) + arrows(40, 150, 100, 40, 2) + arrows(220, 150, 280, 40, 2) +
      ticks(40, 150, 160, 95, 1) + ticks(160, 95, 280, 40, 1) + ticks(100, 40, 160, 95, 2) + ticks(160, 95, 220, 150, 2) +
      L(40, 150, 280, 40, { dash: true }) + L(100, 40, 220, 150, { dash: true }) +
      T(30, 168, 'P') + T(228, 168, 'Q') + T(290, 36, 'R') + T(92, 32, 'S'),
      'Parallelogram PQRS: both pairs of opposite sides parallel (arrows); the diagonals bisect each other (ticks).'),
    'g9-congruence': svg(340, 170,
      L(20, 140, 140, 140) + L(140, 140, 60, 40) + L(60, 40, 20, 140) + ticks(20, 140, 140, 140, 1) + ticks(140, 140, 60, 40, 2) + ticks(60, 40, 20, 140, 3) +
      L(200, 140, 320, 140) + L(320, 140, 240, 40) + L(240, 40, 200, 140) + ticks(200, 140, 320, 140, 1) + ticks(320, 140, 240, 40, 2) + ticks(240, 40, 200, 140, 3) +
      T(14, 158, 'A') + T(146, 158, 'B') + T(60, 32, 'C') + T(194, 158, 'D') + T(326, 158, 'E') + T(240, 32, 'F'),
      '△ABC ≡ △DEF (SSS): AB = DE (one tick), BC = EF (two ticks), CA = FD (three ticks).'),
    'g9-similarity': svg(340, 185,
      L(20, 160, 110, 160) + L(110, 160, 50, 100) + L(50, 100, 20, 160) + arc(20, 160, 14, 0, 63) + arc(110, 160, 14, 135, 180) + arc(110, 160, 18, 135, 180) +
      L(150, 160, 330, 160) + L(330, 160, 210, 40) + L(210, 40, 150, 160) + arc(150, 160, 14, 0, 63) + arc(330, 160, 14, 135, 180) + arc(330, 160, 18, 135, 180) +
      T(65, 176, '4', { size: 13 }) + T(240, 176, '8', { size: 13 }) + T(24, 126, '3', { size: 13 }) + T(168, 96, '6', { size: 13 }),
      'Equal angles (one arc matches one arc, two arcs match two arcs), so the triangles are similar: every side is multiplied by the same scale factor, 8 ÷ 4 = 2, so 3 becomes 6.'),
    'g9-linear-graphs': svg(300, 220,
      L(30, 190, 290, 190) + L(60, 210, 60, 10) + L(40, 200, 260, 20, { w: 2.5 }) + dot(100, 151) + dot(180, 86) +
      L(100, 151, 180, 151, { dash: true }) + L(180, 151, 180, 86, { dash: true }) + T(140, 168, 'run = x₂ − x₁', { size: 12 }) + T(186, 122, 'rise = y₂ − y₁', { size: 12, anchor: 'start' }) +
      T(282, 206, 'x', { italic: true }) + T(70, 20, 'y', { italic: true }),
      'Gradient m = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁). In y = mx + c, c is where the line cuts the y-axis.'),
    'g9-transformations': svg(260, 240,
      L(20, 120, 240, 120) + L(130, 230, 130, 10) + L(30, 220, 230, 20, { dash: true }) + dot(190, 80) + dot(170, 60) + dot(190, 160) + dot(70, 80) +
      T(200, 76, 'P(3; 2)', { size: 12, anchor: 'start' }) + T(176, 52, '(2; 3)', { size: 12, anchor: 'start' }) + T(200, 172, '(3; −2)', { size: 12, anchor: 'start' }) + T(60, 72, '(−3; 2)', { size: 12, anchor: 'end' }) +
      T(222, 32, 'y = x', { size: 12, anchor: 'start' }),
      'Reflections of P(3; 2): in the x-axis (3; −2), in the y-axis (−3; 2), in the line y = x (2; 3).'),
    'g9-surface-volume': svg(320, 170,
      L(30, 150, 170, 150) + L(170, 150, 170, 70) + L(170, 70, 30, 70) + L(30, 70, 30, 150) + L(30, 70, 80, 30) + L(170, 70, 220, 30) + L(220, 30, 80, 30) + L(170, 150, 220, 110) + L(220, 110, 220, 30) + L(30, 150, 80, 110, { dash: true }) + L(80, 110, 220, 110, { dash: true }) + L(80, 110, 80, 30, { dash: true }) +
      T(100, 166, 'l', { italic: true }) + T(205, 140, 'b', { italic: true }) + T(232, 74, 'h', { italic: true }) + T(250, 100, 'V = l × b × h', { size: 12, anchor: 'start' }),
      'A prism: volume = area of the base × height. Surface area = the sum of the areas of all the faces (unfold it into a net).'),
    'g9-data-graphs': svg(300, 200,
      L(40, 170, 290, 170) + L(40, 170, 40, 20) + '<rect x="50" y="110" width="40" height="60"/><rect x="90" y="60" width="40" height="110"/><rect x="130" y="40" width="40" height="130"/><rect x="170" y="90" width="40" height="80"/><rect x="210" y="140" width="40" height="30"/>' +
      T(30, 114, '6', { size: 11, anchor: 'end' }) + T(30, 44, '13', { size: 11, anchor: 'end' }) + T(165, 192, 'mass (kg), equal class widths', { size: 12 }),
      'A histogram: bars touch because the classes are continuous; the height of each bar is the frequency of its class.'),
    'g9-probability': svg(300, 190,
      L(30, 95, 130, 45) + L(30, 95, 130, 145) + L(150, 45, 250, 20) + L(150, 45, 250, 70) + L(150, 145, 250, 120) + L(150, 145, 250, 170) +
      T(140, 50, 'H') + T(140, 150, 'T') + T(262, 24, 'H') + T(262, 74, 'T') + T(262, 124, 'H') + T(262, 174, 'T') +
      T(72, 60, '½', { size: 12 }) + T(72, 136, '½', { size: 12 }) + T(196, 26, '½', { size: 12 }) + T(196, 74, '½', { size: 12 }),
      'A tree diagram for two coins: multiply along a branch, P(H then H) = ½ × ½ = ¼; add the branches you want.'),
    'g9-number-systems': svg(320, 90,
      L(10, 50, 310, 50) + [0, 1, 2, 3, 4].map(i => L(30 + i * 70, 44, 30 + i * 70, 56) + T(30 + i * 70, 76, String(i), { size: 12 })).join('') + dot(r2(30 + Math.SQRT2 * 70), 50) + T(r2(30 + Math.SQRT2 * 70), 36, '√2', { size: 12 }) + dot(r2(30 + Math.sqrt(10) * 70), 50) + T(r2(30 + Math.sqrt(10) * 70), 36, '√10', { size: 12 }),
      'Irrational numbers have a place on the number line: √2 lies between 1 and 2; √10 lies between 3 and 4, because 3² = 9 and 4² = 16.'),
    'g9-decimals-rounding': svg(320, 100,
      L(20, 50, 300, 50) + Array.from({ length: 11 }, (_, i) => L(20 + i * 28, i % 5 ? 45 : 40, 20 + i * 28, i % 5 ? 55 : 60)).join('') +
      T(20, 80, '3,4', { size: 12 }) + T(160, 80, '3,45', { size: 12 }) + T(300, 80, '3,5', { size: 12 }) +
      dot(216, 50) + T(216, 32, '3,47', { size: 12 }) + L(222, 50, 300, 50, { w: 3 }),
      '3,47 lies nearer to 3,5 than to 3,4: to one decimal place it rounds to 3,5. The next digit, 7, is 5 or more, so round up.'),
    'g9-prime-factors': svg(260, 170,
      T(130, 24, '60') + L(122, 30, 80, 62) + L(138, 30, 180, 62) + T(76, 78, '6') + T(184, 78, '10') +
      L(70, 84, 48, 116) + L(82, 84, 104, 116) + L(178, 84, 156, 116) + L(190, 84, 212, 116) +
      T(44, 132, '2') + T(108, 132, '3') + T(152, 132, '2') + T(216, 132, '5') + T(130, 160, '60 = 2² × 3 × 5', { size: 13 }),
      'A factor tree: split until every branch ends in a prime. 60 = 6 × 10 = 2 × 3 × 2 × 5 = 2² × 3 × 5.'),
    'g9-finance': svg(320, 190,
      L(40, 160, 300, 160) + L(40, 160, 40, 20) +
      [[1100, 1100], [1200, 1210], [1300, 1331]].map(([s, c], i) => { const x = 60 + i * 80, hs = r2((s - 1000) / 400 * 120 + 20), hc = r2((c - 1000) / 400 * 120 + 20); return `<rect x="${x}" y="${160 - hs}" width="26" height="${hs}"/><rect x="${x + 30}" y="${160 - hc}" width="26" height="${hc}" fill="currentColor" fill-opacity=".25"/>` + T(x + 13, 154 - hs, String(s), { size: 10 }) + T(x + 43, 154 - hc, String(c), { size: 10 }) + T(x + 28, 176, `year ${i + 1}`, { size: 11 }); }).join('') +
      T(60, 16, 'R1 000 at 10% p.a.', { size: 12, anchor: 'start' }),
      'R1 000 at 10% p.a. Simple interest (open bars) adds R100 every year: R1 300 after 3 years. Compound interest (shaded) earns interest on the interest: R1 000 × 1,1³ = R1 331.'),
    'g9-exponents': svg(320, 110,
      [0, 1, 2].map(i => `<rect x="${20 + i * 34}" y="30" width="30" height="30" rx="4"/>` + T(35 + i * 34, 51, '2')).join('') + T(130, 51, '×') +
      [0, 1].map(i => `<rect x="${150 + i * 34}" y="30" width="30" height="30" rx="4"/>` + T(165 + i * 34, 51, '2')).join('') +
      T(69, 82, '2³', { size: 13 }) + T(182, 82, '2²', { size: 13 }) + T(250, 51, '= 2⁵', { size: 15, anchor: 'start' }) + T(160, 104, 'same base: add the exponents', { size: 12 }),
      '2³ × 2² is three twos times two twos: five twos, so 2³ × 2² = 2⁵ = 32. With the same base, multiplying adds the exponents.'),
    'g9-patterns': svg(330, 130,
      [3, 5, 7].map((n, k) => Array.from({ length: n }, (_, i) => dot(20 + k * 105 + i * 13, 50)).join('') + T(20 + k * 105 + (n - 1) * 6.5, 84, `term ${k + 1}: ${n}`, { size: 12 })).join('') +
      T(85, 112, '+2', { size: 13 }) + T(196, 112, '+2', { size: 13 }) + T(300, 112, 'Tₙ = 2n + 1', { size: 12 }),
      'The dots go 3; 5; 7: a constant difference of 2, so the rule is Tₙ = 2n + 1. Check: n = 1 gives 2(1) + 1 = 3.'),
    'g9-functions-tables': svg(320, 150,
      `<rect x="20" y="20" width="56" height="34" rx="6"/><rect x="132" y="20" width="56" height="34" rx="6"/><rect x="244" y="20" width="56" height="34" rx="6"/>` +
      T(48, 42, 'x', { italic: true }) + T(160, 42, '× 3') + T(272, 42, '+ 1') + L(76, 37, 128, 37) + L(188, 37, 240, 37) +
      T(48, 90, 'x', { italic: true }) + T(48, 112, 'y', { italic: true }) + [1, 2, 3].map((x, i) => T(110 + i * 60, 90, String(x)) + T(110 + i * 60, 112, String(3 * x + 1))).join('') + L(20, 98, 300, 98) + L(76, 74, 76, 122),
      'A flow diagram for y = 3x + 1: multiply the input by 3, then add 1. Inputs 1; 2; 3 give outputs 4; 7; 10.'),
    'g9-expand': svg(300, 200,
      '<rect x="40" y="30" width="140" height="110"/><rect x="180" y="30" width="60" height="110"/><rect x="40" y="140" width="140" height="44"/><rect x="180" y="140" width="60" height="44"/>' +
      T(110, 22, 'x', { italic: true }) + T(210, 22, '3') + T(28, 90, 'x', { italic: true }) + T(28, 166, '2') +
      T(110, 90, 'x²') + T(210, 90, '3x') + T(110, 167, '2x') + T(210, 167, '6'),
      '(x + 3)(x + 2) as an area: the four pieces are x², 3x, 2x and 6, so (x + 3)(x + 2) = x² + 5x + 6. Every term in one bracket multiplies every term in the other.'),
    'g9-factorise': svg(300, 184,
      L(90, 30, 210, 130) + L(210, 30, 90, 130) + T(150, 26, '6') + T(150, 148, '5') + T(80, 86, '2', { anchor: 'end' }) + T(220, 86, '3', { anchor: 'start' }) +
      T(150, 176, 'x² + 5x + 6 = (x + 2)(x + 3)', { size: 13 }) + T(40, 26, 'product', { size: 11, anchor: 'start' }) + T(40, 148, 'sum', { size: 11, anchor: 'start' }),
      'To factorise x² + 5x + 6, find two numbers whose product is 6 and whose sum is 5: 2 and 3. So x² + 5x + 6 = (x + 2)(x + 3).'),
    'g9-alg-fractions': svg(320, 130,
      T(110, 40, '(x − 3)(x + 3)') + L(40, 52, 180, 52) + T(110, 76, 'x + 3') + L(136, 34, 180, 44, { w: 1.6 }) + L(84, 70, 136, 80, { w: 1.6 }) + T(200, 58, '= x − 3', { anchor: 'start' }) +
      T(160, 116, 'factorise first, then cancel a common factor', { size: 12 }),
      'Factorise the top and the bottom, then cancel a common factor: (x² − 9) ÷ (x + 3) = (x − 3)(x + 3) ÷ (x + 3) = x − 3. You may not cancel terms.'),
    'g9-equations': svg(320, 170,
      L(160, 40, 160, 150) + L(110, 150, 210, 150) + L(50, 60, 270, 60, { w: 2.5 }) + L(80, 60, 70, 100) + L(80, 60, 90, 100) + L(240, 60, 230, 100) + L(240, 60, 250, 100) +
      L(40, 100, 120, 100) + L(200, 100, 280, 100) + T(80, 120, '2x + 3') + T(240, 120, '11') + T(160, 30, 'do the same to both sides', { size: 12 }),
      'An equation is a balance: 2x + 3 = 11. Take 3 from both sides: 2x = 8. Divide both sides by 2: x = 4. Check: 2(4) + 3 = 11.'),
    'g9-zero-product': svg(300, 200,
      L(20, 120, 280, 120) + L(150, 190, 150, 10) +
      `<path d="M${Array.from({ length: 41 }, (_, i) => { const x = -1.9 + i * 4.8 / 40; return `${r2(150 + 40 * x)} ${r2(120 - 20 * (x * x - x - 2))}`; }).join(' L')}" stroke-width="2.2"/>` +
      dot(110, 120) + dot(230, 120) + T(104, 140, '−1', { size: 12 }) + T(236, 140, '2', { size: 12 }) + T(272, 136, 'x', { italic: true }) + T(160, 20, 'y', { italic: true, anchor: 'start' }) +
      T(236, 186, 'y = (x + 1)(x − 2)', { size: 12 }),
      'y = (x + 1)(x − 2) is zero only where a factor is zero: x + 1 = 0 or x − 2 = 0, so the graph cuts the x-axis at x = −1 and x = 2.'),
    'g9-data-summary': svg(320, 130,
      [2, 3, 3, 5, 7, 8, 9].map((v, i) => `<rect x="${24 + i * 40}" y="30" width="32" height="32" rx="5"${i === 3 ? ' stroke-width="3"' : ''}/>` + T(40 + i * 40, 51, String(v))).join('') +
      T(160, 82, 'median = 5 (the middle of 7 sorted values)', { size: 12 }) + T(160, 102, 'mode = 3 · range = 9 − 2 = 7', { size: 12 }) + T(160, 122, 'mean = 37 ÷ 7 ≈ 5,29', { size: 12 }),
      'Sorted: 2; 3; 3; 5; 7; 8; 9. Median 5 (the 4th of 7 values), mode 3, range 9 − 2 = 7, mean 37 ÷ 7 ≈ 5,29.'),
    'g10-real-numbers': svg(340, 180,
      '<rect x="10" y="10" width="320" height="160" rx="12"/><rect x="24" y="34" width="196" height="122" rx="10"/><rect x="38" y="58" width="130" height="86" rx="8"/><rect x="52" y="82" width="68" height="50" rx="6"/><rect x="232" y="34" width="86" height="122" rx="10" stroke-dasharray="5 4"/>' +
      T(170, 28, 'ℝ real numbers', { size: 12 }) + T(122, 50, 'ℚ rational: ½; 0,25; 0,3̇', { size: 11 }) + T(144, 74, 'ℤ: −3; 0', { size: 11 }) + T(86, 112, 'ℕ: 1; 2', { size: 11 }) +
      T(275, 60, 'irrational', { size: 11 }) + T(275, 96, '√2; π', { size: 13 }) + T(275, 122, 'non-recurring', { size: 10 }),
      'Every natural number is an integer, every integer is rational (a ratio of integers, a terminating or recurring decimal). Irrational numbers such as √2 and π are non-terminating and non-recurring. Together they are the real numbers.'),
    'g10-measurement': svg(300, 220,
      '<ellipse cx="150" cy="180" rx="80" ry="18"/>' + L(70, 180, 150, 30) + L(230, 180, 150, 30) + L(150, 30, 150, 180, { dash: true }) + L(150, 180, 230, 180, { dash: true }) + rightMark(150, 180, 1, -1) +
      T(160, 110, 'h', { italic: true, anchor: 'start' }) + T(192, 196, 'r', { italic: true }) + T(200, 100, 'l', { italic: true, anchor: 'start' }) +
      T(40, 30, 'V = ⅓πr²h', { size: 12, anchor: 'start' }) + T(40, 50, 'l² = r² + h²', { size: 12, anchor: 'start' }),
      'A cone: height h meets the radius r at a right angle at the centre of the base, so the slant height l comes from Pythagoras, l² = r² + h². Volume = ⅓πr²h, a third of the cylinder with the same base and height.'),
    'g10-central-tendency': svg(340, 160,
      L(20, 40, 320, 40) + L(110, 14, 110, 140) + L(190, 14, 190, 140) + L(250, 14, 250, 140) +
      T(65, 32, 'class', { size: 12 }) + T(150, 32, 'midpoint', { size: 12 }) + T(220, 32, 'f', { size: 12, italic: true }) + T(285, 32, 'f × mid', { size: 12 }) +
      [['0 ≤ x < 10', 5, 3], ['10 ≤ x < 20', 15, 5], ['20 ≤ x < 30', 25, 2]].map(([c, m, f], i) => T(65, 64 + i * 24, c, { size: 12 }) + T(150, 64 + i * 24, String(m), { size: 12 }) + T(220, 64 + i * 24, String(f), { size: 12, ...(i === 1 ? {} : {}) }) + T(285, 64 + i * 24, String(m * f), { size: 12 })).join('') +
      L(20, 124, 320, 124) + T(220, 142, '10', { size: 12 }) + T(285, 142, '140', { size: 12 }),
      'Estimate the mean of grouped data with class midpoints: 140 ÷ 10 = 14. The modal class is 10 ≤ x < 20, the class with the highest frequency (5).'),
  };

  /* ---------- the nodes ---------- */
  const N = [];
  const node = o => N.push({ name: nameOf(o.id), anims: [], types: [], sources: SOURCES, fig: FIG[o.id] || '', ...o });

  node({
    id: 'g9-number-systems',
    short: 'Every number has a place: naturals, whole numbers, integers, rationals, irrationals. A square root undoes squaring.',
    rule: '<p>A <b>rational</b> number can be written as $\\frac{a}{b}$ with integers $a$ and $b\\neq0$; its decimal ends or repeats. An <b>irrational</b> number cannot: $\\sqrt2$, $\\pi$.</p><p>$\\sqrt{n}$ is the positive number whose square is $n$. If $n$ is not a perfect square, $\\sqrt n$ is irrational and lies between the square roots of the perfect squares around it.</p><p>A cube root undoes cubing: $\\sqrt[3]{-8}=-2$ because $(-2)^3=-8$.</p>',
    example: { prompt: 'Between which two whole numbers does $\\sqrt{30}$ lie?', steps: ['$5^2=25$ and $6^2=36$.', '$25<30<36$, so $5<\\sqrt{30}<6$.'] },
    mistake: { wrong: '$\\sqrt{16}=\\pm4$, or $\\sqrt{9+16}=3+4$', why: 'The square root sign means the positive root only. And the root of a sum is not the sum of the roots: $\\sqrt{9+16}=\\sqrt{25}=5$.' },
    caps: 'Senior Phase Numbers 1.1 (number systems), 1.6 (squares, cubes and roots)',
    cue: /\birrational\b|perfect squares?\b|\\sqrt\[3\]/i,
    variants: ['between', 'root', 'cube', 'classify'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'between') {
        let n; do { n = ri(5, 140, rnd); } while (Number.isInteger(Math.sqrt(n)));
        const lo = Math.floor(Math.sqrt(n));
        return numQ(this.id, v, { key: `${n}`, val: lo, ans: String(lo), meta: { n },
          prompt: `$\\sqrt{${n}}$ lies between two consecutive whole numbers. What is the smaller one?`,
          hint: 'Find the perfect squares just below and just above the number.',
          steps: [`$${lo}^2=${lo * lo}$ and $${lo + 1}^2=${(lo + 1) * (lo + 1)}$.`, `$${lo * lo}<${n}<${(lo + 1) * (lo + 1)}$, so $${lo}<\\sqrt{${n}}<${lo + 1}$.`],
          traps: [{ val: Math.floor(n / 2), why: 'Halving is not square-rooting. Look for the perfect squares either side.' }, { val: lo + 1, why: 'That is the larger one.' }] });
      }
      if (v === 'root') {
        const a = ri(4, 15, rnd), n = a * a;
        return numQ(this.id, v, { key: `${n}`, val: a, ans: String(a), meta: { n },
          prompt: `Calculate $\\sqrt{${n}}$.`, hint: 'Which positive number squares to give this?',
          steps: [`$${a}^2=${n}$, so $\\sqrt{${n}}=${a}$.`],
          traps: [{ val: n / 2, why: 'Square root is not halving. Find the number that multiplies by itself to give it.' }, { val: -a, why: 'The square root sign means the positive root.' }] });
      }
      if (v === 'cube') {
        const a = ri(2, 6, rnd) * (rnd() < 0.5 ? -1 : 1), n = a * a * a;
        return numQ(this.id, v, { key: `${n}`, val: a, ans: String(a), meta: { n },
          prompt: `Calculate $\\sqrt[3]{${n}}$.`, hint: 'Which number, multiplied by itself three times, gives this? A cube root of a negative number is negative.',
          steps: [`$(${a})^3=${n}$, so $\\sqrt[3]{${n}}=${a}$.`],
          traps: [{ val: n / 3, why: 'A cube root is not dividing by 3.' }, { val: -a, why: 'Check the sign: the cube of a negative number is negative.' }] });
      }
      const items = [['\\sqrt{2}', false], ['\\pi', false], ['\\frac{3}{7}', true], ['0{,}25', true], ['\\sqrt{49}', true], ['\\sqrt{12}', false], ['-5', true], ['0{,}\\overline{3}', true]];
      const [tex, rational] = pick(items, rnd);
      return mcQ(this.id, v, rnd, { key: tex, prompt: `Is $${tex}$ rational or irrational?`, ansTex: rational ? '\\text{rational}' : '\\text{irrational}',
        hint: 'Can it be written as a fraction of two integers? Is its decimal ending or repeating?',
        steps: [rational ? `$${tex}$ can be written as a fraction of integers, so it is rational.` : `$${tex}$ has a decimal that never ends or repeats, so it is irrational.`],
        options: [{ tex: 'Rational', ok: rational, why: rational ? '' : 'Its decimal never ends and never repeats, so it cannot be a fraction of integers.' }, { tex: 'Irrational', ok: !rational, why: rational ? 'It can be written as a fraction of two integers (or simplifies to an integer).' : '' }] });
    },
  });

  node({
    id: 'g9-decimals-rounding',
    short: 'Round by looking at the next digit: 5 or more rounds up. Place the decimal comma by counting decimal places.',
    rule: '<p>To round to a number of decimal places, look at the <b>next</b> digit only: $5$ or more rounds up, less than $5$ leaves the digit.</p><p>When multiplying decimals, multiply as whole numbers, then give the answer as many decimal places as the two numbers have together: $0{,}3\\times0{,}4=0{,}12$.</p><p>Round only at the end of a calculation; rounding early changes the answer.</p>',
    example: { prompt: 'Round $7{,}3862$ to two decimal places.', steps: ['The second decimal place holds $8$; the next digit is $6$.', '$6\\geq5$, so round up: $7{,}39$.'] },
    mistake: { wrong: '$0{,}3\\times0{,}4=1{,}2$', why: 'Each factor has one decimal place, so the answer has two: $0{,}12$. Multiplying by a number less than 1 makes the answer smaller.' },
    caps: 'Senior Phase Numbers 1.2 and 1.4 (decimal fractions, rounding)',
    cue: /round(ed|ing)? (it )?(up|down)\b|decimal comma/i,
    variants: ['round2', 'round1', 'times', 'divide'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'round2' || v === 'round1') {
        const dp = v === 'round2' ? 2 : 1;
        let x; do { x = ri(1000, 99999, rnd) / 10000; } while (Math.round(x * 10 ** (dp + 1)) % 10 === 0);
        const val = Math.round(x * 10 ** dp + 1e-9) / 10 ** dp, cut = Math.floor(x * 10 ** dp) / 10 ** dp;
        const s = x.toFixed(4).replace('.', '{,}');
        return numQ(this.id, v, { key: `${x},${dp}`, val, ans: val.toFixed(dp), tol: 1e-6, meta: { x, dp },
          prompt: `Round $${s}$ to ${dp === 2 ? 'two decimal places' : 'one decimal place'}.`, hint: 'Look only at the digit just after the place you are rounding to.',
          steps: [`The digit after decimal place ${dp} is $${Math.floor(x * 10 ** (dp + 1)) % 10}$.`, `So the answer is $${val.toFixed(dp).replace('.', '{,}')}$.`],
          traps: [{ val: cut, why: 'You cut the digits off. If the next digit is 5 or more, round up.' }] });
      }
      if (v === 'times') {
        const a = ri(2, 9, rnd), b = ri(2, 9, rnd);
        return numQ(this.id, v, { key: `${a},${b}`, val: a * b / 100, ans: String(a * b / 100), meta: { a, b },
          prompt: `Calculate $0{,}${a}\\times0{,}${b}$ without a calculator.`, hint: 'Multiply as whole numbers, then count the decimal places in both numbers.',
          steps: [`$${a}\\times${b}=${a * b}$`, 'There are two decimal places altogether.', `$0{,}${a}\\times0{,}${b}=${String(a * b / 100).replace('.', '{,}')}$`],
          traps: [{ val: a * b / 10, why: 'Count the decimal places in both numbers: one each, so two in the answer.' }, { val: a * b, why: 'Put the decimal comma back: two decimal places.' }] });
      }
      const b = pick([2, 4, 5], rnd), q = ri(2, 30, rnd) / 10, a = r2(q * b);
      return numQ(this.id, v, { key: `${a},${b}`, val: q, ans: String(q), meta: { a, b },
        prompt: `Calculate $${String(a).replace('.', '{,}')}\\div${b}$.`, hint: 'Divide as usual and keep the decimal comma in line.',
        steps: [`$${String(a).replace('.', '{,}')}\\div${b}=${String(q).replace('.', '{,}')}$`, `Check: $${String(q).replace('.', '{,}')}\\times${b}=${String(a).replace('.', '{,}')}$`],
        traps: [{ val: q * 10, why: 'Check the place of the decimal comma: multiply back to test.' }] });
    },
  });

  node({
    id: 'g9-prime-factors',
    short: 'Write a number as a product of primes; the HCF takes the common primes, the LCM takes every prime at its highest power.',
    rule: '<p>Every whole number greater than 1 is a product of primes in exactly one way: $72=2^3\\times3^2$.</p><p>The <b>HCF</b> (highest common factor) multiplies the primes both numbers share, each at its lowest power. The <b>LCM</b> (lowest common multiple) multiplies every prime that appears, each at its highest power.</p><p>Prime factors make exponent work easy: $8^x=2^{3x}$ because $8=2^3$.</p>',
    example: { prompt: 'Find the HCF and LCM of $12$ and $18$.', steps: ['$12=2^2\\times3$ and $18=2\\times3^2$.', 'HCF $=2\\times3=6$ (lowest powers).', 'LCM $=2^2\\times3^2=36$ (highest powers).'] },
    mistake: { wrong: 'LCM of $12$ and $18$ is $12\\times18=216$', why: 'The product is a common multiple, but not the lowest. Take each prime once, at its highest power: $36$.' },
    caps: 'Senior Phase Numbers 1.1 (multiples and factors)',
    cue: /prime factors?|\bLCM\b|\bHCF\b|highest common factor|lowest common multiple/i,
    variants: ['hcf', 'lcm', 'power'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'hcf' || v === 'lcm') {
        let a, b; do { const g = ri(2, 12, rnd); a = g * ri(2, 7, rnd); b = g * ri(2, 7, rnd); } while (a === b || a > 90 || b > 90);
        const h = gcd(a, b), l = lcm(a, b);
        return v === 'hcf'
          ? numQ(this.id, v, { key: `${a},${b}`, val: h, ans: String(h), meta: { a, b }, prompt: `Find the HCF of $${a}$ and $${b}$.`, hint: 'Write both as products of primes and take the primes they share.', steps: [`The largest number that divides both $${a}$ and $${b}$ is $${h}$.`], traps: [{ val: l, why: 'That is the LCM. The HCF is the largest number that divides both.' }] })
          : numQ(this.id, v, { key: `${a},${b}`, val: l, ans: String(l), meta: { a, b }, prompt: `Find the LCM of $${a}$ and $${b}$.`, hint: 'Take every prime that appears, at its highest power.', steps: [`The smallest number that both $${a}$ and $${b}$ divide is $${l}$.`], traps: [{ val: a * b, why: 'The product is a common multiple, but not the lowest one.' }, { val: h, why: 'That is the HCF. The LCM is the smallest number both divide into.' }] });
      }
      const p = pick([2, 3, 5], rnd), q = p === 2 ? 3 : 2, m = ri(2, 4, rnd), k = ri(1, 3, rnd), n = p ** m * q ** k;
      return numQ(this.id, v, { key: `${n},${p}`, val: m, ans: String(m), meta: { n, p, m },
        prompt: `Write $${n}$ as a product of prime factors. What is the power of $${p}$?`, hint: `Keep dividing by ${p} until it no longer divides.`,
        steps: [`$${n}=${p}^{${m}}\\times${q}^{${k}}$`, `The power of $${p}$ is $${m}$.`],
        traps: [{ val: k, why: `That is the power of ${q}.` }] });
    },
  });

  node({
    id: 'g9-finance',
    short: 'A percentage is a fraction of 100. Simple interest grows by the same amount each year; compound interest grows on the growing amount.',
    rule: '<p>$x\\%$ of an amount is $\\frac{x}{100}\\times$ the amount. To increase by $x\\%$, multiply by $\\left(1+\\frac{x}{100}\\right)$; to decrease, by $\\left(1-\\frac{x}{100}\\right)$.</p><p>Simple interest: $A=P(1+in)$. Compound interest: $A=P(1+i)^n$, where $i$ is the rate as a decimal and $n$ the number of years.</p>',
    example: { prompt: 'R2 000 is invested at $8\\%$ p.a. compound interest for 2 years. Find the final amount.', steps: ['$A=2000(1+0{,}08)^2$', '$=2000\\times1{,}1664=$ R2 332,80'] },
    mistake: { wrong: 'Compound interest: $2000\\times0{,}08\\times2+2000=$ R2 320', why: 'That is simple interest. Compound interest adds interest on the interest: $2000(1{,}08)^2$.' },
    caps: 'Senior Phase Numbers 1.5 (financial mathematics)',
    cue: /simple interest|hire purchase|exchange rate/i,
    variants: ['percent', 'increase', 'simple', 'compound'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const P = ri(4, 40, rnd) * 100, r = pick([4, 5, 6, 8, 10, 12, 15], rnd), n = ri(2, 5, rnd);
      if (v === 'percent') return numQ(this.id, v, { key: `${P},${r}`, val: P * r / 100, ans: String(P * r / 100), meta: { P, r }, prompt: `Calculate $${r}\\%$ of R${P}.`, hint: 'Write the percentage as a fraction of 100 and multiply.', steps: [`$\\frac{${r}}{100}\\times${P}=${P * r / 100}$`, `R${P * r / 100}`], traps: [{ val: P / r, why: 'Divide by 100, then multiply by the percentage.' }, { val: P + P * r / 100, why: 'That is the increased amount. The question asks for the percentage only.' }] });
      if (v === 'increase') return numQ(this.id, v, { key: `${P},${r}`, val: r2(P * (1 + r / 100)), ans: String(r2(P * (1 + r / 100))), tol: 0.001, meta: { P, r }, prompt: `A price of R${P} increases by $${r}\\%$. What is the new price, in rand?`, hint: `Multiply by $1+\\frac{${r}}{100}$.`, steps: [`$${P}\\times${String(1 + r / 100).replace('.', '{,}')}=${r2(P * (1 + r / 100))}$`], traps: [{ val: P * r / 100, why: 'That is only the increase. Add it to the original price.' }, { val: P + r, why: 'Add r% of the price, not r rand.' }] });
      if (v === 'simple') { const A = r2(P * (1 + r / 100 * n)); return numQ(this.id, v, { key: `${P},${r},${n}`, val: A, ans: String(A), tol: 0.001, meta: { P, r, n }, prompt: `R${P} is invested at $${r}\\%$ p.a. simple interest for ${n} years. What is the final amount, in rand?`, hint: '$A=P(1+in)$', steps: [`$A=${P}(1+${String(r / 100).replace('.', '{,}')}\\times${n})=${A}$`], traps: [{ val: r2(P * (1 + r / 100) ** n), why: 'That is compound interest. Simple interest adds the same amount each year: $A=P(1+in)$.' }, { val: r2(P * r / 100 * n), why: 'That is only the interest. Add the original amount.' }] }); }
      const A = r2(P * (1 + r / 100) ** n);
      return numQ(this.id, 'compound', { key: `${P},${r},${n}`, val: A, ans: A.toFixed(2), tol: 0.0005, meta: { P, r, n }, prompt: `R${P} is invested at $${r}\\%$ p.a. compound interest for ${n} years. What is the final amount, in rand (to the nearest cent)?`, hint: '$A=P(1+i)^n$', steps: [`$A=${P}(1+${String(r / 100).replace('.', '{,}')})^{${n}}=${A.toFixed(2).replace('.', '{,}')}$`], traps: [{ val: r2(P * (1 + r / 100 * n)), why: 'That is simple interest. Compound interest earns interest on the interest: $A=P(1+i)^n$.' }] });
    },
  });

  node({
    id: 'g9-exponents',
    short: 'Same base: multiply means add the exponents, divide means subtract, a power of a power multiplies them.',
    rule: '<p>For the same base: $a^m\\times a^n=a^{m+n}$, $a^m\\div a^n=a^{m-n}$ and $(a^m)^n=a^{mn}$.</p><p>$a^0=1$ (for $a\\neq0$) and $a^{-n}=\\frac{1}{a^n}$: a negative exponent makes a reciprocal, not a negative number.</p><p>Scientific notation writes a number as $a\\times10^n$ with $1\\leq a<10$.</p>',
    example: { prompt: 'Simplify $\\frac{2^5\\times2^3}{2^4}$.', steps: ['$2^5\\times2^3=2^{8}$ (add the exponents)', '$2^8\\div2^4=2^4=16$ (subtract)'] },
    mistake: { wrong: '$2^{-3}=-8$', why: 'A negative exponent means the reciprocal: $2^{-3}=\\frac{1}{2^3}=\\frac18$. The answer stays positive.' },
    caps: 'Senior Phase Numbers 1.6 and Patterns, functions and algebra (exponents)',
    cue: /exponent laws?\b|laws of exponents|scientific notation/i,
    variants: ['product', 'power', 'negative', 'sci'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const m = ri(2, 9, rnd), n = ri(2, 6, rnd);
      if (v === 'product') { const k = ri(1, m + n - 1, rnd); return numQ(this.id, v, { key: `${m},${n},${k}`, val: m + n - k, ans: String(m + n - k), meta: { m, n, k }, prompt: `Simplify $\\frac{x^{${m}}\\times x^{${n}}}{x^{${k}}}$ to $x^p$. What is $p$?`, hint: 'Multiply: add the exponents. Divide: subtract.', steps: [`$x^{${m}}\\times x^{${n}}=x^{${m + n}}$`, `$x^{${m + n}}\\div x^{${k}}=x^{${m + n - k}}$`], traps: [{ val: m * n - k, why: 'When you multiply powers with the same base, add the exponents; do not multiply them.' }, { val: m + n + k, why: 'Dividing subtracts the exponents.' }] }); }
      if (v === 'power') return numQ(this.id, v, { key: `${m},${n}`, val: m * n, ans: String(m * n), meta: { m, n }, prompt: `Simplify $(y^{${m}})^{${n}}$ to $y^p$. What is $p$?`, hint: 'A power of a power multiplies the exponents.', steps: [`$(y^{${m}})^{${n}}=y^{${m}\\times${n}}=y^{${m * n}}$`], traps: [{ val: m + n, why: 'A power of a power multiplies the exponents: $(a^m)^n=a^{mn}$.' }, { val: m ** n, why: 'Multiply the exponents; do not raise one to the other.' }] });
      if (v === 'negative') { const b = pick([2, 3, 4, 5, 10], rnd), e = b === 10 ? ri(1, 3, rnd) : ri(1, 3, rnd), val = 1 / b ** e; return numQ(this.id, v, { key: `${b},${e}`, val, ans: `1/${b ** e}`, ansTex: `\\frac{1}{${b ** e}}`, meta: { b, e }, prompt: `Write $${b}^{-${e}}$ as a fraction.`, hint: 'A negative exponent makes a reciprocal.', steps: [`$${b}^{-${e}}=\\frac{1}{${b}^{${e}}}=\\frac{1}{${b ** e}}$`], traps: [{ val: -(b ** e), why: 'A negative exponent does not make the number negative; it makes the reciprocal.' }, { val: -b * e, why: 'The exponent is not a multiplier. $a^{-n}=\\frac{1}{a^n}$.' }] }); }
      const a = ri(11, 99, rnd) / 10, e = ri(3, 7, rnd), x = Math.round(a * 10 ** e);
      return numQ(this.id, 'sci', { key: `${x}`, val: e, ans: String(e), meta: { x }, prompt: `Write $${x}$ in scientific notation, $a\\times10^n$ with $1\\leq a<10$. What is $n$?`, hint: 'Move the decimal comma until one non-zero digit is in front of it; count the moves.', steps: [`$${x}=${String(a).replace('.', '{,}')}\\times10^{${e}}$`], traps: [{ val: e + 1, why: 'Count the places the comma moves, so that $1\\leq a<10$.' }] });
    },
  });

  node({
    id: 'g9-patterns',
    short: 'A constant difference makes a linear pattern, T_n = a + (n − 1)d; a constant ratio makes a geometric one.',
    rule: '<p>Look at how the terms change. If the same number is <b>added</b> each time (a constant difference $d$), the general term is $T_n=dn+c$; find $c$ from the first term.</p><p>If each term is <b>multiplied</b> by the same number (a constant ratio $r$), the next term is the last one times $r$.</p><p>$n$ is the position; $T_n$ is the term in that position.</p>',
    example: { prompt: 'Find the general term of $5;\\ 8;\\ 11;\\ 14;\\ \\ldots$', steps: ['The difference is $3$ each time, so $T_n=3n+c$.', '$T_1=3+c=5$, so $c=2$.', '$T_n=3n+2$. Check: $T_4=14$.'] },
    mistake: { wrong: '$T_n=n+3$ for $5;\\ 8;\\ 11$', why: 'The constant difference is the coefficient of $n$, not the number you add: $T_n=3n+2$.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.1 (numeric and geometric patterns)',
    cue: /constant (first )?difference|constant ratio/i,
    variants: ['term', 'tn', 'ratio', 'position'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const d = ri(2, 9, rnd) * (rnd() < 0.2 ? -1 : 1), a = ri(-5, 12, rnd), seq = [0, 1, 2, 3].map(i => a + i * d), list = seq.join(';\\ ');
      if (v === 'term') { const n = ri(10, 30, rnd), val = a + (n - 1) * d; return numQ(this.id, v, { key: `${a},${d},${n}`, val, ans: String(val), meta: { a, d, n }, prompt: `Find $T_{${n}}$ of $${list};\\ \\ldots$`, hint: 'Find the constant difference and write the general term first.', steps: [`$d=${d}$, so $T_n=${d}n${sgn(a - d)}$.`, `$T_{${n}}=${d}(${n})${sgn(a - d)}=${val}$`], traps: [{ val: a + n * d, why: 'The first term is $T_1$, so add the difference $n-1$ times.' }, { val: n * d, why: 'Use the general term $T_n=dn+c$, with $c$ from the first term.' }] }); }
      if (v === 'tn') return numQ(this.id, v, { key: `${a},${d}`, val: a - d, ans: String(a - d), meta: { a, d }, prompt: `The general term of $${list};\\ \\ldots$ is $T_n=${d}n+c$. Find $c$.`, hint: 'Put $n=1$: the first term.', steps: [`$T_1=${d}+c=${a}$`, `$c=${a - d}$`], traps: [{ val: a, why: 'Substitute $n=1$: $T_1=d+c$.' }] });
      if (v === 'position') { const n = ri(8, 25, rnd), val = a + (n - 1) * d; return numQ(this.id, v, { key: `${a},${d},${val}`, val: n, ans: String(n), meta: { a, d, val }, prompt: `Which term of $${list};\\ \\ldots$ is equal to $${val}$?`, hint: 'Write the general term and set it equal to the value.', steps: [`$T_n=${d}n${sgn(a - d)}=${val}$`, `$n=${n}$`], traps: [{ val: n - 1, why: 'Check with the general term: $T_1$ is the first term.' }] }); }
      const r = pick([2, 3, -2], rnd), b = ri(1, 5, rnd), g = [b, b * r, b * r * r, b * r ** 3];
      return numQ(this.id, 'ratio', { key: `${b},${r}`, val: b * r ** 4, ans: String(b * r ** 4), meta: { b, r }, prompt: `Find the next term: $${g.join(';\\ ')};\\ \\ldots$`, hint: 'Divide a term by the one before it.', steps: [`Each term is multiplied by $${r}$.`, `$${b * r ** 3}\\times${paren(r)}=${b * r ** 4}$`], traps: [{ val: g[3] + (g[3] - g[2]), why: 'The differences are not constant here; the ratio is. Multiply.' }] });
    },
  });
  const paren = n => (n < 0 ? `(${n})` : String(n));

  node({
    id: 'g9-functions-tables',
    short: 'A rule turns each input into exactly one output. Substitute the input for the variable, with brackets.',
    rule: '<p>A formula such as $y=3x-2$ is a rule: put an input value in place of $x$ and work out the output $y$.</p><p>Always put a substituted number in <b>brackets</b>: for $x=-4$, $x^2=(-4)^2=16$.</p><p>To go backwards (output to input), set the formula equal to the output and solve.</p>',
    example: { prompt: 'If $y=2x^2-3$, find $y$ when $x=-3$.', steps: ['$y=2(-3)^2-3$', '$=2(9)-3=15$'] },
    mistake: { wrong: '$2(-3)^2=(-6)^2=36$', why: 'Exponents come before multiplication: square $-3$ first, then multiply by $2$: $2\\times9=18$.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.2 (functions and relationships)',
    cue: /input value|output value/i,
    variants: ['linear', 'square', 'back', 'table'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const a = ri(2, 6, rnd) * (rnd() < 0.3 ? -1 : 1), b = ri(-9, 9, rnd) || 1, x = ri(-6, 6, rnd) || -2;
      if (v === 'linear') return numQ(this.id, v, { key: `${a},${b},${x}`, val: a * x + b, ans: String(a * x + b), meta: { a, b, x }, prompt: `If $y=${a}x${sgn(b)}$, find $y$ when $x=${x}$.`, hint: 'Replace $x$ by the number, in brackets.', steps: [`$y=${a}(${x})${sgn(b)}=${a * x + b}$`], traps: [{ val: a + x + b, why: '$${a}x$ means $${a}\\times x$.' }] });
      if (v === 'square') { const c = ri(1, 4, rnd), xs = -ri(2, 6, rnd); return numQ(this.id, v, { key: `${c},${b},${xs}`, val: c * xs * xs + b, ans: String(c * xs * xs + b), meta: { c, b, x: xs }, prompt: `If $y=${c === 1 ? '' : c}x^2${sgn(b)}$, find $y$ when $x=${xs}$.`, hint: 'Square the bracketed number first.', steps: [`$y=${c === 1 ? '' : c}(${xs})^2${sgn(b)}=${c}(${xs * xs})${sgn(b)}=${c * xs * xs + b}$`], traps: [{ val: -c * xs * xs + b, why: 'Use brackets: $(-k)^2$ is positive.' }, { val: (c * xs) ** 2 + b, why: 'Square first, then multiply by the coefficient.' }] }); }
      if (v === 'back') { const y = a * x + b; return numQ(this.id, v, { key: `${a},${b},${y}`, val: x, ans: String(x), meta: { a, b, y }, prompt: `If $y=${a}x${sgn(b)}$, find $x$ when $y=${y}$.`, hint: 'Set the formula equal to the output and solve.', steps: [`$${a}x${sgn(b)}=${y}$`, `$${a}x=${y - b}$`, `$x=${x}$`], traps: [{ val: a * y + b, why: 'You substituted the output as an input. Set the formula equal to it and solve for $x$.' }] }); }
      const xsx = [1, 2, 3, 4], ys = xsx.map(t => a * t + b);
      return numQ(this.id, 'table', { key: `${a},${b}`, val: a * 10 + b, ans: String(a * 10 + b), meta: { a, b }, prompt: `The table follows a linear rule. $x$: $1;\\ 2;\\ 3;\\ 4$ gives $y$: $${ys.join(';\\ ')}$. Find $y$ when $x=10$.`, hint: 'How much does $y$ change when $x$ goes up by 1? That is the coefficient of $x$.', steps: [`$y$ changes by $${a}$ each time, so $y=${a}x+c$.`, `$${a}(1)+c=${ys[0]}$, so $c=${b}$.`, `$y=${a}(10)${sgn(b)}=${a * 10 + b}$`], traps: [{ val: ys[3] + a, why: 'That is $x=5$. Use the rule for $x=10$.' }] });
    },
  });

  node({
    id: 'g9-expand',
    short: 'Multiply every term in one bracket by every term in the other, then collect like terms.',
    rule: '<p>$a(b+c)=ab+ac$: the term outside multiplies <b>every</b> term inside, with its sign.</p><p>$(x+a)(x+b)=x^2+(a+b)x+ab$: four products, then collect.</p><p>$(x+a)^2=x^2+2ax+a^2$. It is <b>not</b> $x^2+a^2$: the middle term comes from the two cross products.</p>',
    example: { prompt: 'Expand $(x-3)(x+5)$.', steps: ['$x\\cdot x+5x-3x-15$', '$=x^2+2x-15$'] },
    mistake: { wrong: '$(x+4)^2=x^2+16$', why: 'Write it out: $(x+4)(x+4)=x^2+4x+4x+16=x^2+8x+16$. The middle term is missing.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.4 (algebraic expressions: products)',
    cue: /distributive law|\bFOIL\b/,
    variants: ['coef', 'const', 'square', 'mono'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const a = (ri(1, 9, rnd)) * (rnd() < 0.5 ? -1 : 1), b = (ri(1, 9, rnd)) * (rnd() < 0.5 ? -1 : 1);
      if (v === 'coef') return numQ(this.id, v, { key: `${a},${b}`, val: a + b, ans: String(a + b), meta: { a, b }, prompt: `Expand $(x${sgn(a)})(x${sgn(b)})$. What is the coefficient of $x$?`, hint: 'The $x$ terms come from the outer and inner products.', steps: [`$x^2${sgn(b)}x${sgn(a)}x${sgn(a * b)}$`, `$=x^2${sgn(a + b)}x${sgn(a * b)}$`], traps: [{ val: a * b, why: 'That is the constant term. The coefficient of $x$ is $a+b$.' }] });
      if (v === 'const') return numQ(this.id, v, { key: `${a},${b}`, val: a * b, ans: String(a * b), meta: { a, b }, prompt: `Expand $(x${sgn(a)})(x${sgn(b)})$. What is the constant term?`, hint: 'Multiply the two numbers, with their signs.', steps: [`$${paren(a)}\\times${paren(b)}=${a * b}$`], traps: [{ val: a + b, why: 'That is the coefficient of $x$. The constant term is the product.' }, { val: -a * b, why: 'Check the signs.' }] });
      if (v === 'square') return numQ(this.id, v, { key: `${a}`, val: 2 * a, ans: String(2 * a), meta: { a }, prompt: `Expand $(x${sgn(a)})^2$. What is the coefficient of $x$?`, hint: 'Write it as two brackets and multiply out.', steps: [`$(x${sgn(a)})(x${sgn(a)})=x^2${sgn(a)}x${sgn(a)}x+${a * a}$`, `$=x^2${sgn(2 * a)}x+${a * a}$`], traps: [{ val: 0, why: 'There is a middle term: $(x+a)^2=x^2+2ax+a^2$.' }, { val: a, why: 'There are two cross products, so the middle term is $2a$.' }] });
      const k = ri(2, 6, rnd) * -1, c = ri(2, 9, rnd);
      return numQ(this.id, 'mono', { key: `${k},${c}`, val: k * -c, ans: String(k * -c), meta: { k, c }, prompt: `Expand $${k}(x-${c})$. What is the constant term?`, hint: 'The number outside multiplies every term inside, with its sign.', steps: [`$${k}\\cdot x+(${k})(-${c})=${k}x+${-k * c}$`], traps: [{ val: k * c, why: 'A negative times a negative is positive.' }, { val: -c, why: 'Multiply the second term too.' }] });
    },
  });

  node({
    id: 'g9-factorise',
    short: 'Factorising undoes expanding: take out the common factor first, then look for x² + bx + c or a difference of squares.',
    rule: '<p>Always take out the <b>highest common factor</b> first: $6x^2-9x=3x(2x-3)$.</p><p>For $x^2+bx+c$, find two numbers that <b>multiply</b> to $c$ and <b>add</b> to $b$: $x^2+7x+12=(x+3)(x+4)$.</p><p>A difference of two squares: $a^2-b^2=(a-b)(a+b)$. A sum of squares does not factorise this way.</p><p>Check by expanding your answer.</p>',
    example: { prompt: 'Factorise $x^2-2x-15$.', steps: ['Two numbers that multiply to $-15$ and add to $-2$: $-5$ and $3$.', '$x^2-2x-15=(x-5)(x+3)$', 'Check: $x^2+3x-5x-15$ ✓'] },
    mistake: { wrong: '$x^2+9=(x+3)(x-3)$', why: 'Expand to check: $(x+3)(x-3)=x^2-9$. A difference of squares needs a minus sign.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.4 (factorising)',
    cue: /difference of (two )?squares/i,
    variants: ['tri', 'dos', 'hcf', 'neg'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'tri' || v === 'neg') {
        let p, q; do { p = ri(1, 9, rnd); q = ri(1, 9, rnd) * (v === 'neg' ? -1 : 1); } while (p === -q || p === q);
        const hi = Math.max(p, q), b = p + q, c = p * q;
        return numQ(this.id, v, { key: `${p},${q}`, val: hi, ans: String(hi), meta: { p, q }, prompt: `$x^2${sgn(b)}x${sgn(c)}=(x+p)(x+q)$. Find the larger of $p$ and $q$.`, hint: `Two numbers that multiply to $${c}$ and add to $${b}$.`, steps: [`$${paren(p)}\\times${paren(q)}=${c}$ and $${paren(p)}+${paren(q)}=${b}$`, `$(x${sgn(p)})(x${sgn(q)})$, so the larger is $${hi}$.`], traps: [{ val: -hi, why: 'Check the signs by expanding.' }, { val: c, why: 'p and q multiply to the constant; they are not the constant.' }] });
      }
      if (v === 'dos') { const a = ri(2, 12, rnd), k = pick([1, 1, 4, 9], rnd), K = Math.sqrt(k); return numQ(this.id, v, { key: `${a},${k}`, val: a, ans: String(a), meta: { a, k }, prompt: `$${k === 1 ? '' : k}x^2-${a * a}=(${K === 1 ? '' : K}x-m)(${K === 1 ? '' : K}x+m)$. Find $m$.`, hint: 'A difference of two squares: $a^2-b^2=(a-b)(a+b)$.', steps: [`$${a * a}=${a}^2$, so $m=${a}$.`], traps: [{ val: a * a, why: 'Take the square root of the second term.' }, { val: a * a / 2, why: 'Take the square root, not half.' }] }); }
      const g = ri(2, 6, rnd), m = ri(2, 7, rnd), n = ri(1, 9, rnd); if (gcd(m, n) !== 1) return this.gen(rnd, 'hcf');
      return numQ(this.id, 'hcf', { key: `${g},${m},${n}`, val: g, ans: String(g), meta: { g, m, n }, prompt: `Factorise $${g * m}x^2-${g * n}x$ as $kx(${m}x-${n})$. Find $k$.`, hint: 'The highest common factor of the coefficients.', steps: [`$${g * m}x^2-${g * n}x=${g}x(${m}x-${n})$`], traps: [{ val: 1, why: 'Take out the highest common factor of the numbers too.' }] });
    },
  });

  node({
    id: 'g9-alg-fractions',
    short: 'Factorise first, then cancel common FACTORS. Never cancel terms that are added.',
    rule: '<p>An algebraic fraction simplifies like a number fraction: divide the top and the bottom by a common <b>factor</b>.</p><p>So factorise the numerator and the denominator completely first: $\\frac{x^2-9}{x+3}=\\frac{(x-3)(x+3)}{x+3}=x-3$ (for $x\\neq-3$).</p><p>You may only cancel something that multiplies the whole top and the whole bottom.</p>',
    example: { prompt: 'Simplify $\\frac{x^2+5x+6}{x+2}$.', steps: ['$x^2+5x+6=(x+2)(x+3)$', '$\\frac{(x+2)(x+3)}{x+2}=x+3$'] },
    mistake: { wrong: '$\\frac{x+6}{x}=6$ or $\\frac{x+6}{3}=x+2$', why: '$x$ and $3$ are not factors of the whole numerator; they are only part of a sum. Cancel factors, never terms.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.4 (simplifying algebraic fractions)',
    cue: /algebraic fraction|cancel (the )?common factor/i,
    variants: ['dos', 'tri', 'cancel'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const a = ri(1, 9, rnd), b = ri(1, 9, rnd) * (rnd() < 0.5 ? -1 : 1);
      if (v === 'dos') return mcQ(this.id, v, rnd, { key: `${a}`, prompt: `Simplify $\\frac{x^2-${a * a}}{x+${a}}$.`, ansTex: `x-${a}`, hint: 'Factorise the numerator first.', steps: [`$x^2-${a * a}=(x-${a})(x+${a})$`, `$\\frac{(x-${a})(x+${a})}{x+${a}}=x-${a}$`],
        options: [{ tex: `$x-${a}$`, ok: true }, { tex: `$x+${a}$`, ok: false, why: 'Factorise the top: $(x-a)(x+a)$; the $x+a$ cancels and $x-a$ is left.' }, { tex: `$x-${a * a}$`, ok: false, why: 'You cancelled terms, not factors. Factorise the top first.' }, { tex: `$x^2-${a}$`, ok: false, why: 'Only a common factor of the whole top and bottom can cancel.' }].filter((o, i, arr) => arr.findIndex(x => x.tex === o.tex) === i) });
      if (v === 'tri') { if (a === b || a === -b) return this.gen(rnd, 'tri'); return mcQ(this.id, v, rnd, { key: `${a},${b}`, prompt: `Simplify $\\frac{x^2${sgn(a + b)}x${sgn(a * b)}}{x${sgn(a)}}$.`, ansTex: `x${sgn(b)}`, hint: 'Factorise the trinomial, then cancel the common bracket.', steps: [`$x^2${sgn(a + b)}x${sgn(a * b)}=(x${sgn(a)})(x${sgn(b)})$`, `So the fraction is $x${sgn(b)}$.`],
        options: [{ tex: `$x${sgn(b)}$`, ok: true }, { tex: `$x${sgn(a + b)}$`, ok: false, why: 'Factorise the top into two brackets first.' }, { tex: `$x${sgn(a)}$`, ok: false, why: 'That is the factor that cancels. What is left is the other bracket.' }, { tex: `$x^2${sgn(b)}$`, ok: false, why: 'Only a common factor cancels.' }].filter((o, i, arr) => arr.findIndex(x => x.tex === o.tex) === i) }); }
      return mcQ(this.id, 'cancel', rnd, { key: `${a}`, prompt: `Which of these is equal to $\\frac{${a + 1}x+${(a + 1) * 2}}{${a + 1}}$?`, ansTex: 'x+2', hint: 'Take out the common factor on top first.', steps: [`$${a + 1}x+${(a + 1) * 2}=${a + 1}(x+2)$`, `$\\frac{${a + 1}(x+2)}{${a + 1}}=x+2$`],
        options: [{ tex: '$x+2$', ok: true }, { tex: `$x+${(a + 1) * 2}$`, ok: false, why: `The ${a + 1} divides both terms on top, not only the first.` }, { tex: `$${a + 1}x+2$`, ok: false, why: 'Divide every term by the common factor.' }, { tex: `$${(a + 1) * 3}x$`, ok: false, why: 'Unlike terms cannot be added together.' }] });
    },
  });

  node({
    id: 'g9-equations',
    short: 'Keep the equation balanced: do the same to both sides, undoing operations in reverse order.',
    rule: '<p>An equation is a balance: whatever you do to one side, do to the other.</p><p>Undo operations in reverse order: first remove brackets and fractions (multiply both sides by the LCD), collect $x$-terms on one side and numbers on the other, then divide by the coefficient.</p><p>Check your answer by substituting it back.</p>',
    example: { prompt: 'Solve $3(x-2)=2x+5$.', steps: ['$3x-6=2x+5$', '$3x-2x=5+6$', '$x=11$. Check: $3(9)=27=2(11)+5$ ✓'] },
    mistake: { wrong: '$2x+5=11\\Rightarrow 2x=16$', why: 'To move $+5$ across, subtract 5 from both sides: $2x=6$, so $x=3$.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.5 (equations)',
    cue: /additive inverse|multiplicative inverse/i,
    variants: ['two', 'brackets', 'both', 'fraction'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const x = ri(-8, 9, rnd) || 3, a = ri(2, 9, rnd), b = ri(-12, 12, rnd) || 4;
      if (v === 'two') return numQ(this.id, v, { key: `${a},${b},${x}`, val: x, ans: String(x), meta: { a, b, c: a * x + b }, prompt: `Solve for $x$: $${a}x${sgn(b)}=${a * x + b}$.`, hint: 'Undo the adding first, then the multiplying.', steps: [`$${a}x=${a * x + b}${sgn(-b)}=${a * x}$`, `$x=${x}$`], traps: [{ val: (a * x + 2 * b) / a, why: 'To undo $+b$, subtract $b$ from both sides.' }, { val: a * x + b - b - a, why: 'Divide by the coefficient, do not subtract it.' }] });
      if (v === 'brackets') { const c = a * (x + b); return numQ(this.id, v, { key: `${a},${b},${x}`, val: x, ans: String(x), meta: { a, b, c }, prompt: `Solve for $x$: $${a}(x${sgn(b)})=${c}$.`, hint: 'Expand the bracket, or divide both sides by the number outside.', steps: [`$x${sgn(b)}=${c / a}$`, `$x=${x}$`], traps: [{ val: c - b, why: 'The number outside multiplies the whole bracket. Divide by it first.' }, { val: (c - b) / a, why: 'Multiply both terms in the bracket: $${a}x${sgn(a * b)}$.' }] }); }
      if (v === 'both') { let c; do { c = ri(1, 8, rnd); } while (c === a); const d = a * x + b - c * x; return numQ(this.id, v, { key: `${a},${b},${c},${d}`, val: x, ans: String(x), meta: { a, b, c, d }, prompt: `Solve for $x$: $${a}x${sgn(b)}=${c === 1 ? '' : c}x${sgn(d)}$.`, hint: 'Collect the $x$-terms on one side and the numbers on the other.', steps: [`$${a}x-${c}x=${d}${sgn(-b)}$`, `$${a - c}x=${d - b}$`, `$x=${x}$`], traps: [{ val: (d + b) / (a - c), why: 'Moving $+b$ to the other side makes it $-b$.' }] }); }
      const k = pick([2, 3, 4, 5], rnd), xx = k * (ri(-5, 6, rnd) || 2), c = xx / k + b;
      return numQ(this.id, 'fraction', { key: `${k},${b},${c}`, val: xx, ans: String(xx), meta: { k, b, c }, prompt: `Solve for $x$: $\\frac{x}{${k}}${sgn(b)}=${c}$.`, hint: 'Undo the adding, then multiply both sides by the denominator.', steps: [`$\\frac{x}{${k}}=${c - b}$`, `$x=${k}\\times${paren(c - b)}=${xx}$`], traps: [{ val: (c - b) / k, why: 'To undo dividing by the denominator, multiply by it.' }, { val: k * c - b, why: 'Multiply every term by the denominator, or undo the adding first.' }] });
    },
  });

  node({
    id: 'g9-zero-product',
    short: 'If a product is zero, one of its factors is zero. Get zero on one side, factorise, then set each factor to zero.',
    rule: '<p>If $A\\times B=0$, then $A=0$ or $B=0$. This works only for <b>zero</b>.</p><p>So: move everything to one side so the other side is $0$, factorise, and set each factor equal to zero.</p><p>Do not divide both sides by $x$: you lose the solution $x=0$.</p>',
    example: { prompt: 'Solve $x^2=5x$.', steps: ['$x^2-5x=0$', '$x(x-5)=0$', '$x=0$ or $x=5$'] },
    mistake: { wrong: '$x^2=5x\\Rightarrow x=5$ (dividing by $x$)', why: 'Dividing by $x$ throws away $x=0$, which is also a solution. Factorise instead.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.5 (equations using the product of factors)',
    cue: /zero product|product of (the )?factors is zero/i,
    variants: ['roots', 'common', 'tri'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'roots') { const p = ri(1, 9, rnd) * (rnd() < 0.5 ? -1 : 1), q = ri(1, 9, rnd) * (rnd() < 0.5 ? -1 : 1); if (p === -q) return this.gen(rnd, 'roots'); return setQ(this.id, v, { key: `${p},${q}`, vals: [...new Set([p, q])], ans: `${p}; ${q}`, meta: { p, q }, prompt: `Solve for $x$: $(x${sgn(-p)})(x${sgn(-q)})=0$. Give every solution.`, hint: 'Set each factor equal to zero.', steps: [`$x${sgn(-p)}=0$ or $x${sgn(-q)}=0$`, `$x=${p}$ or $x=${q}$`], traps: [{ vals: [-p, -q], why: 'Set each bracket to zero: $x-a=0$ gives $x=a$. Check the signs.' }] }); }
      if (v === 'common') { const k = ri(2, 12, rnd); return setQ(this.id, v, { key: `${k}`, vals: [0, k], ans: `0; ${k}`, meta: { k }, prompt: `Solve for $x$: $x^2=${k}x$. Give every solution.`, hint: 'Get zero on one side and factorise. Do not divide by $x$.', steps: [`$x^2-${k}x=0$`, `$x(x-${k})=0$`, `$x=0$ or $x=${k}$`], traps: [{ vals: [k], why: 'Dividing by $x$ loses the solution $x=0$.' }] }); }
      let p, q; do { p = ri(1, 7, rnd); q = -ri(1, 7, rnd); } while (p === -q);
      return setQ(this.id, 'tri', { key: `${p},${q}`, vals: [p, q], ans: `${p}; ${q}`, meta: { p, q }, prompt: `Solve for $x$: $x^2${sgn(-(p + q))}x${sgn(p * q)}=0$. Give every solution.`, hint: 'Factorise the trinomial, then set each factor to zero.', steps: [`$(x${sgn(-p)})(x${sgn(-q)})=0$`, `$x=${p}$ or $x=${q}$`], traps: [{ vals: [-p, -q], why: 'From $(x-a)=0$ you get $x=a$: the sign changes.' }] });
    },
  });

  node({
    id: 'g9-linear-graphs',
    short: 'Gradient is rise over run; in y = mx + c, m is the gradient and c the y-intercept.',
    rule: '<p>The <b>gradient</b> of the line through $(x_1;y_1)$ and $(x_2;y_2)$ is $m=\\frac{y_2-y_1}{x_2-x_1}$: how much $y$ changes for each step of 1 in $x$.</p><p>In $y=mx+c$, $m$ is the gradient and $c$ is the $y$-intercept (put $x=0$). The $x$-intercept is where $y=0$.</p><p>Keep the order the same on top and bottom.</p>',
    example: { prompt: 'Find the gradient of the line through $(1;2)$ and $(4;11)$.', steps: ['$m=\\frac{11-2}{4-1}$', '$=\\frac{9}{3}=3$'] },
    mistake: { wrong: '$m=\\frac{4-1}{11-2}=\\frac13$', why: 'Gradient is the change in $y$ over the change in $x$, not the other way round.' },
    caps: 'Senior Phase Patterns, functions and algebra 2.3 (graphs) and Grade 9 linear graphs',
    cue: /rise over run/i,
    variants: ['grad', 'yint', 'xint', 'eq'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const m = (ri(1, 5, rnd)) * (rnd() < 0.4 ? -1 : 1), c = ri(-8, 8, rnd);
      if (v === 'grad') { const x1 = ri(-4, 3, rnd), dx = ri(1, 5, rnd), x2 = x1 + dx, y1 = m * x1 + c, y2 = m * x2 + c; return numQ(this.id, v, { key: `${x1},${y1},${x2},${y2}`, val: m, ans: String(m), meta: { x1, y1, x2, y2 }, prompt: `Find the gradient of the line through $(${x1};${y1})$ and $(${x2};${y2})$.`, hint: 'Change in $y$ divided by change in $x$, in the same order.', steps: [`$m=\\frac{${y2}-${paren(y1)}}{${x2}-${paren(x1)}}=\\frac{${y2 - y1}}{${dx}}=${m}$`], traps: [{ val: dx / (y2 - y1), why: 'Gradient is change in $y$ over change in $x$.' }, { val: -m, why: 'Keep the same order on top and bottom.' }] }); }
      if (v === 'yint') return numQ(this.id, v, { key: `${m},${c}`, val: c, ans: String(c), meta: { m, c }, prompt: `Where does $y=${m === 1 ? '' : m === -1 ? '-' : m}x${sgn(c)}$ cut the $y$-axis? Give the $y$-value.`, hint: 'On the $y$-axis, $x=0$.', steps: [`Put $x=0$: $y=${c}$.`], traps: [{ val: m, why: 'That is the gradient. The $y$-intercept is the constant term.' }] });
      if (v === 'xint') { const x0 = ri(-6, 6, rnd) || 2, cc = -m * x0; return numQ(this.id, v, { key: `${m},${cc}`, val: x0, ans: String(x0), meta: { m, c: cc }, prompt: `Where does $y=${m === 1 ? '' : m === -1 ? '-' : m}x${sgn(cc)}$ cut the $x$-axis? Give the $x$-value.`, hint: 'On the $x$-axis, $y=0$.', steps: [`$0=${m}x${sgn(cc)}$`, `$x=${x0}$`], traps: [{ val: cc, why: 'That is the $y$-intercept. For the $x$-intercept put $y=0$.' }, { val: -x0, why: 'Check the sign when you solve.' }] }); }
      const x1 = ri(-3, 3, rnd), y1 = m * x1 + c;
      return numQ(this.id, 'eq', { key: `${m},${x1},${y1}`, val: c, ans: String(c), meta: { m, x1, y1 }, prompt: `A line has gradient $${m}$ and passes through $(${x1};${y1})$. Its equation is $y=${m}x+c$. Find $c$.`, hint: 'Substitute the point into the equation.', steps: [`$${y1}=${m}(${x1})+c$`, `$c=${c}$`], traps: [{ val: y1, why: 'Substitute both coordinates and solve for $c$.' }] });
    },
  });

  node({
    id: 'g9-angles-lines',
    short: 'Angles on a straight line add to 180°; vertically opposite angles are equal; parallel lines give equal corresponding and alternate angles.',
    rule: '<p>Angles on a straight line add up to $180^\\circ$. Angles around a point add up to $360^\\circ$. Vertically opposite angles are equal.</p><p>When a transversal cuts two <b>parallel</b> lines: corresponding angles are equal, alternate angles are equal, and co-interior angles add up to $180^\\circ$.</p><p>Give the reason with every statement, and say "AB ∥ CD" when you use parallel lines.</p>',
    example: { prompt: 'In the figure AB ∥ CD and $\\hat1=118^\\circ$. Find $\\hat3$ and $\\hat2$.', steps: ['$\\hat3=\\hat1=118^\\circ$ (corresponding angles, AB ∥ CD)', '$\\hat2=\\hat1=118^\\circ$ (vertically opposite angles)'] },
    mistake: { wrong: 'Co-interior angles are equal', why: 'Co-interior angles (on the same side of the transversal, between the parallel lines) add up to $180^\\circ$. It is alternate and corresponding angles that are equal.' },
    caps: 'Senior Phase Space and shape 3.2 (geometry of straight lines)',
    cue: /co-int(erior)?\b|alt ∠s|corr ∠s|vert opp ∠s|∠s on a str line/i,
    variants: ['straight', 'vopp', 'coint', 'alt', 'reason'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const x = ri(35, 145, rnd);
      if (v === 'straight') return numQ(this.id, v, { key: `${x}`, val: 180 - x, ans: String(180 - x), meta: { x }, prompt: `Two angles lie next to each other on a straight line. One is $${x}^\\circ$. Find the other, in degrees.`, hint: 'Angles on a straight line add up to $180^\\circ$.', steps: [`$180^\\circ-${x}^\\circ=${180 - x}^\\circ$ (angles on a straight line)`], traps: [{ val: 360 - x, why: 'Angles on a straight line add up to $180^\\circ$; $360^\\circ$ is around a point.' }, { val: 90 - x, why: 'Use $180^\\circ$ for a straight line.' }] });
      if (v === 'vopp') return numQ(this.id, v, { key: `${x}`, val: x, ans: String(x), meta: { x }, prompt: `Two straight lines cross. One of the four angles is $${x}^\\circ$. Find the angle vertically opposite it, in degrees.`, hint: 'Vertically opposite angles are equal.', steps: [`It equals $${x}^\\circ$ (vertically opposite angles).`], traps: [{ val: 180 - x, why: 'That is the angle next to it on the straight line. The vertically opposite angle is equal.' }] });
      if (v === 'coint') return numQ(this.id, v, { key: `${x}`, val: 180 - x, ans: String(180 - x), meta: { x }, prompt: `AB ∥ CD and a transversal cuts both. A co-interior angle at AB is $${x}^\\circ$. Find the co-interior angle at CD, in degrees.`, hint: 'Co-interior angles between parallel lines add up to $180^\\circ$.', steps: [`$180^\\circ-${x}^\\circ=${180 - x}^\\circ$ (co-interior angles, AB ∥ CD)`], traps: [{ val: x, why: 'Co-interior angles are supplementary, not equal.' }] });
      if (v === 'alt') return numQ(this.id, v, { key: `${x}`, val: x, ans: String(x), meta: { x }, prompt: `AB ∥ CD and a transversal cuts both. An alternate angle at AB is $${x}^\\circ$. Find the alternate angle at CD, in degrees.`, hint: 'Alternate angles between parallel lines are equal.', steps: [`It equals $${x}^\\circ$ (alternate angles, AB ∥ CD).`], traps: [{ val: 180 - x, why: 'Alternate angles are equal; it is co-interior angles that add to $180^\\circ$.' }] });
      const which = pick([['equal', 'corresponding angles'], ['equal', 'alternate angles'], ['add up to $180^\\circ$', 'co-interior angles']], rnd);
      return mcQ(this.id, 'reason', rnd, { key: which[1], prompt: `Two parallel lines are cut by a transversal. Which pair of angles ${which[0] === 'equal' ? 'are always equal' : 'always add up to $180^\\circ$'} AND lie ${which[1] === 'corresponding angles' ? 'in matching positions at the two lines' : which[1] === 'alternate angles' ? 'on opposite sides of the transversal, between the lines' : 'on the same side of the transversal, between the lines'}?`, ansTex: which[1], hint: 'Picture the F, Z and C shapes.', steps: [`They are ${which[1]}.`],
        options: [{ tex: 'Corresponding angles', ok: which[1] === 'corresponding angles', why: 'Corresponding angles sit in matching positions (an F shape).' }, { tex: 'Alternate angles', ok: which[1] === 'alternate angles', why: 'Alternate angles lie on opposite sides of the transversal, between the lines (a Z shape).' }, { tex: 'Co-interior angles', ok: which[1] === 'co-interior angles', why: 'Co-interior angles lie on the same side, between the lines (a C shape), and add to $180^\\circ$.' }] });
    },
  });

  node({
    id: 'g9-triangles',
    short: 'The angles of a triangle add to 180°; an exterior angle equals the two opposite interior angles; equal sides face equal angles.',
    rule: '<p>The interior angles of a triangle add up to $180^\\circ$.</p><p>An <b>exterior angle</b> equals the sum of the two interior angles opposite it.</p><p>In an <b>isosceles</b> triangle the angles opposite the equal sides are equal (and the converse). An equilateral triangle has three $60^\\circ$ angles.</p>',
    example: { prompt: 'In △ABC, AB = AC and $\\hat A=40^\\circ$. Find $\\hat B$.', steps: ['$\\hat B=\\hat C$ (angles opposite equal sides)', '$\\hat B+\\hat C=180^\\circ-40^\\circ=140^\\circ$ (angles in a triangle)', '$\\hat B=70^\\circ$'] },
    mistake: { wrong: 'The exterior angle is $180^\\circ$ minus the two opposite angles', why: 'The exterior angle EQUALS the sum of the two opposite interior angles. $180^\\circ$ minus the sum gives the third interior angle.' },
    caps: 'Senior Phase Space and shape 3.1 (geometry of 2D shapes: triangles)',
    cue: /sum of (the )?∠s (in|of) (a )?△|ext ∠ of (a )?△|∠s opp (equal|=) sides/i,
    variants: ['third', 'ext', 'iso', 'isoapex'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      let a = ri(25, 85, rnd), b = ri(25, 85, rnd);
      if (v === 'third') return numQ(this.id, v, { key: `${a},${b}`, val: 180 - a - b, ans: String(180 - a - b), meta: { a, b }, prompt: `Two angles of a triangle are $${a}^\\circ$ and $${b}^\\circ$. Find the third angle, in degrees.`, hint: 'The angles of a triangle add up to $180^\\circ$.', steps: [`$180^\\circ-${a}^\\circ-${b}^\\circ=${180 - a - b}^\\circ$ (angles in a triangle)`], traps: [{ val: 360 - a - b, why: 'A triangle\u2019s angles add up to $180^\\circ$, not $360^\\circ$.' }, { val: a + b, why: 'That is the exterior angle at the third vertex.' }] });
      if (v === 'ext') return numQ(this.id, v, { key: `${a},${b}`, val: a + b, ans: String(a + b), meta: { a, b }, prompt: `Two interior angles of a triangle are $${a}^\\circ$ and $${b}^\\circ$. Find the exterior angle at the third vertex, in degrees.`, hint: 'An exterior angle equals the two opposite interior angles added.', steps: [`$${a}^\\circ+${b}^\\circ=${a + b}^\\circ$ (exterior angle of a triangle)`], traps: [{ val: 180 - a - b, why: 'That is the interior angle at the third vertex. The exterior angle is its supplement: the sum of the other two.' }] });
      if (v === 'iso') { const apex = 2 * ri(10, 70, rnd); return numQ(this.id, v, { key: `${apex}`, val: (180 - apex) / 2, ans: String((180 - apex) / 2), meta: { apex }, prompt: `In △PQR, PQ = PR and $\\hat P=${apex}^\\circ$. Find $\\hat Q$, in degrees.`, hint: 'The angles opposite the equal sides are equal.', steps: [`$\\hat Q=\\hat R$ (angles opposite equal sides)`, `$2\\hat Q=180^\\circ-${apex}^\\circ$`, `$\\hat Q=${(180 - apex) / 2}^\\circ$`], traps: [{ val: apex, why: 'The equal angles are opposite the equal sides: at Q and R, not at P.' }, { val: 180 - apex, why: 'That is $\\hat Q+\\hat R$. Halve it.' }] }); }
      const base = ri(30, 80, rnd);
      return numQ(this.id, 'isoapex', { key: `${base}`, val: 180 - 2 * base, ans: String(180 - 2 * base), meta: { base }, prompt: `In △KLM, KL = KM and $\\hat L=${base}^\\circ$. Find $\\hat K$, in degrees.`, hint: 'First find $\\hat M$: it is opposite a side equal to the one opposite $\\hat L$.', steps: [`$\\hat M=\\hat L=${base}^\\circ$ (angles opposite equal sides)`, `$\\hat K=180^\\circ-2(${base}^\\circ)=${180 - 2 * base}^\\circ$ (angles in a triangle)`], traps: [{ val: 180 - base, why: 'Both base angles are equal; subtract both.' }, { val: base, why: 'The equal angles are at L and M.' }] });
    },
  });

  node({
    id: 'g9-quadrilaterals',
    short: 'Know each quadrilateral by its sides, angles and diagonals: a parallelogram’s diagonals bisect each other; a rhombus’s are perpendicular.',
    rule: '<p>The angles of a quadrilateral add up to $360^\\circ$.</p><p>A <b>parallelogram</b> has both pairs of opposite sides parallel and equal, opposite angles equal, and diagonals that bisect each other. A <b>rectangle</b> is a parallelogram with right angles (diagonals equal). A <b>rhombus</b> is a parallelogram with four equal sides (diagonals perpendicular). A <b>square</b> is both.</p><p>A <b>kite</b> has two pairs of equal adjacent sides; one diagonal bisects the other at right angles.</p>',
    example: { prompt: 'PQRS is a parallelogram with $\\hat P=65^\\circ$. Find $\\hat Q$ and $\\hat R$.', steps: ['$\\hat Q=180^\\circ-65^\\circ=115^\\circ$ (co-interior angles, PS ∥ QR)', '$\\hat R=\\hat P=65^\\circ$ (opposite angles of a parallelogram)'] },
    mistake: { wrong: 'The diagonals of every parallelogram are equal', why: 'Only a rectangle (and so a square) has equal diagonals. A parallelogram’s diagonals bisect each other.' },
    caps: 'Senior Phase Space and shape 3.1 (geometry of 2D shapes: quadrilaterals)',
    cue: /diagonals (of a parallelogram )?bisect|opp ∠s of \|\|m/i,
    variants: ['adj', 'opp', 'sum', 'prop'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const x = ri(50, 130, rnd);
      if (v === 'adj') return numQ(this.id, v, { key: `${x}`, val: 180 - x, ans: String(180 - x), meta: { x }, prompt: `ABCD is a parallelogram and $\\hat A=${x}^\\circ$. Find $\\hat B$, in degrees.`, hint: 'AD ∥ BC, so $\\hat A$ and $\\hat B$ are co-interior.', steps: [`$\\hat B=180^\\circ-${x}^\\circ=${180 - x}^\\circ$ (co-interior angles, AD ∥ BC)`], traps: [{ val: x, why: 'That is the opposite angle, $\\hat C$. Neighbouring angles add to $180^\\circ$.' }] });
      if (v === 'opp') return numQ(this.id, v, { key: `${x}`, val: x, ans: String(x), meta: { x }, prompt: `ABCD is a parallelogram and $\\hat A=${x}^\\circ$. Find $\\hat C$, in degrees.`, hint: 'Opposite angles of a parallelogram are equal.', steps: [`$\\hat C=\\hat A=${x}^\\circ$ (opposite angles of a parallelogram)`], traps: [{ val: 180 - x, why: 'That is a neighbouring angle. Opposite angles are equal.' }] });
      if (v === 'sum') { const a = ri(60, 120, rnd), b = ri(60, 120, rnd), c = ri(60, 110, rnd); if (a + b + c >= 330) return this.gen(rnd, 'sum'); return numQ(this.id, v, { key: `${a},${b},${c}`, val: 360 - a - b - c, ans: String(360 - a - b - c), meta: { a, b, c }, prompt: `Three angles of a quadrilateral are $${a}^\\circ$, $${b}^\\circ$ and $${c}^\\circ$. Find the fourth, in degrees.`, hint: 'The angles of a quadrilateral add up to $360^\\circ$.', steps: [`$360^\\circ-${a}^\\circ-${b}^\\circ-${c}^\\circ=${360 - a - b - c}^\\circ$`], traps: [{ val: 180 - a - b - c, why: 'A quadrilateral\u2019s angles add up to $360^\\circ$.' }] }); }
      const facts = [['Its diagonals bisect each other at right angles.', 'Rhombus'], ['Its diagonals are equal and bisect each other, and no two neighbouring sides need be equal.', 'Rectangle'], ['Its diagonals bisect each other but need not be equal or perpendicular.', 'Parallelogram'], ['Exactly one pair of opposite sides is parallel.', 'Trapezium']];
      const [fact, ans] = pick(facts, rnd);
      return mcQ(this.id, 'prop', rnd, { key: ans, prompt: `Which quadrilateral is described? ${fact}`, ansTex: ans, hint: 'Think about the diagonals of each shape.', steps: [`That is a ${ans.toLowerCase()}.`],
        options: ['Rhombus', 'Rectangle', 'Parallelogram', 'Trapezium'].map(t => ({ tex: t, ok: t === ans, why: t === ans ? '' : `A ${t.toLowerCase()} does not fit every part of that description.` })) });
    },
  });

  node({
    id: 'g9-congruence',
    short: 'Two triangles are congruent by SSS, SAS (included angle), AAS or RHS. AAA and SSA do not prove it.',
    rule: '<p>Congruent triangles are identical in shape and size. Four conditions prove it:</p><ul><li><b>SSS</b>: three pairs of equal sides;</li><li><b>SAS</b>: two sides and the angle <b>between</b> them;</li><li><b>AAS</b> (or SAA): two angles and a side in the same position;</li><li><b>RHS</b>: a right angle, the hypotenuse and one other side.</li></ul><p>Three equal angles (AAA) give the same shape but not the same size. Two sides with an angle that is not between them (SSA) do not prove it either.</p><p>Name the triangles with matching vertices in the same order: △ABC ≡ △DEF means A↔D, B↔E, C↔F.</p>',
    example: { prompt: 'AB = DE, BC = EF and $\\hat B=\\hat E$. Are the triangles congruent?', steps: ['The equal angle is between the two pairs of equal sides.', '△ABC ≡ △DEF (SAS).'] },
    mistake: { wrong: 'All three angles equal, so the triangles are congruent (AAA)', why: 'Equal angles only make the triangles similar: one can be an enlargement of the other.' },
    caps: 'Senior Phase Space and shape 3.1 (congruent triangles)',
    cue: /≡|congruen|\b(SAS|SSS|AAS|S∠S|∠∠S)\b|\((RHS|90°HS)\)/,  // not a bare RHS: an identity's right-hand side
    variants: ['which', 'notone', 'match'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const opts = c => ['SSS', 'SAS', 'AAS', 'RHS'].map(t => ({ tex: t, ok: t === c, why: t === c ? '' : ({ SSS: 'SSS needs three pairs of equal sides.', SAS: 'SAS needs the angle between the two sides.', AAS: 'AAS needs two pairs of equal angles.', RHS: 'RHS needs a right angle and the hypotenuse.' })[t] }));
      if (v === 'which') {
        const cases = [['AB = DE, BC = EF and CA = FD', 'SSS'], ['AB = DE, AC = DF and $\\hat A=\\hat D$', 'SAS'], ['$\\hat A=\\hat D$, $\\hat B=\\hat E$ and BC = EF', 'AAS'], ['$\\hat B=\\hat E=90^\\circ$, AC = DF and AB = DE', 'RHS']];
        const [given, c] = pick(cases, rnd);
        return mcQ(this.id, v, rnd, { key: c, prompt: `In △ABC and △DEF: ${given}. Which condition proves △ABC ≡ △DEF?`, ansTex: c, hint: 'Count sides and angles, and check where the angle sits.', steps: [`△ABC ≡ △DEF (${c})`], options: opts(c) });
      }
      if (v === 'notone') return mcQ(this.id, v, rnd, { key: 'not', prompt: 'Which of these does NOT prove that two triangles are congruent?', ansTex: '\\text{AAA}', hint: 'Which one could give an enlargement?', steps: ['Three equal angles fix the shape but not the size.'],
        options: [{ tex: 'AAA (three pairs of equal angles)', ok: true }, { tex: 'SSS', ok: false, why: 'SSS is a congruence condition.' }, { tex: 'SAS (included angle)', ok: false, why: 'SAS with the included angle is a congruence condition.' }, { tex: 'RHS', ok: false, why: 'RHS is a congruence condition.' }] });
      return mcQ(this.id, 'match', rnd, { key: 'match', prompt: '△PQR ≡ △XYZ. Which side is equal to QR?', ansTex: 'YZ', hint: 'Matching letters are in the same positions: P↔X, Q↔Y, R↔Z.', steps: ['Q↔Y and R↔Z, so QR = YZ.'],
        options: [{ tex: 'YZ', ok: true }, { tex: 'XY', ok: false, why: 'XY matches PQ.' }, { tex: 'XZ', ok: false, why: 'XZ matches PR.' }] });
    },
  });

  node({
    id: 'g9-similarity',
    short: 'Similar triangles have equal angles and sides in the same ratio; find the scale factor from one pair of matching sides.',
    rule: '<p>Two triangles are <b>similar</b> when their angles are equal in pairs. Then their matching sides are in proportion: every side is multiplied by the same <b>scale factor</b>.</p><p>Match the sides by the equal angles they face. Then $\\frac{\\text{new side}}{\\text{old side}}$ is the same for every pair.</p><p>This is why the trigonometric ratios work: in every right triangle with the same acute angle, $\\frac{\\text{opposite}}{\\text{hypotenuse}}$ is the same number.</p>',
    example: { prompt: '△ABC ||| △DEF with AB = 4, AC = 3 and DE = 8. Find DF.', steps: ['Scale factor $=\\frac{DE}{AB}=\\frac84=2$', '$DF=2\\times AC=2\\times3=6$'] },
    mistake: { wrong: 'AB = 4 becomes DE = 8, so AC = 3 becomes DF = 7 (add 4)', why: 'Similar shapes multiply: the scale factor is $8\\div4=2$, so DF $=3\\times2=6$.' },
    caps: 'Senior Phase Space and shape 3.1 (similar triangles)',
    cue: /\|\|\||similar triangles?|sides in proportion|equiangular/i,
    variants: ['side', 'factor', 'down', 'cond'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const k = pick([2, 3, 1.5, 2.5], rnd), a = ri(2, 9, rnd) * 2, b = ri(2, 9, rnd) * 2;
      if (v === 'side') return numQ(this.id, v, { key: `${a},${b},${k}`, val: b * k, ans: String(b * k), meta: { a, b, k }, prompt: `△ABC ||| △DEF with AB = ${a}, AC = ${b} and DE = ${a * k}. Find DF.`, hint: 'Find the scale factor from AB and DE first.', steps: [`Scale factor $=\\frac{${a * k}}{${a}}=${k}$`, `DF $=${k}\\times${b}=${b * k}$`], traps: [{ val: b + a * k - a, why: 'Similar sides multiply by the scale factor; they do not add the same amount.' }] });
      if (v === 'factor') return numQ(this.id, v, { key: `${a},${k}`, val: k, ans: String(k), meta: { a, k }, prompt: `△PQR ||| △STU with PQ = ${a} and ST = ${a * k}. What is the scale factor from △PQR to △STU?`, hint: 'New side divided by old side.', steps: [`$\\frac{${a * k}}{${a}}=${k}$`], traps: [{ val: 1 / k, why: 'From △PQR to △STU: divide the new side by the old one.' }, { val: a * k - a, why: 'The scale factor multiplies; it is a ratio, not a difference.' }] });
      if (v === 'down') return numQ(this.id, v, { key: `${a},${b},${k}`, val: b, ans: String(b), meta: { a, b, k }, prompt: `△ABC ||| △DEF with DE = ${a * k}, DF = ${b * k} and AB = ${a}. Find AC.`, hint: 'Going from the bigger triangle to the smaller one, divide by the scale factor.', steps: [`Scale factor from △ABC to △DEF $=\\frac{${a * k}}{${a}}=${k}$`, `AC $=\\frac{${b * k}}{${k}}=${b}$`], traps: [{ val: b * k * k, why: 'Going to the smaller triangle, divide by the scale factor.' }] });
      return mcQ(this.id, 'cond', rnd, { key: 'cond', prompt: 'Two triangles have their three angles equal in pairs. What can you conclude?', ansTex: '\\text{similar}', hint: 'Equal angles fix the shape, not the size.', steps: ['They are similar: same shape, sides in proportion.'],
        options: [{ tex: 'They are similar', ok: true }, { tex: 'They are congruent', ok: false, why: 'Equal angles do not fix the size: one can be an enlargement.' }, { tex: 'Nothing', ok: false, why: 'Equal angles always make triangles similar.' }] });
    },
  });

  node({
    id: 'g9-surface-volume',
    short: 'Volume of a prism or cylinder is base area times height; surface area adds the areas of every face.',
    rule: '<p>For any <b>right prism</b> (and a cylinder): volume $=$ area of the base $\\times$ height. A rectangular box: $V=l\\times b\\times h$. A cylinder: $V=\\pi r^2h$.</p><p><b>Surface area</b> is the total area of all the faces: unfold the solid into a net and add the pieces. A box: $2(lb+lh+bh)$. A closed cylinder: $2\\pi r^2+2\\pi rh$.</p><p>Units: area in square units (cm²), volume in cubic units (cm³). $1\\text{ cm}^3=1\\text{ ml}$.</p>',
    example: { prompt: 'A box is 5 cm by 4 cm by 3 cm. Find its volume and surface area.', steps: ['$V=5\\times4\\times3=60$ cm³', '$A=2(5\\times4+5\\times3+4\\times3)=2(47)=94$ cm²'] },
    mistake: { wrong: 'Surface area of a box $=l\\times b\\times h$', why: 'That is the volume. Surface area adds the areas of the six faces.' },
    caps: 'Senior Phase Measurement 4.2 (surface area and volume of 3D objects)',
    cue: /surface area|volume of (a |the )?(prism|cylinder|box)|\\pi r\^2 ?h/i,
    variants: ['prism', 'cyl', 'surface', 'triprism'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'prism' || v === 'cyl') return F.BY_ID['g9-area-perimeter'].gen.call(this, rnd, v);
      if (v === 'surface') { const l = ri(2, 10, rnd), b = ri(2, 8, rnd), h = ri(2, 9, rnd), A = 2 * (l * b + l * h + b * h); return numQ(this.id, v, { key: `${l},${b},${h}`, val: A, ans: String(A), meta: { l, b, h }, prompt: `A closed rectangular box is $${l}$ cm long, $${b}$ cm wide and $${h}$ cm high. Calculate its total surface area in cm².`, hint: 'Six faces, in three matching pairs.', steps: [`$A=2(${l}\\times${b}+${l}\\times${h}+${b}\\times${h})$`, `$=2(${l * b}+${l * h}+${b * h})=${A}$ cm²`], traps: [{ val: l * b * h, why: 'That is the volume. Add the areas of the faces.' }, { val: l * b + l * h + b * h, why: 'There are two of each face: double it.' }] }); }
      let b, h, L; do { b = ri(2, 10, rnd); h = ri(2, 10, rnd); L = ri(3, 12, rnd); } while ((b * h) % 2);
      return numQ(this.id, 'triprism', { key: `${b},${h},${L}`, val: b * h / 2 * L, ans: String(b * h / 2 * L), meta: { b, h, L }, prompt: `A triangular prism has a triangular base with base $${b}$ cm and perpendicular height $${h}$ cm. The prism is $${L}$ cm long. Calculate its volume in cm³.`, hint: 'Volume is the area of the triangular end times the length.', steps: [`Area of the triangle $=\\frac12(${b})(${h})=${b * h / 2}$ cm²`, `$V=${b * h / 2}\\times${L}=${b * h / 2 * L}$ cm³`], traps: [{ val: b * h * L, why: 'The end is a triangle: its area is half base times height.' }] });
    },
  });

  node({
    id: 'g9-transformations',
    short: 'Reflect in the x-axis: (x; y) → (x; −y). In the y-axis: (−x; y). In y = x: swap, (y; x). A translation adds to each coordinate.',
    rule: '<p>On the Cartesian plane:</p><ul><li>reflection in the $x$-axis: $(x;y)\\to(x;-y)$;</li><li>reflection in the $y$-axis: $(x;y)\\to(-x;y)$;</li><li>reflection in the line $y=x$: $(x;y)\\to(y;x)$;</li><li>a translation $a$ right and $b$ up: $(x;y)\\to(x+a;y+b)$;</li><li>an enlargement by scale factor $k$ from the origin: $(x;y)\\to(kx;ky)$.</li></ul><p>Reflecting a graph in $y=x$ swaps $x$ and $y$: that is how an inverse function is drawn.</p>',
    example: { prompt: 'Reflect $P(3;2)$ in the line $y=x$.', steps: ['Swap the coordinates.', '$P\'(2;3)$'] },
    mistake: { wrong: 'Reflection in the $x$-axis: $(3;2)\\to(-3;2)$', why: 'Reflecting in the $x$-axis flips the point up or down, so the $y$-coordinate changes sign: $(3;-2)$.' },
    caps: 'Senior Phase Space and shape 3.4 (transformation geometry)',
    cue: /reflect(ed|ion)? in the (x|y)-axis|reflect(ed|ion)? in (the line )?y ?= ?x|translat(ed|ion) of/i,
    variants: ['xaxis', 'yaxis', 'yx', 'trans', 'enlarge'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      let x = ri(-7, 7, rnd) || 3, y = ri(-7, 7, rnd) || -2; if (x === y) y = x + 1;
      if (v === 'xaxis') return numQ(this.id, v, { key: `${x},${y}`, val: -y, ans: String(-y), meta: { x, y }, prompt: `$A(${x};${y})$ is reflected in the $x$-axis. What is the $y$-coordinate of its image?`, hint: 'Reflection in the $x$-axis flips up and down.', steps: [`$(${x};${y})\\to(${x};${-y})$`], traps: [{ val: y, why: 'The $y$-coordinate changes sign in the $x$-axis.' }] });
      if (v === 'yaxis') return numQ(this.id, v, { key: `${x},${y}`, val: -x, ans: String(-x), meta: { x, y }, prompt: `$A(${x};${y})$ is reflected in the $y$-axis. What is the $x$-coordinate of its image?`, hint: 'Reflection in the $y$-axis flips left and right.', steps: [`$(${x};${y})\\to(${-x};${y})$`], traps: [{ val: x, why: 'The $x$-coordinate changes sign in the $y$-axis.' }] });
      if (v === 'yx') return numQ(this.id, v, { key: `${x},${y}`, val: y, ans: String(y), meta: { x, y }, prompt: `$A(${x};${y})$ is reflected in the line $y=x$. What is the $x$-coordinate of its image?`, hint: 'Reflection in $y=x$ swaps the coordinates.', steps: [`$(${x};${y})\\to(${y};${x})$`], traps: [{ val: x, why: 'Reflecting in $y=x$ swaps the coordinates.' }, { val: -y, why: 'Swap the coordinates; the signs stay.' }] });
      if (v === 'trans') { const a = ri(-5, 5, rnd) || 2, b = ri(-5, 5, rnd) || -3; return numQ(this.id, v, { key: `${x},${y},${a},${b}`, val: y + b, ans: String(y + b), meta: { x, y, a, b }, prompt: `$A(${x};${y})$ is moved ${Math.abs(a)} unit${Math.abs(a) === 1 ? '' : 's'} ${a > 0 ? 'right' : 'left'} and ${Math.abs(b)} unit${Math.abs(b) === 1 ? '' : 's'} ${b > 0 ? 'up' : 'down'}. What is the $y$-coordinate of its image?`, hint: 'Up and down change the $y$-coordinate.', steps: [`$(${x};${y})\\to(${x + a};${y + b})$`], traps: [{ val: y + a, why: 'Left and right change $x$; up and down change $y$.' }, { val: y - b, why: 'Up adds, down subtracts.' }] }); }
      const k = pick([2, 3, 0.5], rnd);
      return numQ(this.id, 'enlarge', { key: `${x},${y},${k}`, val: k * x, ans: String(k * x), meta: { x, y, k }, prompt: `$A(${x};${y})$ is enlarged by a scale factor of $${String(k).replace('.', '{,}')}$ from the origin. What is the $x$-coordinate of its image?`, hint: 'Multiply both coordinates by the scale factor.', steps: [`$(${x};${y})\\to(${k * x};${k * y})$`], traps: [{ val: x + k, why: 'An enlargement multiplies the coordinates by the scale factor.' }] });
    },
  });

  node({
    id: 'g9-data-summary',
    short: 'Mean = total ÷ number of values; median = the middle value once sorted; mode = the most common; range = largest − smallest.',
    rule: '<p><b>Mean</b>: add all the values and divide by how many there are.</p><p><b>Median</b>: sort the values; it is the middle one (or the average of the two middle ones when there is an even number of values).</p><p><b>Mode</b>: the value that occurs most often. <b>Range</b>: largest minus smallest.</p><p>An <b>outlier</b> pulls the mean towards it; the median hardly moves.</p>',
    example: { prompt: 'Find the median of $7;\\ 3;\\ 9;\\ 4;\\ 12;\\ 5$.', steps: ['Sort: $3;\\ 4;\\ 5;\\ 7;\\ 9;\\ 12$', 'Six values: the two middle ones are $5$ and $7$.', 'Median $=\\frac{5+7}{2}=6$'] },
    mistake: { wrong: 'The median of $7;\\ 3;\\ 9$ is $3$ (the middle one as written)', why: 'Sort the values first: $3;\\ 7;\\ 9$, so the median is $7$.' },
    caps: 'Senior Phase Data handling 5.2 (summarising data)',
    cue: /measures? of central tendency/i,
    variants: ['mean', 'median', 'range', 'mode'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const n = pick([5, 6, 7], rnd), xs = Array.from({ length: n }, () => ri(1, 30, rnd)), sorted = xs.slice().sort((a, b) => a - b), list = xs.join(';\\ ');
      if (v === 'mean') { const tot = xs.reduce((a, b) => a + b, 0), m = r2(tot / n); return numQ(this.id, v, { key: xs.join(','), val: m, ans: String(m), tol: 0.005, meta: { xs }, prompt: `Find the mean of $${list}$ (to two decimal places if needed).`, hint: 'Add them all and divide by how many there are.', steps: [`Total $=${tot}$, number of values $=${n}$.`, `Mean $=\\frac{${tot}}{${n}}\\approx${m}$`], traps: [{ val: n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, why: 'That is the median. The mean is the total divided by the number of values.' }] }); }
      if (v === 'median') { const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, raw = n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2; return numQ(this.id, v, { key: xs.join(','), val: med, ans: String(med), meta: { xs }, prompt: `Find the median of $${list}$.`, hint: 'Sort the values first.', steps: [`Sorted: $${sorted.join(';\\ ')}$`, `Median $=${med}$`], traps: [{ val: raw, why: 'Sort the values before you take the middle.' }] }); }
      if (v === 'range') return numQ(this.id, v, { key: xs.join(','), val: sorted[n - 1] - sorted[0], ans: String(sorted[n - 1] - sorted[0]), meta: { xs }, prompt: `Find the range of $${list}$.`, hint: 'Largest minus smallest.', steps: [`$${sorted[n - 1]}-${sorted[0]}=${sorted[n - 1] - sorted[0]}$`], traps: [{ val: xs[n - 1] - xs[0], why: 'Use the largest and smallest values, not the last and first written.' }] });
      const m = ri(2, 20, rnd), ys = [m, m, m, ri(21, 30, rnd), ri(1, 1, rnd), ri(22, 29, rnd)].map((y, i) => (i > 2 && y === m ? y + 1 : y));
      const show = shuffle(ys, rnd);
      return numQ(this.id, 'mode', { key: show.join(','), val: m, ans: String(m), meta: { ys: show }, prompt: `Find the mode of $${show.join(';\\ ')}$.`, hint: 'The value that occurs most often.', steps: [`$${m}$ occurs three times, more than any other value.`], traps: [{ val: 3, why: 'The mode is the value that occurs most often, not how many times it occurs.' }] });
    },
  });

  node({
    id: 'g9-data-graphs',
    short: 'Read a graph from its axes and scale first. Histogram bars touch; a scatter plot shows whether two variables move together.',
    rule: '<p>Before reading any graph, check the <b>title, the axes and the scale</b>.</p><p>A <b>histogram</b> shows grouped, continuous data: the bars touch, and each bar’s height is the frequency of its class. The total frequency is the sum of the heights.</p><p>A <b>scatter plot</b> shows pairs of values. Points rising from left to right show a positive correlation; falling, a negative one; no pattern, no correlation. Correlation does not prove that one causes the other.</p>',
    example: { prompt: 'A histogram has bars of heights 6, 11, 13, 8 and 3. How many values are in the data set?', steps: ['Each height is a frequency.', '$6+11+13+8+3=41$'] },
    mistake: { wrong: 'Strong correlation means one variable causes the other', why: 'Two quantities can rise together because of a third thing (ice-cream sales and drownings both rise in summer).' },
    caps: 'Senior Phase Data handling 5.3 and 5.4 (representing and interpreting data)',
    cue: /histogram|scatter (plot|diagram)|frequency table/i,
    variants: ['total', 'class', 'corr'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'total') { const fs = Array.from({ length: 5 }, () => ri(2, 15, rnd)), tot = fs.reduce((a, b) => a + b, 0); return numQ(this.id, v, { key: fs.join(','), val: tot, ans: String(tot), meta: { fs }, prompt: `A histogram has five bars with heights (frequencies) $${fs.join(';\\ ')}$. How many values are in the data set?`, hint: 'Each bar’s height is the number of values in that class.', steps: [`$${fs.join('+')}=${tot}$`], traps: [{ val: 5, why: 'That is the number of classes. Add the frequencies.' }, { val: Math.max(...fs), why: 'Add all the frequencies, not only the tallest bar.' }] }); }
      if (v === 'class') { const w = pick([5, 10, 20], rnd), s = ri(1, 6, rnd) * w, fs = [ri(2, 9, rnd), ri(10, 18, rnd), ri(2, 9, rnd)], hi = fs.indexOf(Math.max(...fs)); return numQ(this.id, v, { key: `${w},${s},${fs.join(',')}`, val: s + hi * w, ans: String(s + hi * w), meta: { w, s, fs }, prompt: `The classes $${s}\\leq x<${s + w}$, $${s + w}\\leq x<${s + 2 * w}$ and $${s + 2 * w}\\leq x<${s + 3 * w}$ have frequencies $${fs.join(';\\ ')}$. What is the lower boundary of the modal class (the class with the highest frequency)?`, hint: 'Find the tallest bar, then read its class.', steps: [`The highest frequency is $${fs[hi]}$, in $${s + hi * w}\\leq x<${s + (hi + 1) * w}$.`], traps: [{ val: fs[hi], why: 'That is the frequency. The question asks for the class boundary.' }] }); }
      const kind = pick([['rise from left to right, close to a straight line', 'Strong positive'], ['fall from left to right, close to a straight line', 'Strong negative'], ['are spread out with no pattern', 'No correlation']], rnd);
      return mcQ(this.id, 'corr', rnd, { key: kind[1], prompt: `The points on a scatter plot ${kind[0]}. Which describes the correlation?`, ansTex: kind[1], hint: 'Which way do the points go, and how close are they to a line?', steps: [`${kind[1]}.`], options: ['Strong positive', 'Strong negative', 'No correlation'].map(t => ({ tex: t, ok: t === kind[1], why: t === kind[1] ? '' : 'Look at the direction the points move and how tightly they follow a line.' })) });
    },
  });

  node({
    id: 'g9-probability',
    short: 'P(event) = favourable outcomes ÷ possible outcomes; P(not A) = 1 − P(A); for two independent events multiply.',
    rule: '<p>When all outcomes are equally likely, $P(A)=\\frac{\\text{number of favourable outcomes}}{\\text{number of possible outcomes}}$. A probability is between $0$ and $1$.</p><p>$P(\\text{not }A)=1-P(A)$.</p><p>For two events one after the other, list the outcomes in a table or tree diagram. Multiply along a branch; add the branches you want.</p><p>Relative frequency (from an experiment) gets closer to the probability as the number of trials grows.</p>',
    example: { prompt: 'Two coins are tossed. Find P(two heads).', steps: ['Outcomes: HH, HT, TH, TT — four, equally likely.', 'P(HH) $=\\frac14$ (or $\\frac12\\times\\frac12$)'] },
    mistake: { wrong: 'P(two heads) $=\\frac13$ (outcomes: two heads, one head, no heads)', why: 'Those three outcomes are not equally likely: one head can happen two ways (HT and TH). List all four outcomes.' },
    caps: 'Senior Phase Data handling 5.6 (probability)',
    cue: /tree diagram|two-way table|relative frequency|equally likely/i,
    variants: ['simple', 'not', 'two', 'dice'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      const r = ri(2, 9, rnd), b = ri(2, 9, rnd), g = ri(1, 6, rnd), tot = r + b + g;
      if (v === 'simple') { const f = fr(r, tot); return numQ(this.id, v, { key: `${r},${b},${g}`, val: f.v, ans: f.ans, ansTex: f.tex, meta: { r, b, g }, prompt: `A bag holds ${r} red, ${b} blue and ${g} green beads. One bead is taken at random. Find P(red) as a fraction.`, hint: 'Favourable outcomes over all possible outcomes.', steps: [`There are $${tot}$ beads, $${r}$ of them red.`, `P(red) $=${f.tex}$`], traps: [{ val: r / (b + g), why: 'Divide by the total number of beads, red included.' }] }); }
      if (v === 'not') { const f = fr(tot - g, tot); return numQ(this.id, v, { key: `${r},${b},${g}`, val: f.v, ans: f.ans, ansTex: f.tex, meta: { r, b, g }, prompt: `A bag holds ${r} red, ${b} blue and ${g} green beads. One bead is taken at random. Find P(not green) as a fraction.`, hint: 'P(not A) = 1 − P(A).', steps: [`P(green) $=\\frac{${g}}{${tot}}$`, `P(not green) $=1-\\frac{${g}}{${tot}}=${f.tex}$`], traps: [{ val: g / tot, why: 'That is P(green). Subtract it from 1.' }] }); }
      if (v === 'two') { const n = pick([2, 3], rnd); return numQ(this.id, v, { key: `${n}`, val: 1 / 2 ** n, ans: `1/${2 ** n}`, ansTex: `\\frac{1}{${2 ** n}}`, meta: { n }, prompt: `A fair coin is tossed ${n} times. Find P(heads every time) as a fraction.`, hint: 'Multiply the probabilities along one branch of a tree diagram.', steps: [`$${Array(n).fill('\\frac12').join('\\times')}=\\frac{1}{${2 ** n}}$`], traps: [{ val: 1 / (n + 1), why: 'The numbers of heads are not equally likely. Multiply along the branch.' }, { val: n / 2, why: 'Multiply the probabilities; do not add them.' }] }); }
      const s = ri(4, 10, rnd), ways = [1, 2, 3, 4, 5, 6].filter(a => s - a >= 1 && s - a <= 6).length, f = fr(ways, 36);
      return numQ(this.id, 'dice', { key: `${s}`, val: f.v, ans: f.ans, ansTex: f.tex, meta: { s }, prompt: `Two fair dice are thrown. Find P(the total is ${s}) as a fraction.`, hint: 'Use a 6 by 6 table of outcomes: 36 equally likely totals.', steps: [`$${ways}$ of the $36$ outcomes give a total of $${s}$.`, `P $=${f.tex}$`], traps: [{ val: 1 / 11, why: 'The totals 2 to 12 are not equally likely. Count the 36 outcomes.' }] });
    },
  });

  node({
    id: 'g10-real-numbers',
    short: 'Real numbers are rational or irrational; a surd like √7 lies between two whole numbers; round only at the end.',
    rule: '<p>The <b>real numbers</b> are the rational numbers (fractions of integers: terminating or repeating decimals) together with the irrational numbers (non-terminating, non-repeating decimals such as $\\sqrt3$ and $\\pi$).</p><p>To place a surd, find the perfect squares on either side: $\\sqrt{20}$ lies between $4$ and $5$, closer to $4$ because $20$ is closer to $16$ than to $25$.</p><p>Keep surds exact through a calculation and round only the final answer.</p>',
    example: { prompt: 'Round $\\sqrt{20}$ to two decimal places.', steps: ['$4^2=16<20<25=5^2$, so $4<\\sqrt{20}<5$.', '$\\sqrt{20}=4{,}4721\\ldots\\approx4{,}47$'] },
    mistake: { wrong: '$0{,}\\overline{3}$ is irrational because it never ends', why: 'It never ends but it repeats, so it is rational: $0{,}\\overline3=\\frac13$.' },
    caps: 'FET Grade 10 Algebra (number systems, surds and rounding)',
    cue: /non-terminating|non-recurring|rational or irrational/i,
    variants: ['between', 'round', 'classify'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'between') return F.BY_ID['g9-number-systems'].gen.call(this, rnd, 'between');
      if (v === 'classify') return F.BY_ID['g9-number-systems'].gen.call(this, rnd, 'classify');
      let n; do { n = ri(2, 99, rnd); } while (Number.isInteger(Math.sqrt(n)));
      const val = Math.round(Math.sqrt(n) * 100) / 100;
      return numQ(this.id, 'round', { key: `${n}`, val, ans: val.toFixed(2), tol: 1e-6, meta: { n }, prompt: `Round $\\sqrt{${n}}$ to two decimal places.`, hint: 'Use the calculator value and look at the third decimal place.', steps: [`$\\sqrt{${n}}=${Math.sqrt(n).toFixed(4).replace('.', '{,}')}\\ldots$`, `$\\approx${val.toFixed(2).replace('.', '{,}')}$`], traps: [{ val: Math.floor(Math.sqrt(n) * 100) / 100, why: 'If the next digit is 5 or more, round up.' }, { val: n / 2, why: 'A square root is not half.' }] });
    },
  });

  node({
    id: 'g10-measurement',
    short: 'Pyramids and cones take one third of the matching prism or cylinder; a sphere has V = 4/3 πr³ and A = 4πr².',
    rule: '<p>A <b>pyramid</b> or <b>cone</b> holds one third of the prism or cylinder with the same base and height: $V=\\frac13\\times$ base area $\\times h$; a cone, $V=\\frac13\\pi r^2h$.</p><p>A <b>sphere</b>: $V=\\frac43\\pi r^3$ and $A=4\\pi r^2$.</p><p>If every length is multiplied by $k$, areas are multiplied by $k^2$ and volumes by $k^3$.</p><p>The slant height of a cone comes from Pythagoras: $s^2=r^2+h^2$.</p>',
    example: { prompt: 'A cone has radius 3 cm and height 4 cm. Find its volume and its slant height.', steps: ['$V=\\frac13\\pi(3)^2(4)=12\\pi$ cm³', '$s=\\sqrt{3^2+4^2}=5$ cm (Pythagoras)'] },
    mistake: { wrong: 'Doubling every length doubles the volume', why: 'Volume has three lengths multiplied: doubling each multiplies the volume by $2^3=8$.' },
    caps: 'FET Grade 10 Measurement (surface area and volume of right prisms, cylinders, pyramids, cones and spheres)',
    cue: /volume of (a |the )?(cone|sphere|pyramid)|slant height|\\frac\{?4\}?\{?3\}?\\pi/i,
    variants: ['cone', 'sphere', 'scale', 'pyramid'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'cone') { const r = ri(1, 6, rnd) * 3 / 3, h = 3 * ri(1, 5, rnd), k = r * r * h / 3; return numQ(this.id, v, { key: `${r},${h}`, val: Math.PI * k, ans: `${k}pi`, ansTex: `${k}\\pi`, tol: 0.005, meta: { r, h }, prompt: `A cone has radius $${r}$ cm and height $${h}$ cm. Calculate its volume in cm³, in terms of $\\pi$ (type pi).`, hint: '$V=\\frac13\\pi r^2h$', steps: [`$V=\\frac13\\pi(${r})^2(${h})=${k}\\pi$ cm³`], traps: [{ val: Math.PI * r * r * h, why: 'That is the cylinder. A cone holds a third of it.' }] }); }
      if (v === 'sphere') { const r = 3 * ri(1, 3, rnd), k = 4 * r ** 3 / 3; return numQ(this.id, v, { key: `${r}`, val: Math.PI * k, ans: `${k}pi`, ansTex: `${k}\\pi`, tol: 0.005, meta: { r }, prompt: `A sphere has radius $${r}$ cm. Calculate its volume in cm³, in terms of $\\pi$ (type pi).`, hint: '$V=\\frac43\\pi r^3$', steps: [`$V=\\frac43\\pi(${r})^3=${k}\\pi$ cm³`], traps: [{ val: 4 * Math.PI * r * r, why: 'That is the surface area. Volume is $\\frac43\\pi r^3$.' }] }); }
      if (v === 'scale') { const k = pick([2, 3], rnd), V0 = ri(5, 40, rnd); return numQ(this.id, v, { key: `${k},${V0}`, val: V0 * k ** 3, ans: String(V0 * k ** 3), meta: { k, V0 }, prompt: `A solid has a volume of $${V0}$ cm³. Every length is multiplied by $${k}$. What is the new volume, in cm³?`, hint: 'Volume multiplies three lengths.', steps: [`The volume is multiplied by $${k}^3=${k ** 3}$.`, `$${V0}\\times${k ** 3}=${V0 * k ** 3}$ cm³`], traps: [{ val: V0 * k, why: 'Each of the three lengths is multiplied by the factor: volume is multiplied by its cube.' }, { val: V0 * k * k, why: 'That is the factor for areas. Volumes use the cube.' }] }); }
      const s = ri(2, 9, rnd), h = 3 * ri(1, 4, rnd), V = s * s * h / 3;
      return numQ(this.id, 'pyramid', { key: `${s},${h}`, val: V, ans: String(V), meta: { s, h }, prompt: `A pyramid has a square base of side $${s}$ cm and a perpendicular height of $${h}$ cm. Calculate its volume in cm³.`, hint: '$V=\\frac13\\times$ base area $\\times$ height.', steps: [`Base area $=${s * s}$ cm²`, `$V=\\frac13(${s * s})(${h})=${V}$ cm³`], traps: [{ val: s * s * h, why: 'That is the prism. A pyramid holds a third of it.' }] });
    },
  });

  node({
    id: 'g10-central-tendency',
    short: 'For grouped data, estimate the mean with class midpoints; the modal class has the highest frequency; quartiles split sorted data into quarters.',
    rule: '<p>With grouped data the exact values are lost, so <b>estimate</b> the mean: multiply each class <b>midpoint</b> by its frequency, add, and divide by the total frequency.</p><p>The <b>modal class</b> is the class with the highest frequency. The median lies in the class that contains the middle value.</p><p>Sorted data splits into quarters: the lower quartile $Q_1$, the median $Q_2$, the upper quartile $Q_3$. The interquartile range is $Q_3-Q_1$.</p>',
    example: { prompt: 'Classes $0\\leq x<10$ and $10\\leq x<20$ have frequencies 4 and 6. Estimate the mean.', steps: ['Midpoints: $5$ and $15$.', '$\\frac{4(5)+6(15)}{10}=\\frac{110}{10}=11$'] },
    mistake: { wrong: 'Mean of grouped data $=$ the average of the class boundaries', why: 'Each class must be weighted by its frequency: multiply each midpoint by its frequency first.' },
    caps: 'FET Grade 10 Statistics (grouped data, measures of central tendency and dispersion)',
    cue: /class midpoints?|modal class|grouped data|interquartile|\bquartiles?\b/i,  // not "midpoint": a chord's or a segment's
    variants: ['gmean', 'modal', 'q1', 'iqr'],
    gen(rnd, variant) {
      const v = variant || pick(this.variants, rnd);
      if (v === 'gmean') { const w = 10, f1 = ri(1, 9, rnd), f2 = ri(1, 9, rnd), f3 = ri(1, 9, rnd), N = f1 + f2 + f3, tot = 5 * f1 + 15 * f2 + 25 * f3, m = r2(tot / N); return numQ(this.id, v, { key: `${f1},${f2},${f3}`, val: m, ans: String(m), tol: 0.005, meta: { f1, f2, f3, w }, prompt: `Classes $0\\leq x<10$, $10\\leq x<20$, $20\\leq x<30$ have frequencies $${f1}$, $${f2}$ and $${f3}$. Estimate the mean (to two decimal places).`, hint: 'Use the class midpoints, weighted by the frequencies.', steps: [`Midpoints: $5$, $15$, $25$.`, `$\\frac{${f1}(5)+${f2}(15)+${f3}(25)}{${N}}=\\frac{${tot}}{${N}}\\approx${m}$`], traps: [{ val: 15, why: 'Weight each midpoint by its frequency.' }, { val: r2(tot / 3), why: 'Divide by the total frequency, not by the number of classes.' }] }); }
      if (v === 'modal') { const q = F.BY_ID['g9-data-graphs'].gen.call(this, rnd, 'class'); return { ...q, variant: 'modal', key: q.key.replace(':class:', ':modal:') }; }
      const n = 11, xs = Array.from({ length: n }, () => ri(1, 50, rnd)).sort((a, b) => a - b);
      if (v === 'q1') return numQ(this.id, v, { key: xs.join(','), val: xs[2], ans: String(xs[2]), meta: { xs }, prompt: `Find the lower quartile $Q_1$ of $${xs.join(';\\ ')}$.`, hint: 'The median of the lower half (below the overall median).', steps: [`The median is the 6th value, $${xs[5]}$.`, `The lower half is $${xs.slice(0, 5).join(';\\ ')}$; its middle value is $${xs[2]}$.`], traps: [{ val: xs[5], why: 'That is the median. $Q_1$ is the middle of the lower half.' }, { val: xs[0], why: 'That is the minimum.' }] });
      return numQ(this.id, 'iqr', { key: xs.join(','), val: xs[8] - xs[2], ans: String(xs[8] - xs[2]), meta: { xs }, prompt: `Find the interquartile range of $${xs.join(';\\ ')}$.`, hint: '$Q_3-Q_1$: the middles of the upper and lower halves.', steps: [`$Q_1=${xs[2]}$ and $Q_3=${xs[8]}$.`, `IQR $=${xs[8]}-${xs[2]}=${xs[8] - xs[2]}$`], traps: [{ val: xs[10] - xs[0], why: 'That is the range. The interquartile range is $Q_3-Q_1$.' }] });
    },
  });

  F.register(N);
  root.G9Nodes = N.map(n => n.id);
})(typeof globalThis !== 'undefined' ? globalThis : this);
