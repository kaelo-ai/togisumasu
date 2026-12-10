// Diagram marks for NSC Euclidean figures (TOG-48): the givens a learner must be
// able to see. Parallel arrows, equal-length ticks, right-angle squares, given
// angle sizes and lengths, and the numbered angles (Q̂1, Q̂2 …) the questions and
// memos refer to. Two sources:
//   1. the figure's own spec.facts / spec.angles / spec.right_angles (typed, given:true);
//   2. data/nsc/figure-marks.json, read off the printed paper: which two rays make
//      each numbered angle, plus any given the spec does not type cleanly.
// Marks never move a point: they are drawn on the solved layout, so the spec (and
// its cached layout hash) is untouched.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const STORE = path.join(__dirname, 'data', 'nsc', 'figure-marks.json');
let OVERLAY = null;
function overlay() {
  if (OVERLAY) return OVERLAY;
  try { OVERLAY = JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch { OVERLAY = {}; }
  return OVERLAY;
}

const letters = s => (String(s || '').match(/[A-Z]/g) || []);
const ends = s => { const l = letters(s); return l.length >= 2 ? [l[0], l[l.length - 1]] : null; };
// "136^{\\circ}", "70°", "4x+100°" → plain text for an SVG label.
function plainSize(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number') return `${v}°`;
  return String(v).replace(/\$/g, '').replace(/\^\{?\\circ\}?/g, '°').replace(/\\theta/g, 'θ').replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2').replace(/\{,\}/g, ',').replace(/\\[a-z]+/g, '').replace(/[{}]/g, '').trim();
}
// "Q_1", "Q1", "Q̂₁" → { at: 'Q', n: '1' }; "PST" → three letters.
function angleName(name) {
  const s = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[₀-₉]/g, d => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)));
  const m = s.match(/^\s*([A-Z])\s*_?\{?\s*(\d)\}?\s*$/);
  if (m) return { at: m[1], n: m[2] };
  const l = letters(s);
  if (l.length === 3 && /^[A-Z\s]+$/.test(s.replace(/[^A-Z\s]/g, ''))) return { rays: l };
  if (l.length === 1 && /^\s*[A-Z]\s*$/.test(s)) return { at: l[0] };
  return null;
}

// Collect the marks for one figure. Returns plain data so tests can read it.
function collect(figure) {
  const spec = figure.spec || {};
  const extra = overlay()[figure.id] || {};
  const out = { parallel: [], equal: [], right: [], angles: [], lengths: [] };
  const pairKey = (a, b) => [a, b].sort().join('');
  const seenPar = new Set();
  const addPar = pair => { const k = pair.map(s => pairKey(...s)).sort().join('|'); if (seenPar.has(k)) return; seenPar.add(k); out.parallel.push(pair); };
  const quad = vs => { if (vs.length !== 4) return; const [a, b, c, d] = vs; addPar([[a, b], [d, c]]); addPar([[b, c], [a, d]]); };
  if (!extra.noAuto) {
    for (const f of spec.facts || []) {
      if (!f || typeof f !== 'object' || f.given === false) continue;
      const t = String(f.type || '');
      if (t === 'parallel' && Array.isArray(f.lines) && f.lines.length === 2) { const a = ends(f.lines[0]), b = ends(f.lines[1]); if (a && b) addPar([a, b]); }
      if (/^(parallelogram|rhombus|rectangle|square)$/.test(t)) {
        const vs = f.vertices || f.points || letters(f.figure || f.name || f.of);
        quad(vs);
        if (t === 'rhombus' || t === 'square') out.equal.push(vs.map((v, i) => [v, vs[(i + 1) % 4]]));
        if (t === 'rectangle' || t === 'square') for (let i = 0; i < 4; i++) out.right.push([vs[(i + 3) % 4], vs[i], vs[(i + 1) % 4]]);
      }
      if (/^(equal_lengths|equal_segments|equal_marks)$/.test(t) && Array.isArray(f.segments)) out.equal.push(f.segments.map(s => (Array.isArray(s) ? s : ends(s))).filter(Boolean));
      if (t === 'isosceles' && Array.isArray(f.equal_sides)) out.equal.push(f.equal_sides.map(ends).filter(Boolean));
      if (t === 'midpoint' && f.point && f.of) { const e = ends(f.of); if (e) out.equal.push([[e[0], f.point], [f.point, e[1]]]); }
      if (t === 'perpendicular' && Array.isArray(f.lines)) out.right.push({ lines: f.lines.map(ends) });
      if (t === 'perpendicular' && f.of && f.to) out.right.push({ lines: [ends(f.of), ends(f.to)], at: f.at });
      if (t === 'length' && (f.of || f.segment)) { const e = ends(f.of || f.segment); const v = plainSize(f.value != null ? f.value : f.size); if (e && v) out.lengths.push([e, v]); }
      if (t === 'angle' || t === 'given_size') {
        const nm = angleName(f.name || f.angle);
        const size = plainSize(f.size != null ? f.size : f.size_deg != null ? f.size_deg : f.label);
        if (nm) out.angles.push(Object.assign({}, nm, { size }));
      }
    }
    for (const a of spec.angles || []) {
      if (!a || a.given === false) continue;
      const pts = Array.isArray(a.points) && a.points.length === 3 ? a.points : null;
      const size = plainSize(a.size != null ? a.size : (pts ? '' : a.label));
      if (pts) out.angles.push({ rays: pts, size });
      else if (Array.isArray(a.between) && a.at && a.between.every(s => letters(s).length >= 2 && !/horizontal|plane/i.test(s))) {
        const other = s => letters(s).find(c => c !== a.at);
        out.angles.push({ rays: [other(a.between[0]), a.at, other(a.between[1])], size: plainSize(a.label) });
      } else if (a.name) { const nm = angleName(a.name); if (nm && nm.rays) out.angles.push({ rays: nm.rays, size: plainSize(a.label) }); }
    }
    for (const r of spec.right_angles || []) {
      if (!r || !r.at || !Array.isArray(r.between) || r.between.some(s => /plane|horizontal/i.test(s))) continue;
      out.right.push({ lines: r.between.map(ends), at: r.at });
    }
  }
  for (const p of extra.parallel || []) addPar(p.map(s => (Array.isArray(s) ? s : ends(s))));
  for (const e of extra.equal || []) out.equal.push(e.map(s => (Array.isArray(s) ? s : ends(s))));
  for (const r of extra.right || []) out.right.push(Array.isArray(r) ? r : r);
  for (const l of extra.lengths || []) out.lengths.push([ends(l[0]), l[1]]);
  // Numbered angles: the overlay says which rays make each one. A typed size for
  // the same name (Q_1 = 100°) is attached to it.
  const sized = new Map(out.angles.filter(a => a.n).map(a => [a.at + a.n, a.size]));
  const plainNames = new Map(out.angles.filter(a => a.at && !a.n && !a.rays).map(a => [a.at, a.size]));
  out.angles = out.angles.filter(a => a.rays);
  for (const [name, def] of Object.entries(extra.angles || {})) {
    const nm = angleName(name) || {};
    const rays = Array.isArray(def) ? def : def.rays;
    const size = (!Array.isArray(def) && def.size) || (nm.n ? sized.get(nm.at + nm.n) : plainNames.get(nm.at)) || '';
    // The same angle typed as a fact (PŜT = 136°) and numbered here (Ŝ2): one arc, both labels.
    const same = out.angles.find(a => a.rays[1] === rays[1] && new Set([a.rays[0], a.rays[2]]).has(rays[0]) && new Set([a.rays[0], a.rays[2]]).has(rays[2]));
    if (same) { same.n = same.n || nm.n || ''; same.size = same.size || plainSize(size); continue; }
    out.angles.push({ rays, n: nm.n || '', size: plainSize(size) });
  }
  // Single-letter angles with a size (T̂ = 78°) need their rays from the overlay too.
  return out;
}

// ---- drawing ----
const f1 = v => v.toFixed(1);
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const unit = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
function arrows(p, q, n, dir) {
  // 40% of the way along, so the arrows clear a point at the midpoint.
  const m = { x: p.x + (q.x - p.x) * 0.4, y: p.y + (q.y - p.y) * 0.4 };
  const u = dir || unit(sub(q, p)), nr = { x: -u.y, y: u.x };
  let s = '';
  for (let i = 0; i < n; i++) {
    const tip = { x: m.x + u.x * (i * 6 + 3), y: m.y + u.y * (i * 6 + 3) }, back = { x: tip.x - u.x * 6, y: tip.y - u.y * 6 };
    s += `<polyline class="fig-mk" points="${f1(back.x + nr.x * 4)},${f1(back.y + nr.y * 4)} ${f1(tip.x)},${f1(tip.y)} ${f1(back.x - nr.x * 4)},${f1(back.y - nr.y * 4)}" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  }
  return s;
}
function ticks(p, q, n) {
  const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, u = unit(sub(q, p)), nr = { x: -u.y, y: u.x };
  let s = '';
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * 4, c = { x: m.x + u.x * o, y: m.y + u.y * o };
    s += `<line x1="${f1(c.x - nr.x * 5)}" y1="${f1(c.y - nr.y * 5)}" x2="${f1(c.x + nr.x * 5)}" y2="${f1(c.y + nr.y * 5)}" stroke="currentColor" stroke-width="1.3"/>`;
  }
  return s;
}
function square(v, p, q, s = 8) {
  const a = unit(sub(p, v)), b = unit(sub(q, v));
  const P1 = { x: v.x + a.x * s, y: v.y + a.y * s }, P2 = { x: P1.x + b.x * s, y: P1.y + b.y * s }, P3 = { x: v.x + b.x * s, y: v.y + b.y * s };
  return `<polyline points="${f1(P1.x)},${f1(P1.y)} ${f1(P2.x)},${f1(P2.y)} ${f1(P3.x)},${f1(P3.y)}" fill="none" stroke="currentColor" stroke-width="1.2"/>`;
}
function lineMeet(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c), den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den;
  return { x: a.x + r.x * t, y: a.y + r.y * t };
}
// The smaller angle at v from ray v→p to ray v→q, as screen angles (radians, y down).
function span(v, p, q) {
  let a1 = Math.atan2(p.y - v.y, p.x - v.x), a2 = Math.atan2(q.y - v.y, q.x - v.x);
  let d = a2 - a1;
  while (d <= -Math.PI) d += 2 * Math.PI;
  while (d > Math.PI) d -= 2 * Math.PI;
  return { a1, d, mid: a1 + d / 2 };
}

// Draw the marks on solved positions. find(label) → {x,y} | null.
// Returns { body, boxes } (label boxes so point names can keep clear).
function draw(figure, find, textBox) {
  const m = collect(figure);
  let body = '';
  const boxes = [];
  const label = (x, y, t, size, cls) => {
    boxes.push(textBox(x, y, t, size, 'middle', 'middle'));
    return `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" text-anchor="middle" dominant-baseline="middle"${cls ? ` class="${cls}"` : ''}>${String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  };
  m.parallel.forEach((pair, i) => {
    const segs = pair.map(([a, b]) => [find(a), find(b)]);
    if (segs.some(([p, q]) => !p || !q)) return;
    const u0 = unit(sub(segs[0][1], segs[0][0]));
    for (const [p, q] of segs) {
      let u = unit(sub(q, p));
      if (u.x * u0.x + u.y * u0.y < 0) u = { x: -u.x, y: -u.y };
      body += arrows(p, q, i + 1, u);
    }
  });
  m.equal.forEach((group, i) => {
    for (const [a, b] of group) { const p = find(a), q = find(b); if (p && q) body += ticks(p, q, i + 1); }
  });
  for (const r of m.right) {
    if (Array.isArray(r)) { const [a, v, b] = r.map(find); if (a && v && b) body += square(v, a, b); continue; }
    const [l1, l2] = r.lines || [];
    if (!l1 || !l2) continue;
    const A = find(l1[0]), B = find(l1[1]), C = find(l2[0]), D = find(l2[1]);
    if (!A || !B || !C || !D) continue;
    const shared = l1.find(x => l2.includes(x));
    const V = (r.at && find(r.at)) || (shared && find(shared)) || lineMeet(A, B, C, D);
    if (!V) continue;
    const far = (P, Q) => (Math.hypot(P.x - V.x, P.y - V.y) > Math.hypot(Q.x - V.x, Q.y - V.y) ? P : Q);
    body += square(V, far(A, B), far(C, D));
  }
  for (const [e, v] of m.lengths) {
    const p = find(e[0]), q = find(e[1]);
    if (!p || !q) continue;
    const mm = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, u = unit(sub(q, p));
    let nr = { x: -u.y, y: u.x };
    if (nr.y > 0.2 || (Math.abs(nr.y) <= 0.2 && nr.x < 0)) nr = { x: -nr.x, y: -nr.y };
    body += label(mm.x + nr.x * 11, mm.y + nr.y * 11, v, 11);
  }
  for (const a of m.angles) {
    if (!a.rays || a.rays.length !== 3) continue;
    const [P, V, Q] = a.rays.map(find);
    if (!P || !V || !Q) continue;
    const s = span(V, P, Q);
    if (a.size) {
      const r = 15, s1 = { x: V.x + r * Math.cos(s.a1), y: V.y + r * Math.sin(s.a1) }, s2 = { x: V.x + r * Math.cos(s.a1 + s.d), y: V.y + r * Math.sin(s.a1 + s.d) };
      body += `<path d="M${f1(s1.x)},${f1(s1.y)} A${r},${r} 0 0 ${s.d > 0 ? 1 : 0} ${f1(s2.x)},${f1(s2.y)}" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
    }
    // The number sits close in the corner; a size sits just past the arc.
    const half = Math.abs(s.d) / 2, rn = Math.max(9, Math.min(22, 6 / Math.sin(Math.max(half, 0.12))));
    if (a.n) body += label(V.x + rn * Math.cos(s.mid), V.y + rn * Math.sin(s.mid), a.n, 9, 'fig-num');
    if (a.size) {
      const rs = Math.max(27, rn + 14);
      body += label(V.x + rs * Math.cos(s.mid), V.y + rs * Math.sin(s.mid), a.size, 10.5);
    }
  }
  return { body, boxes, marks: m };
}

// A figure traced from the printed paper: points in crop pixels (y down), circles
// through named points (fitted) or by centre + point, segments by name. Returns the
// same { model, g } shape as euclid.layout so diagrams.js draws it the same way.
function fitCircle(ps) {
  // Least squares (Kåsa): x² + y² + Dx + Ey + F = 0.
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0; const n = ps.length;
  for (const p of ps) { const z = p.x * p.x + p.y * p.y; sx += p.x; sy += p.y; sxx += p.x * p.x; syy += p.y * p.y; sxy += p.x * p.y; sxz += p.x * z; syz += p.y * z; sz += z; }
  const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], b = [-sxz, -syz, -sz];
  const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d0 = det(M);
  const col = (k) => M.map((r, i) => r.map((v, j) => (j === k ? b[i] : v)));
  const D = det(col(0)) / d0, E = det(col(1)) / d0, F = det(col(2)) / d0;
  const cx = -D / 2, cy = -E / 2;
  return { cx, cy, r: Math.sqrt(Math.max(cx * cx + cy * cy - F, 0)) };
}
function traced(id) {
  const t = overlay()[id];
  if (!t || !t.points) return null;
  const labels = Object.keys(t.points);
  const P = labels.map(k => ({ x: t.points[k][0], y: -t.points[k][1] }));     // y up, like euclid
  const at = k => P[labels.indexOf(k)];
  const circles = (t.circles || []).map(c => {
    if (c.centre && c.through) { const o = at(c.centre), q = at(Array.isArray(c.through) ? c.through[0] : c.through); return { cx: o.x, cy: o.y, r: Math.hypot(q.x - o.x, q.y - o.y), drawn: true }; }
    if (c.cx != null) return { cx: c.cx, cy: -c.cy, r: c.r, drawn: true };
    return Object.assign(fitCircle(c.through.map(at)), { drawn: true });
  });
  // `hide`: unnamed helper points (a line's far end, a produced side). They place
  // segments and angles but get no dot and no name.
  const model = { labels, circles, segmentsDrawn: [], ghost: new Set(t.hide || []) };
  const g = { X: i => P[i].x, Y: i => P[i].y, cx: c => c.cx, cy: c => c.cy, rad: c => c.r };
  const segments = (t.segments || []).map(s => { const l = letters(s); return { from: l[0], to: l[l.length - 1] }; });
  return { model, g, segments };
}

module.exports = { collect, draw, traced, fitCircle, angleName, plainSize, overlay, STORE };
