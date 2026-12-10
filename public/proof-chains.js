/* TOG-51: statement-and-reason chains, taught as a ladder.

   Exam geometry answers are a chain of rows, each a statement with its reason,
   and the memo marks the statement (S) and the reason (R). This module builds
   the practice items for the topic euc-proof-chains, one rung per knowledge point:

     0 reason     pick the reason for one statement (multiple choice)
     1 statement  pick the statement a reason justifies (multiple choice)
     2 fill       fill the one missing row of a 3–4 row chain (multiple choice)
     3 order      put the rows of a chain in order (chain builder, rows given whole)
     4 build      build the whole chain from rows plus distractors (chain builder)

   Every item comes from a template: a marked figure (ticks, arrows, given angles,
   numbered angles), the givens, the goal, and the rows. Each row says which earlier
   rows it uses (deps), and carries plausible wrong reasons and wrong statements,
   each with the reason it is wrong, so feedback can name the row and say why.
   The facts used are Grade 10–11 ones (parallel lines, triangles, parallelograms),
   so the format is learnt before the circle theorems. Reason wording follows the
   forms in the Dipalo memos ("alt ∠s; AB ∥ CD", "∠s opp equal sides").
   All wording, figures and numbers are our own.

   make(lib) needs caps-gen.js's scene(), R(), pick(), shuffle() and wantKp(); it is
   called from caps-gen.js, so this file loads before caps-gen.js in the browser. */
(function (root) {
  'use strict';

  const REV = 'chains-v1';
  const RUNGS = ['reason', 'statement', 'fill', 'order', 'build'];
  // Plain-text names for angles in feedback: H('D', 1) → D̂₁.
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const H = (p, n) => p + '\u0302' + (n == null ? '' : SUB[n]);
  const deg = v => `${v}^\\circ`;
  const rad = d => d * Math.PI / 180;

  function make(lib) {
    const { scene, R, pick, shuffle, wantKp } = lib;

    // ---- templates -------------------------------------------------------
    // Each returns { key, fig, figSpec, given, goal, rows, extraS, extraR }.
    // rows: { s (TeX statement), r (reason), deps: [row indices], wrongR: [[reason, why]], wrongS: [[TeX, why]] }.

    // 1. An isosceles triangle cut by a line parallel to its base.
    // o fixes the numbers (lessons use set figures); otherwise they are drawn at random.
    function isoParallel(o = {}) {
      let a = o.a;                                         // apex 40–80°, base angles 50–70°
      while (!a || (!o.a && a === 60)) a = 2 * R(20, 40);    // 60° would make D̂₁ = Â, a wrong option that is true
      const b = (180 - a) / 2;
      const B = { x: 60, y: 200 }, C = { x: 240, y: 200 }, A = { x: 150, y: 200 - 90 * Math.tan(rad(b)) };
      // D sits about 100 units down AB, so the numbered angles at D and E have room on a wide apex,
      // but never at the middle of AB, where the equal-side tick is drawn.
      let k = Math.max(0.38, 100 / Math.hypot(A.x - B.x, A.y - B.y));
      if (k > 0.42) k = 0.66;
      const D = { x: A.x + k * (B.x - A.x), y: A.y + k * (B.y - A.y) }, E = { x: A.x + k * (C.x - A.x), y: A.y + k * (C.y - A.y) };
      const spec = { P: { A, B, C, D, E }, segs: ['AB', 'AC', 'BC', 'DE'], ticks: [['AB', 1], ['AC', 1]], arrows: [['DE', 1], ['BC', 1]],
        arcs: [['BAC', `${a}°`, { r: 16 }], ['ABC', '', { r: 18 }], ['ACB', '', { r: 18 }], ['ADE', '1', { r: 15 }], ['BDE', '2', { r: 13 }], ['AED', '1', { r: 15, ask: true }]],
        alt: 'Triangle ABC with ticks on AB and AC. D is on AB and E on AC; arrows on DE and BC. Angles at D and E are numbered 1 and 2.' };
      return { key: 'iso-parallel', figSpec: spec, fig: scene(spec), truth: { A: a, B: b, C: b, D1: b, D2: 180 - b, E1: b },
        given: `In $\\triangle ABC$, $AB=AC$, $D$ is on $AB$ and $E$ is on $AC$ with $DE\\parallel BC$, and $\\hat{A}=${deg(a)}$.`,
        goal: `Prove that $\\hat{E}_1=${deg(b)}$.`,
        rows: [
          { s: '$\\hat{B}=\\hat{C}$', r: '∠s opp equal sides', deps: [],
            wrongR: [['sides opp equal ∠s', 'That reason runs the other way: it starts from equal angles and proves equal sides. Here the sides are known (AB = AC) and the angles are wanted.'],
              ['vert opp ∠s', 'Vertically opposite angles need two straight lines crossing at one point. B̂ and Ĉ are at different corners.'],
              ['alt ∠s; DE ∥ BC', 'Alternate angles sit between the parallel lines on opposite sides of a line that crosses both. B̂ and Ĉ are both on BC, so they are not a Z pair.']],
            wrongS: [['$AB=AC$', 'AB = AC is given, so its reason is “given”. “∠s opp equal sides” proves two angles equal, not two sides.'],
              ['$\\hat{A}=\\hat{B}$', 'The equal sides are AB and AC. The angles facing them are Ĉ and B̂, not Â.'],
              ['$\\hat{D}_1=\\hat{E}_1$', 'D̂₁ and Ê₁ are in △ADE, and no sides of △ADE are known to be equal yet.']] },
          { s: `$\\hat{B}=\\tfrac{1}{2}(180^\\circ-${deg(a)})=${deg(b)}$`, r: 'sum of ∠s in △', deps: [0],
            wrongR: [['∠s on a str line', 'No straight line has B̂ beside a known angle. The 180° is the three angles of △ABC.'],
              ['ext ∠ of △', 'No side of △ABC is extended, so there is no exterior angle here.'],
              ['∠s opp equal sides', 'That reason gave B̂ = Ĉ in the row above. The size comes from the angle sum of the triangle.']],
            wrongS: [[`$\\hat{B}=180^\\circ-${deg(a)}=${deg(180 - a)}$`, 'That leaves out Ĉ. All three angles share the 180°, and B̂ = Ĉ, so B̂ is half of what is left after Â.'],
              [`$\\hat{A}=${deg(a)}$`, 'Â is already given. Writing it again does not move the proof on, and its reason would be “given”, not the angle sum.'],
              [`$\\hat{D}_1=${deg(180 - a)}$`, 'D̂₁ is not an angle of △ABC, so the angle sum of △ABC cannot give it.']] },
          { s: `$\\hat{D}_1=${deg(b)}$`, r: 'corresp ∠s; DE ∥ BC', deps: [1],
            wrongR: [['alt ∠s; DE ∥ BC', 'D̂₁ and B̂ are on the same side of AB and each sits above its parallel line: an F shape, so they are corresponding. Alternate angles make a Z.'],
              ['co-int ∠s; DE ∥ BC', 'Co-interior angles lie between the parallel lines and add up to 180°. D̂₁ is above DE, outside the strip between DE and BC.'],
              ['∠s opp equal sides', 'D̂₁ is not opposite a pair of equal sides in any triangle known so far.']],
            wrongS: [[`$\\hat{D}_2=${deg(b)}$`, `D̂₂ and B̂ lie between DE and BC on the same side of AB: they are co-interior, so they add up to 180° and D̂₂ = ${180 - b}°.`],
              [`$\\hat{D}_1=${deg(a)}$`, 'Â is not where a line crosses DE and BC, so parallel lines cannot copy it to D̂₁.'],
              ['$DE=BC$', 'Parallel lines give equal angles, not equal lengths. DE is shorter than BC.']] },
          { s: `$\\hat{E}_1=180^\\circ-${deg(a)}-${deg(b)}=${deg(b)}$`, r: 'sum of ∠s in △', deps: [2],
            wrongR: [['∠s on a str line', 'Ê₁ is inside △ADE. The 180° in this row is the three angles of △ADE, not a straight line.'],
              ['ext ∠ of △', 'Ê₁ is an interior angle of △ADE, not an exterior one.'],
              ['vert opp ∠s', 'No two straight lines cross at E, so there are no vertically opposite angles there.']],
            wrongS: [[`$\\hat{E}_1=${deg(180 - b)}$`, 'The angle sum of △ADE gives 180° − Â − D̂₁, which is ' + b + '°.'],
              ['$\\hat{E}_1=\\hat{D}_2$', 'D̂₂ is outside △ADE, so the angle sum of △ADE says nothing about it.'],
              [`$\\hat{E}_1=${deg(a)}$`, `Nothing makes Ê₁ equal to Â. The angle sum of △ADE gives Ê₁ = 180° − Â − D̂₁ = ${b}°.`]] },
        ],
        extraS: [['$DE=\\tfrac{1}{2} BC$', 'That is the midpoint theorem, and D and E are not given as midpoints.'],
          [`$\\hat{D}_2=${deg(b)}$`, `D̂₂ and B̂ are co-interior (between DE and BC, same side of AB), so they add up to 180°: D̂₂ = ${180 - b}°.`]],
        extraR: [['midpt theorem', 'D and E are not midpoints, so the midpoint theorem does not apply.'],
          ['alt ∠s; DE ∥ BC', 'No pair of angles in this proof makes a Z between DE and BC.']] };
    }

    // 2. A parallelogram with a diagonal (the shape of many Paper 2 riders).
    function parallelogram(o = {}) {
      let a, b, x, AB;
      if (o.a) { a = o.a; b = o.b; x = 180 - a - b; AB = 200 * Math.sin(rad(x)) / Math.sin(rad(a)); }
      else for (;;) {
        b = R(60, 80); a = R(25, 60); x = 180 - a - b;
        AB = 200 * Math.sin(rad(x)) / Math.sin(rad(a));
        // Distinct angles, so no wrong option is accidentally true.
        if (x >= 28 && x !== a && x !== b && a !== b && AB >= 100 && AB <= 210) break;
      }
      const B = { x: 40, y: 200 }, C = { x: 240, y: 200 }, A = { x: B.x + AB * Math.cos(rad(b)), y: B.y - AB * Math.sin(rad(b)) };
      const D = { x: A.x + (C.x - B.x), y: A.y };
      const spec = { P: { A, B, C, D }, segs: ['AB', 'BC', 'CD', 'DA', 'AC'], arrows: [['AB', 1], ['DC', 1], ['AD', 2], ['BC', 2]],
        arcs: [['ABC', `${b}°`, { r: 18 }], ['BAC', `${a}°`, { r: 22 }], ['CAD', '2', { r: 16 }], ['BCA', '1', { r: 16, ask: true }], ['ACD', '2', { r: 22 }], ['CDA', '', { r: 16 }]],
        alt: 'Parallelogram ABCD with diagonal AC. One arrow on AB and DC, two arrows on AD and BC. AC splits the angles at A and C: angle A1 carries its size, A2, C1 and C2 are numbered.' };
      return { key: 'parallelogram', figSpec: spec, fig: scene(spec), truth: { A1: a, A2: x, B: b, C1: x, C2: a, D: b },
        given: `$ABCD$ is a parallelogram with diagonal $AC$. $\\hat{B}=${deg(b)}$ and $\\hat{A}_1=B\\hat{A}C=${deg(a)}$.`,
        goal: `Prove that $\\hat{C}_1=${deg(x)}$.`,
        rows: [
          { s: `$\\hat{D}=${deg(b)}$`, r: 'opp ∠s of ||m', deps: [],
            wrongR: [['opp sides of ||m', 'That reason is about sides (AB = DC), not angles.'],
              ['co-int ∠s; AD ∥ BC', 'B̂ and D̂ are at opposite corners. Co-interior angles share a side between the parallel lines and add up to 180°.'],
              ['alt ∠s; AB ∥ DC', 'B̂ and D̂ are whole corner angles at opposite corners; they do not make a Z between AB and DC.']],
            wrongS: [[`$\\hat{D}=180^\\circ-${deg(b)}$`, 'Opposite angles of a parallelogram are equal, not supplementary. 180° − B̂ is the angle next to B̂.'],
              ['$AB=DC$', 'True, but its reason is “opp sides of ||m”. “Opp ∠s” proves angles.'],
              [`$\\hat{C}_2=${deg(b)}$`, 'Ĉ₂ is only part of the angle at C, and C is next to B, not opposite it. The angle opposite B̂ is D̂.']] },
          { s: `$\\hat{C}_2=${deg(a)}$`, r: 'alt ∠s; AB ∥ DC', deps: [],
            wrongR: [['corresp ∠s; AB ∥ DC', 'Â₁ and Ĉ₂ lie between AB and DC on opposite sides of AC: a Z shape, so they are alternate.'],
              ['alt ∠s; AD ∥ BC', 'Name the right parallel lines. Â₁ and Ĉ₂ are made by AC crossing AB and DC, so the lines are AB ∥ DC.'],
              ['opp ∠s of ||m', 'Â₁ and Ĉ₂ are parts of corner angles, not whole opposite angles of the parallelogram.']],
            wrongS: [[`$\\hat{C}_1=${deg(a)}$`, 'Ĉ₁ pairs with Â₂ across AD ∥ BC, not with Â₁.'],
              [`$\\hat{A}_2=${deg(a)}$`, 'Â₁ and Â₂ are side by side at A. Nothing makes them equal.'],
              [`$\\hat{D}=${deg(a)}$`, 'D̂ is a whole corner angle. Alternate angles pair Â₁ with Ĉ₂.']] },
          { s: `$\\hat{A}_2=180^\\circ-${deg(b)}-${deg(a)}=${deg(x)}$`, r: 'sum of ∠s in △', deps: [0, 1],
            wrongR: [['∠s on a str line', 'There is no straight line at A. Â₂ comes from the three angles of △ACD.'],
              ['ext ∠ of △', 'No side of △ACD is extended, so there is no exterior angle.'],
              ['opp ∠s of ||m', 'That reason gave D̂ in row 1. The 180° here is the angle sum of △ACD.']],
            wrongS: [[`$\\hat{A}_2=180^\\circ-${deg(b)}=${deg(180 - b)}$`, 'That forgets Ĉ₂. The three angles of △ACD are Â₂, Ĉ₂ and D̂.'],
              [`$\\hat{A}_2=${deg(b)}$`, 'Â₂ is not opposite B̂; it is one of three angles in △ACD that add up to 180°.'],
              [`$\\hat{C}_1=180^\\circ-${deg(b)}$`, 'Ĉ₁ is not an angle of △ACD, so this triangle’s angle sum cannot give it.']] },
          { s: `$\\hat{C}_1=${deg(x)}$`, r: 'alt ∠s; AD ∥ BC', deps: [2],
            wrongR: [['alt ∠s; AB ∥ DC', 'Ĉ₁ and Â₂ are made by AC crossing AD and BC, so the reason must name AD ∥ BC.'],
              ['corresp ∠s; AD ∥ BC', 'Ĉ₁ and Â₂ are on opposite sides of AC, between the parallel lines: a Z shape, alternate.'],
              ['vert opp ∠s', 'No two straight lines cross at C.']],
            wrongS: [[`$\\hat{C}_2=${deg(x)}$`, `Ĉ₂ = ${a}° (row 2). The angle across from Â₂ is Ĉ₁.`],
              [`$\\hat{B}=${deg(x)}$`, `B̂ = ${b}° is given.`],
              [`$\\hat{C}_1=${deg(a)}$`, 'Ĉ₁ pairs with Â₂ across AD ∥ BC, not with Â₁.']] },
        ],
        extraS: [['$AC=BD$', 'Equal diagonals belong to a rectangle. A parallelogram’s diagonals bisect each other but need not be equal.'],
          ['$\\hat{A}_1=\\hat{A}_2$', 'Only a rhombus has diagonals that bisect its angles, and ABCD is not given as a rhombus.']],
        extraR: [['diags of ||m', 'No row here is about the diagonals cutting each other in half.'],
          ['∠s opp equal sides', 'No triangle here is known to have two equal sides.']] };
    }

    // 3. Two parallel lines and two lines crossing between them (a bow-tie).
    function bowtie(o = {}) {
      let a, c, e;
      if (o.a) { a = o.a; c = o.c; e = 180 - a - c; }
      else do { a = R(36, 72); c = R(36, 72); e = 180 - a - c; } while (e < 32 || a === c || e === a || e === c || e === 90);
      const E = { x: 160, y: 140 };
      const A = { x: E.x - 100 / Math.tan(rad(a)), y: 40 }, C = { x: E.x + 100 / Math.tan(rad(c)), y: 40 };
      const B = { x: E.x + 70 / Math.tan(rad(a)), y: 210 }, D = { x: E.x - 70 / Math.tan(rad(c)), y: 210 };
      const spec = { P: { A, B, C, D, E }, segs: ['AC', 'DB', 'AB', 'CD'], arrows: [['AC', 1], ['DB', 1]],
        arcs: [['CAE', `${a}°`, { r: 20 }], ['ACE', `${c}°`, { r: 20 }], ['EBD', '', { r: 18 }], ['BDE', '', { r: 18 }], ['AEC', '1', { r: 14, ask: true }], ['DEB', '2', { r: 14 }]],
        alt: 'Arrows on AC and DB. Straight lines AB and CD cross at E; the angles at E are numbered 1 and 2.' };
      return { key: 'bowtie', figSpec: spec, fig: scene(spec), truth: { A: a, C: c, B: a, D: c, E1: e, E2: e },
        given: `$AC\\parallel DB$. The straight lines $AB$ and $CD$ cross at $E$. $\\hat{A}=${deg(a)}$ and $\\hat{C}=${deg(c)}$.`,
        goal: `Prove that $\\hat{E}_1=${deg(e)}$, working through $\\triangle DEB$.`,
        rows: [
          { s: `$\\hat{B}=${deg(a)}$`, r: 'alt ∠s; AC ∥ DB', deps: [],
            wrongR: [['corresp ∠s; AC ∥ DB', 'Â and B̂ are on opposite sides of AB, between the parallel lines: a Z shape, so they are alternate.'],
              ['vert opp ∠s', 'Vertically opposite angles share one vertex. Â and B̂ are at different points.'],
              ['alt ∠s; AB ∥ CD', 'AB and CD cross at E, so they are not parallel. The parallel lines are AC and DB.']],
            wrongS: [[`$\\hat{B}=${deg(c)}$`, 'B̂ pairs with Â (both on the line AB), not with Ĉ.'],
              [`$\\hat{E}_1=${deg(a)}$`, 'Ê₁ is at the crossing point, not where AB meets a parallel line.'],
              [`$\\hat{D}=${deg(a)}$`, 'D̂ pairs with Ĉ along the line CD.']] },
          { s: `$\\hat{D}=${deg(c)}$`, r: 'alt ∠s; AC ∥ DB', deps: [],
            wrongR: [['corresp ∠s; AC ∥ DB', 'Ĉ and D̂ are on opposite sides of CD, between the parallel lines: a Z shape, so they are alternate.'],
              ['vert opp ∠s', 'Ĉ and D̂ are at different points; vertically opposite angles share one vertex.'],
              ['co-int ∠s; AC ∥ DB', 'Co-interior angles are on the same side of the crossing line and add up to 180°. Ĉ and D̂ are on opposite sides and are equal.']],
            wrongS: [[`$\\hat{D}=${deg(a)}$`, 'D̂ pairs with Ĉ along the line CD, not with Â.'],
              [`$\\hat{D}=${deg(180 - c)}$`, 'Alternate angles are equal; they do not add up to 180°.'],
              [`$\\hat{E}_2=${deg(c)}$`, 'Ê₂ is at the crossing point, not where CD meets a parallel line.']] },
          { s: `$\\hat{E}_2=180^\\circ-${deg(a)}-${deg(c)}=${deg(e)}$`, r: 'sum of ∠s in △', deps: [0, 1],
            wrongR: [['vert opp ∠s', 'That reason belongs to the next row. Here Ê₂ is worked out from the other two angles of △DEB.'],
              ['∠s on a str line', 'Ê₂ comes from B̂ and D̂ inside △DEB: the angle sum of a triangle.'],
              ['ext ∠ of △', 'Ê₂ is an interior angle of △DEB, not an exterior one.']],
            wrongS: [[`$\\hat{E}_2=${deg(a + c)}$`, 'B̂ + D̂ would be the exterior angle. The interior angle is 180° minus the other two.'],
              [`$\\hat{E}_2=180^\\circ-${deg(a)}=${deg(180 - a)}$`, 'That leaves out D̂. The three angles of △DEB are B̂, D̂ and Ê₂.'],
              ['$\\hat{E}_1+\\hat{E}_2=180^\\circ$', 'Ê₁ and Ê₂ face each other across E: they are equal, not on one straight line together.']] },
          { s: `$\\hat{E}_1=${deg(e)}$`, r: 'vert opp ∠s', deps: [2],
            wrongR: [['∠s on a str line', 'Ê₁ and Ê₂ face each other across E, so they are vertically opposite and equal. Angles on a straight line sit side by side.'],
              ['alt ∠s; AC ∥ DB', 'Ê₁ and Ê₂ are at the same point, not at two crossings of one line with the parallel lines.'],
              ['∠s round a pt', 'Angles round a point add up to 360°. This row says two angles are equal.']],
            wrongS: [[`$\\hat{E}_1=${deg(180 - e)}$`, 'That is the angle next to Ê₂ on the line CD, not the one facing it.'],
              [`$\\hat{E}_1=${deg(a)}$`, 'Ê₁ faces Ê₂, so it equals Ê₂, not Â.'],
              ['$\\hat{A}=\\hat{E}_1$', 'Â is at A, not at the crossing point E.']] },
        ],
        extraS: [['$AC=DB$', 'Parallel lines do not make AC and DB equal, and nothing in the figure says they are.'],
          ['$AE=EB$', 'E is not given as the midpoint of AB.']],
        extraR: [['∠s opp equal sides', 'No triangle here has two equal sides marked.'],
          ['corresp ∠s; AC ∥ DB', 'No pair of angles in this proof makes an F shape.']] };
    }

    // 4. An isosceles triangle with a side produced (the exterior angle).
    function exterior(o = {}) {
      let ext = o.ext;
      while (!ext || (!o.ext && ext === 120)) ext = R(110, 145);   // 120° makes Â = B̂
      const c = 180 - ext, A = ext - c;
      const B = { x: 50, y: 190 }, C = { x: 210, y: 190 }, D = { x: 300, y: 190 }, Ap = { x: 130, y: 190 - 80 * Math.tan(rad(c)) };
      const spec = { P: { A: Ap, B, C, D }, segs: ['AB', 'AC', 'BD'], ticks: [['AB', 1], ['AC', 1]],
        arcs: [['BAC', '?', { r: 16 }], ['ABC', '', { r: 18 }], ['ACB', '1', { r: 16 }], ['ACD', `${ext}°`, { r: 20 }]],
        alt: 'Triangle ABC with ticks on AB and AC. BC is extended past C to D; the inside angle at C is numbered 1 and the outside angle carries its size.' };
      return { key: 'exterior', figSpec: spec, fig: scene(spec), truth: { A, B: c, C1: c, C2: ext },
        given: `In $\\triangle ABC$, $AB=AC$ and $BC$ is produced to $D$. $\\hat{C}_2=A\\hat{C}D=${deg(ext)}$.`,
        goal: `Prove that $\\hat{A}=${deg(A)}$.`,
        rows: [
          { s: `$\\hat{C}_1=180^\\circ-${deg(ext)}=${deg(c)}$`, r: '∠s on a str line', deps: [],
            wrongR: [['ext ∠ of △', 'Ĉ₂ is the exterior angle, but this row finds Ĉ₁, which sits next to it on the straight line BD.'],
              ['vert opp ∠s', 'No two lines cross at C, so there are no vertically opposite angles.'],
              ['∠s opp equal sides', 'That needs equal sides facing the angles. Ĉ₁ and Ĉ₂ sit side by side on BD.']],
            wrongS: [[`$\\hat{C}_1=${deg(ext)}$`, 'Ĉ₁ and Ĉ₂ are next to each other on a straight line, so they add up to 180°; they are not equal.'],
              [`$\\hat{B}=180^\\circ-${deg(ext)}$`, 'B̂ is not on the straight line at C. The angles on the line at C are Ĉ₁ and Ĉ₂.'],
              [`$\\hat{A}+\\hat{B}=${deg(ext)}$`, 'True, but its reason is “ext ∠ of △”, not angles on a straight line.']] },
          { s: `$\\hat{B}=${deg(c)}$`, r: '∠s opp equal sides', deps: [0],
            wrongR: [['sides opp equal ∠s', 'That reason runs the other way: from equal angles to equal sides. Here AB = AC is known.'],
              ['∠s on a str line', 'B̂ is not on a straight line with Ĉ₁. It equals Ĉ₁ because they face the equal sides AC and AB.'],
              ['ext ∠ of △', 'B̂ is an interior angle of △ABC.']],
            wrongS: [[`$\\hat{A}=${deg(c)}$`, 'The equal sides are AB and AC. The angles facing them are Ĉ₁ and B̂, not Â.'],
              ['$AB=AC$', 'AB = AC is given, so its reason is “given”.'],
              [`$\\hat{B}=${deg(ext)}$`, 'B̂ equals the interior angle Ĉ₁, not the exterior angle Ĉ₂.']] },
          { s: `$\\hat{A}=${deg(ext)}-${deg(c)}=${deg(A)}$`, r: 'ext ∠ of △', deps: [1],
            wrongR: [['∠s on a str line', 'Â is not on the line BD. The exterior angle Ĉ₂ equals Â + B̂, so Â = Ĉ₂ − B̂.'],
              ['∠s opp equal sides', 'Â is the angle between the equal sides, not one of the angles facing them.'],
              ['vert opp ∠s', 'No two lines cross at A.']],
            wrongS: [[`$\\hat{A}=${deg(ext)}+${deg(c)}$`, 'The exterior angle is the sum of the two far inside angles: Ĉ₂ = Â + B̂. So Â = Ĉ₂ − B̂, a subtraction.'],
              [`$\\hat{A}=${deg(c)}$`, 'Â faces BC, which is not one of the equal sides, so Â need not equal B̂.'],
              ['$\\hat{C}_2=\\hat{A}$', 'The exterior angle equals the sum of both far inside angles, not just one of them.']] },
        ],
        extraS: [['$\\hat{B}=\\hat{A}$', 'B̂ faces AC and Â faces BC, and BC is not given equal to AC.'],
          ['$BC=AC$', 'Only AB = AC is given.']],
        extraR: [['sides opp equal ∠s', 'Nothing in this proof starts from equal angles to prove equal sides.'],
          ['midpt theorem', 'No midpoints are marked in this figure.']] };
    }

    const TEMPLATES = { 'iso-parallel': isoParallel, parallelogram, bowtie, exterior };
    const KEYS = Object.keys(TEMPLATES);

    // ---- rendering helpers -------------------------------------------------
    const gap = '<span class="chain-gap">?</span>';
    // A chain as a Statement | Reason table; `blank` rows show a gap, `upto` cuts the chain short.
    function table(rows, o = {}) {
      const n = o.upto != null ? o.upto : rows.length;
      const body = rows.slice(0, n).map((row, i) => {
        const hideS = o.blankS === i || o.blank === i, hideR = o.blankR === i || o.blank === i;
        const cls = o.blank === i || o.blankS === i || o.blankR === i ? ' class="chain-ask"' : '';
        return `<tr${cls}><td data-h="Statement"><span class="chain-n">${i + 1}.</span> ${hideS ? gap : row.s}</td><td data-h="Reason">${hideR ? gap : row.r}</td></tr>`;
      }).join('');
      return `<div class="srwrap chainq"><table class="srt"><thead><tr><th scope="col">Statement</th><th scope="col">Reason</th></tr></thead><tbody>${body}</tbody></table></div>`;
    }
    const steps = t => t.rows.map(row => `${row.s} (${row.r}).`);
    const intro = t => `${t.fig}<p>${t.given}</p><p>${t.goal}</p>`;
    const base = (t, rung, kp) => ({ kp, genRev: REV, ladder: { rung, template: t.key }, steps: steps(t) });

    // 0. Pick the reason for one statement.
    function reasonItem(t, i, kp) {
      const row = t.rows[i];
      const opts = shuffle([{ tex: row.r, ok: true }].concat(row.wrongR.map(([r, why]) => ({ tex: r, ok: false, why: `Row ${i + 1}, ${plain(row.s)}: not “${r}”. ${why}` }))));
      return Object.assign(base(t, 'reason', kp), { type: 'mc', options: opts,
        prompt: intro(t) + table(t.rows, { upto: i + 1, blankR: i }) + `<p><b>Which reason justifies row ${i + 1}?</b></p>`,
        hint: 'Ask what makes this exact statement true in this figure: equal sides, parallel lines, a straight line, or the angles of one triangle. Then pick the reason that names that fact.',
        ans: row.r, ansTex: `\\text{${row.r}}` });
    }
    // 1. Pick the statement a reason justifies.
    function statementItem(t, i, kp) {
      const row = t.rows[i];
      const opts = shuffle([{ tex: row.s, ok: true }].concat(row.wrongS.map(([s, why]) => ({ tex: s, ok: false, why: `Row ${i + 1}: ${plain(s)} does not follow from “${row.r}” here. ${why}` }))));
      return Object.assign(base(t, 'statement', kp), { type: 'mc', options: opts,
        prompt: intro(t) + table(t.rows, { upto: i + 1, blankS: i }) + `<p><b>Row ${i + 1} gives the reason “${row.r}”. Which statement does it justify?</b></p>`,
        hint: 'A reason is a rule with a shape. Find where that shape appears in the figure, then read off what the rule says about it.',
        ans: plain(row.s), ansTex: row.s.replace(/^\$|\$$/g, '') });
    }
    // 2. Fill the missing row of the chain.
    function fillItem(t, i, kp) {
      const row = t.rows[i], wr = pick(row.wrongR), ws = pick(row.wrongS);
      const later = t.rows.find((x, j) => j > i && x.deps.includes(i));
      const opts = [
        { tex: `${row.s} &nbsp;(${row.r})`, ok: true },
        { tex: `${row.s} &nbsp;(${wr[0]})`, ok: false, why: `The statement is right, but row ${i + 1} needs the reason “${row.r}”, not “${wr[0]}”. ${wr[1]}` },
        { tex: `${ws[0]} &nbsp;(${row.r})`, ok: false, why: `Row ${i + 1} needs ${plain(row.s)}. ${ws[1]}` },
        later
          ? { tex: `${later.s} &nbsp;(${later.r})`, ok: false, why: `That row is already in the chain below the gap, and it uses the missing row, so the gap must come before it. The missing row is ${plain(row.s)} (${row.r}).` }
          : (() => { const w2 = row.wrongS.find(x => x !== ws) || ws, r2 = row.wrongR.find(x => x !== wr) || wr; return { tex: `${w2[0]} &nbsp;(${r2[0]})`, ok: false, why: `Neither part fits. ${w2[1]}` }; })(),
      ];
      return Object.assign(base(t, 'fill', kp), { type: 'mc', options: shuffle(opts),
        prompt: intro(t) + table(t.rows, { blank: i }) + `<p><b>Which row fills the gap at row ${i + 1}?</b></p>`,
        hint: 'Look at the rows below the gap: what do they use that nothing above has given yet? The missing row must supply it, with its reason.',
        ans: `${plain(row.s)} (${row.r})`, ansTex: `\\text{${plain(row.s)} (${row.r})}` });
    }
    // Statement and reason lists for the chain builder, shuffled so position gives nothing away.
    function lists(t, extras) {
      const sh = shuffle(t.rows.map((row, i) => ({ text: row.s, row: i }))
        .concat(extras ? extras.s.map(([s, why]) => ({ text: s, why })) : []));
      sh.forEach((e, k) => { e.id = 's' + (k + 1); });
      const sId = i => sh.find(e => e.row === i).id;
      const used = [...new Set(t.rows.map(row => row.r))];
      const rsh = shuffle(used.map(text => ({ text }))
        .concat(extras ? extras.r.filter(([r]) => !used.includes(r)).map(([r, why]) => ({ text: r, why })) : []));
      rsh.forEach((e, k) => { e.id = 'r' + (k + 1); });
      const rId = text => rsh.find(e => e.text === text).id;
      const chain = t.rows.map((row, i) => ({ statement: sId(i), reason: rId(row.r) }));
      const deps = Object.fromEntries(t.rows.map((row, i) => [sId(i), row.deps.map(sId)]));
      // whyNot: a distractor's id → why it is wrong; "statementId|reason text" → why that reason does not fit that row.
      const whyNot = {};
      for (const e of sh.concat(rsh)) if (e.why) whyNot[e.id] = e.why;
      for (const [i, row] of t.rows.entries()) for (const [r, why] of row.wrongR) whyNot[sId(i) + '|' + r] = why;
      return { statements: sh.map(e => ({ id: e.id, text: e.text })), reasons: rsh.map(e => ({ id: e.id, text: e.text })), chain, deps, whyNot };
    }
    // 3. Put the rows in order. Rows come whole (statement with its reason).
    function orderItem(t, kp) {
      const L = lists(t, null);
      const pairs = Object.fromEntries(L.chain.map(c => [c.statement, c.reason]));
      return Object.assign(base(t, 'order', kp), { type: 'geom', paired: true, pairs, anyOrder: true,
        statements: L.statements, reasons: L.reasons, chain: L.chain, deps: L.deps, whyNot: L.whyNot,
        prompt: intro(t) + `<p><b>These are the rows of the proof, out of order. Add them so that every row only uses facts from rows above it.</b></p>`,
        hint: 'Start with a row that needs only the givens. A row that uses an angle found elsewhere must come after the row that finds it.',
        ans: t.rows.map(row => plain(row.s)).join('; '), ansTex: t.rows.map(row => plain(row.s)).join('; ') });
    }
    // 4. Build the chain: pair each statement with its reason, in order, leaving out the distractors.
    function buildItem(t, kp) {
      const L = lists(t, { s: t.extraS, r: t.extraR });
      return Object.assign(base(t, 'build', kp), { type: 'geom', anyOrder: true,
        statements: L.statements, reasons: L.reasons, chain: L.chain, deps: L.deps, whyNot: L.whyNot,
        prompt: intro(t) + `<p><b>Write the proof: add each statement with its reason, in order. Some statements and reasons are not true or not needed here, so leave them out.</b></p>`,
        hint: 'Write what the givens give you first, then what that unlocks. Every row needs the reason that makes it true.',
        ans: t.rows.map(row => plain(row.s)).join('; '), ansTex: t.rows.map(row => plain(row.s)).join('; ') });
    }

    // One item for a rung (0–4). `key` picks a template (tests), `row` a row.
    function item(rung, o = {}) {
      const t = TEMPLATES[o.key || pick(KEYS)]();
      const i = o.row != null ? Math.min(o.row, t.rows.length - 1) : R(0, t.rows.length - 1);
      if (rung === 0) return reasonItem(t, i, rung);
      if (rung === 1) return statementItem(t, i, rung);
      if (rung === 2) return fillItem(t, i, rung);
      if (rung === 3) return orderItem(t, rung);
      return buildItem(t, rung);
    }
    const generate = kp => item(wantKp(RUNGS.length - 1, kp));
    return { TEMPLATES, KEYS, item, generate, table };
  }

  // TeX statement → plain text for feedback sentences ($\hat D_1=70^\circ$ → D̂₁ = 70°).
  function plain(s) {
    return String(s).replace(/\$/g, '').replace(/\\tfrac\{1\}\{2\}/g, '½').replace(/\\hat\s*\{?([A-Z])\}?(?:_\{?(\d)\}?)?/g, (m, p, n) => H(p, n == null ? null : +n))
      .replace(/([A-Z])\\hat\s*\{?([A-Z])\}?([A-Z])/g, (m, a, b, c) => a + H(b) + c)
      .replace(/\^\\circ/g, '°').replace(/\\triangle\s*/g, '△').replace(/\\parallel/g, ' ∥ ').replace(/\\,|\\;/g, ' ')
      .replace(/\\left|\\right/g, '').replace(/[{}]/g, '').replace(/\s*([=+−-])\s*/g, ' $1 ').replace(/ - /g, ' − ').replace(/\s+/g, ' ').trim();
  }

  const ProofChains = { REV, RUNGS, make, plain, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = ProofChains;
  root.ProofChains = ProofChains;
})(typeof globalThis !== 'undefined' ? globalThis : this);
