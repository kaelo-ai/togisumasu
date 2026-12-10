/* Key ideas for every geometry lesson step (TOG-48): the theorem in words, when to use it,
   and what to look for on the diagram. Shown as the "Key idea" box at the top of a step
   (WorkedExample.keyIdea). Keyed by topic and lesson title so it survives reordering.
   Loaded after kp-lessons.js; it only adds `key` to steps that do not have one. */
(function (root) {
  'use strict';
  const KEYS = {
    'euc-revision': {
      'Angles on a line, round a point and vertically opposite': { rule: 'Angles on a straight line add up to 180°, angles round a point add up to 360°, and vertically opposite angles are equal.', use: 'Two lines cross, or several angles share one corner.', look: ['a straight line with angles on one side', 'an X where two lines cross', 'angles filling a full turn'] },
      'Parallel lines: corresponding, alternate and co-interior angles': { rule: 'When a line crosses two parallel lines, corresponding angles are equal, alternate angles are equal and co-interior angles add up to 180°.', use: 'Only when the lines are parallel (arrows, or told ∥). Name the parallel lines in the reason.', look: ['matching arrows', 'an F shape (corresp)', 'a Z shape (alt)', 'a C or U shape (co-int)'] },
      'The angle sum and exterior angle of a triangle': { rule: 'The angles of a triangle add up to 180°. An exterior angle equals the sum of the two interior angles opposite it.', use: 'You know two angles of a triangle, or a side is extended past a corner.', look: ['a triangle with two angles known', 'a side extended past a vertex'] },
      'Isosceles and equilateral triangles': { rule: 'Equal sides face equal angles, and equal angles face equal sides. All three sides equal means every angle is 60°.', use: 'A triangle has two equal sides (ticks, radii, tangents from one point).', look: ['matching ticks', 'two radii from the centre', 'two tangents from one point'] },
    },
    'euc-revision#Congruence conditions': {
      'Congruent triangles: SSS, SAS, AAS and RHS': { rule: 'Two triangles are congruent when SSS, SAS (included angle), AAS or RHS matches. Then every matching side and angle is equal.', use: 'You must prove two lengths or two angles equal and they sit in two triangles that look the same.', look: ['a common side', 'vertically opposite angles', 'right angles with equal hypotenuses'] },
      'Properties of quadrilaterals': { rule: 'A parallelogram has opposite sides parallel and equal, opposite angles equal, and diagonals that bisect each other. Rectangles, rhombi and squares add more.', use: 'The figure is named as a special quadrilateral, or you must prove it is one.', look: ['two pairs of arrows', 'equal ticks on all four sides', 'right angles at the corners'] },
    },
    'euc-revision#The midpoint theorem': {
      'The midpoint theorem and its converse': { rule: 'The line joining the midpoints of two sides of a triangle is parallel to the third side and half as long. A line through one midpoint parallel to a second side bisects the third side.', use: 'Two sides of a triangle have midpoints (ticks), or one midpoint plus a parallel line.', look: ['ticks on two sides of a triangle', 'a line through a midpoint with arrows'] },
    },
    'euc-chords': {
      'The perpendicular from the centre bisects a chord': { rule: 'A line from the centre perpendicular to a chord cuts the chord in half.', use: 'You are told (or see a square) that a line from O meets a chord at 90°.', look: ['the centre O', 'a right-angle square on a chord', 'a radius to the end of the chord: Pythagoras comes next'] },
      'The line from the centre to the midpoint of a chord': { rule: 'A line from the centre to the midpoint of a chord is perpendicular to the chord.', use: 'You are told M is the midpoint of a chord (equal ticks) and the line goes to O.', look: ['equal ticks on the two halves of a chord', 'a line from O to that midpoint'] },
    },
    'euc-cyclic': {
      'The angle at the centre': { rule: 'The angle at the centre is twice the angle at the circumference standing on the same arc. An angle in a semicircle is 90°.', use: 'One angle has its corner at O and another on the circle, and both reach the same two points.', look: ['the centre O', 'two lines from the ends of one arc to O and to the circle', 'a diameter'] },
      'Opposite angles of a cyclic quadrilateral': { rule: 'Opposite angles of a cyclic quadrilateral add up to 180°. An exterior angle equals the interior opposite angle.', use: 'All four corners of a quadrilateral are on one circle.', look: ['four points on the circle joined in order', 'a side extended outside the circle'] },
    },
    'euc-tan-chord': {
      'A tangent is perpendicular to the radius': { rule: 'A tangent is perpendicular to the radius at the point of contact. Two tangents from one outside point are equal.', use: 'A line touches the circle once, and the centre or a second tangent is in the figure.', look: ['a radius to the point of contact (draw the square)', 'two tangents from one point (isosceles triangle)'] },
      'The tan-chord theorem': { rule: 'The angle between a tangent and a chord equals the angle in the alternate segment.', use: 'A chord starts at the point where the tangent touches.', look: ['the point of contact', 'a chord from it', 'an angle on the far side of that chord with arms to both ends'] },
    },
    'euc-similar': {
      'AAA similarity': { rule: 'If two triangles have the same three angles they are similar (|||). Write them so equal angles are in the same position.', use: 'You need a ratio of sides, or the triangles share an angle and have parallel sides.', look: ['a common angle', 'parallel lines (corresp or alt ∠s)', 'equal-angle arcs'] },
      'Corresponding sides of similar triangles': { rule: 'In similar triangles matching sides are in the same ratio.', use: 'The triangles are similar and you need a missing length.', look: ['the similarity statement: same letter order', 'one complete pair of matching sides for the scale factor'] },
    },
    'euc-circle-riders': {
      'A rider step with the angle at the centre': { rule: 'A rider is a short chain of theorems you already know. Each line is a statement with its reason.', use: 'A new diagram asks for an angle that no single theorem gives.', look: ['two radii (isosceles)', 'a diameter (90°)', 'the centre and an arc (double)'] },
      'A cyclic-quadrilateral rider': { rule: 'Use a cyclic quad only once you know it is cyclic. To prove one is cyclic, show opposite angles add up to 180° or an exterior angle equals the interior opposite angle.', use: 'Four points are on a circle, or you are asked to prove they are.', look: ['opposite angles', 'an extended side', 'equal chords giving an isosceles triangle'] },
    },
    'euc-mixed': {
      'Tan-chord with the angle at the centre': { rule: 'A tangent gives two tools: 90° to the radius, and the tan-chord angle, which is half the angle at the centre on the same chord.', use: 'A tangent and the centre are in the same figure.', look: ['the point of contact', 'a radius to it', 'a chord from it'] },
      'Midpoint theorem in a mixed rider': { rule: 'Midpoints of two sides of a triangle: the join is parallel to the third side and half as long. Midpoint of a chord joined to O: perpendicular.', use: 'A circle figure has midpoints on its chords.', look: ['ticks on two sides of one triangle', 'a line from O to a chord’s midpoint'] },
      'Prove a prescribed theorem': { rule: 'Each prescribed theorem has one construction. Draw it, then the proof is a short chain of earlier facts.', use: 'The question says “prove the theorem that …”.', look: ['the construction line (radius, diameter or parallel line)', 'the triangles it creates'] },
    },
    'euc-similar-riders': {
      'Prove an identity from two similar pairs': { rule: 'To prove a product like AB² = AD·AC, turn it into a ratio and find the two similar triangles whose sides give it.', use: 'The identity has a product of lengths on each side.', look: ['the letters in the identity: they name the triangles', 'a common angle and a tan-chord or semicircle angle'] },
    },
    'inclination': {
      'The angle between two lines': { rule: 'The inclination θ of a line has tan θ = m. The angle between two lines is the difference of their inclinations (an exterior angle of the triangle they make with the x-axis).', use: 'You need the angle where two lines cross, given their gradients or points.', look: ['the triangle the lines make with the x-axis', 'a negative gradient: θ is obtuse, θ = 180° + tan⁻¹ m'] },
    },
    'midpoint-distance': {
      'Area of a triangle or parallelogram from coordinates': { rule: 'Area of a triangle = ½ × base × perpendicular height. On a grid, choose a base you can measure and find the height with the distance formula or a perpendicular line.', use: 'The vertices are given as coordinates and you need an area.', look: ['a side that is horizontal or vertical', 'a perpendicular from the third vertex'] },
    },
  };
  function attach(K) {
    const L = K && K.LESSONS;
    if (!L) return 0;
    let n = 0;
    for (const [k, byTitle] of Object.entries(KEYS)) {
      const id = k.split('#')[0];
      for (const lesson of L[id] || []) for (const S of lesson.steps || []) {
        const key = byTitle[lesson.title] || byTitle[S.title];
        if (key && !S.key) { S.key = key; n++; }
      }
    }
    return n;
  }
  const n = attach(root.KpLessons || (typeof require === 'function' ? require('./kp-lessons.js') : null));
  const GeoKeyIdeas = { KEYS, attach, attached: n };
  if (typeof module !== 'undefined' && module.exports) module.exports = GeoKeyIdeas;
  root.GeoKeyIdeas = GeoKeyIdeas;
})(typeof globalThis !== 'undefined' ? globalThis : this);
