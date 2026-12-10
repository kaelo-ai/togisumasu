/* Just-in-time foundations: the "Key idea" layer (TOG-47), and trace-down (TOG-53).
   Design: docs/research/just-in-time-prerequisites.md and docs/research/graph-audit-gr10-12.md.

   A Key idea is a hidden graph node below the course: the 28 Grade 9 nodes (g9-*) and three
   Grade 10 nodes no course lists (g10-*). It is NOT a course topic: it never appears in any
   topic's `pre`, it is not in progress.skills, and it never counts towards course progress.
   Course topics reach it through support links (graph-links.js), which never lock anything.
   The five TOG-47 cards are defined here; the other 26 nodes live in g9-nodes.js.

   Trace-down: a miss is traced to the prerequisites that question relies on (traceOf). A course
   topic that crosses the threshold is reviewed now (a shore-up); a Key idea goes through the
   flow below.

   Flow: misses that point at a Key idea add evidence -> when the evidence crosses the
   threshold (and the course's own prerequisites are ruled out) a 2-question probe runs ->
   both right clears it; a miss opens the Key idea card (rule, one worked example, the
   classic mistake) -> 3 or 4 typed checks (pass = 3 right with the last 2 right) ->
   back to a fresh question on the topic that triggered it. A passed card is scheduled
   with FSRS in progress.jit.cards and shows on the course map.

   Everything here is rule-based and deterministic given a random source: no model calls.
   Shared by the browser (window.Foundations) and Node tests. No DOM. */
(function (root) {
  'use strict';
  let MasteryRef = null;
  const M = () => MasteryRef || (MasteryRef = root.Mastery || (typeof require === 'function' ? require('./mastery.js') : null));
  const DAY = 864e5;

  // Trigger and card numbers. The doc's starting values; see the decisions log for how to tune them.
  const JIT = {
    threshold: 3,        // evidence score that opens a probe
    windowDays: 21,      // rolling window for evidence
    minQuestions: 2,     // positive evidence must come from at least this many different questions
    probeN: 2,           // probe questions; both right = no card
    checkMax: 4,         // typed checks after the card
    checkPass: 3,        // right answers needed, with the last two right
    perDay: 1,           // new probes started per day
    retryDays: 1,        // a failed set of checks comes back the next day
    cooldownDays: 21,    // a probe passed: ignore older evidence and wait this long before probing again
    weight: { step: 2, distractor: 2, repair: 1 },
    skipModes: ['place', 'placement', 'jit'],   // no evidence at all
    assessModes: ['quiz', 'test', 'nsc', 'exam', 'mock'],  // tagged question parts only (D3)
    logMax: 80,
  };

  // Sources record where an idea or a structure came from. Card text is original Togi
  // writing; nothing is copied. Learners never see these (or the CAPS references).
  const SRC = {
    caps: { name: 'DBE, CAPS Senior Phase Mathematics (Grades 7-9)', url: 'https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS)/CAPSSenior.aspx', use: 'scope, sequence and the named misconception' },
    diag: { name: 'DBE, NSC Diagnostic Report Part 1 (2024), Mathematics', url: 'https://www.education.gov.za/Resources/Reports.aspx', use: 'common errors in Paper 1 and Paper 2 answers' },
    doc: { name: 'Togi research note: just-in-time prerequisites (PR #57)', url: 'https://github.com/kaelo-ai/togisumasu/pull/57', use: 'edges, trigger and card shape' },
    algebrica: { name: 'algebrica.org knowledge graph', url: 'https://algebrica.org/graph/', use: 'link only: cross-check that the idea is a shared foundation node; no content taken' },
  };

  /* ---------- helpers ---------- */
  const ri = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
  const paren = n => (n < 0 ? `(${n})` : String(n));
  function fr(n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d); n /= g; d /= g;
    return { n, d, v: n / d, ans: d === 1 ? String(n) : `${n}/${d}`, tex: d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}` };
  }
  const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const TRI = ['ABC', 'PQR', 'DEF', 'KLM', 'XYZ'];
  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [20, 21, 29]];
  const NAMES = [['Thabo', 'Lerato'], ['Ayanda', 'Sipho'], ['Naledi', 'Pieter'], ['Zanele', 'Kagiso'], ['Amahle', 'Ruan']];

  // A typed numeric question. `traps` are the classic wrong answers, each with the reason;
  // `meta` keeps the generator's inputs so the tests can recompute the answer independently.
  function numQ(fid, variant, o) {
    const traps = [];
    for (const t of o.traps || []) {
      if (!Number.isFinite(t.val) || near(t.val, o.val, 1e-3)) continue;
      // A rounded answer: the trap must sit clearly outside the checker's tolerance.
      if (o.tol != null && Math.abs(t.val - o.val) <= 2 * o.tol) continue;
      if (traps.some(x => near(x.val, t.val, 1e-3))) continue;
      traps.push(t);
    }
    return {
      type: 'num', fid, variant, key: `${fid}:${variant}:${o.key}`,
      val: o.val, ans: o.ans, ansTex: o.ansTex || o.ans, exact: !!o.exact, tol: o.tol,
      prompt: o.prompt, hint: o.hint, steps: o.steps, traps, meta: o.meta,
    };
  }

  /* ---------- the five foundations ---------- */
  const FOUNDATIONS = [
    {
      id: 'g9-pythagoras',
      name: 'The Theorem of Pythagoras',
      short: 'In a right triangle, the square on the longest side equals the sum of the squares on the other two.',
      rule: '<p>In a right-angled triangle the longest side is opposite the right angle. It is the <b>hypotenuse</b>.</p><p>The square on the hypotenuse equals the sum of the squares on the other two sides: $c^2=a^2+b^2$.</p><p>To find a shorter side, subtract: $a^2=c^2-b^2$. Then take the square root. A length is always positive.</p>',
      example: {
        prompt: 'In $\\triangle ABC$, $\\hat B=90^\\circ$, $AB=6$ and $BC=8$. Find $AC$.',
        steps: ['$AC$ is opposite the right angle, so it is the hypotenuse.', '$AC^2=AB^2+BC^2=6^2+8^2=36+64=100$', '$AC=\\sqrt{100}=10$'],
      },
      mistake: { wrong: '$AC=6+8=14$', why: 'Adding the sides is the classic slip. Square them, add the squares, then take the root. And if the side you want is not the hypotenuse, subtract the squares instead.' },
      anims: ['pyth-squares'],
      caps: 'Senior Phase Measurement 4.3 (Theorem of Pythagoras); used again in Senior Phase Geometry of 2D shapes',
      sources: [SRC.caps, SRC.diag, SRC.doc, SRC.algebrica],
      cue: /pythag/i,
      types: ['euc.chord-pythagoras', 'euc.tangent-radius-pythagoras', 'euc.tangent-pythagoras-quadratic', 'euc.mixed-midpoint-pythagoras', 'trig.ratio-from-point', 'ageo.distance', 'trig.3d-right-triangles', 'trig.3d-symbolic-proof', 'euc.similar-length', 'ageo.circle-equation'],
      variants: ['hyp', 'leg', 'point', 'surd', 'rect'],
      gen(rnd, variant) {
        const v = variant || pick(this.variants, rnd);
        let [a, b, c] = pick(TRIPLES, rnd);
        if (rnd() < 0.5) [a, b] = [b, a];
        const [P, Q, R] = pick(TRI, rnd).split('');
        if (v === 'hyp') return numQ(this.id, v, {
          key: `${a},${b}`, val: c, ans: String(c), meta: { a, b },
          prompt: `In $\\triangle ${P}${Q}${R}$, $\\hat ${Q}=90^\\circ$, $${P}${Q}=${a}$ and $${Q}${R}=${b}$. Calculate $${P}${R}$.`,
          hint: 'The side opposite the right angle is the hypotenuse. Square the other two sides and add.',
          steps: [`$${P}${R}$ is opposite the right angle, so it is the hypotenuse.`, `$${P}${R}^2=${a}^2+${b}^2=${a * a}+${b * b}=${c * c}$`, `$${P}${R}=\\sqrt{${c * c}}=${c}$`],
          traps: [{ val: a + b, why: 'You added the two sides. Pythagoras adds their squares, then takes the square root.' }, { val: c * c, why: `That is $${P}${R}^2$. Take the square root to get the length.` }],
        });
        if (v === 'leg') return numQ(this.id, v, {
          key: `${c},${a}`, val: b, ans: String(b), meta: { c, a },
          prompt: `In $\\triangle ${P}${Q}${R}$, $\\hat ${Q}=90^\\circ$, $${P}${R}=${c}$ and $${P}${Q}=${a}$. Calculate $${Q}${R}$.`,
          hint: 'Which side is the hypotenuse here? You want a shorter side, so subtract squares.',
          steps: [`$${P}${R}$ is opposite the right angle, so it is the hypotenuse.`, `$${Q}${R}^2=${P}${R}^2-${P}${Q}^2=${c * c}-${a * a}=${b * b}$`, `$${Q}${R}=\\sqrt{${b * b}}=${b}$`],
          traps: [{ val: Math.sqrt(c * c + a * a), why: `You added the squares. $${P}${R}$ is already the hypotenuse, so subtract: $${Q}${R}^2=${P}${R}^2-${P}${Q}^2$.` }, { val: c - a, why: 'Subtracting the lengths does not work. Subtract their squares, then take the root.' }, { val: b * b, why: `That is $${Q}${R}^2$. Take the square root.` }],
        });
        if (v === 'point') {
          const sx = rnd() < 0.5 ? -1 : 1, sy = sx > 0 ? -1 : (rnd() < 0.5 ? -1 : 1);
          const x = sx * a, y = sy * b;
          return numQ(this.id, v, {
            key: `${x},${y}`, val: c, ans: String(c), meta: { x, y },
            prompt: `The point $P(${x};${y})$ is on the Cartesian plane and $O$ is the origin. Calculate the length of $OP$.`,
            hint: 'Draw the perpendicular from P to the x-axis. That makes a right triangle with OP as the hypotenuse.',
            steps: [`The perpendicular from $P$ to the $x$-axis makes a right triangle with sides $${Math.abs(x)}$ and $${Math.abs(y)}$.`, `$OP^2=${paren(x)}^2+${paren(y)}^2=${x * x}+${y * y}=${c * c}$`, `$OP=${c}$ (a length is positive)`],
            traps: [{ val: -c, why: 'A length is never negative. Take the positive square root.' }, { val: x + y, why: 'You added the coordinates. Square each one first, add, then take the root.' }, { val: Math.abs(x) + Math.abs(y), why: 'You added the two sides. Square them first, add, then take the root.' }],
          });
        }
        if (v === 'surd') {
          let p, q, n;
          do { p = ri(1, 7, rnd); q = ri(2, 8, rnd); n = p * p + q * q; } while (Number.isInteger(Math.sqrt(n)));
          return numQ(this.id, v, {
            key: `${p},${q}`, val: Math.sqrt(n), ans: `sqrt(${n})`, ansTex: `\\sqrt{${n}}`, tol: 0.005, meta: { p, q },
            prompt: `A right-angled triangle has shorter sides $${p}$ and $${q}$. Calculate the length of the hypotenuse. Leave it as a surd, or give it correct to two decimal places.`,
            hint: 'Square the two shorter sides, add them, and take the square root.',
            steps: [`$c^2=${p}^2+${q}^2=${p * p}+${q * q}=${n}$`, `$c=\\sqrt{${n}}\\approx${Math.sqrt(n).toFixed(2)}$`],
            traps: [{ val: p + q, why: 'You added the two sides. Square them first, add, then take the root.' }, { val: n, why: 'That is $c^2$. Take the square root.' }],
          });
        }
        // rect: the diagonal of a rectangle
        return numQ(this.id, 'rect', {
          key: `${a},${b}`, val: c, ans: String(c), meta: { a, b },
          prompt: `A rectangle is $${a}$ cm long and $${b}$ cm wide. Calculate the length of its diagonal, in cm.`,
          hint: 'The diagonal cuts the rectangle into two right triangles. The diagonal is the hypotenuse.',
          steps: ['The diagonal and two sides make a right triangle, with the diagonal as the hypotenuse.', `$d^2=${a}^2+${b}^2=${a * a}+${b * b}=${c * c}$`, `$d=${c}$ cm`],
          traps: [{ val: a + b, why: 'You added the sides. Square them, add, then take the root.' }, { val: c * c, why: 'That is $d^2$. Take the square root.' }],
        });
      },
    },
    {
      id: 'g9-fractions',
      name: 'Working with fractions',
      short: 'Add or subtract over a common denominator; to divide, multiply by the reciprocal.',
      rule: '<p>To add or subtract fractions, first write them over the <b>lowest common denominator</b> (LCD). Then add or subtract only the numerators.</p><p>To divide by a fraction, multiply by its <b>reciprocal</b>: $\\frac{a}{b}\\div\\frac{c}{d}=\\frac{a}{b}\\times\\frac{d}{c}$.</p><p>Simplify at the end by dividing the top and bottom by any common factor.</p>',
      example: {
        prompt: 'Calculate $\\frac{2}{3}+\\frac{1}{4}$.',
        steps: ['The LCD of $3$ and $4$ is $12$.', '$\\frac{2}{3}=\\frac{8}{12}$ and $\\frac{1}{4}=\\frac{3}{12}$', '$\\frac{8}{12}+\\frac{3}{12}=\\frac{11}{12}$'],
      },
      mistake: { wrong: '$\\frac{2}{3}+\\frac{1}{4}=\\frac{3}{7}$', why: 'Adding tops and adding bottoms is the classic slip. The denominator names the size of the pieces; you can only add pieces of the same size.' },
      anims: ['frac-bars'],
      caps: 'Senior Phase Numbers 1.3 (common fractions); Intermediate Phase common fractions',
      sources: [SRC.caps, SRC.diag, SRC.doc],
      cue: /\bLCD\b|lowest common denominator|common denominator|reciprocal/i,
      types: [],
      variants: ['add', 'sub', 'div', 'whole'],
      gen(rnd, variant) {
        const v = variant || pick(this.variants, rnd);
        const dens = [2, 3, 4, 5, 6, 8, 9, 10, 12];
        let b, d;
        do { b = pick(dens, rnd); d = pick(dens, rnd); } while (b === d || lcm(b, d) > 36);
        const a = ri(1, b - 1, rnd), c = ri(1, d - 1, rnd);
        const L = lcm(b, d);
        if (v === 'add' || v === 'sub') {
          const s = v === 'add' ? 1 : -1, op = v === 'add' ? '+' : '-';
          const top = a * (L / b) + s * c * (L / d), r = fr(top, L), plain = fr(top, L);
          const steps = [`The LCD of $${b}$ and $${d}$ is $${L}$.`, `$\\frac{${a}}{${b}}${op}\\frac{${c}}{${d}}=\\frac{${a * L / b}}{${L}}${op}\\frac{${c * L / d}}{${L}}=\\frac{${top}}{${L}}$`];
          if (plain.d !== L) steps.push(`$=${r.tex}$`);
          return numQ(this.id, v, {
            key: `${a}/${b}${op}${c}/${d}`, val: r.v, ans: r.ans, ansTex: r.tex, exact: true, meta: { a, b, c, d, s },
            prompt: `Calculate $\\frac{${a}}{${b}}${op}\\frac{${c}}{${d}}$. Give your answer as a fraction in simplest form.`,
            hint: 'Find the lowest common denominator first.',
            steps,
            traps: [{ val: (a + s * c) / L, why: `Change the numerators too: $\\frac{${a}}{${b}}=\\frac{${a * L / b}}{${L}}$ and $\\frac{${c}}{${d}}=\\frac{${c * L / d}}{${L}}$.` }, { val: (a + s * c) / (b + s * d), why: `You ${v === 'add' ? 'added' : 'subtracted'} the tops and the bottoms. Write both fractions over the LCD first, then ${v === 'add' ? 'add' : 'subtract'} only the numerators.` }],
          });
        }
        if (v === 'div') {
          const r = fr(a * d, b * c);
          return numQ(this.id, v, {
            key: `${a}/${b}:${c}/${d}`, val: r.v, ans: r.ans, ansTex: r.tex, exact: true, meta: { a, b, c, d },
            prompt: `Calculate $\\frac{${a}}{${b}}\\div\\frac{${c}}{${d}}$. Give your answer as a fraction in simplest form.`,
            hint: 'Dividing by a fraction is the same as multiplying by its reciprocal.',
            steps: [`Multiply by the reciprocal of $\\frac{${c}}{${d}}$: $\\frac{${a}}{${b}}\\times\\frac{${d}}{${c}}$`, `$=\\frac{${a * d}}{${b * c}}=${r.tex}$`],
            traps: [{ val: (a * c) / (b * d), why: 'You multiplied straight across. To divide, flip the second fraction first, then multiply.' }, { val: (b * c) / (a * d), why: 'You flipped the first fraction. Flip only the one you divide by.' }],
          });
        }
        // whole number minus a fraction
        const n = ri(1, 4, rnd), r = fr(n * b - a, b);
        return numQ(this.id, 'whole', {
          key: `${n}-${a}/${b}`, val: r.v, ans: r.ans, ansTex: r.tex, exact: true, meta: { n, a, b },
          prompt: `Calculate $${n}-\\frac{${a}}{${b}}$. Give your answer as a fraction in simplest form.`,
          hint: `Write $${n}$ as a fraction with denominator $${b}$.`,
          steps: [`$${n}=\\frac{${n * b}}{${b}}$`, `$\\frac{${n * b}}{${b}}-\\frac{${a}}{${b}}=\\frac{${n * b - a}}{${b}}=${r.tex}$`],
          traps: [{ val: (n - a) / b, why: `Write $${n}$ over the same denominator first: $${n}=\\frac{${n * b}}{${b}}$.` }],
        });
      },
    },
    {
      id: 'g9-integers',
      name: 'Signs: integers and negatives',
      short: 'Square before you apply a minus; a negative times a negative is positive; a positive number has two square roots.',
      rule: '<p>A negative times a negative is positive, and a negative times a positive is negative.</p><p>Powers come before the minus sign in front: $-x^2$ means $-(x^2)$. With $x=-3$: $-x^2=-(-3)^2=-9$, but $(-3)^2=9$. Always put a substituted negative in brackets.</p><p>Subtracting a negative is adding: $a-(-b)=a+b$. And $x^2=9$ has two solutions: $x=\\pm3$.</p>',
      example: {
        prompt: 'If $x=-4$, calculate $-2x^2$.',
        steps: ['Substitute with brackets: $-2(-4)^2$', 'Square first: $(-4)^2=16$', '$-2\\times16=-32$'],
      },
      mistake: { wrong: '$-2x^2=(-2\\times-4)^2=64$', why: 'Only $x$ is squared, not the $-2$ in front. CAPS names this slip: if $x=2$, then $-3x^2=-3(2)^2=-12$, not $(-6)^2$.' },
      anims: ['sign-line'],
      caps: 'Senior Phase Numbers 1.2 (integers) and Patterns, functions and algebra (algebraic expressions)',
      sources: [SRC.caps, SRC.diag, SRC.doc],
      cue: /sign rules?|negative times a negative|square (it )?first|\\pm\s*\\sqrt|both roots/i,
      types: [],
      variants: ['negsq', 'brsq', 'coef', 'roots', 'subneg'],
      gen(rnd, variant) {
        const v = variant || pick(this.variants, rnd);
        const k = ri(2, 9, rnd);
        if (v === 'negsq') return numQ(this.id, v, {
          key: `${k}`, val: -k * k, ans: String(-k * k), meta: { k },
          prompt: `If $x=-${k}$, calculate $-x^2$.`,
          hint: 'Square first, then apply the minus in front.',
          steps: [`Substitute with brackets: $-(-${k})^2$`, `$(-${k})^2=${k * k}$`, `$-x^2=-${k * k}$`],
          traps: [{ val: k * k, why: `In $-x^2$ only $x$ is squared, and the minus stays in front: $-(${-k})^2=-${k * k}$.` }],
        });
        if (v === 'brsq') return numQ(this.id, v, {
          key: `${k}`, val: k * k, ans: String(k * k), meta: { k },
          prompt: `If $x=-${k}$, calculate $x^2$.`,
          hint: 'Put the negative number in brackets before you square it.',
          steps: [`$x^2=(-${k})^2=(-${k})\\times(-${k})$`, `A negative times a negative is positive: $${k * k}$`],
          traps: [{ val: -k * k, why: `Substitute with brackets: $(-${k})^2=(-${k})(-${k})=${k * k}$. A negative times a negative is positive.` }],
        });
        if (v === 'coef') {
          const m = ri(2, 5, rnd), x = ri(2, 6, rnd);
          return numQ(this.id, v, {
            key: `${m},${x}`, val: -m * x * x, ans: String(-m * x * x), meta: { m, x },
            prompt: `If $x=${x}$, calculate $-${m}x^2$.`,
            hint: 'Only x is squared. Square it first, then multiply by the number in front.',
            steps: [`$-${m}x^2=-${m}(${x})^2$`, `$=-${m}\\times${x * x}=${-m * x * x}$`],
            traps: [{ val: (m * x) * (m * x), why: `Only $x$ is squared, not the $-${m}$: $-${m}(${x})^2=-${m}\\times${x * x}$.` }, { val: m * x * x, why: 'Keep the minus sign in front: the answer is negative.' }],
          });
        }
        if (v === 'roots') return {
          type: 'set', fid: this.id, variant: v, key: `${this.id}:roots:${k}`, vals: [-k, k], ans: `-${k}, ${k}`, ansTex: `x=\\pm${k}`,
          prompt: `Solve for $x$: $x^2=${k * k}$. Give every solution, separated by a comma.`,
          hint: 'A positive number has two square roots.', meta: { k },
          steps: [`$x=\\pm\\sqrt{${k * k}}$`, `$x=${k}$ or $x=-${k}$`],
          traps: [{ vals: [k], why: `$(-${k})^2=${k * k}$ too, so $x=-${k}$ is also a solution. Write $x=\\pm${k}$.` }, { vals: [-k], why: `$${k}^2=${k * k}$ too, so $x=${k}$ is also a solution.` }],
        };
        // subtract a negative
        const a = ri(2, 12, rnd), b = ri(2, 12, rnd);
        return numQ(this.id, 'subneg', {
          key: `${a},${b}`, val: -a + b, ans: String(-a + b), meta: { a, b },
          prompt: `Calculate $-${a}-(-${b})$.`,
          hint: 'Subtracting a negative is the same as adding.',
          steps: [`$-${a}-(-${b})=-${a}+${b}$`, `$=${b - a}$`],
          traps: [{ val: -a - b, why: `Subtracting a negative is adding: $-(-${b})=+${b}$.` }, { val: a + b, why: `The first number is negative: $-${a}+${b}=${b - a}$.` }],
        });
      },
    },
    {
      id: 'g9-area-perimeter',
      name: 'Area and perimeter',
      short: 'Area of a triangle is half base times height; a circle’s area uses the radius; perimeter is the distance around.',
      rule: '<p><b>Perimeter</b> is the distance around a shape: add all the sides. <b>Area</b> is the space inside, in square units.</p><p>Rectangle: $A=lb$. Triangle: $A=\\frac12bh$, with $h$ perpendicular to the base. Circle: $A=\\pi r^2$ and $C=2\\pi r$, where $r$ is the radius, half the diameter.</p><p>A prism or cylinder: <b>volume = area of the base × height</b>. A cylinder: $V=\\pi r^2h$.</p>',
      example: {
        prompt: 'A circle has a diameter of $10$ cm. Calculate its area in terms of $\\pi$.',
        steps: ['The radius is half the diameter: $r=5$ cm.', '$A=\\pi r^2=\\pi(5)^2=25\\pi$ cm²'],
      },
      mistake: { wrong: '$A=\\pi(10)^2=100\\pi$', why: 'Using the diameter in place of the radius makes the area four times too big. Halve the diameter first. Mixing up area and perimeter is the other common slip.' },
      anims: ['area-tri'],
      caps: 'Senior Phase Measurement 4.1 and 4.2 (area and perimeter of 2D shapes; surface area and volume of 3D objects)',
      sources: [SRC.caps, SRC.diag, SRC.doc],
      cue: /area of (a |the )?(triangle|rectangle|trapezium|circle|square|base)|volume of|\\pi r\^2|\\frac\{?1\}?\{?2\}? ?b ?h/i,
      types: [],
      variants: ['tri', 'perim', 'circ'],   // prism and cyl are asked by g9-surface-volume
      gen(rnd, variant) {
        const v = variant || pick(this.variants, rnd);
        if (v === 'tri') {
          let b, h; do { b = ri(3, 16, rnd); h = ri(2, 12, rnd); } while ((b * h) % 2);
          return numQ(this.id, v, {
            key: `${b},${h}`, val: b * h / 2, ans: String(b * h / 2), meta: { b, h },
            prompt: `A triangle has a base of $${b}$ cm and a perpendicular height of $${h}$ cm. Calculate its area in cm².`,
            hint: 'Area of a triangle: half the base times the perpendicular height.',
            steps: ['$A=\\frac12bh$', `$=\\frac12(${b})(${h})=${b * h / 2}$ cm²`],
            traps: [{ val: b * h, why: 'A triangle is half of a rectangle with the same base and height: $A=\\frac12bh$.' }, { val: b + h, why: 'Area multiplies the base and height (and halves it for a triangle).' }],
          });
        }
        if (v === 'perim') {
          let l, w; do { l = ri(3, 15, rnd); w = ri(2, 12, rnd); } while (l === w);
          return numQ(this.id, v, {
            key: `${l},${w}`, val: 2 * (l + w), ans: String(2 * (l + w)), meta: { l, w },
            prompt: `A rectangle is $${l}$ m long and $${w}$ m wide. Calculate its perimeter in m.`,
            hint: 'Perimeter is the distance all the way round: four sides.',
            steps: [`$P=2(l+b)=2(${l}+${w})$`, `$=${2 * (l + w)}$ m`],
            traps: [{ val: l * w, why: 'That is the area. Perimeter is the distance around: add all four sides.' }, { val: l + w, why: 'That is only two of the four sides.' }],
          });
        }
        if (v === 'circ') {
          const r = ri(2, 9, rnd), d = 2 * r;
          return numQ(this.id, v, {
            key: `${d}`, val: Math.PI * r * r, ans: `${r * r}pi`, ansTex: `${r * r}\\pi`, tol: 0.005, meta: { d },
            prompt: `A circle has a diameter of $${d}$ cm. Calculate its area in cm², in terms of $\\pi$ (type pi).`,
            hint: 'The area formula uses the radius, which is half the diameter.',
            steps: [`$r=\\frac{${d}}{2}=${r}$ cm`, `$A=\\pi r^2=\\pi(${r})^2=${r * r}\\pi$ cm²`],
            traps: [{ val: Math.PI * d * d, why: 'You used the diameter as the radius. Halve it first.' }, { val: Math.PI * d, why: 'That is the circumference. Area is $\\pi r^2$.' }, { val: 2 * Math.PI * d, why: 'That uses the circumference formula with the diameter. Area is $\\pi r^2$, with $r$ half the diameter.' }],
          });
        }
        if (v === 'prism') {
          const l = ri(2, 10, rnd), w = ri(2, 8, rnd), h = ri(2, 9, rnd);
          return numQ(this.id, v, {
            key: `${l},${w},${h}`, val: l * w * h, ans: String(l * w * h), meta: { l, w, h },
            prompt: `A rectangular box is $${l}$ cm long, $${w}$ cm wide and $${h}$ cm high. Calculate its volume in cm³.`,
            hint: 'Volume is the area of the base times the height.',
            steps: [`Area of the base: $${l}\\times${w}=${l * w}$ cm²`, `$V=${l * w}\\times${h}=${l * w * h}$ cm³`],
            traps: [{ val: 2 * (l * w + w * h + l * h), why: 'That is the surface area. Volume is base area times height.' }, { val: l + w + h, why: 'Volume multiplies the three lengths.' }],
          });
        }
        const r = ri(2, 6, rnd), h = ri(3, 10, rnd);
        return numQ(this.id, 'cyl', {
          key: `${r},${h}`, val: Math.PI * r * r * h, ans: `${r * r * h}pi`, ansTex: `${r * r * h}\\pi`, tol: 0.005, meta: { r, h },
          prompt: `A cylinder has radius $${r}$ cm and height $${h}$ cm. Calculate its volume in cm³, in terms of $\\pi$ (type pi).`,
          hint: 'Volume is the area of the circular base times the height.',
          steps: [`Base area: $\\pi r^2=\\pi(${r})^2=${r * r}\\pi$ cm²`, `$V=${r * r}\\pi\\times${h}=${r * r * h}\\pi$ cm³`],
          traps: [{ val: 2 * Math.PI * r * h, why: 'That is the curved surface area. Volume is $\\pi r^2h$.' }, { val: Math.PI * 4 * r * r * h, why: 'You used the diameter in place of the radius.' }],
        });
      },
    },
    {
      id: 'g9-ratio-rate',
      name: 'Ratio, rate and proportion',
      short: 'Ratios scale by multiplying, never by adding; share in a ratio by finding one part first.',
      rule: '<p>A ratio compares sizes by <b>multiplying</b>. If two shapes are similar, every length is multiplied by the same scale factor.</p><p>To share an amount in the ratio $a:b$, split it into $a+b$ equal parts, find one part, then take $a$ parts and $b$ parts.</p><p>A proportion $\\frac{x}{a}=\\frac{b}{c}$ is solved by cross-multiplying: $xc=ab$.</p>',
      example: {
        prompt: 'Share R60 in the ratio $2:3$. How big is the larger share?',
        steps: ['There are $2+3=5$ parts.', 'One part is $60\\div5=12$.', 'The larger share is $3\\times12=$ R36.'],
      },
      mistake: { wrong: 'Sides $4$ and $6$ scale to $8$ and $10$ (add $4$ to each)', why: 'Adding the same amount to each side changes the shape. Similar shapes multiply: $4\\to8$ is $\\times2$, so $6\\to12$.' },
      anims: ['ratio-bar'],
      caps: 'Senior Phase Numbers 1.1 and 1.4 (ratio, rate and proportion in context)',
      sources: [SRC.caps, SRC.diag, SRC.doc],
      cue: /\bin the ratio\b|cross-multipl|scale factor|proportional/i,
      types: [],
      variants: ['share', 'prop', 'scale', 'rate'],
      gen(rnd, variant) {
        const v = variant || pick(this.variants, rnd);
        if (v === 'share') {
          let a, b; do { a = ri(1, 5, rnd); b = ri(2, 7, rnd); } while (a >= b || gcd(a, b) > 1);
          const part = ri(3, 25, rnd), N = part * (a + b), [p1, p2] = pick(NAMES, rnd);
          return numQ(this.id, v, {
            key: `${N},${a}:${b}`, val: part * b, ans: String(part * b), meta: { N, a, b },
            prompt: `${p1} and ${p2} share R${N} in the ratio $${a}:${b}$. How many rand does ${p2} get?`,
            hint: `Find the total number of parts, then the size of one part.`,
            steps: [`There are $${a}+${b}=${a + b}$ parts.`, `One part is $${N}\\div${a + b}=${part}$.`, `${p2} gets $${b}\\times${part}=${part * b}$ rand.`],
            traps: [{ val: part * a, why: `That is ${p1}’s share. ${p2} gets ${b} parts.` }, { val: N / b, why: `Divide by the total number of parts ($${a + b}$), not by $${b}$.` }, { val: part, why: `That is one part. ${p2} gets ${b} parts.` }],
          });
        }
        if (v === 'prop') {
          let a, b, c; do { a = ri(2, 12, rnd); b = ri(2, 12, rnd); c = ri(2, 9, rnd); } while ((a * b) % c || c === a || c === b);
          return numQ(this.id, v, {
            key: `${a},${b},${c}`, val: a * b / c, ans: String(a * b / c), meta: { a, b, c },
            prompt: `Solve for $x$: $\\frac{x}{${a}}=\\frac{${b}}{${c}}$.`,
            hint: 'Cross-multiply, then divide.',
            steps: [`Cross-multiply: $${c}x=${a}\\times${b}=${a * b}$`, `$x=\\frac{${a * b}}{${c}}=${a * b / c}$`],
            traps: [{ val: a * c / b, why: `Cross-multiply the pairs that are diagonal: $x\\times${c}=${a}\\times${b}$.` }, { val: b + a - c, why: 'A proportion multiplies, it does not add: cross-multiply.' }],
          });
        }
        if (v === 'scale') {
          let a, b; do { a = ri(2, 9, rnd); b = ri(3, 12, rnd); } while (a === b);
          const k = ri(2, 4, rnd);
          return numQ(this.id, v, {
            key: `${a},${b},${k}`, val: k * b, ans: String(k * b), meta: { a, b, k },
            prompt: `Two triangles are similar. In the small one, two sides are $${a}$ cm and $${b}$ cm. In the large one, the side that matches $${a}$ cm is $${k * a}$ cm. Calculate the side that matches $${b}$ cm.`,
            hint: 'Find the scale factor: how many times bigger is the large triangle?',
            steps: [`Scale factor: $\\frac{${k * a}}{${a}}=${k}$`, `Matching side: $${b}\\times${k}=${k * b}$ cm`],
            traps: [{ val: b + (k * a - a), why: `Similar shapes multiply, they do not add. The scale factor is $${k * a}\\div${a}=${k}$, so multiply $${b}$ by $${k}$.` }],
          });
        }
        const t = ri(2, 5, rnd), speed = ri(4, 12, rnd) * 10, t2 = ri(2, 8, rnd);
        return numQ(this.id, 'rate', {
          key: `${t},${speed},${t2}`, val: speed * t2, ans: String(speed * t2), meta: { D: speed * t, t, t2 },
          prompt: `A car travels $${speed * t}$ km in $${t}$ hours at a steady speed. How far, in km, does it travel in $${t2}$ hours?`,
          hint: 'Find the distance in one hour first.',
          steps: [`In one hour: $${speed * t}\\div${t}=${speed}$ km`, `In $${t2}$ hours: $${speed}\\times${t2}=${speed * t2}$ km`],
          traps: [{ val: speed * t * t2, why: 'Find the distance for one hour first, then multiply by the new time.' }, { val: speed * t + (t2 - t), why: 'Distance at a steady speed grows by multiplying, not by adding.' }],
        });
      },
    },
  ];
  const BY_ID = Object.fromEntries(FOUNDATIONS.map(F => [F.id, F]));
  const isFoundation = id => Object.prototype.hasOwnProperty.call(BY_ID, id);

  // Small seeded random source (mulberry32) so a stage can rebuild its question after a reload.
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Question n of a stage: probe and checks rotate through the variants so no two in a row match.
  function questionFor(fid, stage, n, seed) {
    const F = BY_ID[fid];
    if (!F) return null;
    const off = stage === 'probe' ? 0 : stage === 'checks' ? 2 : 1;
    const variant = F.variants[(n + off + (seed % F.variants.length)) % F.variants.length];
    return F.gen(rng(seed * 31 + n * 7 + off), variant);
  }

  // Did the learner type one of the classic wrong answers? Returns the reason, or null.
  // `value` is the number (num) or list of numbers (set) the learner's input evaluates to.
  function trapFor(q, value) {
    if (!q || !Array.isArray(q.traps)) return null;
    if (q.type === 'set') {
      const got = (Array.isArray(value) ? value : []).slice().sort((x, y) => x - y);
      for (const t of q.traps) {
        const want = t.vals.slice().sort((x, y) => x - y);
        if (want.length === got.length && want.every((w, i) => near(w, got[i], 1e-6))) return t.why;
      }
      return null;
    }
    if (!Number.isFinite(value)) return null;
    // With a tolerance (rounded answers) a trap is matched as tightly as the answer is checked;
    // otherwise within 0.2%, so 8.91 is never read as the truncation trap 8.9.
    const close = (a, b) => (q.tol != null ? Math.abs(a - b) <= q.tol + 1e-12 : near(a, b, 2e-3));
    for (const t of q.traps) if (close(value, t.val)) return t.why;
    return null;
  }

  /* ---------- the graph (graph-links.js) ---------- */
  let GLRef = null;
  const GL = () => GLRef || (GLRef = root.GraphLinks || (typeof require === 'function' ? require('./graph-links.js') : null));
  const LEGACY = () => (GL() && GL().LEGACY) || {};
  const canon = id => LEGACY()[id] || id;

  function topicOf(catalog, id) {
    const list = catalog && Array.isArray(catalog.topics) ? catalog.topics : [];
    return list.find(t => t && t.id === id) || null;
  }
  // A topic's support links: the server's course view when it has them, else the static list.
  function supportOf(catalog, topicId) {
    const t = topicOf(catalog, topicId);
    if (t && Array.isArray(t.support)) return t.support;
    if (catalog && Array.isArray(catalog.below)) { const b = catalog.below.find(n => n.id === topicId); if (b) return b.support || []; }
    return GL() ? GL().supportOf(topicId) : [];
  }
  // The hidden layer's own order (similarity -> congruence, ...), for tracing further down.
  function belowPre(id) {
    const n = GL() ? GL().HIDDEN.find(h => h.id === id) : null;
    return n ? n.pre : [];
  }

  /* ---------- progress state (progress.jit) ---------- */
  // { ev: {id: [{t, s, q, topic, kp, kind, via}]}, on: active stage | null, cards: {id: FSRS card},
  //   checked: {id: t}, day: 'YYYY-MM-DD' of the last probe started, log: [...] }
  // `id` is a Key idea below the course (g9-*, g10-*) or a course topic the trace reached.
  // TOG-47 stored the five foundation cards as f-*; those keys move to their Grade 9 nodes here,
  // lazily, the first time the state is read and written back. Nothing else (revlog, XP) changes.
  function renameKeys(obj, merge) {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) {
      const id = canon(k);
      out[id] = out[id] === undefined ? v : merge(out[id], v);
    }
    return out;
  }
  function jitOf(progress) {
    const j = progress && progress.jit && typeof progress.jit === 'object' ? progress.jit : {};
    const on = j.on ? { ...j.on, fid: canon(j.on.fid) } : null;
    return {
      ev: renameKeys(j.ev, (a, b) => (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).sort((x, y) => x.t - y.t)),
      on,
      cards: renameKeys(j.cards, (a, b) => ((a && a.at) || 0) <= ((b && b.at) || 0) ? a : b),
      checked: renameKeys(j.checked, (a, b) => Math.max(a || 0, b || 0)),
      day: j.day || '',
      log: Array.isArray(j.log) ? j.log.slice() : [],
    };
  }
  const withJit = (progress, j) => ({ ...progress, jit: j });
  function logEvent(j, row) { j.log.push(row); if (j.log.length > JIT.logMax) j.log.splice(0, j.log.length - JIT.logMax); }
  const dayOf = now => (M() && M().dayKey ? M().dayKey(now) : new Date(now).toISOString().slice(0, 10));

  /* ---------- trace-down (TOG-53, decision D2) ----------
     Which prerequisites does this answer say something about? Strongest first:
     - tag: the question itself names the idea (q.gaps from the static past-paper tags, a step or
       hint cue, or a chosen option tagged with a misconception). +2 on a miss, -1 when right
       (a distractor tag only counts on a miss).
     - kp: a support link narrowed to the knowledge point asked (that KP always uses the idea), or
       the KP's key prerequisite below the course (kp.keyBelow). +w on a miss, -w/2 when right.
     - key: the KP's key prerequisite inside the course. +1 on a miss, -0.5 when right.
     - repair: the topic was just queued for shoring up (+1 on each strongly linked Key idea).
     - edge: a topic-level support link. +w on a miss, nothing when right: a right answer on this
       topic says nothing about a skill the question may not have used (cause 4 in the audit).
     - pre: another in-course prerequisite. +0.5 on a miss.
     Past papers, quizzes and mocks are assessments: only tagged parts count (decision D3).
     One row per target per answer, the strongest kind. */
  const RANK = { tag: 6, distractor: 6, kp: 5, key: 4, g9pre: 3, repair: 2, edge: 1, pre: 0 };
  function traceOf(q, topicId, ok, opts) {
    const o = opts || {};
    const mode = o.mode || 'practice', kp = o.kp || 0, catalog = o.catalog;
    const Ms = M();
    const rows = new Map();
    const add = (id, s, kind) => {
      if (!id || id === topicId || !s) return;
      const prev = rows.get(id);
      if (!prev || RANK[kind] > RANK[prev.kind]) rows.set(id, { id, fid: id, s: Math.round(s * 100) / 100, kind });
    };
    for (const g of (q && Array.isArray(q.gaps) ? q.gaps : [])) add(canon(String(g)), ok ? -1 : JIT.weight.step, 'tag');
    const text = q ? [...(Array.isArray(q.steps) ? q.steps : []), q.hint || '', ...(Array.isArray(q.tags) ? q.tags : [])].join(' ') : '';
    if (text) for (const F of FOUNDATIONS) if (F.cue && F.cue.test(text)) add(F.id, ok ? -1 : JIT.weight.step, 'tag');
    const opt = q && q.type === 'mc' && Array.isArray(q.options) && Number.isInteger(o.given) ? q.options[o.given] : null;
    if (!ok && opt && opt.mis) add(canon(opt.mis), JIT.weight.distractor, 'distractor');
    if (!JIT.assessModes.includes(mode)) {
      const links = supportOf(catalog, topicId);
      for (const e of links) if (e.kp != null && e.kp === kp) add(e.to, ok ? -e.w / 2 : e.w, 'kp');
      const topic = topicOf(catalog, topicId);
      const kpo = topic && Ms ? Ms.stagedKps(topic)[kp] : null;
      if (kpo && kpo.keyBelow) add(kpo.keyBelow, ok ? -1 : 2, 'kp');
      if (topic && Ms) for (const id of Ms.keyPrereqsOf(topic, kp)) if (topicOf(catalog, id)) add(id, ok ? -0.5 : 1, 'key');
      if (!ok) {
        for (const e of links) if (e.kp == null) add(e.to, e.w, 'edge');
        for (const p of (topic && topic.pre) || []) add(p, 0.5, 'pre');
      }
    }
    // Keep targets that exist: a Key idea with a card, or a topic in this course.
    return [...rows.values()].filter(r => isFoundation(r.id) || topicOf(catalog, r.id));
  }
  // TOG-47 name, kept for callers: the evidence one answer carries.
  function evidenceOf(q, topicId, ok, given, opts) { return traceOf(q, topicId, ok, { ...(opts || {}), given }); }

  // The course's own explanation comes first, but only a RELATED one (cause 3 in the audit): a
  // probe for a Key idea waits while a key prerequisite of the knowledge point that itself leans on
  // that idea is in repair, due, or queued for shoring up. An unrelated review never holds it.
  // Without nodeId (TOG-47 callers) any key prerequisite, and the topic's own shore-up, hold it.
  function inGraphClear(progress, catalog, topicId, kp, now, nodeId) {
    const Ms = M();
    const topic = topicOf(catalog, topicId);
    if (!Ms || !topic) return true;
    const related = id => !nodeId || supportOf(catalog, id).some(e => e.to === nodeId);
    const shore = new Set(Ms.globalShore(progress).map(s => s.id));
    for (const id of Ms.keyPrereqsOf(topic, kp || 0)) {
      if (!related(id)) continue;
      const s = Ms.skillOf(progress, id);
      if (s.fix || shore.has(id)) return false;
      if (s.lv > 0 && s.due && s.due <= now) return false;
    }
    if (nodeId) return true;
    return !(Ms.skillOf(progress, topicId).shore || []).length;
  }
  function prereqsFresh(progress, catalog, topicId, now) {
    const Ms = M();
    const topic = topicOf(catalog, topicId);
    if (!Ms || !topic) return false;
    const ids = Ms.keyPrereqsOf(topic, 0).concat(topic.pre || []);
    return ids.length > 0 && ids.every(id => { const s = Ms.skillOf(progress, id); return s.lv > 0 && !s.fix && s.due > now; });
  }

  // Score for one target over the window, and how many different questions pushed it up.
  function scoreOf(j, fid, now) {
    const since = Math.max(now - JIT.windowDays * DAY, j.checked[fid] || 0);
    const rows = (j.ev[fid] || []).filter(r => r.t > since && r.t <= now);
    const score = rows.reduce((a, r) => a + r.s, 0);
    const qs = new Set(rows.filter(r => r.s > 0).map(r => r.q));
    return { score: Math.round(score * 100) / 100, questions: qs.size, rows };
  }
  const crossed = (j, id, now) => {
    if (j.checked[id] && now - j.checked[id] < JIT.cooldownDays * DAY) return null;
    const sc = scoreOf(j, id, now);
    return sc.score >= JIT.threshold && sc.questions >= JIT.minQuestions ? sc : null;
  };
  // The path the trace took, for the map: the topic answered, any Key idea it went through, the target.
  function pathOf(rows, id) {
    const last = rows.filter(r => r.s > 0).sort((a, b) => b.t - a.t)[0];
    if (!last) return [id];
    return [last.topic, ...(last.via ? [last.via] : []), id].filter((x, i, a) => x && a.indexOf(x) === i);
  }

  function maybeFire(progress, now, catalog) {
    const j = jitOf(progress);
    if (j.on) return { progress, fired: null };
    if (j.day === dayOf(now)) return { progress, fired: null };
    let best = null;
    for (const F of FOUNDATIONS) {
      if (j.cards[F.id]) continue;
      const sc = crossed(j, F.id, now);
      if (!sc) continue;
      const last = sc.rows.filter(r => r.s > 0).sort((a, b) => b.t - a.t)[0];
      if (!last || !inGraphClear(progress, catalog, last.topic, last.kp, now, F.id)) continue;
      if (!best || sc.score > best.score) best = { fid: F.id, score: sc.score, from: last.topic, kp: last.kp || 0, path: pathOf(sc.rows, F.id) };
    }
    if (!best) return { progress, fired: null };
    j.on = { fid: best.fid, from: best.from, kp: best.kp, path: best.path, stage: 'probe', n: 0, right: 0, results: [], seed: Math.floor(now / 1000) % 100000, t: now, retryAt: 0, tries: 0 };
    j.day = dayOf(now);
    logEvent(j, { t: now, e: 'trigger', fid: best.fid, from: best.from, score: best.score, path: best.path });
    return { progress: withJit(progress, j), fired: best.fid };
  }

  // A course topic the trace reached crossed the threshold: review it now (shore-up, reason
  // 'trace'), the same repair the course already uses. Only for a topic the learner has mastered.
  function traceTopic(progress, j, id, from, kp, now, catalog) {
    const Ms = M();
    const s = Ms ? Ms.skillOf(progress, id) : null;
    if (!s || s.lv <= 0 || s.fix) return progress;
    const sc = crossed(j, id, now);
    if (!sc) return progress;
    const t = topicOf(catalog, id);
    let p = Ms.queueShore(progress, [{ id, from, kp, name: (t && t.name) || id, reason: 'trace' }]);
    p = Ms.makeDueForReview(p, id, now);
    j.checked[id] = now; j.ev[id] = [];
    logEvent(j, { t: now, e: 'trace', id, from, score: sc.score });
    return p;
  }

  // Called after Mastery.applyAnswer for every course answer. input: { topicId, kp, ok, mode, now,
  // q, given, event } (event = applyAnswer's event, so a shore-up just queued counts). Returns
  // { progress, fired }.
  function noteAnswer(progress, input, catalog) {
    const i = input || {};
    const mode = i.mode || 'practice';
    if (JIT.skipModes.includes(mode) || !i.topicId) return { progress, fired: null };
    const now = i.now != null ? i.now : Date.now();
    const j = jitOf(progress);
    const qkey = String((i.q && (i.q.key || i.q.id)) || (i.q && i.q.prompt ? i.q.prompt.slice(0, 120) : '') || `${i.topicId}@${now}`);
    const rows = traceOf(i.q, i.topicId, !!i.ok, { mode, kp: i.kp || 0, catalog, given: i.given });
    // A shore-up just queued for this topic (or two failed repairs while its course
    // prerequisites look fresh): the gap may sit below the course.
    const Ms = M();
    const shored = i.event && i.event.k === 'shore';
    const stuck = mode === 'repair' && Ms && Ms.skillOf(progress, i.topicId).repairFails >= 2 && prereqsFresh(progress, catalog, i.topicId, now);
    if (!i.ok && !JIT.assessModes.includes(mode) && (shored || stuck)) {
      for (const e of supportOf(catalog, i.topicId)) {
        if (e.kp != null || e.w < 0.3 || !isFoundation(e.to)) continue;
        const r = rows.find(x => x.id === e.to);
        if (!r) rows.push({ id: e.to, fid: e.to, s: JIT.weight.repair, kind: 'repair' });
        else if (r.s > 0) r.s = Math.round((r.s + JIT.weight.repair) * 100) / 100;
      }
    }
    let p = progress;
    for (const r of rows) {
      const card = j.cards[r.id];
      if (card) {
        // A passed card: a right answer that uses it is implicit review credit; a strong miss brings it back sooner.
        const w = Math.min(1, Math.abs(r.s) / 2);
        if (r.s < 0 && Ms) {
          const pr = Ms.partialReview(card, w, now, 'credit');
          if (pr) j.cards[r.id] = { ...card, fs: pr.fs, due: pr.due };
        } else if (r.s >= 2) j.cards[r.id] = { ...card, due: Math.min(card.due || now, now) };
        continue;
      }
      const list = (j.ev[r.id] || []).filter(x => x.t > now - JIT.windowDays * DAY);
      list.push({ t: now, s: r.s, q: qkey, topic: i.topicId, kp: i.kp || 0, kind: r.kind });
      j.ev[r.id] = list.slice(-40);
      if (!isFoundation(r.id) && r.s > 0) p = traceTopic(p, j, r.id, i.topicId, i.kp || 0, now, catalog);
    }
    p = withJit(p, j);
    return maybeFire(p, now, catalog);
  }

  // The next JIT step, or null. Stages first; then a due review of a passed card if asked.
  function task(progress, now, opts) {
    const j = jitOf(progress);
    if (j.on) {
      if (j.on.retryAt && j.on.retryAt > now) return null;
      return { ...j.on, name: BY_ID[j.on.fid] ? BY_ID[j.on.fid].name : j.on.fid };
    }
    if (opts && opts.reviews) {
      const due = Object.entries(j.cards).filter(([fid, c]) => isFoundation(fid) && c && c.due && c.due <= now).sort((a, b) => a[1].due - b[1].due)[0];
      if (due) return { fid: due[0], stage: 'review', from: due[1].from || null, name: BY_ID[due[0]].name, seed: Math.floor(now / 1000) % 100000, n: 0 };
    }
    return null;
  }
  function question(t) { return t ? questionFor(t.fid, t.stage === 'review' ? 'checks' : t.stage, t.n || 0, t.seed || 0) : null; }

  function logRev(progress, fid, now, rating, rev, ms) {
    const Ms = M();
    if (!Ms || !Ms.logReview) return progress;
    return Ms.logReview(progress, Ms.revlogRow(fid, now, rating, rev.state, rev.elapsed, rev.scheduled, ms, 0, 1, 'jit', true));
  }

  // One answer inside the active stage. Returns { progress, outcome } where outcome is one of
  // 'next' (ask the next question), 'clear' (probe passed: no card), 'card' (show the Key idea),
  // 'pass' (checks passed: return to the topic), 'retry' (checks failed: back tomorrow).
  function answer(progress, ok, now, ms) {
    const j = jitOf(progress);
    const on = j.on;
    if (!on) return { progress, outcome: null };
    on.results = (on.results || []).concat(ok ? 1 : 0);
    on.n = (on.n || 0) + 1;
    if (ok) on.right = (on.right || 0) + 1;
    let outcome = 'next';
    if (on.stage === 'probe') {
      if (!ok) { on.stage = 'card'; on.n = 0; on.right = 0; on.results = []; outcome = 'card'; logEvent(j, { t: now, e: 'probe-miss', fid: on.fid }); }
      else if (on.n >= JIT.probeN) {
        j.on = null; j.checked[on.fid] = now; j.ev[on.fid] = [];
        logEvent(j, { t: now, e: 'probe-pass', fid: on.fid });
        return { progress: withJit(progress, j), outcome: 'clear' };
      }
    } else if (on.stage === 'checks') {
      const r = on.results, last2 = r.length >= 2 && r[r.length - 1] && r[r.length - 2];
      if (on.right >= JIT.checkPass && last2) {
        const Ms = M();
        const rating = on.right === on.n ? Ms.RATING.good : Ms.RATING.hard;
        const rev = Ms.fsrsReview({ lv: 0 }, rating, now);
        j.cards[on.fid] = { lv: 1, fs: rev.fs, due: rev.due, at: now, from: on.from };
        j.ev[on.fid] = [];
        on.stage = 'return'; on.n = 0;
        logEvent(j, { t: now, e: 'pass', fid: on.fid, right: on.right, of: r.length });
        j.on = on;
        return { progress: logRev(withJit(progress, j), on.fid, now, rating, rev, ms), outcome: 'pass' };
      }
      // Can the remaining checks still reach a pass?
      const left = JIT.checkMax - on.n;
      if (left <= 0 || on.right + left < JIT.checkPass) {
        on.stage = 'card'; on.n = 0; on.right = 0; on.results = []; on.retryAt = now + JIT.retryDays * DAY; on.tries = (on.tries || 0) + 1;
        on.seed = (on.seed + 17) % 100000;
        logEvent(j, { t: now, e: 'checks-miss', fid: on.fid });
        // Trace further down: the Key idea's own prerequisites in the hidden layer.
        for (const pid of belowPre(on.fid)) {
          if (!isFoundation(pid) || j.cards[pid]) continue;
          const list = (j.ev[pid] || []).filter(x => x.t > now - JIT.windowDays * DAY);
          list.push({ t: now, s: 1.5, q: `${on.fid}#${on.tries}`, topic: on.from, kp: on.kp || 0, kind: 'g9pre', via: on.fid });
          j.ev[pid] = list.slice(-40);
        }
        outcome = 'retry';
      }
    }
    j.on = on;
    return { progress: withJit(progress, j), outcome };
  }
  function cardSeen(progress, now) {
    const j = jitOf(progress);
    if (!j.on || j.on.stage !== 'card') return progress;
    j.on = { ...j.on, stage: 'checks', n: 0, right: 0, results: [], retryAt: 0 };
    logEvent(j, { t: now, e: 'card', fid: j.on.fid });
    return withJit(progress, j);
  }
  // The learner is back on the topic that triggered the card: the episode is over.
  function finishReturn(progress, now) {
    const j = jitOf(progress);
    if (!j.on || j.on.stage !== 'return') return progress;
    logEvent(j, { t: now, e: 'return', fid: j.on.fid, from: j.on.from });
    j.on = null;
    return withJit(progress, j);
  }
  // A due review of a passed card: one question, scheduled by FSRS.
  function review(progress, fid, ok, now, ms) {
    const j = jitOf(progress);
    const card = j.cards[fid];
    if (!card) return progress;
    const Ms = M();
    const rating = ok ? Ms.RATING.good : Ms.RATING.again;
    const rev = Ms.fsrsReview(card, rating, now);
    j.cards[fid] = { ...card, fs: rev.fs, due: rev.due };
    logEvent(j, { t: now, e: 'review', fid, ok: ok ? 1 : 0 });
    return logRev(withJit(progress, j), fid, now, rating, rev, ms);
  }

  // The active trace for the map: the Key idea being worked on and the path from the topic
  // that slid it in. Null when no episode is open.
  function activeTrace(progress) {
    const j = jitOf(progress);
    if (!j.on || !isFoundation(j.on.fid)) return null;
    const path = Array.isArray(j.on.path) && j.on.path.length ? j.on.path.map(canon) : [j.on.from, j.on.fid].filter(Boolean);
    return { fid: j.on.fid, name: BY_ID[j.on.fid].name, from: j.on.from || null, stage: j.on.stage, path };
  }
  // Every target with evidence in the window, strongest first (admin graph and debugging).
  function gapState(progress, now) {
    const j = jitOf(progress);
    return Object.keys(j.ev).map(id => ({ id, ...scoreOf(j, id, now), card: !!j.cards[id], checked: j.checked[id] || 0 }))
      .filter(x => x.rows.length).map(x => ({ id: x.id, score: x.score, questions: x.questions, card: x.card, checked: x.checked, kinds: [...new Set(x.rows.map(r => r.kind))], topics: [...new Set(x.rows.map(r => r.topic))] }))
      .sort((a, b) => b.score - a.score);
  }

  // Passed cards for the course map, with the topic each was added from and its memory (0-1 or null).
  function mapItems(progress, now) {
    const j = jitOf(progress);
    const Ms = M();
    return Object.entries(j.cards).filter(([fid]) => isFoundation(fid)).map(([fid, c]) => ({
      fid, name: BY_ID[fid].name, short: BY_ID[fid].short, from: c.from || null, at: c.at || 0,
      due: c.due || 0, memory: Ms && Ms.retrievability ? Ms.retrievability(c, now) : null,
    })).sort((a, b) => a.at - b.at);
  }

  // Problem of the day: the static Key idea behind a missed past-paper part, from the memo text
  // and the topics the repair path names. Stateless: reads only what the result already holds.
  function potdKeyIdea(rec) {
    if (!rec || rec.correct) return null;
    // The part's reviewed static tags first, then a cue in the memo, then the strongest support link.
    const gaps = Array.isArray(rec.gaps) ? rec.gaps.map(canon).filter(isFoundation) : [];
    if (gaps.length) return BY_ID[gaps[0]];
    const text = JSON.stringify(rec.solution || '') + ' ' + String(rec.memoAnswer || '');
    for (const F of FOUNDATIONS) if (F.cue.test(text)) return F;
    const ids = rec.repair && Array.isArray(rec.repair.nodes) ? rec.repair.nodes.filter(n => n.role === 'question' || n.role === 'also').map(n => n.id) : [];
    let best = null;
    for (const e of (GL() ? GL().SUPPORT : [])) if (e.kp == null && ids.includes(e.from) && isFoundation(e.to) && e.w >= 0.4 && (!best || e.w > best.w)) best = { F: BY_ID[e.to], w: e.w };
    return best ? best.F : null;
  }

  // Grade 9 and Grade 10 Key ideas (g9-nodes.js) add themselves here.
  function register(nodes) {
    for (const F of nodes || []) {
      if (!F || !F.id || BY_ID[F.id]) continue;
      FOUNDATIONS.push(F);
      BY_ID[F.id] = F;
    }
  }

  const Foundations = { JIT, FOUNDATIONS, BY_ID, isFoundation, rng, numQ, helpers: { ri, pick, gcd, lcm, paren, fr, near, TRI, TRIPLES, NAMES }, questionFor, trapFor, traceOf, evidenceOf, supportOf, inGraphClear, scoreOf, maybeFire, noteAnswer, task, question, answer, cardSeen, finishReturn, review, activeTrace, gapState, mapItems, potdKeyIdea, jitOf, register, canon };
  if (typeof module !== 'undefined' && module.exports) module.exports = Foundations;
  root.Foundations = Foundations;
  // Node: load the other Key ideas now (the browser loads g9-nodes.js with its own script tag).
  if (typeof module !== 'undefined' && module.exports && typeof require === 'function') require('./g9-nodes.js');
})(typeof globalThis !== 'undefined' ? globalThis : this);
