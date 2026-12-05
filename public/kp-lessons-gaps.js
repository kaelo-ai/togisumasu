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

  // END LESSONS
  const KpLessonsGaps = G;
  if (typeof module !== 'undefined' && module.exports) module.exports = KpLessonsGaps;
  root.KpLessonsGaps = KpLessonsGaps;
})(typeof globalThis !== 'undefined' ? globalThis : this);
