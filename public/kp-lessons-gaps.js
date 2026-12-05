/* Lessons for the knowledge points added in TOG-41 to close exam gaps: the
   skills Paper 1 and Paper 2 test most that the course did not yet teach.
   Same shape as the other lessons: key words, a short explanation, a picture,
   the reasons you will write, worked examples from easy to harder as
   Statement | Reason, and a memory tip.

   Provenance (per lesson in `sources`): the method and answer format of each
   lesson follow the NSC marking memoranda (Nov 2012–Nov 2021, used for method
   only; no exam question is reproduced). The order of ideas follows Siyavula
   Everything Maths Grade 10–12 (CC BY 3.0, siyavula.com) and the DBE Mind the
   Gap study guides, used for structure only. All wording, numbers and
   examples are our own. Each lesson sits at its KP's position in the topic,
   so earlier positions are left empty. Loaded after caps-gen.js and before
   kp-lessons.js. */
(function (root) {
  'use strict';
  const CapsGen = root.CapsGen || (typeof require === 'function' ? require('./caps-gen.js') : null);
  const plot = o => CapsGen.plotFig(o);
  const MEMO = 'NSC marking memoranda Nov 2012–2021 (method and answer format only)';
  const GAP = 'DBE Mind the Gap Grade 12 Mathematics (structure only)';
  const none = () => '';
  const G = {};
  const add = (topic, pos, lesson) => { (G[topic] = G[topic] || [])[pos] = lesson; };
  const fig = (w, h, body, caption) => `<figure class="qfig"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${Math.min(w, 420)}" role="img" aria-label="${caption}">${body}</svg><figcaption>${caption}</figcaption></figure>`;
  const T = (x, y, t, a = 'middle', s = 12) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" fill="currentColor">${t}</text>`;
  const Ln = (x1, y1, x2, y2, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.5"${extra}/>`;
  const dash = ' stroke-dasharray="5 4"';
  const faint = ' stroke-opacity="0.2"';
  const Dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`;

  // ---- histograms kp2: reading an ogive ------------------------------------
  // An ogive through (bounds[i]; cf[i]), with optional reading lines at a
  // cumulative frequency `at`.
  function ogive(bounds, cf, at, caption) {
    const top = Math.ceil(cf[cf.length - 1] / 10) * 10, n = bounds.length - 1;
    const X = i => 50 + i * 300 / n, Y = v => 200 - v * 170 / top;
    let b = '';
    for (let v = 0; v <= top; v += 10) b += Ln(50, Y(v), 350, Y(v), faint) + T(40, Y(v) + 4, v, 'end');
    bounds.forEach((x, i) => { b += Ln(X(i), 30, X(i), 200, faint) + T(X(i), 216, x); });
    b += Ln(50, 200, 355, 200) + Ln(50, 200, 50, 25);
    b += `<polyline points="${cf.map((v, i) => `${X(i)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/>` + cf.map((v, i) => Dot(X(i), Y(v))).join('');
    if (at != null) {
      let i = 0; while (cf[i + 1] < at) i++;
      const xr = X(i) + (at - cf[i]) / (cf[i + 1] - cf[i]) * (X(i + 1) - X(i));
      b += Ln(50, Y(at), xr, Y(at), dash) + Ln(xr, Y(at), xr, 200, dash) + `<circle cx="${xr}" cy="${Y(at)}" r="4" fill="none" stroke="currentColor" stroke-width="2"/>`;
    }
    return fig(370, 228, b, caption);
  }
  const OG_B = [20, 30, 40, 50, 60, 70, 80], OG_CF = [0, 4, 13, 33, 49, 57, 60];
  add('histograms', 2, { title: 'Read an ogive (cumulative frequency graph)', steps: [{
    title: 'An ogive counts everything up to a value',
    words: [
      ['cumulative frequency', 'the running total: how many data values are less than or equal to the end of a class.'],
      ['ogive', 'the graph of cumulative frequency against the upper end of each class, joined point to point.'],
      ['percentile', 'the value below which that percentage of the data lies: the 75th percentile has 75% of the data below it.'],
    ],
    explain: `<p>A frequency table tells you how many values are <b>in</b> each class. An ogive tells you how many are <b>up to</b> a value. Each point is plotted at the <b>upper end</b> of its class, and the graph starts on the axis at the lower end of the first class, with a count of $0$.</p>
<p>Every ogive question is one of four readings:</p>
<ul><li><b>Up to a value</b>: go up from the value on the horizontal axis to the curve, then across to the cumulative frequency.</li>
<li><b>More than a value</b>: read up to the value, then subtract from the total (the height of the last point).</li>
<li><b>Between two values</b>: read at both and subtract.</li>
<li><b>A position</b> (median, quartile, percentile): find the position on the vertical axis first, $\\tfrac{1}{2}n$ for the median, $\\tfrac{1}{4}n$ and $\\tfrac{3}{4}n$ for the quartiles, $\\tfrac{p}{100}n$ for the $p$th percentile, then go across to the curve and down.</li></ul>
<p>The <b>modal class</b> is the class with the biggest jump in cumulative frequency, which is where the ogive is <b>steepest</b>. Readings from a graph are estimates, so memos accept a small range.</p>`,
    fig: () => ogive(OG_B, OG_CF, 30, 'Median of 60 values: across from 30, down to about 48,5'),
    figNote: 'There are $60$ values, so the median is at position $30$. Across from $30$ to the curve and down gives about $48{,}5$ kg.',
    reasons: [
      ['read up, then across', 'A value on the horizontal axis gives the count of data up to that value.'],
      ['total − reading', 'More than a value = total minus the number up to that value.'],
      ['position ½n, ¼n, ¾n', 'Find the median or quartile position on the cumulative frequency axis first, then read across and down.'],
      ['steepest part', 'The biggest jump between points is the class with the highest frequency: the modal class.'],
    ],
    examples: [
      { level: 'Start here', fig: () => ogive(OG_B, OG_CF, null, 'Ogive of the masses (kg) of 60 bags'),
        q: 'The ogive shows the masses (in kg) of $60$ bags. How many bags weigh more than $60$ kg?',
        rows: [['\\text{total}=60', 'the last point'], ['\\text{up to }60\\text{ kg}: 49', 'read up, then across'], ['60-49=11', 'total − reading']], answer: '$11$ bags' },
      { level: 'A step up', fig: none,
        q: 'Use the same ogive. Estimate the interquartile range.',
        rows: [['Q_1\\text{ at position }\\tfrac{1}{4}(60)=15', 'position ½n, ¼n, ¾n'], ['Q_1\\approx 41\\text{ kg}', 'read up, then across'], ['Q_3\\text{ at position }\\tfrac{3}{4}(60)=45', 'position ½n, ¼n, ¾n'], ['Q_3\\approx 57{,}5\\text{ kg}', 'read up, then across'], ['IQR\\approx 57{,}5-41=16{,}5\\text{ kg}', '']],
        answer: 'About $16{,}5$ kg', note: 'Graph readings are estimates. A memo accepts a small range either side.' },
      { level: 'Exam form', fig: none,
        q: 'Use the same ogive. Write down the modal class, and estimate the $90$th percentile.',
        rows: [['\\text{jumps}: 4;\\,9;\\,20;\\,16;\\,8;\\,3', 'steepest part'], ['\\text{modal class: }40<x\\le 50', ''], ['\\text{position } 0{,}9\\times 60=54', 'position ½n, ¼n, ¾n'], ['P_{90}\\approx 66\\text{ kg}', 'read up, then across']],
        answer: 'Modal class $40<x\\le 50$; $P_{90}\\approx 66$ kg', note: 'The jumps are the class frequencies. You can see the biggest one without arithmetic: it is the steepest segment.' },
    ],
    tip: 'Up then across for a count. Across then down for a position. Subtract from the total for "more than".',
    sources: ['Siyavula Everything Maths Grade 11, statistics: ogives (CC BY)', 'OpenStax Introductory Statistics 2.2 (ideas only)', GAP, MEMO],
  }] });

  // ---- graph-ineq: inequalities read from graphs ----------------------------
  const IN_GRAPH = [
    ['above / below', '$f(x)>g(x)$ means the graph of $f$ is above the graph of $g$; $f(x)<g(x)$ means below.'],
    ['boundaries', 'The $x$-values where the graphs meet, where a graph cuts the $x$-axis, and vertical asymptotes.'],
    ['≥ includes, > excludes', 'Include a boundary only when equality is allowed. An asymptote is never included.'],
  ];
  const para = x => -x * x + 2 * x + 8, line = x => x + 2;
  add('graph-ineq', 0, { title: 'One graph above another', steps: [{
    title: 'Read where one graph is above the other',
    words: [
      ['point of intersection', 'a point where two graphs meet, so $f(x)=g(x)$ there. Its $x$-value is a boundary.'],
      ['vertical asymptote', 'a vertical line the graph approaches but never touches; the function is undefined on it.'],
      ['interval notation', 'a way to write a set of $x$-values, like $-2\le x\le 3$ or $x<1$ or $x>4$.'],
    ],
    explain: `<p>An inequality between two functions is a question about a picture. $f(x)\ge g(x)$ asks: <b>for which $x$ is the graph of $f$ on or above the graph of $g$?</b> $g(x)<0$ asks where the graph of $g$ is below the $x$-axis, because the $x$-axis is the line $y=0$.</p>
<ol><li>Find the <b>boundaries</b>: the $x$-values where the two graphs meet (or where one graph cuts the $x$-axis), and any vertical asymptote. Exam questions usually give these or ask for them in an earlier part.</li>
<li>Look at each stretch between boundaries and see which graph is on top.</li>
<li>Write the $x$-values. Use $\le$ or $\ge$ at a meeting point when the question has $\ge$ or $\le$, and strict signs when it has $>$ or $<$. An asymptote is always strict, because the function has no value there.</li></ol>
<p>A trig graph works the same way, but stay inside the interval the question gives: the ends of that interval are boundaries too.</p>`,
    fig: () => plot({ xr: [-4, 5], yr: [-3, 11], fns: [para, line], marks: [-2, 3], dots: [[-2, 0], [3, 5]], caption: 'f (solid) is above g (dashed) between x = -2 and x = 3' }),
    figNote: 'The parabola $f(x)=-x^{2}+2x+8$ is above the line $g(x)=x+2$ between the intersections, so $f(x)\ge g(x)$ for $-2\le x\le 3$.',
    reasons: IN_GRAPH,
    examples: [
      { level: 'Start here', fig: none,
        q: '$f(x)=-x^{2}+2x+8$ and $g(x)=x+2$ meet at $x=-2$ and $x=3$ (see the picture above). For which $x$ is $f(x)\ge g(x)$?',
        rows: [['x=-2\\text{ and }x=3', 'boundaries'], ['f\\text{ is above }g\\text{ between them}', 'above / below'], ['-2\\le x\\le 3', '≥ includes, > excludes']], answer: '$-2\\le x\\le 3$' },
      { level: 'A step up', fig: () => plot({ xr: [-3, 8], yr: [-7, 7], fns: [x => 6 / (x - 1) - 2], asym: [1], marks: [1, 4], dots: [[4, 0]], caption: 'g(x) = 6/(x - 1) - 2 with asymptote x = 1' }),
        q: '$g(x)=\\dfrac{6}{x-1}-2$. For which $x$ is $g(x)\\ge 0$?',
        rows: [['\\dfrac{6}{x-1}-2=0\\Rightarrow x=4', 'boundaries'], ['x=1\\text{ is the vertical asymptote}', 'boundaries'], ['g\\text{ is above the }x\\text{-axis between }1\\text{ and }4', 'above / below'], ['1<x\\le 4', '≥ includes, > excludes']],
        answer: '$1<x\\le 4$', note: '$x=4$ is included because $g(4)=0$. $x=1$ is not, because $g(1)$ does not exist.' },
      { level: 'A step up', fig: none,
        q: '$f(x)=-x^{2}+4x+6$. For which $x$ is $f(x)>6$?',
        rows: [['f(0)=6', 'boundaries'], ['\\text{axis of symmetry }x=2,\\text{ so }f(4)=6', 'boundaries'], ['f\\text{ is above }y=6\\text{ between }0\\text{ and }4', 'above / below'], ['0<x<4', '≥ includes, > excludes']],
        answer: '$0<x<4$', note: 'The $y$-intercept and the axis of symmetry give the second boundary without solving anything.' },
      { level: 'Exam form', fig: () => plot({ xr: [0, 360], yr: [-2.6, 2.6], fns: [x => 2 * Math.cos(x * Math.PI / 180), () => 1], marks: [60, 300], dots: [[60, 1], [300, 1]], caption: 'y = 2cos x and y = 1 for x from 0° to 360°' }),
        q: 'For $x\\in[0^\\circ;360^\\circ]$, for which $x$ is $2\\cos x\\le 1$?',
        rows: [['2\\cos x=1\\Rightarrow x=60^\\circ\\text{ or }300^\\circ', 'boundaries'], ['\\text{the curve is below }y=1\\text{ between them}', 'above / below'], ['60^\\circ\\le x\\le 300^\\circ', '≥ includes, > excludes']],
        answer: '$60^\\circ\\le x\\le 300^\\circ$' },
    ],
    tip: 'Turn the inequality into words: "where is f above g?" Then read boundaries, compare, and decide which ends to include.',
    sources: ['Siyavula Everything Maths Grade 11–12, functions (CC BY)', 'OpenStax College Algebra 2e, 2.7 (ideas only)', GAP, MEMO],
  }] });

  const SIGN = [
    ['same signs → positive', 'A product of two positives or two negatives is positive.'],
    ['different signs → negative', 'A product of a positive and a negative is negative.'],
    ['sign from the graph', 'A function is positive where its graph is above the $x$-axis and negative where it is below.'],
    ['≥ includes, > excludes', 'Include a boundary only when equality is allowed.'],
  ];
  add('graph-ineq', 1, { title: 'The sign of a product $f(x)\\cdot g(x)$', steps: [{
    title: 'Multiply signs, not values',
    words: [
      ['sign chart', 'a number line split at the boundaries, with the sign of each factor written on each piece.'],
      ['x-intercept', 'where a graph cuts the $x$-axis. A factor changes sign there, so it is a boundary.'],
    ],
    explain: `<p>To decide where $f(x)\cdot g(x)\le 0$ you do not need any formulas. You only need the <b>sign</b> of each factor, and the graphs show it: positive above the $x$-axis, negative below.</p>
<ol><li>Mark every $x$-intercept of $f$ and of $g$ on a number line. These are the only places a sign can change.</li>
<li>On each piece, write the sign of $f$ and the sign of $g$ from the graph.</li>
<li>Multiply: same signs give $+$, different signs give $-$.</li>
<li>Pick the pieces you need. With $\le$ or $\ge$, the intercepts are included, because the product is $0$ there.</li></ol>
<p>Two shortcuts the exam likes: if one factor is always positive (like $2^{x}$ or $x^{2}+1$), the product has the same sign as the other factor; and $x\cdot f(x)$ is the product of $f$ with the line $y=x$, which is negative left of $0$ and positive right of it.</p>`,
    fig: () => plot({ xr: [-3, 7], yr: [-8, 8], fns: [x => (x + 1) * (x - 3), x => x - 5], marks: [-1, 3, 5], caption: 'f(x) = (x + 1)(x - 3) solid, g(x) = x - 5 dashed' }),
    figNote: 'Signs of $f$ then $g$: left of $-1$: $+,-$; from $-1$ to $3$: $-,-$; from $3$ to $5$: $+,-$; right of $5$: $+,+$.',
    reasons: SIGN,
    examples: [
      { level: 'Start here', fig: none,
        q: 'Use the picture above. For which $x$ is $f(x)\\cdot g(x)\\le 0$?',
        rows: [['\\text{boundaries } -1,\\ 3,\\ 5', 'sign from the graph'], ['x<-1:\\ (+)(-)=-', 'different signs → negative'], ['-1<x<3:\\ (-)(-)=+', 'same signs → positive'], ['3<x<5:\\ (+)(-)=-', 'different signs → negative'], ['x\\le -1\\ \\text{or}\\ 3\\le x\\le 5', '≥ includes, > excludes']],
        answer: '$x\\le -1$ or $3\\le x\\le 5$' },
      { level: 'A step up', fig: none,
        q: '$f(x)=-(x-2)(x+4)$. For which $x$ is $x\\cdot f(x)<0$?',
        rows: [['\\text{boundaries } -4,\\ 0,\\ 2', 'sign from the graph'], ['-4<x<0:\\ x<0,\\ f>0', 'different signs → negative'], ['x>2:\\ x>0,\\ f<0', 'different signs → negative'], ['0<x<2\\text{ and }x<-4\\text{ give }+', 'same signs → positive'], ['-4<x<0\\ \\text{or}\\ x>2', '≥ includes, > excludes']],
        answer: '$-4<x<0$ or $x>2$' },
      { level: 'Exam form', fig: none,
        q: '$f(x)=2^{x}$ and $g(x)=\\log_{3}x$. For which $x$ is $f(x)\\cdot g(x)>0$?',
        rows: [['2^{x}>0\\text{ for every }x', 'sign from the graph'], ['\\text{so } f\\cdot g>0 \\iff g(x)>0', 'same signs → positive'], ['\\log_{3}x>0\\text{ for }x>1', 'sign from the graph'], ['x>1', '≥ includes, > excludes']],
        answer: '$x>1$', note: 'The log graph only exists for $x>0$ and cuts the axis at $x=1$.' },
    ],
    tip: 'Mark every intercept, write two signs on each piece, multiply. Equal signs give plus, different signs give minus.',
    sources: ['Siyavula Everything Maths Grade 11–12, functions and inequalities (CC BY)', 'OpenStax College Algebra 2e, 5.3 (ideas only)', GAP, MEMO],
  }] });

  // ---- derivative-graph kp2–3: the second derivative ----------------------
  const cub = x => x * x * x - 6 * x * x + 9 * x + 1;
  const CONC = [
    ["f''(x)>0: concave up", "Where the second derivative is positive the gradient is increasing and the graph bends upward, like a cup."],
    ["f''(x)<0: concave down", 'Where the second derivative is negative the gradient is decreasing and the graph bends downward, like a cap.'],
    ["f''(x)=0 and changes sign", 'A point of inflection: the concavity changes there.'],
  ];
  add('derivative-graph', 2, { title: "Concave up or down from $f''$", steps: [{
    title: 'The second derivative tells you which way the graph bends',
    words: [
      ['second derivative', "$f''(x)$, the derivative of $f'(x)$. It measures how fast the gradient is changing."],
      ['concave up', 'bending upward like a cup: the gradient keeps increasing as $x$ increases.'],
      ['concave down', 'bending downward like a cap: the gradient keeps decreasing as $x$ increases.'],
    ],
    explain: `<p>The first derivative tells you whether the graph goes up or down. The <b>second derivative</b> tells you how it <b>bends</b>.</p>
<ul><li>If $f''(x)>0$, the gradient $f'(x)$ is increasing, so the graph is <b>concave up</b>.</li>
<li>If $f''(x)<0$, the gradient is decreasing, so the graph is <b>concave down</b>.</li></ul>
<p>For a cubic $f(x)=ax^{3}+bx^{2}+cx+d$, $f''(x)=6ax+2b$ is a straight line, so you solve a linear inequality. Remember to turn the sign round if you divide by a negative number. If the question gives $f'(x)$ instead of $f(x)$, differentiate once.</p>
<p>Two shortcuts: a parabola $ax^{2}+bx+c$ has $f''(x)=2a$, a constant, so it is concave up everywhere when $a>0$ and concave down everywhere when $a<0$. And $y=-f(x)$ is the reflection of $f$ in the $x$-axis, so its concavity is the opposite of $f$'s.</p>`,
    fig: () => plot({ xr: [-0.6, 4.4], yr: [-1, 7], fns: [cub], marks: [1, 2, 3], dots: [[2, 3]], caption: 'f(x) = x³ − 6x² + 9x + 1: concave down left of x = 2, concave up right of it' }),
    figNote: "$f''(x)=6x-12$. Left of $x=2$ it is negative (a cap), right of $x=2$ it is positive (a cup). The dot is where the bending changes.",
    reasons: CONC,
    examples: [
      { level: 'Start here', fig: none, q: 'Given $f(x)=x^{3}-6x^{2}+5x+2$. For which values of $x$ is $f$ concave up?',
        rows: [["f'(x)=3x^{2}-12x+5", ''], ["f''(x)=6x-12", ''], ['6x-12>0', "f''(x)>0: concave up"], ['x>2', '']], answer: '$x>2$' },
      { level: 'A step up', fig: none, q: "For a function $f$, $f'(x)=-3x^{2}+4x+1$. For which values of $x$ is $f$ concave down?",
        rows: [["f''(x)=-6x+4", ''], ['-6x+4<0', "f''(x)<0: concave down"], ['-6x<-4', ''], ['x>\\tfrac{2}{3}', '']], answer: '$x>\\frac{2}{3}$', note: 'Dividing by $-6$ turns $<$ into $>$.' },
      { level: 'A step up', fig: none, q: "Given $g(x)=3x^{2}-x+4$. For which values of $x$ is $g''(x)>0$?",
        rows: [["g'(x)=6x-1", ''], ["g''(x)=6", ''], ['6>0\\text{ for every }x', "f''(x)>0: concave up"]], answer: 'All real $x$', note: 'A parabola with $a>0$ is concave up everywhere.' },
      { level: 'Exam form', fig: none, q: 'Given $f(x)=2x^{3}+3x^{2}$. For which values of $x$ is $y=-f(x)$ concave down?',
        rows: [["f''(x)=12x+6", ''], ["f\\text{ concave up: }12x+6>0\\Rightarrow x>-\\tfrac{1}{2}", "f''(x)>0: concave up"], ['y=-f(x)\\text{ concave down for }x>-\\tfrac{1}{2}', 'reflection swaps concavity']], answer: '$x>-\\frac{1}{2}$' },
    ],
    tip: 'Cup up, cap down: positive second derivative is a cup, negative is a cap. Differentiate twice, then solve a linear inequality.',
    sources: ['Siyavula Everything Maths Grade 12, differential calculus (CC BY)', 'OpenStax Calculus Volume 1, 4.5 (ideas only)', GAP, MEMO],
  }] });
  add('derivative-graph', 3, { title: "Point of inflection, and $f''$ as a rate", steps: [{
    title: "Where the bending changes, and what $f''$ measures",
    words: [
      ['point of inflection', "a point where the graph changes from concave up to concave down or back; $f''(x)=0$ there."],
      ['rate of change', "how fast a quantity changes. $f'$ is the rate of change of $f$; $f''$ is the rate of change of $f'$."],
    ],
    explain: `<p>At a <b>point of inflection</b> the concavity changes. For a cubic, solve $f''(x)=0$: there is exactly one answer, and the sign of $f''$ changes there. To <b>show</b> a point of inflection, find where $f''(x)=0$, then show $f''$ has opposite signs on either side.</p>
<p>Three facts about a cubic that the exam uses:</p>
<ul><li>The point of inflection lies <b>halfway between the turning points</b>, because $f'$ is a parabola with its roots at the turning points, and its axis of symmetry is where $f''=0$.</li>
<li>The point of inflection is where the <b>gradient $f'$ is a maximum or minimum</b>, so "the maximum gradient" and "the point of inflection" are the same $x$.</li>
<li>$f''$ is the <b>rate of change of the rate of change</b>. If $s(t)$ is distance, $s'(t)$ is velocity and $s''(t)$ is the rate at which the velocity changes (acceleration). If a question asks when a rate of change is greatest, set the second derivative to zero.</li></ul>`,
    fig: () => plot({ xr: [-0.6, 4.4], yr: [-1, 7], fns: [cub], marks: [1, 2, 3], dots: [[1, 5], [2, 3], [3, 1]], caption: 'Turning points at x = 1 and x = 3; the point of inflection is halfway, at x = 2' }),
    figNote: 'The turning points are at $x=1$ and $x=3$. The point of inflection is at $x=\\frac{1+3}{2}=2$, where the graph is steepest going down.',
    reasons: CONC.concat([['halfway between turning points', "For a cubic, the inflection $x$ is the average of the turning-point $x$-values."], ["rate of a rate: f''", "The rate at which $f'$ changes is $f''$; it is zero where $f'$ is greatest or least."]]),
    examples: [
      { level: 'Start here', fig: none, q: 'Show that $f(x)=x^{3}-6x^{2}+9x+1$ has a point of inflection at $x=2$.',
        rows: [["f'(x)=3x^{2}-12x+9", ''], ["f''(x)=6x-12=0\\Rightarrow x=2", "f''(x)=0 and changes sign"], ["f''(1)=-6<0,\\ f''(3)=6>0", "f''(x)=0 and changes sign"]], answer: 'Concavity changes at $x=2$, so it is a point of inflection.' },
      { level: 'A step up', fig: none, q: 'A cubic has turning points at $x=-3$ and $x=1$. Write down the $x$-coordinate of its point of inflection.',
        rows: [['x=\\dfrac{-3+1}{2}=-1', 'halfway between turning points']], answer: '$x=-1$' },
      { level: 'A step up', fig: none, q: 'A particle is $s(t)=2t^{3}-t^{2}+5$ metres from a point after $t$ seconds. At what rate is its velocity changing at $t=3$?',
        rows: [["v(t)=s'(t)=6t^{2}-2t", ''], ["s''(t)=12t-2", "rate of a rate: f''"], ["s''(3)=34", '']], answer: '$34$ m/s²' },
      { level: 'Exam form', fig: none, q: 'A quantity is $M(t)=-t^{3}+6t^{2}+15t$ after $t$ hours. When is the rate at which $M$ changes a maximum?',
        rows: [["M'(t)=-3t^{2}+12t+15", ''], ["M''(t)=-6t+12=0", "rate of a rate: f''"], ['t=2', '']], answer: 'After $2$ hours', note: "$M''$ goes from positive to negative at $t=2$, so $M'$ has a maximum there." },
    ],
    tip: "For a cubic: f''=0 gives the inflection, halfway between the turning points, at the steepest point. A rate of a rate is a second derivative.",
    sources: ['Siyavula Everything Maths Grade 12, differential calculus (CC BY)', 'OpenStax Calculus Volume 1, 4.5 (ideas only)', GAP, MEMO],
  }] });

  // ---- seq-arithmetic kp3: sub-sequences -------------------------------------
  // The sequence 3; 7; 11; ... with every term divisible by 5 ringed.
  function ringFig() {
    let b = '';
    for (let i = 0; i < 10; i++) {
      const t = 3 + 4 * i, x = 24 + i * 38;
      b += T(x, 46, t, 'middle', 14);
      if (t % 5 === 0) b += `<circle cx="${x}" cy="41" r="15" fill="none" stroke="currentColor" stroke-width="2"/>`;
    }
    b += T(214, 84, 'divisible by 5: 15, 35, … (every 5th term, d = 5 × 4 = 20)', 'middle', 12);
    return fig(400, 96, b, 'In 3; 7; 11; … the multiples of 5 come every fifth term');
  }
  const SUB = [
    ['new sequence', 'The picked-out terms are themselves arithmetic: write down their first term and common difference.'],
    ['every k-th term: d × k', 'Taking every k-th term of a sequence with difference d gives a sequence with difference k·d.'],
    ['Tₙ = a + (n − 1)d', 'Use the general term to find how many picked-out terms there are.'],
    ['Sₙ = n/2 (a + l)', 'Sum of an arithmetic series from its first term a and last term l.'],
  ];
  add('seq-arithmetic', 3, { title: 'Terms picked out of an arithmetic sequence', steps: [{
    title: 'Pick out the terms you need: they form a new arithmetic sequence',
    words: [
      ['sub-sequence', 'some of the terms of a sequence, taken in order, such as every second term or the negative terms.'],
      ['even-positioned term', 'term number 2, 4, 6, … of a sequence. Not the same as a term whose value is even.'],
      ['interleaved pattern', 'two sequences woven together: one in the odd positions and one in the even positions.'],
    ],
    explain: `<p>Many exam questions do not ask about the whole sequence, only some of its terms: every second term, the terms divisible by $3$, the negative terms. The key fact is that <b>these picked-out terms form a new arithmetic sequence</b>. So the method is always:</p>
<ol><li>Write down the first few picked-out terms. Their first term is your new $a$.</li>
<li>Find the new common difference. Taking every $k$th term multiplies the difference by $k$. Terms divisible by $m$ come every $m$th term when $d$ and $m$ share no factor, so the new difference is $m\times d$. You can see why by writing the <b>remainders</b> when the terms are divided by $m$: for $3;7;11;15;19;23;\ldots$ divided by $5$ they are $3;2;1;0;4;3;\ldots$, a cycle of length $5$, and the remainder is $0$ once in every cycle.</li>
<li>Find the last picked-out term and use $T_n=a+(n-1)d$ to count them.</li>
<li>Add them with $S_n=\frac{n}{2}(a+l)$ or $S_n=\frac{n}{2}[2a+(n-1)d]$.</li></ol>
<p>For an <b>interleaved</b> pattern like $1;2;1;5;1;8;\ldots$, split it into the odd-positioned terms and the even-positioned terms and treat each one separately. For a series that is <b>shifted</b> by one term, such as $Q_n=c+S_{n-1}$, write it in terms of a sum you know.</p>`,
    fig: ringFig,
    figNote: 'In $3;7;11;\\ldots$ the multiples of $5$ are $15;35;55;\\ldots$: every fifth term, so the new common difference is $5\\times 4=20$.',
    reasons: SUB,
    examples: [
      { level: 'Start here', fig: none, q: 'Given $11;14;17;20;\\ldots$ Calculate the sum of the first $20$ even terms.',
        rows: [['14;\\,20;\\,26;\\ldots', 'new sequence'], ['a=14,\\ d=2\\times 3=6', 'every k-th term: d × k'], ['S_{20}=\\tfrac{20}{2}[2(14)+19(6)]=1420', 'Sₙ = n/2 (a + l)']], answer: '$1420$' },
      { level: 'A step up', fig: none, q: 'Given $3;7;11;\\ldots;399$. How many terms are divisible by $5$, and what is their sum?',
        rows: [['15;\\,35;\\,55;\\ldots', 'new sequence'], ['d=5\\times 4=20', 'every k-th term: d × k'], ['\\text{last: }395', ''], ['15+(n-1)(20)=395\\Rightarrow n=20', 'Tₙ = a + (n − 1)d'], ['S_{20}=\\tfrac{20}{2}(15+395)=4100', 'Sₙ = n/2 (a + l)']], answer: '$20$ terms; sum $4100$', note: '$399$ is not a multiple of $5$, so the last picked-out term is the largest one below it: $395$.' },
      { level: 'A step up', fig: none, q: 'Given $14;11;8;\\ldots;-40$. Calculate the sum of all the negative terms.',
        rows: [['-1;\\,-4;\\,\\ldots;\\,-40', 'new sequence'], ['-1+(n-1)(-3)=-40\\Rightarrow n=14', 'Tₙ = a + (n − 1)d'], ['S_{14}=\\tfrac{14}{2}(-1-40)=-287', 'Sₙ = n/2 (a + l)']], answer: '$-287$' },
      { level: 'Exam form', fig: none, q: 'The pattern $1;2;1;5;1;8;\\ldots$ continues. Find term $100$ and the sum of the first $100$ terms.',
        rows: [['\\text{odd positions: }1;1;1;\\ldots', 'new sequence'], ['\\text{even positions: }2;5;8;\\ldots,\\ d=3', 'new sequence'], ['T_{100}=\\text{50th even-positioned term}=2+49(3)=149', 'Tₙ = a + (n − 1)d'], ['S=50(1)+\\tfrac{50}{2}[2(2)+49(3)]=50+3775=3825', 'Sₙ = n/2 (a + l)']], answer: '$T_{100}=149$; sum $3825$' },
      { level: 'Exam form', fig: none, q: '$Q_1=4$, $Q_2=4+1$, $Q_3=4+1+3$, $Q_4=4+1+3+5$, … Calculate $Q_{21}$.',
        rows: [['Q_{21}=4+S_{20}\\text{ of }1+3+5+\\ldots', 'new sequence'], ['S_{20}=\\tfrac{20}{2}[2(1)+19(2)]=400', 'Sₙ = n/2 (a + l)'], ['Q_{21}=404', '']], answer: '$404$', note: '$Q_n$ uses one term fewer of the series than its number: $Q_{21}$ has $20$ of them.' },
    ],
    tip: 'Write the first three picked-out terms before anything else. Then it is an ordinary arithmetic sequence: new a, new d, count, add.',
    sources: ['Siyavula Everything Maths Grade 12, sequences and series (CC BY)', GAP, MEMO],
  }] });

  // ---- reduction kp2: trig ratios from a point --------------------------------
  function pointLesson() {
    let b = Ln(30, 120, 290, 120) + Ln(150, 15, 150, 200) + T(298, 124, 'x') + T(162, 16, 'y');
    b += Ln(150, 120, 102, 30) + Ln(102, 30, 102, 120, dash) + Dot(102, 30) + Dot(150, 120);
    b += `<path d="M172,120 A22,22 0 0 0 139.6,100.6" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
    b += T(102, 20, 'P(−8; 15)') + T(135, 68, '17') + T(126, 138, '−8') + T(88, 79, '15') + T(168, 94, 'θ') + T(160, 136, 'O');
    return fig(320, 210, b, 'P(−8; 15) on the terminal arm of θ, with r = OP = 17');
  }
  const PT = [
    ['r² = x² + y²', 'Pythagoras gives the distance r = OP from the origin to P(x; y). r is always positive.'],
    ['sin θ = y/r, cos θ = x/r, tan θ = y/x', 'The definitions of the ratios for any angle, using the coordinates of a point on its arm.'],
    ['sign from the quadrant', 'x is negative in quadrants 2 and 3; y is negative in quadrants 3 and 4. Keep these signs in the ratios.'],
  ];
  add('reduction', 2, { title: 'Ratios from a point $P(x;y)$', steps: [{
    title: 'Any angle: use the coordinates of a point on its arm',
    words: [
      ['terminal arm', 'the line $OP$ that the angle $\\theta$ turns to, measured anticlockwise from the positive $x$-axis.'],
      ['r', 'the length $OP$, found with Pythagoras. It is a distance, so it is never negative.'],
      ['quadrant', 'one of the four parts of the plane cut out by the axes, numbered anticlockwise from the top right.'],
    ],
    explain: `<p>In a right-angled triangle you used opposite, adjacent and hypotenuse. For an angle of any size, put the angle at the origin, measured from the positive $x$-axis, and pick a point $P(x;y)$ on its arm. Then</p>
$$\sin\theta=\frac{y}{r},\qquad \cos\theta=\frac{x}{r},\qquad \tan\theta=\frac{y}{x},\qquad r^{2}=x^{2}+y^{2}.$$
<p>The signs come from the coordinates for free: in the second quadrant $x<0$, so $\cos\theta$ and $\tan\theta$ are negative and $\sin\theta$ is positive. That is the CAST rule.</p>
<p>Exam questions come in three forms:</p>
<ul><li><b>Both coordinates given</b>: find $r$, then write down the ratio.</li>
<li><b>One coordinate and $r$ given</b>: find the other one with $x^{2}+y^{2}=r^{2}$, and choose its sign from the quadrant. Saying "$k=\pm 15$" is not enough.</li>
<li><b>Find $\theta$ itself</b>: get the acute reference angle from $\tan^{-1}$ of the positive values, then place it in the quadrant ($180^\circ-$, $180^\circ+$ or $360^\circ-$).</li></ul>`,
    fig: pointLesson,
    figNote: '$r^{2}=(-8)^{2}+15^{2}=289$, so $r=17$. Then $\\sin\\theta=\\frac{15}{17}$, $\\cos\\theta=-\\frac{8}{17}$ and $\\tan\\theta=-\\frac{15}{8}$.',
    reasons: PT,
    examples: [
      { level: 'Start here', fig: none, q: '$P(-8;15)$ is on the arm of $\\theta$ (see the picture). Find $\\cos\\theta$ and $\\tan\\theta$ without a calculator.',
        rows: [['r^{2}=(-8)^{2}+15^{2}=289,\\ r=17', 'r² = x² + y²'], ['\\cos\\theta=\\dfrac{-8}{17}', 'sin θ = y/r, cos θ = x/r, tan θ = y/x'], ['\\tan\\theta=\\dfrac{15}{-8}=-\\dfrac{15}{8}', 'sin θ = y/r, cos θ = x/r, tan θ = y/x']], answer: '$\\cos\\theta=-\\frac{8}{17}$, $\\tan\\theta=-\\frac{15}{8}$' },
      { level: 'A step up', fig: none, q: '$P(k;-3)$ is in the fourth quadrant and $OP=\\sqrt{13}$. Find $k$ and $\\tan\\theta$.',
        rows: [['k^{2}=13-9=4,\\ k=\\pm 2', 'r² = x² + y²'], ['k=2', 'sign from the quadrant'], ['\\tan\\theta=\\dfrac{-3}{2}', 'sin θ = y/r, cos θ = x/r, tan θ = y/x']], answer: '$k=2$; $\\tan\\theta=-\\frac{3}{2}$' },
      { level: 'A step up', fig: none, q: '$P(-3;-4)$ is on the arm of reflex $\\theta$. Calculate $\\theta$ to two decimal places.',
        rows: [['\\text{reference angle}=\\tan^{-1}\\tfrac{4}{3}=53{,}13^\\circ', 'sin θ = y/r, cos θ = x/r, tan θ = y/x'], ['\\text{third quadrant: }\\theta=180^\\circ+53{,}13^\\circ', 'sign from the quadrant'], ['\\theta=233{,}13^\\circ', '']], answer: '$\\theta=233{,}13^\\circ$', note: 'A calculator gives $\\tan^{-1}\\frac{-4}{-3}=53{,}13^\\circ$, which is in the wrong quadrant. Always place the reference angle yourself.' },
      { level: 'Exam form', fig: none, q: '$P(k;2)$ is in the second quadrant and $OP=\\sqrt{13}$; obtuse $\\theta$ is the angle from the positive $x$-axis to $OP$. Find $k$, then $\\sin\\theta$ and $\\tan\\theta$.',
        rows: [['k^{2}=13-4=9,\\ k=-3', 'sign from the quadrant'], ['\\sin\\theta=\\dfrac{2}{\\sqrt{13}}', 'sin θ = y/r, cos θ = x/r, tan θ = y/x'], ['\\tan\\theta=\\dfrac{2}{-3}=-\\dfrac{2}{3}', 'sin θ = y/r, cos θ = x/r, tan θ = y/x']], answer: '$k=-3$; $\\sin\\theta=\\frac{2}{\\sqrt{13}}$; $\\tan\\theta=-\\frac{2}{3}$' },
    ],
    tip: 'Draw P, drop a dashed line to the x-axis, find r. Then y over r, x over r, y over x, with the signs of the coordinates.',
    sources: ['Siyavula Everything Maths Grade 10–11, trigonometry: the Cartesian plane (CC BY)', 'OpenStax Algebra and Trigonometry 2e, 7.4 (ideas only)', GAP, MEMO],
  }] });

  // ---- inclination kp2: the angle between two lines ---------------------------
  const ABL = [
    ['tan θ = m', 'The inclination θ of a line (0° ≤ θ < 180°) satisfies tan θ = m. For a negative gradient θ = 180° − the reference angle.'],
    ['ext. ∠ of Δ', 'An exterior angle of a triangle equals the sum of the two interior opposite angles.'],
    ['∠s on a str line', 'Angles on a straight line add up to 180°; use this to turn an obtuse angle into the acute one.'],
    ['sum of ∠s in Δ', 'The angles of a triangle add up to 180°.'],
  ];
  add('inclination', 2, { title: 'The angle between two lines', steps: [{
    title: 'Two inclinations and an exterior angle',
    words: [
      ['inclination', 'the angle a line makes with the positive $x$-axis, measured anticlockwise, between $0^\\circ$ and $180^\\circ$.'],
      ['exterior angle', 'the angle between one side of a triangle and the extension of the next side.'],
    ],
    explain: `<p>Analytic geometry cannot measure an angle between two lines directly, but it can find each line's <b>inclination</b> from its gradient, using $\\tan\\theta=m$. The angle between the lines then comes from a triangle.</p>
<p>Two lines that cross the $x$-axis make a triangle with it. The larger inclination is an <b>exterior angle</b> of that triangle, so it equals the angle between the lines plus the smaller inclination:</p>
$$\\text{angle between the lines}=\\beta-\\alpha$$
<p>where $\\beta$ is the larger inclination and $\\alpha$ the smaller. If the answer is obtuse and you want the acute angle, subtract it from $180^\\circ$.</p>
<p>The same idea works backwards (find an inclination from a known angle, then its gradient with $m=\\tan\\theta$) and with the $y$-axis (a line meeting the $y$-axis makes an angle of $\\theta-90^\\circ$ with it, by the exterior angle in the triangle with both axes). Keep unrounded values in the calculator until the last line.</p>`,
    fig: () => plot({ xr: [-5, 6], yr: [-1.5, 6], fns: [x => x + 3, x => -4 / 3 * (x - 4)], marks: [-3, 4], dots: [[-3, 0], [4, 0], [1, 4]], caption: 'A(1; 4), B(−3; 0) and C(4; 0): the inclination of AC is an exterior angle of triangle ABC' }),
    figNote: 'The inclination of $AC$ ($126{,}87^\\circ$) is an exterior angle at $C$, so $B\\hat{A}C=126{,}87^\\circ-45^\\circ=81{,}87^\\circ$.',
    reasons: ABL,
    examples: [
      { level: 'Start here', fig: none, q: '$A(1;4)$, $B(-3;0)$ and $C(4;0)$ (see the picture). Calculate $B\\hat{A}C$.',
        rows: [['m_{AB}=\\tfrac{4-0}{1+3}=1,\\ \\alpha=45^\\circ', 'tan θ = m'], ['m_{AC}=\\tfrac{4-0}{1-4}=-\\tfrac{4}{3},\\ \\beta=180^\\circ-53{,}13^\\circ=126{,}87^\\circ', 'tan θ = m'], ['B\\hat{A}C=126{,}87^\\circ-45^\\circ=81{,}87^\\circ', 'ext. ∠ of Δ']], answer: '$81{,}87^\\circ$' },
      { level: 'A step up', fig: none, q: 'Calculate the acute angle between $y=3x-1$ and $y=-x+5$.',
        rows: [['\\tan\\alpha=3,\\ \\alpha=71{,}57^\\circ', 'tan θ = m'], ['\\tan\\beta=-1,\\ \\beta=135^\\circ', 'tan θ = m'], ['\\beta-\\alpha=63{,}43^\\circ', 'ext. ∠ of Δ']], answer: '$63{,}43^\\circ$', note: 'It is already acute. If it were obtuse, the acute angle would be $180^\\circ$ minus it.' },
      { level: 'Working backwards', fig: none, q: '$PQ$ has gradient $-2$. $PR$ also meets the $x$-axis, and $Q\\hat{P}R=71{,}57^\\circ$ in the triangle they make with the $x$-axis. Find the gradient of $PR$.',
        rows: [['\\text{inclination of }PQ=180^\\circ-63{,}43^\\circ=116{,}57^\\circ', 'tan θ = m'], ['\\text{inclination of }PR=116{,}57^\\circ-71{,}57^\\circ=45^\\circ', 'ext. ∠ of Δ'], ['m_{PR}=\\tan 45^\\circ=1', 'tan θ = m']], answer: '$m_{PR}=1$' },
      { level: 'Exam form', fig: none, q: 'A line with gradient $-3$ cuts the positive $y$-axis at $K$ and the positive $x$-axis at $R$. Find the acute angle between the line and the $y$-axis.',
        rows: [['\\tan\\theta=-3,\\ \\theta=180^\\circ-71{,}57^\\circ=108{,}43^\\circ', 'tan θ = m'], ['\\text{angle with the }y\\text{-axis}=108{,}43^\\circ-90^\\circ=18{,}43^\\circ', 'ext. ∠ of Δ']], answer: '$18{,}43^\\circ$', note: 'In the triangle with the two axes, the inclination is an exterior angle at the $x$-axis and the right angle at the origin is one interior angle.' },
    ],
    tip: 'Inclinations first, then a triangle: the bigger inclination is the exterior angle. Difference = angle between the lines.',
    sources: ['Siyavula Everything Maths Grade 11–12, analytical geometry: inclination (CC BY)', GAP, MEMO],
  }] });

  // ---- word-arrangements kp2: restrictions ------------------------------------
  function slotsFig() {
    const lab = ['vowel', '', '', '', '', '', 'consonant'], n = ['2', '5', '4', '3', '2', '1', '5'];
    let b = '';
    for (let i = 0; i < 7; i++) {
      const x = 14 + i * 54;
      b += `<rect x="${x}" y="34" width="44" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="${i === 0 || i === 6 ? 2.5 : 1.2}"/>` + T(x + 22, 58, n[i], 'middle', 15);
      if (lab[i]) b += T(x + 22, 24, lab[i], 'middle', 11);
    }
    b += T(200, 94, 'fill the restricted boxes first: 2 × 5! × 5 = 1200', 'middle', 12);
    return fig(400, 104, b, 'Seven boxes for the letters of PLANETS: the first and last are restricted');
  }
  const RES = [
    ['restricted places first', 'Fill the positions that have a condition before the free ones.'],
    ['block = one unit', 'Items that must stay together are tied into one block; then multiply by the ways to arrange inside the block.'],
    ['n! for the rest', 'The remaining n different items can be arranged in n! ways.'],
    ['split into cases', 'When one item could be needed in two restricted places, count each case separately and add.'],
  ];
  add('word-arrangements', 2, { title: 'Arrangements with restrictions', steps: [{
    title: 'Deal with the condition first, then arrange the rest',
    words: [
      ['restriction', 'a condition on the arrangement, such as "starts with a vowel" or "the three red cars stand together".'],
      ['block', 'items that must be next to each other, treated as a single item while you arrange the row.'],
      ['without repetition', 'each item or digit is used at most once, so every choice leaves one fewer for the next box.'],
    ],
    explain: `<p>Draw one box for each position. Then:</p>
<ol><li><b>Restricted positions first.</b> If the code must end in an even digit, write the number of even digits in the last box before you touch the others.</li>
<li><b>Fill the free boxes</b> with what is left: without repetition the numbers go down by one each time, with repetition they stay the same.</li>
<li><b>Multiply</b> the numbers in the boxes (the fundamental counting principle).</li></ol>
<p>Two special cases:</p>
<ul><li><b>Items that must stay together</b>: tie them into one block. Arrange the block with the other items, then multiply by the number of ways to arrange the items inside the block. Seven cars with three silver ones together: $5$ units give $5!$, and the silver cars inside give $3!$.</li>
<li><b>One item could satisfy two restrictions</b> (a $6$ could be both the first digit "bigger than 5" and the last digit "even"): split into cases and add them, otherwise you count codes that use the $6$ twice.</li></ul>
<p>For a probability, divide the restricted count by the total number of arrangements.</p>`,
    fig: slotsFig,
    figNote: 'PLANETS has $2$ vowels and $5$ consonants. First box: $2$ vowels; last box: $5$ consonants; the middle five letters: $5!$.',
    reasons: RES,
    examples: [
      { level: 'Start here', fig: none, q: '6 different plants, 3 of them cacti, are placed in a row. In how many ways if the cacti must stand together?',
        rows: [['\\text{block}+3\\text{ others}=4\\text{ units}: 4!', 'block = one unit'], ['\\text{inside the block}: 3!', 'block = one unit'], ['3!\\times 4!=6\\times 24=144', '']], answer: '$144$' },
      { level: 'A step up', fig: none, q: 'How many arrangements of the letters of PLANETS start with a vowel and end with a consonant?',
        rows: [['\\text{first: }2,\\ \\text{last: }5', 'restricted places first'], ['\\text{middle: }5!', 'n! for the rest'], ['2\\times 5!\\times 5=1200', '']], answer: '$1200$' },
      { level: 'A step up', fig: none, q: 'A password has 6 different letters. How many passwords start with M and end with Z?',
        rows: [['\\text{first and last fixed: }1\\times 1', 'restricted places first'], ['\\text{middle 4 from 24: }24\\times 23\\times 22\\times 21', 'restricted places first'], ['=255\\,024', '']], answer: '$255\\,024$' },
      { level: 'Exam form', fig: none, q: 'Three-digit codes use the digits 1 to 7 with no repetition. How many are even and greater than 500?',
        rows: [['\\text{first digit }5,6\\text{ or }7;\\ \\text{last digit }2,4\\text{ or }6', 'restricted places first'], ['\\text{first }5\\text{ or }7: 2\\times 5\\times 3=30', 'split into cases'], ['\\text{first }6: 1\\times 5\\times 2=10', 'split into cases'], ['30+10=40', '']], answer: '$40$', note: 'If the first digit is $6$, only $2$ and $4$ are left for the last digit.' },
      { level: 'Exam form', fig: none, q: '4 different maths books and 3 different science books are placed on a shelf at random. What is the probability that the science books are together?',
        rows: [['\\text{total: }7!=5040', 'n! for the rest'], ['\\text{together: }3!\\times 5!=720', 'block = one unit'], ['P=\\tfrac{720}{5040}=\\tfrac{1}{7}', '']], answer: '$\\frac{1}{7}$' },
    ],
    tip: 'Boxes first, restrictions first, then the rest. Blocks count as one; overlapping restrictions mean cases.',
    sources: ['Siyavula Everything Maths Grade 12, counting principles (CC BY)', 'OpenStax Precalculus 2e, 11.5 (ideas only)', GAP, MEMO],
  }] });

  // ---- optimisation kp2: build the model ---------------------------------------
  function boxFig() {
    let b = `<rect x="20" y="20" width="200" height="140" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
    for (const [x, y] of [[20, 20], [190, 20], [20, 130], [190, 130]]) b += `<rect x="${x}" y="${y}" width="30" height="30" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1"/>`;
    b += Ln(50, 50, 190, 50, dash) + Ln(50, 130, 190, 130, dash) + Ln(50, 50, 50, 130, dash) + Ln(190, 50, 190, 130, dash);
    b += T(35, 15, 'x') + T(120, 182, 'sheet: cut a square of side x from each corner, fold on the dashed lines') ;
    return fig(260, 192, b, 'An open box from a sheet: the cut-out squares become the height x');
  }
  const OPT = [
    ['one variable', 'Use the given facts (a fixed volume, a line, a sheet size) to write the quantity in terms of one variable only.'],
    ["set f'(x) = 0", 'At a maximum or minimum of a smooth function the derivative is zero.'],
    ['minimise the square', 'A distance is smallest where its square is smallest, so differentiate d² and avoid the square root.'],
    ['check the domain', 'Keep only answers that make sense: lengths positive, the box can still be folded, speed positive.'],
  ];
  add('optimisation', 2, { title: 'Build the model, then optimise it', steps: [{
    title: 'Words to a formula in one variable, then differentiate',
    words: [
      ['model', 'a formula for the quantity you want to make biggest or smallest, written in terms of one variable.'],
      ['constraint', 'a fixed fact, like "the volume is 5 m³", that lets you replace a second variable.'],
    ],
    explain: `<p>Exam optimisation questions spend most of their marks on building the formula. The calculus at the end is short. Work in four steps:</p>
<ol><li><b>Name the quantity</b> to optimise (volume, cost, distance, length) and write it with whatever variables appear.</li>
<li><b>Use the constraint</b> to remove all but one variable. A fixed volume $w^{2}h=4$ gives $h=\\frac{4}{w^{2}}$; a point on a line $y=2x-5$ gives $P(x;2x-5)$; a vertical line between two graphs gives the length $f(x)-g(x)$.</li>
<li><b>Differentiate and set the derivative to zero.</b> Write $\\frac{k}{x}$ as $kx^{-1}$ first. For a distance, minimise $d^{2}$ instead of $d$.</li>
<li><b>Check the answer is allowed</b> (positive, smaller than the sheet, inside the interval) and answer the question that was asked: sometimes $x$, sometimes the maximum value.</li></ol>`,
    fig: boxFig,
    figNote: 'Cutting squares of side $x$ from a $12$ by $12$ sheet leaves a base $12-2x$ by $12-2x$ and a height $x$, so $V=x(12-2x)^{2}$.',
    reasons: OPT,
    examples: [
      { level: 'Start here', fig: none, q: 'An open box is made from a $12$ cm by $12$ cm sheet by cutting squares of side $x$ from the corners. Find the maximum volume.',
        rows: [['V=x(12-2x)^{2}=4x^{3}-48x^{2}+144x', 'one variable'], ["V'(x)=12x^{2}-96x+144=0", "set f'(x) = 0"], ['x^{2}-8x+12=0\\Rightarrow x=2\\text{ or }x=6', ''], ['x=6\\text{ leaves no base, so }x=2', 'check the domain'], ['V=2(8)^{2}=128', '']], answer: '$128$ cm³' },
      { level: 'A step up', fig: none, q: 'Find the shortest distance from the origin to the line $y=2x-5$.',
        rows: [['OP^{2}=x^{2}+(2x-5)^{2}=5x^{2}-20x+25', 'one variable'], ['\\tfrac{d}{dx}(OP^{2})=10x-20=0\\Rightarrow x=2', 'minimise the square'], ['OP^{2}=5,\\ OP=\\sqrt{5}', '']], answer: '$\\sqrt{5}$' },
      { level: 'A step up', fig: none, q: 'The cost of a trip at $x$ km/h is $C(x)=\\frac{50}{x}+2x$. Find the cheapest speed.',
        rows: [['C(x)=50x^{-1}+2x', 'one variable'], ["C'(x)=-50x^{-2}+2=0", "set f'(x) = 0"], ['x^{2}=25,\\ x=5\\ (x>0)', 'check the domain']], answer: '$5$ km/h' },
      { level: 'Exam form', fig: none, q: 'A closed box has a square base of side $w$ m and volume $4$ m³. Find $w$ for the smallest surface area.',
        rows: [['w^{2}h=4\\Rightarrow h=\\tfrac{4}{w^{2}}', 'one variable'], ['A=2w^{2}+4wh=2w^{2}+16w^{-1}', 'one variable'], ["A'(w)=4w-16w^{-2}=0", "set f'(x) = 0"], ['w^{3}=4,\\ w\\approx 1{,}59', 'check the domain']], answer: '$w\\approx 1{,}59$ m' },
    ],
    tip: 'Quantity, constraint, one variable, derivative = 0, check. Most of the marks are in getting to one variable.',
    sources: ['Siyavula Everything Maths Grade 12, differential calculus: optimisation (CC BY)', 'OpenStax Calculus Volume 1, 4.7 (ideas only)', GAP, MEMO],
  }] });

  // ---- general-solution kp2: factorise, then solve ---------------------------
  const TF = [
    ['sin 2x = 2 sin x cos x', 'Double angle: write sin 2x so every term uses the angle x.'],
    ['cos 2x = 1 − 2sin²x', 'Double angle (also 2cos²x − 1 or cos²x − sin²x): pick the form that matches the other terms.'],
    ['sin²x = 1 − cos²x', 'Square identity: turns an equation into one ratio only.'],
    ['common factor / trinomial', 'Bring every term to one side, then take out a common factor or factorise the quadratic.'],
    ['each factor = 0', 'A product is zero only if one of its factors is zero; solve each one and reject impossible values.'],
  ];
  add('general-solution', 2, { title: 'Factorise, then solve each factor', steps: [{
    title: 'One angle, one side, factorise',
    words: [
      ['zero product', 'if $A\\cdot B=0$ then $A=0$ or $B=0$. This is why you factorise instead of dividing.'],
      ['general solution', 'every solution, written with $k\\in\\mathbb{Z}$: $x=30^\\circ+k\\cdot 360^\\circ$ and so on.'],
      ['no solution', '$\\sin x$ and $\\cos x$ lie between $-1$ and $1$, so a factor like $\\cos x=\\tfrac{3}{2}$ gives nothing.'],
    ],
    explain: `<p>Harder trig equations become easy once they look like algebra:</p>
<ol><li><b>Same angle everywhere.</b> Replace $\\sin 2x$ by $2\\sin x\\cos x$ and $\\cos 2x$ by the form that matches the other terms.</li>
<li><b>One ratio if it is a quadratic.</b> Replace $\\sin^{2}x$ by $1-\\cos^{2}x$ (or the other way round) so only one ratio is left.</li>
<li><b>Everything on one side, then factorise.</b> Take out a common factor ($\\cos x(2\\sin x-1)=0$) or factorise the trinomial ($(2\\cos x-1)(\\cos x-1)=0$). If it does not factorise, use the quadratic formula.</li>
<li><b>Solve each factor</b> with the methods you already know, and reject any value outside $[-1;1]$ or any $x$ where the equation is undefined.</li></ol>
<p><b>Never divide by $\\cos x$ or $\\sin x$</b> to "cancel" it: you would lose the solutions where that factor is zero. Finish with the solutions in the interval the question gives, or the general solution if it asks for that.</p>`,
    fig: () => plot({ xr: [0, 360], yr: [-1.4, 1.4], fns: [x => Math.sin(2 * x * Math.PI / 180), x => Math.cos(x * Math.PI / 180)], marks: [30, 90, 150, 270], dots: [[30, Math.cos(Math.PI / 6)], [90, 0], [150, -Math.cos(Math.PI / 6)], [270, 0]], caption: 'y = sin 2x (solid) and y = cos x (dashed) meet at x = 30°, 90°, 150° and 270°' }),
    figNote: 'The four solutions of $\\sin 2x=\\cos x$ in $[0^\\circ;360^\\circ]$ are where the graphs meet. Dividing by $\\cos x$ would lose $90^\\circ$ and $270^\\circ$.',
    reasons: TF,
    examples: [
      { level: 'Start here', fig: none, q: 'Solve $\\sin 2x=\\cos x$ for $x\\in[0^\\circ;360^\\circ]$.',
        rows: [['2\\sin x\\cos x-\\cos x=0', 'sin 2x = 2 sin x cos x'], ['\\cos x(2\\sin x-1)=0', 'common factor / trinomial'], ['\\cos x=0\\text{ or }\\sin x=\\tfrac{1}{2}', 'each factor = 0'], ['x=90^\\circ;\\,270^\\circ;\\,30^\\circ;\\,150^\\circ', '']], answer: '$x=30^\\circ;\\ 90^\\circ;\\ 150^\\circ;\\ 270^\\circ$' },
      { level: 'A step up', fig: none, q: 'Determine the general solution of $\\tan x\\sin x-\\tan x=0$.',
        rows: [['\\tan x(\\sin x-1)=0', 'common factor / trinomial'], ['\\tan x=0\\Rightarrow x=k\\cdot 180^\\circ', 'each factor = 0'], ['\\sin x=1\\Rightarrow x=90^\\circ\\text{, but }\\tan 90^\\circ\\text{ is undefined}', 'each factor = 0']], answer: '$x=k\\cdot 180^\\circ,\\ k\\in\\mathbb{Z}$' },
      { level: 'A step up', fig: none, q: 'Determine the general solution of $2\\sin^{2}x+3\\cos x-3=0$.',
        rows: [['2(1-\\cos^{2}x)+3\\cos x-3=0', 'sin²x = 1 − cos²x'], ['2\\cos^{2}x-3\\cos x+1=0', ''], ['(2\\cos x-1)(\\cos x-1)=0', 'common factor / trinomial'], ['x=\\pm 60^\\circ+k\\cdot 360^\\circ\\text{ or }x=k\\cdot 360^\\circ', 'each factor = 0']], answer: '$x=\\pm 60^\\circ+k\\cdot 360^\\circ$ or $x=k\\cdot 360^\\circ$, $k\\in\\mathbb{Z}$' },
      { level: 'Exam form', fig: none, q: 'Solve $\\cos 2x=3\\sin x$ for $x\\in[0^\\circ;360^\\circ]$, correct to two decimal places.',
        rows: [['1-2\\sin^{2}x=3\\sin x', 'cos 2x = 1 − 2sin²x'], ['2\\sin^{2}x+3\\sin x-1=0', ''], ['\\sin x=\\tfrac{-3\\pm\\sqrt{17}}{4}', 'common factor / trinomial'], ['\\sin x\\approx 0{,}2808\\ \\ (\\text{the other root is less than }-1)', 'each factor = 0'], ['x\\approx 16{,}31^\\circ\\text{ or }163{,}69^\\circ', '']], answer: '$x\\approx 16{,}31^\\circ$ or $x\\approx 163{,}69^\\circ$' },
    ],
    tip: 'Same angle, one ratio, one side, factorise, each factor = 0. Never divide by a trig ratio.',
    sources: ['Siyavula Everything Maths Grade 11–12, trigonometry: equations (CC BY)', GAP, MEMO],
  }] });

  // ---- cubic-derivative kp2: unknown coefficients ------------------------------
  const COEF = [
    ['compare coefficients', 'Two polynomials are equal for every x only if the coefficients of each power of x are equal.'],
    ['point on the graph', 'If (p; q) is on y = f(x), then f(p) = q: one equation.'],
    ["f'(p) = 0 at a turning point", 'A turning point at x = p gives a second equation.'],
    ["f'(p) = gradient of the tangent", 'A tangent at x = p gives the gradient; its point of contact is on both the line and the curve.'],
    ['solve simultaneously', 'Two unknowns need two equations; eliminate one letter.'],
  ];
  add('cubic-derivative', 2, { title: 'Unknown coefficients from derivative facts', steps: [{
    title: 'Each fact about the graph is one equation',
    words: [
      ['coefficient', 'the number multiplying a power of $x$: in $3x^{2}-5x$ the coefficient of $x$ is $-5$.'],
      ['point of contact', 'the point where a tangent touches the curve. It lies on the tangent and on the curve.'],
    ],
    explain: `<p>When a function has letters in it, like $f(x)=x^{3}+ax^{2}+bx-2$, the question gives you facts about its graph and asks for the letters. Turn each fact into one equation:</p>
<ul><li><b>The derivative is given</b>, e.g. $f'(x)=3x^{2}+8x-3$: differentiate with the letters ($3ax^{2}+2bx+c$) and <b>compare coefficients</b>. A $y$-intercept gives $d$.</li>
<li><b>A point on the graph</b> $(p;q)$: substitute, $f(p)=q$.</li>
<li><b>A turning point at $x=p$</b>: $f'(p)=0$, as well as $f(p)=q$.</li>
<li><b>A tangent $y=mx+c$ at $x=p$</b>: $f'(p)=m$, and the point of contact $(p;\\,mp+c)$ is on the curve, so $f(p)=mp+c$.</li></ul>
<p>With two letters you need two equations; solve them simultaneously (subtract one from the other to eliminate a letter). "Show that $a=1$" questions are done the same way: find $a$, do not substitute $a=1$ to check.</p>`,
    fig: () => plot({ xr: [-3, 2.5], yr: [-8, 5], fns: [x => x ** 3 + x * x - 5 * x + 2], marks: [1], dots: [[1, -1]], caption: 'f(x) = x³ + x² − 5x + 2 with a turning point at (1; −1)' }),
    figNote: 'The turning point $(1;-1)$ gives two equations: $f(1)=-1$ and $f\'(1)=0$. Together they fix $a=1$ and $b=-5$.',
    reasons: COEF,
    examples: [
      { level: 'Start here', fig: none, q: "$f(x)=ax^{3}+bx^{2}+cx+5$ and $f'(x)=6x^{2}-4x+1$. Find $f(x)$.",
        rows: [["f'(x)=3ax^{2}+2bx+c", ''], ['3a=6,\\ 2b=-4,\\ c=1', 'compare coefficients'], ['a=2,\\ b=-2', ''], ['f(x)=2x^{3}-2x^{2}+x+5', '']], answer: '$f(x)=2x^{3}-2x^{2}+x+5$' },
      { level: 'A step up', fig: none, q: '$f(x)=x^{3}+ax^{2}+bx+2$ has a turning point at $(1;-1)$. Find $a$ and $b$.',
        rows: [['1+a+b+2=-1\\Rightarrow a+b=-4\\ \\ (1)', 'point on the graph'], ["f'(1)=3+2a+b=0\\Rightarrow 2a+b=-3\\ \\ (2)", "f'(p) = 0 at a turning point"], ['(2)-(1):\\ a=1,\\ b=-5', 'solve simultaneously']], answer: '$a=1$, $b=-5$' },
      { level: 'A step up', fig: none, q: '$y=-5x+7$ is a tangent to $f(x)=x^{3}+ax^{2}+bx-1$ at $x=2$. Find $a$ and $b$.',
        rows: [["f'(2)=12+4a+b=-5\\Rightarrow 4a+b=-17\\ \\ (1)", "f'(p) = gradient of the tangent"], ['y=-5(2)+7=-3,\\ \\text{so }f(2)=-3', 'point on the graph'], ['8+4a+2b-1=-3\\Rightarrow 4a+2b=-10\\ \\ (2)', 'point on the graph'], ['(2)-(1):\\ b=7,\\ a=-6', 'solve simultaneously']], answer: '$a=-6$, $b=7$' },
      { level: 'Exam form', fig: none, q: '$h(x)=ax^{3}+bx^{2}$ has a turning point at $B(2;8)$. Show that $a=-2$ and $b=6$.',
        rows: [["h'(2)=12a+4b=0\\Rightarrow 3a+b=0\\ \\ (1)", "f'(p) = 0 at a turning point"], ['h(2)=8a+4b=8\\Rightarrow 2a+b=2\\ \\ (2)', 'point on the graph'], ['(1)-(2):\\ a=-2,\\ b=6', 'solve simultaneously']], answer: '$a=-2$, $b=6$' },
    ],
    tip: 'One fact, one equation: on the graph means f(p) = q; turning point means f′(p) = 0; tangent means f′(p) = m.',
    sources: ['Siyavula Everything Maths Grade 12, differential calculus (CC BY)', GAP, MEMO],
  }] });

  // ---- midpoint-distance kp2: area from coordinates --------------------------
  const AREA = [
    ['half base times perpendicular height', 'Area of a triangle = ½ × base × ⊥ height, with the height measured at right angles to the base.'],
    ['difference in coordinates', 'Along a horizontal line the length is the difference in x; along a vertical line it is the difference in y.'],
    ['m₁ × m₂ = −1', 'Two sides with gradient product −1 are perpendicular, so one is the height of the other.'],
    ['diagonal halves a parallelogram', 'A diagonal splits a parallelogram into two congruent triangles, so its area is 2 × one triangle, or base × ⊥ height.'],
    ['split into pieces', 'An awkward shape is split into triangles, rectangles or trapeziums whose bases lie on the axes.'],
  ];
  const areaFig = () => {
    const X = x => 20 + (x + 5) * 26, Y = y => 20 + (7 - y) * 26;
    let b = Ln(X(-5), Y(0), X(7), Y(0)) + Ln(X(0), Y(-2), X(0), Y(7)) + T(X(7) - 8, Y(0) - 8, 'x') + T(X(0) + 12, Y(7) + 10, 'y');
    b += Ln(X(-3), Y(0), X(3), Y(5)) + Ln(X(3), Y(5), X(5), Y(0)) + Ln(X(3), Y(5), X(3), Y(0), dash);
    b += Dot(X(-3), Y(0)) + Dot(X(5), Y(0)) + Dot(X(3), Y(5));
    b += T(X(-3), Y(0) + 18, 'P(−3; 0)') + T(X(5), Y(0) + 18, 'Q(5; 0)') + T(X(3) + 34, Y(5) - 8, 'S(3; 5)') + T(X(3) - 26, Y(2) + 4, 'h = 5');
    return fig(352, 274, b, 'Triangle PQS with base PQ on the x-axis and perpendicular height 5');
  };
  add('midpoint-distance', 2, { title: 'Area of a triangle or parallelogram from coordinates', steps: [{
    title: 'Find a base and the perpendicular height to it',
    words: [
      ['perpendicular height', 'the distance from the opposite vertex to the base line, measured at right angles to the base.'],
      ['parallelogram', 'a quadrilateral with both pairs of opposite sides parallel; a diagonal cuts it into two equal triangles.'],
    ],
    explain: `<p>Every area question in analytic geometry comes back to $\\text{Area}=\\tfrac12\\times\\text{base}\\times\\perp h$. The work is choosing a base whose perpendicular height is easy to find:</p>
<ul><li><b>A side on an axis or on a line $y=k$ or $x=k$</b>: its length is a difference in coordinates, and the height is the straight $x$- or $y$-distance from the third vertex.</li>
<li><b>A right angle</b> (show it with $m_1\\times m_2=-1$, or it comes from a tangent and a radius): the two perpendicular sides are base and height. Find both with the distance formula.</li>
<li><b>A parallelogram</b>: area $=$ base $\\times\\perp h$ $=2\\times$ the area of the triangle cut off by a diagonal.</li>
<li><b>Any other shape</b>: split it with vertical or horizontal lines into triangles and trapeziums, and add the pieces.</li></ul>
<p>Leave surds in the working until the end: $\\tfrac12\\sqrt{20}\\sqrt{125}=\\tfrac12\\sqrt{2500}=25$.</p>`,
    fig: areaFig,
    figNote: 'PQ lies on the x-axis, so PQ = 5 − (−3) = 8 and the height is the y-coordinate of S. Area = ½(8)(5) = 20 square units.',
    reasons: AREA,
    examples: [
      { level: 'Start here', fig: none, q: '$A(-2;1)$, $B(4;1)$ and $C(1;6)$ are the vertices of $\\triangle ABC$. Calculate its area.',
        rows: [['AB=4-(-2)=6', 'difference in coordinates'], ['\\perp h=6-1=5', 'difference in coordinates'], ['\\text{Area}=\\tfrac12(6)(5)=15\\text{ square units}', 'half base times perpendicular height']], answer: '$15$ square units' },
      { level: 'A step up', fig: none, q: '$A(3;2)$, $B(1;1)$ and $C(-1;5)$ are the vertices of $\\triangle ABC$. Show that $A\\hat{B}C=90^\\circ$ and calculate the area.',
        rows: [['m_{AB}=\\tfrac{2-1}{3-1}=\\tfrac12,\\ m_{BC}=\\tfrac{5-1}{-1-1}=-2', ''], ['m_{AB}\\times m_{BC}=-1\\Rightarrow AB\\perp BC', 'm₁ × m₂ = −1'], ['AB=\\sqrt{5},\\ BC=\\sqrt{20}=2\\sqrt5', ''], ['\\text{Area}=\\tfrac12(\\sqrt5)(2\\sqrt5)=5\\text{ square units}', 'half base times perpendicular height']], answer: '$5$ square units' },
      { level: 'A step up', fig: none, q: '$A(-3;-1)$, $B(2;-1)$ and $D(-1;3)$ are vertices of parallelogram $ABCD$. Find $C$ and the area of $ABCD$.',
        rows: [['A\\to B:\\ x+5,\\ \\text{so } C=(-1+5;\\,3)=(4;3)', ''], ['AB=5,\\ \\perp h=3-(-1)=4', 'difference in coordinates'], ['\\text{Area }ABCD=2\\times\\tfrac12(5)(4)=20\\text{ square units}', 'diagonal halves a parallelogram']], answer: '$C(4;3)$; area $20$ square units' },
      { level: 'Exam form', fig: none, q: '$O(0;0)$, $B(0;2)$, $C(3;4)$ and $D(5;0)$ are the vertices of quadrilateral $OBCD$. Calculate its area.',
        rows: [['\\text{Drop } CE\\perp OD,\\ E(3;0)', 'split into pieces'], ['\\text{Trapezium }OBCE=\\tfrac12(2+4)(3)=9', ''], ['\\triangle CED=\\tfrac12(2)(4)=4', 'half base times perpendicular height'], ['\\text{Area }OBCD=9+4=13\\text{ square units}', '']], answer: '$13$ square units' },
    ],
    tip: 'Pick the base that lies on an axis or a horizontal/vertical line, or a side at a right angle; then the height is easy.',
    sources: ['Siyavula Everything Maths Grade 12, analytical geometry (CC BY)', GAP, MEMO],
  }] });

  // ---- euc-mixed kp2: proving the examinable theorems ------------------------
  const PROOF = [
    ['construction', 'Draw exactly the lines the standard proof uses (a diameter, two radii, or two joins), and say so first.'],
    ['tan ⊥ radius', 'The radius (or diameter) to the point of contact is perpendicular to the tangent.'],
    ['∠ in semi-circle', 'An angle subtended by a diameter at the circle is 90°.'],
    ['∠ at centre = 2 × ∠ at circum', 'The angle at the centre is twice the angle at the circle on the same arc.'],
    ['same height', 'Triangles with the same perpendicular height have areas in the ratio of their bases.'],
    ['same base, between ∥ lines', 'Triangles on the same base and between the same parallel lines have equal heights, so equal areas.'],
    ['∠s round a pt', 'The angles around a point add up to 360°.'],
    ['sum of ∠s in Δ', 'The angles of a triangle add up to 180°.'],
    ['∠s in the same seg', 'Angles subtended by the same chord, on the same side of it, are equal.'],
    ['substitution', 'Replace a quantity with one proved equal to it, then simplify.'],
  ];
  add('euc-mixed', 2, { title: 'Prove a prescribed theorem', steps: [{
    title: 'Learn the construction; the steps follow from it',
    words: [
      ['construction', 'an extra line you draw to make the proof work, stated at the start: "Construction: draw diameter TR and join RA."'],
      ['reflex angle', 'an angle between $180^\\circ$ and $360^\\circ$.'],
    ],
    explain: `<p>Paper 2 always asks you to prove one theorem from a short list. You get the diagram and the statement; you supply the construction and the chain of statements with reasons. Three come up most:</p>
<ul><li><b>Tan-chord theorem</b> ($S\\hat TA=T\\hat BA$): draw diameter $TR$ and join $RA$. Then $R\\hat TS=90^\\circ$ (tan ⊥ radius) and $T\\hat AR=90^\\circ$ (∠ in semi-circle), so $S\\hat TA$ and $T\\hat RA$ both equal $90^\\circ-R\\hat TA$. Finally $T\\hat RA=T\\hat BA$ (∠s in the same seg).</li>
<li><b>Opposite angles of a cyclic quad</b> ($\\hat A+\\hat C=180^\\circ$): join $OB$ and $OD$. $\\hat O_1=2\\hat A$ and reflex $\\hat O_2=2\\hat C$ (∠ at centre), and $\\hat O_1+\\hat O_2=360^\\circ$, so $\\hat A+\\hat C=180^\\circ$.</li>
<li><b>Proportionality theorem</b> ($\\frac{AD}{DB}=\\frac{AE}{EC}$ when $DE\\parallel BC$): join $DC$ and $EB$. $\\frac{\\text{area }\\triangle ADE}{\\text{area }\\triangle BDE}=\\frac{AD}{DB}$ and $\\frac{\\text{area }\\triangle ADE}{\\text{area }\\triangle CED}=\\frac{AE}{EC}$ (same heights), and $\\triangle BDE=\\triangle CED$ in area (same base $DE$, between parallel lines).</li></ul>
<p>Marks go to the construction, each statement and each reason. Name angles with three letters, and do not use the result you are proving as a reason.</p>`,
    fig: () => CapsGen.FIG.tanChord(48, 70, { centre: true, diam: true }),
    figNote: 'For the tan-chord proof, the diameter TR is the construction. It creates the right angles at T and A.',
    reasons: PROOF,
    examples: [
      { level: 'Start here', fig: () => CapsGen.FIG.cyclic(70, { centre: true, arcs: [['BOD', '1', { r: 16 }]] }), q: 'Prove that $\\hat A+\\hat C=180^\\circ$ for cyclic quadrilateral $ABCD$ in the circle with centre $O$.',
        rows: [['\\text{Construction: join } OB, OD', 'construction'], ['\\hat O_1=2\\hat A', '∠ at centre = 2 × ∠ at circum'], ['\\text{reflex }\\hat O_2=2\\hat C', '∠ at centre = 2 × ∠ at circum'], ['\\hat O_1+\\hat O_2=360^\\circ\\Rightarrow 2\\hat A+2\\hat C=360^\\circ', '∠s round a pt'], ['\\hat A+\\hat C=180^\\circ', '']], answer: 'Proved: $\\hat A+\\hat C=180^\\circ$' },
      { level: 'A step up', fig: () => CapsGen.FIG.tanChord(40, 75, { centre: true, diam: true }), q: '$QS$ touches the circle with centre $O$ at $T$; $A$ and $B$ are on the circle. Prove that $S\\hat TA=T\\hat BA$.',
        rows: [['\\text{Construction: diameter } TR,\\ \\text{join } RA', 'construction'], ['R\\hat TS=90^\\circ', 'tan ⊥ radius'], ['T\\hat AR=90^\\circ', '∠ in semi-circle'], ['T\\hat RA=90^\\circ-R\\hat TA=S\\hat TA', 'sum of ∠s in Δ'], ['T\\hat RA=T\\hat BA\\Rightarrow S\\hat TA=T\\hat BA', '∠s in the same seg']], answer: 'Proved: $S\\hat TA=T\\hat BA$' },
      { level: 'Exam form', fig: () => CapsGen.FIG.simNested(65, 60, 0.5, { joins: ['DC', 'EB'] }), q: 'In $\\triangle ABC$, $D$ is on $AB$ and $E$ is on $AC$ with $DE\\parallel BC$. Prove that $\\frac{AD}{DB}=\\frac{AE}{EC}$.',
        rows: [['\\text{Construction: join } DC, EB;\\ h_1\\perp AD \\text{ from } E,\\ h_2\\perp AE \\text{ from } D', 'construction'], ['\\frac{\\text{area }\\triangle ADE}{\\text{area }\\triangle BDE}=\\frac{\\frac12 AD\\cdot h_1}{\\frac12 DB\\cdot h_1}=\\frac{AD}{DB}', 'same height'], ['\\frac{\\text{area }\\triangle ADE}{\\text{area }\\triangle CED}=\\frac{\\frac12 AE\\cdot h_2}{\\frac12 EC\\cdot h_2}=\\frac{AE}{EC}', 'same height'], ['\\text{area }\\triangle BDE=\\text{area }\\triangle CED', 'same base, between ∥ lines'], ['\\frac{AD}{DB}=\\frac{AE}{EC}', '']], answer: 'Proved: $\\frac{AD}{DB}=\\frac{AE}{EC}$' },
    ],
    tip: 'Write the construction first; without it the proof earns almost nothing. Never quote the theorem you are proving as a reason.',
    sources: ['Siyavula Everything Maths Grade 12, Euclidean geometry (CC BY)', GAP, MEMO],
  }] });

  // ---- euc-similar-riders kp2: identities from two similar pairs ------------
  const SIMID = [
    ['∠∠∠', 'Two triangles with all three angles equal are similar.'],
    ['|||△s', 'Similar triangles have corresponding sides in the same ratio.'],
    ['common', 'An angle that belongs to both triangles is equal to itself.'],
    ['cross-multiply', 'If a/b = c/d then ad = bc: turn a ratio into a product.'],
    ['prop thm', 'A line parallel to one side of a triangle divides the other two sides in the same ratio.'],
  ];
  add('euc-similar-riders', 2, { title: 'Prove an identity from two similar pairs', steps: [{
    title: 'Work backwards from the identity to the triangles',
    words: [
      ['identity', 'an equation to prove, like $AD^{2}=BD\\cdot DC$, true for the figure whatever its size.'],
      ['corresponding sides', 'sides opposite equal angles in two similar triangles.'],
    ],
    explain: `<p>Products and squares such as $DC^{2}=AB\\cdot MD$ come from a ratio of similar triangles, cross-multiplied. Work backwards:</p>
<ul><li>Write the identity as a ratio: $AD^{2}=BD\\cdot DC$ becomes $\\frac{BD}{AD}=\\frac{AD}{DC}$.</li>
<li>Read the letters off the ratio: the numerators $B,D$ and $A,D$ name one triangle side each, so look for $\\triangle ABD$ and $\\triangle CAD$ (or $\\triangle ADC$).</li>
<li>Prove that pair similar (∠∠∠), quote the ratio (|||△s), then cross-multiply.</li>
<li>If no single pair works, <b>chain two results</b>: prove two products equal to a common quantity (often the same side, or a ratio from the proportionality theorem), then equate or divide them.</li></ul>
<p>In a right triangle with the altitude to the hypotenuse there are three similar triangles, giving $AD^{2}=BD\\cdot DC$, $AB^{2}=BD\\cdot BC$ and $AC^{2}=DC\\cdot BC$.</p>`,
    fig: () => CapsGen.FIG.rightAltitude(36),
    figNote: 'ΔABD, ΔCAD and ΔCBA are similar: each has a right angle, and the angles at B and C reappear at A.',
    reasons: SIMID,
    examples: [
      { level: 'Start here', fig: () => CapsGen.FIG.rightAltitude(40, { lens: [['BD', '4'], ['DC', '9']] }), q: '$B\\hat AC=90^\\circ$ and $AD\\perp BC$. $BD=4$ and $DC=9$. Find $AD$.',
        rows: [['\\triangle ABD\\,|||\\,\\triangle CAD', '∠∠∠'], ['\\frac{BD}{AD}=\\frac{AD}{DC}', '|||△s'], ['AD^{2}=4\\times 9=36,\\ AD=6', 'cross-multiply']], answer: '$AD=6$' },
      { level: 'A step up', fig: () => CapsGen.FIG.rightAltitude(36), q: '$B\\hat AC=90^\\circ$ and $AD\\perp BC$. Prove that $\\frac{AB^{2}}{AC^{2}}=\\frac{BD}{DC}$.',
        rows: [['\\triangle ABD\\,|||\\,\\triangle CBA\\ (\\hat B \\text{ common})', '∠∠∠'], ['AB^{2}=BD\\cdot BC', 'cross-multiply'], ['\\triangle ACD\\,|||\\,\\triangle BCA\\ (\\hat C \\text{ common})', '∠∠∠'], ['AC^{2}=DC\\cdot BC', 'cross-multiply'], ['\\frac{AB^{2}}{AC^{2}}=\\frac{BD\\cdot BC}{DC\\cdot BC}=\\frac{BD}{DC}', '']], answer: 'Proved' },
      { level: 'Exam form', fig: none, q: 'In $\\triangle ABC$, $DE\\parallel BC$ with $D$ on $AB$, $E$ on $AC$; $F$ is on $BC$ with $EF\\parallel AB$. Prove that $\\frac{AD}{DB}=\\frac{BF}{FC}$.',
        rows: [['\\frac{AD}{DB}=\\frac{AE}{EC}', 'prop thm'], ['\\frac{AE}{EC}=\\frac{BF}{FC}', 'prop thm'], ['\\frac{AD}{DB}=\\frac{BF}{FC}', '']], answer: 'Proved: both ratios equal $\\frac{AE}{EC}$' },
    ],
    tip: 'Turn the product into a ratio, read the two triangles from its letters, prove them similar, then cross-multiply.',
    sources: ['Siyavula Everything Maths Grade 12, Euclidean geometry (CC BY)', GAP, MEMO],
  }] });

  // ---- basic-graphs: the graphs every later graph starts from ----------------
  const BG_SRC = ['Siyavula Everything Maths Grade 10, functions and graphs (CC BY)', "Paul's Online Notes, Algebra: Common Graphs (order of ideas only)", GAP, MEMO];
  add('basic-graphs', 0, { title: 'Plot a function from a table of values', steps: [{
    title: 'Make a table, plot the points, join them',
    words: [
      ['table of values', 'a list of $x$-values with the $y$-value the rule gives for each one.'],
      ['plot a point', 'mark $(x\\,;y)$: go across by $x$ on the horizontal axis, then up (or down) by $y$.'],
      ['smooth curve', 'a curve through the points with no corners and no gaps, unless the rule breaks down at some $x$.'],
    ],
    explain: `<p>A graph is a picture of a rule. Every point on it is a pair $(x\\,;y)$ where $y$ is what the rule gives for that $x$. To draw a graph you have not seen before, build it from a few of its points:</p>
<ul><li><b>Choose</b> $x$-values. Use negative values, $0$ and positive values, so you can see how the graph behaves on both sides. Five or more is a good start.</li>
<li><b>Substitute</b> each $x$-value into the rule to find $y$. This is function notation at work: $y=f(x)$.</li>
<li><b>Plot</b> each point $(x\\,;y)$.</li>
<li><b>Join</b> the points with a smooth curve, not with ruler-straight pieces (unless the rule is linear).</li></ul>
<p>$x=0$ is always worth including, because it gives the $y$-intercept. If the rule is undefined for some $x$ (for example $\\frac{6}{x}$ at $x=0$), leave that value out: there is no point there.</p>`,
    fig: () => plot({ xr: [-3, 3], yr: [-2, 4], fns: [x => x * x - 1], marks: [-2, -1, 1, 2], dots: [[-2, 3], [-1, 0], [0, -1], [1, 0], [2, 3]], caption: 'y = x² − 1 from a table of values' }),
    anims: ['plot-table'],
    figNote: 'The five points $(-2\\,;3)$, $(-1\\,;0)$, $(0\\,;-1)$, $(1\\,;0)$ and $(2\\,;3)$ are joined by one smooth curve.',
    reasons: [
      ['substitute', 'Replace $x$ in the rule by the chosen value and work out $y$.'],
      ['plot $(x\\,;y)$', 'Across by $x$ first, then up or down by $y$.'],
      ['join smoothly', 'These graphs have no breaks or corners, so the points are joined by one smooth curve.'],
      ['not defined', 'Division by zero has no answer, so there is no point (and no graph) at that $x$.'],
    ],
    examples: [
      { level: 'Start here', fig: none,
        q: 'Complete a table of values for $y=2x-1$ with $x=-1;\\,0;\\,1;\\,2$.',
        rows: [['x=-1:\\ y=2(-1)-1=-3', 'substitute'], ['x=0:\\ y=2(0)-1=-1', 'substitute'], ['x=1:\\ y=2(1)-1=1', 'substitute'], ['x=2:\\ y=2(2)-1=3', 'substitute']],
        answer: 'Points $(-1\\,;-3)$, $(0\\,;-1)$, $(1\\,;1)$, $(2\\,;3)$', note: 'The $y$-values go up by $2$ each time $x$ goes up by $1$: the points lie on a straight line.' },
      { level: 'A step up', fig: none,
        q: 'Complete a table of values for $y=x^2-2$ with $x=-2;\\,-1;\\,0;\\,1;\\,2$. What do you notice?',
        rows: [['x=-2:\\ y=(-2)^2-2=2', 'substitute'], ['x=-1:\\ y=(-1)^2-2=-1', 'substitute'], ['x=0:\\ y=0^2-2=-2', 'substitute'], ['x=1:\\ y=1^2-2=-1', 'substitute'], ['x=2:\\ y=2^2-2=2', 'substitute']],
        answer: '$y=2;\\,-1;\\,-2;\\,-1;\\,2$', note: 'The $y$-values repeat in reverse around $x=0$, so the graph is symmetric about the $y$-axis with its lowest point at $(0\\,;-2)$.' },
      { level: 'Exam form', fig: none,
        q: 'Complete a table of values for $y=\\dfrac{6}{x}$ with $x=-3;\\,-2;\\,-1;\\,1;\\,2;\\,3$. Why is there no value for $x=0$?',
        rows: [['x=-3:\\ y=\\tfrac{6}{-3}=-2', 'substitute'], ['x=-2:\\ y=-3;\\quad x=-1:\\ y=-6', 'substitute'], ['x=1:\\ y=6;\\quad x=2:\\ y=3;\\quad x=3:\\ y=2', 'substitute'], ['x=0:\\ \\tfrac{6}{0}\\text{ has no value}', 'not defined']],
        answer: '$y=-2;\\,-3;\\,-6;\\,6;\\,3;\\,2$. At $x=0$ the rule is not defined, so there is no point.', note: 'Join the points on each side of $x=0$ separately. They never cross the $y$-axis.' },
    ],
    tip: 'Choose, substitute, plot, join. Always try $x=0$, and always check the rule is defined at each $x$ you choose.',
    sources: BG_SRC,
  }] });

  add('basic-graphs', 1, { title: 'Shapes and features of $y=x$, $y=x^2$ and $y=\\frac{1}{x}$', steps: [{
    title: 'Know the shape, then read its features',
    words: [
      ['turning point', 'the point where a graph stops falling and starts rising (a minimum), or the reverse (a maximum).'],
      ['asymptote', 'a line that a graph gets closer and closer to but never touches.'],
      ['intercept', 'a point where the graph cuts an axis: the $y$-intercept has $x=0$, the $x$-intercept has $y=0$.'],
      ['increasing / decreasing', 'the graph rises (or falls) as you move from left to right.'],
    ],
    explain: `<p>Three graphs come up again and again. Learn the shape of each, and the features that identify it:</p>
<ul><li><b>$y=x$</b> is a <b>straight line</b> through the origin. It is increasing everywhere, with no turning point and no asymptotes. Its only intercept is $(0\\,;0)$.</li>
<li><b>$y=x^2$</b> is a <b>parabola</b>. Its turning point is the origin $(0\\,;0)$, which is a minimum. It is decreasing for $x<0$ and increasing for $x>0$, symmetric about the $y$-axis, and never below the $x$-axis, so $y\\ge 0$.</li>
<li><b>$y=\\frac{1}{x}$</b> is a <b>hyperbola</b> in two pieces, one in the first quadrant and one in the third. The two axes are its <b>asymptotes</b>: $x=0$ (the $y$-axis) and $y=0$ (the $x$-axis). It is not defined at $x=0$ and $y$ is never $0$, so it has no intercepts. It is decreasing on each piece.</li></ul>
<p>To check a feature, go back to the rule. Put $x=0$ in to find the $y$-intercept, and put $y=0$ in to find the $x$-intercept.</p>`,
    fig: () => plot({ xr: [-3, 3], yr: [-1, 5], fns: [x => x * x, x => x], marks: [-2, 2], caption: 'y = x² (solid) and y = x (dashed)' }),
    anims: ['basic-shapes'],
    figNote: 'Both graphs pass through the origin. The parabola turns there; the line carries straight on.',
    reasons: [
      ['$x=0$ for the $y$-intercept', 'Substitute $x=0$ to find where the graph cuts the $y$-axis.'],
      ['$y=0$ for the $x$-intercept', 'Substitute $y=0$ and solve to find where the graph cuts the $x$-axis.'],
      ['turning point', 'Where the graph changes from falling to rising (or the reverse).'],
      ['not defined', 'Division by zero has no answer, so the graph of $\\frac{1}{x}$ has no point at $x=0$.'],
      ['asymptote', 'A line the graph approaches but never touches.'],
    ],
    examples: [
      { level: 'Start here', fig: none,
        q: 'State the intercepts and the turning point of $y=x^2$.',
        rows: [['x=0\\Rightarrow y=0', '$x=0$ for the $y$-intercept'], ['y=0\\Rightarrow x^2=0\\Rightarrow x=0', '$y=0$ for the $x$-intercept'], ['\\text{lowest point }(0\\,;0)\\text{, a minimum}', 'turning point']],
        answer: 'Both intercepts and the turning point are $(0\\,;0)$', note: 'The graph touches the $x$-axis at the turning point but does not cross it.' },
      { level: 'A step up', fig: () => plot({ xr: [-4, 4], yr: [-4, 4], fns: [x => 1 / x], asym: [0], marks: [-2, 2], caption: 'y = 1/x' }),
        q: 'Does $y=\\dfrac{1}{x}$ have any intercepts? Write down its asymptotes.',
        rows: [['x=0:\\ \\tfrac{1}{0}\\text{ has no value}', 'not defined'], ['y=0:\\ \\tfrac{1}{x}=0\\text{ has no solution}', '$y=0$ for the $x$-intercept'], ['\\text{no intercepts}', ''], ['x=0\\text{ and }y=0', 'asymptote']],
        answer: 'No intercepts. The asymptotes are $x=0$ and $y=0$.', note: 'The graph gets as close as you like to each axis but never touches it.' },
      { level: 'Exam form', fig: none,
        q: 'For $y=x^2$, state the values of $x$ for which the graph is increasing, and write down the range.',
        rows: [['\\text{turning point at }x=0', 'turning point'], ['\\text{decreasing for }x<0;\\ \\text{increasing for }x>0', ''], ['x^2\\ge 0\\text{ for every }x', 'a square is never negative'], ['\\text{range: }y\\ge 0', '']],
        answer: 'Increasing for $x>0$; range $y\\ge 0$', note: 'The turning point splits the graph into a falling part and a rising part. Say which is which.' },
    ],
    tip: 'Line, parabola, hyperbola. For each, ask three things: where does it cut the axes, where does it turn, and which lines does it never touch?',
    sources: BG_SRC,
  }] });

  add('basic-graphs', 2, { title: 'The exponential graph $y=a^x$', steps: [{
    title: 'Every $y=a^x$ passes through $(0\\,;1)$',
    words: [
      ['base', 'the number $a$ in $y=a^x$. It must be positive and not $1$.'],
      ['growth and decay', 'when $a>1$ the graph rises (growth); when $0<a<1$ it falls (decay).'],
      ['horizontal asymptote', 'a horizontal line the graph gets close to but never touches. For $y=a^x$ it is the $x$-axis, $y=0$.'],
    ],
    explain: `<p>In $y=a^x$ the variable is the <b>exponent</b>, and the base $a$ is a fixed positive number (not $1$). Four facts describe every graph of this kind:</p>
<ul><li><b>It passes through $(0\\,;1)$</b>, because $a^0=1$ for every base. That point is the $y$-intercept.</li>
<li><b>If $a>1$ it is increasing</b>: each step to the right multiplies $y$ by $a$ again. <b>If $0<a<1$ it is decreasing</b>: each step multiplies by a number less than $1$.</li>
<li><b>It is always above the $x$-axis</b>: a positive base to any power is positive. So there is no $x$-intercept, and the range is $y>0$.</li>
<li><b>The $x$-axis is the horizontal asymptote</b>: the graph gets close to $y=0$ on one side but never reaches it.</li></ul>
<p>The point with $x=1$ reads off the base: $y=a^1=a$. So the graph of $y=a^x$ passes through $(1\\,;a)$ as well as $(0\\,;1)$.</p>`,
    fig: () => plot({ xr: [-3, 3], yr: [-1, 5], fns: [x => Math.pow(2, x), x => Math.pow(0.5, x)], marks: [-2, 2], dots: [[0, 1]], caption: 'y = 2ˣ (solid) and y = (½)ˣ (dashed) both pass through (0 ; 1)' }),
    anims: ['exp-shape'],
    figNote: 'The two graphs are mirror images in the $y$-axis. Both pass through $(0\\,;1)$ and neither reaches the $x$-axis.',
    reasons: [
      ['$a^0=1$', 'Any positive base to the power $0$ is $1$, so every $y=a^x$ passes through $(0\\,;1)$.'],
      ['$a>1$: increasing', 'Each step to the right multiplies $y$ by $a>1$, so $y$ rises.'],
      ['$0<a<1$: decreasing', 'Each step to the right multiplies $y$ by a number below $1$, so $y$ falls towards $0$.'],
      ['$a^x>0$', 'A positive base to any power is positive, so the graph stays above the $x$-axis.'],
      ['substitute the point', 'Put the $x$ and $y$ of a point on the graph into the equation.'],
      ['negative exponent', 'A negative exponent flips the base: $\\left(\\frac{1}{2}\\right)^{-3}=2^3$.'],
    ],
    examples: [
      { level: 'Start here', fig: none,
        q: 'State the $y$-intercept and the horizontal asymptote of $y=3^x$.',
        rows: [['x=0:\\ y=3^0=1', '$a^0=1$'], ['y\\text{-intercept }(0\\,;1)', ''], ['3^x>0\\text{ for every }x', '$a^x>0$'], ['\\text{asymptote }y=0', '']],
        answer: '$y$-intercept $(0\\,;1)$; asymptote $y=0$' },
      { level: 'A step up', fig: none,
        q: 'The graph of $y=a^x$, with $a>0$, passes through $(2\\,;25)$. Find $a$.',
        rows: [['25=a^2', 'substitute the point'], ['a=5\\quad(a>0)', ''], ['y=5^x', '']],
        answer: '$a=5$', note: 'Because $5>1$, the graph is increasing. You can check: $5^2=25$.' },
      { level: 'Exam form', fig: none,
        q: 'Is the graph of $y=\\left(\\dfrac{1}{2}\\right)^x$ increasing or decreasing? Find $y$ when $x=-3$.',
        rows: [['0<\\tfrac{1}{2}<1', '$0<a<1$: decreasing'], ['\\text{the graph is decreasing}', ''], ['x=-3:\\ y=\\left(\\tfrac{1}{2}\\right)^{-3}=2^3', 'negative exponent'], ['y=8', '']],
        answer: 'Decreasing; $y=8$', note: 'On the left of the $y$-axis a decreasing graph is high up, so a large $y$-value at a negative $x$ is what you expect.' },
    ],
    tip: 'Whatever the base, $y=a^x$ goes through $(0\\,;1)$ and never touches the $x$-axis. Big base: up. Small base (between $0$ and $1$): down.',
    sources: BG_SRC,
  }] });

  // END LESSONS
  const KpLessonsGaps = G;
  if (typeof module !== 'undefined' && module.exports) module.exports = KpLessonsGaps;
  root.KpLessonsGaps = KpLessonsGaps;
})(typeof globalThis !== 'undefined' ? globalThis : this);
