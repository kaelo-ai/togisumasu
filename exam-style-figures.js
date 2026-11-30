// Our own line-art for exam-style diagrams (not traced from any book or app).
// A figure spec uses maths coordinates (y up):
//   points {A:[x,y]}, segs [['A','B']], dashed [['A','B']], circles [{c:'O'|[x,y], r}],
//   equal [[['A','B'], n]] tick marks, parallel [[['D','E'], n]] arrowheads,
//   angles [{v,a,b,label,n}], right [{v,a,b}], labels {A:'ne'} offsets, axes true.
'use strict';

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const OFF = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0], ne: [0.75, 0.75], nw: [-0.75, 0.75], se: [0.75, -0.75], sw: [-0.75, -0.75] };

function render(spec) {
  if (!spec || !spec.points) return '';
  const P = {};
  for (const [k, v] of Object.entries(spec.points)) P[k] = v;
  const pt = v => (typeof v === 'string' ? P[v] : v);
  const xs = Object.values(P).map(p => p[0]), ys = Object.values(P).map(p => p[1]);
  for (const c of spec.circles || []) { const o = pt(c.c); xs.push(o[0] - c.r, o[0] + c.r); ys.push(o[1] - c.r, o[1] + c.r); }
  const pad = 1.1;
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
  const W = 360, scale = W / (maxX - minX), H = Math.round((maxY - minY) * scale);
  const X = x => +((x - minX) * scale).toFixed(1), Y = y => +((maxY - y) * scale).toFixed(1);
  const parts = [];
  const line = (a, b, cls) => parts.push(`<line class="${cls || 'ln'}" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}"/>`);
  if (spec.axes) {
    line([minX + 0.3, 0], [maxX - 0.3, 0], 'ax'); line([0, minY + 0.3], [0, maxY - 0.3], 'ax');
    parts.push(`<text class="axl" x="${X(maxX - 0.5)}" y="${Y(0) - 6}">x</text><text class="axl" x="${X(0) + 6}" y="${Y(maxY - 0.5)}">y</text>`);
  }
  for (const c of spec.circles || []) { const o = pt(c.c); parts.push(`<circle class="ln" cx="${X(o[0])}" cy="${Y(o[1])}" r="${(c.r * scale).toFixed(1)}"/>`); }
  for (const [a, b] of spec.segs || []) line(pt(a), pt(b));
  for (const [a, b] of spec.dashed || []) line(pt(a), pt(b), 'ln dash');
  const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
  for (const [[a, b], n] of spec.equal || []) {
    const A = pt(a), B = pt(b), u = unit(A, B), nx = -u[1], ny = u[0];
    for (let i = 0; i < (n || 1); i++) {
      const t = 0.5 + (i - ((n || 1) - 1) / 2) * 0.06;
      const m = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      line([m[0] + nx * 0.22, m[1] + ny * 0.22], [m[0] - nx * 0.22, m[1] - ny * 0.22], 'tk');
    }
  }
  for (const [[a, b], n] of spec.parallel || []) {
    const A = pt(a), B = pt(b), u = unit(A, B), nx = -u[1], ny = u[0];
    for (let i = 0; i < (n || 1); i++) {
      const t = 0.5 + i * 0.07;
      const m = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      const back = [m[0] - u[0] * 0.3, m[1] - u[1] * 0.3];
      parts.push(`<polyline class="tk" points="${X(back[0] + nx * 0.2)},${Y(back[1] + ny * 0.2)} ${X(m[0])},${Y(m[1])} ${X(back[0] - nx * 0.2)},${Y(back[1] - ny * 0.2)}"/>`);
    }
  }
  for (const ang of spec.angles || []) {
    const V = pt(ang.v), A = pt(ang.a), B = pt(ang.b);
    const ua = unit(V, A), ub = unit(V, B), r = ang.r || 0.7;
    const cross = ua[0] * ub[1] - ua[1] * ub[0];
    const p1 = [V[0] + ua[0] * r, V[1] + ua[1] * r], p2 = [V[0] + ub[0] * r, V[1] + ub[1] * r];
    parts.push(`<path class="arc" d="M${X(p1[0])},${Y(p1[1])} A${(r * scale).toFixed(1)},${(r * scale).toFixed(1)} 0 0 ${cross > 0 ? 0 : 1} ${X(p2[0])},${Y(p2[1])}"/>`);
    if (ang.label) {
      const mx = ua[0] + ub[0], my = ua[1] + ub[1], L = Math.hypot(mx, my) || 1, rr = r + 0.45;
      parts.push(`<text class="al" x="${X(V[0] + mx / L * rr)}" y="${Y(V[1] + my / L * rr) + 4}" text-anchor="middle">${esc(ang.label)}</text>`);
    }
  }
  for (const rt of spec.right || []) {
    const V = pt(rt.v), ua = unit(V, pt(rt.a)), ub = unit(V, pt(rt.b)), s = 0.35;
    const p1 = [V[0] + ua[0] * s, V[1] + ua[1] * s], p3 = [V[0] + ub[0] * s, V[1] + ub[1] * s], p2 = [p1[0] + ub[0] * s, p1[1] + ub[1] * s];
    parts.push(`<polyline class="tk" points="${X(p1[0])},${Y(p1[1])} ${X(p2[0])},${Y(p2[1])} ${X(p3[0])},${Y(p3[1])}"/>`);
  }
  for (const [k, p] of Object.entries(P)) {
    if (spec.hide && spec.hide.includes(k)) continue;
    parts.push(`<circle class="dot" cx="${X(p[0])}" cy="${Y(p[1])}" r="2.6"/>`);
    const o = OFF[(spec.labels || {})[k] || 'ne'] || OFF.ne;
    parts.push(`<text class="pl" x="${X(p[0] + o[0] * 0.5)}" y="${Y(p[1] + o[1] * 0.5) + 5}" text-anchor="middle">${esc(k)}</text>`);
  }
  for (const t of spec.texts || []) parts.push(`<text class="al" x="${X(t.at[0])}" y="${Y(t.at[1])}" text-anchor="middle">${esc(t.t)}</text>`);
  const title = spec.caption ? `<title>${esc(spec.caption)}</title>` : '';
  return `<svg class="xsfig" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.caption || 'Diagram')}">${title}${parts.join('')}</svg>`;
}

module.exports = { render };
