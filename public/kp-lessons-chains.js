/* TOG-51 lessons for "Statements and reasons: writing a geometry proof" (euc-proof-chains).
   One lesson per knowledge point, matching the practice ladder in proof-chains.js:
   pick the reason, pick the statement, fill a missing row, order the rows, write the chain.
   The first lesson teaches the format itself: what a statement and a reason are, why every
   statement needs its reason, how the memo gives marks (S and R), and a chain built row by
   row on a marked diagram. Figures come from the same templates as the practice items, with
   set numbers. The S/R marking follows the Dipalo memos; the order of ideas follows Siyavula
   Everything Maths Grade 10–11 (CC BY); the advice on writing each line follows Book of Proof.
   All wording, figures and examples are our own. Loaded after caps-gen.js, before kp-lessons.js. */
(function (root) {
  'use strict';
  const CapsGen = root.CapsGen || (typeof require === 'function' ? require('./caps-gen.js') : null);
  const T = CapsGen.CHAINS.TEMPLATES;
  const SRC = ['Dipalo NSC memos (statement and reason marks)', 'Siyavula Everything Maths Grade 10–11, Euclidean geometry (CC BY): order of ideas', 'Book of Proof, R. Hammack (writing each line of a proof)'];
  const tex = s => s.replace(/^\$|\$$/g, '');
  const rowsOf = t => t.rows.map(r => [tex(r.s), r.r]);
  const ISO = T['iso-parallel']({ a: 40 }), PAR = T.parallelogram({ a: 45, b: 70 }), BOW = T.bowtie({ a: 50, c: 60 }), EXT = T.exterior({ ext: 125 });
  const ISO2 = T['iso-parallel']({ a: 50 }), PAR2 = T.parallelogram({ a: 35, b: 75 }), BOW2 = T.bowtie({ a: 45, c: 65 }), EXT2 = T.exterior({ ext: 130 });
  const q = t => `${t.given} ${t.goal}`;
  const RS = {
    isos: ['∠s opp equal sides', 'In a triangle, the angles facing equal sides are equal.'],
    isosConv: ['sides opp equal ∠s', 'In a triangle, the sides facing equal angles are equal. This is the converse: it goes from angles to sides.'],
    sum: ['sum of ∠s in △', 'The three angles of a triangle add up to 180°.'],
    ext: ['ext ∠ of △', 'An exterior angle of a triangle equals the sum of the two interior angles opposite it.'],
    line: ['∠s on a str line', 'Angles side by side on a straight line add up to 180°.'],
    vert: ['vert opp ∠s', 'When two straight lines cross, the angles facing each other are equal.'],
    corr: ['corresp ∠s; DE ∥ BC', 'Where a line crosses two parallel lines, the angles in matching positions (an F shape) are equal. The reason names the parallel lines.'],
    alt: ['alt ∠s; AB ∥ DC', 'Alternate angles (a Z shape between the parallel lines) are equal. The reason names the parallel lines.'],
    coint: ['co-int ∠s; AD ∥ BC', 'Co-interior angles (a C shape between the parallel lines) add up to 180°. The reason names the parallel lines.'],
    oppA: ['opp ∠s of ||m', 'Opposite angles of a parallelogram are equal.'],
    oppS: ['opp sides of ||m', 'Opposite sides of a parallelogram are equal.'],
    given: ['given', 'A fact the question tells you. When a row uses it as it stands, its reason is “given”.'],
  };
  const ALL = Object.values(RS);

  const L = {};
  L['euc-proof-chains'] = [
    { title: 'Pick the reason for a statement', steps: [
      { title: 'Statements, reasons and how the memo marks them',
        words: [
          ['statement', 'a fact about the figure, written with its letters: $\\hat B=70^\\circ$, $AB=AC$, $DE\\parallel BC$.'],
          ['reason', 'the rule that makes the statement true, in the short form the exam accepts, such as “∠s opp equal sides”.'],
          ['chain', 'the rows of a proof in order, from the givens to what was asked.'],
          ['given', 'a fact the question tells you. Mark it on the diagram before you start.'],
          ['S and R marks', 'in a memo, S is a mark for a correct statement and R is a mark for its correct reason.'],
        ],
        explain: `<p>When a geometry question says <b>“with reasons”</b> or <b>“prove”</b>, the answer is a list of rows. Each row has two parts:</p>
<ul><li>a <b>statement</b>: what is true, written with the letters of the figure, like $\\hat B=70^\\circ$;</li>
<li>a <b>reason</b>: the fact that makes it true, in the short form the exam accepts, like “sum of ∠s in △”.</li></ul>
<p><b>Why every statement needs its reason.</b> A statement on its own is only a claim. The reason is the evidence: it names the fact you used, and that fact must fit this figure. $\\hat B=\\hat C$ is true here only because $AB=AC$. Writing “∠s opp equal sides” next to it shows you know that.</p>
<p><b>How the marks are given.</b> The memo marks the two parts separately, usually one mark for the statement (S) and one for its reason (R). Leave the reason out and the R mark is lost even if the statement is right. A reason that does not fit the statement earns nothing. In a “prove” question, the last row must be the thing you were asked to prove.</p>
<p><b>Reasons have set wording.</b> Write them as the memo does. A parallel-line reason names the lines: “alt ∠s; $AB\\parallel DC$”, not just “alternate angles”. The list below has every reason this topic uses.</p>
<p><b>A row may only use what is above it:</b> the givens and the rows already written. That is why order matters. Watch the proof below grow one row at a time.</p>`,
        fig: () => ISO.fig, anims: ['chain-build'],
        figNote: 'Givens are marked first: ticks for $AB=AC$, arrows for $DE\\parallel BC$, and $\\hat A=40^\\circ$.',
        reasons: ALL,
        examples: [
          { level: 'Row by row', build: true, fig: () => ISO.fig, q: q(ISO), rows: rowsOf(ISO), answer: '$\\hat E_1=70^\\circ$',
            note: 'Every row has its reason, and each row uses only rows above it: row 2 needs row 1, row 3 needs row 2, row 4 needs row 3.' },
          { level: 'Another figure', build: true, fig: () => PAR.fig, q: q(PAR), rows: rowsOf(PAR), answer: '$\\hat C_1=65^\\circ$',
            note: 'The two parallel-line rows name different pairs of lines: $\\hat A_1$ and $\\hat C_2$ use $AB\\parallel DC$; $\\hat A_2$ and $\\hat C_1$ use $AD\\parallel BC$.' },
          { level: 'Where marks are lost', fig: () => EXT.fig, q: q(EXT), rows: rowsOf(EXT), answer: '$\\hat A=70^\\circ$',
            note: 'Writing $\\hat B=55^\\circ$ with no reason loses the R mark for that row. Writing “ext ∠ of △” next to $\\hat C_1$ loses it too: $\\hat C_1$ comes from the straight line $BD$, so its reason is “∠s on a str line”.' },
        ],
        tip: 'Statement on the left, reason on the right, one fact per row. If you cannot name the reason, the statement is not proved yet.',
        sources: SRC },
      { title: 'Choosing the right reason',
        explain: `<p>To find the reason for a statement, ask two questions.</p>
<ol><li><b>What is the statement about?</b> Two equal angles, an angle’s size, two equal sides?</li>
<li><b>What shape in the figure makes it true?</b></li></ol>
<ul><li>Equal sides (ticks) facing the two angles → “∠s opp equal sides”. Going from equal angles to equal sides is the converse, “sides opp equal ∠s”.</li>
<li>The three angles of one triangle → “sum of ∠s in △”. A side extended past a corner → “ext ∠ of △”.</li>
<li>Two angles side by side on a straight line → “∠s on a str line”. An X where two lines cross → “vert opp ∠s”.</li>
<li>Parallel lines (arrows): an F shape → corresp ∠s, a Z → alt ∠s, a C → co-int ∠s (these add up to 180°). Always name the parallel lines.</li>
<li>Opposite corners of a parallelogram → “opp ∠s of ||m”.</li></ul>
<p>The common slips: using the converse by mistake, calling an F shape alternate, and naming the wrong pair of parallel lines.</p>`,
        fig: () => BOW.fig,
        figNote: 'Arrows mark $AC\\parallel DB$. $AB$ and $CD$ cross at $E$: $\\hat E_1$ and $\\hat E_2$ face each other.',
        reasons: [RS.vert, RS.sum, RS.alt, RS.corr, RS.isos, RS.isosConv, RS.oppA],
        examples: [
          { level: 'Start here', fig: () => BOW.fig, q: `${BOW.given} Give the reason for $\\hat B=50^\\circ$.`, rows: [rowsOf(BOW)[0]], answer: '“alt ∠s; AC ∥ DB”',
            note: '$\\hat A$ and $\\hat B$ lie between the parallel lines, on opposite sides of $AB$: a Z shape.' },
          { level: 'Same point, two angles', fig: () => BOW.fig, q: `${BOW.given} Give the reason for $\\hat E_1=\\hat E_2$.`, rows: [['\\hat E_1=\\hat E_2', 'vert opp ∠s']], answer: '“vert opp ∠s”',
            note: 'Not “∠s on a str line”: those angles sit side by side and add up to 180°. These face each other and are equal.' },
          { level: 'F or Z?', fig: () => ISO.fig, q: `${ISO.given} Give the reason for $\\hat D_1=\\hat B$.`, rows: [['\\hat D_1=\\hat B', 'corresp ∠s; DE ∥ BC']], answer: '“corresp ∠s; DE ∥ BC”',
            note: 'Both angles are on the same side of $AB$ and above their parallel line: an F shape, so corresponding.' },
        ],
        tip: 'Name the shape before you name the reason: ticks, a triangle, a straight line, an X, an F, a Z or a C.',
        sources: SRC },
    ] },
    { title: 'Pick the statement a reason proves', steps: [
      { title: 'A reason is a rule with a shape',
        explain: `<p>Every reason is a rule of the form <b>“if this shape is in the figure, then this is true”</b>. “Alt ∠s; $AB\\parallel DC$” means: where a line crosses $AB$ and $DC$, the two angles in a Z between them are equal.</p>
<p>So to find the statement a reason proves:</p>
<ol><li>find that shape in the figure (here: the line $AC$ crossing $AB$ and $DC$);</li>
<li>read off what the rule promises (the Z angles $\\hat A_1$ and $\\hat C_2$ are equal).</li></ol>
<p>Check three things: <b>which</b> angles (the ones in the shape, not their neighbours), <b>equal or adding to 180°</b> (alternate angles are equal, co-interior angles add to 180°), and <b>angles or sides</b> (an angle rule never proves a length).</p>`,
        fig: () => PAR.fig,
        figNote: 'One arrow: $AB\\parallel DC$. Two arrows: $AD\\parallel BC$. The diagonal $AC$ crosses both pairs.',
        reasons: [RS.alt, RS.oppA, RS.oppS, RS.coint, RS.sum],
        examples: [
          { level: 'Start here', fig: () => PAR.fig, q: `${PAR.given} Which statement does “alt ∠s; AB ∥ DC” give?`, rows: [rowsOf(PAR)[1]], answer: '$\\hat C_2=45^\\circ$',
            note: '$AC$ crosses $AB$ and $DC$; the Z between them joins $\\hat A_1$ and $\\hat C_2$. Not $\\hat C_1$: that pairs with $\\hat A_2$ across $AD\\parallel BC$.' },
          { level: 'Equal, not 180°', fig: () => PAR.fig, q: `${PAR.given} Which statement does “opp ∠s of ||m” give?`, rows: [rowsOf(PAR)[0]], answer: '$\\hat D=70^\\circ$',
            note: 'Opposite angles are equal. $180^\\circ-70^\\circ$ would be the angle next to $\\hat B$, which is a co-interior pair.' },
          { level: 'Angles, not sides', fig: () => ISO.fig, q: `${ISO.given} Which statement does “∠s opp equal sides” give?`, rows: [rowsOf(ISO)[0]], answer: '$\\hat B=\\hat C$',
            note: 'The rule turns equal sides into equal angles. $AB=AC$ itself is a given, not something this rule proves.' },
        ],
        tip: 'Find the shape the reason talks about, then read the statement straight off it.',
        sources: SRC },
    ] },
    { title: 'Fill in the missing row', steps: [
      { title: 'Ask what the rows below need',
        explain: `<p>When one row of a chain is missing, the rows below it tell you what it was. Each row uses facts. Look for a fact that a later row uses but that no row above, and no given, supplies. The missing row must supply it, with its reason.</p>
<p>Then check the order: the missing row may only use the givens and the rows above the gap.</p>
<p>A wrong answer here is usually one of three things: the right statement with the wrong reason, a statement the reason does not give, or a row that already appears further down.</p>`,
        fig: () => EXT2.fig,
        figNote: 'Ticks: $AB=AC$. $BC$ is produced to $D$, so $\\hat C_1$ and $\\hat C_2$ lie on one straight line.',
        reasons: [RS.line, RS.isos, RS.ext, RS.sum],
        examples: [
          { level: 'Start here', fig: () => EXT2.fig, q: `${q(EXT2)} Row 2 is missing: row 3 uses $\\hat B=50^\\circ$, and nothing above gives it.`, rows: rowsOf(EXT2), answer: 'Row 2: $\\hat B=50^\\circ$ (∠s opp equal sides)',
            note: 'Row 1 gives $\\hat C_1$; the equal sides turn that into $\\hat B$; row 3 then uses $\\hat B$.' },
          { level: 'A step up', fig: () => BOW2.fig, q: `${q(BOW2)} Row 3 is missing: row 4 copies $\\hat E_2$, so some row must find $\\hat E_2$ first.`, rows: rowsOf(BOW2), answer: 'Row 3: $\\hat E_2=70^\\circ$ (sum of ∠s in △)',
            note: 'Rows 1 and 2 give two angles of $\\triangle DEB$, so the angle sum gives the third.' },
          { level: 'Four rows', fig: () => ISO2.fig, q: `${q(ISO2)} Row 3 is missing: row 4 uses $\\hat D_1$.`, rows: rowsOf(ISO2), answer: 'Row 3: $\\hat D_1=65^\\circ$ (corresp ∠s; DE ∥ BC)',
            note: 'The parallel lines copy $\\hat B$ up to $\\hat D_1$, ready for the angle sum of $\\triangle ADE$.' },
        ],
        tip: 'Something used below but never stated above: that is the missing row.',
        sources: SRC },
    ] },
    { title: 'Put the rows in order', steps: [
      { title: 'Givens first, then what they unlock',
        explain: `<p>A row can only use the givens and the rows above it. So:</p>
<ol><li>start with rows that need only the givens;</li>
<li>a row that uses an angle found elsewhere goes after the row that found it;</li>
<li>the last row is what you were asked to prove.</li></ol>
<p>Sometimes two rows both need only the givens. Then either can come first, and both orders are right. What is never right is a row that uses a fact before it has been written.</p>`,
        fig: () => PAR2.fig,
        figNote: 'One arrow: $AB\\parallel DC$. Two arrows: $AD\\parallel BC$. Given: $\\hat B=75^\\circ$ and $\\hat A_1=35^\\circ$.',
        reasons: [RS.oppA, RS.alt, RS.coint, RS.sum],
        examples: [
          { level: 'Start here', build: true, fig: () => PAR2.fig, q: q(PAR2), rows: rowsOf(PAR2), answer: '$\\hat C_1=70^\\circ$',
            note: 'Rows 1 and 2 use only the givens, so they may swap. Row 3 needs both. Row 4 needs row 3.' },
          { level: 'A strict order', fig: () => EXT2.fig, q: q(EXT2), rows: rowsOf(EXT2), answer: '$\\hat A=80^\\circ$',
            note: 'Each row needs the one before it: $\\hat C_1$, then $\\hat B$, then $\\hat A$.' },
          { level: 'Through a triangle', fig: () => BOW2.fig, q: q(BOW2), rows: rowsOf(BOW2), answer: '$\\hat E_1=70^\\circ$',
            note: 'The vertically opposite row comes last: it copies $\\hat E_2$, which row 3 finds.' },
        ],
        tip: 'For each row ask: what does this use? Everything it uses must already be above it.',
        sources: SRC },
    ] },
    { title: 'Write the whole chain', steps: [
      { title: 'Plan backwards, write forwards',
        explain: `<p>To write a proof from nothing:</p>
<ol><li><b>Mark the givens</b> on the diagram: ticks, arrows, angle sizes.</li>
<li><b>Plan backwards</b> from the goal: which fact would give it? What does that fact need? Keep going until you reach the givens.</li>
<li><b>Write forwards</b>: one row per fact, each with its reason, ending with the goal.</li></ol>
<p>Leave out rows that are not true for this figure or not needed. Practice items offer some on purpose, such as the midpoint theorem when no midpoints are given, or equal diagonals in a parallelogram (that belongs to a rectangle). A false row makes a proof wrong even if every other row is right.</p>`,
        fig: () => ISO2.fig,
        figNote: 'Ticks: $AB=AC$. Arrows: $DE\\parallel BC$. Given $\\hat A=50^\\circ$.',
        reasons: ALL,
        examples: [
          { level: 'Start here', fig: () => ISO2.fig, q: q(ISO2), rows: rowsOf(ISO2), answer: '$\\hat E_1=65^\\circ$',
            note: 'Backwards: $\\hat E_1$ needs two angles of $\\triangle ADE$; $\\hat D_1$ comes from $\\hat B$; $\\hat B$ comes from the isosceles triangle.' },
          { level: 'A parallelogram', fig: () => PAR.fig, q: q(PAR), rows: rowsOf(PAR), answer: '$\\hat C_1=65^\\circ$',
            note: '“$AC=BD$” is not a row here: equal diagonals belong to a rectangle, and $ABCD$ is only a parallelogram.' },
          { level: 'Two parallel lines', fig: () => BOW.fig, q: q(BOW), rows: rowsOf(BOW), answer: '$\\hat E_1=70^\\circ$',
            note: '“$AE=EB$” is not a row: $E$ is not given as a midpoint.' },
        ],
        tip: 'Plan from the goal back to the givens; write from the givens forward to the goal.',
        sources: SRC },
    ] },
  ];

  // The key idea that opens each step (the same box as the other geometry lessons, TOG-48).
  const KEY = {
    'Statements, reasons and how the memo marks them': { rule: 'A proof is a chain of rows. Each row is a statement with the reason that makes it true, and the memo marks both: S for the statement, R for the reason.', use: 'The question says “with reasons”, “prove” or “show that”.', look: ['the givens: mark them on the diagram first', 'what is asked: it is the last row'] },
    'Choosing the right reason': { rule: 'The reason is the shape in the figure that makes the statement true, written in the accepted words.', use: 'You have a statement and need its reason.', look: ['ticks (equal sides)', 'one triangle’s three angles', 'a straight line or an X', 'an F, Z or C between parallel lines'] },
    'A reason is a rule with a shape': { rule: 'Every reason says “if this shape is in the figure, then this is true”. Find the shape, read off the statement.', use: 'You know which reason to use and need what it proves.', look: ['the lines or sides the reason names', 'equal, or adding to 180°?', 'angles, not lengths'] },
    'Ask what the rows below need': { rule: 'A missing row supplies a fact that a later row uses but nothing above gives.', use: 'One row of a chain is blank.', look: ['facts used in the rows below the gap', 'which of them nothing above supplies'] },
    'Givens first, then what they unlock': { rule: 'A row may only use the givens and the rows above it.', use: 'You have the rows and must order them.', look: ['rows that need only givens', 'rows that use an angle another row finds'] },
    'Plan backwards, write forwards': { rule: 'Plan from the goal back to the givens, then write one row per fact from the givens to the goal, leaving out anything false or unneeded.', use: 'You write a proof from nothing.', look: ['the goal and the fact that gives it', 'statements that only look true (midpoints, equal diagonals)'] },
  };
  for (const lesson of L['euc-proof-chains']) for (const S of lesson.steps) if (KEY[S.title]) S.key = KEY[S.title];

  const KpLessonsChains = L;
  if (typeof module !== 'undefined' && module.exports) module.exports = KpLessonsChains;
  root.KpLessonsChains = KpLessonsChains;
})(typeof globalThis !== 'undefined' ? globalThis : this);
