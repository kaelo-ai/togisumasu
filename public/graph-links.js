/* The knowledge graph's second kind of link, and a grade on every node (TOG-53).
   Design: docs/research/graph-audit-gr10-12.md (decisions of 10 December 2026, D1-D3, D5).

   Togi has ONE global graph. It has two kinds of link:
   - `pre` (in each topic's definition and the topics table) LOCKS: a topic opens when its
     prerequisites are mastered. Course subsetting and every unlock rule read only `pre`.
   - `support` (here, mirrored into the topic_links table) NEVER locks or hides anything in any
     course. It says "this topic leans on that idea": a lower-grade node (the Grade 9 and hidden
     Grade 10 Key ideas in g9-nodes.js), or a course topic it uses without needing it first.
     Gap tracing (foundations.js) follows both kinds.

   SUPPORT rows are [from, to, weight, kp]:
   - weight (0-1) is how much a miss on `from` says about `to` when nothing more specific is known;
   - kp (optional) narrows the link to one knowledge point of `from` (its index in the staged KPs).
     A KP-level link is a tag: that knowledge point always uses the idea, so a miss there is strong
     evidence (weight is then the evidence per miss, usually 2).
   Weights started from the TOG-47 `uses` lists (Pythagoras, fractions, signs, area, ratio) and the
   audit's section 7.2 (each Grade 9 node with the Grade 10-12 topics it feeds and the guide page).

   GRADE: the CAPS grade band of every Grade 10-12 node (audit appendix, P13). '9→10' means Grade 9
   content revised in Grade 10. Topics outside CAPS (Algebra & trigonometry course only) are
   'beyond'. Learners never see a grade: the label they see is "Key idea".

   Shared by the server (catalog.js seeds the tables) and the browser (a fallback when a catalog
   carries no support list). No DOM, no model calls. */
(function (root) {
  'use strict';

  const GRADE = {
    'exp-int': '9→10', 'exp-rat': '11', 'exp-solve': '10', 'exp-rat-eq': '11', 'radicals': '11',
    'poly-mult': '9→10', 'factoring': '9→10', 'rational-expr': '10', 'linear-eq': '9→10', 'literal': '10',
    'linear-ineq': '10', 'systems': '10', 'seq-linear': '10', 'func-eval': '10', 'domain': '10–12',
    'lines': '9→11', 'midpoint-distance': '10', 'special-angles': '10', 'right-tri': '10',
    'basic-identities': '11', 'oblique': '11', 'area-rule': '11', 'euc-revision': '8–10',
    'growth-decay': '10–11', 'five-number': '10', 'venn': '10', 'quad-factor': '10', 'complete-square': '11',
    'quad-formula': '11', 'nature-of-roots': '11', 'quad-k': '11–12', 'radical-eq': '11', 'remainder': '12',
    'zeros': '12', 'simultaneous-nonlinear': '11', 'poly-ineq': '11', 'seq-quadratic': '11',
    'seq-arithmetic': '12', 'seq-geometric': '12', 'seq-infinite': '12', 'seq-sum-proof': '12',
    'seq-mixed': '12', 'basic-graphs': '10', 'transform': '10–11', 'vertex': '11', 'hyperbola': '10–11',
    'exp-graph': '10–11', 'log-eval': '12', 'log-graph': '12', 'inverse': '12', 'cubic-graph': '12',
    'graph-ineq': '11–12', 'nominal-effective': '11', 'annuity-fv': '12', 'annuity-pv': '12',
    'finance-n': '12', 'avg-gradient': '11', 'first-principles': '12', 'power-rule': '12',
    'tangent-calc': '12', 'cubic-derivative': '12', 'derivative-graph': '12', 'optimisation': '12',
    'dep-indep': '11', 'trees-tables': '11', 'counting': '12', 'word-arrangements': '12', 'count-prob': '12',
    'histograms': '10–11', 'variance-sd': '11', 'scatter-ls': '12', 'correlation': '12', 'inclination': '11',
    'circles': '12', 'tangents-circle': '12', 'collinear-proof': '10–11', 'ageo-riders': '12',
    'trig-graphs-deg': '10–11', 'reduction': '11', 'sum-diff': '12', 'double-angle': '12',
    'general-solution': '11–12', 'graph-intersections': '11–12', 'trig-2d': '10–12', 'trig-3d': '12',
    'euc-proof-chains': '10–12', 'euc-chords': '11', 'euc-cyclic': '11', 'euc-tan-chord': '11',
    'euc-proportion': '12', 'euc-similar': '12', 'euc-circle-riders': '11', 'euc-similar-riders': '12',
    'euc-mixed': '12',
    // Algebra & trigonometry course only (not CAPS). discriminant is the Grade 11 nature of roots.
    'complex': 'beyond', 'discriminant': '11', 'abs-eq': 'beyond', 'abs-ineq': 'beyond',
    'composition': 'beyond', 'asymptotes': 'beyond', 'log-props': 'beyond', 'exp-eq': 'beyond',
    'log-eq': 'beyond', 'interest': 'beyond', 'deg-rad': 'beyond', 'unit-circle': 'beyond',
    'inv-trig': 'beyond', 'trig-graphs': 'beyond', 'identities': 'beyond', 'trig-eq': 'beyond',
  };
  /* The hidden nodes below every course (D1, D5). Each is a topics row in unit 'kg', claimed by no
     course, so no course lists it and nothing ever waits on it. They appear only when gap tracing
     slides one in, and on the map while active. `pre` here is internal to the layer (it orders the
     trace further down, e.g. similarity -> congruence); it never locks a course topic. */
  const HIDDEN = [
    { id: 'g9-number-systems', grade: '9', name: 'Number systems, squares and roots', pre: [] },
    { id: 'g9-decimals-rounding', grade: '9', name: 'Decimals, estimating and rounding', pre: ['g9-fractions'] },
    { id: 'g9-prime-factors', grade: '9', name: 'Prime factors, LCM and HCF', pre: [] },
    { id: 'g9-ratio-rate', grade: '9', name: 'Ratio, rate and proportion', pre: ['g9-fractions'] },
    { id: 'g9-finance', grade: '9', name: 'Percentages and interest', pre: ['g9-ratio-rate'] },
    { id: 'g9-integers', grade: '9', name: 'Signs: integers and negatives', pre: [] },
    { id: 'g9-fractions', grade: '9', name: 'Working with fractions', pre: ['g9-integers', 'g9-prime-factors'] },
    { id: 'g9-exponents', grade: '9', name: 'Exponent laws', pre: ['g9-number-systems', 'g9-prime-factors'] },
    { id: 'g9-patterns', grade: '9', name: 'Number patterns and the general rule', pre: [] },
    { id: 'g9-functions-tables', grade: '9', name: 'Input, output and substitution', pre: [] },
    { id: 'g9-expand', grade: '9', name: 'Expanding brackets', pre: [] },
    { id: 'g9-factorise', grade: '9', name: 'Factorising', pre: ['g9-expand'] },
    { id: 'g9-alg-fractions', grade: '9', name: 'Simplifying algebraic fractions', pre: ['g9-factorise', 'g9-fractions'] },
    { id: 'g9-equations', grade: '9', name: 'Solving linear equations', pre: [] },
    { id: 'g9-zero-product', grade: '9', name: 'A product equal to zero', pre: ['g9-equations', 'g9-factorise'] },
    { id: 'g9-linear-graphs', grade: '9', name: 'Straight-line graphs and gradient', pre: ['g9-functions-tables', 'g9-equations'] },
    { id: 'g9-angles-lines', grade: '9', name: 'Angles on lines and parallel lines', pre: [] },
    { id: 'g9-triangles', grade: '9', name: 'Angle facts in triangles', pre: ['g9-angles-lines'] },
    { id: 'g9-quadrilaterals', grade: '9', name: 'Properties of quadrilaterals', pre: ['g9-triangles'] },
    { id: 'g9-congruence', grade: '9', name: 'Congruent triangles', pre: ['g9-triangles'] },
    { id: 'g9-similarity', grade: '9', name: 'Similar triangles', pre: ['g9-congruence', 'g9-ratio-rate', 'g9-transformations'] },
    { id: 'g9-pythagoras', grade: '9', name: 'The Theorem of Pythagoras', pre: ['g9-number-systems', 'g9-area-perimeter'] },
    { id: 'g9-area-perimeter', grade: '9', name: 'Area and perimeter', pre: [] },
    { id: 'g9-surface-volume', grade: '9', name: 'Surface area and volume', pre: ['g9-area-perimeter'] },
    { id: 'g9-transformations', grade: '9', name: 'Transformations on a grid', pre: [] },
    { id: 'g9-data-summary', grade: '9', name: 'Mean, median, mode and range', pre: [] },
    { id: 'g9-data-graphs', grade: '9', name: 'Reading data graphs', pre: ['g9-data-summary'] },
    { id: 'g9-probability', grade: '9', name: 'Probability of simple and compound events', pre: ['g9-fractions'] },
    { id: 'g10-real-numbers', grade: '10', name: 'Real numbers, surds and rounding', pre: ['g9-number-systems', 'g9-decimals-rounding'] },
    { id: 'g10-measurement', grade: '10', name: 'Measurement: area and volume of solids', pre: ['g9-surface-volume', 'g9-pythagoras'] },
    { id: 'g10-central-tendency', grade: '10', name: 'Averages and spread of grouped data', pre: ['g9-data-summary'] },
  ];
  const HIDDEN_IDS = new Set(HIDDEN.map(n => n.id));
  // TOG-47's five foundation cards became Grade 9 nodes; progress keys migrate lazily (foundations.js).
  const LEGACY = { 'f-pythagoras': 'g9-pythagoras', 'f-fractions': 'g9-fractions', 'f-signs': 'g9-integers', 'f-area': 'g9-area-perimeter', 'f-ratio': 'g9-ratio-rate' };

  // Knowledge points whose grade differs from their topic's (P18: ogives are Grade 11).
  const KP_GRADE = { 'histograms.kp2': '11' };

  const SUPPORT = [
    // Pythagoras (G9 ch. 13). KP-level tags where the knowledge point always uses it.
    ['midpoint-distance', 'g9-pythagoras', 0.6], ['midpoint-distance', 'g9-pythagoras', 2, 1],
    ['circles', 'g9-pythagoras', 0.5], ['tangents-circle', 'g9-pythagoras', 0.4], ['tangents-circle', 'g9-pythagoras', 2, 0],
    ['ageo-riders', 'g9-pythagoras', 0.3], ['ageo-riders', 'g9-pythagoras', 2, 1],
    ['reduction', 'g9-pythagoras', 0.4], ['reduction', 'g9-pythagoras', 2, 2],
    ['right-tri', 'g9-pythagoras', 0.3], ['trig-2d', 'g9-pythagoras', 0.3], ['trig-3d', 'g9-pythagoras', 0.4],
    ['euc-chords', 'g9-pythagoras', 0.6], ['euc-chords', 'g9-pythagoras', 2, 0], ['euc-chords', 'g9-pythagoras', 2, 1], ['euc-tan-chord', 'g9-pythagoras', 0.4], ['euc-tan-chord', 'g9-pythagoras', 2, 0],
    ['euc-similar', 'g9-pythagoras', 0.2], ['euc-mixed', 'g9-pythagoras', 0.2],
    // Similarity (G9 11.5; CAPS FET p. 23 and G10b p. 230: "fundamental to the trigonometric ratios").
    ['right-tri', 'g9-similarity', 0.5], ['special-angles', 'g9-similarity', 0.3],
    ['euc-proportion', 'g9-similarity', 0.4], ['euc-similar', 'g9-similarity', 0.6], ['euc-similar-riders', 'g9-similarity', 0.3],
    // Ratio, rate and proportion (G9 1.4).
    ['euc-proportion', 'g9-ratio-rate', 0.5], ['euc-similar', 'g9-ratio-rate', 0.4], ['hyperbola', 'g9-ratio-rate', 0.3],
    ['lines', 'g9-ratio-rate', 0.2], ['inclination', 'g9-ratio-rate', 0.2], ['avg-gradient', 'g9-ratio-rate', 0.2],
    // Fractions (G9 ch. 3).
    ['rational-expr', 'g9-fractions', 0.5], ['linear-eq', 'g9-fractions', 0.3], ['seq-geometric', 'g9-fractions', 0.3],
    ['hyperbola', 'g9-fractions', 0.3], ['basic-identities', 'g9-fractions', 0.3], ['first-principles', 'g9-fractions', 0.3],
    ['power-rule', 'g9-fractions', 0.2], ['venn', 'g9-fractions', 0.2],
    // Integers and sign rules (G9 ch. 2).
    ['linear-eq', 'g9-integers', 0.3], ['poly-mult', 'g9-integers', 0.3], ['exp-int', 'g9-integers', 0.3],
    ['quad-formula', 'g9-integers', 0.3], ['poly-ineq', 'g9-integers', 0.3], ['transform', 'g9-integers', 0.2],
    ['inclination', 'g9-integers', 0.2],
    // Area and perimeter (G9 ch. 14); the coordinate-area KP is an area formula (P11).
    ['area-rule', 'g9-area-perimeter', 0.5], ['optimisation', 'g9-area-perimeter', 0.3],
    ['midpoint-distance', 'g9-area-perimeter', 0.2], ['midpoint-distance', 'g9-area-perimeter', 2, 2],
    ['euc-proportion', 'g9-area-perimeter', 0.3], ['lines', 'g9-area-perimeter', 0.1],
    // Surface area and volume (G9 ch. 19, 21).
    ['optimisation', 'g9-surface-volume', 0.3], ['trig-3d', 'g9-surface-volume', 0.2],
    // Number systems, squares and roots, surds (G9 1.1, 13.3).
    ['radicals', 'g9-number-systems', 0.5], ['exp-rat', 'g9-number-systems', 0.3],
    // Decimals and rounding (G9 1.2, ch. 4).
    ['quad-formula', 'g9-decimals-rounding', 0.2], ['growth-decay', 'g9-decimals-rounding', 0.3],
    ['variance-sd', 'g9-decimals-rounding', 0.2], ['trig-2d', 'g9-decimals-rounding', 0.2],
    // Prime factors (G9 1.3; G11 p. 30 "express base in terms of its prime factors", L9 and P17).
    ['exp-solve', 'g9-prime-factors', 0.5], ['exp-rat', 'g9-prime-factors', 0.3], ['radicals', 'g9-prime-factors', 0.3],
    ['rational-expr', 'g9-prime-factors', 0.2],
    // Financial maths (G9 1.5).
    ['growth-decay', 'g9-finance', 0.5], ['nominal-effective', 'g9-finance', 0.3],
    // Exponents (G9 ch. 5; G10b p. 98).
    ['exp-int', 'g9-exponents', 0.6], ['exp-solve', 'g9-exponents', 0.4],
    // Patterns (G9 ch. 6; G10b p. 130).
    ['seq-linear', 'g9-patterns', 0.5], ['seq-quadratic', 'g9-patterns', 0.3], ['seq-geometric', 'g9-patterns', 0.3],
    // Functions, tables and substitution (G9 ch. 7, 15).
    ['func-eval', 'g9-functions-tables', 0.5], ['basic-graphs', 'g9-functions-tables', 0.3], ['domain', 'g9-functions-tables', 0.2],
    // Expanding, factorising, algebraic fractions (G9 ch. 8, 16).
    ['poly-mult', 'g9-expand', 0.6],
    ['factoring', 'g9-factorise', 0.6], ['quad-factor', 'g9-factorise', 0.4],
    ['rational-expr', 'g9-alg-fractions', 0.5], ['first-principles', 'g9-alg-fractions', 0.3],
    // Equations and the zero product (G9 ch. 9, 17).
    ['linear-eq', 'g9-equations', 0.6], ['literal', 'g9-equations', 0.4], ['linear-ineq', 'g9-equations', 0.3],
    ['quad-factor', 'g9-zero-product', 0.5], ['zeros', 'g9-zero-product', 0.3],
    ['general-solution', 'g9-zero-product', 0.3], ['general-solution', 'g9-zero-product', 1.5, 2],
    // Linear graphs: plotting, gradient, y = mx + c (G9 ch. 15, 18; G10b pp. 172, 296).
    ['lines', 'g9-linear-graphs', 0.5], ['basic-graphs', 'g9-linear-graphs', 0.3], ['avg-gradient', 'g9-linear-graphs', 0.3],
    ['midpoint-distance', 'g9-linear-graphs', 0.2], ['systems', 'g9-linear-graphs', 0.2], ['collinear-proof', 'g9-linear-graphs', 0.3],
    ['inclination', 'g9-linear-graphs', 0.3],
    // Geometry of straight lines, triangles, quadrilaterals, congruence (G9 ch. 11-12; G10b p. 388).
    ['euc-revision', 'g9-angles-lines', 0.5], ['euc-revision', 'g9-angles-lines', 1.5, 0], ['euc-proof-chains', 'g9-angles-lines', 0.4],
    ['trig-3d', 'g9-angles-lines', 0.2],
    ['euc-revision', 'g9-triangles', 0.5], ['euc-revision', 'g9-triangles', 1.5, 0], ['euc-cyclic', 'g9-triangles', 0.3],
    ['euc-revision', 'g9-quadrilaterals', 0.3], ['euc-revision', 'g9-quadrilaterals', 1.5, 2], ['collinear-proof', 'g9-quadrilaterals', 0.4],
    ['ageo-riders', 'g9-quadrilaterals', 0.2],
    ['euc-revision', 'g9-congruence', 0.4], ['euc-revision', 'g9-congruence', 1.5, 1], ['euc-revision', 'g9-congruence', 1, 2],
    ['euc-chords', 'g9-congruence', 0.3],
    // Transformations, incl. reflection in y = x (G9 ch. 20; G12 p. 84).
    ['transform', 'g9-transformations', 0.4], ['inverse', 'g9-transformations', 0.3], ['euc-similar', 'g9-transformations', 0.2],
    // Data and probability (G9 ch. 22-25).
    ['five-number', 'g9-data-summary', 0.5], ['variance-sd', 'g9-data-summary', 0.3],
    ['histograms', 'g9-data-graphs', 0.4], ['scatter-ls', 'g9-data-graphs', 0.4], ['correlation', 'g9-data-graphs', 0.3],
    ['venn', 'g9-probability', 0.4], ['dep-indep', 'g9-probability', 0.4], ['trees-tables', 'g9-probability', 0.4],
    ['counting', 'g9-probability', 0.2],
    // Hidden Grade 10 nodes (P10, P15): real numbers and rounding; measurement; central tendency.
    ['radicals', 'g10-real-numbers', 0.5], ['quad-formula', 'g10-real-numbers', 0.2], ['growth-decay', 'g10-real-numbers', 0.2],
    ['optimisation', 'g10-measurement', 0.4], ['trig-3d', 'g10-measurement', 0.2],
    ['five-number', 'g10-central-tendency', 0.4], ['variance-sd', 'g10-central-tendency', 0.4], ['histograms', 'g10-central-tendency', 0.3],
    // Course topics used without being needed first (never lock).
    ['special-angles', 'radicals', 0.3],   // M16: special-angle answers are surds
    ['variance-sd', 'seq-arithmetic', 0.2], // L10: sigma notation in the variance formula
    ['inverse', 'basic-graphs', 0.5],       // P8: inverse graphs reflect a known graph in y = x
    // TOG-54 decision J1 (Kaelo, 11 Dec 2026): the 10 Grade 10-11 topics the minimal-support audit found no
    // Grade 12 topic reaching. Support only (never locks). Reasons in docs/research/skills-layer.md section 7.
    ['tangents-circle', 'nature-of-roots', 0.4], ['tangents-circle', 'discriminant', 0.3], // line tangent to circle: Δ = 0 (CAPS G12 ageo; ageo.circle-line-condition)
    ['graph-intersections', 'nature-of-roots', 0.3],                                       // "for which k do the graphs touch/not meet": Δ
    ['graph-intersections', 'simultaneous-nonlinear', 0.5],                                // intersections = solve the two equations together
    ['circles', 'simultaneous-nonlinear', 0.3], ['tangents-circle', 'simultaneous-nonlinear', 0.3], // line-circle intersection (ageo)
    ['zeros', 'quad-formula', 0.4],                                                        // cubic: the quadratic factor is often solved by the formula
    ['seq-arithmetic', 'quad-formula', 0.2],                                               // n from S_n gives a quadratic in n
    ['annuity-fv', 'nominal-effective', 0.4], ['annuity-pv', 'nominal-effective', 0.4], ['finance-n', 'nominal-effective', 0.3], // monthly/quarterly compounding and rate conversion
    ['finance-n', 'exp-solve', 0.2], ['log-eval', 'exp-solve', 0.3], ['seq-geometric', 'exp-solve', 0.2], // unknown in the exponent (same base or logs)
    ['seq-geometric', 'exp-rat-eq', 0.2], ['finance-n', 'exp-rat-eq', 0.2],                // r or i from r^n = c: rational exponent (fin.rate-from-values)
    ['inverse', 'radical-eq', 0.2],                                                        // inverse of y = ax^2 is y = ±√(x/a): choose the branch, as when rejecting extraneous roots
    ['scatter-ls', 'histograms', 0.2],                                                     // NSC P2 data questions mix grouped displays (ogive, histogram) with regression
    ['count-prob', 'trees-tables', 0.4], ['counting', 'trees-tables', 0.2],                // probability with the counting principle; trees and contingency tables
    // TOG-54 decision J3: past-paper tags that pointed outside their part's topics (each part in skills-layer.md 7.3).
    ['midpoint-distance', 'g9-quadrilaterals', 0.3],  // 2012 P2 5.1, 2019 P2 3.4/4.5: diagonals of a parallelogram/rhombus bisect -> midpoint
    ['midpoint-distance', 'g9-transformations', 0.2], // 2019 P2 3.4/4.5: a translation (x; y) -> (x + a; y + b) completes the figure
    ['func-eval', 'g9-linear-graphs', 0.2],           // 2014 P2 4.1, 2015 P1 5.1: intercepts of a linear function
    ['trig-3d', 'g9-quadrilaterals', 0.2],            // 2016 P2 7.1: the diagonals of a square base bisect
    ['euc-revision', 'g9-ratio-rate', 0.2],           // 2024 P2 10.2.1: the midpoint theorem as a ratio (OR : WS = 1 : 2)
  ].map(([from, to, w, kp]) => (kp == null ? { from, to, w } : { from, to, w, kp }));

  function supportOf(topicId) { return SUPPORT.filter(e => e.from === topicId); }

  for (const n of HIDDEN) GRADE[n.id] = n.grade;
  function isHidden(id) { return HIDDEN_IDS.has(id); }

  const GraphLinks = { GRADE, KP_GRADE, SUPPORT, HIDDEN, HIDDEN_IDS, LEGACY, supportOf, isHidden };
  if (typeof module !== 'undefined' && module.exports) module.exports = GraphLinks;
  root.GraphLinks = GraphLinks;
})(typeof globalThis !== 'undefined' ? globalThis : this);
