/* Exponent lessons for the Grade 12 CAPS course: exponential equations with a
   common base or a common power, and equations with rational exponents
   (Paper 1, question 1). Same shape as the geometry lessons: key words, a
   short explanation, a picture, the methods you will write as reasons, worked
   examples from easy to harder as Statement | Reason, and a memory tip.

   The order of ideas follows Siyavula Everything Maths Grade 10, ch. 2 and
   Grade 11, ch. 1, exponents and surds (CC BY 3.0, siyavula.com), used for
   structure only. The "undo with the reciprocal power" framing is the one in
   OpenStax College Algebra 2e, 1.3 (ideas only). Pacing of examples follows
   Paul's Online Notes. All wording and examples are our own. Loaded after
   caps-gen.js and before kp-lessons.js. */
(function (root) {
  'use strict';
  const SIYAVULA = 'Siyavula Everything Maths Grade 10–11, exponents and surds (CC BY)';
  const OPENSTAX = 'OpenStax College Algebra 2e, 1.3 (ideas only)';
  const PAUL = "Paul's Online Notes (pacing of examples)";
  const SRC = [SIYAVULA, OPENSTAX, PAUL];

  // A power as plain SVG text: base with a raised exponent.
  const pw = (b, e) => `${b}<tspan dy="-9" font-size="12">${e}</tspan><tspan dy="9"> </tspan>`;
  // Two boxes joined by a forward arrow (top label) and a return arrow (bottom label).
  function loopFig(left, right, top, bottom, caption) {
    const box = (x, t) => `<rect x="${x}" y="40" width="120" height="44" rx="10" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="${x + 60}" y="68" font-size="17" text-anchor="middle" fill="currentColor">${t}</text>`;
    const arrow = (y, x1, x2, label, dy) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="currentColor" stroke-width="1.5" marker-end="url(#xa)"/><text x="${(x1 + x2) / 2}" y="${y + dy}" font-size="13" text-anchor="middle" fill="currentColor">${label}</text>`;
    const body = `<defs><marker id="xa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>` +
      box(20, left) + box(260, right) + arrow(52, 146, 254, top, -10) + arrow(74, 254, 146, bottom, 20);
    return `<figure class="qfig"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 110" width="400" role="img" aria-label="${caption}">${body}</svg><figcaption>${caption}</figcaption></figure>`;
  }
  const none = () => '';

  const M = {
    sameBase: ['same base, so exponents equal', 'If two powers of the same base are equal, their exponents are equal (base not 0, 1 or −1).'],
    prime: ['write as a power of a prime', 'Rewrite each number as a power of 2, 3 or 5, such as 8 = 2³ or 27 = 3³.'],
    powPow: ['(aᵐ)ⁿ = aᵐⁿ', 'A power of a power: multiply the exponents.'],
    factor: ['take out the common factor', 'Take out the smallest power of the base, like taking x out of x³ + x.'],
    split: ['aᵐ⁺ⁿ = aᵐ · aⁿ', 'Split a sum in the exponent into a product of powers.'],
    divide: ['divide both sides', 'Do the same to both sides to get the power on its own.'],
    recip: ['raise both sides to the reciprocal', 'Raise both sides to q/p to undo an exponent of p/q, because (p/q)(q/p) = 1.'],
    neg: ['a⁻ⁿ = 1/aⁿ', 'A negative exponent means the reciprocal.'],
  };

  const EXP_SOLVE = [
    { title: 'Same-base exponential equations', steps: [{
      title: 'Equal powers of the same base have equal exponents',
      words: [
        ['exponential equation', 'an equation with the unknown in the exponent, like $3^{x}=81$.'],
        ['base', 'the number being raised to a power: in $2^{5}$ the base is $2$.'],
        ['prime base', 'a base of $2$, $3$ or $5$. Most exam numbers are powers of one of these.'],
      ],
      explain: `<p>You already know $2^{3}=8$. Turn the question around: if $2^{x}=8$, what is $x$? Write $8$ as $2^{3}$, so $2^{x}=2^{3}$. Two powers of the same base can only be equal if their exponents are equal, so $x=3$.</p>
<p>The method has three moves:</p>
<ol><li>Write <b>every</b> base as a power of the same prime, using $(a^{m})^{n}=a^{mn}$: $8^{x+1}=(2^{3})^{x+1}=2^{3x+3}$.</li>
<li>Once both sides are single powers of that prime, set the exponents equal.</li>
<li>Solve the ordinary equation you get, and check your answer in the original.</li></ol>
<p>This only works when each side is <b>one</b> power. If a side has a sum like $2^{x}+2^{x+1}$, you need the common-factor method in part 3.</p>`,
      fig: () => loopFig(pw('8', 'x+1'), pw('2', '3(x+1)'), 'write 8 as 2³', 'same thing', '8 to the x+1 is the same as 2 to the 3(x+1)'),
      figNote: '$8^{x+1}$ and $2^{3(x+1)}$ are the same number written two ways. Once both sides use base $2$, compare exponents.',
      reasons: [M.prime, M.powPow, M.sameBase],
      examples: [
        { level: 'Start here', fig: none, q: 'Solve for $x$: $3^{x}=81$.',
          rows: [['3^{x}=3^{4}', 'write as a power of a prime'], ['x=4', 'same base, so exponents equal']], answer: '$x=4$' },
        { level: 'A step up', fig: none, q: 'Solve for $x$: $8^{x+1}=4^{x}$.',
          rows: [['(2^{3})^{x+1}=(2^{2})^{x}', 'write as a power of a prime'], ['2^{3x+3}=2^{2x}', '(aᵐ)ⁿ = aᵐⁿ'], ['3x+3=2x', 'same base, so exponents equal'], ['x=-3', '']],
          answer: '$x=-3$', note: 'Check: $8^{-2}=\\frac{1}{64}$ and $4^{-3}=\\frac{1}{64}$.' },
        { level: 'A fraction answer', fig: none, q: 'Solve for $x$: $9^{2x-1}=27$.',
          rows: [['3^{2(2x-1)}=3^{3}', 'write as a power of a prime'], ['4x-2=3', 'same base, so exponents equal'], ['x=\\tfrac{5}{4}', '']],
          answer: '$x=\\frac{5}{4}$', note: 'Exact answers can be fractions. Leave them as fractions.' },
      ],
      tip: 'Same base first, then compare exponents. The exponent equation is just a linear equation.',
      sources: SRC,
    }] },
    { title: 'Take out the smallest power', steps: [{
      title: 'Sums of powers: take out a common factor',
      words: [
        ['common factor', 'something that divides every term, so you can write it once outside brackets.'],
        ['smallest power', 'of $3^{2015}$ and $3^{2013}$, the smaller is $3^{2013}$. It divides both.'],
      ],
      explain: `<p>The laws of exponents are about <b>multiplying and dividing</b> powers. There is no law for adding them: $3^{2015}+3^{2013}$ is <b>not</b> $3^{4028}$.</p>
<p>Instead, treat it like $x^{3}+x$, where you would take out $x$. Split the bigger power with $a^{m+n}=a^{m}\\cdot a^{n}$ so the smaller power appears in both terms:</p>
$$3^{2015}+3^{2013}=3^{2013}\\cdot 3^{2}+3^{2013}=3^{2013}(9+1)=3^{2013}\\cdot 10$$
<p>Now the huge power is a single factor, and it can cancel with a power in the denominator. That is why these questions say "without a calculator": no calculator can show $3^{2015}$, but the common factor makes it easy.</p>`,
      fig: () => loopFig(pw('3', '2015') + ' + ' + pw('3', '2013'), pw('3', '2013') + '(9 + 1)', 'take out 3²⁰¹³', 'expand back', 'Taking out the smallest power'),
      figNote: 'Expanding $3^{2013}(9+1)$ gives back $3^{2015}+3^{2013}$, which is how you check the factor.',
      reasons: [M.split, M.factor, M.powPow],
      examples: [
        { level: 'Start here', fig: none, q: 'Simplify: $\\dfrac{2^{x+3}+2^{x}}{9}$.',
          rows: [['2^{x}\\cdot 2^{3}+2^{x}', 'aᵐ⁺ⁿ = aᵐ · aⁿ'], ['2^{x}(8+1)=9\\cdot 2^{x}', 'take out the common factor'], ['\\dfrac{9\\cdot 2^{x}}{9}=2^{x}', '']], answer: '$2^{x}$' },
        { level: 'A step up', fig: none, q: 'Simplify without a calculator: $\\dfrac{5^{100}-5^{98}}{25^{49}}$.',
          rows: [['5^{98}(5^{2}-1)=24\\cdot 5^{98}', 'take out the common factor'], ['25^{49}=(5^{2})^{49}=5^{98}', '(aᵐ)ⁿ = aᵐⁿ'], ['\\dfrac{24\\cdot 5^{98}}{5^{98}}=24', '']], answer: '$24$' },
        { level: 'Exam size', fig: none, q: 'Simplify without a calculator: $\\dfrac{3^{2015}+3^{2013}}{9^{1006}}$.',
          rows: [['3^{2013}(3^{2}+1)=10\\cdot 3^{2013}', 'take out the common factor'], ['9^{1006}=(3^{2})^{1006}=3^{2012}', '(aᵐ)ⁿ = aᵐⁿ'], ['\\dfrac{10\\cdot 3^{2013}}{3^{2012}}=10\\cdot 3=30', '']],
          answer: '$30$', note: '$2013-2012=1$, so one factor of $3$ is left over.' },
      ],
      tip: 'Plus or minus between powers? Take out the smallest one. Times or divide? Use the exponent laws.',
      sources: SRC,
    }] },
    { title: 'Solve by taking out a common power', steps: [{
      title: 'Common factor, then same base',
      words: [
        ['isolate', 'get one power on its own on one side of the equation.'],
      ],
      explain: `<p>Put the last two parts together. In $2^{x+2}+2^{x}=20$ the left side is a sum, so you cannot compare exponents yet. First take out the smallest power:</p>
$$2^{x}(2^{2}+1)=20\\quad\\Rightarrow\\quad 5\\cdot 2^{x}=20\\quad\\Rightarrow\\quad 2^{x}=4=2^{2}$$
<p>Now each side is a single power of $2$, and the same-base rule gives $x=2$.</p>
<p>When the exponents are both shifted, like $3^{x+1}-3^{x-2}$, the smallest power is $3^{x-2}$: take it out, then solve for $x-2$ first.</p>`,
      fig: () => loopFig(pw('2', 'x+2') + ' + ' + pw('2', 'x'), '5 · ' + pw('2', 'x'), 'take out 2ˣ', 'expand back', 'A sum of powers becomes one power times a number'),
      figNote: 'After the factor comes out, divide by the number in the bracket to isolate the power.',
      reasons: [M.factor, M.divide, M.sameBase],
      examples: [
        { level: 'Start here', fig: none, q: 'Solve for $x$: $2^{x+2}+2^{x}=20$.',
          rows: [['2^{x}(2^{2}+1)=20', 'take out the common factor'], ['2^{x}=4=2^{2}', 'divide both sides'], ['x=2', 'same base, so exponents equal']], answer: '$x=2$' },
        { level: 'A step up', fig: none, q: 'Solve for $x$: $3^{x+3}-3^{x+2}=486$.',
          rows: [['3^{x+2}(3-1)=486', 'take out the common factor'], ['3^{x+2}=243=3^{5}', 'divide both sides'], ['x+2=5', 'same base, so exponents equal'], ['x=3', '']], answer: '$x=3$' },
        { level: 'Shifted down', fig: none, q: 'Solve for $x$: $5^{x+1}+5^{x-1}=130$.',
          rows: [['5^{x-1}(5^{2}+1)=130', 'take out the common factor'], ['5^{x-1}=5=5^{1}', 'divide both sides'], ['x-1=1', 'same base, so exponents equal'], ['x=2', '']],
          answer: '$x=2$', note: 'The smallest power is $5^{x-1}$, so the bracket is $5^{2}+1$: the gap between the exponents is $2$.' },
      ],
      tip: 'Factor, divide, then compare exponents.',
      sources: SRC,
    }] },
  ];

  const EXP_RAT_EQ = [
    { title: 'Solve $x^{p/q}=c$ with the reciprocal power', steps: [{
      title: 'Undo a fractional exponent with its reciprocal',
      words: [
        ['reciprocal', 'a fraction flipped over: the reciprocal of $\\frac{3}{2}$ is $\\frac{2}{3}$, and of $-\\frac{5}{3}$ is $-\\frac{3}{5}$.'],
        ['rational exponent', 'an exponent that is a fraction. $x^{\\frac{p}{q}}$ means the $q$th root of $x$, raised to the power $p$.'],
      ],
      explain: `<p>In rational exponents you worked out values like $9^{\\frac{3}{2}}=(\\sqrt{9})^{3}=27$. Now the question runs backwards: if $x^{\\frac{3}{2}}=27$, what is $x$?</p>
<p>Use the power-of-a-power law. Raising $x^{\\frac{3}{2}}$ to the power $\\frac{2}{3}$ multiplies the exponents, and $\\frac{3}{2}\\times\\frac{2}{3}=1$:</p>
$$\\left(x^{\\frac{3}{2}}\\right)^{\\frac{2}{3}}=x^{1}=x$$
<p>Whatever you do to one side you do to the other, so $x=27^{\\frac{2}{3}}$. Write $27$ as $3^{3}$ and the root comes out exactly: $x=(3^{3})^{\\frac{2}{3}}=3^{2}=9$.</p>
<p>A negative exponent works the same way: the reciprocal of $-\\frac{2}{3}$ is $-\\frac{3}{2}$, keeping the minus sign.</p>
<p><b>One trap.</b> If the top of the exponent is even and the bottom is odd, like $x^{\\frac{2}{3}}=4$, then $x$ can be negative too: $(-8)^{\\frac{2}{3}}=(\\sqrt[3]{-8})^{2}=4$. So $x=\\pm 8$. The practice here avoids that case, but look out for it in the exam.</p>`,
      fig: () => loopFig(pw('x', '3/2'), '27', 'raise to 3/2', 'raise to 2/3', 'Raising to 3/2 and then to 2/3 gets back to x'),
      figNote: 'The power $\\frac{3}{2}$ takes $9$ to $27$. The reciprocal power $\\frac{2}{3}$ takes $27$ back to $9$.',
      reasons: [M.recip, M.prime, M.powPow, M.neg],
      examples: [
        { level: 'Start here', fig: none, q: 'Solve for $x$: $x^{\\frac{3}{2}}=27$.',
          rows: [['\\left(x^{\\frac{3}{2}}\\right)^{\\frac{2}{3}}=27^{\\frac{2}{3}}', 'raise both sides to the reciprocal'], ['x=(3^{3})^{\\frac{2}{3}}', 'write as a power of a prime'], ['x=3^{2}=9', '(aᵐ)ⁿ = aᵐⁿ']], answer: '$x=9$' },
        { level: 'A step up', fig: none, q: 'Solve for $x$: $x^{\\frac{3}{4}}=8$.',
          rows: [['x=8^{\\frac{4}{3}}', 'raise both sides to the reciprocal'], ['x=(2^{3})^{\\frac{4}{3}}=2^{4}=16', '(aᵐ)ⁿ = aᵐⁿ']], answer: '$x=16$', note: 'Check: $16^{\\frac{3}{4}}=(\\sqrt[4]{16})^{3}=2^{3}=8$.' },
        { level: 'Negative exponent', fig: none, q: 'Solve for $x$: $x^{-\\frac{2}{3}}=\\frac{1}{9}$.',
          rows: [['x=\\left(\\tfrac{1}{9}\\right)^{-\\frac{3}{2}}', 'raise both sides to the reciprocal'], ['x=(3^{-2})^{-\\frac{3}{2}}', 'a⁻ⁿ = 1/aⁿ'], ['x=3^{3}=27', '(aᵐ)ⁿ = aᵐⁿ']],
          answer: '$x=27$', note: 'Here $x$ could also be $-27$, because the top of $\\frac{2}{3}$ is even and the bottom is odd. A memo usually asks for $x>0$ or accepts both.' },
      ],
      tip: 'Flip the exponent and raise both sides to it. Keep the sign.',
      sources: SRC,
    }] },
    { title: 'Divide first: $a\\,x^{\\pm p/q}=c$', steps: [{
      title: 'Isolate the power, then use the reciprocal',
      words: [
        ['coefficient', 'the number multiplying the power, like the $2$ in $2x^{-\\frac{5}{3}}$.'],
      ],
      explain: `<p>Exam questions put a number in front: $2x^{-\\frac{5}{3}}=64$. The exponent belongs to $x$ only, not to the $2$, so the $2$ must go first. Divide both sides by it:</p>
$$x^{-\\frac{5}{3}}=32$$
<p>Now raise both sides to $-\\frac{3}{5}$ and write $32$ as $2^{5}$:</p>
$$x=32^{-\\frac{3}{5}}=(2^{5})^{-\\frac{3}{5}}=2^{-3}=\\frac{1}{8}$$
<p>A negative exponent with a whole number on the right gives a fraction answer, and that is normal. Leave it as an exact fraction.</p>`,
      fig: () => loopFig('2' + pw('x', '−5/3') + ' = 64', pw('x', '−5/3') + ' = 32', 'divide by 2', 'times 2', 'Divide by the coefficient first'),
      figNote: 'Raising $2x^{-\\frac{5}{3}}$ to the power $-\\frac{3}{5}$ straight away would also change the $2$. Divide first.',
      reasons: [M.divide, M.recip, M.prime, M.powPow],
      examples: [
        { level: 'Start here', fig: none, q: 'Solve for $x$: $3x^{\\frac{1}{2}}=12$.',
          rows: [['x^{\\frac{1}{2}}=4', 'divide both sides'], ['x=4^{2}=16', 'raise both sides to the reciprocal']], answer: '$x=16$' },
        { level: 'A step up', fig: none, q: 'Solve for $x$: $4x^{\\frac{2}{5}}=36$.',
          rows: [['x^{\\frac{2}{5}}=9', 'divide both sides'], ['x=9^{\\frac{5}{2}}', 'raise both sides to the reciprocal'], ['x=(3^{2})^{\\frac{5}{2}}=3^{5}=243', '(aᵐ)ⁿ = aᵐⁿ']], answer: '$x=243$', note: 'The bottom of $\\frac{2}{5}$ is odd and the top is even, so $x=-243$ works too.' },
        { level: 'Exam form', fig: none, q: 'Solve for $x$: $2x^{-\\frac{5}{3}}=64$.',
          rows: [['x^{-\\frac{5}{3}}=32', 'divide both sides'], ['x=32^{-\\frac{3}{5}}', 'raise both sides to the reciprocal'], ['x=(2^{5})^{-\\frac{3}{5}}=2^{-3}', '(aᵐ)ⁿ = aᵐⁿ'], ['x=\\tfrac{1}{8}', 'a⁻ⁿ = 1/aⁿ']],
          answer: '$x=\\frac{1}{8}$', note: 'Check: $\\left(\\tfrac{1}{8}\\right)^{-\\frac{5}{3}}=8^{\\frac{5}{3}}=2^{5}=32$, and $2\\times 32=64$.' },
      ],
      tip: 'Divide, flip, prime. In that order.',
      sources: SRC,
    }] },
  ];

  const KpLessonsExp = { 'exp-solve': EXP_SOLVE, 'exp-rat-eq': EXP_RAT_EQ };
  if (typeof module !== 'undefined' && module.exports) module.exports = KpLessonsExp;
  root.KpLessonsExp = KpLessonsExp;
})(typeof globalThis !== 'undefined' ? globalThis : this);
