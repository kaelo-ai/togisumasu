/* Deterministic, computed generators for Grade 12 CAPS topics that had no
   generator. Methods follow CAPS and Siyavula Grade 10–12 Mathematics (CC BY).
   Answers are calculated in code. Geometry diagrams are drawn here; proofs
   use statement+reason chains. Loaded after core.js in the browser. */
(function (root) {
  'use strict';

  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const Rnz = (a, b) => { let v; do v = R(a, b); while (v === 0); return v; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const wantKp = (n, kp) => kp == null || !(kp >= 0) ? R(0, n) : Math.max(0, Math.min(n, kp | 0));
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
  function frac(n, d = 1) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    n /= g; d /= g;
    return { n, d, v: n / d, tex: d === 1 ? `${n}` : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`, txt: d === 1 ? `${n}` : `${n}/${d}` };
  }
  function poly(cs, v = 'x') {
    const deg = cs.length - 1; let s = '';
    cs.forEach((c, i) => {
      if (c === 0) return;
      const p = deg - i, ac = Math.abs(c);
      const t = p === 0 ? `${ac}` : `${ac === 1 ? '' : ac}${v}${p > 1 ? '^{' + p + '}' : ''}`;
      s += s === '' ? (c < 0 ? '-' : '') + t : (c < 0 ? ' - ' : ' + ') + t;
    });
    return s || '0';
  }
  const r2 = x => Math.round(x * 100) / 100;
  const dec = x => String(Number(Number(x).toFixed(6)));
  const money = x => 'R\\,' + r2(x).toFixed(2);
  const sg = n => n < 0 ? ` - ${-n}` : ` + ${n}`;

  function svg(w, h, body, caption) {
    const cap = caption ? `<figcaption>${caption}</figcaption>` : '';
    return `<figure class="qfig"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${Math.min(w, 420)}" role="img"${caption ? ` aria-label="${String(caption).replace(/"/g, '')}"` : ''}>${body}</svg>${cap}</figure>`;
  }
  const N = (x, y, t, dy = -8) => `<text x="${x}" y="${y + dy}" font-size="13" text-anchor="middle" fill="currentColor">${t}</text>`;
  const L = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
  const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
  const P = (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" fill="currentColor"/>`;
  function pt(cx, cy, r, deg) {
    const t = deg * Math.PI / 180;
    return { x: cx + r * Math.cos(t), y: cy - r * Math.sin(t) };
  }
  const xy = (p, q) => L(p.x, p.y, q.x, q.y) + P(p.x, p.y) + P(q.x, q.y);

  // ---- Marked geometry figures (ticks for equal sides, arcs for angles,
  // arrows for parallel lines, a square for 90°). Points are {x, y} in SVG units.
  const GF = (() => {
    const f1 = n => Math.round(n * 10) / 10;
    const sub = (p, q) => ({ x: p.x - q.x, y: p.y - q.y });
    const len = v => Math.hypot(v.x, v.y) || 1;
    const unit = v => { const l = len(v); return { x: v.x / l, y: v.y / l }; };
    const at = (p, u, d) => ({ x: p.x + u.x * d, y: p.y + u.y * d });
    const ang = (v, p) => Math.atan2(-(p.y - v.y), p.x - v.x);
    const ln = (p, q, extra = '') => `<line x1="${f1(p.x)}" y1="${f1(p.y)}" x2="${f1(q.x)}" y2="${f1(q.y)}" stroke="currentColor" stroke-width="1.5"${extra}/>`;
    const seg = (p, q) => ln(p, q);
    const dashed = (p, q) => ln(p, q, ' stroke-dasharray="4 3"');
    const dot = p => `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="2.3" fill="currentColor"/>`;
    const text = (x, y, t, size = 13, extra = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" text-anchor="middle" dominant-baseline="middle" fill="currentColor"${extra}>${t}</text>`;
    // Label a point, pushed away from `away` (usually the figure's centre).
    function label(p, t, away, d = 13) {
      const u = away ? unit(sub(p, away)) : { x: 0, y: -1 };
      return text(p.x + u.x * d, p.y + u.y * d, t, 15, ' font-style="italic"');
    }
    function ticks(p, q, n = 1) {
      const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, u = unit(sub(q, p)), nr = { x: -u.y, y: u.x };
      let s = '';
      for (let i = 0; i < n; i++) {
        const c = at(m, u, (i - (n - 1) / 2) * 4);
        s += ln(at(c, nr, -5), at(c, nr, 5));
      }
      return s;
    }
    function arrows(p, q, n = 1) {
      const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, u = unit(sub(q, p)), nr = { x: -u.y, y: u.x };
      let s = '';
      for (let i = 0; i < n; i++) {
        const tip = at(m, u, i * 6);
        const back = at(tip, u, -6);
        s += `<polyline points="${f1(at(back, nr, 4).x)},${f1(at(back, nr, 4).y)} ${f1(tip.x)},${f1(tip.y)} ${f1(at(back, nr, -4).x)},${f1(at(back, nr, -4).y)}" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
      }
      return s;
    }
    // The stroke of an angle arc at v between rays v->p and v->q, plus the
    // numbers the label placer needs: the bisector direction `mid` and the
    // radius of the outermost arc stroke `rOut`.
    function arcParts(v, p, q, opts = {}) {
      const r = opts.r || 18, n = opts.n || 1;
      const a1 = ang(v, p);
      let d = ang(v, q) - a1;
      while (d <= -Math.PI) d += 2 * Math.PI;
      while (d > Math.PI) d -= 2 * Math.PI;
      let stroke = '';
      for (let i = 0; i < n; i++) {
        const rr = r + i * 4;
        const s1 = { x: v.x + rr * Math.cos(a1), y: v.y - rr * Math.sin(a1) };
        const s2 = { x: v.x + rr * Math.cos(a1 + d), y: v.y - rr * Math.sin(a1 + d) };
        stroke += `<path${opts.ask ? ' class="fig-ask"' : ''} d="M${f1(s1.x)},${f1(s1.y)} A${rr},${rr} 0 0 ${d > 0 ? 0 : 1} ${f1(s2.x)},${f1(s2.y)}" fill="none" stroke="currentColor" stroke-width="${opts.ask ? 2 : 1.2}"/>`;
      }
      return { stroke, mid: a1 + d / 2, span: Math.abs(d), rOut: r + (n - 1) * 4 };
    }
    // Arc for the angle at v between rays v->p and v->q, with an optional label.
    // opts.lr is how far the label sits beyond the outermost stroke; scene()
    // passes opts.at, the spot it solved so the label clears the arc, the lines
    // and the other labels.
    function arc(v, p, q, t, opts = {}) {
      const a = arcParts(v, p, q, opts);
      let s = a.stroke;
      // The angle asked for is drawn in the accent, so the eye finds the goal first.
      const extra = opts.ask ? ' class="fig-ask" font-weight="700"' : '';
      if (t && opts.at) s += text(opts.at.x, opts.at.y, t, 12.5, extra);
      else if (t) {
        const lr = a.rOut + (opts.lr || 13);
        s += text(v.x + lr * Math.cos(a.mid), v.y - lr * Math.sin(a.mid), t, 12.5, extra);
      }
      return s;
    }
    function right(v, p, q, s = 10) {
      const u1 = unit(sub(p, v)), u2 = unit(sub(q, v));
      const a = at(v, u1, s), b = at(a, u2, s), c = at(v, u2, s);
      return `<polyline points="${f1(a.x)},${f1(a.y)} ${f1(b.x)},${f1(b.y)} ${f1(c.x)},${f1(c.y)}" fill="none" stroke="currentColor" stroke-width="1.2"/>`;
    }
    // Point at distance r from c in direction deg (maths convention, y up).
    const polar = (c, r, deg) => ({ x: c.x + r * Math.cos(deg * Math.PI / 180), y: c.y - r * Math.sin(deg * Math.PI / 180) });
    const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
    const centroid = (...ps) => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length });
    // Apex of a triangle on base BC with base angles b and c (degrees).
    function apex(B, C, b, c) {
      const base = C.x - B.x, tb = Math.tan(b * Math.PI / 180), tc = Math.tan(c * Math.PI / 180);
      const x = base * tc / (tb + tc);
      return { x: B.x + x, y: B.y - x * tb };
    }
    return { seg, dashed, dot, text, label, ticks, arrows, arc, arcParts, right, polar, mid, centroid, apex, unit, sub, at };
  })();


  // ---- Label layout ----
  // Every label in a figure is placed by looking at what is already drawn:
  // lines, arcs, circles, dots, tick marks and the other labels. A label is
  // moved outwards (angle labels, along the bisector) or round the point (point
  // labels) until its box no longer touches any of them.
  const LAY = (() => {
    const WIDTH = ch => /[0-9]/.test(ch) ? 0.56 : /[A-Z]/.test(ch) ? 0.68 : /[a-z]/.test(ch) ? 0.52 : ch === '°' ? 0.4 : ch === ' ' ? 0.28 : ch === '?' ? 0.5 : 0.6;
    const plain = t => String(t == null ? '' : t).replace(/<[^>]*>/g, '').replace(/&[#\w]+;/g, '·');
    // Box a text label occupies when centred on (x, y).
    function textBox(x, y, t, size) {
      const w = Math.max([...plain(t)].reduce((s, ch) => s + WIDTH(ch), 0) * size, 0.6 * size), h = 0.85 * size;
      return { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
    }
    const grow = (b, d) => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d });
    const boxesTouch = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    // Does the segment p-q cross or lie inside the box?
    function segTouchesBox(p, q, b) {
      let t0 = 0, t1 = 1;
      const dx = q.x - p.x, dy = q.y - p.y;
      for (const [pp, qq] of [[-dx, p.x - b.x0], [dx, b.x1 - p.x], [-dy, p.y - b.y0], [dy, b.y1 - p.y]]) {
        if (pp === 0) { if (qq < 0) return false; continue; }
        const r = qq / pp;
        if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
        else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
      return true;
    }
    const num = (tag, k) => { const m = tag.match(new RegExp('\\b' + k + '="(-?[\\d.]+)"')); return m ? +m[1] : NaN; };
    // Points along a circular arc of radius r through p1 and p2 (SVG flags: small arc, given sweep).
    function arcPoints(p1, p2, r, sweep) {
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2, cx = p2.x - p1.x, cy = p2.y - p1.y, c = Math.hypot(cx, cy) || 1;
      const off = Math.sqrt(Math.max(r * r - c * c / 4, 0));
      for (const sg of [1, -1]) {
        const o = { x: mx - sg * off * cy / c, y: my + sg * off * cx / c };
        const a1 = Math.atan2(p1.y - o.y, p1.x - o.x);
        let d = Math.atan2(p2.y - o.y, p2.x - o.x) - a1;
        while (d <= -Math.PI) d += 2 * Math.PI;
        while (d > Math.PI) d -= 2 * Math.PI;
        if ((sweep === 1) === (d > 0)) {
          const n = Math.max(2, Math.ceil(Math.abs(d) * r / 3)), pts = [];
          for (let i = 0; i <= n; i++) pts.push({ x: o.x + r * Math.cos(a1 + d * i / n), y: o.y + r * Math.sin(a1 + d * i / n) });
          return pts;
        }
      }
      return [p1, p2];
    }
    // Read the drawn marks out of SVG markup: line pieces, dots and text boxes.
    function read(markup) {
      const out = { segs: [], dots: [], texts: [] };
      const chain = pts => { for (let i = 1; i < pts.length; i++) out.segs.push([pts[i - 1], pts[i]]); };
      for (const m of markup.match(/<(?:line|polyline|path|circle)\b[^>]*>/g) || []) {
        if (m.startsWith('<line')) out.segs.push([{ x: num(m, 'x1'), y: num(m, 'y1') }, { x: num(m, 'x2'), y: num(m, 'y2') }]);
        else if (m.startsWith('<polyline')) chain((m.match(/points="([^"]*)"/) || [0, ''])[1].trim().split(/\s+/).map(q => { const [x, y] = q.split(',').map(Number); return { x, y }; }));
        else if (m.startsWith('<path')) {
          const d = (m.match(/\bd="([^"]*)"/) || [0, ''])[1].match(/M(-?[\d.]+),(-?[\d.]+) A([\d.]+),[\d.]+ 0 0 ([01]) (-?[\d.]+),(-?[\d.]+)/);
          if (d) chain(arcPoints({ x: +d[1], y: +d[2] }, { x: +d[5], y: +d[6] }, +d[3], +d[4]));
        } else if (/fill="none"/.test(m)) {
          const cx = num(m, 'cx'), cy = num(m, 'cy'), r = num(m, 'r'), n = Math.max(12, Math.ceil(2 * Math.PI * r / 4)), pts = [];
          for (let i = 0; i <= n; i++) pts.push({ x: cx + r * Math.cos(2 * Math.PI * i / n), y: cy + r * Math.sin(2 * Math.PI * i / n) });
          chain(pts);
        } else out.dots.push({ x: num(m, 'cx'), y: num(m, 'cy'), r: num(m, 'r') });
      }
      for (const m of markup.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
        out.texts.push(Object.assign(textBox(num(m[1], 'x'), num(m[1], 'y'), m[2], num(m[1], 'font-size') || 13), { t: plain(m[2]) }));
      }
      return out;
    }
    // What a label box (grown by `pad`) runs into: counts line pieces, dots and other labels.
    function hits(box, world, pad) {
      const b = grow(box, pad);
      let n = 0;
      for (const [p, q] of world.segs) if (segTouchesBox(p, q, b)) n++;
      for (const d of world.dots) if (boxesTouch(b, { x0: d.x - d.r, y0: d.y - d.r, x1: d.x + d.r, y1: d.y + d.r })) n++;
      for (const o of world.boxes) if (boxesTouch(b, o)) n += 2;
      return n;
    }
    return { textBox, grow, boxesTouch, segTouchesBox, read, hits };
  })();

  // Where an angle label goes: on the bisector, just beyond the arc, then
  // further out until it clears everything (a long label in a narrow angle
  // needs more room than a short one). If the wedge is too narrow to hold it
  // at any distance, it may lean a little to either side of the bisector.
  // Returns the label centre; the figure then draws it there.
  function placeAngleLabel(v, parts, t, off, world) {
    const size = 12.5, pad = 2, half = parts.span / 2;
    let best = null;
    for (let lean = 0; lean <= 12; lean++) {
      for (const sg of lean === 0 ? [1] : [1, -1]) {
        const a = parts.mid + sg * lean * 5 * Math.PI / 180;
        for (let step = 0; step <= 40; step++) {
          const lr = parts.rOut + off + step * 2;
          const x = v.x + lr * Math.cos(a), y = v.y - lr * Math.sin(a), box = LAY.textBox(x, y, t, size);
          const n = LAY.hits(box, world, pad);
          // Cost: touching anything is worst; then leaving the wedge; then distance.
          const cost = n * 1000 + (lean * 5 * Math.PI / 180 > half - 0.05 ? 60 : 0) + lean * 2 + step * 2;
          if (!best || cost < best.cost) best = { cost, x, y, box };
          if (!n && lean === 0 && step === 0) { world.boxes.push(box); return best; }
        }
      }
    }
    world.boxes.push(best.box);
    return best;
  }

  // A caller's own text (a side length, say) stays where it was put unless it
  // touches something; then it moves the shortest way to a clear spot.
  function placeText(x, y, t, world) {
    const size = 12, pad = 1.5;
    let best = null;
    for (const d of [0, 3, 6, 9, 12, 15]) {
      for (let k = 0; k < (d ? 16 : 1); k++) {
        const bx = x + d * Math.cos(k * Math.PI / 8), by = y + d * Math.sin(k * Math.PI / 8), box = LAY.textBox(bx, by, t, size);
        const cost = LAY.hits(box, world, pad) * 1000 + d;
        if (!best || cost < best.cost) best = { cost, x: bx, y: by, box };
      }
      if (best.cost < 1000) break;
    }
    world.boxes.push(best.box);
    return best;
  }

  // Where a point label goes: first the usual spot straight away from `ref`;
  // if that touches a line, an arc or another label, the nearest free spot
  // round the point (turning either way, then further out).
  function placePointLabel(p, t, ref, world) {
    const size = 15, pad = 2.5;
    const u = GF.unit(GF.sub(p, ref)), base = Math.atan2(u.y, u.x);
    let best = null;
    for (const d of [13, 16, 19, 23, 28]) {
      for (let k = 0; k <= 24; k++) {
        for (const sg of k === 0 || k === 24 ? [1] : [1, -1]) {
          const a = base + sg * k * Math.PI / 24;
          const x = p.x + d * Math.cos(a), y = p.y + d * Math.sin(a);
          const box = LAY.textBox(x, y, t, size), n = LAY.hits(box, world, pad);
          const cost = n * 1000 + k * 4 + (d - 13) * 3;
          if (!best || cost < best.cost) best = { cost, x, y, box };
          if (!n && k === 0 && d === 13) { world.boxes.push(box); return { x, y }; }
        }
      }
    }
    world.boxes.push(best.box);
    return best;
  }

  // A labelled figure from named points. Segments, ticks and arrows name two
  // points ('AB'); arcs and right angles name three with the vertex in the
  // middle ('ABD' is the angle at B). The view box fits the points and labels.
  function scene(spec) {
    const P = spec.P, pt = k => P[k];
    const names = Object.keys(P).filter(k => !(spec.hide || []).includes(k));
    const all = Object.values(P);
    const cen = spec.centre || GF.centroid(...all);
    let circ = '', body = '';
    for (const [c, r] of spec.circles || []) circ += `<circle cx="${c.x}" cy="${c.y}" r="${r}" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
    for (const s of spec.segs || []) body += GF.seg(pt(s[0]), pt(s[1]));
    for (const s of spec.dashed || []) body += GF.dashed(pt(s[0]), pt(s[1]));
    for (const [s, n] of spec.ticks || []) body += GF.ticks(pt(s[0]), pt(s[1]), n);
    for (const [s, n] of spec.arrows || []) body += GF.arrows(pt(s[0]), pt(s[1]), n);
    // An arc labelled '?' (or with o.ask) is the angle to find.
    const arcs = (spec.arcs || []).map(([s, t, o]) => ({ v: pt(s[1]), p: pt(s[0]), q: pt(s[2]), t, o: Object.assign({}, o || {}, t === '?' ? { ask: true } : {}) }));
    for (const a of arcs) { a.parts = GF.arcParts(a.v, a.p, a.q, a.o); body += a.parts.stroke; }
    for (const s of spec.rights || []) body += GF.right(pt(s[1]), pt(s[0]), pt(s[2]));
    for (const k of names) body += GF.dot(P[k]);
    // The figure so far is what labels must keep clear of.
    const world = Object.assign(LAY.read(circ + body), { boxes: [] });
    let labels = '';
    for (const [x, y, t] of spec.text || []) { const at = placeText(x, y, t, world); labels += GF.text(at.x, at.y, t, 12, t === '?' ? ' class="fig-ask" font-weight="700"' : ''); }
    for (const a of arcs) {
      let at = null;
      if (a.t) at = placeAngleLabel(a.v, a.parts, a.t, a.o.lr || 13, world);
      labels += GF.arc(a.v, a.p, a.q, a.t, Object.assign({}, a.o, { at }));
    }
    for (const k of names) {
      let ref = (spec.away && spec.away[k]) || cen;
      // A point sitting on the reference (the centre O of a circle) is labelled away from the other points.
      if (Math.hypot(P[k].x - ref.x, P[k].y - ref.y) < 1) {
        const rest = names.filter(j => j !== k).map(j => P[j]);
        ref = rest.length ? GF.centroid(...rest) : ref;
        if (Math.hypot(P[k].x - ref.x, P[k].y - ref.y) < 1) ref = { x: P[k].x + 0.6, y: P[k].y - 1 };
      }
      const at = placePointLabel(P[k], k, ref, world);
      labels += GF.text(at.x, at.y, k, 15, ' font-style="italic"');
    }
    body = circ + body + labels;
    const vis = all.slice();
    for (const [c, r] of spec.circles || []) vis.push({ x: c.x - r, y: c.y - r }, { x: c.x + r, y: c.y + r });
    const xs = vis.map(p => p.x), ys = vis.map(p => p.y), pad = 26;
    // Labels pushed out of the usual margin make the view box bigger rather than being clipped.
    const lx = world.boxes.flatMap(b => [b.x0 - 3, b.x1 + 3]), ly = world.boxes.flatMap(b => [b.y0 - 3, b.y1 + 3]);
    const x0 = Math.floor(Math.min(Math.min(...xs) - pad, ...lx)), y0 = Math.floor(Math.min(Math.min(...ys) - pad, ...ly));
    const w = Math.ceil(Math.max(Math.max(...xs) + pad, ...lx) - x0), h = Math.ceil(Math.max(Math.max(...ys) + pad, ...ly) - y0);
    const cap = spec.caption ? `<figcaption>${spec.caption}</figcaption>` : '';
    // alt (TOG-51): a description for screen readers only, when the figure needs no visible caption.
    const aria = spec.caption || spec.alt ? ` aria-label="${String(spec.caption || spec.alt).replace(/[$"\\]/g, '')}"` : '';
    return `<figure class="qfig"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${Math.min(w, 360)}" role="img"${aria}>${body}</svg>${cap}</figure>`;
  }

  // ---- Unit 0 geometry figures, shared by the generators and the lessons ----
  const FIG = {
    // Straight line ABC with ray BD; theta is the angle DBC.
    line(theta, labABD, labDBC) {
      const B = { x: 150, y: 120 };
      return scene({ P: { A: { x: 20, y: 120 }, B, C: { x: 280, y: 120 }, D: GF.polar(B, 95, theta) },
        segs: ['AC', 'BD'], away: { B: { x: 150, y: 60 } },
        arcs: [labABD && ['ABD', labABD, { r: 16 }], labDBC && ['DBC', labDBC, { r: 22 }]].filter(Boolean) });
    },
    // Lines AB and CD cross at O; theta is the angle AOC (= BOD). Labels by number 1-4.
    cross(theta, lab = {}) {
      const O = { x: 150, y: 100 };
      const P = { A: GF.polar(O, 110, 180), B: GF.polar(O, 110, 0), C: GF.polar(O, 105, 180 + theta), D: GF.polar(O, 105, theta), O };
      const arcs = [];
      if (lab[1]) arcs.push(['BOD', lab[1], { r: 16 }]);
      if (lab[2]) arcs.push(['DOA', lab[2], { r: 16 }]);
      if (lab[3]) arcs.push(['AOC', lab[3], { r: 16 }]);
      if (lab[4]) arcs.push(['COB', lab[4], { r: 16 }]);
      return scene({ P, segs: ['AB', 'CD'], arcs, away: { O: { x: 150, y: 60 } } });
    },
    // AB ∥ CD with transversal EF cutting AB at G and CD at H. theta = angle EGB.
    parallel(theta, arcs = []) {
      const t = Math.tan(theta * Math.PI / 180);
      const dx = Math.abs(t) > 1e-6 ? 90 / t : 0;
      const G = { x: 160 + dx / 2, y: 50 }, H = { x: 160 - dx / 2, y: 140 };
      const P = { A: { x: 20, y: 50 }, B: { x: 300, y: 50 }, C: { x: 20, y: 140 }, D: { x: 300, y: 140 },
        G, H, E: GF.polar(G, 42, theta), F: GF.polar(H, 42, theta + 180) };
      return scene({ P, segs: ['AB', 'CD', 'EF'], arrows: [['AB', 1], ['CD', 1]], arcs,
        away: { G: { x: G.x + 20, y: 30 }, H: { x: H.x - 20, y: 160 }, A: { x: 40, y: 0 }, B: { x: 280, y: 0 }, C: { x: 40, y: 400 }, D: { x: 280, y: 400 } } });
    },
    // Triangle ABC on base BC with base angles b and c. opts.ext extends BC to D.
    tri(b, c, opts = {}) {
      const B = { x: 30, y: 150 }, C = { x: 230, y: 150 };
      const A = GF.apex(B, C, b, c);
      const P = { A, B, C };
      const segs = ['AB', 'BC', 'CA'];
      if (opts.ext) { P.D = { x: Math.max(C.x, A.x) + 70, y: 150 }; segs.push('CD'); }
      const names = opts.names || {};
      const ren = {};
      for (const k of Object.keys(P)) ren[names[k] || k] = P[k];
      const m = k => names[k] || k;
      const map = s => s.split('').map(m).join('');
      return scene({ P: ren, segs: segs.map(map), ticks: (opts.ticks || []).map(([s, n]) => [map(s), n]),
        arcs: (opts.arcs || []).map(([s, t, o]) => [map(s), t, o]), caption: opts.caption,
        away: opts.ext ? { [m('C')]: { x: C.x, y: 100 } } : undefined });
    },
    // D on BC with AB = AD and AD = DC; b is angle B.
    isoPair(b, lab = {}) {
      const B = { x: 20, y: 160 }, D = { x: 150, y: 160 };
      const A = GF.apex(B, D, b, b);
      const ad = Math.hypot(A.x - D.x, A.y - D.y);
      const C = { x: D.x + ad, y: 160 };
      return scene({ P: { A, B, D, C }, segs: ['AB', 'AD', 'AC', 'BC'], ticks: [['AB', 1], ['AD', 1], ['DC', 1]],
        arcs: [lab.B && ['ABD', lab.B, { r: 18 }], lab.C && ['ACD', lab.C, { r: 22 }]].filter(Boolean),
        away: { D: { x: D.x, y: 100 } } });
    },
    // Kite ABCD with AB = AD and CB = CD, diagonal AC.
    kite(opts = {}) {
      const P = { A: { x: 40, y: 110 }, B: { x: 130, y: 40 }, C: { x: 290, y: 110 }, D: { x: 130, y: 180 } };
      return scene({ P, segs: ['AB', 'BC', 'CD', 'DA', 'AC'], ticks: [['AB', 1], ['AD', 1], ['CB', 2], ['CD', 2]],
        arcs: opts.arcs || [] });
    },
    // AE and BD cross at C. opts.par draws AB ∥ DE arrows.
    bowtie(opts = {}) {
      const C = { x: 160, y: 110 };
      const P = { A: { x: 40, y: 40 }, B: { x: 40, y: 175 }, C, D: { x: 280, y: 45 }, E: { x: 280, y: 180 } };
      // Make it a true point reflection through C so the marked facts hold.
      P.D = { x: 2 * C.x - P.B.x, y: 2 * C.y - P.B.y };
      P.E = { x: 2 * C.x - P.A.x, y: 2 * C.y - P.A.y };
      return scene({ P, segs: ['AE', 'BD', 'AB', 'DE'], ticks: opts.ticks || [], arrows: opts.arrows || [],
        arcs: opts.arcs || [], away: { C: { x: 160, y: 60 } } });
    },
    // Isosceles ABC (AB = AC) with AD ⊥ BC.
    // Triangle ABC right-angled at A (top), with altitude AD to BC. opts.lens labels sides.
    rightAltitude(b, o = {}) {
      const B = { x: 30, y: 170 }, C = { x: 300, y: 170 };
      const A = GF.apex(B, C, b, 90 - b), D = { x: A.x, y: 170 };
      const P = { A, B, C, D };
      const text = (o.lens || []).map(([s, t]) => segLab(P[s[0]], P[s[1]], t, GF.centroid(A, B, C)));
      return scene({ P, segs: ['AB', 'AC', 'BC', 'AD'], rights: ['BAC', 'ADC'], text,
        away: { D: { x: D.x, y: 230 } } });
    },
    isoAltitude() {
      const B = { x: 30, y: 160 }, C = { x: 250, y: 160 };
      const A = GF.apex(B, C, 62, 62), D = { x: A.x, y: 160 };
      return scene({ P: { A, B, C, D }, segs: ['AB', 'AC', 'BC', 'AD'], ticks: [['AB', 1], ['AC', 1]], rights: ['ADB'],
        away: { D: { x: D.x, y: 100 } } });
    },
    // Parallelogram ABCD (A bottom-left, anticlockwise). opts.diag draws diagonals meeting at the named point.
    para(opts = {}) {
      const sk = opts.skew != null ? opts.skew : 60, w = opts.w || 190, h = opts.h || 110;
      const P = { A: { x: 30, y: 30 + h }, B: { x: 30 + w, y: 30 + h }, C: { x: 30 + w + sk, y: 30 }, D: { x: 30 + sk, y: 30 } };
      const segs = ['AB', 'BC', 'CD', 'DA'];
      if (opts.diag) { P[opts.diag] = GF.mid(P.A, P.C); segs.push('AC', 'BD'); }
      const nm = opts.names || {}, map = x => x.split('').map(k => nm[k] || k).join('');
      const ren = Object.fromEntries(Object.entries(P).map(([k, v]) => [nm[k] || k, v]));
      return scene({ P: ren, segs: segs.map(map),
        arrows: (opts.arrows || []).map(([x, n]) => [map(x), n]), ticks: (opts.ticks || []).map(([x, n]) => [map(x), n]),
        arcs: (opts.arcs || []).map(([x, t, o]) => [map(x), t, o]), rights: (opts.rights || []).map(map) });
    },
    // Rhombus ABCD with diagonals meeting at O.
    rhombus(opts = {}) {
      // t is the angle ABO, so AO = BO tan t.
      const O = { x: 160, y: 110 }, bo = 80, ao = bo * Math.tan((opts.t || 40) * Math.PI / 180);
      const P = { A: { x: O.x - ao, y: O.y }, B: { x: O.x, y: O.y - bo }, C: { x: O.x + ao, y: O.y }, D: { x: O.x, y: O.y + bo }, O };
      return scene({ P, segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'], ticks: [['AB', 1], ['BC', 1], ['CD', 1], ['DA', 1]],
        arcs: opts.arcs || [], rights: opts.rights || [], away: { O: { x: 175, y: 125 } } });
    },
    // Triangle with the midpoints of two sides joined.
    midpoint(opts = {}) {
      const o = opts, n = opts.names || {}, m = k => n[k] || k;
      const B = { x: 30, y: 170 }, C = { x: 290, y: 170 };
      const A = o.b != null || o.c != null ? GF.apex(B, C, o.b != null ? o.b : 50, o.c != null ? o.c : 45) : { x: 120, y: 30 };
      const D = GF.mid(A, B), E = GF.mid(A, C);
      const P = { [m('A')]: A, [m('B')]: B, [m('C')]: C, [m('D')]: D, [m('E')]: E };
      const map = s => s.split('').map(m).join('');
      return scene({ P, segs: ['AB', 'AC', 'BC', 'DE'].map(map),
        ticks: opts.noTicks ? (opts.ticks || []).map(([s, k]) => [map(s), k]) : [['AD', 1], ['DB', 1], ['AE', 2], ['EC', 2]].map(([s, k]) => [map(s), k]),
        arrows: (opts.arrows || []).map(([s, k]) => [map(s), k]), arcs: (opts.arcs || []).map(([s, t, o]) => [map(s), t, o]) });
    },
  };

  // ---- Grade 12 circle and similarity figures. Every figure is drawn to
  // the numbers in the question: points on the circle sit at the angles the
  // theorem predicts, so the picture never contradicts the answer.
  const RAD = 90, OC = { x: 160, y: 130 };
  const on = d => GF.polar(OC, RAD, d);
  // A length label beside segment pq, pushed to the side away from `away`.
  function segLab(p, q, t, away = OC, d = 12) {
    const m = GF.mid(p, q), u = GF.unit(GF.sub(q, p)), n = { x: -u.y, y: u.x };
    const s = ((m.x - away.x) * n.x + (m.y - away.y) * n.y) < 0 ? -1 : 1;
    return [m.x + n.x * s * d, m.y + n.y * s * d, t];
  }
  const cscene = spec => scene(Object.assign({ circles: [[OC, RAD]], centre: OC }, spec));
  Object.assign(FIG, {
    // Chord AB with M the foot of the perpendicular from O (so M is its midpoint).
    chord(o = {}) {
      const A = on(o.a1 != null ? o.a1 : 205), B = on(o.a2 != null ? o.a2 : 335), M = GF.mid(A, B);
      const P = { O: OC, A, B, M };
      const segs = ['AB', 'OM'];
      if (o.oa) segs.push('OA');
      if (o.ob) segs.push('OB');
      if (o.ext) { const u = GF.unit(GF.sub(M, OC)); P.P = GF.at(OC, u, RAD); segs.push('MP'); }
      // AB's label goes beside MB, so it never lands on M's name.
      const text = (o.lens || []).map(([s, t]) => s === 'AB' ? segLab(M, B, t, OC) : segLab(P[s[0]], P[s[1]], t, s === 'OM' ? A : OC));
      return cscene({ P, segs, ticks: o.ticks ? [['AM', 1], ['MB', 1]] : [], rights: o.right === false ? [] : ['OMB'],
        arcs: o.arcs || [], text, away: { M: GF.at(M, GF.unit(GF.sub(OC, M)), 20), O: GF.at(OC, GF.unit(GF.sub(OC, M)), -1) } });
    },
    // Two parallel chords AB and CD with midpoints M and N on one line through O.
    // d1, d2 are their distances from O in the question's units; r the radius.
    twoChords(r, d1, d2, same, o = {}) {
      const k = RAD / r, y1 = OC.y + d1 * k, y2 = same ? OC.y + d2 * k : OC.y - d2 * k;
      const h1 = Math.sqrt(Math.max(r * r - d1 * d1, 1)) * k, h2 = Math.sqrt(Math.max(r * r - d2 * d2, 1)) * k;
      const P = { O: OC, A: { x: OC.x - h1, y: y1 }, B: { x: OC.x + h1, y: y1 }, M: { x: OC.x, y: y1 },
        C: { x: OC.x - h2, y: y2 }, D: { x: OC.x + h2, y: y2 }, N: { x: OC.x, y: y2 } };
      const far = same ? (d1 > d2 ? 'M' : 'N') : 'M';
      const segs = ['AB', 'CD', same ? 'O' + far : 'MN'].concat(o.radii ? ['OB', 'OD'] : []);
      const text = (o.lens || []).map(([s2, t]) => segLab(P[s2[0]], P[s2[1]], t, s2 === 'OB' || s2 === 'OD' ? { x: OC.x - 40, y: OC.y } : OC));
      return cscene({ P, segs, rights: ['OMB', 'OND'], text, ticks: o.ticks || [],
        away: { M: { x: OC.x + 30, y: y1 + 20 }, N: { x: OC.x + 30, y: y2 + (same ? 20 : -20) }, O: { x: OC.x + 30, y: OC.y } } });
    },
    // Angle at the centre: A and B on the circle with angle AOB = theta below O,
    // C (and D) on the major arc.
    centre(theta, o = {}) {
      const A = on(270 - theta / 2), B = on(270 + theta / 2), C = on(o.c != null ? o.c : 100);
      const P = { O: OC, A, B, C };
      const segs = ['OA', 'OB', 'CA', 'CB'];
      if (o.d != null) { P.D = on(o.d); segs.push('DA', 'DB'); }
      if (o.ab) segs.push('AB');
      return cscene({ P, segs, arcs: o.arcs || [], ticks: o.ticks || [] });
    },
    // AB a diameter, C on the upper semicircle with angle CAB = a, D optional below.
    semi(a, o = {}) {
      const P = { O: OC, A: on(180), B: on(0), C: on(2 * a) };
      const segs = ['AB', 'AC', 'BC'];
      if (o.d != null) { P.D = on(o.d); segs.push('AD', 'CD'); }
      return cscene({ P, segs, arcs: o.arcs || [], rights: o.rights || [] });
    },
    // Cyclic quadrilateral ABCD with angle A = a (arcs BC + CD = 2a).
    cyclic(a, o = {}) {
      const bc = o.bc != null ? o.bc : a, ab = o.ab != null ? o.ab : 180 - a;
      const tA = 135, tB = tA + ab, tC = tB + bc, tD = tB + 2 * a;
      const P = { A: on(tA), B: on(tB), C: on(tC), D: on(tD) };
      const segs = ['AB', 'BC', 'CD', 'DA'];
      if (o.ext) { P.E = GF.at(P.C, GF.unit(GF.sub(P.C, P.D)), 60); segs.push('CE'); }
      if (o.extB) { P.E = GF.at(P.B, GF.unit(GF.sub(P.B, P.A)), 60); segs.push('BE'); }
      if (o.centre) { P.O = OC; segs.push('OB', 'OD'); }
      for (const s of o.diag || []) segs.push(s);
      if (o.push) P.D = GF.at(OC, GF.unit(GF.sub(P.D, OC)), RAD * o.push);
      return cscene({ P, segs, arcs: o.arcs || [], ticks: o.ticks || [], circles: o.noCircle ? [] : [[OC, RAD]] });
    },
    // Tangent at T (top of the circle) and an outside point P on it, with angle TOP = theta.
    tangent(theta, o = {}) {
      const T = on(90), Pp = { x: T.x + RAD * Math.tan(theta * Math.PI / 180), y: T.y };
      const P = { O: OC, T, P: Pp, X: { x: T.x - 50, y: T.y } };
      const text = (o.lens || []).map(([s, t]) => segLab(P[s[0]], P[s[1]], t, s === 'TP' ? OC : s === 'OT' ? Pp : T));
      return cscene({ P, hide: ['X'], segs: ['XP', 'OT', 'OP'], rights: ['OTP'], arcs: o.arcs || [], text });
    },
    // Two tangents PA and PB from P, with angle APB = p.
    twoTangents(p, o = {}) {
      const h = (90 - p / 2), Pp = { x: OC.x + RAD / Math.sin(p / 2 * Math.PI / 180), y: OC.y };
      const P = { O: OC, A: on(h), B: on(-h), P: Pp };
      const segs = ['PA', 'PB'];
      if (o.radii) segs.push('OA', 'OB');
      if (o.ab) segs.push('AB');
      return cscene({ P, segs, ticks: o.ticks === false ? [] : [['PA', 1], ['PB', 1]], rights: o.radii ? ['OAP', 'OBP'] : [], arcs: o.arcs || [] });
    },
    // Tangent QS touching at T (bottom). Chord TA makes angle STA = s; B on the
    // other arc with angle ATB = b.
    tanChord(s, b, o = {}) {
      const T = on(270), A = on(270 + 2 * s), B = on(270 + 2 * s + 2 * b);
      const P = { T, A, B, S: { x: T.x + 120, y: T.y }, Q: { x: T.x - 120, y: T.y } };
      const segs = ['QS', 'TA', 'TB', 'AB'];
      if (o.centre) { P.O = OC; segs.push('OT', 'OA'); }
      if (o.diam) { P.R = on(90); segs.push('TR', 'RA'); }
      return cscene({ P, segs, arcs: o.arcs || [], rights: o.rights || [], ticks: o.ticks || [], away: { S: { x: T.x + 120, y: T.y - 30 }, Q: { x: T.x - 120, y: T.y - 30 }, T: { x: T.x, y: T.y - 30 } } });
    },
    // Circle through A, B, C with M, N the midpoints of AB and AC.
    midChords(o = {}) {
      const dia = !!o.diameter;
      const B = dia ? on(180) : on(o.b != null ? o.b : 205), C = dia ? on(0) : on(o.c != null ? o.c : 335), A = on(o.a != null ? o.a : 110);
      const P = { A, B, C, M: GF.mid(A, B), N: GF.mid(A, C) };
      const segs = ['AB', 'AC', 'BC', 'MN'];
      if (o.centre) { P.O = OC; segs.push('OM', 'ON'); }
      if (o.showO && !P.O) P.O = OC;
      const text = (o.lens || []).map(([s2, t]) => segLab(P[s2[0]], P[s2[1]], t, s2 === 'OC' || s2 === 'BO' ? { x: OC.x, y: OC.y - 40 } : OC));
      return cscene({ P, segs, ticks: [['AM', 1], ['MB', 1], ['AN', 2], ['NC', 2]].concat(o.ticks || []), arcs: o.arcs || [], text,
        rights: (o.centre ? ['OMA', 'ONA'] : []).concat(o.rights || []), arrows: o.arrows ? [['MN', 1], ['BC', 1]] : [] });
    },
    // Two similar triangles side by side: base angles b and c, the second k times larger.
    simPair(b, c, k, o = {}) {
      const n1 = o.n1 || 'ABC', n2 = o.n2 || 'DEF', w1 = 110, w2 = 110 * k;
      const B1 = { x: 20, y: 190 }, C1 = { x: 20 + w1, y: 190 }, B2 = { x: 20 + w1 + 50, y: 190 }, C2 = { x: B2.x + w2, y: 190 };
      const A1 = GF.apex(B1, C1, b, c), A2 = GF.apex(B2, C2, b, c);
      const P = { [n1[0]]: A1, [n1[1]]: B1, [n1[2]]: C1, [n2[0]]: A2, [n2[1]]: B2, [n2[2]]: C2 };
      const t1 = n1[1] + n1[0] + n1[2], t2 = n2[1] + n2[0] + n2[2];
      const arcs = [[n1[1] + n1[0] + n1[2], o.l1 || '', { r: 16 }], [n2[1] + n2[0] + n2[2], o.l2 || '', { r: 16 }],
        [n1[1] + n1[2] + n1[0], o.l3 || '', { r: 16, n: 2 }], [n2[1] + n2[2] + n2[0], o.l4 || '', { r: 16, n: 2 }]];
      const g1 = GF.centroid(A1, B1, C1), g2 = GF.centroid(A2, B2, C2);
      const text = (o.lens || []).map(([s, t]) => segLab(P[s[0]], P[s[1]], t, n1.includes(s[0]) ? g1 : g2));
      const away = {};
      for (const [nm, tri] of [[n1, [A1, B1, C1]], [n2, [A2, B2, C2]]]) { const g = GF.centroid(...tri); for (const ch of nm) away[ch] = g; }
      return scene({ P, segs: [t1.slice(0, 2), t1.slice(1), n1[1] + n1[2], t2.slice(0, 2), t2.slice(1), n2[1] + n2[2]], arcs: arcs.concat(o.arcs || []), text, away });
    },
    // A pole AB and a tree DE with their shadows BC and EF (same sun angle).
    shadow(h1, s1, h2, s2, o = {}) {
      const k1 = 60 / Math.max(s1, h1, 1), k2 = 160 / Math.max(s2, h2);
      const P = { A: { x: 20, y: 200 - h1 * k1 }, B: { x: 20, y: 200 }, C: { x: 20 + s1 * k1, y: 200 },
        D: { x: 140, y: 200 - h2 * k2 }, E: { x: 140, y: 200 }, F: { x: 140 + s2 * k2, y: 200 } };
      return scene({ P, segs: ['AB', 'BC', 'CA', 'DE', 'EF', 'FD'], rights: ['ABC', 'DEF'], arcs: [['ACB', '', { r: 14 }], ['DFE', '', { r: 14 }]],
        text: [[20 + s1 * k1 / 2, 216, `${s1} m`], [6, 200 - h1 * k1 / 2, `${h1} m`], [140 + s2 * k2 / 2, 216, `${s2} m`], [124, 200 - h2 * k2 / 2, o.ask || '?']] });
    },
    // Triangle ABC with D on AB and E on AC, DE parallel to BC, AD = k AB.
    simNested(b, c, k, o = {}) {
      const B = { x: 30, y: 200 }, C = { x: 300, y: 200 }, A = GF.apex(B, C, b, c);
      const D = { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k }, E = { x: A.x + (C.x - A.x) * k, y: A.y + (C.y - A.y) * k };
      const P = { A, B, C, D, E };
      const text = (o.lens || []).map(([s, t]) => segLab(P[s[0]], P[s[1]], t, GF.centroid(A, B, C)));
      // parallel: false draws DE dashed with no arrows, for when DE ∥ BC is still to be shown.
      // arrows: false draws DE solid but unmarked, for when it is not given as parallel.
      const par = o.parallel !== false;
      return scene({ P, segs: (par ? ['AB', 'AC', 'BC', 'DE'] : ['AB', 'AC', 'BC']).concat(o.joins || []), dashed: par ? [] : ['DE'],
        arrows: par && o.arrows !== false ? [['DE', 1], ['BC', 1]] : [], arcs: o.arcs || [], text });
    },
  });


  // ---- Sequences ----
  function genSeqLinear(kp) {
    const k = wantKp(2, kp);
    const a = Rnz(-8, 12), d = Rnz(-6, 8);
    const Tn = n => a + (n - 1) * d;
    if (k === 0) {
      const terms = [1, 2, 3, 4].map(Tn);
      return { type: 'tuple', vals: [Tn(5), Tn(6)], ans: `${Tn(5)}; ${Tn(6)}`, ansTex: `${Tn(5)};\\,${Tn(6)}`,
        prompt: `The first four terms of a linear sequence are $${terms.join(',\\;')}$. Write the next two terms.`,
        hint: 'A linear sequence has a constant first difference $d$.',
        steps: [`$d=${terms[1]}-(${terms[0]})=${d}$.`, `Fifth term: $${terms[3]}+(${d})=${Tn(5)}$.`, `Sixth term: $${Tn(5)}+(${d})=${Tn(6)}$.`] };
    }
    if (k === 1) {
      return { type: 'expr', var: 'n', sample: [1, 8], ans: `${a}+(n-1)*(${d})`, ansTex: `${d === 1 ? 'n' : d === -1 ? '-n' : d + 'n'}${sg(a - d)}`.replace(/^\+/, ''),
        prompt: `A linear sequence has first term $T_1=${a}$ and common difference $d=${d}$. Find a formula for $T_n$.`,
        hint: '$T_n=a+(n-1)d$.',
        steps: [`$T_n=${a}+(n-1)(${d})$.`, `Expand: $T_n=${d}n${sg(a - d)}$.`] };
    }
    const n = R(8, 20);
    return { type: 'num', val: n, ans: String(n), ansTex: String(n),
      prompt: `In the linear sequence $T_n=${a}+(n-1)(${d})$, which term is equal to $${Tn(n)}$?`,
      hint: 'Solve $a+(n-1)d=T_n$ for $n$.',
      steps: [`$${a}+(n-1)(${d})=${Tn(n)}$.`, `(n-1)(${d})=${Tn(n) - a}.`, `$n-1=${n - 1}$, so $n=${n}$.`] };
  }

  function genSeqQuadratic(kp) {
    const k = wantKp(1, kp);
    const a = Rnz(-3, 4), b = Rnz(-5, 6), c = R(-8, 10);
    const T = n => a * n * n + b * n + c;
    const terms = [1, 2, 3, 4, 5].map(T);
    const d1 = terms[1] - terms[0], d2 = (terms[2] - terms[1]) - d1;
    if (k === 0) {
      return { type: 'num', val: d2, ans: String(d2), ansTex: String(d2),
        prompt: `The first five terms of a quadratic sequence are $${terms.join(',\\;')}$. What is the constant second difference?`,
        hint: 'First differences, then the differences of those. For $T_n=an^2+bn+c$ the second difference is $2a$.',
        steps: [`First differences: $${terms[1]}-(${terms[0]})=${d1}$, then ${terms[2] - terms[1]}, ${terms[3] - terms[2]}.`, `Second difference: $2a=${d2}$.`] };
    }
    return { type: 'expr', var: 'n', sample: [1, 8], ans: `${a}*n^2+(${b})*n+(${c})`, ansTex: poly([a, b, c], 'n'),
      prompt: `A quadratic sequence begins $${terms[0]},\\;${terms[1]},\\;${terms[2]},\\;${terms[3]}$. Find $T_n=an^2+bn+c$.`,
      hint: 'The second difference is $2a$. Then use $T_1$ and $T_2$ to find $b$ and $c$.',
      steps: [`Second difference $2a=${d2}$, so $a=${a}$.`, `$T_1=a+b+c=${terms[0]}$ and $T_2=4a+2b+c=${terms[1]}$.`, `Solving gives $b=${b}$, $c=${c}$. So $T_n=${poly([a, b, c], 'n')}$.`] };
  }

  function genSeqArithmetic(kp) {
    const k = wantKp(2, kp);
    const a = Rnz(-6, 12), d = Rnz(-5, 7), n = R(6, 15);
    const Tn = a + (n - 1) * d;
    const Sn = n / 2 * (2 * a + (n - 1) * d);
    if (k === 0) {
      return { type: 'num', val: Tn, ans: String(Tn), ansTex: String(Tn),
        prompt: `An arithmetic sequence has $T_1=${a}$ and common difference $d=${d}$. Find $T_{${n}}$.`,
        hint: '$T_n=a+(n-1)d$.',
        steps: [`$T_{${n}}=${a}+(${n}-1)(${d})=${Tn}$.`] };
    }
    if (k === 1) {
      return { type: 'num', val: Sn, ans: String(Sn), ansTex: String(Sn),
        prompt: `Find $S_{${n}}$ for the arithmetic series with $T_1=${a}$ and $d=${d}$.`,
        hint: '$S_n=\\frac{n}{2}\\big(2a+(n-1)d\\big)$.',
        steps: [`$S_{${n}}=\\frac{${n}}{2}\\big(2(${a})+(${n}-1)(${d})\\big)=${Sn}$.`] };
    }
    // given Sn, find n (choose so n is integer, already is)
    return { type: 'num', val: n, ans: String(n), ansTex: String(n),
      prompt: `An arithmetic series has $T_1=${a}$ and $d=${d}$. How many terms are needed for the sum to be $${Sn}$?`,
      hint: 'Solve $\\frac{n}{2}(2a+(n-1)d)=S$ as a quadratic in $n$. Keep the positive integer root.',
      steps: [`$\\frac{n}{2}\\big(${2 * a}+(n-1)(${d})\\big)=${Sn}$.`, `This quadratic in $n$ has the positive integer solution $n=${n}$.`] };
  }

  function genSeqGeometric(kp) {
    const k = wantKp(2, kp);
    const a = pick([1, 2, 3, 4, 5, -2, -3]), r = pick([2, 3, -2, 1 / 2, 1 / 3, -1 / 2]);
    const n = r === 2 || r === -2 || r === 3 ? R(4, 6) : R(4, 8);
    const Tn = a * Math.pow(r, n - 1);
    const Sn = r === 1 ? n * a : a * (1 - Math.pow(r, n)) / (1 - r);
    const rTex = r === 1 / 2 ? '\\frac{1}{2}' : r === 1 / 3 ? '\\frac{1}{3}' : r === -1 / 2 ? '-\\frac{1}{2}' : String(r);
    const rTxt = r === 1 / 2 ? '1/2' : r === 1 / 3 ? '1/3' : r === -1 / 2 ? '-1/2' : String(r);
    if (k === 0) {
      const v = Number.isInteger(Tn) ? { v: Tn, txt: String(Tn), tex: String(Tn) } :
        frac(Math.round(Tn * (r === 1 / 3 ? 3 ** (n - 1) : 2 ** (n - 1))), r === 1 / 3 ? 3 ** (n - 1) : 2 ** (n - 1));
      // recompute exact for half/third ratios
      let ans = String(Tn), ansTex = String(Tn), val = Tn;
      if (r === 1 / 2 || r === -1 / 2) {
        const den = 2 ** (n - 1), num = a * (r < 0 && (n - 1) % 2 ? -1 : 1);
        const f = frac(num, den); ans = f.txt; ansTex = f.tex; val = f.v;
      } else if (r === 1 / 3) {
        const f = frac(a, 3 ** (n - 1)); ans = f.txt; ansTex = f.tex; val = f.v;
      }
      return { type: 'num', exact: true, val, ans, ansTex,
        prompt: `A geometric sequence has $T_1=${a}$ and $r=${rTex}$. Find $T_{${n}}$.`,
        hint: '$T_n=ar^{n-1}$.',
        steps: [`$T_{${n}}=${a}\\cdot(${rTex})^{${n - 1}}=${ansTex}$.`] };
    }
    if (k === 1) {
      let val = Sn, ans = String(Sn), ansTex = String(Sn);
      if (Math.abs(Sn - Math.round(Sn)) < 1e-9) { val = Math.round(Sn); ans = String(val); ansTex = ans; }
      else {
        // leave as rounded only if messy — prefer exact via formula display and tol
        return { type: 'num', val: Sn, ans: String(r2(Sn)), ansTex: String(r2(Sn)), tol: 0.01,
          prompt: `Find $S_{${n}}$ for the geometric series with $T_1=${a}$ and $r=${rTex}$.`,
          hint: '$S_n=\\dfrac{a(1-r^n)}{1-r}$ for $r\\ne 1$.',
          steps: [`$S_{${n}}=\\dfrac{${a}\\big(1-(${rTex})^{${n}}\\big)}{1-(${rTex})}=${r2(Sn)}$.`] };
      }
      return { type: 'num', exact: true, val, ans, ansTex,
        prompt: `Find $S_{${n}}$ for the geometric series with $T_1=${a}$ and $r=${rTex}$.`,
        hint: '$S_n=\\dfrac{a(1-r^n)}{1-r}$ for $r\\ne 1$.',
        steps: [`$S_{${n}}=\\dfrac{${a}\\big(1-(${rTex})^{${n}}\\big)}{1-(${rTex})}=${ansTex}$.`] };
    }
    return { type: 'num', exact: true, val: r, ans: rTxt, ansTex: rTex,
      prompt: `A geometric sequence has $T_1=${a}$ and $T_3=${a * r * r}$. Find the common ratio $r$ (give the value with the same sign as $T_2$ if $T_2$ is $ ${a * r} $).`,
      hint: '$T_3=ar^2$. There may be two square roots; use the given $T_2$ to choose the sign.',
      steps: [`$ar^2=${a * r * r}$, so $r^2=${r * r}$ and $r=\\pm ${Math.abs(r) === 1 / 2 ? '\\frac{1}{2}' : Math.abs(r)}$.`, `Matching $T_2=${a * r}$ gives $r=${rTex}$.`] };
  }

  function genSeqInfinite(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const a = pick([1, 2, 3, 4, 8, 9]), rNum = pick([1, 1, 2, 3]), rDen = pick([2, 3, 4, 5]);
      if (rNum >= rDen) return genSeqInfinite(0);
      const f = frac(a * rDen, rDen - rNum); // a/(1-r) = a / ((d-n)/d) = a d/(d-n)
      return { type: 'num', exact: true, val: f.v, ans: f.txt, ansTex: f.tex,
        prompt: `Find $S_\\infty$ of the geometric series with $T_1=${a}$ and $r=\\frac{${rNum}}{${rDen}}$.`,
        hint: 'The series converges because $|r|<1$. $S_\\infty=\\dfrac{a}{1-r}$.',
        steps: [`$\\left|\\frac{${rNum}}{${rDen}}\\right|<1$, so the series converges.`, `$S_\\infty=\\dfrac{${a}}{1-\\frac{${rNum}}{${rDen}}}=\\dfrac{${a}}{\\frac{${rDen - rNum}}{${rDen}}}=${f.tex}$.`] };
    }
    const a = R(2, 9), r = pick([2, 3, -2, 3 / 2]);
    const rTex = r === 3 / 2 ? '\\frac{3}{2}' : String(r);
    return { type: 'mc', options: [
      { tex: 'The series diverges, because $|r|\\ge 1$.', ok: true },
      { tex: `$S_\\infty=\\dfrac{${a}}{1-(${rTex})}$.`, ok: false },
      { tex: 'The series converges to $0$.', ok: false },
      { tex: `$S_\\infty=${a}$.`, ok: false },
    ], prompt: `A geometric series has $T_1=${a}$ and $r=${rTex}$. What is true?`,
      hint: '$S_\\infty$ exists only when $|r|<1$.',
      steps: [`$|r|=${Math.abs(r)}\\ge 1$, so the infinite series diverges.`, 'There is no finite $S_\\infty$.'],
      ans: 'diverges', ansTex: '\\text{diverges}' };
  }

  function genSeqSumProof(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const n = R(5, 12), a = R(2, 9), d = R(2, 6);
      const Sn = n / 2 * (2 * a + (n - 1) * d);
      return { type: 'num', val: Sn, ans: String(Sn), ansTex: String(Sn),
        prompt: `The sum of an arithmetic series can be written $S_n=\\frac{n}{2}(T_1+T_n)$. Use it to find $S_{${n}}$ if $T_1=${a}$ and $d=${d}$.`,
        hint: 'First find $T_n=a+(n-1)d$, then average the first and last terms and multiply by $n$. This is the usual derivation of the formula.',
        steps: [`$T_{${n}}=${a}+(${n}-1)(${d})=${a + (n - 1) * d}$.`, `$S_{${n}}=\\frac{${n}}{2}\\big(${a}+${a + (n - 1) * d}\\big)=${Sn}$.`, 'This is the same as $\\frac{n}{2}\\big(2a+(n-1)d\\big)$.'] };
    }
    const a = pick([1, 2, 3]), r = 2, n = R(5, 8);
    const Sn = a * (1 - Math.pow(r, n)) / (1 - r);
    return { type: 'num', val: Sn, ans: String(Sn), ansTex: String(Sn),
      prompt: `Starting from $S_n-rS_n=a-ar^n$, find $S_{${n}}$ for $a=${a}$ and $r=${r}$.`,
      hint: 'Factor $S_n(1-r)$ and divide. This is the usual derivation of the geometric sum formula.',
      steps: [`$S_n-rS_n=a(1-r^n)$.`, `$S_n=\\dfrac{a(1-r^n)}{1-r}=\\dfrac{${a}(1-${r}^{${n}})}{1-${r}}=${Sn}$.`] };
  }

  function genSeqMixed(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const kind = pick(['arithmetic', 'geometric', 'quadratic']);
      let terms, ok, hint, steps;
      if (kind === 'arithmetic') {
        const a = R(2, 10), d = R(2, 5); terms = [0, 1, 2, 3].map(i => a + i * d);
        ok = 'arithmetic'; hint = 'Look at the first differences.';
        steps = [`Differences: ${d}, ${d}, ${d}. Constant first difference, so the sequence is arithmetic.`];
      } else if (kind === 'geometric') {
        const a = pick([2, 3, 4]), r = pick([2, 3]); terms = [0, 1, 2, 3].map(i => a * r ** i);
        ok = 'geometric'; hint = 'Look at the ratio of successive terms.';
        steps = [`Ratios: ${r}, ${r}, ${r}. Constant ratio, so the sequence is geometric.`];
      } else {
        const T = n => n * n + n + 1; terms = [1, 2, 3, 4].map(T);
        ok = 'quadratic'; hint = 'If first differences change, try second differences.';
        const d = [terms[1] - terms[0], terms[2] - terms[1], terms[3] - terms[2]];
        steps = [`First differences: ${d.join(', ')}. Second differences: ${d[1] - d[0]}, ${d[2] - d[1]}. Constant second difference, so the sequence is quadratic.`];
      }
      const opts = ['arithmetic', 'geometric', 'quadratic', 'neither'].map(t => ({ tex: t, ok: t === ok }));
      return { type: 'mc', options: opts, prompt: `Classify the sequence $${terms.join(',\\;')},\\;\\dots$`, hint, steps, ans: ok, ansTex: ok };
    }
    // mixed: arithmetic of even terms or a concrete calculation
    const a = 2, d = 3, n = 8, Sn = n / 2 * (2 * a + (n - 1) * d);
    return { type: 'num', val: Sn, ans: String(Sn), ansTex: String(Sn),
      prompt: `The first $n$ terms of $2,\\,5,\\,8,\\,\\dots$ are added. Find $S_8$.`,
      hint: 'This is arithmetic with $a=2$, $d=3$.',
      steps: [`$S_8=\\frac{8}{2}\\big(2\\cdot 2+7\\cdot 3\\big)=${Sn}$.`] };
  }

  // ---- Algebra CAPS-only ----
  function genQuadK(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      // (x + 1/x)^2 = x^2 + 2 + 1/x^2, given x+1/x = m
      const m = Rnz(3, 7);
      const val = m * m - 2;
      return { type: 'num', val, ans: String(val), ansTex: String(val),
        prompt: `If $x+\\dfrac{1}{x}=${m}$ and $x\\ne 0$, find $x^2+\\dfrac{1}{x^2}$.`,
        hint: 'Square both sides: $\\left(x+\\frac{1}{x}\\right)^2=x^2+2+\\frac{1}{x^2}$.',
        steps: [`$\\left(x+\\frac{1}{x}\\right)^2=${m}^2=${m * m}$.`, `$x^2+2+\\frac{1}{x^2}=${m * m}$, so $x^2+\\frac{1}{x^2}=${val}$.`] };
    }
    const m = R(2, 6);
    // solve x + 1/x = m → x^2 - m x + 1 = 0, product 1, sum m
    const D = m * m - 4;
    return { type: 'set', exact: true, vals: [(m + Math.sqrt(D)) / 2, (m - Math.sqrt(D)) / 2],
      ans: `(${m}+sqrt(${D}))/2, (${m}-sqrt(${D}))/2`,
      ansTex: `x=\\dfrac{${m}\\pm\\sqrt{${D}}}{2}`,
      prompt: `Solve for $x$ if $x+\\dfrac{1}{x}=${m}$ and $x\\ne 0$.`,
      hint: 'Multiply through by $x$ to get a quadratic.',
      steps: [`$x^2+1=${m}x$, so $x^2-${m}x+1=0$.`, `$x=\\dfrac{${m}\\pm\\sqrt{${D}}}{2}$.`] };
  }

  function genNatureOfRoots(kp) {
    const k = wantKp(2, kp);
    if (k === 0) {
      const a = pick([1, 2, 1, 3]), b = Rnz(-8, 8), c = Rnz(-8, 8);
      const D = b * b - 4 * a * c;
      const nature = D > 0 ? 'two distinct real roots' : D === 0 ? 'one real repeated root' : 'no real roots';
      return { type: 'mc', options: [
        { tex: 'two distinct real roots', ok: D > 0 },
        { tex: 'one real repeated root', ok: D === 0 },
        { tex: 'no real roots', ok: D < 0 },
        { tex: 'infinitely many real roots', ok: false },
      ], prompt: `Describe the roots of $${poly([a, b, c])}=0$.`,
        hint: 'Compute the discriminant $\\Delta=b^2-4ac$.',
        steps: [`$\\Delta=${b}^2-4(${a})(${c})=${D}$.`, D > 0 ? '$\\Delta>0$: two distinct real roots.' : D === 0 ? '$\\Delta=0$: one real repeated root.' : '$\\Delta<0$: no real roots.'],
        ans: nature, ansTex: nature };
    }
    if (k === 1) {
      const m = R(3, 9);
      return { type: 'num', val: m * m, ans: String(m * m), ansTex: String(m * m),
        prompt: `Find the value of $t$ for which $x^2-${2 * m}x+t=0$ has equal roots.`,
        hint: 'Equal roots when $\\Delta=0$.',
        steps: [`$\\Delta=(${2 * m})^2-4(1)(t)=${4 * m * m}-4t$.`, `$\\Delta=0\\Rightarrow t=${m * m}$.`] };
    }
    const m = R(2, 6);
    return { type: 'region', var: 't', alts: [[{ lo: -Infinity, hi: m * m, li: false, hi_: false }]],
      ans: `t < ${m * m}`, ansTex: `t<${m * m}`,
      prompt: `Find all $t$ for which $x^2+${2 * m}x+t=0$ has two distinct real roots.`,
      hint: '$\\Delta>0$.',
      steps: [`$\\Delta=${(2 * m) ** 2}-4t=${4 * m * m}-4t$.`, `$\\Delta>0\\Rightarrow t<${m * m}$.`] };
  }

  function genSimultaneousNonlinear(kp) {
    const k = wantKp(1, kp);
    // line y = mx+c and parabola y = x^2 + px + q, choose intersection points
    const x1 = Rnz(-4, -1), x2 = R(1, 4);
    const m = Rnz(-3, 3), c = R(-6, 6);
    const y1 = m * x1 + c, y2 = m * x2 + c;
    // y = a x^2 + b x + d passing through both - use y = (x-x1)(x-x2) + line
    // simpler: x^2 = y, and y = mx+c → x^2 - m x - c = 0 with known roots
    if (k === 0) {
      const A = 1, B = -(x1 + x2), C = x1 * x2; // (x-x1)(x-x2)=0 from x^2 + Bx + C = y? 
      // System: y = x^2, y = m x + k with intersections x1,x2
      // x^2 = m x + k, so k = x1^2 - m x1, and x2 must satisfy. Set m so both work only if they're on same line.
      const mm = (x2 * x2 - x1 * x1) / (x2 - x1); // = x1+x2
      const kk = x1 * x1 - mm * x1;
      return { type: 'points', vars: ['x', 'y'],
        // Need to know points format
        pts: [[String(x1), String(x1 * x1)], [String(x2), String(x2 * x2)]], names: ['x', 'y'],
        ans: `(${x1}; ${x1 * x1}), (${x2}; ${x2 * x2})`,
        ansTex: `(${x1};\\,${x1 * x1}),\\;(${x2};\\,${x2 * x2})`,
        prompt: `Solve the system $$y=x^2,\\qquad y=${mm}x${sg(kk)}.$$`,
        hint: 'Substitute $y$ from the line into the parabola and factor the quadratic.',
        steps: [`$x^2=${mm}x${sg(kk)}$, so $x^2-${mm}x${sg(-kk)}=0$.`, `$(x-(${x1}))(x-(${x2}))=0$.`, `Points: $(${x1};\\,${x1 * x1})$ and $(${x2};\\,${x2 * x2})$.`] };
    }
    // product or sum of roots style: y=x^2+c and line
    const p = R(1, 5), q = R(1, 6);
    // x^2 + y^2 = r^2 and y = something simple? Keep line and circle later. Here: x+y=s, xy=p
    const s = p + q, prod = p * q;
    return { type: 'set', exact: true, vals: [p, q], ans: `${p}, ${q}`, ansTex: `x=${p},\\;y=${q}` ,
      prompt: `Solve for the pair $(x,y)$ if $x+y=${s}$ and $xy=${prod}$, with $x\\le y$. Give the two values $x$ and $y$.`,
      hint: '$x$ and $y$ are roots of $t^2-(x+y)t+xy=0$.',
      steps: [`$t^2-${s}t+${prod}=0=(t-${p})(t-${q})$.`, `$x=${p}$, $y=${q}$ (since $x\\le y$).`] };
  }

  // I'll fix nature-of-roots k===0 options and region/points types after looking at checkRegion/checkPoints.

  // ---- Finance ----
  function genGrowthDecay(kp) {
    const k = wantKp(2, kp);
    const P = pick([2000, 2500, 3000, 4000, 5000, 8000]);
    const i = pick([6, 8, 10, 12]) / 100;
    const n = pick([2, 3, 4, 5]);
    if (k === 0) {
      const A = P * (1 + i * n);
      return { type: 'num', val: A, ans: String(r2(A)), ansTex: money(A), tol: 0.01,
        prompt: `R${P} is invested at $${r2(i * 100)}\\%$ per annum simple interest for $${n}$ years. Find the accumulated amount.`,
        hint: '$A=P(1+in)$.',
        steps: [`$A=${P}\\big(1+${r2(i)}\\cdot${n}\\big)=${money(A)}$.`] };
    }
    if (k === 1) {
      const A = P * Math.pow(1 + i, n);
      return { type: 'num', val: A, ans: String(r2(A)), ansTex: money(A), tol: 0.05,
        prompt: `R${P} is invested at $${r2(i * 100)}\\%$ per annum compounded annually for $${n}$ years. Find the accumulated amount.`,
        hint: '$A=P(1+i)^n$.',
        steps: [`$A=${P}(1+${r2(i)})^{${n}}=${money(A)}$.`] };
    }
    const A = P * Math.pow(1 - i, n);
    return { type: 'num', val: A, ans: String(r2(A)), ansTex: money(A), tol: 0.05,
      prompt: `An asset bought for R${P} depreciates at $${r2(i * 100)}\\%$ per annum on the reducing-balance method for $${n}$ years. Find its book value.`,
      hint: '$A=P(1-i)^n$.',
      steps: [`$A=${P}(1-${r2(i)})^{${n}}=${money(A)}$.`] };
  }

  function genNominalEffective(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const nom = pick([8.4, 9.6, 12, 10.8]);
      const m = pick([4, 12]);
      const i = nom / 100 / m;
      const eff = (Math.pow(1 + i, m) - 1) * 100;
      return { type: 'num', val: eff, ans: String(r2(eff)), ansTex: r2(eff) + '\\%', tol: 0.02,
        prompt: `Convert a nominal rate of $${nom}\\%$ per annum compounded ${m === 12 ? 'monthly' : 'quarterly'} to an effective annual rate. Give the percentage, rounded to two decimal places.`,
        hint: '$1+i_{\\mathrm{eff}}=\\left(1+\\frac{i_{\\mathrm{nom}}}{m}\\right)^m$.',
        steps: [`$i_{\\mathrm{eff}}=\\left(1+\\frac{${nom / 100}}{${m}}\\right)^{${m}}-1$.`, `As a percentage: $${r2(eff)}\\%$.`] };
    }
    const eff = pick([10, 12, 8]);
    const m = 12;
    // (1+i/m)^m = 1+eff, i = m*((1+eff)^(1/m)-1)
    const nom = m * (Math.pow(1 + eff / 100, 1 / m) - 1) * 100;
    return { type: 'num', val: nom, ans: String(r2(nom)), ansTex: r2(nom) + '\\%', tol: 0.02,
      prompt: `An effective annual rate of $${eff}\\%$ is equivalent to what nominal rate per annum compounded monthly? Round to two decimal places.`,
      hint: 'Solve $\\left(1+\\frac{i_{\\mathrm{nom}}}{12}\\right)^{12}=1+i_{\\mathrm{eff}}$ for $i_{\\mathrm{nom}}$.',
      steps: [`$1+\\frac{i}{12}=(1.0${eff})^{1/12}$.`, `$i=${r2(nom)}\\%$.`] };
  }

  function genAnnuityFv(kp) {
    const k = wantKp(1, kp);
    const x = pick([500, 800, 1000, 1200]), i = pick([0.08, 0.1, 0.12]), n = pick([4, 5, 6]);
    const F = x * (Math.pow(1 + i, n) - 1) / i;
    if (k === 0) {
      return { type: 'num', val: F, ans: String(r2(F)), ansTex: money(F), tol: 0.1,
        prompt: `R${x} is deposited at the end of each year for $${n}$ years into an account that earns $${r2(i * 100)}\\%$ per annum compounded annually. Find the future value of the annuity.`,
        hint: '$F=x\\dfrac{(1+i)^n-1}{i}$.',
        steps: [`$F=${x}\\dfrac{(1+${r2(i)})^{${n}}-1}{${r2(i)}}=${money(F)}$.`] };
    }
    const target = Math.round(F / 50) * 50;
    // solve x from F = x * factor
    const factor = (Math.pow(1 + i, n) - 1) / i;
    const pay = target / factor;
    return { type: 'num', val: pay, ans: String(r2(pay)), ansTex: money(pay), tol: 0.1,
      prompt: `What equal annual payment, made at the end of each year for $${n}$ years, will grow to R${target} at $${r2(i * 100)}\\%$ per annum compounded annually?`,
      hint: 'Solve $F=x\\dfrac{(1+i)^n-1}{i}$ for $x$.',
      steps: [`$x=\\dfrac{${target}\\cdot ${r2(i)}}{(1+${r2(i)})^{${n}}-1}=${money(pay)}$.`] };
  }

  function genAnnuityPv(kp) {
    const k = wantKp(1, kp);
    const x = pick([800, 1000, 1500, 2000]), i = pick([0.08, 0.1, 0.12]), n = pick([4, 5, 6]);
    const P = x * (1 - Math.pow(1 + i, -n)) / i;
    if (k === 0) {
      return { type: 'num', val: P, ans: String(r2(P)), ansTex: money(P), tol: 0.1,
        prompt: `A loan is repaid by annual payments of R${x} at the end of each year for $${n}$ years. Interest is $${r2(i * 100)}\\%$ per annum compounded annually. Find the present value of the loan.`,
        hint: '$P=x\\dfrac{1-(1+i)^{-n}}{i}$.',
        steps: [`$P=${x}\\dfrac{1-(1+${r2(i)})^{-${n}}}{${r2(i)}}=${money(P)}$.`] };
    }
    // outstanding balance after k years: remaining n-k payments
    const paid = Math.min(2, n - 2);
    const bal = x * (1 - Math.pow(1 + i, -(n - paid))) / i;
    return { type: 'num', val: bal, ans: String(r2(bal)), ansTex: money(bal), tol: 0.1,
      prompt: `A loan is repaid by annual payments of R${x} for $${n}$ years at $${r2(i * 100)}\\%$ per annum compounded annually. Find the outstanding balance immediately after the $${paid}$th payment.`,
      hint: 'The balance equals the present value of the remaining ${n - paid} payments.',
      steps: [`${n - paid} payments remain.`, `$B=${x}\\dfrac{1-(1+${r2(i)})^{-${n - paid}}}{${r2(i)}}=${money(bal)}$.`] };
  }

  function genFinanceN(kp) {
    const k = wantKp(1, kp);
    const P = pick([2000, 4000, 5000]), i = pick([0.08, 0.1]), n = pick([3, 4, 5, 6]);
    if (k === 0) {
      const A = Math.round(P * Math.pow(1 + i, n));
      // n = log(A/P)/log(1+i) should be very close to n
      const nCalc = Math.log(A / P) / Math.log(1 + i);
      return { type: 'num', val: n, ans: String(n), ansTex: String(n), tol: 0.15,
        prompt: `R${P} grows to R${A} at $${r2(i * 100)}\\%$ per annum compounded annually. How many years does this take? Give $n$ as a whole number.`,
        hint: 'Solve $A=P(1+i)^n$ using logarithms: $n=\\log(A/P)/\\log(1+i)$.',
        steps: [`$n=\\dfrac{\\log(${A}/${P})}{\\log(1+${r2(i)})}\\approx${r2(nCalc)}$.`, `So $n=${n}$ years.`] };
    }
    const A1 = P * Math.pow(1.08, 4), A2 = P * (1 + 0.1 * 4);
    const better = A1 > A2 ? 'compound 8%' : 'simple 10%';
    return { type: 'mc', options: [
      { tex: `Compound interest at $8\\%$ for 4 years, amount ${money(A1)}`, ok: A1 > A2 },
      { tex: `Simple interest at $10\\%$ for 4 years, amount ${money(A2)}`, ok: A2 > A1 },
      { tex: 'The two amounts are always equal', ok: false },
      { tex: 'Simple interest is always better if the rate is higher', ok: false },
    ], prompt: `R${P} can be invested for $4$ years at $8\\%$ compounded annually, or at $10\\%$ simple interest. Which option gives the larger amount?`,
      hint: 'Compute both accumulated amounts and compare.',
      steps: [`Compound: $${P}(1.08)^4=${money(A1)}$.`, `Simple: $${P}(1+0.1\\cdot 4)=${money(A2)}$.`, `The larger is ${money(Math.max(A1, A2))}.`],
      ans: better, ansTex: better };
  }

  // ---- Functions / graphs ----
  function genHyperbola(kp) {
    const k = wantKp(1, kp);
    const a = pick([1, 2, -1, -2, 3]), p = Rnz(-4, 4), q = Rnz(-4, 4);
    if (k === 0) {
      return { type: 'fields', fields: [
        { label: 'p', name: 'p', ans: p },
        { label: 'q', name: 'q', ans: q },
      ], prompt: `The hyperbola $y=\\dfrac{${a}}{x${sg(p)}}${sg(q)}$ has vertical asymptote $x=-p$ and horizontal asymptote $y=q$. State $p$ and $q$.`,
        hint: 'The vertical asymptote is $x=-p$; the horizontal is $y=q$.',
        steps: [`Vertical: $x=${-p}$, so $p=${p}$.`, `Horizontal: $y=${q}$.`],
        ans: `${p}, ${q}`, ansTex: `p=${p},\\;q=${q}` };
    }
    const xInt = a / p !== 0 && p !== 0 ? frac(-a - q * p, q) : null;
    // x-intercept: 0 = a/(x+p)+q => a/(x+p)=-q => x+p = a/(-q) if q!==0
    if (q === 0) {
      return { type: 'mc', options: [
        { tex: 'There is no $x$-intercept (the graph never crosses the $x$-axis).', ok: true },
        { tex: `The $x$-intercept is $x=${-p}$.`, ok: false },
        { tex: 'The $x$-intercept is $x=0$.', ok: false },
        { tex: `The $y$-intercept is $y=${a}$.`, ok: false },
      ], prompt: `For $y=\\dfrac{${a}}{x${sg(p)}}$, which statement is true?`,
        hint: 'If $q=0$, $y=0$ would require $a=0$.',
        steps: ['$y=0$ would need the numerator to be $0$, but $a\\ne 0$. There is no $x$-intercept.'],
        ans: 'no x-intercept', ansTex: '\\text{no }x\\text{-intercept}' };
    }
    const xi = frac(-a - q * p, q); // 0=a/(x+p)+q => a = -q(x+p) => x = -a/q - p
    return { type: 'num', exact: true, val: xi.v, ans: xi.txt, ansTex: xi.tex,
      prompt: `Find the $x$-intercept of $y=\\dfrac{${a}}{x${sg(p)}}${sg(q)}$.`,
      hint: 'Set $y=0$ and solve for $x$.',
      steps: [`$0=\\dfrac{${a}}{x${sg(p)}}${sg(q)}$, so $\\dfrac{${a}}{x${sg(p)}}=${-q}$.`, `$x=${xi.tex}$.`] };
  }

  function genExpGraph(kp) {
    const k = wantKp(2, kp);
    if (k === 2) {
      // TOG-41: a parameter from a point on the graph (the most common exam part on this graph).
      if (Math.random() < 0.5) {
        let b, x0;
        do { b = R(2, 6); x0 = R(2, 4); } while (b ** x0 > 700);
        const y0 = b ** x0;
        return { type: 'num', exact: true, val: b, ans: String(b), ansTex: String(b),
          prompt: `The graph of $f(x)=k^{x}$, with $k>0$, passes through the point $(${x0}\\,;\\,${y0})$. Find $k$.`,
          hint: 'Substitute the point: the $x$-value goes in the exponent and the $y$-value is $f(x)$.',
          steps: [`$${y0}=k^{${x0}}$ (substitute the point).`, `$k^{${x0}}=${b}^{${x0}}$, and $k>0$, so $k=${b}$.`] };
      }
      const b = pick([2, 3]), q = Rnz(-4, 4);
      let r; do { r = R(-6, 6); } while (r === q || r === q + 0);
      const pv = r - q;
      return { type: 'num', exact: true, val: pv, ans: String(pv), ansTex: String(pv),
        prompt: `The graph of $g(x)=p\\cdot ${b}^{x}+q$ has a horizontal asymptote $y=${q}$ and cuts the $y$-axis at $(0\\,;\\,${r})$. Find $p$.`,
        hint: 'The asymptote gives $q$. Then substitute $(0;\\,y)$: $' + b + '^0=1$.',
        steps: [`Asymptote $y=${q}$, so $q=${q}$.`, `$${r}=p\\cdot ${b}^{0}${sg(q)}=p${sg(q)}$, so $p=${pv}$.`] };
    }
    const a = pick([2, 3, 1 / 2]), q = Rnz(-3, 3);
    const aTex = a === 1 / 2 ? '\\frac{1}{2}' : String(a);
    if (k === 0) {
      return { type: 'num', val: q, ans: String(q), ansTex: String(q),
        prompt: `The graph of $y=${aTex}^{x}${sg(q)}$ has a horizontal asymptote $y=\\dots$. State that value.`,
        hint: 'As $x\\to\\pm\\infty$, an exponential $a^x$ approaches $0$ on one side, so the asymptote is $y=q$.',
        steps: [`$y=${aTex}^{x}+(${q})$ approaches $y=${q}$.`] };
    }
    const yInt = 1 + q;
    return { type: 'num', val: yInt, ans: String(yInt), ansTex: String(yInt),
      prompt: `Find the $y$-intercept of $y=${aTex}^{x}${sg(q)}$.`,
      hint: 'Set $x=0$. $a^0=1$.',
      steps: [`$y=${aTex}^{0}${sg(q)}=1${sg(q)}=${yInt}$.`] };
  }

  function genLogGraph(kp) {
    const k = wantKp(1, kp);
    const a = pick([2, 3, 10]), q = R(-3, 3), p = Rnz(-3, 3);
    if (k === 0) {
      return { type: 'num', val: p, ans: String(p), ansTex: `x=${p}`,
        prompt: `The graph of $y=\\log_{${a}}(x${sg(-p)})${q ? sg(q) : ''} has a vertical asymptote. State its equation as the $x$-value of the asymptote.`,
        hint: 'The argument of the log is zero on the vertical asymptote: $x-p=0$.',
        steps: [`$x-${p}=0$, so $x=${p}$.`] };
    }
    // x-intercept: 0 = log_a(x-p)+q => log_a(x-p)=-q => x-p = a^{-q}
    const arg = Math.pow(a, -q);
    const xInt = arg + p;
    return { type: 'num', val: xInt, ans: String(xInt), ansTex: String(xInt), exact: arg === Math.round(arg),
      tol: 0.01,
      prompt: `Find the $x$-intercept of $y=\\log_{${a}}(x${sg(-p)})${q ? sg(q) : ''}.`,
      hint: 'Set $y=0$ and rewrite in exponential form.',
      steps: [`$\\log_{${a}}(x${sg(-p)})=${-q}$, so $x${sg(-p)}=${a}^{${-q}}=${arg}$.`, `$x=${xInt}$.`] };
  }

  function genCubicGraph(kp) {
    const k = wantKp(1, kp);
    const r1 = Rnz(-4, -1), r2 = 0, r3 = R(1, 4);
    // y = (x-r1)x(x-r3) = x^3 - (r1+r3)x^2 + r1 r3 x
    if (k === 0) {
      return { type: 'set', exact: true, vals: [r1, r2, r3], ans: `${r1}, 0, ${r3}`, ansTex: `x=${r1},\\;0,\\;${r3}`,
        prompt: `Find the $x$-intercepts of $y=(x${sg(-r1)})x(x${sg(-r3)})$.`,
        hint: 'A product is zero when one of the factors is zero.',
        steps: [`$x=${r1}$, $x=0$ or $x=${r3}$.`] };
    }
    const yInt = 0; // has x factor
    const lead = 1;
    return { type: 'mc', options: [
      { tex: 'The graph cuts the $x$-axis at three points and passes through the origin.', ok: true },
      { tex: 'The graph never cuts the $x$-axis.', ok: false },
      { tex: 'The graph is a parabola.', ok: false },
      { tex: `There is a horizontal asymptote $y=0$.`, ok: false },
    ], prompt: `Which statement is true of $y=(x${sg(-r1)})x(x${sg(-r3)})$?`,
      hint: 'A cubic of this form has three real intercepts and no asymptotes.',
      steps: [`Intercepts $x=${r1},\\,0,\\,${r3}$. It is a cubic, not a parabola, and polynomials have no horizontal asymptotes.`],
      ans: 'three intercepts through origin', ansTex: '\\text{three intercepts}' };
  }

  // ---- Calculus ----
  function genAvgGradient(kp) {
    const k = wantKp(1, kp);
    const a = Rnz(-3, 4), b = Rnz(-5, 5), c = R(-6, 6);
    const f = x => a * x * x + b * x + c;
    const x1 = R(-3, 1), x2 = x1 + R(1, 3);
    const g = (f(x2) - f(x1)) / (x2 - x1);
    if (k === 0) {
      return { type: 'num', exact: true, val: g, ans: String(g), ansTex: String(g),
        prompt: `Find the average gradient of $f(x)=${poly([a, b, c])}$ between $x=${x1}$ and $x=${x2}$.`,
        hint: 'Average gradient is $\\dfrac{f(x_2)-f(x_1)}{x_2-x_1}$.',
        steps: [`$f(${x1})=${f(x1)}$, $f(${x2})=${f(x2)}$.`, `$\\dfrac{${f(x2)}-(${f(x1)})}{${x2 - x1}}=${g}$.`] };
    }
    // limit of average gradient as h->0 for f=x^2 at x=2 is 4
    const x0 = R(1, 5);
    return { type: 'num', val: 2 * a * x0 + b, ans: String(2 * a * x0 + b), ansTex: String(2 * a * x0 + b),
      prompt: `For $f(x)=${poly([a, b, c])}$, the average gradient from $x=${x0}$ to $x=${x0}+h$ approaches which number as $h\\to 0$?`,
      hint: `This limit is $f'(${x0})$. For a quadratic, $f'(x)=${2 * a}x${sg(b)}$.`,
      steps: [`$\\dfrac{f(${x0}+h)-f(${x0})}{h}\\to f'(${x0})=${2 * a}(${x0})${sg(b)}=${2 * a * x0 + b}$.`] };
  }

  function genFirstPrinciples(kp) {
    const k = wantKp(2, kp);
    if (k === 0) {
      const a = Rnz(1, 5), x0 = R(-4, 4);
      const fp = 2 * a * x0;
      return { type: 'num', val: fp, ans: String(fp), ansTex: String(fp),
        prompt: `Use first principles to find $f'(${x0})$ if $f(x)=${a === 1 ? '' : a}x^2$.`,
        hint: "$f'(x)=\\lim_{h\\to 0}\\dfrac{f(x+h)-f(x)}{h}$. Expand the numerator and then let $h\\to 0$.",
        steps: [`$f(${x0}+h)-f(${x0})=${a}(${x0}+h)^2-${a}(${x0})^2=${a}(2(${x0})h+h^2)$.`, `$\\dfrac{f(${x0}+h)-f(${x0})}{h}=${2 * a * x0}+${a}h\\to ${fp}$ as $h\\to 0$.`] };
    }
    if (k === 1) {
      const a = pick([1, 2]), x0 = R(1, 3);
      const fp = 3 * a * x0 * x0;
      const coef = a === 1 ? '' : String(a);
      return { type: 'num', val: fp, ans: String(fp), ansTex: String(fp),
        prompt: `Use first principles to find $f'(${x0})$ if $f(x)=${coef}x^3$.`,
        hint: 'Expand $(x+h)^3=x^3+3x^2h+3xh^2+h^3$.',
        steps: [`$f(${x0}+h)-f(${x0})=${a}\\big(3(${x0})^2h+3(${x0})h^2+h^3\\big)$.`, `Divide by $h$ and let $h\\to 0$: $f'(${x0})=${fp}$.`] };
    }
    const x0 = pick([1, 2, 1 / 2]);
    const fp = -1 / (x0 * x0);
    const xTex = x0 === 1 / 2 ? '\\frac{1}{2}' : String(x0);
    const f = frac(-1, x0 === 1 / 2 ? 1 : x0 * x0); // for 1/2, -1/(1/4)=-4
    const val = fp;
    const ans = x0 === 1 / 2 ? '-4' : frac(-1, x0 * x0).txt;
    const ansTex = x0 === 1 / 2 ? '-4' : frac(-1, x0 * x0).tex;
    return { type: 'num', exact: true, val, ans, ansTex,
      prompt: `Use first principles to find $f'\\left(${xTex}\\right)$ if $f(x)=\\dfrac{1}{x}$.`,
      hint: '$f(x+h)-f(x)=\\dfrac{1}{x+h}-\\dfrac{1}{x}=\\dfrac{-h}{x(x+h)}$.',
      steps: [`$\\dfrac{f(x+h)-f(x)}{h}=\\dfrac{-1}{x(x+h)}\\to -\\dfrac{1}{x^2}$ as $h\\to 0$.`, `$f'\\left(${xTex}\\right)=${ansTex}$.`] };
  }

  // TOG-41: part 2 now also rewrites roots and squared binomials; cached items are retired by genRev.
  const genPowerRule = kp => Object.assign(genPowerRuleItem(kp), { genRev: 'pr-v2' });
  function genPowerRuleItem(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const a = Rnz(-4, 5), n = R(2, 6), b = Rnz(-5, 5);
      const deriv = Array(n).fill(0);
      deriv[0] = a * n;
      deriv[n - 1] = b;
      return { type: 'expr', var: 'x', sample: [0.5, 2.5], ans: `${a * n}*x^${n - 1}+(${b})`,
        ansTex: poly(deriv),
        prompt: `Differentiate $f(x)=${a}x^{${n}}${sg(b)}x$.`,
        hint: "If $f(x)=ax^n$ then $f'(x)=anx^{n-1}$.",
        steps: [`$f'(x)=${poly(deriv)}$.`] };
    }
    // rewrite a root, a reciprocal power or a squared binomial as powers of x, then differentiate
    const kind = R(0, 2);
    if (kind === 1) {
      // c·(q-th root of x^p) = c·x^(p/q): the exam form in Paper 1 (sqrt(x^3), cube root of x^2)
      let p, q;
      do { q = pick([2, 3, 5]); p = R(1, 4); } while (gcd(p, q) !== 1 || p === q);
      const c = pick([1, 1, 2, 3, -1]);
      const e = frac(p, q), d = frac(p - q, q), coef = frac(c * p, q);
      const root = q === 2 ? `\\sqrt{x${p === 1 ? '' : `^{${p}}`}}` : `\\sqrt[${q}]{x${p === 1 ? '' : `^{${p}}`}}`;
      const lead = c === 1 ? '' : c === -1 ? '-' : String(c);
      const cTex = coef.d === 1 ? (coef.n === 1 ? '' : coef.n === -1 ? '-' : String(coef.n)) : `${coef.n < 0 ? '-' : ''}\\frac{${Math.abs(coef.n)}}{${coef.d}}`;
      return { type: 'expr', var: 'x', sample: [1, 3], ans: `(${coef.n}/${coef.d})*x^(${d.n}/${d.d})`,
        ansTex: `${cTex}x^{${d.tex}}`,
        prompt: `Differentiate $f(x)=${lead}${root}$ after rewriting it as a power of $x$.`,
        hint: 'The root becomes the denominator of the exponent: $\\sqrt[q]{x^p}=x^{p/q}$.',
        steps: [`$f(x)=${lead}x^{${e.tex}}$.`, `$f'(x)=${lead === '-' ? '-' : lead}${lead && lead !== '-' ? '\\cdot' : ''}${e.tex}\\,x^{${e.tex}-1}=${cTex}x^{${d.tex}}$.`] };
    }
    if (kind === 2) {
      // (x^a ± 1/x^a)^2: expand first, there is no product rule in CAPS
      const a = R(1, 2), plus = Math.random() < 0.5;
      const inner = a === 1 ? `x${plus ? '+' : '-'}\\dfrac{1}{x}` : `x^{2}${plus ? '+' : '-'}\\dfrac{1}{x^{2}}`;
      const m = 2 * a;
      return { type: 'expr', var: 'x', sample: [1, 3], ans: `${m}*x^${m - 1}-${m}*x^(${-m - 1})`,
        ansTex: `${m}x^{${m - 1}}-${m}x^{${-m - 1}}`,
        prompt: `Differentiate $y=\\left(${inner}\\right)^{2}$. Expand first.`,
        hint: 'Square the bracket, write $\\frac{1}{x^n}$ as $x^{-n}$, then use the power rule on each term.',
        steps: [`$y=x^{${m}}${plus ? '+' : '-'}2+x^{${-m}}$.`, `$\\dfrac{dy}{dx}=${m}x^{${m - 1}}-${m}x^{${-m - 1}}$.`] };
    }
    const n = pick([2, 3, 4]);
    return { type: 'expr', var: 'x', sample: [1, 3], ans: `${-n}*x^${-n - 1}`,
      ansTex: `-${n}x^{-${n + 1}}`,
      prompt: `Differentiate $f(x)=\\dfrac{1}{x^{${n}}}$ after rewriting it as a power.`,
      hint: '$x^{-n}$ differentiates to $-n x^{-n-1}$.',
      steps: [`$f(x)=x^{-${n}}$.`, `$f'(x)=-${n}x^{-${n + 1}}$.`] };
  }

  function genTangentCalc(kp) {
    const k = wantKp(1, kp);
    const a = pick([1, 2, -1]), b = Rnz(-4, 4), c = R(-6, 6), x0 = R(-3, 3);
    // f = a x^2 + b x + c, f' = 2a x + b, tangent: y - f(x0) = f'(x0)(x-x0)
    const fp = 2 * a * x0 + b, y0 = a * x0 * x0 + b * x0 + c;
    if (k === 0) {
      // ask gradient of tangent
      return { type: 'num', val: fp, ans: String(fp), ansTex: String(fp),
        prompt: `Find the gradient of the tangent to $f(x)=${poly([a, b, c])}$ at $x=${x0}$.`,
        hint: "The gradient is $f'(a)$ at $x=a$.",
        steps: [`$f'(x)=${2 * a}x${sg(b)}$.`, `$f'(${x0})=${fp}$.`] };
    }
    // y-intercept of the tangent line: y = fp x + q, q = y0 - fp x0
    const q = y0 - fp * x0;
    return { type: 'eqn', lhs: 'y', rhs: `${fp}*x+(${q})`, vars: ['x', 'y'],
      ans: `y=${fp}x${sg(q)}`, ansTex: `y=${fp}x${sg(q)}`,
      prompt: `Find the equation of the tangent to $f(x)=${poly([a, b, c])}$ at $x=${x0}$.`,
      hint: 'A point on the tangent is $(a,f(a))$, and the gradient is $f\'(a)$.',
      steps: [`$f(${x0})=${y0}$, $f'(${x0})=${fp}$.`, `$y-${y0}=${fp}(x-${x0})$, so $y=${fp}x${sg(q)}$.`] };
  }

  function genCubicDerivative(kp) {
    const k = wantKp(1, kp);
    // f = x^3 + p x^2 + q x, choose turning points at integers
    const r = Rnz(-3, -1), s = R(1, 4);
    // f' = 3(x-r)(x-s) = 3(x^2-(r+s)x+rs), f = x^3 - 3(r+s)/2? Wait
    // f' = 3x^2 - 3(r+s)x + 3rs, f = x^3 - (3/2)(r+s)x^2 + 3rs x  -- half integer if r+s odd
    // pick r,s same parity so r+s even
    const r2 = R(-3, 0), s2 = r2 + 2 * R(1, 3);
    const A = -(3 / 2) * (r2 + s2); // may be int
    if (Math.abs(A - Math.round(A)) > 1e-9) return genCubicDerivative(kp);
    const B = 3 * r2 * s2;
    const ftex = poly([1, A, B, 0]);
    if (k === 0) {
      return { type: 'set', exact: true, vals: [r2, s2], ans: `${r2}, ${s2}`, ansTex: `x=${r2},\\;x=${s2}`,
        prompt: `Find the $x$-values of the stationary points of $f(x)=${ftex}$.`,
        hint: 'Solve $f\'(x)=0$.',
        steps: [`$f'(x)=3x^2${sg(2 * A)}x${sg(B)}$.`, `$f'(x)=3(x-(${r2}))(x-(${s2}))=0$, so $x=${r2}$ or $x=${s2}$.`] };
    }
    // nature at the left turning point: second derivative 6x + 2A, or first derivative sign
    const f2left = 6 * r2 + 2 * A;
    const nature = f2left > 0 ? 'local minimum' : 'local maximum';
    return { type: 'mc', options: [
      { tex: `A local maximum at $x=${r2}$`, ok: nature === 'local maximum' },
      { tex: `A local minimum at $x=${r2}$`, ok: nature === 'local minimum' },
      { tex: `A point of inflection only, not stationary, at $x=${r2}$`, ok: false },
      { tex: `No stationary point at $x=${r2}$`, ok: false },
    ], prompt: `For $f(x)=${ftex}$, what happens at $x=${r2}$?`,
      hint: "$f''(x)$ (or a sign chart of $f'$) tells a local max from a local min.",
      steps: [`$f''(x)=6x${sg(2 * A)}$, so $f''(${r2})=${f2left}$.`, f2left > 0 ? 'Positive: local minimum.' : 'Negative: local maximum.'],
      ans: nature, ansTex: nature };
  }

  function genDerivativeGraph(kp) {
    const k = wantKp(1, kp);
    const a = R(1, 4);
    // f(x)=(x-a)^2 = x^2 - 2a x + a^2, f' = 2x-2a, zero at a, negative left, positive right
    if (k === 0) {
      return { type: 'num', val: a, ans: String(a), ansTex: String(a),
        prompt: `$f(x)=(x-${a})^2$. Where does the graph of $y=f'(x)$ cut the $x$-axis?`,
        hint: "$f'(x)=2(x-a)$.",
        steps: [`$f'(x)=2x-${2 * a}$.`, `$f'(x)=0$ at $x=${a}$.`] };
    }
    return { type: 'mc', options: [
      { tex: `$f'(x)<0$ for $x<${a}$ and $f'(x)>0$ for $x>${a}$`, ok: true },
      { tex: `$f'(x)>0$ for all $x$`, ok: false },
      { tex: `$f'(x)<0$ for all $x\\ne ${a}$`, ok: false },
      { tex: `$f'(x)$ is a horizontal line`, ok: false },
    ], prompt: `For $f(x)=(x-${a})^2$, which statement about $f'$ is true?`,
      hint: 'A turning point that is a minimum has $f\'$ changing from negative to positive.',
      steps: [`$f'(x)=2(x-${a})$.`, `This is negative when $x<${a}$ and positive when $x>${a}$.`],
      ans: 'sign change - to +', ansTex: 'f\'\\text{ changes from }-\\text{ to }+' };
  }

  function genOptimisation(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const P = pick([20, 24, 32, 36, 40]);
      // rectangle perimeter P, max area A=x*(P/2-x), A'=P/2-2x=0, x=P/4, square, A=(P/4)^2
      const side = P / 4, A = side * side;
      return { type: 'num', val: A, ans: String(A), ansTex: String(A),
        prompt: `A rectangle has perimeter $${P}$. What is its maximum possible area?`,
        hint: 'Let one side be $x$. Then $A=x\\big(\\frac{P}{2}-x\\big)$. Differentiate and set $A\'=0$.',
        steps: [`$A=x\\big(${P / 2}-x\\big)$, $A'=${P / 2}-2x=0$, so $x=${side}$.`, `The maximum area is $${side}\\times${side}=${A}$.`] };
    }
    const lo = R(2, 5), hi = lo + R(6, 12);
    // open at x=lo and x=hi, wire? Number is split into two positives x+(s-x)=s, product max at half
    const s = lo + hi; // not used
    // A box from a 12cm square, corners x, volume x(12-2x)^2, messy.
    // Simpler: number = 20 = x+(20-x), product max 100
    const s2 = pick([10, 16, 20, 24]);
    const maxP = (s2 / 2) * (s2 / 2);
    return { type: 'num', val: maxP, ans: String(maxP), ansTex: String(maxP),
      prompt: `Two non-negative numbers add to $${s2}$. What is their maximum possible product?`,
      hint: 'Let the numbers be $x$ and $s-x$. Then $P=x(s-x)$. Set $P\'=0$.',
      steps: [`$P=x(${s2}-x)$, $P'=${s2}-2x=0$, so $x=${s2 / 2}$.`, `The maximum product is $${maxP}$.`] };
  }

  // ---- Probability / counting ----
  function genVenn(kp) {
    const k = wantKp(1, kp);
    const a = pick([0.3, 0.4, 0.5, 0.6]), b = pick([0.2, 0.3, 0.4, 0.5]), both = pick([0.1, 0.15, 0.2]);
    if (both >= Math.min(a, b) - 1e-9) return genVenn(kp);
    if (k === 0) {
      const u = a + b - both;
      return { type: 'num', val: u, ans: dec(u), ansTex: dec(u), exact: false, tol: 0.001,
        prompt: `If $P(A)=${a}$, $P(B)=${b}$ and $P(A\\cap B)=${both}$, find $P(A\\cup B)$.`,
        hint: '$P(A\\cup B)=P(A)+P(B)-P(A\\cap B)$.',
        steps: [`$P(A\\cup B)=${a}+${b}-${both}=${r2(u)}$.`] };
    }
    const comp = r2(1 - a);
    return { type: 'num', val: comp, ans: String(comp), ansTex: String(comp), tol: 0.001,
      prompt: `If $P(A)=${a}$, find $P(A')$.`,
      hint: "$P(A')=1-P(A)$.",
      steps: [`$P(A')=1-${a}=${comp}$.`] };
  }

  function genDepIndep(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const a = pick([0.2, 0.25, 0.4, 0.5]), b = pick([0.2, 0.4, 0.5]);
      const p = a * b;
      return { type: 'num', val: p, ans: dec(p), ansTex: dec(p), tol: 0.001,
        prompt: `Events $A$ and $B$ are independent, with $P(A)=${a}$ and $P(B)=${b}$. Find $P(A\\cap B)$.`,
        hint: 'Independent events satisfy $P(A\\cap B)=P(A)P(B)$.',
        steps: [`$P(A\\cap B)=${a}\\times${b}=${r2(p)}$.`] };
    }
    // without replacement:  bag of R red and B blue, two draws, P both red
    const red = pick([3, 4, 5]), blue = pick([2, 3, 4, 5]), tot = red + blue;
    const p = (red / tot) * ((red - 1) / (tot - 1));
    const f = frac(red * (red - 1), tot * (tot - 1));
    return { type: 'num', exact: true, val: f.v, ans: f.txt, ansTex: f.tex,
      prompt: `A bag contains $${red}$ red and $${blue}$ blue balls. Two balls are drawn without replacement. Find the probability that both are red.`,
      hint: 'The second probability is a new fraction, because one red ball has already been removed.',
      steps: [`$P=\\dfrac{${red}}{${tot}}\\times\\dfrac{${red - 1}}{${tot - 1}}=${f.tex}$.`] };
  }

  function genTreesTables(kp) {
    const k = wantKp(1, kp);
    const p = pick([0.2, 0.3, 0.4]), q = pick([0.1, 0.2, 0.25]);
    // two stage: P(A)=p, then P(B|A)=q, find P(A and B)
    if (k === 0) {
      const v = p * q;
      return { type: 'num', val: v, ans: dec(v), ansTex: dec(v), tol: 0.001,
        prompt: `On a tree diagram, $P(A)=${p}$ and $P(B\\mid A)=${q}$. Find $P(A\\cap B)$.`,
        hint: 'Multiply along the branches: $P(A\\cap B)=P(A)\\,P(B\\mid A)$.',
        steps: [`$P(A\\cap B)=${p}\\times${q}=${r2(v)}$.`] };
    }
    // two-way table: 80 people, 30 like tea, 40 like coffee, 15 like both. P(tea only)
    const n = pick([80, 100, 60]), tea = pick([25, 30, 35]), coffee = pick([30, 40, 45]), both = pick([10, 12, 15]);
    if (both > tea || both > coffee || tea + coffee - both > n) return genTreesTables(kp);
    const teaOnly = tea - both;
    const f = frac(teaOnly, n);
    return { type: 'num', exact: true, val: f.v, ans: f.txt, ansTex: f.tex,
      prompt: `In a group of $${n}$ people, $${tea}$ like tea, $${coffee}$ like coffee and $${both}$ like both. A person is chosen at random. Find the probability that the person likes tea but not coffee.`,
      hint: 'Tea only is $n(\\text{tea})-n(\\text{both})$.',
      steps: [`Tea only: $${tea}-${both}=${teaOnly}$.`, `$P=\\dfrac{${teaOnly}}{${n}}=${f.tex}$.`] };
  }

  function genCounting(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const a = R(3, 6), b = R(2, 5);
      const v = a * b;
      return { type: 'num', val: v, ans: String(v), ansTex: String(v),
        prompt: `A menu has $${a}$ starters and $${b}$ mains. How many two-course meals (one starter and one main) are possible?`,
        hint: 'The fundamental counting principle: multiply the choices.',
        steps: [`$${a}\\times${b}=${v}$.`] };
    }
    const n = pick([4, 5, 6, 7]);
    let fact = 1; for (let i = 2; i <= n; i++) fact *= i;
    return { type: 'num', val: fact, ans: String(fact), ansTex: String(fact),
      prompt: `In how many orders can $${n}$ distinct books be arranged on a shelf?`,
      hint: '$n$ distinct objects can be arranged in $n!$ ways.',
      steps: [`$${n}!=${fact}$.`] };
  }

  function genWordArrangements(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const words = [['MATHS', 5, 1], ['PRIME', 5, 1], ['LOGS', 4, 1], ['CUBIC', 5, 1]];
      const [w, n] = pick(words);
      let fact = 1; for (let i = 2; i <= n; i++) fact *= i;
      return { type: 'num', val: fact, ans: String(fact), ansTex: String(fact),
        prompt: `How many distinct arrangements of the letters of ${w} are there? (All letters are different.)`,
        hint: 'For $n$ distinct letters the number is $n!$.',
        steps: [`$${n}!=${fact}$.`] };
    }
    const words = [['LEVEL', 5, 2, 2], ['STATS', 5, 2, 2], ['TEETH', 5, 2, 1]];
    // LEVEL: L2 E2 V1 → 5!/(2!2!)=30; STATS: S2 T2 A1=30; TEETH: T2 E2 H1=30
    const [w, n, r1, r2] = pick([['LEVEL', 5, 2, 2], ['STATS', 5, 2, 2], ['TOOTS', 5, 2, 2]]);
    const val = 30;
    return { type: 'num', val, ans: '30', ansTex: '30',
      prompt: `How many distinct arrangements of the letters of ${w} are there?`,
      hint: 'Divide $n!$ by the factorial of each repeated letter\'s frequency.',
      steps: [`$${n}!/(2!\\,2!)=120/4=30$.`] };
  }

  function genCountProb(kp) {
    const k = wantKp(1, kp);
    const n = pick([5, 6, 7]);
    let fact = 1; for (let i = 2; i <= n; i++) fact *= i;
    if (k === 0) {
      // n people in a row, P(two particular stand together) = 2*(n-1)! / n! = 2/n
      const f = frac(2, n);
      return { type: 'num', exact: true, val: f.v, ans: f.txt, ansTex: f.tex,
        prompt: `$${n}$ distinct people line up at random. Find the probability that two particular people stand next to each other.`,
        hint: 'Treat the pair as a single block ($2(n-1)!$ arrangements) over $n!$ equally likely lines.',
        steps: [`Favourable: $2\\cdot${n - 1}!=${2 * fact / n}$. Total: $${n}!=${fact}$.`, `$P=\\dfrac{2}{${n}}=${f.tex}$.`] };
    }
    const f = frac(1, n);
    return { type: 'num', exact: true, val: f.v, ans: f.txt, ansTex: f.tex,
      prompt: `$${n}$ distinct people line up at random. Find the probability that a particular person is at the left-hand end.`,
      hint: 'That person is equally likely to be in any of the $n$ positions.',
      steps: [`$P=\\dfrac{1}{${n}}$.`] };
  }

  // ---- Statistics ----
  function fiveNum(list) {
    const a = list.slice().sort((x, y) => x - y);
    const mid = arr => arr.length % 2 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
    const n = a.length, half = Math.floor(n / 2);
    const lower = a.slice(0, n % 2 ? half : half);
    const upper = a.slice(n % 2 ? half + 1 : half);
    return { min: a[0], q1: mid(lower), med: mid(a), q3: mid(upper), max: a[a.length - 1], sorted: a };
  }
  function genFiveNumber(kp) {
    const k = wantKp(1, kp);
    const base = [2, 4, 5, 7, 8, 10, 12, 15, 18];
    const shift = R(0, 5);
    const data = base.map(x => x + shift);
    const fn = fiveNum(data);
    if (k === 0) {
      return { type: 'tuple', vals: [fn.min, fn.q1, fn.med, fn.q3, fn.max],
        ans: `${fn.min}; ${fn.q1}; ${fn.med}; ${fn.q3}; ${fn.max}`,
        ansTex: `${fn.min};\\,${fn.q1};\\,${fn.med};\\,${fn.q3};\\,${fn.max}`,
        prompt: `Find the five-number summary (minimum, $Q_1$, median, $Q_3$, maximum) of $$${data.join(',\\;')}$$.`,
        hint: 'Order the data. The median splits the list. $Q_1$ is the median of the lower half, $Q_3$ of the upper half (do not include the overall median in a half when $n$ is odd).',
        steps: [`Ordered: $${fn.sorted.join(',\\;')}$.`, `$Q_1=${fn.q1}$, median $=${fn.med}$, $Q_3=${fn.q3}$.`, `Summary: $${fn.min},\\,${fn.q1},\\,${fn.med},\\,${fn.q3},\\,${fn.max}$.`] };
    }
    const iqr = fn.q3 - fn.q1;
    return { type: 'num', val: iqr, ans: String(iqr), ansTex: String(iqr),
      prompt: `The five-number summary of a data set is $${fn.min},\\,${fn.q1},\\,${fn.med},\\,${fn.q3},\\,${fn.max}$. Find the interquartile range.`,
      hint: '$\\mathrm{IQR}=Q_3-Q_1$.',
      steps: [`$\\mathrm{IQR}=${fn.q3}-${fn.q1}=${iqr}$.`] };
  }

  function genHistograms(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      // generated bar heights; ask for a frequency in a class
      const freqs = [4, 6, 8, 5, 2];
      const i = R(0, 4);
      const lo = 10 * i, hi = lo + 10;
      const fig = svg(320, 160, (() => {
        let b = '<line x1="30" y1="130" x2="300" y2="130" stroke="currentColor"/><line x1="30" y1="20" x2="30" y2="130" stroke="currentColor"/>';
        freqs.forEach((f, j) => {
          const x = 40 + j * 50, h = f * 10;
          b += `<rect x="${x}" y="${130 - h}" width="40" height="${h}" fill="none" stroke="currentColor"/>`;
          b += N(x + 20, 148, String(10 * j), 0);
        });
        b += N(300, 148, '50', 0) + N(16, 20, 'f', 0);
        return b;
      })(), 'Histogram of equal-width classes $0$--, $10$--, $\\dots$');
      return { type: 'num', val: freqs[i], ans: String(freqs[i]), ansTex: String(freqs[i]),
        prompt: fig + `The histogram uses equal class widths of $10$. What is the frequency of the class $${lo}\\le x<${hi}$?`,
        hint: 'With equal class widths, frequency is the height of the bar.',
        steps: [`The bar for $${lo}$ to $${hi}$ has height $${freqs[i]}$.`] };
    }
    // skewness from a 5-number: if med closer to Q1, skewed right typically? Actually if med-Q1 < Q3-med, tail to the right.
    const left = pick([true, false]);
    const fn = left
      ? { min: 1, q1: 2, med: 3, q3: 7, max: 12 } // med-Q1=1, Q3-med=4, skewed right
      : { min: 1, q1: 5, med: 9, q3: 10, max: 11 }; // skewed left
    const ans = left ? 'skewed right (positively)' : 'skewed left (negatively)';
    return { type: 'mc', options: [
      { tex: 'skewed right (a longer tail to the right)', ok: left },
      { tex: 'skewed left (a longer tail to the left)', ok: !left },
      { tex: 'perfectly symmetric', ok: false },
      { tex: 'you can read a normal-curve percentage from the standard deviation alone', ok: false },
    ], prompt: `A data set has five-number summary $${fn.min},\\,${fn.q1},\\,${fn.med},\\,${fn.q3},\\,${fn.max}$. How is it skewed?`,
      hint: 'Compare $Q_3-\\mathrm{median}$ with $\\mathrm{median}-Q_1$. A longer upper half is skewed right. Do not invoke the normal curve.',
      steps: [`$\\mathrm{median}-Q_1=${fn.med - fn.q1}$, $Q_3-\\mathrm{median}=${fn.q3 - fn.med}$.`, left ? 'The upper half is longer: skewed right.' : 'The lower half is longer: skewed left.'],
      ans, ansTex: ans };
  }

  function genVarianceSd(kp) {
    const k = wantKp(1, kp);
    const data = pick([[2, 4, 6, 8], [1, 3, 5, 7, 9], [4, 4, 6, 10]]);
    const n = data.length, mean = data.reduce((a, b) => a + b, 0) / n;
    const popVar = data.reduce((a, x) => a + (x - mean) ** 2, 0) / n;
    const sd = Math.sqrt(popVar);
    if (k === 0) {
      return { type: 'num', val: popVar, ans: String(popVar), ansTex: String(popVar), exact: Number.isInteger(popVar), tol: 0.01,
        prompt: `Find the population variance $\\sigma^2$ of $$${data.join(',\\;')}$$.`,
        hint: 'CAPS uses $\\sigma^2=\\dfrac{1}{n}\\sum(x-\\bar x)^2$ (the population formula on the calculator).',
        steps: [`$\\bar x=${mean}$.`, `$\\sigma^2=\\dfrac{1}{${n}}\\sum(x-\\bar x)^2=${popVar}$.`] };
    }
    const lo = mean - sd, hi = mean + sd;
    const count = data.filter(x => x > lo - 1e-9 && x < hi + 1e-9).length;
    return { type: 'num', val: count, ans: String(count), ansTex: String(count),
      prompt: `For the data $$${data.join(',\\;')}$$, how many observations lie in the interval $(\\bar x-\\sigma,\\bar x+\\sigma)$?`,
      hint: 'First find $\\bar x$ and $\\sigma$, then count the points strictly? Include the endpoints in CAPS counting of this interval — count every data value that falls inside or on the endpoints.',
      steps: [`$\\bar x=${mean}$, $\\sigma=${r2(sd)}$.`, `The interval is $(${r2(lo)},\\,${r2(hi)})$.`, `${count} of the ${n} values fall in it.`] };
  }

  function genScatterLs(kp) {
    const k = wantKp(1, kp);
    // points with exact integer least-squares
    const pts = pick([
      [[1, 2], [2, 4], [3, 6]], // y=2x
      [[1, 1], [2, 3], [3, 5]], // y=2x-1
      [[0, 4], [1, 3], [2, 2]], // y=4-x
    ]);
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n;
    const my = pts.reduce((a, p) => a + p[1], 0) / n;
    const B = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    const A = my - B * mx;
    const list = pts.map(p => `(${p[0]};\\,${p[1]})`).join(',\\;');
    if (k === 0) {
      return { type: 'num', val: B, ans: String(B), ansTex: String(B),
        prompt: `Find the gradient $B$ of the least-squares line $\\hat y=A+Bx$ for the points $${list}$.`,
        hint: '$B=\\dfrac{\\sum(x-\\bar x)(y-\\bar y)}{\\sum(x-\\bar x)^2}$.',
        steps: [`$\\bar x=${mx}$, $\\bar y=${my}$.`, `$B=${B}$.`] };
    }
    const x0 = pts[pts.length - 1][0] + 1;
    const est = A + B * x0;
    return { type: 'num', val: est, ans: String(est), ansTex: String(est),
      prompt: `The least-squares line for $${list}$ is $\\hat y=${A}+${B}x$. Estimate $y$ at $x=${x0}$. Say in a step whether this is interpolation or extrapolation.`,
      hint: 'Substitute into $\\hat y=A+Bx$. Estimating past the data is extrapolation.',
      steps: [`$\\hat y=${A}+${B}(${x0})=${est}$.`, `$x=${x0}$ lies outside the data $x$-range, so this is extrapolation.`] };
  }

  function genCorrelation(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const r = pick([0.95, -0.92, 0.15, -0.2, 1, 0]);
      let ok, why;
      if (r === 1) { ok = 'perfect positive linear relationship'; why = '$r=1$ is a perfect positive linear relationship.'; }
      else if (r === 0) { ok = 'no linear relationship'; why = '$r=0$ means no linear relationship (there could still be a non-linear one).'; }
      else if (r >= 0.8) { ok = 'strong positive linear relationship'; why = '$r$ close to $1$: strong positive linear relationship.'; }
      else if (r <= -0.8) { ok = 'strong negative linear relationship'; why = '$r$ close to $-1$: strong negative linear relationship.'; }
      else { ok = 'weak linear relationship'; why = '$r$ close to $0$: little linear relationship.'; }
      const labels = ['perfect positive linear relationship', 'strong positive linear relationship', 'strong negative linear relationship', 'weak linear relationship', 'no linear relationship'];
      const options = labels.map(t => ({ tex: t, ok: t === ok }));
      // keep 4
      const keep = options.filter(o => o.ok).concat(options.filter(o => !o.ok)).slice(0, 4);
      return { type: 'mc', options: keep,
        prompt: `A scatter plot of paired data has correlation coefficient $r=${r}$. Which description is best?`,
        hint: '$r$ lies between $-1$ and $1$. Close to $\\pm 1$ is strong and linear; close to $0$ is weak linear.',
        steps: [why], ans: ok, ansTex: ok };
    }
    return { type: 'mc', options: [
      { tex: 'Correlation by itself does not mean that one variable causes the other.', ok: true },
      { tex: 'If $r$ is close to $1$, then $x$ must cause $y$.', ok: false },
      { tex: 'If $r=0$, the two variables are independent in every sense.', ok: false },
      { tex: '$r$ can be larger than $1$ for a very strong relationship.', ok: false },
    ], prompt: 'Which statement about the correlation coefficient $r$ is correct?',
      hint: 'Association is not the same as causation. $|r|\\le 1$.',
      steps: ['$r$ measures linear association only. It does not, on its own, establish a causal link, and it cannot exceed $1$ in absolute value.'],
      ans: 'not causation', ansTex: '\\text{correlation }\\ne\\text{ causation}' };
  }

  // ---- Analytic geometry ----
  function genMidpointDistance(kp) {
    const k = wantKp(1, kp);
    const x1 = R(-6, 6), y1 = R(-6, 6), x2 = R(-6, 6), y2 = R(-6, 6);
    if (x1 === x2 && y1 === y2) return genMidpointDistance(kp);
    if (k === 0) {
      const mx = frac(x1 + x2, 2), my = frac(y1 + y2, 2);
      return { type: 'points', pts: [[mx.txt, my.txt]], names: ['x', 'y'],
        ans: `(${mx.txt}; ${my.txt})`, ansTex: `(${mx.tex};\\,${my.tex})`,
        prompt: `Find the midpoint of $A(${x1};\\,${y1})$ and $B(${x2};\\,${y2})$.`,
        hint: 'Midpoint $\\left(\\dfrac{x_1+x_2}{2},\\dfrac{y_1+y_2}{2}\\right)$.',
        steps: [`$x=\\dfrac{${x1}+(${x2})}{2}=${mx.tex}$, $y=\\dfrac{${y1}+(${y2})}{2}=${my.tex}$.`] };
    }
    const d2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    const s = sqrtSimp(d2);
    const ans = s.inn === 1 ? String(s.out) : (s.out === 1 ? `sqrt(${s.inn})` : `${s.out}sqrt(${s.inn})`);
    const ansTex = s.inn === 1 ? String(s.out) : (s.out === 1 ? `\\sqrt{${s.inn}}` : `${s.out}\\sqrt{${s.inn}}`);
    return { type: 'num', exact: true, val: Math.sqrt(d2), ans, ansTex, reject: 'radical',
      prompt: `Find the distance $AB$ if $A(${x1};\\,${y1})$ and $B(${x2};\\,${y2})$. Simplify any radical.`,
      hint: '$d=\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$.',
      steps: [`$d=\\sqrt{(${x2}-(${x1}))^2+(${y2}-(${y1}))^2}=\\sqrt{${d2}}=${ansTex}$.`] };
  }
  function sqrtSimp(n) {
    let out = 1, inn = n;
    for (let f = 2; f * f <= inn; f++) while (inn % (f * f) === 0) { inn /= f * f; out *= f; }
    return { out, inn };
  }

  function genInclination(kp) {
    const k = wantKp(1, kp);
    // nice angles: 0, 45, 135, 30, 60
    const choices = [
      { m: 1, th: 45 }, { m: 0, th: 0 }, { m: -1, th: 135 },
      { m: Math.sqrt(3), th: 60, mTex: '\\sqrt{3}', mAns: 'sqrt(3)' },
      { m: 1 / Math.sqrt(3), th: 30, mTex: '\\frac{1}{\\sqrt{3}}', mAns: '1/sqrt(3)' },
    ];
    const c = pick(choices);
    if (k === 0) {
      const mTex = c.mTex || String(c.m);
      return { type: 'num', val: c.th, ans: String(c.th), ansTex: `${c.th}^\\circ`, deg: true, exact: true,
        prompt: `A line has gradient $m=${mTex}$. Find its inclination $\\theta$, in degrees, with $0^\\circ\\le\\theta<180^\\circ$.`,
        hint: '$m=\\tan\\theta$. If $m<0$, $\\theta$ is in the second quadrant.',
        steps: c.m >= 0
          ? [`$\\tan\\theta=${mTex}$, so $\\theta=${c.th}^\\circ$.`]
          : [`$\\tan\\theta=-1$, and $\\theta$ is obtuse, so $\\theta=180^\\circ-45^\\circ=135^\\circ$.`] };
    }
    // parallel / perp: line m1, another through a point
    const m1 = pick([2, -3, 1 / 2]);
    const wantPerp = Math.random() < 0.5;
    const m2 = wantPerp ? frac(-1, m1 === 1 / 2 ? 1 / 2 : m1) : { v: m1, txt: String(m1), tex: String(m1) };
    if (m1 === 1 / 2 && !wantPerp) {
      return { type: 'num', exact: true, val: 0.5, ans: '1/2', ansTex: '\\frac{1}{2}',
        prompt: 'A line is parallel to $y=\\frac{1}{2}x+3$. What is its gradient?',
        hint: 'Parallel lines have equal gradients.',
        steps: ['Parallel lines have the same gradient, $\\frac{1}{2}$.'] };
    }
    if (wantPerp) {
      const ans = m1 === 1 / 2 ? frac(-1, 1 / 2) : frac(-1, m1);
      // frac(-1, 0.5) may be messy - handle 1/2 separately
      const val = -1 / m1, txt = m1 === 2 ? '-1/2' : m1 === -3 ? '1/3' : m1 === 0.5 ? '-2' : String(val);
      const tex = m1 === 2 ? '-\\frac{1}{2}' : m1 === -3 ? '\\frac{1}{3}' : m1 === 0.5 ? '-2' : String(val);
      return { type: 'num', exact: true, val, ans: txt, ansTex: tex,
        prompt: `A line is perpendicular to a line of gradient $${m1 === 0.5 ? '\\frac{1}{2}' : m1}$. What is its gradient?`,
        hint: 'Perpendicular lines: $m_1 m_2=-1$.',
        steps: [`$m_2=-\\dfrac{1}{${m1 === 0.5 ? '\\frac{1}{2}' : m1}}=${tex}$.`] };
    }
    return { type: 'num', exact: true, val: m1, ans: String(m1), ansTex: String(m1),
      prompt: `A line is parallel to $y=${m1}x+2$. What is its gradient?`,
      hint: 'Parallel lines have equal gradients.',
      steps: [`The gradient is still $${m1}$.`] };
  }

  function genTangentsCircle(kp) {
    const k = wantKp(1, kp);
    // circle x^2+y^2=r^2, tangent at (a,b) is a x + b y = r^2, with a^2+b^2=r^2
    const triples = [[3, 4, 5], [5, 12, 13], [0, 4, 4], [8, 0, 8], [6, 8, 10]];
    const [a, b, r] = pick(triples);
    if (k === 0) {
      // condition: line y = mx + c vs x^2+y^2=r^2, tangent iff distance from centre = r
      // Use: point (a,b) on the circle. Confirm a^2+b^2=r^2 and ask r^2.
      return { type: 'num', val: r * r, ans: String(r * r), ansTex: String(r * r),
        prompt: `The point $(${a};\\,${b})$ lies on the circle $x^2+y^2=r^2$. Find $r^2$.`,
        hint: 'Substitute the point into the circle equation.',
        steps: [`$${a}^2+${b}^2=${a * a + b * b}$, so $r^2=${r * r}$.`] };
    }
    const ansTex = b === 0 ? `${a}x=${r * r}` : a === 0 ? `${b}y=${r * r}` : `${a}x${sg(b)}y=${r * r}`;
    const rhs = `${a}*x+(${b})*y-(${r * r})`;
    return { type: 'eqn', lhs: `${a}*x+(${b})*y`, rhs: String(r * r), vars: ['x', 'y'],
      ans: ansTex, ansTex,
      prompt: `Find the equation of the tangent to $x^2+y^2=${r * r}$ at $(${a};\\,${b})$.`,
      hint: 'For $x^2+y^2=r^2$, the tangent at $(x_1;y_1)$ is $x_1 x+y_1 y=r^2$.',
      steps: [`The point is on the circle because $${a}^2+${b}^2=${r * r}$.`, `Tangent: $${ansTex}$.`] };
  }

  function genCollinearProof(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const t = R(2, 5);
      const A = [0, 0], B = [t, 2 * t], C = [2 * t, 4 * t];
      return { type: 'mc', options: [
        { tex: `Yes: $m_{AB}=m_{BC}=2$, so $A$, $B$ and $C$ are collinear.`, ok: true },
        { tex: 'No: the gradients $m_{AB}$ and $m_{BC}$ are different.', ok: false },
        { tex: 'You would need the distances $AB$ and $BC$ to be equal.', ok: false },
        { tex: 'Three points are never collinear if one is the origin.', ok: false },
      ], prompt: `Are $A(${A[0]};\\,${A[1]})$, $B(${B[0]};\\,${B[1]})$ and $C(${C[0]};\\,${C[1]})$ collinear?`,
        hint: 'Points are collinear if the gradients of $AB$ and $BC$ are equal (or a vector argument).',
        steps: [`$m_{AB}=\\dfrac{${B[1]}-${A[1]}}{${B[0]}-${A[0]}}=2$, $m_{BC}=\\dfrac{${C[1]}-${B[1]}}{${C[0]}-${B[0]}}=2$.`, 'Equal gradients and a shared point, so the points are collinear.'],
        ans: 'collinear', ansTex: '\\text{collinear}' };
    }
    // midpoint of diagonals of parallelogram / midpoint theorem in coord form
    const A = [0, 0], B = [R(2, 6), 0], D = [R(1, 4), R(2, 5)], C = [B[0] + D[0], B[1] + D[1]];
    const mAC = [frac(C[0], 2), frac(C[1], 2)], mBD = [frac(B[0] + D[0], 2), frac(B[1] + D[1], 2)];
    return { type: 'points', pts: [[mAC[0].txt, mAC[1].txt]], names: ['x', 'y'],
      ans: `(${mAC[0].txt}; ${mAC[1].txt})`, ansTex: `(${mAC[0].tex};\\,${mAC[1].tex})`,
      prompt: `$ABCD$ is a parallelogram with $A(0;\\,0)$, $B(${B[0]};\\,0)$, $D(${D[0]};\\,${D[1]})$ and $C(${C[0]};\\,${C[1]})$. Find the midpoint of $AC$.`,
      hint: 'The diagonals of a parallelogram bisect each other, so the midpoint of $AC$ equals the midpoint of $BD$.',
      steps: [`Midpoint of $AC$: $\\left(\\dfrac{${C[0]}}{2};\\,\\dfrac{${C[1]}}{2}\\right)=(${mAC[0].tex};\\,${mAC[1].tex})$.`, `Midpoint of $BD$ is the same, as expected.`] };
  }

  function genAgeoRiders(kp) {
    const k = wantKp(1, kp);
    // combined: A,B given, find radius of circle with diameter AB (half of AB), or centre = midpoint
    const A = [R(-4, -1), R(-3, 3)], B = [R(1, 5), R(-3, 3)];
    const mx = frac(A[0] + B[0], 2), my = frac(A[1] + B[1], 2);
    if (k === 0) {
      return { type: 'points', pts: [[mx.txt, my.txt]], names: ['x', 'y'],
        ans: `(${mx.txt}; ${my.txt})`, ansTex: `(${mx.tex};\\,${my.tex})`,
        prompt: `$AB$ is a diameter of a circle, with $A(${A[0]};\\,${A[1]})$ and $B(${B[0]};\\,${B[1]})$. Find the centre of the circle.`,
        hint: 'The centre is the midpoint of the diameter.',
        steps: [`Centre $=\\left(\\dfrac{${A[0]}+${B[0]}}{2};\\,\\dfrac{${A[1]}+${B[1]}}{2}\\right)=(${mx.tex};\\,${my.tex})$.`] };
    }
    const d2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2;
    const r2 = d2 / 4;
    return { type: 'num', val: r2, ans: String(r2), ansTex: String(r2), exact: d2 % 4 === 0, tol: 0.01,
      prompt: `$AB$ is a diameter of a circle, with $A(${A[0]};\\,${A[1]})$ and $B(${B[0]};\\,${B[1]})$. Find $r^2$, the square of the radius.`,
      hint: 'The radius is half the diameter. It is often easiest to compute $r^2=\\dfrac{AB^2}{4}$.',
      steps: [`$AB^2=${d2}$, so $r^2=\\dfrac{${d2}}{4}=${r2}$.`] };
  }

  // ---- Trigonometry ----
  function genAreaRule(kp) {
    const k = wantKp(1, kp);
    const a = pick([5, 6, 7, 8, 10]), b = pick([4, 5, 6, 9]), C = pick([30, 45, 60, 90, 150]);
    const area = 0.5 * a * b * Math.sin(C * Math.PI / 180);
    if (k === 0) {
      let ans = String(r2(area)), ansTex = String(r2(area)), exact = false, val = area;
      if (C === 90) { val = 0.5 * a * b; ans = String(val); ansTex = (a * b % 2 === 0) ? String(val) : frac(a * b, 2).tex; exact = true; if (a * b % 2) ans = frac(a * b, 2).txt; }
      else if (C === 30) { val = a * b / 4; ans = (a * b % 4 === 0) ? String(val) : frac(a * b, 4).txt; ansTex = (a * b % 4 === 0) ? String(val) : frac(a * b, 4).tex; exact = true; }
      else if (C === 150) { val = a * b / 4; ans = (a * b % 4 === 0) ? String(val) : frac(a * b, 4).txt; ansTex = (a * b % 4 === 0) ? String(val) : frac(a * b, 4).tex; exact = true; }
      else if (C === 45 || C === 60) {
        const coef = C === 45 ? frac(a * b, 4) : frac(a * b, 4); // 0.5 ab *(sqrt2/2)= ab sqrt2/4; 0.5 ab * sqrt3/2 = ab sqrt3/4
        const s = C === 45 ? '2' : '3';
        ans = (a * b % 4 === 0 ? (a * b / 4 === 1 ? '' : String(a * b / 4)) : ((a * b / 2) % 2 === 1 ? `${a * b}/4` : `${a * b / 2}/2`)) + `sqrt(${s})`;
        // cleaner:
        const f = frac(a * b, 4);
        ans = f.d === 1 && f.n === 1 ? `sqrt(${s})` : f.d === 1 ? `${f.n}sqrt(${s})` : `${f.txt}sqrt(${s})`.replace('/', '/');
        if (f.d !== 1) ans = `(${f.txt})sqrt(${s})`;
        ansTex = f.d === 1 && f.n === 1 ? `\\sqrt{${s}}` : f.d === 1 ? `${f.n}\\sqrt{${s}}` : `${f.tex}\\sqrt{${s}}`;
        val = area; exact = true;
      }
      return { type: 'num', exact, val, ans, ansTex, deg: true,
        prompt: `In $\\triangle ABC$, $a=${b}$, $b=${a}$ and $\\hat C=${C}^\\circ$. Find the area of the triangle.`,
        hint: 'Area $=\\frac12 ab\\sin C$. Use the two sides that include the angle.',
        steps: [`Area $=\\dfrac12(${a})(${b})\\sin ${C}^\\circ=${ansTex}$.`] };
    }
    // find a side from area
    const area2 = 0.5 * a * b * Math.sin(30 * Math.PI / 180); // C=30, area=ab/4
    return { type: 'num', exact: true, val: b, ans: String(b), ansTex: String(b), deg: true,
      prompt: `The area of $\\triangle ABC$ is $${a * b / 4}$, $a=${a}$ and $\\hat C=30^\\circ$. Find $b$ (the side next to $\\hat C$, other than $a$).`,
      hint: '$\\mathrm{Area}=\\frac12 ab\\sin C$.',
      steps: [`$\\dfrac12(${a})b\\sin 30^\\circ=\\dfrac{${a * b}}{4}$.`, `$\\dfrac12(${a})b\\cdot\\dfrac12=\\dfrac{${a * b}}{4}$, so $b=${b}$.`] };
  }

  function genTrigGraphsDeg(kp) {
    const k = wantKp(1, kp);
    const A = pick([2, 3, -2]), B = pick([1, 2, 3]);
    if (k === 0) {
      const per = 360 / B;
      return { type: 'fields', fields: [
        { label: '\\text{amplitude}', name: 'amplitude', ans: Math.abs(A) },
        { label: '\\text{period}', name: 'period', ans: per },
      ], prompt: `For $y=${A}\\sin(${B}x)$ with $x$ in degrees, state the amplitude and the period.`,
        hint: 'Amplitude is $|A|$. Period of $\\sin(Bx)$ is $360^\\circ/|B|$.',
        steps: [`Amplitude $=|${A}|=${Math.abs(A)}$.`, `Period $=\\dfrac{360^\\circ}{${B}}=${per}^\\circ$.`],
        ans: `${Math.abs(A)}, ${per}`, ansTex: `${Math.abs(A)},\\;${per}^\\circ` };
    }
    return { type: 'mc', options: [
      { tex: 'The period of $y=\\tan x$ is $180^\\circ$, and there are vertical asymptotes at $x=90^\\circ+180^\\circ k$.', ok: true },
      { tex: 'The period of $y=\\tan x$ is $360^\\circ$.', ok: false },
      { tex: '$y=\\tan x$ has amplitude $1$.', ok: false },
      { tex: '$y=\\tan x$ is defined at $x=90^\\circ$.', ok: false },
    ], prompt: 'Which statement about $y=\\tan x$ (degrees) is correct?',
      hint: '$\\tan x=\\sin x/\\cos x$ is undefined where $\\cos x=0$. Its fundamental period is $180^\\circ$.',
      steps: ['$\\tan(x+180^\\circ)=\\tan x$, and $\\tan x$ is undefined at $90^\\circ+180^\\circ k$. Amplitude is not used for $y=\\tan x$.'],
      ans: 'period 180, asymptotes', ansTex: 'T=180^\\circ' };
  }

  function genReduction(kp) {
    const k = wantKp(1, kp);
    const th = pick([20, 25, 35, 40, 50]);
    if (k === 0) {
      const kind = pick(['sin180', 'cos180', 'sin90', 'cos90']);
      let prompt, ans, steps, ansTex;
      if (kind === 'sin180') {
        prompt = `Write $\\sin(${180 - th}^\\circ)$ in terms of $\\sin ${th}^\\circ$ or $\\cos ${th}^\\circ$.`;
        ans = `sin(${th})`; ansTex = `\\sin ${th}^\\circ`;
        steps = [`$\\sin(180^\\circ-\\theta)=\\sin\\theta$, so $\\sin(${180 - th}^\\circ)=\\sin ${th}^\\circ$.`];
      } else if (kind === 'cos180') {
        prompt = `Write $\\cos(${180 - th}^\\circ)$ in terms of $\\sin ${th}^\\circ$ or $\\cos ${th}^\\circ$.`;
        ans = `-cos(${th})`; ansTex = `-\\cos ${th}^\\circ`;
        steps = [`$\\cos(180^\\circ-\\theta)=-\\cos\\theta$, so $\\cos(${180 - th}^\\circ)=-\\cos ${th}^\\circ$.`];
      } else if (kind === 'sin90') {
        prompt = `Write $\\sin(${90 + th}^\\circ)$ in terms of $\\sin ${th}^\\circ$ or $\\cos ${th}^\\circ$.`;
        ans = `cos(${th})`; ansTex = `\\cos ${th}^\\circ`;
        steps = [`$\\sin(90^\\circ+\\theta)=\\cos\\theta$, so $\\sin(${90 + th}^\\circ)=\\cos ${th}^\\circ$.`];
      } else {
        prompt = `Write $\\cos(${90 - th}^\\circ)$ in terms of $\\sin ${th}^\\circ$ or $\\cos ${th}^\\circ$.`;
        ans = `sin(${th})`; ansTex = `\\sin ${th}^\\circ`;
        steps = [`$\\cos(90^\\circ-\\theta)=\\sin\\theta$, so $\\cos(${90 - th}^\\circ)=\\sin ${th}^\\circ$.`];
      }
      return { type: 'expr', var: 'x', sample: [0.2, 1.2], ans, ansTex, deg: true,
        // use a dummy var? these are numeric expressions in a constant angle - type expr with no x will fail.
        // Better: type num by evaluating, or type expr with the trig of th as a number
        // Switch to asking the exact value when th is not special... Can't without leaving in terms of sin/cos.
        // Use type='expr' but the answer doesn't contain x. check expr samples x in [lo,hi] and compares ev(ans) which is constant.
        // ev(parse('sin(40)')) needs DEG=true and will be constant. ev(parse('sin(x)')) would vary. Our ans is sin(40) without x. Good if DEG is set.
        prompt, hint: 'Use a reduction formula to an acute angle in the first quadrant, watching the sign (CAST).',
        steps };
    }
    // negative angle
    return { type: 'expr', var: 'x', sample: [0.2, 1.2], ans: `-sin(${th})`, ansTex: `-\\sin ${th}^\\circ`, deg: true,
      prompt: `Write $\\sin(-${th}^\\circ)$ in terms of $\\sin ${th}^\\circ$ or $\\cos ${th}^\\circ$.`,
      hint: '$\\sin(-\\theta)=-\\sin\\theta$ (odd). $\\cos(-\\theta)=\\cos\\theta$ (even).',
      steps: [`$\\sin(-${th}^\\circ)=-\\sin ${th}^\\circ$.`] };
  }

  function genGeneralSolution(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const cases = [
        { eq: '\\sin\\theta=\\dfrac{1}{2}', fams: [{ base: 30, period: 360 }, { base: 150, period: 360 }], tex: '\\theta=30^\\circ+360^\\circ k\\text{ or }\\theta=150^\\circ+360^\\circ k' },
        { eq: '\\cos\\theta=\\dfrac{1}{2}', fams: [{ base: 60, period: 360 }, { base: 300, period: 360 }], tex: '\\theta=60^\\circ+360^\\circ k\\text{ or }\\theta=300^\\circ+360^\\circ k' },
        { eq: '\\tan\\theta=1', fams: [{ base: 45, period: 180 }], tex: '\\theta=45^\\circ+180^\\circ k' },
        { eq: '\\sin\\theta=0', fams: [{ base: 0, period: 180 }], tex: '\\theta=180^\\circ k' },
      ];
      const c = pick(cases);
      return { type: 'trig', deg: true, fams: c.fams, ans: c.tex, ansTex: c.tex,
        prompt: `Find the general solution, in degrees, of $${c.eq}$. Let $k\\in\\mathbb{Z}$.`,
        hint: 'Find the reference angle, list the solutions in one full rotation (or $180^\\circ$ for tangent), then add the period.',
        steps: [`The solutions are $${c.tex}$, $k\\in\\mathbb{Z}$.`] };
    }
    // with a reduction: sin(2θ)=1/2 or cos θ = -1/2
    const c = { eq: '\\cos\\theta=-\\dfrac{1}{2}', fams: [{ base: 120, period: 360 }, { base: 240, period: 360 }], tex: '\\theta=120^\\circ+360^\\circ k\\text{ or }\\theta=240^\\circ+360^\\circ k' };
    return { type: 'trig', deg: true, fams: c.fams, ans: c.tex, ansTex: c.tex,
      prompt: `Find the general solution, in degrees, of $${c.eq}$. Let $k\\in\\mathbb{Z}$.`,
      hint: '$\\cos$ is negative in the second and third quadrants. Reference angle $60^\\circ$.',
      steps: [`Reference angle $60^\\circ$, so $\\theta=180^\\circ-60^\\circ=120^\\circ$ or $\\theta=180^\\circ+60^\\circ=240^\\circ$.`, `General solution: $${c.tex}$.`] };
  }

  function genGraphIntersections(kp) {
    const k = wantKp(1, kp);
    // y=sin x and y = 1/2 on [0,360)
    if (k === 0) {
      return { type: 'set', exact: true, vals: [30, 150], ans: '30, 150', ansTex: '30^\\circ,\\;150^\\circ', deg: true,
        prompt: `Find the $x$-coordinates in $[0^\\circ,360^\\circ)$ where $y=\\sin x$ and $y=\\dfrac12$ meet.`,
        hint: 'Solve $\\sin x=\\frac12$ on that interval.',
        steps: [`$x=30^\\circ$ or $x=150^\\circ$ in $[0^\\circ,360^\\circ)$.`] };
    }
    return { type: 'set', exact: true, vals: [45, 225], ans: '45, 225', ansTex: '45^\\circ,\\;225^\\circ', deg: true,
      prompt: `Find the $x$-coordinates in $[0^\\circ,360^\\circ)$ where $y=\\tan x$ and $y=1$ meet.`,
      hint: '$\\tan x=1$ at $45^\\circ$ and $45^\\circ+180^\\circ$. Watch the asymptote at $90^\\circ$.',
      steps: [`$x=45^\\circ$ or $x=225^\\circ$.`] };
  }


  function genTrig2d(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const opp30 = pick([3, 4, 5, 6]);
      const hyp = 2 * opp30;
      return { type: 'num', exact: true, val: hyp, ans: String(hyp), ansTex: String(hyp), deg: true,
        prompt: `In right-angled $\\triangle ABC$ with $\\hat B=90^\\circ$ and $\\hat C=30^\\circ$, the side opposite $30^\\circ$ is $${opp30}$. Find the hypotenuse.`,
        hint: 'In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle the side opposite $30^\\circ$ is half the hypotenuse.',
        steps: [`Hypotenuse $=2\\times${opp30}=${hyp}$.`] };
    }
    // cosine rule, 60 degrees, integer sides: 5, 5, 5 equilateral, or 5, 8, angle 60?
    // c^2 = a^2+b^2-2ab cos C, C=60, cos=1/2, c^2=a^2+b^2-ab. Use a=b=5, c=5.
    const a = pick([5, 6, 8]), C = 60;
    const c2 = a * a + a * a - a * a; // a^2
    return { type: 'num', exact: true, val: a, ans: String(a), ansTex: String(a), deg: true,
      prompt: `In $\\triangle ABC$, $a=${a}$, $b=${a}$ and $\\hat C=60^\\circ$. Find $c$.`,
      hint: 'The cosine rule: $c^2=a^2+b^2-2ab\\cos C$. Two sides equal and included $60^\\circ$ make an equilateral triangle.',
      steps: [`$c^2=${a}^2+${a}^2-2(${a})(${a})\\cos 60^\\circ=${a * a}+${a * a}-${a * a}=${a * a}$.`, `$c=${a}$.`] };
  }

  function genTrig3d(kp) {
    const k = wantKp(1, kp);
    // vertical pole, shadow, angle of elevation
    const h = pick([6, 8, 10, 12]), ang = pick([30, 45, 60]);
    const hyp = ang === 30 ? 2 * h : ang === 45 ? h * Math.sqrt(2) : h * 2 / Math.sqrt(3);
    // actually: tan(ang)=h/d, d = h / tan
    const d = ang === 30 ? h * Math.sqrt(3) : ang === 45 ? h : h / Math.sqrt(3);
    if (k === 0) {
      let ans, ansTex, val = d, exact = true;
      if (ang === 45) { ans = String(h); ansTex = String(h); }
      else if (ang === 30) { ans = h === 1 ? 'sqrt(3)' : `${h}sqrt(3)`; ansTex = h === 1 ? '\\sqrt{3}' : `${h}\\sqrt{3}`; }
      else { const f = frac(h, 1); ans = h === 3 ? 'sqrt(3)' : `(${h})/sqrt(3)`; /* rationalise */ ans = h % 3 === 0 ? (h / 3 === 1 ? 'sqrt(3)' : `${h / 3}sqrt(3)`) : `${h}sqrt(3)/3`;
        ansTex = h % 3 === 0 ? (h / 3 === 1 ? '\\sqrt{3}' : `${h / 3}\\sqrt{3}`) : `\\dfrac{${h}\\sqrt{3}}{3}`; }
      const fig = svg(260, 160,
        L(30, 130, 230, 130) + L(30, 130, 30, 130 - 80) + L(30, 130 - 80, 200, 130) +
        N(16, 130 - 40, 'h') + N(120, 148, 'd', 0) + N(150, 80, ang + '°'),
        'A vertical pole of height $h$ and its shadow on level ground.');
      return { type: 'num', exact, val, ans, ansTex, deg: true,
        prompt: fig + `A vertical pole of height $${h}$ m stands on level ground. The angle of elevation of the top of the pole from a point on the ground is $${ang}^\\circ$. Find the distance from that point to the foot of the pole.`,
        hint: '$\\tan\\theta=\\dfrac{\\text{opposite}}{\\text{adjacent}}=\\dfrac{h}{d}$.',
        steps: [`$\\tan ${ang}^\\circ=\\dfrac{${h}}{d}$, so $d=${ansTex}$.`] };
    }
    // 3D: two angles, find height from two distances? Or a square base, angle of elevation to a corner.
    const side = pick([4, 6, 8]);
    // square side s, height h, elevation from a base corner to top of adjacent vertical is 45, then h=s
    return { type: 'num', exact: true, val: side, ans: String(side), ansTex: String(side), deg: true,
      prompt: `A vertical mast stands at one corner of a horizontal square courtyard of side $${side}$ m. From an adjacent corner of the square, the angle of elevation of the top of the mast is $45^\\circ$. Find the height of the mast.`,
      hint: 'The adjacent corner is $${side}$ m from the foot of the mast, on level ground. $\\tan 45^\\circ=1=h/s$.',
      steps: [`$\\tan 45^\\circ=1=\\dfrac{h}{${side}}$, so $h=${side}$.`] };
  }

  // ---- Euclidean geometry: computed diagrams + statement/reason ----
  function reasons(list) {
    return list.map(r => ({ id: r[0], text: r[1] }));
  }
  function statements(list) {
    return list.map(s => ({ id: s[0], text: s[1] }));
  }

  // Unit 0 geometry revision, in the order of Siyavula Grade 10 (CC BY):
  // angles, parallel lines, triangles, isosceles, congruence, quadrilaterals,
  // midpoint theorem. Reasons use the CAPS forms.
  const deg = v => `${v}^\\circ`;
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const angNum = (val, prompt, hint, steps) => ({ type: 'num', val, ans: String(val), ansTex: deg(val), deg: true, prompt, hint, steps });
  const lenNum = (val, prompt, hint, steps) => ({ type: 'num', val, ans: String(val), ansTex: `${val}\\text{ cm}`, prompt, hint, steps });
  const xNum = (val, prompt, hint, steps) => ({ type: 'num', val, ans: String(val), ansTex: `x=${val}`, prompt, hint, steps });
  const angPool = () => { let a; do { a = R(48, 132); } while (a > 84 && a < 96); return a; };
  const signed = n => n < 0 ? ` - ${-n}` : ` + ${n}`;

  function eucAngles() {
    const v = R(0, 2);
    if (v === 0) {
      const t = R(100, 150);
      return angNum(180 - t, FIG.line(180 - t, `${t}°`, '?') +
        `$ABC$ is a straight line and $A\\hat BD=${deg(t)}$. Find $D\\hat BC$.`,
      'Angles that sit side by side on a straight line add up to $180^\\circ$.',
      [`$D\\hat BC=180^\\circ-${deg(t)}=${deg(180 - t)}$ (∠s on a str line).`]);
    }
    if (v === 1) {
      const t = R(35, 80);
      if (Math.random() < 0.5) {
        return angNum(t, FIG.cross(t, { 3: `${t}°`, 1: '?' }) +
          `Straight lines $AB$ and $CD$ cross at $O$. $A\\hat OC=${deg(t)}$. Find $B\\hat OD$.`,
        'When two straight lines cross, the angles opposite each other are equal.',
        [`$B\\hat OD=A\\hat OC=${deg(t)}$ (vert opp ∠s).`]);
      }
      return angNum(180 - t, FIG.cross(t, { 3: `${t}°`, 2: '?' }) +
        `Straight lines $AB$ and $CD$ cross at $O$. $A\\hat OC=${deg(t)}$. Find $A\\hat OD$.`,
      '$A\\hat OC$ and $A\\hat OD$ sit side by side on the straight line $CD$.',
      [`$A\\hat OD=180^\\circ-${deg(t)}=${deg(180 - t)}$ (∠s on a str line).`]);
    }
    const x = R(18, 42), a = R(3, 15), b = x - a;
    return angNum(x, FIG.cross(2 * x + a, { 1: `2x+${a}°`, 3: `3x−${b}°` }) +
      `Straight lines $AB$ and $CD$ cross at $O$. $\\hat O_1=2x+${deg(a)}$ and $\\hat O_3=3x-${deg(b)}$. Find $x$.`,
    '$\\hat O_1$ and $\\hat O_3$ are vertically opposite, so they are equal. Set them equal and solve.',
    [`$3x-${deg(b)}=2x+${deg(a)}$ (vert opp ∠s).`, `$x=${deg(a)}+${deg(b)}=${deg(x)}$.`]);
  }

  function eucParallel() {
    const v = R(0, 3);
    if (v === 0) {
      const t = Math.random() < 0.5 ? R(50, 78) : R(102, 125);
      return angNum(t, FIG.parallel(t, [['EGB', `${t}°`], ['GHD', '?']]) +
        `$AB\\parallel CD$ and $EF$ cuts $AB$ at $G$ and $CD$ at $H$. $E\\hat GB=${deg(t)}$. Find $G\\hat HD$.`,
      '$E\\hat GB$ and $G\\hat HD$ sit in the same position at each crossing: corresponding angles.',
      [`$G\\hat HD=E\\hat GB=${deg(t)}$ (corresp ∠s; $AB\\parallel CD$).`]);
    }
    if (v === 1) {
      const t = R(100, 135);
      return angNum(t, FIG.parallel(t, [['AGH', `${t}°`], ['GHD', '?']]) +
        `$AB\\parallel CD$ and $EF$ cuts $AB$ at $G$ and $CD$ at $H$. $A\\hat GH=${deg(t)}$. Find $G\\hat HD$.`,
      'The two angles are between the parallel lines, on opposite sides of $EF$: alternate angles (a Z shape).',
      [`$G\\hat HD=A\\hat GH=${deg(t)}$ (alt ∠s; $AB\\parallel CD$).`]);
    }
    if (v === 2) {
      const t = R(100, 135);
      return angNum(180 - t, FIG.parallel(t, [['AGH', `${t}°`], ['CHG', '?']]) +
        `$AB\\parallel CD$ and $EF$ cuts $AB$ at $G$ and $CD$ at $H$. $A\\hat GH=${deg(t)}$. Find $G\\hat HC$.`,
      'Both angles are between the parallel lines on the same side of $EF$: co-interior angles add up to $180^\\circ$.',
      [`$G\\hat HC=180^\\circ-${deg(t)}=${deg(180 - t)}$ (co-int ∠s; $AB\\parallel CD$).`]);
    }
    const x = R(26, 38), a = R(5, 25), b = 180 - 5 * x - a;
    const bg = 2 * x + a;
    return angNum(x, FIG.parallel(180 - bg, [['BGH', `2x+${a}°`], ['GHD', `3x${b < 0 ? '−' + (-b) : '+' + b}°`]]) +
      `$AB\\parallel CD$. $B\\hat GH=2x+${deg(a)}$ and $G\\hat HD=3x${signed(b)}^\\circ$. Find $x$.`,
    '$B\\hat GH$ and $G\\hat HD$ are co-interior angles, so they add up to $180^\\circ$.',
    [`$(2x+${deg(a)})+(3x${signed(b)}^\\circ)=180^\\circ$ (co-int ∠s; $AB\\parallel CD$).`, `$5x=${deg(180 - a - b)}$, so $x=${deg(x)}$.`]);
  }

  function eucTriangle() {
    const v = R(0, 2);
    if (v === 0) {
      const a = R(35, 75), b = R(45, 80), c = 180 - a - b;
      return angNum(c, FIG.tri(b, c, { arcs: [['BAC', `${a}°`], ['ABC', `${b}°`], ['ACB', '?']] }) +
        `In $\\triangle ABC$, $\\hat A=${deg(a)}$ and $\\hat B=${deg(b)}$. Find $\\hat C$.`,
      'The three angles inside a triangle add up to $180^\\circ$.',
      [`$\\hat C=180^\\circ-${deg(a)}-${deg(b)}=${deg(c)}$ (sum of ∠s in △).`]);
    }
    if (v === 1) {
      const p = R(30, 55), q = R(50, 80);
      return angNum(p + q, FIG.tri(q, 180 - p - q, { ext: true, names: { A: 'P', B: 'Q', C: 'R', D: 'S' }, arcs: [['BAC', `${p}°`], ['ABC', `${q}°`], ['ACD', '?']] }) +
        `In $\\triangle PQR$, side $QR$ is extended to $S$. $\\hat P=${deg(p)}$ and $\\hat Q=${deg(q)}$. Find $P\\hat RS$.`,
      'An exterior angle of a triangle equals the sum of the two interior angles opposite it.',
      [`$P\\hat RS=${deg(p)}+${deg(q)}=${deg(p + q)}$ (ext ∠ of △).`]);
    }
    const a = R(5, 30), b = R(5, 25), x = a + b;
    return angNum(x, FIG.tri(x + a, 180 - (3 * x - b), { ext: true, arcs: [['BAC', 'x'], ['ABC', `x+${a}°`], ['ACD', `3x−${b}°`]] }) +
      `In $\\triangle ABC$, $BC$ is extended to $D$. $\\hat A=x$, $\\hat B=x+${deg(a)}$ and $A\\hat CD=3x-${deg(b)}$. Find $x$.`,
    'The exterior angle $A\\hat CD$ equals $\\hat A+\\hat B$.',
    [`$3x-${deg(b)}=x+(x+${deg(a)})$ (ext ∠ of △).`, `$x=${deg(a)}+${deg(b)}=${deg(x)}$.`]);
  }

  function eucIsosceles() {
    const v = R(0, 3);
    if (v === 0) {
      const b = R(48, 78), a = 180 - 2 * b;
      return angNum(a, FIG.tri(b, b, { ticks: [['AB', 1], ['AC', 1]], arcs: [['ABC', `${b}°`], ['BAC', '?']] }) +
        `In $\\triangle ABC$, $AB=AC$ and $\\hat B=${deg(b)}$. Find $\\hat A$.`,
      'The angles opposite the equal sides are equal, so $\\hat C=\\hat B$. Then use the angle sum.',
      [`$\\hat C=\\hat B=${deg(b)}$ (∠s opp equal sides).`, `$\\hat A=180^\\circ-2\\times${deg(b)}=${deg(a)}$ (sum of ∠s in △).`]);
    }
    if (v === 1) {
      const p = 2 * R(10, 50), q = (180 - p) / 2;
      return angNum(q, FIG.tri(q, q, { names: { A: 'P', B: 'Q', C: 'R' }, ticks: [['AB', 1], ['AC', 1]], arcs: [['BAC', `${p}°`], ['ABC', '?']] }) +
        `In $\\triangle PQR$, $PQ=PR$ and $\\hat P=${deg(p)}$. Find $\\hat Q$.`,
      '$\\hat Q=\\hat R$ because they are opposite the equal sides. Together they make $180^\\circ-\\hat P$.',
      [`$\\hat Q=\\hat R$ (∠s opp equal sides).`, `$\\hat Q+\\hat R=180^\\circ-${deg(p)}=${deg(180 - p)}$ (sum of ∠s in △).`, `$\\hat Q=${deg(180 - p)}\\div 2=${deg(q)}$.`]);
    }
    if (v === 2) {
      const b = 2 * R(28, 42), c = b / 2;
      return angNum(c, FIG.isoPair(b, { B: `${b}°`, C: '?' }) +
        `$D$ lies on $BC$ with $AB=AD$ and $AD=DC$. $\\hat B=${deg(b)}$. Find $\\hat C$.`,
      'Work in $\\triangle ABD$ first, then cross the straight line at $D$ into $\\triangle ADC$.',
      [`$A\\hat DB=\\hat B=${deg(b)}$ (∠s opp equal sides; $AB=AD$).`, `$A\\hat DC=180^\\circ-${deg(b)}=${deg(180 - b)}$ (∠s on a str line).`,
        `$D\\hat AC=\\hat C$ (∠s opp equal sides; $AD=DC$).`, `$\\hat C=(180^\\circ-${deg(180 - b)})\\div 2=${deg(c)}$ (sum of ∠s in △).`]);
    }
    const b = R(48, 78), a = 180 - 2 * b;
    return { type: 'geom',
      statements: statements([['s1', 'AB = AC'], ['s2', `∠C = ∠B = ${b}°`], ['s3', `∠A = ${a}°`], ['s4', 'AB ∥ BC'], ['s5', `∠A = ${b}°`]]),
      reasons: reasons([['r1', 'given'], ['r2', '∠s opp equal sides'], ['r3', 'sum of ∠s in △'], ['r4', 'vert opp ∠s'], ['r5', 'alt ∠s']]),
      chain: [{ statement: 's1', reason: 'r1' }, { statement: 's2', reason: 'r2' }, { statement: 's3', reason: 'r3' }],
      prompt: FIG.tri(b, b, { ticks: [['AB', 1], ['AC', 1]], arcs: [['ABC', `${b}°`]] }) +
        `In $\\triangle ABC$, $AB=AC$ and $\\hat B=${deg(b)}$. Prove that $\\hat A=${deg(a)}$. Add each statement with its reason, in order.`,
      hint: 'Start with what you are given. Then the angles opposite the equal sides. Then the angle sum.',
      steps: ['$AB=AC$ (given).', `$\\hat C=\\hat B=${deg(b)}$ (∠s opp equal sides).`, `$\\hat A=180^\\circ-2\\times${deg(b)}=${deg(a)}$ (sum of ∠s in △).`],
      ans: `${a} degrees`, ansTex: deg(a) };
  }

  const CONG = {
    SSS: () => ({ fig: FIG.kite(), tri: ['ABC', 'ADC'], info: '$AB=AD$ and $CB=CD$.',
      rows: [['AB = AD', 'given'], ['CB = CD', 'given'], ['AC = AC', 'common'], ['△ABC ≡ △ADC', 'SSS']] }),
    SAS: () => ({ fig: FIG.bowtie({ ticks: [['AC', 1], ['CE', 1], ['BC', 2], ['CD', 2]] }), tri: ['ABC', 'EDC'], info: '$AE$ and $BD$ cross at $C$, with $AC=CE$ and $BC=CD$.',
      rows: [['AC = EC', 'given'], ['∠ACB = ∠ECD', 'vert opp ∠s'], ['BC = DC', 'given'], ['△ABC ≡ △EDC', 'SAS']] }),
    AAS: () => ({ fig: FIG.bowtie({ ticks: [['BC', 1], ['CD', 1]], arrows: [['AB', 1], ['DE', 1]] }), tri: ['ABC', 'EDC'], info: '$AE$ and $BD$ cross at $C$, $AB\\parallel DE$ and $BC=CD$.',
      rows: [['∠ABC = ∠EDC', 'alt ∠s; AB ∥ DE'], ['∠ACB = ∠ECD', 'vert opp ∠s'], ['BC = DC', 'given'], ['△ABC ≡ △EDC', 'AAS']] }),
    RHS: () => ({ fig: FIG.isoAltitude(), tri: ['ADB', 'ADC'], info: '$AB=AC$ and $AD\\perp BC$.',
      rows: [['∠ADB = ∠ADC = 90°', 'given'], ['AB = AC', 'given'], ['AD = AD', 'common'], ['△ADB ≡ △ADC', 'RHS']] }),
  };

  function eucCongruence() {
    const v = R(0, 3);
    const test = pick(Object.keys(CONG)), c = CONG[test]();
    if (v === 3) {
      const row = pick(c.rows.filter(([, r]) => r !== 'given'));
      const pool = ['common', 'vert opp ∠s', 'alt ∠s; AB ∥ DE', 'given', 'SSS', 'SAS', 'AAS', 'RHS', 'sum of ∠s in △'];
      const opts = shuffle([row[1]].concat(shuffle(pool.filter(r => r !== row[1])).slice(0, 3))).map(t => ({ tex: t, ok: t === row[1] }));
      return { type: 'mc', options: opts,
        prompt: c.fig + `${c.info} In the proof that $\\triangle ${c.tri[0]}\\equiv\\triangle ${c.tri[1]}$, one line reads <b>${row[0]}</b>. Which reason goes with it?`,
        hint: 'Ask what makes that line true: was it given, is it shared by both triangles, does it come from crossing or parallel lines, or is it the congruence test itself?',
        steps: c.rows.map(([st, r]) => `${st} (${r}).`),
        ans: row[1], ansTex: `\\text{${row[1]}}` };
    }
    if (v === 0) {
      const opts = shuffle(['SSS', 'SAS', 'AAS', 'RHS']).map(t => ({ tex: t, ok: t === test }));
      return { type: 'mc', options: opts,
        prompt: c.fig + `${c.info} Which test proves $\\triangle ${c.tri[0]}\\equiv\\triangle ${c.tri[1]}$?`,
        hint: 'List the three equal parts you can justify (given, common, vert opp ∠s, alt ∠s). Then match the pattern: three sides, two sides with the angle between them, two angles and a side, or right angle, hypotenuse and side.',
        steps: c.rows.slice(0, 3).map(([s, r]) => `${s} (${r}).`).concat([`So $\\triangle ${c.tri[0]}\\equiv\\triangle ${c.tri[1]}$ (${test}).`]),
        ans: test, ansTex: `\\text{${test}}` };
    }
    if (v === 1) {
      const opts = shuffle(['AAA', 'SSS', 'SAS', 'RHS']).map(t => ({ tex: t, ok: t === 'AAA' }));
      return { type: 'mc', options: opts,
        prompt: FIG.tri(60, 50, { arcs: [['ABC', '60°'], ['ACB', '50°'], ['BAC', '70°']] }) +
          'Which of these is <b>not</b> a test for congruent triangles?',
        hint: 'Two triangles can have the same three angles and still be different sizes.',
        steps: ['Equal angles fix the shape but not the size, so AAA does not prove congruence.', 'SSS, SAS (included angle) and RHS are all valid tests.'],
        ans: 'AAA', ansTex: '\\text{AAA}' };
    }
    const st = c.rows.map(([s], i) => ['s' + (i + 1), s]);
    const rs = c.rows.map(([, r], i) => ['r' + (i + 1), r]);
    const distractS = test === 'RHS' ? 'BD = AB' : '∠A = ∠B';
    const distractR = test === 'SSS' ? 'AAA' : 'SSS';
    const uniqR = [...new Map(rs.map(([id, t]) => [t, id])).entries()].map(([t, id]) => [id, t]);
    return { type: 'geom',
      statements: statements(st.concat([['s9', distractS]])),
      reasons: reasons(uniqR.concat([['r9', distractR]])),
      chain: c.rows.map(([, r], i) => ({ statement: 's' + (i + 1), reason: uniqR.find(([, t]) => t === r)[0] })),
      prompt: c.fig + `${c.info} Prove that $\\triangle ${c.tri[0]}\\equiv\\triangle ${c.tri[1]}$. Add each statement with its reason, in order.`,
      hint: 'Write the three matching parts first, each with its reason, then the congruence with the name of the test.',
      steps: c.rows.map(([s, r]) => `${s} (${r}).`),
      ans: `${c.tri[0]} congruent ${c.tri[1]} (${test})`, ansTex: `\\triangle ${c.tri[0]}\\equiv\\triangle ${c.tri[1]}` };
  }

  function eucQuads() {
    const v = R(0, 4);
    if (v === 3) {
      const x = R(3, 12), a = R(2, 3), b = R(1, 9), d = (a - 1) * x - b;
      if (d <= 0) return eucQuads();
      return xNum(x, FIG.para({ arrows: [['AB', 1], ['DC', 1], ['AD', 2], ['BC', 2]] }) +
        `$ABCD$ is a parallelogram. $AB=(${a}x-${b})$ cm and $DC=(x+${d})$ cm. Find $x$.`,
      'Opposite sides of a parallelogram are equal, so set $AB=DC$ and solve.',
      [`$${a}x-${b}=x+${d}$ (opp sides of ||m).`, `$${a - 1 === 1 ? '' : a - 1}x=${d + b}$, so $x=${x}$.`]);
    }
    if (v === 4) {
      const x = R(2, 9), k = R(1, 6), oa = 2 * x + k, bd = 2 * oa, m = pick([3, 5, 6]), n = m * x - bd;
      const bdTex = n === 0 ? `${m}x` : n > 0 ? `${m}x-${n}` : `${m}x+${-n}`;
      return xNum(x, FIG.para({ skew: 0, diag: 'O', rights: ['DAB'] }) +
        `$ABCD$ is a rectangle with diagonals meeting at $O$. $OA=(2x+${k})$ cm and $BD=(${bdTex})$ cm. Find $x$.`,
      'The diagonals of a rectangle are equal and bisect each other, so $AC=2\\times OA$ and $AC=BD$.',
      [`$AC=2(2x+${k})=4x+${2 * k}$ (diags of ||m).`, `$4x+${2 * k}=${bdTex}$ (diags of rect).`, `$x=${x}$.`]);
    }
    if (v === 0) {
      const a = angPool();
      if (Math.random() < 0.5) {
        return angNum(a, FIG.para({ arrows: [['AB', 1], ['DC', 1], ['AD', 2], ['BC', 2]], arcs: [['BAD', `${a}°`], ['DCB', '?']], skew: 110 / Math.tan(a * Math.PI / 180) }) +
          `$ABCD$ is a parallelogram and $\\hat A=${deg(a)}$. Find $\\hat C$.`,
        'Opposite angles of a parallelogram are equal.',
        [`$\\hat C=\\hat A=${deg(a)}$ (opp ∠s of ||m).`]);
      }
      return angNum(180 - a, FIG.para({ arrows: [['AB', 1], ['DC', 1], ['AD', 2], ['BC', 2]], arcs: [['BAD', `${a}°`], ['CBA', '?']], skew: 110 / Math.tan(a * Math.PI / 180) }) +
        `$ABCD$ is a parallelogram and $\\hat A=${deg(a)}$. Find $\\hat B$.`,
      '$\\hat A$ and $\\hat B$ are co-interior angles between the parallel sides $AD$ and $BC$.',
      [`$\\hat B=180^\\circ-${deg(a)}=${deg(180 - a)}$ (co-int ∠s; $AD\\parallel BC$).`]);
    }
    if (v === 1) {
      const a = R(1, 6), x = R(3, 12), b = x + a, pr = 2 * (x + b);
      return lenNum(pr, FIG.para({ diag: 'T', names: { A: 'P', B: 'Q', C: 'R', D: 'S' }, arrows: [['AB', 1], ['DC', 1], ['AD', 2], ['BC', 2]] }) +
        `$PQRS$ is a parallelogram with diagonals meeting at $T$. $PT=2x+${a}$ cm and $TR=x+${b}$ cm. Find the length of $PR$.`,
      'The diagonals of a parallelogram bisect each other, so $PT=TR$.',
      [`$2x+${a}=x+${b}$ (diags of ||m).`, `$x=${x}$, so $PT=TR=${x + b}$ cm.`, `$PR=2\\times${x + b}=${pr}$ cm.`]);
    }
    const t = R(20, 40);
    if (Math.random() < 0.5) {
      return angNum(90 - t, FIG.rhombus({ t, arcs: [['ABO', `${t}°`], ['BAO', '?']], rights: ['AOB'] }) +
        `$ABCD$ is a rhombus with diagonals meeting at $O$. $A\\hat BO=${deg(t)}$. Find $B\\hat AO$.`,
      'The diagonals of a rhombus cross at $90^\\circ$. Then use the angle sum in $\\triangle AOB$.',
      [`$A\\hat OB=90^\\circ$ (diags of rhombus).`, `$B\\hat AO=180^\\circ-90^\\circ-${deg(t)}=${deg(90 - t)}$ (sum of ∠s in △).`]);
    }
    return angNum(2 * t, FIG.rhombus({ t, arcs: [['ABO', `${t}°`], ['ADC', '?']] }) +
      `$ABCD$ is a rhombus with diagonals meeting at $O$. $A\\hat BO=${deg(t)}$. Find $A\\hat DC$.`,
    'A diagonal of a rhombus cuts the corner angles in half. A rhombus is a parallelogram, so opposite angles are equal.',
    [`$A\\hat BC=2\\times${deg(t)}=${deg(2 * t)}$ (diags of rhombus).`, `$A\\hat DC=A\\hat BC=${deg(2 * t)}$ (opp ∠s of ||m).`]);
  }

  function eucMidpoint() {
    const v = R(0, 4);
    if (v === 3) {
      const ab = R(6, 20), ac = R(6, 20), bc = R(Math.abs(ab - ac) + 2, ab + ac - 2);
      const per = ab + ac + bc;
      if (per % 2) return eucMidpoint();
      return lenNum(per / 2, FIG.midpoint() +
        `In $\\triangle ABC$, $D$ and $E$ are the midpoints of $AB$ and $AC$. $AB=${ab}$ cm, $AC=${ac}$ cm and $BC=${bc}$ cm. Find the perimeter of $\\triangle ADE$.`,
      'Each side of $\\triangle ADE$ is half of a side of $\\triangle ABC$: two because $D$ and $E$ are midpoints, and $DE$ by the midpoint theorem.',
      [`$AD=\\frac12 AB=${ab / 2}$ cm and $AE=\\frac12 AC=${ac / 2}$ cm ($D$, $E$ midpoints).`, `$DE=\\frac12 BC=${bc / 2}$ cm (midpt theorem).`, `Perimeter $=${ab / 2}+${ac / 2}+${bc / 2}=${per / 2}$ cm.`]);
    }
    if (v === 4) {
      if (Math.random() < 0.5) {
        const x = R(3, 14), k = R(1, 9), de = x + k, m = R(3, 4), c = m * x - 2 * de;
        const bcTex = c === 0 ? `${m}x` : c > 0 ? `${m}x-${c}` : `${m}x+${-c}`;
        return xNum(x, FIG.midpoint() +
          `In $\\triangle ABC$, $D$ and $E$ are the midpoints of $AB$ and $AC$. $DE=(x+${k})$ cm and $BC=(${bcTex})$ cm. Find $x$.`,
        'The midpoint theorem says $BC$ is twice $DE$. Write that as an equation and solve.',
        [`$BC=2DE$ (midpt theorem).`, `$${bcTex}=2x+${2 * k}$.`, `$x=${x}$.`]);
      }
      const c = R(40, 80);
      return angNum(180 - c, FIG.midpoint({ c, arcs: [['ACB', `${c}°`], ['DEC', '?']] }) +
        `In $\\triangle ABC$, $D$ and $E$ are the midpoints of $AB$ and $AC$. $A\\hat CB=${deg(c)}$. Find $D\\hat EC$.`,
      'First show $DE\\parallel BC$. Then $D\\hat EC$ and $\\hat C$ are co-interior angles.',
      [`$DE\\parallel BC$ (midpt theorem).`, `$D\\hat EC=180^\\circ-${deg(c)}=${deg(180 - c)}$ (co-int ∠s; $DE\\parallel BC$).`]);
    }
    if (v === 0) {
      const bc = 2 * R(3, 24);
      return lenNum(bc / 2, FIG.midpoint() +
        `In $\\triangle ABC$, $D$ and $E$ are the midpoints of $AB$ and $AC$. $BC=${bc}$ cm. Find $DE$.`,
      'The segment joining the midpoints of two sides is parallel to the third side and half as long.',
      [`$DE=\\frac12 BC$ (midpt theorem).`, `$DE=\\frac12\\times${bc}=${bc / 2}$ cm.`]);
    }
    if (v === 1) {
      const b = R(42, 78);
      return angNum(b, FIG.midpoint({ b, arcs: [['ABC', `${b}°`], ['ADE', '?']] }) +
        `In $\\triangle ABC$, $D$ and $E$ are the midpoints of $AB$ and $AC$. $A\\hat BC=${deg(b)}$. Find $A\\hat DE$.`,
      'First show $DE\\parallel BC$. Then $A\\hat DE$ and $A\\hat BC$ are corresponding angles.',
      [`$DE\\parallel BC$ (midpt theorem).`, `$A\\hat DE=A\\hat BC=${deg(b)}$ (corresp ∠s; $DE\\parallel BC$).`]);
    }
    const pt = R(3, 14), st = R(3, 12);
    const names = { A: 'P', B: 'Q', C: 'R', D: 'S', E: 'T' };
    if (Math.random() < 0.5) {
      return lenNum(2 * pt, FIG.midpoint({ names, noTicks: true, ticks: [['AD', 1], ['DB', 1]], arrows: [['DE', 1], ['BC', 1]] }) +
        `In $\\triangle PQR$, $S$ is the midpoint of $PQ$. A line through $S$ parallel to $QR$ meets $PR$ at $T$. $PT=${pt}$ cm. Find $PR$.`,
      'A line through the midpoint of one side, parallel to a second side, cuts the third side in half.',
      [`$PT=TR$ (converse midpt theorem).`, `$PR=2\\times${pt}=${2 * pt}$ cm.`]);
    }
    return lenNum(2 * st, FIG.midpoint({ names, noTicks: true, ticks: [['AD', 1], ['DB', 1]], arrows: [['DE', 1], ['BC', 1]] }) +
      `In $\\triangle PQR$, $S$ is the midpoint of $PQ$. A line through $S$ parallel to $QR$ meets $PR$ at $T$. $ST=${st}$ cm. Find $QR$.`,
    'First use the converse to show $T$ is the midpoint of $PR$. Then the midpoint theorem gives $ST=\\frac12 QR$.',
    [`$PT=TR$ (converse midpt theorem).`, `$ST=\\frac12 QR$ (midpt theorem).`, `$QR=2\\times${st}=${2 * st}$ cm.`]);
  }

  // The topic keeps its three knowledge points. Each one now teaches several
  // small steps, and its practice draws from those steps, weighted towards the
  // idea the knowledge point is named after.
  const EUC0 = [
    [eucAngles, eucParallel, eucTriangle, eucIsosceles, eucIsosceles],
    [eucCongruence, eucCongruence, eucQuads],
    [eucMidpoint],
  ];
  function genEucRevision(kp) {
    const k = wantKp(EUC0.length - 1, kp);
    const q = pick(EUC0[k])();
    q.genRev = 'euc0-v3';
    return q;
  }

  // ---- Grade 12: the proportional-intercepts theorem and its converse ----
  // Reason forms follow the Dipalo memos: "prop theorem; DE ∥ BC" for the
  // theorem and "converse prop theorem" for its converse.
  const PROP_REV = 'prop-v3';
  const PROP_RECAP = [
    ['The theorem (prop theorem; $DE\\parallel BC$)', 'If $DE\\parallel BC$, then $D$ and $E$ cut $AB$ and $AC$ in the same ratio: $\\dfrac{AD}{DB}=\\dfrac{AE}{EC}$.'],
    ['Its converse (converse prop theorem)', 'Turned around: if $\\dfrac{AD}{DB}=\\dfrac{AE}{EC}$, then $DE\\parallel BC$. Use it to <b>prove</b> two lines are parallel by comparing lengths.'],
  ];
  const PROP_WARMUP = 'Take $AD=3$, $DB=6$, $AE=2$ and $EC=4$. Then $\\dfrac{AD}{DB}=\\dfrac36=\\dfrac12$ and $\\dfrac{AE}{EC}=\\dfrac24=\\dfrac12$. The ratios are equal, so $DE\\parallel BC$. Had $EC$ been $5$, the ratios would differ and $DE$ would not be parallel to $BC$.';
  const PROP_WHY = 'Draw the line through $D$ parallel to $BC$. By the theorem it meets $AC$ at the one point that cuts $AC$ in the ratio $AD:DB$. $E$ cuts $AC$ in that same ratio, so $E$ is that point and $DE$ is the parallel line.';
  // Lengths with AD:DB = AE:EC (or, when off is set, a near miss that is not).
  function propLengths(off) {
    for (;;) {
      const p = R(1, 4), q = R(p + 1, 7), s = R(1, 3), t = R(1, 3);
      if (s === t || gcd(p, q) !== 1) continue;
      const L = { AD: p * s, DB: q * s, AE: p * t, EC: q * t };
      if (off) L.EC += pick([-1, 1]);
      if (L.EC < 1 || (L.AD === 3 && L.DB === 6 && L.AE === 2 && L.EC === 4)) continue;
      if (off && L.AD * L.EC === L.DB * L.AE) continue;
      return L;
    }
  }
  function propFig(L, o = {}) {
    const k = L.AD / (L.AD + L.DB);
    return FIG.simNested(o.b || 62, o.c || 54, k, { parallel: !!o.parallel, lens: o.lens || [['AD', `${L.AD}`], ['DB', `${L.DB}`], ['AE', `${L.AE}`], ['EC', `${L.EC}`]], arcs: o.arcs });
  }
  const ratio = (a, b) => `\\dfrac{${a}}{${b}}${gcd(a, b) > 1 ? `=${frac(a, b).tex.replace('\\frac', '\\dfrac')}` : ''}`;
  const withRecap = q => Object.assign(q, { recap: PROP_RECAP, genRev: PROP_REV });

  function genEucProportion(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const AD = pick([3, 4, 5]), DB = pick([6, 8, 10]), AE = pick([2, 3, 4]);
      const EC = frac(AE * DB, AD);
      const fig = propFig({ AD, DB, AE, EC: EC.v }, { parallel: true, lens: [['AD', `${AD}`], ['DB', `${DB}`], ['AE', `${AE}`], ['EC', '?']] });
      return withRecap({ type: 'num', exact: true, val: EC.v, ans: EC.txt, ansTex: EC.tex,
        prompt: fig + `In $\\triangle ABC$, $DE\\parallel BC$ with $D$ on $AB$ and $E$ on $AC$. $AD=${AD}$, $DB=${DB}$ and $AE=${AE}$. Find $EC$.`,
        hint: 'A line parallel to one side of a triangle divides the other two sides in the same ratio.',
        steps: [`$\\dfrac{AE}{EC}=\\dfrac{AD}{DB}$ (prop theorem; $DE\\parallel BC$).`, `$\\dfrac{${AE}}{EC}=\\dfrac{${AD}}{${DB}}$, so $EC=\\dfrac{${AE}\\times${DB}}{${AD}}=${EC.tex}$.`] });
    }
    const v = R(0, 2), b = R(52, 74), c = R(48, 70);
    if (v === 0) {
      // Prove the lines parallel from the lengths, then use them.
      const L = propLengths(false);
      return withRecap({ type: 'geom',
        statements: statements([
          ['s1', `AD/DB = ${frac(L.AD, L.DB).txt}`], ['s2', `AE/EC = ${frac(L.AE, L.EC).txt}`], ['s3', 'DE ∥ BC'], ['s4', `∠ADE = ${b}°`], ['s9', 'DE = ½ BC'],
        ]),
        reasons: reasons([['r1', 'given lengths'], ['r2', 'converse prop theorem'], ['r3', 'corresp ∠s; DE ∥ BC'], ['r9', 'prop theorem; DE ∥ BC']]),
        chain: [{ statement: 's1', reason: 'r1' }, { statement: 's2', reason: 'r1' }, { statement: 's3', reason: 'r2' }, { statement: 's4', reason: 'r3' }],
        prompt: propFig(L, { b, c, arcs: [['ABC', `${b}°`], ['ADE', '?', { r: 14 }]] }) +
          `In $\\triangle ABC$, $D$ is on $AB$ and $E$ is on $AC$. $AD=${L.AD}$, $DB=${L.DB}$, $AE=${L.AE}$, $EC=${L.EC}$ and $A\\hat BC=${deg(b)}$. Prove that $DE\\parallel BC$, and then that $A\\hat DE=${deg(b)}$. Add each statement with its reason, in order.`,
        hint: 'Work out both ratios from the lengths. Equal ratios give $DE\\parallel BC$ (converse prop theorem). Then the parallel lines give corresponding angles.',
        steps: [
          `$\\dfrac{AD}{DB}=${ratio(L.AD, L.DB)}$ (given lengths).`,
          `$\\dfrac{AE}{EC}=${ratio(L.AE, L.EC)}$ (given lengths).`,
          '$DE\\parallel BC$ (converse prop theorem).',
          `$A\\hat DE=A\\hat BC=${deg(b)}$ (corresp ∠s; $DE\\parallel BC$).`,
        ],
        ans: `${b} degrees`, ansTex: deg(b),
        warmup: PROP_WARMUP, why: PROP_WHY });
    }
    if (v === 1) {
      // Same idea, asked as a number: the angle at E.
      const L = propLengths(false);
      return withRecap(Object.assign(angNum(c, propFig(L, { b, c, arcs: [['ACB', `${c}°`], ['AED', '?', { r: 14 }]] }) +
        `In $\\triangle ABC$, $D$ is on $AB$ and $E$ is on $AC$. $AD=${L.AD}$, $DB=${L.DB}$, $AE=${L.AE}$, $EC=${L.EC}$ and $A\\hat CB=${deg(c)}$. Find $A\\hat ED$.`,
      'Compare $\\dfrac{AD}{DB}$ with $\\dfrac{AE}{EC}$ first. If they are equal, $DE\\parallel BC$, and then look for corresponding angles.',
      [`$\\dfrac{AD}{DB}=${ratio(L.AD, L.DB)}$ and $\\dfrac{AE}{EC}=${ratio(L.AE, L.EC)}$.`, '$DE\\parallel BC$ (converse prop theorem).', `$A\\hat ED=A\\hat CB=${deg(c)}$ (corresp ∠s; $DE\\parallel BC$).`]),
      { warmup: PROP_WARMUP, why: PROP_WHY }));
    }
    // Is it parallel? Equal ratios say yes; unequal ratios say no.
    const yes = Math.random() < 0.5, L = propLengths(!yes);
    const right = yes ? 'Yes: the ratios are equal' : 'No: the ratios are not equal';
    const opts = shuffle([right, yes ? 'No: the ratios are not equal' : 'Yes: the ratios are equal', 'Yes: $AD$ is shorter than $DB$', 'You cannot tell without an angle']).map(t => ({ tex: t, ok: t === right }));
    return withRecap({ type: 'mc', options: opts,
      prompt: propFig(L, { b, c }) + `In $\\triangle ABC$, $D$ is on $AB$ and $E$ is on $AC$. $AD=${L.AD}$, $DB=${L.DB}$, $AE=${L.AE}$ and $EC=${L.EC}$. Is $DE\\parallel BC$?`,
      hint: 'Work out $\\dfrac{AD}{DB}$ and $\\dfrac{AE}{EC}$ and compare them.',
      steps: [`$\\dfrac{AD}{DB}=${ratio(L.AD, L.DB)}$ and $\\dfrac{AE}{EC}=${ratio(L.AE, L.EC)}$.`,
        yes ? 'The ratios are equal, so $DE\\parallel BC$ (converse prop theorem).' : 'The ratios are not equal, so $DE$ is not parallel to $BC$.'],
      ans: right, ansTex: `\\text{${right.replace(/\$/g, '')}}`, warmup: PROP_WARMUP });
  }

  function riderPrompt(title, fig, body) {
    return fig + body;
  }

  // ---- Grade 12: similar triangles cut off by a parallel line ----
  const SIMRID_REV = 'simrid-v3';
  const SIM_RECAP = [
    ['Equal angles (∠∠∠)', 'If the three angles of one triangle equal the three angles of another, the triangles are similar.'],
    ['Similar triangles (|||△s)', 'In similar triangles the corresponding angles are equal and the corresponding sides are in the same ratio.'],
  ];
  function genEucSimilarRiders(kp) {
    const k = wantKp(1, kp);
    const m = pick([2, 3]), p = R(2, 7), r = R(2, 8), b = R(52, 74), c = R(48, 70);
    if (k === 0) {
      const AB = m * p, BC = m * r;
      return { type: 'num', val: BC, ans: String(BC), ansTex: String(BC), recap: SIM_RECAP, genRev: SIMRID_REV,
        prompt: FIG.simNested(b, c, 1 / m, { lens: [['AD', `${p}`], ['DB', `${AB - p}`], ['DE', `${r}`], ['BC', '?']] }) +
          `In $\\triangle ABC$, $D$ is on $AB$ and $E$ is on $AC$ with $DE\\parallel BC$. $AD=${p}$, $DB=${AB - p}$ and $DE=${r}$. Find $BC$.`,
        hint: 'The parallel line gives two pairs of corresponding angles, so $\\triangle ADE\\,|||\\,\\triangle ABC$. Then compare matching sides.',
        steps: [
          '$A\\hat DE=A\\hat BC$ and $A\\hat ED=A\\hat CB$ (corresp ∠s; $DE\\parallel BC$).',
          '$\\triangle ADE\\,|||\\,\\triangle ABC$ (∠∠∠).',
          `$\\dfrac{BC}{DE}=\\dfrac{AB}{AD}=\\dfrac{${AB}}{${p}}=${m}$ (|||△s).`,
          `$BC=${m}\\times${r}=${BC}$.`,
        ] };
    }
    const BC = m * r;
    return { type: 'geom', recap: SIM_RECAP, genRev: SIMRID_REV,
      statements: statements([
        ['s1', '△ADE ||| △ABC'],
        ['s2', `AD/AB = 1/${m}`],
        ['s3', `DE = ${r}`],
        ['s4', 'DE = ½ BC'],
      ]),
      reasons: reasons([
        ['r1', 'given'],
        ['r3', '|||△s'],
        ['r4', 'midpt theorem'],
      ]),
      chain: [{ statement: 's1', reason: 'r1' }, { statement: 's2', reason: 'r1' }, { statement: 's3', reason: 'r3' }],
      prompt: FIG.simNested(b, c, 1 / m, { arrows: false, lens: [['BC', `${BC}`]] }) +
        `$D$ is on $AB$ and $E$ is on $AC$. $\\triangle ADE\\,|||\\,\\triangle ABC$ with $\\dfrac{AD}{AB}=\\dfrac{1}{${m}}$ and $BC=${BC}$. Prove that $DE=${r}$. Add each statement with its reason, in order.`,
      hint: 'Corresponding sides of similar triangles are in the same ratio, so $\\dfrac{DE}{BC}=\\dfrac{AD}{AB}$.',
      steps: [
        '$\\triangle ADE\\,|||\\,\\triangle ABC$ (given).',
        `$\\dfrac{AD}{AB}=\\dfrac{1}{${m}}$ (given).`,
        `$\\dfrac{DE}{BC}=\\dfrac{AD}{AB}$, so $DE=\\dfrac{1}{${m}}\\times${BC}=${r}$ (|||△s).`,
      ],
      ans: String(r), ansTex: String(r) };
  }

  // ---- Grade 12 Euclidean geometry: circles and similar triangles ----
  // Each knowledge point mixes several kinds of item (find a length or angle,
  // name the reason, build a proof chain) with continuous number ranges.
  const GR12_REV = 'gr12geo-v3';
  const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]];
  // A right triangle with whole sides: d and h the legs, r the hypotenuse.
  function triple(maxR = 41) {
    for (;;) {
      const [a, b, c] = pick(TRIPLES), k = R(1, 3);
      if (c * k > maxR) continue;
      return Math.random() < 0.5 ? { d: a * k, h: b * k, r: c * k } : { d: b * k, h: a * k, r: c * k };
    }
  }
  function chainQ(fig, prompt, rows, distractS, distractR, ans, ansTex, hint) {
    const uniq = [...new Set(rows.map(r => r[1]))];
    return { type: 'geom',
      statements: statements(rows.map(([s], i) => ['s' + (i + 1), s]).concat([['s9', distractS]])),
      reasons: reasons(uniq.map((t, i) => ['r' + (i + 1), t]).concat([['r9', distractR]])),
      chain: rows.map(([, r], i) => ({ statement: 's' + (i + 1), reason: 'r' + (uniq.indexOf(r) + 1) })),
      prompt: fig + prompt + ' Add each statement with its reason, in order.', hint,
      steps: rows.map(([s, r]) => `${s} (${r}).`), ans, ansTex };
  }
  function reasonMC(fig, prompt, right, pool, hint, steps) {
    const opts = shuffle([right].concat(shuffle(pool.filter(r => r !== right)).slice(0, 3))).map(t => ({ tex: t, ok: t === right }));
    return { type: 'mc', options: opts, prompt: fig + prompt, hint, steps, ans: right, ansTex: `\\text{${right}}` };
  }
  const CIRCLE_REASONS = ['line from centre ⊥ to chord', 'line from centre to midpt of chord', 'radii', 'tan ⊥ radius',
    '∠ at centre = 2 × ∠ at circum', '∠ in semi-circle', '∠s in the same seg', 'opp ∠s of cyclic quad', 'ext ∠ of cyclic quad',
    'tan chord theorem', 'tans from common pt', 'opp ∠s of quad suppl'];
  const algebra = (val, prompt, hint, steps) => ({ type: 'num', val, ans: String(val), ansTex: `x=${val}`, prompt, hint, steps });
  const tag = q => { q.genRev = GR12_REV; return q; };
  const sgn = n => n < 0 ? `-${-n}` : `+${n}`;

  function genEucChords(kp) {
    const k = wantKp(1, kp);
    const t = triple();
    if (k === 0) {
      const v = R(0, 5);
      if (v === 0) return tag(lenNum(t.d, FIG.chord({ oa: true, lens: [['OA', `${t.r}`], ['AB', `${2 * t.h}`], ['OM', '?']] }) +
        `$O$ is the centre of the circle and $OM\\perp AB$. $OA=${t.r}$ cm and $AB=${2 * t.h}$ cm. Find $OM$.`,
        'The perpendicular from the centre cuts the chord in half, so $AM=\\frac12 AB$. Then use Pythagoras in $\\triangle OMA$.',
        [`$AM=\\frac12 AB=${t.h}$ cm (line from centre ⊥ to chord).`, `$OM^2=OA^2-AM^2=${t.r}^2-${t.h}^2=${t.d * t.d}$ (Pythagoras).`, `$OM=${t.d}$ cm.`]));
      if (v === 1) return tag(lenNum(2 * t.h, FIG.chord({ oa: true, lens: [['OA', `${t.r}`], ['OM', `${t.d}`], ['AB', '?']] }) +
        `$O$ is the centre of the circle and $OM\\perp AB$. $OA=${t.r}$ cm and $OM=${t.d}$ cm. Find the length of chord $AB$.`,
        'Find $AM$ with Pythagoras in $\\triangle OMA$. The perpendicular from the centre halves the chord, so $AB=2AM$.',
        [`$AM^2=OA^2-OM^2=${t.r}^2-${t.d}^2=${t.h * t.h}$ (Pythagoras).`, `$AM=${t.h}$ cm.`, `$AB=2AM=${2 * t.h}$ cm (line from centre ⊥ to chord).`]));
      if (v === 2) return tag(lenNum(t.r, FIG.chord({ oa: true, lens: [['AB', `${2 * t.h}`], ['OM', `${t.d}`], ['OA', '?']] }) +
        `$O$ is the centre of the circle and $OM\\perp AB$. $AB=${2 * t.h}$ cm and $OM=${t.d}$ cm. Find the radius.`,
        'The radius is $OA$. Halve the chord first, then use Pythagoras.',
        [`$AM=\\frac12 AB=${t.h}$ cm (line from centre ⊥ to chord).`, `$OA^2=OM^2+AM^2=${t.d}^2+${t.h}^2=${t.r * t.r}$ (Pythagoras).`, `Radius $OA=${t.r}$ cm.`]));
      if (v === 3) {
        const kk = t.r - t.d;
        return tag(algebra(t.d, FIG.chord({ oa: true, lens: [['OA', `x+${kk}`], ['OM', 'x'], ['AB', `${2 * t.h}`]] }) +
          `$O$ is the centre and $OM\\perp AB$. $OM=x$ cm, the radius is $(x+${kk})$ cm and $AB=${2 * t.h}$ cm. Find $x$.`,
          'Halve the chord, then write Pythagoras in $\\triangle OMA$ with the algebra. The $x^2$ terms cancel.',
          [`$AM=${t.h}$ cm (line from centre ⊥ to chord).`, `$(x+${kk})^2=x^2+${t.h}^2$ (Pythagoras).`, `$${2 * kk}x+${kk * kk}=${t.h * t.h}$, so $x=${t.d}$.`]));
      }
      if (v === 4) {
        const SETS = [[5, [[3, 4], [4, 3]]], [10, [[6, 8], [8, 6]]], [13, [[5, 12], [12, 5]]], [15, [[9, 12], [12, 9]]], [17, [[8, 15], [15, 8]]],
          [20, [[12, 16], [16, 12]]], [25, [[7, 24], [24, 7], [15, 20], [20, 15]]]];
        const [r, list] = pick(SETS), [p1, p2] = shuffle(list.slice()).slice(0, 2), same = Math.random() < 0.4 && p1[0] !== p2[0];
        const [d1, h1] = p1, [d2, h2] = p2, dist = same ? Math.abs(d1 - d2) : d1 + d2;
        return tag(lenNum(dist, FIG.twoChords(r, d1, d2, same) +
          `$AB\\parallel CD$ are chords of a circle with centre $O$ and radius ${r} cm, on ${same ? 'the same side' : 'opposite sides'} of $O$. $AB=${2 * h1}$ cm and $CD=${2 * h2}$ cm. $M$ and $N$ are their midpoints, and $O$, $M$, $N$ lie on one line perpendicular to both chords. Find the distance $MN$ between the chords.`,
          'Find each chord’s distance from the centre with Pythagoras, then add them (opposite sides) or subtract (same side).',
          [`$AM=${h1}$ cm, so $OM=\\sqrt{${r}^2-${h1}^2}=${d1}$ cm (line from centre ⊥ to chord; Pythagoras).`,
            `$CN=${h2}$ cm, so $ON=\\sqrt{${r}^2-${h2}^2}=${d2}$ cm (line from centre ⊥ to chord; Pythagoras).`,
            same ? `$MN=${Math.max(d1, d2)}-${Math.min(d1, d2)}=${dist}$ cm.` : `$MN=OM+ON=${d1}+${d2}=${dist}$ cm.`]));
      }
      return tag(reasonMC(FIG.chord({ oa: false }), '$O$ is the centre and $OM\\perp AB$. Which reason gives $AM=MB$?',
        'line from centre ⊥ to chord', CIRCLE_REASONS.concat(['given']),
        'You are told the line from the centre is perpendicular. Which theorem starts from that?',
        ['$OM\\perp AB$ (given).', '$AM=MB$ (line from centre ⊥ to chord).']));
    }
    const v = R(0, 4);
    if (v === 0) {
      const a = R(25, 65), phi = 90 - a;
      return tag(angNum(phi, FIG.chord({ a1: 270 - phi, a2: 270 + phi, oa: true, ticks: true, right: false, arcs: [['OAM', `${a}°`], ['AOM', '?']] }) +
        `$O$ is the centre and $M$ is the midpoint of chord $AB$. $O\\hat AM=${deg(a)}$. Find $A\\hat OM$.`,
        'The line from the centre to the midpoint of a chord is perpendicular to it, so $O\\hat MA=90^\\circ$.',
        ['$OM\\perp AB$ (line from centre to midpt of chord).', `$A\\hat OM=180^\\circ-90^\\circ-${deg(a)}=${deg(phi)}$ (sum of ∠s in △).`]));
    }
    if (v === 1) return tag(lenNum(t.d, FIG.chord({ oa: true, ticks: true, right: false, lens: [['OA', `${t.r}`], ['OM', '?']] }) +
      `$O$ is the centre and $M$ is the midpoint of chord $AB$. The radius is ${t.r} cm and $AB=${2 * t.h}$ cm. Find $OM$.`,
      'First say why $O\\hat MA=90^\\circ$. Then use Pythagoras.',
      ['$OM\\perp AB$ (line from centre to midpt of chord).', `$AM=${t.h}$ cm, so $OM^2=${t.r}^2-${t.h}^2=${t.d * t.d}$ (Pythagoras).`, `$OM=${t.d}$ cm.`]));
    if (v === 2) return tag(lenNum(t.r - t.d, FIG.chord({ oa: true, ticks: true, right: false, ext: true, lens: [['OA', `${t.r}`]] }) +
      `$O$ is the centre and $M$ is the midpoint of chord $AB$, with $AB=${2 * t.h}$ cm and radius ${t.r} cm. $OM$ is extended to meet the circle at $P$. Find $MP$.`,
      '$OP$ is a radius. Find $OM$ first, then $MP=OP-OM$.',
      ['$OM\\perp AB$ (line from centre to midpt of chord).', `$OM^2=${t.r}^2-${t.h}^2$, so $OM=${t.d}$ cm (Pythagoras).`, `$OP=${t.r}$ cm (radii).`, `$MP=${t.r}-${t.d}=${t.r - t.d}$ cm.`]));
    if (v === 3) {
      const phi = R(25, 65);
      return tag(chainQ(FIG.chord({ a1: 270 - phi, a2: 270 + phi, oa: true, ticks: true, right: false, arcs: [['AOM', `${phi}°`]] }),
        `$O$ is the centre, $M$ is the midpoint of chord $AB$ and $A\\hat OM=${deg(phi)}$. Prove that $O\\hat AM=${deg(90 - phi)}$.`,
        [['AM = MB', 'given'], ['OM ⊥ AB', 'line from centre to midpt of chord'], [`∠OAM = ${90 - phi}°`, 'sum of ∠s in △']],
        'OM = MB', 'tan ⊥ radius', `${90 - phi} degrees`, `${90 - phi}^\\circ`,
        'Start with what is given, then the right angle and its reason, then the angle sum.'));
    }
    return tag(reasonMC(FIG.chord({ ticks: true, right: false }), '$O$ is the centre and $M$ is the midpoint of chord $AB$. Which reason gives $OM\\perp AB$?',
      'line from centre to midpt of chord', CIRCLE_REASONS.concat(['given']),
      'Here you are told $M$ is the midpoint. Which theorem starts from a midpoint?',
      ['$AM=MB$ (given).', '$OM\\perp AB$ (line from centre to midpt of chord).']));
  }

  function genEucCyclic(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const v = R(0, 5);
      if (v === 0 || v === 1) {
        const c = R(20, 70), th = 2 * c, C = R(70, 110);
        if (v === 0) return tag(angNum(c, FIG.centre(th, { c: C, arcs: [['AOB', `${th}°`, { r: 16 }], ['ACB', '?', { r: 16 }]] }) +
          `$O$ is the centre and $A\\hat OB=${deg(th)}$. $C$ is on the circle, on the major arc. Find $A\\hat CB$.`,
          'Both angles stand on arc $AB$. The one at the centre is twice the one at the circle.',
          [`$A\\hat CB=\\frac12 A\\hat OB=\\frac12\\times${deg(th)}=${deg(c)}$ (∠ at centre = 2 × ∠ at circum).`]));
        return tag(angNum(th, FIG.centre(th, { c: C, arcs: [['AOB', '?', { r: 16 }], ['ACB', `${c}°`, { r: 16 }]] }) +
          `$O$ is the centre and $A\\hat CB=${deg(c)}$, with $C$ on the major arc. Find $A\\hat OB$.`,
          'The angle at the centre is twice the angle at the circle standing on the same arc.',
          [`$A\\hat OB=2A\\hat CB=2\\times${deg(c)}=${deg(th)}$ (∠ at centre = 2 × ∠ at circum).`]));
      }
      if (v === 2) {
        const b = R(20, 65), th = 180 - 2 * b;
        return tag(angNum(90 - b, FIG.centre(th, { ab: true, ticks: [['OA', 1], ['OB', 1]], arcs: [['OAB', `${b}°`, { r: 20 }], ['ACB', '?', { r: 16 }]] }) +
          `$O$ is the centre and $O\\hat AB=${deg(b)}$. $C$ is on the major arc. Find $A\\hat CB$.`,
          '$OA$ and $OB$ are radii, so $\\triangle OAB$ is isosceles. Find $A\\hat OB$ first.',
          ['$OA=OB$ (radii).', `$O\\hat BA=O\\hat AB=${deg(b)}$ (∠s opp equal sides).`, `$A\\hat OB=180^\\circ-2\\times${deg(b)}=${deg(th)}$ (sum of ∠s in △).`,
            `$A\\hat CB=\\frac12\\times${deg(th)}=${deg(90 - b)}$ (∠ at centre = 2 × ∠ at circum).`]));
      }
      if (v === 3) {
        const a = R(20, 70);
        return tag(angNum(90 - a, FIG.semi(a, { arcs: [['CAB', `${a}°`, { r: 22 }], ['CBA', '?', { r: 22 }]] }) +
          `$AB$ is a diameter of the circle with centre $O$, and $C$ is on the circle. $C\\hat AB=${deg(a)}$. Find $C\\hat BA$.`,
          'An angle standing on a diameter is $90^\\circ$. Then use the angle sum.',
          ['$A\\hat CB=90^\\circ$ (∠ in semi-circle).', `$C\\hat BA=180^\\circ-90^\\circ-${deg(a)}=${deg(90 - a)}$ (sum of ∠s in △).`]));
      }
      if (v === 4) {
        const c = R(25, 70), th = 2 * c;
        return tag(angNum(c, FIG.centre(th, { c: 125, d: 55, arcs: [['ACB', `${c}°`, { r: 16 }], ['ADB', '?', { r: 16 }]] }) +
          `$C$ and $D$ are on the major arc $AB$ of a circle with centre $O$. $A\\hat CB=${deg(c)}$. Find $A\\hat DB$.`,
          'Both angles stand on the same arc $AB$, on the same side of it.',
          [`$A\\hat DB=A\\hat CB=${deg(c)}$ (∠s in the same seg).`]));
      }
      const x = R(10, 30), m = R(5, 25), c = x + m, th = 2 * c, kk = th - 4 * x;
      if (c > 80) return genEucCyclic(0);
      return tag(algebra(x, FIG.centre(th, { arcs: [['AOB', `4x${sgn(kk)}°`, { r: 16 }], ['ACB', `x+${m}°`, { r: 16 }]] }) +
        `$O$ is the centre. $A\\hat OB=4x${sgn(kk)}^\\circ$ and $A\\hat CB=x+${m}^\\circ$, with $C$ on the major arc. Find $x$.`,
        'Write “angle at the centre = 2 × angle at the circle” as an equation.',
        [`$4x${sgn(kk)}=2(x+${m})$ (∠ at centre = 2 × ∠ at circum).`, `$2x=${2 * m - kk}$, so $x=${x}$.`]));
    }
    const v = R(0, 5);
    if (v === 0) {
      const a = R(62, 128);
      return tag(angNum(180 - a, FIG.cyclic(a, { arcs: [['DAB', `${a}°`], ['BCD', '?']] }) +
        `$ABCD$ is a cyclic quadrilateral and $\\hat A=${deg(a)}$. Find $\\hat C$.`,
        'Opposite angles of a cyclic quadrilateral add up to $180^\\circ$.',
        [`$\\hat C=180^\\circ-${deg(a)}=${deg(180 - a)}$ (opp ∠s of cyclic quad).`]));
    }
    if (v === 1) {
      const a = R(62, 128);
      return tag(angNum(a, FIG.cyclic(a, { ext: true, arcs: [['DAB', `${a}°`], ['BCE', '?']] }) +
        `$ABCD$ is a cyclic quadrilateral with $DC$ extended to $E$. $\\hat A=${deg(a)}$. Find $B\\hat CE$.`,
        'An exterior angle of a cyclic quadrilateral equals the interior angle opposite it.',
        [`$B\\hat CE=\\hat A=${deg(a)}$ (ext ∠ of cyclic quad).`]));
    }
    if (v === 2) {
      const x = R(15, 35), p = R(5, 30), A = 2 * x + p, Cc = 180 - A, q = Cc - 3 * x;
      if (A < 55 || A > 125) return genEucCyclic(1);
      return tag(algebra(x, FIG.cyclic(A, { arcs: [['DAB', `2x+${p}°`], ['BCD', `3x${sgn(q)}°`]] }) +
        `$ABCD$ is a cyclic quadrilateral with $\\hat A=2x+${p}^\\circ$ and $\\hat C=3x${sgn(q)}^\\circ$. Find $x$.`,
        'Opposite angles of a cyclic quadrilateral add up to $180^\\circ$. Add them and solve.',
        [`$(2x+${p})+(3x${sgn(q)})=180^\\circ$ (opp ∠s of cyclic quad).`, `$5x=${180 - p - q}$, so $x=${x}$.`]));
    }
    const tt = R(35, 80);
    if (v === 3) return tag(angNum(180 - tt, FIG.cyclic(tt, { centre: true, arcs: [['BOD', `${2 * tt}°`, { r: 16 }], ['BCD', '?']] }) +
      `$O$ is the centre and $ABCD$ is a cyclic quadrilateral. $B\\hat OD=${deg(2 * tt)}$. Find $B\\hat CD$.`,
      'Find $\\hat A$ first: it stands on the same arc as $B\\hat OD$. Then use the cyclic quadrilateral.',
      [`$\\hat A=\\frac12\\times${deg(2 * tt)}=${deg(tt)}$ (∠ at centre = 2 × ∠ at circum).`, `$B\\hat CD=180^\\circ-${deg(tt)}=${deg(180 - tt)}$ (opp ∠s of cyclic quad).`]));
    if (v === 4) return tag(chainQ(FIG.cyclic(tt, { centre: true, arcs: [['BOD', `${2 * tt}°`, { r: 16 }]] }),
      `$O$ is the centre, $ABCD$ is cyclic and $B\\hat OD=${deg(2 * tt)}$. Prove that $\\hat C=${deg(180 - tt)}$.`,
      [[`∠BOD = ${2 * tt}°`, 'given'], [`∠A = ${tt}°`, '∠ at centre = 2 × ∠ at circum'], [`∠C = ${180 - tt}°`, 'opp ∠s of cyclic quad']],
      `∠C = ${tt}°`, 'ext ∠ of cyclic quad', `${180 - tt} degrees`, `${180 - tt}^\\circ`,
      'Go from the centre to the circle first, then across the quadrilateral.'));
    const ext = Math.random() < 0.5, a = R(65, 120);
    return tag(reasonMC(FIG.cyclic(a, { ext }), ext ? '$ABCD$ is cyclic and $DC$ is extended to $E$. Which reason gives $B\\hat CE=\\hat A$?' : '$ABCD$ is cyclic. Which reason gives $\\hat A+\\hat C=180^\\circ$?',
      ext ? 'ext ∠ of cyclic quad' : 'opp ∠s of cyclic quad', CIRCLE_REASONS,
      ext ? 'The angle is outside the quadrilateral, next to $\\hat C$.' : 'The two angles are opposite each other in a quadrilateral whose corners are on the circle.',
      [ext ? '$B\\hat CE=\\hat A$ (ext ∠ of cyclic quad).' : '$\\hat A+\\hat C=180^\\circ$ (opp ∠s of cyclic quad).']));
  }

  function genEucTanChord(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const v = R(0, 5);
      if (v <= 1) {
        let t;
        do { t = triple(41); } while (t.h / t.d > 2.2 || t.h / t.d < 0.4);
        const th = Math.atan(t.h / t.d) * 180 / Math.PI;
        if (v === 0) return tag(lenNum(t.h, FIG.tangent(th, { lens: [['OT', `${t.d}`], ['OP', `${t.r}`], ['TP', '?']] }) +
          `$PT$ is a tangent to the circle with centre $O$ at $T$. $OT=${t.d}$ cm and $OP=${t.r}$ cm. Find $PT$.`,
          'The radius $OT$ meets the tangent at $90^\\circ$, so $\\triangle OTP$ is right-angled at $T$.',
          ['$O\\hat TP=90^\\circ$ (tan ⊥ radius).', `$PT^2=OP^2-OT^2=${t.r}^2-${t.d}^2=${t.h * t.h}$ (Pythagoras).`, `$PT=${t.h}$ cm.`]));
        return tag(lenNum(t.r, FIG.tangent(th, { lens: [['OT', `${t.d}`], ['TP', `${t.h}`], ['OP', '?']] }) +
          `$PT$ is a tangent to the circle with centre $O$ at $T$. The radius is ${t.d} cm and $PT=${t.h}$ cm. Find $OP$.`,
          'The tangent is perpendicular to the radius, so $OP$ is the hypotenuse.',
          ['$O\\hat TP=90^\\circ$ (tan ⊥ radius).', `$OP^2=${t.d}^2+${t.h}^2=${t.r * t.r}$ (Pythagoras).`, `$OP=${t.r}$ cm.`]));
      }
      if (v === 2) {
        const th = R(30, 62);
        return tag(angNum(90 - th, FIG.tangent(th, { arcs: [['TOP', `${th}°`, { r: 18 }], ['OPT', '?', { r: 30 }]] }) +
          `$PT$ is a tangent at $T$ to the circle with centre $O$. $T\\hat OP=${deg(th)}$. Find $O\\hat PT$.`,
          'The tangent meets the radius at $90^\\circ$. Then use the angle sum in $\\triangle OTP$.',
          ['$O\\hat TP=90^\\circ$ (tan ⊥ radius).', `$O\\hat PT=180^\\circ-90^\\circ-${deg(th)}=${deg(90 - th)}$ (sum of ∠s in △).`]));
      }
      if (v === 3) {
        const p = 2 * R(20, 50);
        return tag(angNum(90 - p / 2, FIG.twoTangents(p, { ab: true, arcs: [['APB', `${p}°`, { r: 26 }], ['PAB', '?', { r: 18 }], ['PBA', '', { r: 18 }]] }) +
          `$PA$ and $PB$ are tangents from $P$ to the circle with centre $O$. $A\\hat PB=${deg(p)}$. Find $P\\hat AB$.`,
          'Tangents from the same point are equal, so $\\triangle PAB$ is isosceles.',
          ['$PA=PB$ (tans from common pt).', '$P\\hat AB=P\\hat BA$ (∠s opp equal sides).', `$P\\hat AB=(180^\\circ-${deg(p)})\\div2=${deg(180 - p)}\\div2=${deg(90 - p / 2)}$ (sum of ∠s in △).`]));
      }
      if (v === 4) {
        const q = R(80, 140);
        return tag(angNum(180 - q, FIG.twoTangents(180 - q, { radii: true, ticks: false, arcs: [['AOB', `${q}°`, { r: 18 }], ['APB', '?', { r: 26 }]] }) +
          `$PA$ and $PB$ are tangents to the circle with centre $O$. $A\\hat OB=${deg(q)}$. Find $A\\hat PB$.`,
          'Both radii meet their tangents at $90^\\circ$, and the four angles of $OAPB$ add up to $360^\\circ$.',
          ['$O\\hat AP=O\\hat BP=90^\\circ$ (tan ⊥ radius).', `$A\\hat PB=360^\\circ-90^\\circ-90^\\circ-${deg(q)}=${deg(180 - q)}$ (sum of ∠s in quad).`]));
      }
      const a = R(2, 3), x = R(3, 12), b = R(1, 9), d = (a - 1) * x - b;
      if (d <= 0) return genEucTanChord(0);
      return tag(algebra(x, FIG.twoTangents(60) +
        `$PA$ and $PB$ are tangents from $P$. $PA=(${a}x-${b})$ cm and $PB=(x+${d})$ cm. Find $x$.`,
        'Tangents from the same outside point are equal. Set them equal and solve.',
        [`$${a}x-${b}=x+${d}$ (tans from common pt).`, `$${a - 1 === 1 ? '' : a - 1}x=${d + b}$, so $x=${x}$.`]));
    }
    const s = R(30, 70), b = R(Math.max(30, 95 - s), 150 - s), u = 180 - s - b;
    const v = R(0, 5);
    if (v === 0) return tag(angNum(s, FIG.tanChord(s, b, { arcs: [['STA', `${s}°`, { r: 26 }], ['TBA', '?', { r: 18 }]] }) +
      `$QS$ is a tangent to the circle at $T$. $S\\hat TA=${deg(s)}$. Find $T\\hat BA$.`,
      'The angle between the tangent and chord $TA$ equals the angle on the other side of the chord, at $B$.',
      [`$T\\hat BA=S\\hat TA=${deg(s)}$ (tan chord theorem).`]));
    if (v === 1) return tag(angNum(s, FIG.tanChord(s, b, { arcs: [['STA', '?', { r: 26 }], ['TBA', `${s}°`, { r: 18 }]] }) +
      `$QS$ is a tangent to the circle at $T$. $T\\hat BA=${deg(s)}$. Find $S\\hat TA$.`,
      '$T\\hat BA$ stands on chord $TA$, in the segment on the other side of $TA$ from $S$.',
      [`$S\\hat TA=T\\hat BA=${deg(s)}$ (tan chord theorem).`]));
    if (v === 2) return tag(angNum(u, FIG.tanChord(s, b, { arcs: [['STA', `${s}°`, { r: 26 }], ['ATB', `${b}°`, { r: 20 }], ['TAB', '?', { r: 18 }]] }) +
      `$QS$ is a tangent at $T$. $S\\hat TA=${deg(s)}$ and $A\\hat TB=${deg(b)}$. Find $T\\hat AB$.`,
      'Move the tangent angle into the triangle with the tan chord theorem, then use the angle sum.',
      [`$T\\hat BA=${deg(s)}$ (tan chord theorem).`, `$T\\hat AB=180^\\circ-${deg(b)}-${deg(s)}=${deg(u)}$ (sum of ∠s in △).`]));
    if (v === 3) return tag(angNum(u, FIG.tanChord(s, b, { arcs: [['TAB', `${u}°`, { r: 18 }], ['QTB', '?', { r: 26 }]] }) +
      `$QS$ is a tangent at $T$. $T\\hat AB=${deg(u)}$. Find $Q\\hat TB$.`,
      'The angle between the tangent and chord $TB$ equals the angle at $A$, across chord $TB$.',
      [`$Q\\hat TB=T\\hat AB=${deg(u)}$ (tan chord theorem).`]));
    if (v === 4) return tag(chainQ(FIG.tanChord(s, b, { arcs: [['STA', `${s}°`, { r: 26 }], ['ATB', `${b}°`, { r: 20 }]] }),
      `$QS$ is a tangent at $T$, $S\\hat TA=${deg(s)}$ and $A\\hat TB=${deg(b)}$. Prove that $T\\hat AB=${deg(u)}$.`,
      [[`∠STA = ${s}°`, 'given'], [`∠TBA = ${s}°`, 'tan chord theorem'], [`∠TAB = ${u}°`, 'sum of ∠s in △']],
      `∠TAB = ${s}°`, 'tan ⊥ radius', `${u} degrees`, `${u}^\\circ`, 'Use the tangent angle first, then the triangle.'));
    const opts = shuffle(['∠TBA', '∠TAB', '∠ATB', '∠QTB']).map(t2 => ({ tex: t2, ok: t2 === '∠TBA' }));
    return tag({ type: 'mc', options: opts, prompt: FIG.tanChord(s, b, { arcs: [['STA', `${s}°`, { r: 26 }]] }) +
      `$QS$ is a tangent at $T$. Which angle must equal $S\\hat TA$?`,
      hint: 'Look across chord $TA$ to the angle in the other segment: it stands on $TA$.',
      steps: [`$T\\hat BA=S\\hat TA$ (tan chord theorem): both stand on chord $TA$, on opposite sides of it.`], ans: '∠TBA', ansTex: '\\angle TBA' });
  }

  function genEucSimilar(kp) {
    const k = wantKp(1, kp);
    const b = R(48, 75), c = R(42, 70), a = 180 - b - c;
    if (k === 0) {
      const v = R(0, 4);
      if (v === 0) {
        const n2 = pick(['DEF', 'PQR', 'KLM', 'XYZ']);
        const right = `△ABC ||| △${n2}`;
        const wrong = [`△ABC ||| △${n2[1]}${n2[0]}${n2[2]}`, `△ABC ||| △${n2[0]}${n2[2]}${n2[1]}`, `△ABC ≡ △${n2}`];
        const opts = shuffle([right].concat(wrong)).map(t2 => ({ tex: t2, ok: t2 === right }));
        return tag({ type: 'mc', options: opts, prompt: FIG.simPair(b, c, pick([1.4, 1.6, 1.8]), { n2 }) +
          `In the diagram, $\\hat A=\\hat ${n2[0]}$ (one arc) and $\\hat C=\\hat ${n2[2]}$ (two arcs). Which statement is correct?`,
          hint: 'Match the letters in order: the vertex with one arc first, then the unmarked one, then the one with two arcs. Different sizes means similar, not congruent.',
          steps: [`$\\hat B=\\hat ${n2[1]}$ (sum of ∠s in △).`, `${right} (∠∠∠).`], ans: right, ansTex: `\\text{${right}}` });
      }
      if (v === 1) return tag(angNum(b, FIG.simPair(b, c, 1.5, { l1: `${a}°`, l4: `${c}°`, arcs: [['DEF', '?', { r: 20 }]] }) +
        `$\\triangle ABC\\,|||\\,\\triangle DEF$. $\\hat A=${deg(a)}$ and $\\hat F=${deg(c)}$. Find $\\hat E$.`,
        'Similar triangles have equal corresponding angles, so $\\hat D=\\hat A$. Then use the angle sum in $\\triangle DEF$.',
        [`$\\hat D=\\hat A=${deg(a)}$ (|||△s).`, `$\\hat E=180^\\circ-${deg(a)}-${deg(c)}=${deg(b)}$ (sum of ∠s in △).`]));
      if (v === 2) return tag(chainQ(FIG.simNested(b, c, pick([0.4, 0.5, 0.6])),
        'In $\\triangle ABC$, $D$ is on $AB$ and $E$ is on $AC$ with $DE\\parallel BC$. Prove that $\\triangle ADE\\,|||\\,\\triangle ABC$.',
        [['∠ADE = ∠ABC', 'corresp ∠s; DE ∥ BC'], ['∠AED = ∠ACB', 'corresp ∠s; DE ∥ BC'], ['∠A = ∠A', 'common'], ['△ADE ||| △ABC', '∠∠∠']],
        '△ADE ≡ △ABC', 'SAS', 'ADE similar ABC', '\\triangle ADE\\,|||\\,\\triangle ABC',
        'Find three pairs of equal angles: two from the parallel lines and one shared.'));
      if (v === 3) {
        const right = 'two pairs of equal angles';
        const opts = shuffle([right, 'one pair of equal angles', 'one pair of equal sides', 'the same perimeter']).map(t2 => ({ tex: t2, ok: t2 === right }));
        return tag({ type: 'mc', options: opts, prompt: FIG.simPair(b, c, 1.6, { n2: 'PQR' }) + 'What is the least you need to show to prove two triangles similar by ∠∠∠?',
          hint: 'If two angles match, the third must match too, because each triangle’s angles add up to $180^\\circ$.',
          steps: ['Two pairs of equal angles force the third pair to be equal (sum of ∠s in △), so all three match (∠∠∠).'], ans: right, ansTex: `\\text{${right}}` });
      }
      return tag(angNum(c, FIG.simNested(b, c, 0.5, { arcs: [['BAC', `${a}°`, { r: 16 }], ['ABC', `${b}°`], ['AED', '?']] }) +
        `In $\\triangle ABC$, $DE\\parallel BC$, $\\hat A=${deg(a)}$ and $\\hat B=${deg(b)}$. Find $A\\hat ED$.`,
        'Find $\\hat C$ with the angle sum, then carry it up to $E$ along the parallel lines.',
        [`$\\hat C=180^\\circ-${deg(a)}-${deg(b)}=${deg(c)}$ (sum of ∠s in △).`, `$A\\hat ED=\\hat C=${deg(c)}$ (corresp ∠s; DE ∥ BC).`]));
    }
    const v = R(0, 4);
    if (v === 0) {
      const [nu, de] = pick([[3, 2], [2, 1], [5, 2], [3, 1], [4, 3], [5, 3], [1, 2], [2, 3]]);
      const m1 = R(2, 6), m2 = R(2, 6), AB = de * m1, DE = nu * m1, BC = de * m2, EF = nu * m2;
      return tag(lenNum(EF, FIG.simPair(b, c, Math.max(0.6, Math.min(1.9, nu / de)), { lens: [['AB', `${AB}`], ['BC', `${BC}`], ['DE', `${DE}`], ['EF', '?']] }) +
        `$\\triangle ABC\\,|||\\,\\triangle DEF$ with $AB=${AB}$, $BC=${BC}$ and $DE=${DE}$ (cm). Find $EF$.`,
        'Corresponding sides are in the same ratio: $\\frac{EF}{BC}=\\frac{DE}{AB}$.',
        [`$\\dfrac{EF}{BC}=\\dfrac{DE}{AB}$ (|||△s).`, `$EF=${BC}\\times\\dfrac{${DE}}{${AB}}=${EF}$ cm.`]));
    }
    if (v === 1) {
      const p = R(2, 8), q = R(2, 8), m = R(2, 4), DE = p * m, BC = (p + q) * m;
      return tag(lenNum(BC, FIG.simNested(b, c, p / (p + q), { lens: [['AD', `${p}`], ['DB', `${q}`], ['DE', `${DE}`], ['BC', '?']] }) +
        `In $\\triangle ABC$, $DE\\parallel BC$ with $AD=${p}$, $DB=${q}$ and $DE=${DE}$ (cm). Find $BC$.`,
        'First say why the triangles are similar. Then compare $AB$ (the whole side) with $AD$.',
        ['△ADE ||| △ABC (∠∠∠).', `$\\dfrac{BC}{DE}=\\dfrac{AB}{AD}=\\dfrac{${p + q}}{${p}}$ (|||△s).`, `$BC=${DE}\\times\\dfrac{${p + q}}{${p}}=${BC}$ cm.`]));
    }
    if (v === 2) {
      const x = R(2, 9), q = R(2, 9), m = R(2, 4), DE = x * m, BC = (x + q) * m;
      return tag(algebra(x, FIG.simNested(b, c, x / (x + q), { lens: [['AD', 'x'], ['DB', `${q}`], ['DE', `${DE}`], ['BC', `${BC}`]] }) +
        `In $\\triangle ABC$, $DE\\parallel BC$, $AD=x$, $DB=${q}$, $DE=${DE}$ and $BC=${BC}$ (cm). Find $x$.`,
        'Write the ratio $\\frac{AD}{AB}=\\frac{DE}{BC}$ with $AB=x+' + q + '$, then cross-multiply.',
        ['△ADE ||| △ABC (∠∠∠).', `$\\dfrac{x}{x+${q}}=\\dfrac{${DE}}{${BC}}$ (|||△s).`, `$${BC}x=${DE}x+${DE * q}$, so $${BC - DE}x=${DE * q}$ and $x=${x}$.`]));
    }
    if (v === 3) {
      const right = 'AB/DE = BC/EF';
      const opts = shuffle([right, 'AB/DE = BC/DF', 'AB/EF = AC/DE', 'AB/DF = BC/EF']).map(t2 => ({ tex: t2, ok: t2 === right }));
      return tag({ type: 'mc', options: opts, prompt: FIG.simPair(b, c, 1.5) + '$\\triangle ABC\\,|||\\,\\triangle DEF$. Which ratio is correct?',
        hint: 'Pair the letters by position: $A\\leftrightarrow D$, $B\\leftrightarrow E$, $C\\leftrightarrow F$. So $AB$ goes with $DE$ and $BC$ with $EF$.',
        steps: ['$\\dfrac{AB}{DE}=\\dfrac{BC}{EF}=\\dfrac{AC}{DF}$ (|||△s).'], ans: right, ansTex: '\\frac{AB}{DE}=\\frac{BC}{EF}' });
    }
    const [nu, de] = pick([[3, 2], [2, 1], [5, 4], [4, 3], [5, 2]]);
    const u = R(1, 3), w = R(3, 8), h1 = de * u, s1 = nu * u, h2 = de * w, s2 = nu * w;
    const fig = FIG.shadow(h1, s1, h2, s2);
    // Metres, not the centimetres lenNum assumes.
    return tag(Object.assign(lenNum(h2, fig +
      `A pole $AB$ of height ${h1} m casts a shadow $BC$ of ${s1} m. At the same moment a tree $DE$ casts a shadow $EF$ of ${s2} m. Find the height of the tree (in metres).`,
      'Both triangles have a right angle and the same angle of the sun, so they are similar.',
      ['△ABC ||| △DEF (∠∠∠).', `$\\dfrac{DE}{AB}=\\dfrac{EF}{BC}$ (|||△s).`, `$DE=${h1}\\times\\dfrac{${s2}}{${s1}}=${h2}$ m.`]), { ansTex: `${h2}\\text{ m}` }));
  }

  function genEucCircleRiders(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const v = R(0, 4);
      if (v === 0 || v === 4) {
        const b = R(20, 65), th = 180 - 2 * b;
        const fig = FIG.centre(th, { ab: true, ticks: [['OA', 1], ['OB', 1]], arcs: [['OAB', `${b}°`, { r: 20 }], ['ACB', v === 0 ? '?' : '', { r: 16 }]] });
        if (v === 4) return tag(chainQ(fig, `$O$ is the centre and $O\\hat AB=${deg(b)}$. Prove that $A\\hat CB=${deg(90 - b)}$.`,
          [['OA = OB', 'radii'], [`∠OBA = ${b}°`, '∠s opp equal sides'], [`∠AOB = ${th}°`, 'sum of ∠s in △'], [`∠ACB = ${90 - b}°`, '∠ at centre = 2 × ∠ at circum']],
          `∠ACB = ${th}°`, 'tan chord theorem', `${90 - b} degrees`, `${90 - b}^\\circ`, 'Radii first, then the isosceles triangle, then the centre angle.'));
        return tag(angNum(90 - b, fig + `$O$ is the centre and $O\\hat AB=${deg(b)}$. $C$ is on the major arc. Find $A\\hat CB$.`,
          'Use the radii to find $A\\hat OB$, then halve it.',
          ['$OA=OB$ (radii).', `$O\\hat BA=O\\hat AB=${deg(b)}$ (∠s opp equal sides).`, `$A\\hat OB=180^\\circ-2\\times${deg(b)}=${deg(th)}$ (sum of ∠s in △).`, `$A\\hat CB=\\tfrac12\\times${deg(th)}=${deg(90 - b)}$ (∠ at centre = 2 × ∠ at circum).`]));
      }
      if (v === 1) {
        const c = R(25, 70), th = 2 * c;
        return tag(angNum(90 - c, FIG.centre(th, { ab: true, ticks: [['OA', 1], ['OB', 1]], arcs: [['ACB', `${c}°`, { r: 16 }], ['OAB', '?', { r: 20 }]] }) +
          `$O$ is the centre and $A\\hat CB=${deg(c)}$, with $C$ on the major arc. Find $O\\hat AB$.`,
          'Double to get the angle at the centre, then use the isosceles triangle $OAB$.',
          [`$A\\hat OB=2\\times${deg(c)}=${deg(th)}$ (∠ at centre = 2 × ∠ at circum).`, '$OA=OB$ (radii).', '$O\\hat AB=O\\hat BA$ (∠s opp equal sides).', `$O\\hat AB=(180^\\circ-${deg(th)})\\div2=${deg(180 - th)}\\div2=${deg(90 - c)}$ (sum of ∠s in △).`]));
      }
      if (v === 2) {
        const c = R(25, 70), th = 2 * c;
        return tag(angNum(90 - c, FIG.centre(th, { c: 125, d: 55, ab: true, ticks: [['OA', 1], ['OB', 1]], arcs: [['ADB', `${c}°`, { r: 16 }], ['OBA', '?', { r: 20 }]] }) +
          `$O$ is the centre, and $C$ and $D$ are on the major arc. $A\\hat DB=${deg(c)}$. Find $O\\hat BA$.`,
          'Get to the centre angle from $D$, then use the radii.',
          [`$A\\hat OB=2\\times${deg(c)}=${deg(th)}$ (∠ at centre = 2 × ∠ at circum).`, '$OA=OB$ (radii).', '$O\\hat BA=O\\hat AB$ (∠s opp equal sides).', `$O\\hat BA=(180^\\circ-${deg(th)})\\div2=${deg(180 - th)}\\div2=${deg(90 - c)}$ (sum of ∠s in △).`]));
      }
      const a = R(20, 65), dd = R(240, 300);
      return tag(angNum(90 - a, FIG.semi(a, { d: dd, arcs: [['CAB', `${a}°`, { r: 22 }], ['ADC', '?', { r: 18 }]] }) +
        `$AB$ is a diameter of the circle with centre $O$. $C$ and $D$ are on the circle on opposite sides of $AB$, and $C\\hat AB=${deg(a)}$. Find $A\\hat DC$.`,
        'Find $A\\hat BC$ first. $A\\hat DC$ and $A\\hat BC$ stand on the same chord $AC$.',
        ['$A\\hat CB=90^\\circ$ (∠ in semi-circle).', `$A\\hat BC=180^\\circ-90^\\circ-${deg(a)}=${deg(90 - a)}$ (sum of ∠s in △).`, `$A\\hat DC=A\\hat BC=${deg(90 - a)}$ (∠s in the same seg).`]));
    }
    const v = R(0, 4);
    if (v === 0 || v === 4) {
      const a = 2 * R(30, 60);
      const fig = FIG.cyclic(a, { bc: a, diag: ['BD'], ticks: [['BC', 1], ['CD', 1]], arcs: [['DAB', `${a}°`], ['CBD', v === 0 ? '?' : '', { r: 22 }]] });
      if (v === 4) return tag(chainQ(fig, `$ABCD$ is cyclic, $BC=CD$ and $\\hat A=${deg(a)}$. Prove that $C\\hat BD=${deg(a / 2)}$.`,
        [[`∠BCD = ${180 - a}°`, 'opp ∠s of cyclic quad'], ['∠CBD = ∠CDB', '∠s opp equal sides'], [`∠CBD = ${a / 2}°`, 'sum of ∠s in △']],
        `∠CBD = ${a}°`, 'ext ∠ of cyclic quad', `${a / 2} degrees`, `${a / 2}^\\circ`, 'Cross the quadrilateral first, then use the isosceles triangle BCD.'));
      return tag(angNum(a / 2, fig + `$ABCD$ is a cyclic quadrilateral with $BC=CD$ and $\\hat A=${deg(a)}$. Find $C\\hat BD$.`,
        'Find $\\hat C$ from the cyclic quadrilateral, then use the isosceles triangle $BCD$.',
        [`$B\\hat CD=180^\\circ-${deg(a)}=${deg(180 - a)}$ (opp ∠s of cyclic quad).`, '$C\\hat BD=C\\hat DB$ (∠s opp equal sides).', `$C\\hat BD=(180^\\circ-${deg(180 - a)})\\div2=${deg(a)}\\div2=${deg(a / 2)}$ (sum of ∠s in △).`]));
    }
    if (v === 1) {
      const e = R(55, 125);
      return tag(angNum(e, FIG.cyclic(90, { bc: 2 * e - 90, ab: 90, extB: true, arcs: [['CBE', `${e}°`, { r: 20 }], ['ADC', '?']] }) +
        `$ABCD$ is a cyclic quadrilateral and $AB$ is extended to $E$. $C\\hat BE=${deg(e)}$. Find $A\\hat DC$.`,
        'The exterior angle at $B$ equals the interior angle opposite $B$.',
        [`$A\\hat DC=C\\hat BE=${deg(e)}$ (ext ∠ of cyclic quad).`]));
    }
    if (v === 2) {
      let p, q;
      do { p = R(25, 55); q = R(25, 55); } while (p + q < 60 || p + q > 110);
      return tag(angNum(180 - p - q, FIG.cyclic(p + q, { bc: 2 * p, diag: ['AC'], arcs: [['BAC', `${p}°`, { r: 26 }], ['CAD', `${q}°`, { r: 34 }], ['BCD', '?']] }) +
        `$ABCD$ is a cyclic quadrilateral with diagonal $AC$. $B\\hat AC=${deg(p)}$ and $C\\hat AD=${deg(q)}$. Find $B\\hat CD$.`,
        'Add the two parts to get $\\hat A$, then cross the quadrilateral.',
        [`$B\\hat AD=${deg(p)}+${deg(q)}=${deg(p + q)}$.`, `$B\\hat CD=180^\\circ-${deg(p + q)}=${deg(180 - p - q)}$ (opp ∠s of cyclic quad).`]));
    }
    const yes = Math.random() < 0.6, pA = R(65, 125), rA = yes ? 180 - pA : 180 - pA + pick([-12, -8, -6, 6, 8, 12]);
    // The 'no' figure is not cyclic, so its angles are only marked, not labelled.
    const quad = FIG.cyclic(pA, { noCircle: true, push: yes ? 1 : 1.25, arcs: [['DAB', yes ? `${pA}°` : 'Â'], ['BCD', yes ? `${rA}°` : 'Ĉ']] });
    if (yes) return tag(reasonMC(quad,
      `In quadrilateral $ABCD$, $\\hat A=${deg(pA)}$ and $\\hat C=${deg(rA)}$. Which reason proves that $ABCD$ is a cyclic quadrilateral?`,
      'opp ∠s of quad suppl', ['opp ∠s of cyclic quad', 'ext ∠ of cyclic quad', '∠s in the same seg', 'sum of ∠s in quad', 'opp ∠s of quad suppl'],
      'You do not know yet that it is cyclic, so you need the converse: the reason that proves a quadrilateral is cyclic.',
      [`$\\hat A+\\hat C=${deg(pA)}+${deg(rA)}=180^\\circ$, so $ABCD$ is cyclic (opp ∠s of quad suppl).`]));
    const right = `No: Â + Ĉ = ${pA + rA}°, not 180°`;
    const opts = shuffle([right, `Yes: Â + Ĉ = ${pA + rA}°`, 'Yes: every quadrilateral is cyclic', 'Not enough information']).map(t2 => ({ tex: t2, ok: t2 === right }));
    return tag({ type: 'mc', options: opts, prompt: quad +
      `In quadrilateral $ABCD$, $\\hat A=${deg(pA)}$ and $\\hat C=${deg(rA)}$. Can the four corners lie on one circle?`,
      hint: 'A quadrilateral is cyclic exactly when its opposite angles add up to $180^\\circ$.',
      steps: [`$\\hat A+\\hat C=${pA + rA}^\\circ\\ne180^\\circ$, so $ABCD$ is not cyclic: in a cyclic quadrilateral the opposite angles add up to $180^\\circ$.`], ans: right, ansTex: `\\text{No}` });
  }

  function genEucMixed(kp) {
    const k = wantKp(1, kp);
    if (k === 0) {
      const s = R(25, 72), b = R(Math.max(35, 95 - s), 150 - s);
      const v = R(0, 4);
      if (v === 0) return tag(angNum(2 * s, FIG.tanChord(s, b, { centre: true, arcs: [['STA', `${s}°`, { r: 26 }], ['TOA', '?', { r: 16 }]] }) +
        `$QS$ is a tangent at $T$ to the circle with centre $O$. $S\\hat TA=${deg(s)}$. Find $T\\hat OA$.`,
        'Move the tangent angle to $B$ with the tan chord theorem, then double it at the centre.',
        [`$T\\hat BA=${deg(s)}$ (tan chord theorem).`, `$T\\hat OA=2\\times${deg(s)}=${deg(2 * s)}$ (∠ at centre = 2 × ∠ at circum).`]));
      if (v === 1) return tag(angNum(90 - s, FIG.tanChord(s, b, { centre: true, arcs: [['STA', `${s}°`, { r: 26 }], ['OAT', '?', { r: 18 }]] }) +
        `$QS$ is a tangent at $T$ to the circle with centre $O$. $S\\hat TA=${deg(s)}$. Find $O\\hat AT$.`,
        'The radius $OT$ meets the tangent at $90^\\circ$. Then $\\triangle OTA$ is isosceles.',
        ['$O\\hat TS=90^\\circ$ (tan ⊥ radius).', `$O\\hat TA=90^\\circ-${deg(s)}=${deg(90 - s)}$.`, '$OT=OA$ (radii).', `$O\\hat AT=O\\hat TA=${deg(90 - s)}$ (∠s opp equal sides).`]));
      if (v === 2) return tag(angNum(s, FIG.tanChord(s, b, { centre: true, arcs: [['TOA', `${2 * s}°`, { r: 16 }], ['STA', '?', { r: 26 }]] }) +
        `$QS$ is a tangent at $T$ to the circle with centre $O$. $T\\hat OA=${deg(2 * s)}$. Find $S\\hat TA$.`,
        'Halve the centre angle to get $T\\hat BA$, then use the tan chord theorem.',
        [`$T\\hat BA=\\frac12\\times${deg(2 * s)}=${deg(s)}$ (∠ at centre = 2 × ∠ at circum).`, `$S\\hat TA=T\\hat BA=${deg(s)}$ (tan chord theorem).`]));
      if (v === 3) return tag(angNum(90 - s, FIG.tanChord(s, b, { centre: true, arcs: [['TBA', `${s}°`, { r: 18 }], ['OTA', '?', { r: 30 }]] }) +
        `$QS$ is a tangent at $T$ to the circle with centre $O$. $T\\hat BA=${deg(s)}$. Find $O\\hat TA$.`,
        'Use the tan chord theorem to find $S\\hat TA$, then the right angle between the radius and the tangent.',
        [`$S\\hat TA=${deg(s)}$ (tan chord theorem).`, '$O\\hat TS=90^\\circ$ (tan ⊥ radius).', `$O\\hat TA=90^\\circ-${deg(s)}=${deg(90 - s)}$.`]));
      return tag(chainQ(FIG.tanChord(s, b, { centre: true, arcs: [['STA', `${s}°`, { r: 26 }]] }),
        `$QS$ is a tangent at $T$ to the circle with centre $O$, and $S\\hat TA=${deg(s)}$. Prove that $T\\hat OA=${deg(2 * s)}$.`,
        [[`∠STA = ${s}°`, 'given'], [`∠TBA = ${s}°`, 'tan chord theorem'], [`∠TOA = ${2 * s}°`, '∠ at centre = 2 × ∠ at circum']],
        `∠TOA = ${s}°`, 'tan ⊥ radius', `${2 * s} degrees`, `${2 * s}^\\circ`, 'Tangent angle to the circle first, then to the centre.'));
    }
    const v = R(0, 4);
    if (v === 0) {
      const r = R(4, 15);
      return tag(lenNum(r, FIG.midChords({ diameter: true, a: R(60, 120) }) +
        `$BC$ is a diameter of a circle with radius ${r} cm. $A$ is on the circle, and $M$ and $N$ are the midpoints of $AB$ and $AC$. Find $MN$.`,
        'A diameter is two radii. Then use the midpoint theorem in $\\triangle ABC$.',
        [`Diameter $BC=2\\times${r}=${2 * r}$ cm.`, `$MN=\\frac12 BC=${r}$ cm (midpt theorem).`]));
    }
    if (v === 1) {
      const b = R(40, 80);
      return tag(angNum(b, FIG.midChords({ a: 335 + 2 * b - 360, arcs: [['ABC', `${b}°`, { r: 20 }], ['AMN', '?', { r: 16 }]] }) +
        `$A$, $B$ and $C$ are on a circle. $M$ and $N$ are the midpoints of $AB$ and $AC$, and $A\\hat BC=${deg(b)}$. Find $A\\hat MN$.`,
        'The midpoint theorem gives $MN\\parallel BC$. Then look for corresponding angles.',
        ['$MN\\parallel BC$ (midpt theorem).', `$A\\hat MN=A\\hat BC=${deg(b)}$ (corresp ∠s; MN ∥ BC).`]));
    }
    if (v === 2 || v === 4) {
      const b = R(25, 65);
      const fig = FIG.midChords({ diameter: true, a: 2 * b, arcs: [['ABC', `${b}°`, { r: 22 }], ['ANM', v === 2 ? '?' : '', { r: 16 }]] });
      if (v === 4) return tag(chainQ(fig, `$BC$ is a diameter, $M$ and $N$ are the midpoints of $AB$ and $AC$, and $A\\hat BC=${deg(b)}$. Prove that $A\\hat NM=${deg(90 - b)}$.`,
        [['∠BAC = 90°', '∠ in semi-circle'], [`∠ACB = ${90 - b}°`, 'sum of ∠s in △'], ['MN ∥ BC', 'midpt theorem'], [`∠ANM = ${90 - b}°`, 'corresp ∠s; MN ∥ BC']],
        `∠ANM = ${b}°`, 'tan chord theorem', `${90 - b} degrees`, `${90 - b}^\\circ`, 'Circle fact first, then the triangle, then the midpoints.'));
      return tag(angNum(90 - b, fig + `$BC$ is a diameter of the circle. $M$ and $N$ are the midpoints of $AB$ and $AC$, and $A\\hat BC=${deg(b)}$. Find $A\\hat NM$.`,
        'Find $A\\hat CB$ using the diameter, then carry it up to $N$ with the midpoint theorem.',
        ['$B\\hat AC=90^\\circ$ (∠ in semi-circle).', `$A\\hat CB=180^\\circ-90^\\circ-${deg(b)}=${deg(90 - b)}$ (sum of ∠s in △).`, '$MN\\parallel BC$ (midpt theorem).', `$A\\hat NM=A\\hat CB=${deg(90 - b)}$ (corresp ∠s; MN ∥ BC).`]));
    }
    const a = R(40, 80);
    return tag(angNum(180 - a, FIG.midChords({ centre: true, b: 270 - a, c: 270 + a, a: R(75, 105), arcs: [['BAC', `${a}°`, { r: 18 }], ['MON', '?', { r: 16 }]] }) +
      `$O$ is the centre. $M$ and $N$ are the midpoints of chords $AB$ and $AC$, and $B\\hat AC=${deg(a)}$. Find $M\\hat ON$.`,
      'Both $OM$ and $ON$ meet their chords at right angles. Then use the angle sum of quadrilateral $AMON$.',
      ['$OM\\perp AB$ and $ON\\perp AC$ (line from centre to midpt of chord).', `$M\\hat ON=360^\\circ-90^\\circ-90^\\circ-${deg(a)}=${deg(180 - a)}$ (sum of ∠s in quad).`]));
  }

  // ---------- exponential equations and common powers (Gr 10-11 CAPS) ----------
  // Same-base equations, taking out the smallest power, and equations that
  // need it. Every answer is exact. Method order follows Siyavula Everything
  // Maths Gr 10-11, exponents (CC BY); numbers and wording are our own.
  const PRIME_POWERS = { 2: [2, 4, 8, 16, 32], 3: [3, 9, 27, 81], 5: [5, 25, 125] };
  const sgz = n => n === 0 ? '' : sg(n);
  const cx = c => c === 1 ? 'x' : c === -1 ? '-x' : `${c}x`;
  const pe = (m, a) => m === 1 ? lin1(a) : a === 0 ? `${m}x` : `${m}(${lin1(a)})`;
  const lin1 = (c, v = 'x') => c === 0 ? v : `${v}${c < 0 ? '-' : '+'}${Math.abs(c)}`;
  function genExpSolve(kp) {
    const k = wantKp(2, kp);
    if (k === 0) {
      // b1^(x+a) = b2^(x+b) with b1 = p^m, b2 = p^n, or b1^(x+a) = p^K.
      const p = pick([2, 2, 3, 5]);
      const pw = PRIME_POWERS[p];
      let m, n, a, b;
      do { m = R(1, pw.length - 1); n = R(1, pw.length - 1); a = R(-3, 3); b = R(-3, 3); } while (m === n || a === b);
      const B1 = pw[m - 1], B2 = pw[n - 1];
      if (Math.random() < 0.35) {
        const K = R(m + 1, Math.min(m * 4, 10));
        const x = frac(K - m * a, m);
        return { type: 'num', exact: true, val: x.v, ans: x.txt, ansTex: x.tex,
          prompt: `Solve for $x$: $$${B1}^{${lin1(a)}}=${p ** K}$$`,
          hint: `Write both sides as powers of ${p}, then set the exponents equal.`,
          steps: [`$${B1}=${p}^{${m}}$ and $${p ** K}=${p}^{${K}}$.`, `$${p}^{${pe(m, a)}}=${p}^{${K}}$, so $${pe(m, a)}=${K}$.`, `$x=${x.tex}$.`] };
      }
      const x = frac(n * b - m * a, m - n);
      return { type: 'num', exact: true, val: x.v, ans: x.txt, ansTex: x.tex,
        prompt: `Solve for $x$: $$${B1}^{${lin1(a)}}=${B2}^{${lin1(b)}}$$`,
        hint: `Write ${B1} and ${B2} as powers of ${p}, then set the exponents equal.`,
        steps: [`$${p}^{${pe(m, a)}}=${p}^{${pe(n, b)}}$ (same base).`, `$${cx(m)}${sgz(m * a)}=${cx(n)}${sgz(n * b)}$.`, m - n === 1 ? `$x=${x.tex}$.` : `$${cx(m - n)}=${n * b - m * a}$, so $x=${x.tex}$.`] };
    }
    if (k === 1) {
      // (p^(N+k) ± p^N) / (p^2)^h with N = 2h + e: no calculator can do it, a common factor can.
      const p = pick([2, 3, 5]), kk = p === 5 ? 1 : R(1, 2), plus = p === 2 && kk === 1 ? true : Math.random() < 0.6;
      const h = R(500, 1010), e = R(0, 1), N = 2 * h + e;
      const f = plus ? p ** kk + 1 : p ** kk - 1;
      const val = f * p ** e;
      const top = `${p}^{${N + kk}}${plus ? '+' : '-'}${p}^{${N}}`;
      return { type: 'num', exact: true, val, ans: String(val), ansTex: String(val),
        prompt: `Simplify without a calculator: $$\\dfrac{${top}}{${p * p}^{${h}}}$$`,
        hint: `Take out the smallest power, $${p}^{${N}}$, and write $${p * p}$ as $${p}^2$.`,
        steps: [`Top: $${top}=${p}^{${N}}\\left(${p}^{${kk}}${plus ? '+' : '-'}1\\right)=${p}^{${N}}\\cdot ${f}$ (take out the common factor).`,
          `Bottom: $${p * p}^{${h}}=\\left(${p}^{2}\\right)^{${h}}=${p}^{${2 * h}}$.`,
          `$\\dfrac{${p}^{${N}}\\cdot ${f}}{${p}^{${2 * h}}}=${p}^{${e}}\\cdot ${f}=${val}$.`] };
    }
    // p^(x+a) ± p^(x+b) = c, a > b: take out p^(x+b).
    const p = pick([2, 2, 3, 3, 5]);
    let a, b, plus, f;
    do { b = R(-2, 1); a = b + R(1, p === 5 ? 1 : 3); plus = Math.random() < 0.6; f = plus ? p ** (a - b) + 1 : p ** (a - b) - 1; } while (f <= 1);
    const s = R(1, p === 2 ? 5 : 3);
    const c = f * p ** s, x = s - b;
    const lhs = `${p}^{${lin1(a)}}${plus ? '+' : '-'}${p}^{${lin1(b)}}`;
    return { type: 'num', exact: true, val: x, ans: String(x), ansTex: String(x),
      prompt: `Solve for $x$: $$${lhs}=${c}$$`,
      hint: `Take out the smaller power, $${p}^{${lin1(b)}}$, as a common factor.`,
      steps: [`$${p}^{${lin1(b)}}\\left(${p}^{${a - b}}${plus ? '+' : '-'}1\\right)=${c}$ (take out the common factor).`,
        `$${p}^{${lin1(b)}}\\cdot ${f}=${c}$, so $${p}^{${lin1(b)}}=${c / f}=${p}^{${s}}$.`,
        `$${lin1(b)}=${s}$, so $x=${x}$.`] };
  }

  // ---------- equations with rational exponents ----------
  // x^(m/n) = c and a·x^(±m/n) = c, solved exactly by raising both sides to the
  // reciprocal power. Exponents with an even numerator and odd denominator are
  // left out here (x^(2/3) = 4 has two answers, ±8); the lesson explains why.
  function ratExp() {
    let m, n, kk;
    do { n = R(2, 5); m = R(1, 5); kk = R(2, 5); }
    while (gcd(m, n) !== 1 || m === n || (n % 2 === 1 && m % 2 === 0) || kk ** n > 1024 || kk ** m > 1024 || (m === 1 && Math.random() < 0.7));
    return { m, n, kk };
  }
  function genExpRatEq(kp) {
    const k = wantKp(1, kp);
    const { m, n, kk } = ratExp();
    const neg = Math.random() < (k === 0 ? 0.35 : 0.6);
    // x = kk^n (x > 1) or x = 1/kk^n (x < 1). x^(m/n) = kk^m or 1/kk^m.
    const small = neg ? Math.random() < 0.6 : false;
    const ex = frac(m, n);
    const exTex = `${neg ? '-' : ''}${ex.tex}`;
    const x = small ? frac(1, kk ** n) : frac(kk ** n);
    // value of x^(±m/n)
    const up = neg ? small : !small; // true when x^(e) = kk^m (a whole number)
    const v = up ? frac(kk ** m) : frac(1, kk ** m);
    const a = k === 1 ? R(2, 5) : 1;
    const rhs = frac(a * v.n, v.d);
    const recip = `${neg ? '-' : ''}${m === 1 ? n : `\\frac{${n}}{${m}}`}`;
    const steps = [];
    if (a !== 1) steps.push(`Divide both sides by ${a}: $x^{${exTex}}=${v.tex}$.`);
    steps.push(`Raise both sides to the reciprocal power $${recip}$: $\\left(x^{${exTex}}\\right)^{${recip}}=x^1$.`);
    const vBase = m === 1 ? (up ? `${kk}` : `${kk}^{-1}`) : up ? `${kk}^{${m}}` : `${kk}^{-${m}}`;
    steps.push(m === 1 && up ? `$x=${kk}^{${small ? -n : n}}=${x.tex}$.` : `$x=\\left(${v.tex}\\right)^{${recip}}=\\left(${vBase}\\right)^{${recip}}=${kk}^{${small ? -n : n}}=${x.tex}$.`);
    return { type: 'num', exact: true, val: x.v, ans: x.txt, ansTex: x.tex,
      prompt: `Solve for $x$ without a calculator: $$${a === 1 ? '' : a}x^{${exTex}}=${rhs.tex}$$`,
      hint: a !== 1 ? `Get $x^{${exTex}}$ on its own first, then raise both sides to the power $${recip}$.` : `Raise both sides to the power $${recip}$, the reciprocal of the exponent.`,
      steps };
  }

  // ---- TOG-41 gap KPs. Each block below is a new KP appended to an existing
  // topic (see extendGen after BRANCHED_COUNTS). Methods follow the NSC memos.

  // histograms kp2: read an ogive (cumulative frequency graph).
  function genOgive() {
    const ctx = pick([
      ['time (in minutes) learners took to finish a test', 'learners', 'minutes', 'took'],
      ['mass (in kg) of the parcels a courier delivered', 'parcels', 'kg', 'weighed'],
      ['speed (in km/h) of cars passing a camera', 'cars', 'km/h', 'were travelling at'],
      ['marks learners scored in a quiz', 'learners', 'marks', 'scored'],
    ]);
    const [what, who, unit, verb] = ctx;
    const w = unit === 'marks' ? 10 : pick([5, 10, 10, 20]), start = unit === 'marks' ? 10 * R(2, 4) : w * R(0, 3), m = 6;
    let f;
    do { f = Array.from({ length: m }, (_, i) => R(1, 6) + (i >= 1 && i <= 3 ? R(3, 10) : 0)); }
    while (f.filter(v => v === Math.max(...f)).length > 1);
    const cf = [0]; f.forEach(v => cf.push(cf[cf.length - 1] + v));
    const n = cf[m], b = i => start + i * w;
    const top = Math.ceil(n / 10) * 10, step = top > 80 ? 20 : 10;
    const X = i => 50 + i * 50, Y = v => 200 - v * 170 / top;
    let body = '';
    for (let v = 0; v <= top; v += step) body += `<line x1="50" y1="${Y(v).toFixed(1)}" x2="350" y2="${Y(v).toFixed(1)}" stroke="currentColor" stroke-opacity="0.18"/>` + N(42, Y(v) + 4, v, 0).replace('middle', 'end');
    for (let i = 0; i <= m; i++) body += `<line x1="${X(i)}" y1="25" x2="${X(i)}" y2="200" stroke="currentColor" stroke-opacity="0.18"/>` + N(X(i), 216, b(i), 0);
    body += L(50, 200, 355, 200) + L(50, 200, 50, 20);
    body += `<polyline points="${cf.map((v, i) => `${X(i)},${Y(v).toFixed(1)}`).join(' ')}" stroke="currentColor" stroke-width="2" fill="none"/>` + cf.map((v, i) => P(X(i), Y(v))).join('');
    body += N(200, 236, unit, 0) + `<text x="56" y="14" font-size="12" fill="currentColor" text-anchor="start">cumulative frequency</text>`;
    const fig = svg(370, 245, body, `Ogive of the ${what}`);
    const intro = `The ogive shows the ${what}. ${fig}`;
    const v = R(0, 4);
    const at = j => `Go up from $${b(j)}$ ${unit} to the curve and across: $${cf[j]}$ ${who}.`;
    if (v === 0) {
      const j = R(2, 5);
      return { type: 'num', val: n - cf[j], ans: `${n - cf[j]}`, ansTex: `${n - cf[j]}`,
        prompt: `${intro} How many ${who} ${verb} more than $${b(j)}$ ${unit}?`,
        hint: 'Read how many are below the value, then subtract from the total.',
        steps: [`Total (top of the ogive): $${n}$ ${who}.`, at(j), `More than $${b(j)}$: $${n}-${cf[j]}=${n - cf[j]}$`] };
    }
    if (v === 1) {
      const j = R(1, 3), k = R(j + 1, 5);
      return { type: 'num', val: cf[k] - cf[j], ans: `${cf[k] - cf[j]}`, ansTex: `${cf[k] - cf[j]}`,
        prompt: `${intro} How many ${who} ${verb} between $${b(j)}$ and $${b(k)}$ ${unit}?`,
        hint: 'Read the cumulative frequency at both values and subtract.',
        steps: [at(k), at(j), `Between: $${cf[k]}-${cf[j]}=${cf[k] - cf[j]}$`] };
    }
    if (v === 2) {
      const mi = f.indexOf(Math.max(...f));
      const cls = i => `${b(i)}<x\\le ${b(i + 1)}`;
      const others = [0, 1, 2, 3, 4, 5].filter(i => i !== mi).sort(() => Math.random() - 0.5).slice(0, 3);
      const opts = [{ tex: `$${cls(mi)}$`, ok: true }].concat(others.map(i => ({ tex: `$${cls(i)}$`, ok: false }))).sort(() => Math.random() - 0.5);
      return { type: 'mc', options: opts, ans: cls(mi), ansTex: cls(mi),
        prompt: `${intro} Write down the modal class.`,
        hint: 'The modal class has the biggest jump in cumulative frequency: the steepest part of the ogive.',
        steps: [`Class frequencies are the jumps: ${f.map((v2, i) => `$${cls(i)}$: $${cf[i + 1]}-${cf[i]}=${v2}$`).join('; ')}.`, `Biggest jump ($${f[mi]}$), so the modal class is $${cls(mi)}$.`] };
    }
    if (v === 3) {
      const j = R(1, 5);
      return { type: 'num', val: cf[j], ans: `${cf[j]}`, ansTex: `${cf[j]}`, prompt: `${intro} How many ${who} ${verb} at most $${b(j)}$ ${unit}?`,
        hint: 'Plot points sit at the upper end of each class, so read straight up from the value.', steps: [at(j), `So $${cf[j]}$ of the $${n}$ ${who} ${verb} at most $${b(j)}$ ${unit}.`] };
    }
    const [lab, frac] = pick([['median', 0.5], ['lower quartile', 0.25], ['upper quartile', 0.75]]);
    const pos = n * frac;
    let i = 0; while (cf[i + 1] < pos) i++;
    const val = b(i) + (pos - cf[i]) / f[i] * w;
    const est = Math.round(val * 10) / 10;
    return { type: 'num', val: est, tol: Math.max(1, w / 4), ans: `${est}`, ansTex: `${est}`,
      prompt: `${intro} Use the ogive to estimate the ${lab}.`,
      hint: `The ${lab} is the value at position $${frac}\\times n$ on the cumulative frequency axis.`,
      steps: [`Position: $${frac}\\times${n}=${dec(pos)}$`, `Go across from $${dec(pos)}$ to the curve and down: between $${b(i)}$ and $${b(i + 1)}$.`, `Estimate: about $${est}$ ${unit} (a reading close to this is accepted).`] };
  }

  // ---- graph-ineq: inequalities read from drawn graphs.
  // A plotted figure: f solid, g dashed, key x-values marked on the axis.
  function plotFig(o) {
    const [xa, xb] = o.xr, [ya, yb] = o.yr, W = 360, H = 240, m = 22;
    const X = x => m + (x - xa) / (xb - xa) * (W - 2 * m), Y = y => H - m - (y - ya) / (yb - ya) * (H - 2 * m);
    let b = '';
    const y0 = Math.min(H - m, Math.max(m, Y(0))), x0 = Math.min(W - m, Math.max(m, X(0)));
    b += L(m - 6, y0, W - m + 6, y0) + L(x0, H - m + 6, x0, m - 6) + N(W - m + 12, y0 + 4, 'x', 0) + N(x0 + 12, m - 2, 'y', 0);
    for (const a of o.asym || []) b += `<line x1="${X(a).toFixed(1)}" y1="${m}" x2="${X(a).toFixed(1)}" y2="${H - m}" stroke="currentColor" stroke-width="1" stroke-dasharray="2 4"/>`;
    o.fns.forEach((fn, k) => {
      let d = '', pen = false, prev = null;
      for (let i = 0; i <= 300; i++) {
        const x = xa + (xb - xa) * i / 300, y = fn(x);
        const ok = isFinite(y) && y >= ya - (yb - ya) && y <= yb + (yb - ya) && !(prev != null && Math.abs(y - prev) > (yb - ya));
        if (ok) { d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)},${Math.min(H + 40, Math.max(-40, Y(y))).toFixed(1)} `; pen = true; } else pen = false;
        prev = isFinite(y) ? y : null;
      }
      b += `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2"${k ? ' stroke-dasharray="7 5"' : ''}/>`;
    });
    b = `<defs><clipPath id="pc"><rect x="${m}" y="${m}" width="${W - 2 * m}" height="${H - 2 * m}"/></clipPath></defs>` + b.replace(/<path /g, '<path clip-path="url(#pc)" ');
    for (const x of o.marks || []) if (Math.abs(X(x) - x0) > 8) b += L(X(x), y0 - 3, X(x), y0 + 3) + N(X(x) + ((o.asym || []).includes(x) ? 6 + 4 * String(x).length : 0), (o.dots || []).some(p => Math.abs(X(p[0]) - X(x)) < 12 && Y(p[1]) > y0 - 2 && Y(p[1]) < y0 + 26) ? y0 - 13 : y0 + 17, x, 0);
    for (const p of o.dots || []) b += P(X(p[0]), Y(p[1]));
    return svg(W, H, b, o.caption);
  }
  // The solution set of `sign(x) rel 0` from critical points: zeros (included
  // when the inequality allows equality) and asymptotes (never included).
  function solveSigns(h, crit, rel, lo = -Infinity, hi = Infinity) {
    const cs = crit.slice().sort((a, b) => a.x - b.x), eq = rel === '\\ge' || rel === '\\le';
    const want = v => rel === '>' || rel === '\\ge' ? v > 0 : v < 0;
    const pts = [lo].concat(cs.map(c => c.x), [hi]);
    const parts = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const t = !isFinite(a) ? b - 1 : !isFinite(b) ? a + 1 : (a + b) / 2;
      if (!want(h(t))) continue;
      const inA = i > 0 ? cs[i - 1].kind === 'zero' && eq : isFinite(lo);
      const inB = i + 1 < pts.length - 1 ? cs[i].kind === 'zero' && eq : isFinite(hi);
      parts.push({ a, b, inA, inB });
    }
    return parts;
  }
  function setTex(parts, u = '') {
    if (!parts.length) return '\\text{no } x';
    return parts.map(({ a, b, inA, inB }) => {
      const la = inA ? '\\le' : '<', lb = inB ? '\\le' : '<';
      if (!isFinite(a)) return `x${lb} ${b}${u}`;
      if (!isFinite(b)) return `x${inA ? '\\ge' : '>'} ${a}${u}`;
      return `${a}${u}${la} x${lb} ${b}${u}`;
    }).join('\\ \\text{or}\\ ');
  }
  const FLIP = { '>': '\\le', '\\ge': '<', '<': '\\ge', '\\le': '>' };
  const LOOSE = { '>': '\\ge', '\\ge': '>', '<': '\\le', '\\le': '<' };
  function ineqMC(h, crit, rel, lo, hi, u) {
    const right = setTex(solveSigns(h, crit, rel, lo, hi), u);
    const cands = [setTex(solveSigns(h, crit, FLIP[rel], lo, hi), u), setTex(solveSigns(h, crit, LOOSE[rel], lo, hi), u),
      setTex(solveSigns(h, crit, FLIP[LOOSE[rel]], lo, hi), u), setTex(solveSigns(h, crit.map(c => ({ x: c.x, kind: 'zero' })), rel === '>' || rel === '<' ? LOOSE[rel] : rel, lo, hi), u)];
    const seen = new Set([right]), wrong = [];
    for (const c of cands) if (!seen.has(c)) { seen.add(c); wrong.push(c); }
    const opts = [{ tex: `$${right}$`, ok: true }].concat(wrong.slice(0, 3).map(t => ({ tex: `$${t}$`, ok: false })));
    return { opts: opts.sort(() => Math.random() - 0.5), right };
  }
  function genGraphIneq(kp) {
    const k = wantKp(1, kp);
    const rel = pick(['>', '\\ge', '<', '\\le']);
    if (k === 0) {
      const v = R(0, 3);
      if (v === 0) {
        // Parabola and a line meeting at x1 < x2.
        const a = pick([1, -1]), r1 = R(-4, 0), r2 = R(r1 + 2, 5);
        const f = x => a * (x - r1) * (x - r2);
        let x1, x2; do { x1 = R(-4, 3); x2 = R(x1 + 2, 6); } while (x1 === r1 && x2 === r2);
        const m = (f(x2) - f(x1)) / (x2 - x1), c = f(x1) - m * x1, g = x => m * x + c;
        const h = x => f(x) - g(x), { opts, right } = ineqMC(h, [{ x: x1, kind: 'zero' }, { x: x2, kind: 'zero' }], rel);
        const ys = [f(x1), f(x2), f((r1 + r2) / 2), 0];
        const fig = plotFig({ xr: [Math.min(x1, r1) - 2, Math.max(x2, r2) + 2], yr: [Math.min(...ys) - 3, Math.max(...ys) + 3], fns: [f, g], marks: [x1, x2], dots: [[x1, f(x1)], [x2, f(x2)]], caption: `f (solid parabola) and g (dashed line) meet where x = ${x1} and x = ${x2}` });
        return { type: 'mc', options: opts, ans: right, ansTex: right,
          prompt: `The graphs of a parabola $f$ (opening ${a < 0 ? 'downward' : 'upward'}) and a straight line $g$ intersect where $x=${x1}$ and $x=${x2}$. ${fig} For which values of $x$ is $f(x)${rel} g(x)$?`,
          hint: `$f(x)${rel} g(x)$ asks where the graph of $f$ is ${rel === '>' || rel === '\\ge' ? 'above' : 'below'} the graph of $g$. Read between or outside the intersections.`,
          steps: [`The graphs meet at $x=${x1}$ and $x=${x2}$, so these are the boundaries.`, `$f$ is ${a < 0 ? 'above' : 'below'} $g$ between them and ${a < 0 ? 'below' : 'above'} $g$ outside them.`, `${rel === '\\ge' || rel === '\\le' ? 'Equality is allowed, so the intersections are included' : 'Strict inequality, so the intersections are left out'}: $${right}$`] };
      }
      if (v === 1) {
        // f(x) > its y-intercept value: between 0 and the mirror point.
        const a = pick([1, -1]), s = pick([2, 3, 4, 5, 6]), c = R(2, 8);
        const f = x => -a * x * (x - s) + c, h = x => f(x) - c;
        const { opts, right } = ineqMC(h, [{ x: 0, kind: 'zero' }, { x: s, kind: 'zero' }], rel);
        const ys = [c, f(s / 2), 0];
        const fig = plotFig({ xr: [-2, s + 2], yr: [Math.min(...ys) - 3, Math.max(...ys) + 3], fns: [f, () => c], marks: [s], dots: [[0, c], [s, c]], caption: `f, with turning point at x = ${s / 2}, and the line y = ${c}` });
        return { type: 'mc', options: opts, ans: right, ansTex: right,
          prompt: `The parabola $f$ (opening ${a > 0 ? 'downward' : 'upward'}) cuts the $y$-axis at $(0;\\,${c})$ and its axis of symmetry is $x=${dec(s / 2)}$. ${fig} For which values of $x$ is $f(x)${rel} ${c}$?`,
          hint: `Draw the line $y=${c}$. By symmetry it meets $f$ again at $x=2\\times${dec(s / 2)}$.`,
          steps: [`The line $y=${c}$ meets $f$ at $x=0$ and, by symmetry about $x=${dec(s / 2)}$, at $x=${s}$.`, `$f$ is ${a > 0 ? 'above' : 'below'} the line between $0$ and $${s}$.`, `$${right}$`] };
      }
      if (v === 2) {
        // Hyperbola g(x) = a/(x - p) + q above or below the x-axis.
        let A, p, q, x0;
        do { q = Rnz(-3, 3); x0 = R(-4, 5); p = R(-3, 4); A = q * (p - x0); } while (A === 0 || p === x0);
        const g = x => A / (x - p) + q, { opts, right } = ineqMC(g, [{ x: x0, kind: 'zero' }, { x: p, kind: 'asym' }], rel);
        const fig = plotFig({ xr: [Math.min(p, x0) - 4, Math.max(p, x0) + 4], yr: [-6, 6], fns: [g], asym: [p], marks: [x0, p], dots: [[x0, 0]], caption: `g with asymptotes x = ${p} and y = ${q}, cutting the x-axis at x = ${x0}` });
        return { type: 'mc', options: opts, ans: right, ansTex: right,
          prompt: `The hyperbola $g(x)=\\frac{${A}}{x${sg(-p)}}${sg(q)}$ has asymptotes $x=${p}$ and $y=${q}$ and cuts the $x$-axis at $x=${x0}$. ${fig} For which values of $x$ is $g(x)${rel} 0$?`,
          hint: 'Read where the graph is above (or below) the $x$-axis. The asymptote is a boundary that is never included.',
          steps: [`Boundaries: the $x$-intercept $x=${x0}$ and the vertical asymptote $x=${p}$ (where $g$ is undefined).`, `Read the sign of $g$ on each side from the graph.`, `$${right}$` + (rel === '\\ge' || rel === '\\le' ? ` ($x=${p}$ is excluded, $x=${x0}$ is included)` : '')] };
      }
      // Trig: a sine or cosine graph against a horizontal line.
      const [fn, name, k2, lo, hi, z] = pick([
        [x => Math.sin(x * Math.PI / 180), '\\sin x', '\\tfrac{1}{2}', 0, 360, [30, 150]],
        [x => Math.cos(x * Math.PI / 180), '\\cos x', '\\tfrac{1}{2}', 0, 360, [60, 300]],
        [x => Math.sin(x * Math.PI / 180), '\\sin x', '-\\tfrac{1}{2}', 0, 360, [210, 330]],
        [x => Math.cos(x * Math.PI / 180), '\\cos x', '-\\tfrac{1}{2}', -180, 180, [-120, 120]],
      ]);
      const kv = k2[0] === '-' ? -0.5 : 0.5, h = x => fn(x) - kv;
      const parts = solveSigns(h, z.map(x => ({ x, kind: 'zero' })), rel, lo, hi);
      const right = setTex(parts, '^\\circ');
      const alt = [FLIP[rel], LOOSE[rel], FLIP[LOOSE[rel]]].map(r => setTex(solveSigns(h, z.map(x => ({ x, kind: 'zero' })), r, lo, hi), '^\\circ'));
      const seen = new Set([right]), opts = [{ tex: `$${right}$`, ok: true }];
      for (const t of alt) if (!seen.has(t)) { seen.add(t); opts.push({ tex: `$${t}$`, ok: false }); }
      const fig = plotFig({ xr: [lo, hi], yr: [-1.4, 1.4], fns: [fn, () => kv], marks: z, dots: z.map(x => [x, kv]), caption: `y = ${name.replace('\\', '')} for x from ${lo}° to ${hi}° with the line y = ${kv}` });
      return { type: 'mc', options: opts.sort(() => Math.random() - 0.5), ans: right, ansTex: right,
        prompt: `The graph of $y=${name}$ is drawn for $x\\in[${lo}^\\circ;${hi}^\\circ]$ with the line $y=${k2}$. They meet at $x=${z[0]}^\\circ$ and $x=${z[1]}^\\circ$. ${fig} For which values of $x$ in this interval is $${name}${rel} ${k2}$?`,
        hint: 'Read where the curve is above (or below) the line, inside the given interval only.',
        steps: [`Boundaries: $x=${z[0]}^\\circ$ and $x=${z[1]}^\\circ$, and the ends of the interval.`, `Read where the curve is ${rel === '>' || rel === '\\ge' ? 'above' : 'below'} the line.`, `$${right}$`] };
    }
    // k === 1: the sign of a product f(x)·g(x).
    const a = pick([1, -1]); let r1, r2, r3;
    do { r1 = R(-5, 1); r2 = R(r1 + 2, 6); r3 = R(-5, 6); } while (r3 === r1 || r3 === r2);
    const mg = pick([1, -1, 2, -2]);
    const f = x => a * (x - r1) * (x - r2), g = x => mg * (x - r3), h = x => f(x) * g(x);
    const crit = [r1, r2, r3].map(x => ({ x, kind: 'zero' }));
    const { opts, right } = ineqMC(h, crit, rel);
    const ys = [f((r1 + r2) / 2), g(r1 - 2), g(r2 + 2), 0];
    const fig = plotFig({ xr: [Math.min(r1, r3) - 2, Math.max(r2, r3) + 2], yr: [Math.max(-14, Math.min(...ys) - 2), Math.min(14, Math.max(...ys) + 2)], fns: [f, g], marks: [r1, r2, r3], caption: `f (solid parabola) cuts the x-axis at ${r1} and ${r2}; g (dashed line) cuts it at ${r3}` });
    const signs = [r1, r2, r3].sort((p, q) => p - q);
    return { type: 'mc', options: opts, ans: right, ansTex: right,
      prompt: `The parabola $f$ (opening ${a < 0 ? 'downward' : 'upward'}) cuts the $x$-axis at $x=${r1}$ and $x=${r2}$, and the line $g$ (${mg > 0 ? 'increasing' : 'decreasing'}) cuts it at $x=${r3}$. ${fig} For which values of $x$ is $f(x)\\cdot g(x)${rel} 0$?`,
      hint: 'A product is positive when both factors have the same sign and negative when they differ. Use the $x$-intercepts of both graphs as boundaries.',
      steps: [`Boundaries: $x=${signs.join(',\\ ')}$.`, `On each interval read the sign of $f$ (above or below the axis) and of $g$, then multiply the signs.`, `${rel === '>' || rel === '<' ? 'Strict, so the intercepts are left out' : 'Equality allowed, so the intercepts are included'}: $${right}$`] };
  }

  // derivative-graph kp2: concavity from f''. kp3: point of inflection, and f'' as a rate.
  function cubicPick() {
    let a, b, c, d;
    do { a = pick([1, -1, 2, -2]); b = Rnz(-9, 9); c = R(-12, 12); d = R(-8, 8); } while ((2 * b) % (6 * a) !== 0 && R(0, 1));
    return { a, b, c, d, tex: poly([a, b, c, d]), d2: [6 * a, 2 * b], pi: frac(-2 * b, 6 * a) };
  }
  function genConcavity() {
    const v = R(0, 3), up = R(0, 1) === 1;
    const word = up ? 'concave up' : 'concave down', rel = up ? '>' : '<';
    const mcOf = (p, side) => {
      const opts = [`x>${p.tex}`, `x<${p.tex}`, 'x\\in\\mathbb{R}', `x=${p.tex}`];
      return opts.map((t, i) => ({ tex: `$${t}$`, ok: i === side })).sort(() => Math.random() - 0.5);
    };
    if (v === 0 || v === 1) {
      const f = cubicPick();
      const [A, B] = f.d2, p = f.pi;
      const side = ((A > 0) === up) ? 0 : 1, right = side ? `x<${p.tex}` : `x>${p.tex}`;
      const given = v === 0 ? `f(x)=${f.tex}` : `f'(x)=${poly([3 * f.a, 2 * f.b, f.c])}`;
      return { type: 'mc', options: mcOf(p, side), ans: right, ansTex: right,
        prompt: `Given: $${given}$. For which values of $x$ is $f$ ${word}?`,
        hint: `$f$ is ${word} where $f''(x)${rel}0$.`,
        steps: (v === 0 ? [`$f'(x)=${poly([3 * f.a, 2 * f.b, f.c])}$`] : []).concat([`$f''(x)=${poly([A, B])}$`, `${word}: $${poly([A, B])}${rel}0$`, `$${right}$` + (A < 0 ? ' (dividing by a negative number turns the sign round)' : '')]) };
    }
    if (v === 2) {
      const a = Rnz(-3, 3), b = R(-6, 6), c = R(-9, 9);
      const all = (a > 0) === up;
      const opts = [{ tex: '$x\\in\\mathbb{R}$ (all $x$)', ok: all }, { tex: 'no values of $x$', ok: !all }, { tex: '$x>0$', ok: false }, { tex: `$x<0$`, ok: false }];
      return { type: 'mc', options: opts.sort(() => Math.random() - 0.5), ans: all ? 'all x' : 'none', ansTex: all ? 'x\\in\\mathbb{R}' : '\\text{no }x',
        prompt: `Given: $g(x)=${poly([a, b, c])}$. For which values of $x$ is $g''(x)${rel}0$?`,
        hint: 'Differentiate twice. A parabola has a constant second derivative.',
        steps: [`$g'(x)=${poly([2 * a, b])}$`, `$g''(x)=${2 * a}$ for every $x$.`, `$${2 * a}${rel}0$ is ${all ? 'always true, so all real $x$' : 'never true, so no values of $x$'}.`] };
    }
    // y = -f(x): concavity swaps.
    const f = cubicPick(), [A, B] = f.d2, p = f.pi;
    const side = ((A > 0) !== up) ? 0 : 1, right = side ? `x<${p.tex}` : `x>${p.tex}`;
    return { type: 'mc', options: mcOf(p, side), ans: right, ansTex: right,
      prompt: `Given: $f(x)=${f.tex}$. For which values of $x$ is $y=-f(x)$ ${word}?`,
      hint: `Reflecting in the $x$-axis swaps concave up and concave down. Find where $f$ is ${up ? 'concave down' : 'concave up'}.`,
      steps: [`$f''(x)=${poly([A, B])}$`, `$y=-f(x)$ is ${word} where $f$ is ${up ? 'concave down' : 'concave up'}: $${poly([A, B])}${up ? '<' : '>'}0$`, `$${right}$`] };
  }
  function genInflection() {
    const v = R(0, 3);
    if (v === 0) {
      const f = cubicPick(), p = f.pi;
      const ask = pick([['the $x$-coordinate of the point of inflection of $f$', 'inflection'], [`the $x$-coordinate of the point where $f'(x)$ is a ${f.a < 0 ? 'maximum' : 'minimum'}`, 'extreme']]);
      return { type: 'num', val: p.v, ans: p.txt, ansTex: p.tex,
        prompt: `Given: $f(x)=${f.tex}$. Determine ${ask[0]}.`,
        hint: ask[1] === 'inflection' ? "At a point of inflection $f''(x)=0$ and the concavity changes." : "$f'$ is a quadratic; its turning point is where its own derivative, $f''$, is zero.",
        steps: [`$f'(x)=${poly([3 * f.a, 2 * f.b, f.c])}$`, `$f''(x)=${poly(f.d2)}=0$`, `$x=${p.tex}$`] };
    }
    if (v === 1) {
      let x1, x2; do { x1 = R(-5, 3); x2 = R(x1 + 1, 6); } while ((x1 + x2) === 0 && R(0, 1));
      const p = frac(x1 + x2, 2);
      return { type: 'num', val: p.v, ans: p.txt, ansTex: p.tex,
        prompt: `A cubic graph $g$ has turning points at $x=${x1}$ and $x=${x2}$. Write down the $x$-coordinate of the point of inflection of $g$.`,
        hint: "The point of inflection of a cubic lies halfway between its turning points: $g'$ is a parabola and its axis of symmetry is where $g''=0$.",
        steps: [`$g'(x)=0$ at $x=${x1}$ and $x=${x2}$, so $g'$ is a parabola symmetric about their midpoint.`, `$x=\\frac{${x1}+${x2 < 0 ? `(${x2})` : x2}}{2}=${p.tex}$`] };
    }
    if (v === 2) {
      // s(t) quadratic or cubic: rate of change of velocity is s''(t).
      const a = Rnz(1, 4), b = R(-6, 9), c = R(0, 20), t = R(1, 5), cubic = R(0, 1) === 1;
      const s = cubic ? poly([1, a, b, c], 't') : poly([a, b, c], 't');
      const acc = cubic ? 6 * t + 2 * a : 2 * a;
      return { type: 'num', val: acc, ans: `${acc}`, ansTex: `${acc}\\ \\text{m/s}^2`,
        prompt: `A particle moves so that its distance in metres after $t$ seconds is $s(t)=${s}$. At what rate is its velocity changing when $t=${t}$? (in m/s²)`,
        hint: "Velocity is $s'(t)$. The rate at which velocity changes is the derivative of that: $s''(t)$.",
        steps: [`$v(t)=s'(t)=${cubic ? poly([3, 2 * a, b], 't') : poly([2 * a, b], 't')}$`, `$s''(t)=${cubic ? poly([6, 2 * a], 't') : 2 * a}$`, `$s''(${t})=${acc}$ m/s²`] };
    }
    // Maximum rate of change: M''(t) = 0 for M(t) = -t^3 + 3k t^2 + c t.
    const kk = R(1, 4), c = R(20, 80);
    return { type: 'num', val: kk, ans: `${kk}`, ansTex: `${kk}`,
      prompt: `The amount of a substance after $t$ hours is $M(t)=${poly([-1, 3 * kk, c, 0], 't')}$. After how many hours is the rate at which $M$ changes a maximum?`,
      hint: "The rate of change is $M'(t)$. It is largest where its own derivative $M''(t)$ is zero.",
      steps: [`$M'(t)=${poly([-3, 6 * kk, c], 't')}$`, `$M''(t)=${poly([-6, 6 * kk], 't')}=0$`, `$t=${kk}$ hours ($M''$ changes from $+$ to $-$, so it is a maximum of $M'$)`] };
  }

  // seq-arithmetic kp3: terms picked out of an arithmetic sequence (every
  // second term, multiples of m, the negative terms, interleaved patterns, a
  // series shifted by one term).
  function genSeqSubsequence() {
    const v = R(0, 5);
    const num = (val, prompt, hint, steps) => ({ type: 'num', val, ans: `${val}`, ansTex: `${val}`, prompt, hint, steps });
    const list = (a, d, k) => Array.from({ length: k }, (_, i) => a + i * d).join(';\\,');
    if (v === 0) {
      const a = 2 * R(2, 12) + 1, d = 2 * R(0, 3) + 1, N = R(10, 40);
      const e = a + d, D = 2 * d, S = N / 2 * (2 * e + (N - 1) * D);
      return num(S, `Given the arithmetic sequence $${list(a, d, 4)};\\ldots$ Calculate the sum of the first $${N}$ even terms of the sequence.`,
        'The common difference is odd, so the terms alternate odd, even, odd, even. The even terms form a new arithmetic sequence.',
        [`Even terms: $${list(e, D, 3)};\\ldots$ with $a=${e}$ and $d=${D}$.`, `$S_{${N}}=\\frac{${N}}{2}[2(${e})+(${N - 1})(${D})]$`, `$S_{${N}}=${S}$`]);
    }
    if (v === 1 || v === 2) {
      const m = pick([3, 4, 5]); let a, d;
      do { a = R(-6, 9); d = R(2, 9); } while (gcd(d, m) !== 1);
      const n = R(40, 260), L = a + (n - 1) * d;
      const terms = Array.from({ length: n }, (_, i) => a + i * d).filter(t => t % m === 0);
      const f = terms[0], D = d * m, cnt = terms.length, last = terms[cnt - 1];
      if (v === 1) return num(cnt, `Given the arithmetic sequence $${list(a, d, 3)};\\ldots;\\,${L}$. How many terms of the sequence are divisible by $${m}$?`,
        `Find the first term divisible by $${m}$. After it, every $${m}$th term is divisible by $${m}$, so the new common difference is $${m}\\times${d}$.`,
        [`Terms divisible by $${m}$: $${list(f, D, 3)};\\ldots$ with $d=${D}$.`, `The last one is $${last}$ (the largest term $\\le ${L}$ in this pattern).`, `$${f}+(n-1)(${D})=${last}\\Rightarrow n-1=${(last - f) / D}$`, `$n=${cnt}$`]);
      const S = cnt / 2 * (f + last);
      return num(S, `Given the arithmetic sequence $${list(a, d, 3)};\\ldots;\\,${L}$. Calculate the sum of the terms of the sequence that are divisible by $${m}$.`,
        `The terms divisible by $${m}$ form a new arithmetic sequence with $d=${m}\\times${d}$. Find how many there are, then use $S_n=\\frac{n}{2}(a+l)$.`,
        [`Terms divisible by $${m}$: $${list(f, D, 3)};\\ldots;\\,${last}$`, `$${f}+(n-1)(${D})=${last}\\Rightarrow n=${cnt}$`, `$S_{${cnt}}=\\frac{${cnt}}{2}(${f}${sg(last)})=${S}$`]);
    }
    if (v === 3) {
      const a = R(3, 20), d = -R(2, 6), n = R(15, 40), L = a + (n - 1) * d;
      const neg = Array.from({ length: n }, (_, i) => a + i * d).filter(t => t < 0);
      const f = neg[0], c = neg.length, S = c / 2 * (f + L);
      return num(S, `Given the finite arithmetic sequence $${list(a, d, 3)};\\ldots;\\,${L}$. Calculate the sum of all the negative terms in the sequence.`,
        'Find the first negative term. The negative terms are an arithmetic sequence from there to the last term.',
        [`Negative terms: $${list(f, d, 2)};\\ldots;\\,${L}$`, `$${f}+(n-1)(${d})=${L}\\Rightarrow n=${c}$`, `$S_{${c}}=\\frac{${c}}{2}(${f}${sg(L)})=${S}$`]);
    }
    if (v === 4) {
      // c ; b ; c ; b+e ; c ; b+2e ; ...
      const c = R(-3, 3), b = R(-5, 5), e = Rnz(-3, 4), M = R(20, 120);
      const seq = []; for (let i = 0; i < 4; i++) seq.push(c, b + i * e);
      if (R(0, 1)) {
        const odd = R(0, 1) === 1, pos = odd ? 2 * R(30, 150) + 1 : 2 * R(30, 150), val = odd ? c : b + (pos / 2 - 1) * e;
        return num(val, `The pattern $${seq.join(';\\,')};\\ldots$ continues in the same way. Write down the value of term number $${pos}$.`,
          'Split the pattern into odd-positioned and even-positioned terms. Each is a simple sequence of its own.',
          odd ? [`Odd positions: $${c};\\,${c};\\,${c};\\ldots$ (constant).`, `Term $${pos}$ is in an odd position, so it is $${c}$.`]
            : [`Even positions: $${list(b, e, 3)};\\ldots$, arithmetic with $d=${e}$.`, `Term $${pos}$ is term number $${pos / 2}$ of that sequence.`, `$${b}+(${pos / 2}-1)(${e})=${val}$`]);
      }
      const S = M * c + M / 2 * (2 * b + (M - 1) * e);
      return num(S, `The pattern $${seq.join(';\\,')};\\ldots$ continues in the same way. Calculate the sum of the first $${2 * M}$ terms.`,
        'Half the terms are in odd positions and half in even positions. Add the two sums.',
        [`$${M}$ odd-positioned terms, each $${c}$: sum $${M * c}$.`, `$${M}$ even-positioned terms: $${list(b, e, 3)};\\ldots$`, `$S_{${M}}=\\frac{${M}}{2}[2(${b})+(${M - 1})(${e})]=${S - M * c}$`, `Total: $${S}$`]);
    }
    // Q_1 = c, Q_n = c + (first n-1 terms of the series).
    const c = Rnz(-9, 9), a = R(-5, 6), d = R(2, 8), k = R(30, 150);
    const n = k - 1, S = n / 2 * (2 * a + (n - 1) * d), Q = c + S;
    return num(Q, `A series is $${a}${sg(a + d)}${sg(a + 2 * d)}${sg(a + 3 * d)}+\\ldots$ Another sequence is defined by $Q_1=${c}$, $Q_2=${c}${sg(a)}$, $Q_3=${c}${sg(a)}${sg(a + d)}$, and so on. Calculate $Q_{${k}}$.`,
      `$Q_n$ is $${c}$ plus the first $n-1$ terms of the series, so $Q_{${k}}=${c}+S_{${n}}$.`,
      [`$Q_{${k}}=${c}+S_{${n}}$`, `$S_{${n}}=\\frac{${n}}{2}[2(${a})+(${n - 1})(${d})]=${S}$`, `$Q_{${k}}=${c}${sg(S)}=${Q}$`]);
  }

  // reduction kp2: trig ratios from a point P(x; y) on the terminal arm.
  function pointFig(x, y, th) {
    const s = 70 / Math.max(Math.abs(x), Math.abs(y)), O = { x: 120, y: 100 };
    const Pp = { x: O.x + x * s, y: O.y - y * s };
    const spec = { P: { O, P: Pp, A: { x: 215, y: 100 }, B: { x: 25, y: 100 }, C: { x: 120, y: 15 }, D: { x: 120, y: 185 } }, hide: ['A', 'B', 'C', 'D'],
      segs: ['AB', 'CD', 'OP'], dashed: [], text: [[222, 92, 'x'], [130, 12, 'y']], away: { O: { x: O.x - (x > 0 ? -1 : 1) * 0 + (x > 0 ? -10 : 10), y: O.y - 10 * (y > 0 ? -1 : 1) } } };
    if (th < 180) spec.arcs = [['AOP', 'θ', { r: 16 }]];
    return scene(spec);
  }
  function genRatioFromPoint() {
    const [p, q, r0] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [3, 5, 0], [1, 2, 0], [2, 3, 0]]);
    const r2 = p * p + q * q, r = r0 || Math.sqrt(r2), rT = r0 ? `${r0}` : `\\sqrt{${r2}}`;
    const swap = R(0, 1), quad = R(1, 4);
    const sx = quad === 1 || quad === 4 ? 1 : -1, sy = quad <= 2 ? 1 : -1;
    const x = sx * (swap ? q : p), y = sy * (swap ? p : q);
    const th = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    const thWord = th < 180 ? (th > 90 ? 'obtuse ' : '') : 'reflex ';
    const fig = pointFig(x, y, th);
    const v = R(0, 3);
    const ratio = (name) => name === 'sin' ? frac(y, r) : name === 'cos' ? frac(x, r) : frac(y, x);
    const pickName = () => r0 ? 'tan' : pick(['sin', 'cos', 'tan']);
    if (v === 0) {
      const name = pickName(), f = ratio(name);
      return { type: 'num', val: f.v, ans: f.txt, ansTex: f.tex,
        prompt: `$P(${x};${y})$ is a point in the Cartesian plane and ${thWord}$\\theta$ is the angle from the positive $x$-axis to $OP$. ${fig} Without a calculator, determine the value of $\\${name}\\theta$.`,
        hint: 'Find $r=OP$ with Pythagoras. Then $\\sin\\theta=\\frac{y}{r}$, $\\cos\\theta=\\frac{x}{r}$, $\\tan\\theta=\\frac{y}{x}$, keeping the signs of $x$ and $y$.',
        steps: [`$r^2=(${x})^2+(${y})^2=${r2}$, so $r=${rT}$`, `$\\${name}\\theta=${name === 'sin' ? `\\frac{y}{r}=\\frac{${y}}{${r}}` : name === 'cos' ? `\\frac{x}{r}=\\frac{${x}}{${r}}` : `\\frac{y}{x}=\\frac{${y}}{${x}}`}` + (name !== 'tan' && y > 0 && name === 'sin' || name === 'cos' && x > 0 ? '$' : `=${f.tex}$`)] };
    }
    if (v === 1 || v === 2) {
      // One coordinate unknown: OP given (possibly as a root), quadrant fixes the sign.
      const hideX = R(0, 1) === 1, known = hideX ? y : x, unk = hideX ? x : y;
      const rTex = rT;
      const ptTex = hideX ? `P(k;${y})` : `P(${x};t)`, letter = hideX ? 'k' : 't';
      const qWord = ['', '1st', '2nd', '3rd', '4th'][quad];
      if (v === 1) return { type: 'num', val: unk, ans: `${unk}`, ansTex: `${letter}=${unk}`,
        prompt: `$${ptTex}$ is a point in the ${qWord} quadrant and $OP=${rTex}$. ${fig} Calculate the value of $${letter}$.`,
        hint: `Use $x^2+y^2=r^2$, then choose the sign the ${qWord} quadrant needs.`,
        steps: [`$${letter}^2=(${rTex})^2-(${known})^2=${r2}-${known * known}=${unk * unk}$`, `$${letter}=\\pm${Math.abs(unk)}$`, `In the ${qWord} quadrant ${hideX ? '$x$' : '$y$'} is ${unk > 0 ? 'positive' : 'negative'}, so $${letter}=${unk}$`] };
      const name = pickName(), f = ratio(name);
      return { type: 'num', val: f.v, ans: f.txt, ansTex: f.tex,
        prompt: `$${ptTex}$ is a point in the ${qWord} quadrant, $OP=${rTex}$ and ${thWord}$\\theta$ is the angle from the positive $x$-axis to $OP$. ${fig} Without a calculator, determine $\\${name}\\theta$.`,
        hint: 'First find the missing coordinate (with its sign), then use the definition of the ratio.',
        steps: [`$${letter}^2=${r2}-${known * known}=${unk * unk}$, and in the ${qWord} quadrant $${letter}=${unk}$`, `$\\${name}\\theta=${f.tex}$`] };
    }
    const t2 = Math.round(th * 100) / 100;
    const ref = Math.round(Math.atan(Math.abs(y / x)) * 180 / Math.PI * 100) / 100;
    return { type: 'num', val: t2, tol: 0.02, ans: `${t2}`, ansTex: `${t2}^\\circ`,
      prompt: `$P(${x};${y})$ is a point in the Cartesian plane and ${thWord}$\\theta$ is the angle from the positive $x$-axis to $OP$, with $0^\\circ<\\theta<360^\\circ$. ${fig} Calculate $\\theta$, correct to two decimal places.`,
      hint: 'Find the acute reference angle from $\\tan$ of the positive values, then place it in the right quadrant.',
      steps: [`Reference angle: $\\tan^{-1}\\frac{${Math.abs(y)}}{${Math.abs(x)}}=${ref}^\\circ$`, `$P$ is in quadrant ${quad}, so $\\theta=${quad === 1 ? `${ref}^\\circ` : quad === 2 ? `180^\\circ-${ref}^\\circ` : quad === 3 ? `180^\\circ+${ref}^\\circ` : `360^\\circ-${ref}^\\circ`}=${t2}^\\circ$`] };
  }

  // inclination kp2: the angle between two lines from their inclinations.
  function genAngleBetweenLines() {
    const incl = m => { const t = Math.atan(m) * 180 / Math.PI; return t < 0 ? t + 180 : t; };
    const r2d = x => Math.round(x * 100) / 100;
    const mTex = m => frac(Math.round(m * 6), 6).tex;
    const posM = [frac(1, 2), frac(2, 1), frac(3, 1), frac(1, 3), frac(3, 2), frac(2, 3), frac(4, 1), frac(3, 4)];
    const negM = posM.map(f => frac(-f.n, f.d)).concat([frac(-1, 1)]);
    const v = R(0, 2);
    // Pick gradients (and, for the triangle, integer vertices) that fit together.
    let m1, m2, tri = [];
    do {
      m1 = pick(posM.concat([frac(1, 1)])); m2 = pick(negM); tri = [];
      for (let B = -6; B <= -1; B++) for (let C = 1; C <= 7; C++) {
        const x = (m2.v * C - m1.v * B) / (m2.v - m1.v), y = m1.v * (x - B);
        if (Math.abs(x - Math.round(x)) < 1e-9 && Math.abs(y - Math.round(y)) < 1e-9 && y <= 14) tri.push([B, C, Math.round(x), Math.round(y)]);
      }
    } while (v > 0 && !tri.length);
    const t1 = incl(m1.v), t2 = incl(m2.v), apex = t2 - t1;
    const stepsIncl = [`$\\tan\\alpha=${m1.tex}\\Rightarrow\\alpha=${r2d(t1)}^\\circ$`, `$\\tan\\beta=${m2.tex}\\Rightarrow\\beta=180^\\circ-${r2d(180 - t2)}^\\circ=${r2d(t2)}^\\circ$`];
    if (v === 0) {
      const acute = apex > 90 ? 180 - apex : apex, val = r2d(acute);
      const fig = plotFig({ xr: [-6, 6], yr: [-6, 6], fns: [x => m1.v * x, x => m2.v * (x - 2) + 2 * m1.v], caption: `Two lines with gradients ${m1.txt} and ${m2.txt}` });
      return { type: 'num', val, tol: 0.02, ans: `${val}`, ansTex: `${val}^\\circ`,
        prompt: `Line $\\ell_1$ has gradient $${m1.tex}$ and line $\\ell_2$ has gradient $${m2.tex}$. ${fig} Calculate the acute angle between the two lines, correct to two decimal places.`,
        hint: 'Find each inclination from $\\tan\\theta=m$. The angle between the lines is the difference of the inclinations (use the exterior angle of the triangle they make with the $x$-axis).',
        steps: stepsIncl.concat([`Angle between the lines: $${r2d(t2)}^\\circ-${r2d(t1)}^\\circ=${r2d(apex)}^\\circ$ (ext. $\\angle$ of $\\Delta$)`].concat(apex > 90 ? [`The acute angle is $180^\\circ-${r2d(apex)}^\\circ=${val}^\\circ$ ($\\angle$s on a str line)`] : [])) };
    }
    // A triangle ABC with B and C on the x-axis and A above: angle BAC.
    const [B, C, ax, ay] = pick(tri), A = { x: ax, y: ay };
    const val = r2d(apex);
    const fig = plotFig({ xr: [B - 2, C + 2], yr: [-2, A.y + 2], fns: [x => m1.v * (x - B), x => m2.v * (x - C)], marks: [B, C], dots: [[B, 0], [C, 0], [A.x, A.y]], caption: `Triangle ABC with B(${B}; 0) and C(${C}; 0) on the x-axis and A(${A.x}; ${A.y})` });
    const given = v === 1 ? `The line $AB$ has gradient $${m1.tex}$ and the line $AC$ has gradient $${m2.tex}$.` : `$A(${A.x};${A.y})$, $B(${B};0)$ and $C(${C};0)$ are the vertices of $\\triangle ABC$.`;
    const gsteps = v === 2 ? [`$m_{AB}=\\frac{${A.y}-0}{${A.x}-(${B})}=${m1.tex}$`, `$m_{AC}=\\frac{${A.y}-0}{${A.x}-${C}}=${m2.tex}$`] : [];
    return { type: 'num', val, tol: 0.02, ans: `${val}`, ansTex: `${val}^\\circ`,
      prompt: `${given} $B$ and $C$ lie on the $x$-axis and $A$ lies above it. ${fig} Calculate the size of $B\\hat{A}C$, correct to two decimal places.`,
      hint: `The inclination of $AC$ is an exterior angle of $\\triangle ABC$ at $C$, so it equals $B\\hat{A}C$ plus the inclination of $AB$.`,
      steps: gsteps.concat([`Inclination of $AB$: $\\tan\\alpha=${m1.tex}$, $\\alpha=${r2d(t1)}^\\circ$`, `Inclination of $AC$: $\\tan\\beta=${m2.tex}$, $\\beta=180^\\circ-${r2d(180 - t2)}^\\circ=${r2d(t2)}^\\circ$`, `$B\\hat{A}C=\\beta-\\alpha=${r2d(t2)}^\\circ-${r2d(t1)}^\\circ=${val}^\\circ$ (ext. $\\angle$ of $\\Delta$)`]) };
  }

  // word-arrangements kp2: arrangements with restrictions (blocks, fixed ends, codes).
  function genRestricted() {
    const fact = n => n <= 1 ? 1 : n * fact(n - 1);
    const P = (n, r) => fact(n) / fact(n - r);
    const prod = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => b - i).join('\\times ');
    const num = (val, prompt, hint, steps) => ({ type: 'num', val, ans: `${val}`, ansTex: `${val}`, prompt, hint, steps });
    const v = R(0, 3);
    if (v === 0) {
      const [thing, sp] = pick([['books', 'maths books'], ['learners', 'learners from the same class'], ['cars', 'red cars'], ['flags', 'striped flags']]);
      const n = R(6, 9), k = R(2, 4), units = n - k + 1, val = fact(k) * fact(units);
      return num(val, `${n} different ${thing}, of which ${k} are ${sp}, are arranged in a row. In how many ways can this be done if the ${k} ${sp} must stand next to each other?`,
        `Tie the ${k} together as one block. Arrange the block with the other items, then arrange the items inside the block.`,
        [`Block + ${n - k} others $=${units}$ units: $${units}!$ ways.`, `Inside the block: $${k}!$ ways.`, `$${k}!\\times ${units}!=${fact(k)}\\times ${fact(units)}=${val}$`]);
    }
    if (v === 1) {
      const [w, vow] = pick([['PLANETS', 'AE'], ['NUMBERS', 'UE'], ['FRACTION', 'AIO'], ['TRIANGLE', 'IAE'], ['BRIGHTEN', 'IE'], ['CUSTOMER', 'UOE']]);
      const n = w.length, vv = vow.length, c = n - vv;
      if (R(0, 1)) {
        const val = vv * c * fact(n - 2);
        return num(val, `The letters of the word ${w} are arranged to form new 'words' (no letter repeated). How many 'words' start with a vowel and end with a consonant?`,
          'Fill the restricted positions first, then arrange the rest.',
          [`First letter: $${vv}$ vowels. Last letter: $${c}$ consonants.`, `The other $${n - 2}$ letters fill the middle: $${n - 2}!$ ways.`, `$${vv}\\times ${fact(n - 2)}\\times ${c}=${val}$`]);
      }
      const val = c * (c - 1) * fact(n - 2);
      return num(val, `The letters of the word ${w} are arranged to form new 'words' (no letter repeated). How many 'words' start and end with a consonant?`,
        'Fill the first and last positions first; the last has one consonant fewer to choose from.',
        [`First: $${c}$ consonants; last: $${c - 1}$ remaining consonants.`, `Middle: $${n - 2}!$ ways.`, `$${c}\\times ${fact(n - 2)}\\times ${c - 1}=${val}$`]);
    }
    if (v === 2) {
      const L = R(4, 6), [a, b] = pick([['B', 'K'], ['M', 'Z'], ['T', 'R'], ['G', 'P']]), val = P(24, L - 2);
      return num(val, `A password is made of ${L} different letters of the 26-letter alphabet. How many passwords start with ${a} and end with ${b}?`,
        `The first and last letters are fixed. Fill the middle from the 24 letters left, with no repeats.`,
        [`First and last: $1$ way each.`, `Middle $${L - 2}$ letters from $24$: $${prod(24 - L + 3, 24)}$`, `$=${val}$`]);
    }
    // Codes from a set of digits: first digit restricted (a range), last digit restricted.
    const digits = pick([[1, 2, 3, 4, 5, 6, 7], [3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 7, 8, 9]]);
    const k = R(3, 4), rep = R(0, 1) === 1, lo = pick([3, 4, 5]), hi = lo + 2;
    const first = digits.filter(d => d >= lo && d < hi);
    const [lastName, lastOk] = pick([['even', d => d % 2 === 0], ['divisible by 5', d => d % 5 === 0]]);
    const last = digits.filter(lastOk);
    const n = digits.length, bound = `${lo}${'0'.repeat(k - 1)}`, top = `${hi}${'0'.repeat(k - 1)}`;
    const both = first.filter(lastOk), only = first.filter(d => !lastOk(d));
    let val, steps;
    if (rep) {
      const mid = n ** (k - 2); val = first.length * mid * last.length;
      steps = [`First digit from $${lo}$ up to below $${hi}$: $${first.join(',')}$, so $${first.length}$ choices.`, `Last digit ${lastName}: $${last.join(',')}$, so $${last.length}$.`, `Middle $${k - 2}$ digit${k > 3 ? 's' : ''}, repeats allowed: $${n}^{${k - 2}}=${mid}$`, `$${first.length}\times ${mid}\times ${last.length}=${val}$`];
    } else {
      const mid = P(n - 2, k - 2);
      const c1 = only.length * last.length * mid, c2 = both.length * (last.length - 1) * mid;
      val = c1 + c2;
      steps = both.length
        ? [`The first digit can itself be ${lastName}, so split into cases.`, `Case 1, first digit $${only.join(',') || '–'}$: $${only.length}\times ${last.length}$ last digits $\times ${mid}$ for the middle $=${c1}$`, `Case 2, first digit $${both.join(',')}$: $${both.length}\times ${last.length - 1}$ last digits (one is used) $\times ${mid}=${c2}$`, `Total: $${c1}+${c2}=${val}$`]
        : [`First digit: $${first.join(',')}$, so $${first.length}$. Last digit ${lastName}: $${last.join(',')}$, so $${last.length}$.`, `Middle $${k - 2}$ digit${k > 3 ? 's' : ''} from the $${n - 2}$ left: $${mid}$`, `$${first.length}\times ${mid}\times ${last.length}=${val}$`];
    }
    if (!val) return genRestricted();
    return num(val, `Codes of ${k} digits are made from the digits $${digits.join(';')}$${rep ? ' (digits may be repeated)' : ' (no digit may be repeated)'}. How many codes are numbers greater than ${bound} but less than ${top} and ${lastName}?`,
      'Fill the restricted first and last positions first, then the middle. Without repetition, check whether one digit could be needed in both places.', steps);
  }

  // optimisation kp2: set up a model in one variable, differentiate, solve.
  function genOptModel() {
    const r2x = x => Math.round(x * 100) / 100;
    const v = R(0, 3);
    if (v === 0) {
      // Open box: squares of side x cut from an a by b sheet.
      const a = pick([20, 24, 30, 36, 40]), b = a + pick([0, 6, 10, 16, 20]);
      // V = x(a-2x)(b-2x) = 4x^3 - 2(a+b)x^2 + ab x ; V' = 12x^2 - 4(a+b)x + ab
      const A = 12, B = -4 * (a + b), Cc = a * b, D = B * B - 4 * A * Cc;
      const x = (-B - Math.sqrt(D)) / (2 * A), x2 = (-B + Math.sqrt(D)) / (2 * A), val = r2x(x);
      return { type: 'num', val, tol: 0.02, ans: `${val}`, ansTex: `${val}\\text{ cm}`,
        prompt: `An open box is made from a rectangular sheet of cardboard $${a}$ cm by $${b}$ cm by cutting a square of side $x$ cm from each corner and folding up the sides. Find the value of $x$ that gives the largest volume, correct to two decimal places.`,
        hint: 'Write the volume as length × breadth × height in terms of $x$, expand, then set $V\'(x)=0$.',
        steps: [`$V=x(${a}-2x)(${b}-2x)=4x^3-${2 * (a + b)}x^2+${a * b}x$`, `$V'(x)=12x^2-${4 * (a + b)}x+${a * b}=0$`, `$x=\\frac{${-B}\\pm\\sqrt{${D}}}{24}$, so $x\\approx${r2x(x)}$ or $x\\approx${r2x(x2)}$`, `$x<${Math.min(a, b) / 2}$ (the sheet must stay positive), so $x\\approx${val}$ cm`] };
    }
    if (v === 1) {
      // Point on y = m x + c closest to the origin.
      const m = Rnz(-3, 3), c = Rnz(-8, 8);
      const x = -m * c / (1 + m * m), y = m * x + c, d = Math.hypot(x, y), val = r2x(d);
      return { type: 'num', val, tol: 0.02, ans: `${val}`, ansTex: `${val}`,
        prompt: `$P(x;y)$ is a point on the line $y=${poly([m, c])}$. Use calculus to find the shortest distance from the origin to $P$, correct to two decimal places.`,
        hint: 'Minimise $OP^2$ instead of $OP$: it is smallest at the same $x$ and has no square root.',
        steps: [`$OP^2=x^2+(${poly([m, c])})^2=${poly([1 + m * m, 2 * m * c, c * c])}$`, `$\\frac{d}{dx}(OP^2)=${poly([2 * (1 + m * m), 2 * m * c])}=0\\Rightarrow x=${frac(-m * c, 1 + m * m).tex}$`, `$OP=\\sqrt{${r2x(d * d)}}\\approx${val}$`] };
    }
    if (v === 2) {
      // Cost C(x) = k/x + p x for x > 0.
      const k = pick([32, 50, 72, 98, 128, 200]), p = pick([2, 0.5, 8, 0.02]);
      const x = Math.sqrt(k / p), val = r2x(x);
      return { type: 'num', val, tol: 0.02, ans: `${val}`, ansTex: `${val}`,
        prompt: `The cost (in rand) of a trip at an average speed of $x$ km/h is $C(x)=\\frac{${k}}{x}+${p}x$. Find the speed that keeps the cost as low as possible (correct to two decimal places where needed).`,
        hint: 'Write $\\frac{k}{x}$ as $kx^{-1}$, differentiate, set $C\'(x)=0$ and solve for $x>0$.',
        steps: [`$C(x)=${k}x^{-1}+${p}x$`, `$C'(x)=-${k}x^{-2}+${p}=0$`, `$x^2=\\frac{${k}}{${p}}$, so $x=${val}$ km/h ($x>0$)`] };
    }
    // Vertical distance between a parabola above a line.
    const a = R(1, 3), b = R(-4, 4), c = R(4, 12), m = R(-3, 3), q = R(-4, 2);
    // L(x) = (-a x^2 + b x + c) - (m x + q) = -a x^2 + (b - m) x + (c - q)
    const x = (b - m) / (2 * a), Lmax = -a * x * x + (b - m) * x + (c - q), val = r2x(Lmax);
    return { type: 'num', val, tol: 0.02, ans: `${val}`, ansTex: `${val}`,
      prompt: `$f(x)=${poly([-a, b, c])}$ and $g(x)=${poly([m, q])}$. A vertical line cuts $f$ at $Q$ and $g$ at $T$, between the points where the graphs intersect. Calculate the maximum length of $QT$ (to two decimal places where needed).`,
      hint: 'Between the intersections $f$ is above $g$, so $QT=f(x)-g(x)$. Differentiate and set it to zero.',
      steps: [`$QT=f(x)-g(x)=${poly([-a, b - m, c - q])}$`, `$\\frac{d}{dx}QT=${poly([-2 * a, b - m])}=0\\Rightarrow x=${frac(b - m, 2 * a).tex}$`, `$QT_{\\max}\\approx${val}$`] };
  }

  // general-solution kp2: factorise (after a double-angle or square identity), then solve each factor.
  function genTrigFactor() {
    const half = v => v === 0.5 ? '\\tfrac{1}{2}' : v === -0.5 ? '-\\tfrac{1}{2}' : `${v}`;
    const [lo, hi] = pick([[0, 360], [-180, 180]]);
    const sols = (fn, v) => {
      if (Math.abs(v) > 1) return [];
      const out = [];
      for (let x = lo; x <= hi; x++) { const y = fn === 'sin' ? Math.sin(x * Math.PI / 180) : Math.cos(x * Math.PI / 180); if (Math.abs(y - v) < 1e-9) out.push(x); }
      return out;
    };
    const v = R(0, 3), s = pick([1, -1]);
    let eq, roots, steps;
    if (v === 0) {
      eq = `\\sin 2x=${s < 0 ? '-' : ''}\\cos x`;
      roots = [['cos', 0], ['sin', s / 2]];
      steps = [`$2\\sin x\\cos x${s < 0 ? '+' : '-'}\\cos x=0$ (double angle)`, `$\\cos x(2\\sin x${s < 0 ? '+' : '-'}1)=0$`, `$\\cos x=0$ or $\\sin x=${half(s / 2)}$`];
    } else if (v === 1) {
      eq = `\\sin 2x=${s < 0 ? '-' : ''}\\sin x`;
      roots = [['sin', 0], ['cos', s / 2]];
      steps = [`$2\\sin x\\cos x${s < 0 ? '+' : '-'}\\sin x=0$ (double angle)`, `$\\sin x(2\\cos x${s < 0 ? '+' : '-'}1)=0$`, `$\\sin x=0$ or $\\cos x=${half(s / 2)}$`];
    } else {
      const r1 = pick([0.5, -0.5]), r2 = pick([1, -1, 0, 2, -2]);
      const p = 2 * (r1 + r2);
      const fn = v === 2 ? 'sin' : 'cos';
      const q = v === 2 ? -1 - 2 * r1 * r2 : -2 - 2 * r1 * r2;
      eq = v === 2 ? `\\cos 2x${p ? (p > 0 ? '+' : '-') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + '\\sin x' : ''}${q ? sg(q) : ''}=0` : `2\\sin^2 x${p ? (p > 0 ? '+' : '-') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + '\\cos x' : ''}${q ? sg(q) : ''}=0`;
      roots = [[fn, r1], [fn, r2]];
      const f2 = `${fn} x`, b = -p, c = v === 2 ? -(1 + q) : -(2 + q);
      const fac = r => r === 0 ? `\\${f2}` : Number.isInteger(r) ? `(\\${f2}${sg(-r)})` : `(2\\${f2}${sg(-2 * r)})`;
      steps = [v === 2 ? `$1-2\\sin^2 x${p ? (p > 0 ? '+' : '-') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + '\\sin x' : ''}${q ? sg(q) : ''}=0$ (double angle)` : `$2(1-\\cos^2 x)${p ? (p > 0 ? '+' : '-') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + '\\cos x' : ''}${q ? sg(q) : ''}=0$ ($\\sin^2x=1-\\cos^2x$)`,
        `$2\\${f2}^{2}${b ? (b > 0 ? '+' : '-') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + `\\${f2}` : ''}${c ? sg(c) : ''}=0$`.replace(/\\(sin|cos) x\^\{2\}/, '\\$1^{2} x'),
        `$${fac(r1)}${fac(r2)}=0$`, `$\\${f2}=${half(r1)}$ or $\\${f2}=${half(r2)}$` + (Math.abs(r2) > 1 ? ` (no solution: $-1\\le\\${f2}\\le 1$)` : '')];
    }
    const vals = [...new Set(roots.flatMap(([fn, val]) => sols(fn, val)))].sort((a, b) => a - b);
    const list = vals.join(';\\ ');
    return { type: 'set', exact: true, vals, ans: vals.join(', '), ansTex: `x=${list}`,
      prompt: `Solve for $x$ without a calculator, for $x\\in[${lo}^\\circ;${hi}^\\circ]$: $$${eq}$$ Give all the solutions in degrees, separated by commas.`,
      hint: 'Use an identity so every term has the same angle $x$, bring everything to one side, factorise, and set each factor equal to zero.',
      steps: steps.concat([`In $[${lo}^\\circ;${hi}^\\circ]$: $x=${list}$ (all in degrees)`]) };
  }

  // cubic-derivative kp2: unknown coefficients from derivative facts.
  function genCoefficients() {
    const cf = (c, v) => `${c === 1 ? '' : c === -1 ? '-' : c}${v}`, cfs = (c, v) => (c < 0 ? '-' : '+') + cf(Math.abs(c), v);
    const v = R(0, 2);
    if (v === 0) {
      const a = Rnz(-3, 3), b = R(-6, 6), c = R(-12, 12), d = R(-20, 20);
      return { type: 'fields', fields: [{ label: 'a', name: 'a', ans: a }, { label: 'b', name: 'b', ans: b }, { label: 'c', name: 'c', ans: c }],
        prompt: `$f(x)=ax^3+bx^2+cx${d === 0 ? '' : '+d'}$ and $f'(x)=${poly([3 * a, 2 * b, c])}$${d === 0 ? '' : `, with $f(0)=${d}$`}. Determine $a$, $b$ and $c$.`,
        hint: "Differentiate $f$ with the letters, then compare the coefficients of $x^2$, $x$ and the constant.",
        steps: [`$f'(x)=3ax^2+2bx+c$`, `Compare with $${poly([3 * a, 2 * b, c])}$: $3a=${3 * a}$, $2b=${2 * b}$, $c=${c}$`, `$a=${a}$, $b=${b}$, $c=${c}$` + (d === 0 ? '' : `; and $d=f(0)=${d}$, so $f(x)=${poly([a, b, c, d])}$`)],
        ans: `${a}, ${b}, ${c}`, ansTex: `a=${a},\\;b=${b},\\;c=${c}` };
    }
    let a, b, p, k;
    do { a = R(-6, 6); b = R(-12, 12); p = Rnz(-3, 3); k = R(-10, 10); } while (v === 1 && 3 * p * p + 2 * a * p + b !== 0 && R(0, 6));
    if (v === 1) {
      // Force a turning point at x = p: b = -3p^2 - 2ap.
      b = -3 * p * p - 2 * a * p;
      if (-2 * a / 3 - p === p) return genCoefficients();
      const q = p ** 3 + a * p * p + b * p + k;
      return { type: 'fields', fields: [{ label: 'a', name: 'a', ans: a }, { label: 'b', name: 'b', ans: b }],
        prompt: `$f(x)=x^3+ax^2+bx${sg(k)}$ has a turning point at $(${p};\\,${q})$. Determine $a$ and $b$.`,
        hint: "A turning point gives two facts: the point is on the graph, and $f'=0$ there. Solve the two equations simultaneously.",
        steps: [`On the graph: $${p ** 3}${cfs(p * p, 'a')}${cfs(p, 'b')}${sg(k)}=${q}$, so $${cf(p * p, 'a')}${cfs(p, 'b')}=${q - p ** 3 - k}$ ...(1)`, `$f'(x)=3x^2+2ax+b$ and $f'(${p})=0$: $${3 * p * p}${cfs(2 * p, 'a')}+b=0$ ...(2)`, `Solving (1) and (2): $a=${a}$, $b=${b}$`],
        ans: `${a}, ${b}`, ansTex: `a=${a},\\;b=${b}` };
    }
    const m = 3 * p * p + 2 * a * p + b, fp = p ** 3 + a * p * p + b * p + k, c = fp - m * p;
    return { type: 'fields', fields: [{ label: 'a', name: 'a', ans: a }, { label: 'b', name: 'b', ans: b }],
      prompt: `The line $y=${poly([m, c])}$ is a tangent to $f(x)=x^3+ax^2+bx${sg(k)}$ at $x=${p}$. Determine $a$ and $b$.`,
      hint: "The tangent gives the gradient, $f'(" + p + ")=" + m + "$, and the point of contact, which lies on both the line and the curve.",
      steps: [`$f'(x)=3x^2+2ax+b$, so $f'(${p})=${3 * p * p}${p < 0 ? '-' : '+'}${Math.abs(2 * p)}a+b=${m}$ ...(1)`, `Point of contact: $y=${m}(${p})${c ? sg(c) : ''}=${fp}$, so $f(${p})=${fp}$: $${p ** 3}${cfs(p * p, 'a')}${cfs(p, 'b')}${sg(k)}=${fp}$ ...(2)`, `Solving (1) and (2): $a=${a}$, $b=${b}$`],
      ans: `${a}, ${b}`, ansTex: `a=${a},\\;b=${b}` };
  }

  // midpoint-distance kp2: area of a triangle or parallelogram from coordinates (half base times perpendicular height).
  function genCoordArea() {
    const pr = n => n < 0 ? `(${n})` : `${n}`;
    const pt = (n, x, y) => `${n}(${x};\\,${y})`;
    const num = (val, prompt, hint, steps) => ({ type: 'num', val, ans: `${val}`, ansTex: `${val}\\text{ square units}`, prompt, hint, steps });
    const half = x => Math.round(x * 50) / 100;
    const v = R(0, 2);
    if (v === 0) {
      // Base on a horizontal or vertical line; the height is a straight difference of coordinates.
      const horiz = R(0, 1), c = R(-3, 3), p1 = R(-7, -1), p2 = R(1, 7);
      let t; do t = R(-8, 8); while (Math.abs(t - c) < 2);
      const s = R(-5, 5), base = p2 - p1, h = Math.abs(t - c), val = half(base * h);
      const [P, Q, S] = horiz ? [[p1, c], [p2, c], [s, t]] : [[c, p1], [c, p2], [t, s]];
      const line = horiz ? `y=${c}` : `x=${c}`, coord = horiz ? 'x' : 'y', other = horiz ? 'y' : 'x';
      return num(val, `$${pt('P', ...P)}$, $${pt('Q', ...Q)}$ and $${pt('S', ...S)}$ are the vertices of $\\triangle PQS$. Calculate the area of $\\triangle PQS$.`,
        `$PQ$ lies on the line $${line}$, so use it as the base. The perpendicular height is the ${other}-distance from $S$ to that line.`,
        [`$PQ$ lies on $${line}$: $PQ=${p2}-${pr(p1)}=${base}$ units (difference in ${coord})`, `$\\perp h$ from $S$ to $PQ$: $|${t}-${pr(c)}|=${h}$ units`, `Area $\\triangle PQS=\\tfrac12(PQ)(\\perp h)=\\tfrac12(${base})(${h})=${val}$ square units`]);
    }
    if (v === 1) {
      // Right angle at B: show it with gradients, then half the product of the two legs.
      const dirs = [[1, 2], [2, 1], [1, 3], [3, 1], [1, 1], [2, 3], [3, 2], [1, -2], [2, -1], [1, -3], [3, -1]];
      const [p, q] = pick(dirs), k = R(1, 2), sgn = pick([1, -1]);
      const B = [R(-3, 3), R(-3, 3)], A = [B[0] + p, B[1] + q], C = [B[0] - sgn * k * q, B[1] + sgn * k * p];
      const ab2 = p * p + q * q, bc2 = k * k * ab2, val = half(k * ab2);
      const rt = n => { const s = sqrtSimp(n); return s.inn === 1 ? `${s.out}` : `${s.out === 1 ? '' : s.out}\\sqrt{${s.inn}}`; };
      const mAB = frac(q, p), mBC = frac(sgn * k * p, -sgn * k * q);
      return num(val, `$${pt('A', ...A)}$, $${pt('B', ...B)}$ and $${pt('C', ...C)}$ are the vertices of $\\triangle ABC$. Show that $A\\hat{B}C=90^\\circ$ and hence calculate the area of $\\triangle ABC$.`,
        'If $m_{AB}\\times m_{BC}=-1$ the two sides are perpendicular, so one is the base and the other the perpendicular height.',
        [`$m_{AB}=\\frac{${A[1]}-${pr(B[1])}}{${A[0]}-${pr(B[0])}}=${mAB.tex}$ and $m_{BC}=\\frac{${C[1]}-${pr(B[1])}}{${C[0]}-${pr(B[0])}}=${mBC.tex}$`, `$m_{AB}\\times m_{BC}=-1$, so $AB\\perp BC$`, `$AB=\\sqrt{${p * p}+${q * q}}=${rt(ab2)}$ and $BC=\\sqrt{${(k * q) ** 2}+${(k * p) ** 2}}=${rt(bc2)}$`, `Area $=\\tfrac12(AB)(BC)=\\tfrac12(${rt(ab2)})(${rt(bc2)})=${val}$ square units`]);
    }
    // Parallelogram ABCD with AB horizontal: area = base x perpendicular height = 2 x area of triangle ABD.
    const ax = R(-6, -1), ay = R(-5, 0), w = R(3, 7), h = R(2, 6), s = R(-2, 3);
    const A = [ax, ay], B = [ax + w, ay], D = [ax + s, ay + h], C = [B[0] + s, ay + h], val = w * h;
    return num(val, `$${pt('A', ...A)}$, $${pt('B', ...B)}$ and $${pt('D', ...D)}$ are three vertices of parallelogram $ABCD$. Determine the coordinates of $C$ and calculate the area of $ABCD$.`,
      'The diagonals of a parallelogram bisect each other, or translate $D$ by the same move as $A\\to B$. The diagonal $BD$ cuts $ABCD$ into two triangles of equal area.',
      [`$A\\to B$: $x$ increases by $${w}$, $y$ stays the same. So $C=(${D[0]}+${w};\\,${D[1]})=(${C[0]};\\,${C[1]})$`, `$AB$ is horizontal: $AB=${w}$ units and $\\perp h$ from $D$ to $AB$ $=${D[1]}-${pr(ay)}=${h}$ units`, `Area $\\triangle ABD=\\tfrac12(${w})(${h})=${half(w * h)}$`, `Area $ABCD=2\\times${half(w * h)}=${val}$ square units`]);
  }
  // euc-mixed kp2: prove a prescribed theorem (tan-chord, cyclic quad, proportionality) as a statement-reason chain.
  function genTheoremProof() {
    const v = R(0, 2);
    if (v === 0) {
      let s, b; do { s = R(28, 58); b = R(100 - s, 140 - s); } while (s + b === 90);
      return tag(chainQ(FIG.tanChord(s, b, { centre: true, diam: true }),
        'QS is a tangent to the circle with centre O at T, and A and B lie on the circle. Prove the theorem which states that $S\\hat TA=T\\hat BA$. Use the construction: draw diameter TR and join RA.',
        [['Draw diameter TR and join RA', 'construction'], ['∠RTS = 90°', 'tan ⊥ radius'], ['∠TAR = 90°', '∠ in semi-circle'],
          ['∠TRA = 90° − ∠RTA', 'sum of ∠s in Δ'], ['∠STA = 90° − ∠RTA = ∠TRA', 'tan ⊥ radius'], ['∠TRA = ∠TBA, so ∠STA = ∠TBA', '∠s in the same seg']],
        '∠TAR = ∠STA', 'opp ∠s of cyclic quad', '∠STA = ∠TBA', 'S\\hat TA=T\\hat BA',
        'The diameter makes two right angles: the radius on the tangent, and the angle in the semi-circle. Both leave 90° − ∠RTA. Then move ∠TRA to B in the same segment.'));
    }
    if (v === 1) {
      const a = R(55, 85);
      return tag(chainQ(FIG.cyclic(a, { centre: true, arcs: [['BOD', '1', { r: 16 }]] }),
        'ABCD is a cyclic quadrilateral in the circle with centre O. Prove the theorem which states that $\\hat A+\\hat C=180^\\circ$. Use the construction: join OB and OD. Let $\\hat O_1$ be the angle BOD facing C and $\\hat O_2$ the reflex angle BOD.',
        [['Join OB and OD', 'construction'], ['Ô₁ = 2∠A', '∠ at centre = 2 × ∠ at circum'], ['Ô₂ = 2∠C', '∠ at centre = 2 × ∠ at circum'],
          ['Ô₁ + Ô₂ = 360°', '∠s round a pt'], ['2∠A + 2∠C = 360°, so ∠A + ∠C = 180°', 'substitution']],
        'Ô₁ = ∠A', 'tan chord theorem', '∠A + ∠C = 180°', '\\hat A+\\hat C=180^\\circ',
        'Both angles of the quadrilateral stand on arcs whose centre angles together make a full turn.'));
    }
    const b = R(55, 75), c = R(50, 70), k = pick([0.4, 0.45, 0.5, 0.55, 0.6]);
    return tag(chainQ(FIG.simNested(b, c, k, { joins: ['DC', 'EB'] }),
      'In $\\triangle ABC$, D lies on AB and E on AC with DE ∥ BC. Prove the theorem which states that $\\dfrac{AD}{DB}=\\dfrac{AE}{EC}$. Use the construction: join DC and EB, and compare areas.',
      [['Join DC and EB', 'construction'], ['area ΔADE ÷ area ΔBDE = AD ÷ DB', 'same height'], ['area ΔADE ÷ area ΔCED = AE ÷ EC', 'same height'],
        ['area ΔBDE = area ΔCED', 'same base, between ∥ lines'], ['AD ÷ DB = AE ÷ EC', 'substitution']],
      'AD ÷ DB = DE ÷ BC', '||| Δs', 'AD/DB = AE/EC', '\\frac{AD}{DB}=\\frac{AE}{EC}',
      'Triangles with the same height have areas in the ratio of their bases. ΔBDE and ΔCED share base DE and lie between the parallel lines.'));
  }
  // euc-similar-riders kp2: chain two similar pairs (or similarity and proportion) into an identity.
  function genSimIdentity() {
    const b = R(30, 58), v = R(0, 5), fig = o => FIG.rightAltitude(b, o);
    const intro = 'In $\\triangle ABC$, $B\\hat AC=90^\\circ$ and $AD\\perp BC$ with $D$ on $BC$.';
    const rev = q => { q.genRev = SIMRID_REV; q.recap = SIM_RECAP; return q; };
    const num = (val, prompt, hint, steps) => rev({ type: 'num', val, ans: String(val), ansTex: String(val), prompt, hint, steps });
    if (v === 0) return rev(chainQ(fig(), `${intro} Prove that $AD^2=BD\\cdot DC$.`,
      [['In ΔABD and ΔCAD: ∠ADB = ∠CDA = 90°', 'given AD ⊥ BC'], ['∠B = 90° − ∠BAD = ∠DAC', 'sum of ∠s in Δ'], ['ΔABD ||| ΔCAD', '∠∠∠'], ['BD/AD = AD/DC', '|||△s'], ['AD² = BD·DC', 'cross-multiply']],
      'ΔABD ≡ ΔCAD', 'tan chord theorem', 'AD² = BD·DC', 'AD^2=BD\\cdot DC',
      'Use the two small triangles on either side of $AD$. Each shares $AD$, so $AD$ appears twice in the ratio.'));
    if (v === 1) return rev(chainQ(fig(), `${intro} Prove that $AB^2=BD\\cdot BC$.`,
      [['In ΔABD and ΔCBA: ∠B is common', 'common'], ['∠ADB = ∠CAB = 90°', 'given'], ['ΔABD ||| ΔCBA', '∠∠∠'], ['AB/CB = BD/BA', '|||△s'], ['AB² = BD·BC', 'cross-multiply']],
      'AB/BC = AD/DC', 'midpt theorem', 'AB² = BD·BC', 'AB^2=BD\\cdot BC',
      '$AB$ is a side of the small triangle $ABD$ and of the big triangle $ABC$. Match them with the common angle $\\hat B$.'));
    if (v === 2) return rev(chainQ(fig(), `${intro} Prove that $\\dfrac{AB^2}{AC^2}=\\dfrac{BD}{DC}$.`,
      [['AB² = BD·BC', 'ΔABD ||| ΔCBA'], ['AC² = DC·BC', 'ΔACD ||| ΔBCA'], ['AB²/AC² = (BD·BC)/(DC·BC)', 'divide'], ['AB²/AC² = BD/DC', 'BC cancels']],
      'AB² = AD·DC', '∠s in the same seg', 'AB²/AC² = BD/DC', '\\dfrac{AB^2}{AC^2}=\\dfrac{BD}{DC}',
      'Two similar pairs each give a product with the same factor $BC$. Divide one result by the other.'));
    if (v === 3) {
      const [p, q, r] = pick([[4, 9, 6], [2, 8, 4], [3, 12, 6], [4, 16, 8], [1, 9, 3], [9, 16, 12], [5, 20, 10], [8, 18, 12], [3, 27, 9], [2, 18, 6], [4, 25, 10], [9, 25, 15], [1, 4, 2], [4, 36, 12]]);
      return num(r, fig({ lens: [['BD', `${p}`], ['DC', `${q}`], ['AD', '?']] }) + `${intro} $BD=${p}$ and $DC=${q}$. Calculate $AD$.`,
        '$\\triangle ABD\\,|||\\,\\triangle CAD$, so $\\dfrac{BD}{AD}=\\dfrac{AD}{DC}$.',
        ['$\\triangle ABD\\,|||\\,\\triangle CAD$ (∠∠∠).', `$\\dfrac{BD}{AD}=\\dfrac{AD}{DC}$, so $AD^2=BD\\cdot DC=${p}\\times${q}=${p * q}$ (|||△s).`, `$AD=${r}$.`]);
    }
    if (v === 4) {
      const [p, c, r] = pick([[4, 9, 6], [2, 8, 4], [3, 12, 6], [1, 16, 4], [8, 18, 12], [9, 16, 12], [5, 20, 10], [4, 25, 10], [9, 25, 15], [16, 25, 20], [12, 27, 18], [9, 36, 18]]);
      return num(r, fig({ lens: [['BD', `${p}`], ['DC', `${c - p}`], ['AB', '?']] }) + `${intro} $BD=${p}$ and $DC=${c - p}$. Calculate $AB$.`,
        '$\\triangle ABD\\,|||\\,\\triangle CBA$ (common $\\hat B$), so $\\dfrac{AB}{CB}=\\dfrac{BD}{BA}$.',
        [`$BC=${p}+${c - p}=${c}$.`, '$\\triangle ABD\\,|||\\,\\triangle CBA$ (∠∠∠).', `$AB^2=BD\\cdot BC=${p}\\times${c}=${p * c}$ (|||△s).`, `$AB=${r}$.`]);
    }
    const [x, y, z] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]), k = z, AB = x * k, AC = y * k, BC = z * k, BD = x * x, DC = y * y;
    const askDC = R(0, 1);
    return num(askDC ? DC : BD, fig({ lens: [['AB', `${AB}`], ['AC', `${AC}`]] }) + `${intro} $AB=${AB}$ and $AC=${AC}$. Calculate $${askDC ? 'DC' : 'BD'}$.`,
      'First find $BC$ with Pythagoras, then use the similar pair that contains the side you need.',
      [`$BC=\\sqrt{${AB}^2+${AC}^2}=${BC}$ (Pythagoras).`, askDC ? `$AC^2=DC\\cdot BC$ (|||△s), so $DC=\\dfrac{${AC * AC}}{${BC}}=${DC}$.` : `$AB^2=BD\\cdot BC$ (|||△s), so $BD=\\dfrac{${AB * AB}}{${BC}}=${BD}$.`]);
  }

  // ---- TOG-43: graph pictures for Graphs of basic functions and Transformations ----
  // Static graphs in the geo-anim look: same classes (ga-ln, ga-k2, ga-dash, ga-dot), colours
  // from --ga1..4 (set on .gfig and .optfig in the page CSS), centred labels only, faint grid
  // paper, numbers in the margins so no label sits on a curve. Every curve is a polyline that
  // runs exactly to the edge of the window, so the label checker (LAY) can read it.
  const mn = v => (v < 0 ? '−' + (-v) : String(v));
  const GR = (() => {
    const r1 = n => Math.round(n * 10) / 10;
    function kit(o) {
      const [x0, x1] = o.x, [y0, y1] = o.y, m = o.m, ux = o.u, uy = o.uy || o.u, fs = o.fs || 11;
      const W = m.l + (x1 - x0) * ux + m.r, H = m.t + (y1 - y0) * uy + m.b;
      const X = x => r1(m.l + (x - x0) * ux), Y = y => r1(m.t + (y1 - y) * uy);
      const text = (x, y, s, cls = 'ga-n') => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" fill="currentColor">${s}</text>`;
      const arrowHead = (tx, ty, dx, dy) => `<polyline class="ga-mk" fill="none" points="${r1(tx - dx * 6 - dy * 4)},${r1(ty - dy * 6 + dx * 4)} ${r1(tx)},${r1(ty)} ${r1(tx - dx * 6 + dy * 4)},${r1(ty - dy * 6 - dx * 4)}"/>`;
      function frame() {
        let grid = '';
        for (let i = Math.floor(x0) + 1; i < x1; i++) grid += `M${X(i)},${Y(y1)}L${X(i)},${Y(y0)}`;
        for (let j = Math.floor(y0) + 1; j < y1; j++) grid += `M${X(x0)},${Y(j)}L${X(x1)},${Y(j)}`;
        let g = `<path class="ga-grid" fill="none" d="${grid}"/>`;
        g += `<line class="ga-ln" x1="${X(x0)}" y1="${Y(0)}" x2="${X(x1)}" y2="${Y(0)}"/>${arrowHead(X(x1), Y(0), 1, 0)}`;
        g += `<line class="ga-ln" x1="${X(0)}" y1="${Y(y0)}" x2="${X(0)}" y2="${Y(y1)}"/>${arrowHead(X(0), Y(y1), 0, -1)}`;
        for (const n of (o.nums && o.nums.x) || []) g += text(X(n), Y(y0) + fs * 0.5 + 5, mn(n));
        for (const n of (o.nums && o.nums.y) || []) g += text(m.l - 10, Y(n), mn(n));
        return g + text(X(x1) + 8, Y(0), 'x') + text(X(0) + 10, Y(y1) - 8, 'y');
      }
      // Pieces of fn on [xa, xb] that stay inside the window, each cut exactly at the edge.
      function pieces(fn, xa = x0, xb = x1, n = 200) {
        const inside = y => Number.isFinite(y) && y >= y0 && y <= y1;
        const edge = (xin, xout) => {
          let a = xin, b = xout;
          for (let i = 0; i < 40; i++) { const mid = (a + b) / 2; if (inside(fn(mid))) a = mid; else b = mid; }
          return [a, Math.min(y1, Math.max(y0, fn(a)))];
        };
        const out = []; let cur = null, prevX = null, prevIn = false;
        for (let i = 0; i <= n; i++) {
          const x = xa + (xb - xa) * i / n, y = fn(x), ok = inside(y);
          if (ok) {
            if (!cur) { cur = []; out.push(cur); if (prevX != null && !prevIn) cur.push(edge(x, prevX)); }
            cur.push([x, y]);
          } else if (cur) { cur.push(edge(prevX, x)); cur = null; }
          prevX = x; prevIn = ok;
        }
        return out.filter(p => p.length > 1);
      }
      const curve = (fn, cls = 'ga-ln ga-k2', xa, xb) => pieces(fn, xa, xb).map(p => `<polyline class="${cls}" fill="none" points="${p.map(q => X(q[0]) + ',' + Y(q[1])).join(' ')}"/>`).join('');
      const dot = (x, y) => `<circle class="ga-dot ga-c2" cx="${X(x)}" cy="${Y(y)}" r="3.4"/>`;
      const svgOf = (body, alt) => `<svg class="ga-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}" data-win="${[x0, x1, y0, y1, m.l, m.t, ux, uy].join(' ')}">${body}</svg>`;
      // First of the candidate spots (px) where a centred label touches no line, dot or other label.
      function place(body, s, spots) {
        for (const [x, y] of spots) {
          const el = text(x, y, s, 'ga-lb'), b = LAY.grow(LAY.read(el).texts[0], 1), w = LAY.read(body);
          if (!w.segs.some(([p, q]) => LAY.segTouchesBox(p, q, b)) && !w.dots.some(d => LAY.boxesTouch(b, { x0: d.x - d.r, y0: d.y - d.r, x1: d.x + d.r, y1: d.y + d.r })) && !w.texts.some(t => LAY.boxesTouch(b, t))) return el;
        }
        return null;
      }
      return { W, H, X, Y, text, frame, curve, dot, svgOf, place, fs };
    }
    const ints = (a, b, skip = [0]) => { const r = []; for (let i = a; i <= b; i++) if (!skip.includes(i)) r.push(i); return r; };
    const SMALL = { x: [-3, 3], y: [-3, 3], u: 21, m: { l: 24, t: 14, r: 14, b: 17 }, fs: 11, nums: { x: [-2, -1, 1, 2], y: [-2, -1, 1, 2] } };
    const BIG = { x: [-4, 4], y: [-3, 3], u: 30, m: { l: 30, t: 24, r: 18, b: 20 }, fs: 11, nums: { x: ints(-3, 3), y: ints(-2, 2) } };
    const TF_SMALL = { x: [-5, 5], y: [-5, 5], u: 14, m: { l: 24, t: 14, r: 14, b: 17 }, fs: 11, nums: { x: [-4, -2, 2, 4], y: [-4, -2, 2, 4] } };
    const TF_BIG = { x: [-5, 5], y: [-4, 5], u: 24, m: { l: 30, t: 26, r: 18, b: 20 }, fs: 11, nums: { x: ints(-4, 4), y: ints(-3, 4) } };
    const figure = (svg) => `<figure class="qfig gfig">${svg}</figure>`;
    return { kit, SMALL, BIG, TF_SMALL, TF_BIG, ints, figure };
  })();

  // A graph option: the picture, with a plain-words description for screen readers and the review page.
  const figOpt = (svg, alt, ok) => ({ tex: alt, fig: svg, ok: !!ok });
  const decodeWin = svg => { const m = String(svg).match(/data-win="([^"]+)"/); const [x0, x1, y0, y1, l, t, ux, uy] = m[1].split(' ').map(Number); return { x0, x1, y0, y1, l, t, ux, uy }; };
  // Does the curve of the given class in this picture pass within `tol` units of (x; y)?
  function onCurve(svg, cls, x, y, tol = 0.15) {
    const w = decodeWin(svg);
    for (const m of String(svg).matchAll(/<polyline class="([^"]*)"[^>]*points="([^"]*)"/g)) {
      if (!m[1].split(' ').includes(cls)) continue;
      const pts = m[2].trim().split(/\s+/).map(q => { const [px, py] = q.split(',').map(Number); return [w.x0 + (px - w.l) / w.ux, w.y1 - (py - w.t) / w.uy]; });
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        if (x >= Math.min(ax, bx) - 1e-9 && x <= Math.max(ax, bx) + 1e-9 && Math.abs(bx - ax) > 1e-9) {
          const yy = ay + (by - ay) * (x - ax) / (bx - ax);
          if (Math.abs(yy - y) <= tol) return true;
        } else if (Math.abs(bx - ax) <= 1e-9 && Math.abs(ax - x) <= tol && y >= Math.min(ay, by) - tol && y <= Math.max(ay, by) + tol) return true;
      }
    }
    return false;
  }

  // The basic graphs, with the mistakes learners make between them.
  const BASIC = {
    lin: () => ({ key: 'lin', eq: 'y=x', fn: x => x, alt: 'a straight line through the origin that rises from left to right', pts: [[-2, -2], [1, 1], [2, 2]], why: 'a straight line through $(0\\,;0)$ and $(1\\,;1)$' }),
    nlin: () => ({ key: 'nlin', eq: 'y=-x', fn: x => -x, alt: 'a straight line through the origin that falls from left to right', pts: [[-2, 2], [1, -1], [2, -2]], why: 'a straight line through $(0\\,;0)$ and $(1\\,;-1)$' }),
    sq: () => ({ key: 'sq', eq: 'y=x^2', fn: x => x * x, alt: 'a U-shaped curve opening upwards with its turning point at the origin', pts: [[-1.5, 2.25], [-1, 1], [1, 1], [1.5, 2.25]], why: 'a parabola opening up with turning point $(0\\,;0)$, through $(1\\,;1)$ and $(-1\\,;1)$' }),
    nsq: () => ({ key: 'nsq', eq: 'y=-x^2', fn: x => -x * x, alt: 'an upside-down U-shaped curve opening downwards with its turning point at the origin', pts: [[-1.5, -2.25], [-1, -1], [1, -1], [1.5, -2.25]], why: 'a parabola opening down with turning point $(0\\,;0)$, through $(1\\,;-1)$ and $(-1\\,;-1)$' }),
    inv: () => ({ key: 'inv', eq: 'y=\\frac{1}{x}', fn: x => 1 / x, alt: 'a curve in two separate pieces, one in the top right and one in the bottom left, that never touches the axes', pts: [[0.5, 2], [1, 1], [2, 0.5], [-0.5, -2], [-1, -1], [-2, -0.5]], why: 'a hyperbola in the first and third quadrants, through $(1\\,;1)$ and $(-1\\,;-1)$, with the axes as asymptotes' }),
    ninv: () => ({ key: 'ninv', eq: 'y=-\\frac{1}{x}', fn: x => -1 / x, alt: 'a curve in two separate pieces, one in the top left and one in the bottom right, that never touches the axes', pts: [[0.5, -2], [1, -1], [2, -0.5], [-0.5, 2], [-1, 1], [-2, 0.5]], why: 'a hyperbola in the second and fourth quadrants, through $(1\\,;-1)$ and $(-1\\,;1)$' }),
    exp: b => ({ key: 'exp', eq: `y=${b}^x`, fn: x => b ** x, alt: 'a curve that rises from left to right, cuts the y-axis above the origin and gets very close to the x-axis on the left', pts: [[-1, 1 / b], [0, 1], [0.5, b ** 0.5]], why: `a curve through $(0\\,;1)$ and $(1\\,;${b})$ that rises, with the $x$-axis as its asymptote` }),
    dec: b => ({ key: 'dec', eq: `y=\\left(\\frac{1}{${b}}\\right)^x`, fn: x => b ** -x, alt: 'a curve that falls from left to right, cuts the y-axis above the origin and gets very close to the x-axis on the right', pts: [[1, 1 / b], [0, 1], [-0.5, b ** 0.5]], why: `a curve through $(0\\,;1)$ and $(-1\\,;${b})$ that falls, with the $x$-axis as its asymptote` }),
    nexp: b => ({ key: 'nexp', eq: `y=-${b}^x`, fn: x => -(b ** x), alt: 'a curve below the x-axis that falls from left to right and gets very close to the x-axis on the left', pts: [[-1, -1 / b], [0, -1], [0.5, -(b ** 0.5)]], why: `a curve below the $x$-axis through $(0\\,;-1)$, because $-${b}^x<0$` }),
  };
  // Wrong graphs a learner picks for each target: the ones that must appear, then extras.
  const CONFUSE = {
    lin: [['nlin', 'sq'], ['inv']],
    sq: [['nsq', 'inv'], ['lin']],
    inv: [['ninv', 'sq'], ['lin']],
    exp: [['dec', 'nexp'], ['sq', 'inv']],
    dec: [['exp', 'nexp'], ['inv', 'lin']],
  };
  const basicSpec = (key, b) => BASIC[key](b);
  const confusions = (key, b, n = 3) => {
    const [must, more] = CONFUSE[key];
    return must.concat(shuffle(more)).slice(0, n).map(k => basicSpec(k, b));
  };
  const bigFigure = (spec, kitOpts = GR.BIG) => {
    const K = GR.kit(kitOpts);
    return { K, svg: K.svgOf(K.frame() + K.curve(spec.fn), spec.alt) };
  };
  const optionFor = (spec, ok) => { const K = GR.kit(GR.SMALL); return figOpt(K.svgOf(K.frame() + K.curve(spec.fn), spec.alt), spec.alt, ok); };
  const letterOf = options => 'ABCD'[options.findIndex(o => o.ok)];

  // 1. Equation to graph: "Which graph is y = …?" with four small graphs.
  function gqEqToGraph(targets) {
    const key = pick(targets), b = pick([2, 3]), t = basicSpec(key, b);
    const options = shuffle([optionFor(t, true)].concat(confusions(key, b).map(s => optionFor(s, false))));
    return { type: 'mc', prompt: `Which graph is $${t.eq}$?`, options, ansTex: `\\text{Graph ${letterOf(options)}}`,
      hint: 'Test a few points: put in $x=0$, $x=1$ and $x=-1$ and see which graph passes through them.',
      steps: [`$${t.eq}$ is ${t.why}.`, `Graph ${letterOf(options)} is the only one that matches these points.`],
      meta: { kind: 'eq2graph', pts: t.pts, alts: options.map(o => o.tex) } };
  }
  // 2. Graph to equation: one graph, four equations.
  function gqGraphToEq(targets) {
    const key = pick(targets), b = pick([2, 3]), t = basicSpec(key, b), { svg } = bigFigure(t);
    const wrong = confusions(key, b);
    const options = shuffle([{ tex: `$${t.eq}$`, ok: true }].concat(wrong.map(s => ({ tex: `$${s.eq}$`, ok: false }))));
    return { type: 'mc', prompt: `Which equation matches the graph drawn?${GR.figure(svg)}`, options, ansTex: t.eq,
      hint: 'Pick two or three points on the graph and test them in each equation. Look at the shape first: line, parabola, hyperbola or exponential.',
      steps: [`The graph is ${t.why}.`, `$${t.eq}$ matches; ${wrong.map(s => `$${s.eq}$`).join(', ')} do not.`],
      meta: { kind: 'graph2eq', pts: t.pts, svg } };
  }
  // 3a. Read a feature off a drawn basic graph (line, parabola, hyperbola).
  const GFEATURES = {
    lin: { xi: 1, as: 0, tp: 0, inc: 'all real $x$' },
    sq: { xi: 1, as: 0, tp: 1, inc: '$x>0$' },
    inv: { xi: 0, as: 2, tp: 0, inc: null },
  };
  const GFACTS = [
    ['is a straight line', ['lin']],
    ['has its turning point at $(0\\,;0)$', ['sq']],
    ['is symmetric about the $y$-axis', ['sq']],
    ['has the $y$-axis as a vertical asymptote', ['inv']],
    ['never cuts or touches either axis', ['inv']],
    ['passes through the origin', ['lin', 'sq']],
    ['is never below the $x$-axis', ['sq']],
    ['has the $x$-axis as a horizontal asymptote', ['inv']],
  ];
  function gqFeature() {
    const key = pick(['lin', 'sq', 'inv']), t = basicSpec(key), { svg } = bigFigure(t), F = GFEATURES[key];
    const kind = pick(['fact', 'count', 'count', key === 'sq' ? 'inc' : 'count']);
    const note = { svg, sub: kind, pts: t.pts };
    if (kind === 'fact') {
      const good = pick(GFACTS.filter(f => f[1].includes(key))), bad = shuffle(GFACTS.filter(f => !f[1].includes(key))).slice(0, 3);
      const options = shuffle([{ tex: `The graph ${good[0]}`, ok: true }].concat(bad.map(f => ({ tex: `The graph ${f[0]}`, ok: false }))));
      return { type: 'mc', prompt: `Which statement is true for the graph drawn?${GR.figure(svg)}`, options, ansTex: `\\text{The graph ${good[0].replace(/\$/g, '')}}`,
        hint: 'Look for where the graph cuts the axes, where it turns, and which lines it never touches.',
        steps: [`The graph drawn is ${t.why}.`, `Only one statement fits that shape.`], meta: { kind: 'feature', ...note } };
    }
    if (kind === 'inc') {
      const options = shuffle([['$x>0$', 1], ['$x<0$', 0], ['all real $x$', 0], ['$x\\ne 0$', 0]].map(([tex, ok]) => ({ tex, ok: !!ok })));
      return { type: 'mc', prompt: `For which values of $x$ is the graph drawn increasing?${GR.figure(svg)}`, options, ansTex: 'x>0',
        hint: 'Move your finger along the graph from left to right: where does it rise?',
        steps: ['Turning point at $(0\\,;0)$.', 'To the left of the turning point the graph falls; to the right it rises.', 'Increasing for $x>0$.'], meta: { kind: 'feature', ...note } };
    }
    const w = pick([['$x$-intercepts', 'xi'], ['asymptotes', 'as'], ['turning points', 'tp']]);
    return { type: 'num', val: F[w[1]], ans: String(F[w[1]]), ansTex: String(F[w[1]]), prompt: `How many ${w[0]} does the graph drawn have?${GR.figure(svg)}`,
      hint: 'Count them on the picture: only count a point or line the graph really reaches or approaches.',
      steps: [`The graph drawn is ${t.why}.`, `Number of ${w[0]}: $${F[w[1]]}$.`], meta: { kind: 'feature', ...note } };
  }
  // 3b. Read the base of y = a^x from a marked point.
  function gqReadBase() {
    const [b, x0] = pick([[2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [4, 1]]), y0 = b ** x0;
    const K = GR.kit({ x: [-3, 3], y: [-1, 9], u: 30, uy: 22, m: { l: 30, t: 24, r: 18, b: 20 }, fs: 11, nums: { x: GR.ints(-3, 3), y: GR.ints(1, 8) } });
    const lab = `(${x0} ; ${y0})`;
    let body = K.frame() + K.curve(x => b ** x) + K.dot(x0, y0);
    const spots = [[K.X(x0) - 28, K.Y(y0) - 4], [K.X(x0) - 30, K.Y(y0) + 14], [K.X(x0) + 30, K.Y(y0) + 14], [K.X(x0) - 36, K.Y(y0) + 4]];
    const el = K.place(body, lab, spots);
    if (!el) return gqReadBase();
    const alt = `the graph of y equals a to the power x, rising from left to right through (0, 1), with the point (${x0}, ${y0}) marked`;
    const svg = K.svgOf(body + el, alt);
    return { type: 'num', val: b, ans: String(b), ansTex: String(b), prompt: `The graph of $y=a^{x}$, with $a>0$, is drawn with one point marked. Find $a$.${GR.figure(svg)}`,
      hint: 'Substitute the marked point into $y=a^x$: the $x$-value is the exponent.',
      steps: [`Point on the graph: $(${x0}\\,;${y0})$.`, `$${y0}=a^{${x0}}$ (substitute the point).`, `$${b}^{${x0}}=${y0}$ and $a>0$, so $a=${b}$.`], meta: { kind: 'readbase', pts: [[0, 1], [x0, y0]], svg } };
  }
  // 4. Table of values to graph: lines and parabolas with the sign mistakes.
  function gqLinQuad() {
    const lin = Math.random() < 0.5, c = Rnz(-2, 2);
    let mk, eq, why;
    if (lin) {
      const m = pick([-2, -1, 1, 2]);
      mk = (s, d) => { const mm = s * m, cc = d * c; return { eq: `y=${poly([mm, cc])}`, fn: x => mm * x + cc, alt: `a straight line that ${mm > 0 ? 'rises' : 'falls'} from left to right and cuts the y-axis at ${cc}`, pts: [[0, cc]].concat([-1, 1, -0.5, 0.5].filter(x => Math.abs(mm * x + cc) <= 2.9).slice(0, 2).map(x => [x, mm * x + cc])) }; };
      why = t => `$x=0$ gives $y=${c}$ and $x=1$ gives $y=${m + c}$: a line through $(0\\,;${c})$ that ${m > 0 ? 'rises' : 'falls'}.`;
    } else {
      const a = pick([-1, 1]);
      mk = (s, d) => { const aa = s * a, cc = d * c; return { eq: `y=${aa < 0 ? '-' : ''}x^2${sg(cc)}`, fn: x => aa * x * x + cc, alt: `${aa > 0 ? 'a U-shaped curve opening upwards' : 'an upside-down U-shaped curve opening downwards'} with its turning point at (0, ${cc})`, pts: [[0, cc], [0.5, aa / 4 + cc], [-0.5, aa / 4 + cc]] }; };
      why = t => `$x=0$ gives $y=${c}$ and $x=\\pm 1$ gives $y=${a + c}$: a parabola opening ${a > 0 ? 'up' : 'down'} with turning point $(0\\,;${c})$.`;
    }
    const t = mk(1, 1), wrong = [mk(-1, 1), mk(1, -1), mk(-1, -1)];
    const options = shuffle([optionFor(t, true)].concat(wrong.map(s => optionFor(s, false))));
    return { type: 'mc', prompt: `A table of values is made for $${t.eq}$. Which graph shows these points joined up?`, options, ansTex: `\\text{Graph ${letterOf(options)}}`,
      hint: 'Make the table yourself for $x=0$ and $x=1$, then see which graph passes through both points.',
      steps: [why(), `Graph ${letterOf(options)} is the only one that passes through those points.`], meta: { kind: 'eq2graph', pts: t.pts, alts: options.map(o => o.tex) } };
  }

  // Transformations: f is drawn dashed, g solid.
  const PARENTS = {
    sq: { name: 'x^2', fn: x => x * x, tex: u => `(${u})^2`, pt: 'turning point', shape: (a) => a > 0 ? 'a U-shaped curve opening upwards' : 'an upside-down U-shaped curve opening downwards', at: 'turning point' },
    abs: { name: '|x|', fn: x => Math.abs(x), tex: u => `|${u}|`, pt: 'turning point', shape: (a) => a > 0 ? 'a V-shaped curve opening upwards' : 'an upside-down V-shaped curve opening downwards', at: 'corner' },
    sqrt: { name: '\\sqrt{x}', fn: x => Math.sqrt(x), tex: u => `\\sqrt{${u}}`, pt: 'starting point', shape: (a) => a > 0 ? 'a curve that starts at a point and rises to the right' : 'a curve that starts at a point and falls to the right', at: 'starting point' },
  };
  const tfAlt = (P, h, k, a) => `${P.shape(a)} with its ${P.at} at (${mn(h)}, ${mn(k)})`;
  const tfTex = (P, h, k, a) => `${a < 0 ? '-' : ''}${P.tex(`x${h ? sg(-h) : ''}`)}${k ? sg(k) : ''}`;
  function tfPicture(P, h, k, a, big) {
    const K = GR.kit(big ? GR.TF_BIG : GR.TF_SMALL);
    let body = K.frame() + K.curve(P.fn, 'ga-ln ga-dash ga-f') + K.curve(x => a * P.fn(x - h) + k) + K.dot(h, k);
    if (big) body += `<line class="ga-ln ga-dash ga-f" x1="34" y1="11" x2="52" y2="11"/>${K.text(70, 11, 'f(x)')}<line class="ga-ln ga-k2" x1="94" y1="11" x2="112" y2="11"/>${K.text(130, 11, 'g(x)')}`;
    return K.svgOf(body, tfAlt(P, h, k, a));
  }
  function tfDraw() {
    const P = PARENTS[pick(['sq', 'sq', 'abs', 'sqrt'])];
    const h = Rnz(-3, 3), k = Rnz(-3, 3), a = pick([1, 1, -1]);
    return { P, h, k, a };
  }
  // The wrong g's: shift in the wrong direction, reflection missing or added, both shifts flipped.
  const tfWrong = ({ h, k, a }) => {
    const dirH = { h: -h, k, a }, dirK = { h, k: -k, a }, refl = { h, k, a: -a }, both = { h: -h, k: -k, a };
    return [dirH, refl, pick([dirK, both])];
  };
  const tfSteps = ({ P, h, k, a }) => [
    `${P.pt[0].toUpperCase() + P.pt.slice(1)} of $g$: $(${h}\\,;${k})$.`,
    `$g(x)=${a < 0 ? '-' : ''}f(x-h)+k$ with $h=${h}$ and $k=${k}$${a < 0 ? ', and the graph is reflected in the $x$-axis' : ''}.`,
    `$f(x${sg(-h)})$: the graph moves ${h > 0 ? 'right' : 'left'} ${Math.abs(h)}, because the shift is opposite to the sign in the bracket.`,
  ];
  const tfPts = ({ P, h, k, a }) => [[h, k], [h + 1, a * P.fn(1) + k]].concat(P === PARENTS.sqrt ? [] : [[h - 1, a * P.fn(-1) + k]]);
  // 5a. Graph to equation: which g(x) is drawn?
  function gqTfGraphToEq() {
    const s = tfDraw(), svg = tfPicture(s.P, s.h, s.k, s.a, true);
    const eqs = [s].concat(tfWrong(s)).map(v => `$g(x)=${tfTex(s.P, v.h, v.k, v.a)}$`);
    const options = shuffle(eqs.map((tex, i) => ({ tex, ok: i === 0 })));
    return { type: 'mc', prompt: `The dashed graph is $f(x)=${s.P.name}$. The solid graph is $g$. Which equation gives $g(x)$?${GR.figure(svg)}`, options, ansTex: eqs[0].replace(/\$/g, ''),
      hint: 'Read the ' + s.P.pt + ' of $g$ first. Inside the bracket the sign is opposite: $f(x+2)$ moves left. Then check whether $g$ is reflected.',
      steps: tfSteps(s), meta: { kind: 'tf-graph2eq', pts: tfPts(s), svg } };
  }
  // 5b. Graph to h and k.
  function gqTfHK() {
    const s = tfDraw(); s.a = 1;
    const svg = tfPicture(s.P, s.h, s.k, 1, true);
    const shape = `$g(x)=f(x-h)+k$`;
    return { type: 'fields', prompt: `The dashed graph is $f(x)=${s.P.name}$. The solid graph is $g(x)=f(x-h)+k$. Find $h$ and $k$.${GR.figure(svg)}`,
      fields: [{ label: 'h', name: 'h', ans: s.h }, { label: 'k', name: 'k', ans: s.k }], ansTex: `h=${s.h},\\ k=${s.k}`,
      hint: `Read the ${s.P.pt} of $g$: it is $(h\\,;k)$. Careful: $f(x+2)$ means $h=-2$.`,
      steps: tfSteps(s).slice(0, 2).concat([`So $h=${s.h}$ and $k=${s.k}$.`]), meta: { kind: 'tf-hk', pts: tfPts(s), svg } };
  }
  // 5c. Equation to graph: which picture is g?
  function gqTfEqToGraph() {
    const s = tfDraw(), tex = tfTex(s.P, s.h, s.k, s.a);
    const all = [s].concat(tfWrong(s));
    const options = shuffle(all.map((v, i) => figOpt(tfPicture(s.P, v.h, v.k, v.a, false), tfAlt(s.P, v.h, v.k, v.a), i === 0)));
    return { type: 'mc', prompt: `The dashed graph is $f(x)=${s.P.name}$. Which solid graph is $g(x)=${tex}$?`, options, ansTex: `\\text{Graph ${letterOf(options)}}`,
      hint: 'Find where the ' + s.P.pt + ' goes: the shift inside the bracket is opposite to its sign ($f(x-2)$ moves right), and a minus in front reflects the graph.',
      steps: [`$g(x)=${a_(s)}f(x-h)+k$ with $h=${s.h}$ and $k=${s.k}$.`, `The ${s.P.pt} moves to $(${s.h}\\,;${s.k})$${s.a < 0 ? ', and the graph is reflected in the $x$-axis' : ''}.`, `Graph ${letterOf(options)} has its ${s.P.pt} there.`],
      meta: { kind: 'tf-eq2graph', pts: tfPts(s), alts: options.map(o => o.tex) } };
  }
  const a_ = s => (s.a < 0 ? '-' : '');
  const GQ = { gqEqToGraph, gqGraphToEq, gqFeature, gqReadBase, gqLinQuad, gqTfGraphToEq, gqTfHK, gqTfEqToGraph, onCurve, decodeWin };

  const GQ_BASIC = [
    () => gqLinQuad(),
    () => pick([() => gqEqToGraph(['lin', 'sq', 'inv']), () => gqGraphToEq(['lin', 'sq', 'inv']), gqFeature])(),
    () => pick([() => gqEqToGraph(['exp', 'dec']), () => gqGraphToEq(['exp', 'dec']), gqReadBase])(),
  ];
  function genBasicGraphs(kp){const k=wantKp(2,kp);
 if(Math.random()<.5)return GQ_BASIC[k]();
 if(k===0){const rules=[
  ()=>{const m=Rnz(-3,3),c=R(-5,5);return {tex:poly([m,c]),xs:[-2,-1,0,1,2,3],f:x=>m*x+c,sub:x=>`${m}(${x})${c?sg(c):''}`}},
  ()=>{const a=Rnz(-2,2),c=R(-6,6);return {tex:poly([a,0,c]),xs:[-3,-2,-1,0,1,2,3],f:x=>a*x*x+c,sub:x=>`${a}(${x})^2${c?sg(c):''}`}},
  ()=>{const a=pick([6,8,12]),c=R(-3,3);return {tex:`\\frac{${a}}{x}${c?sg(c):''}`,xs:[-a,-2,-1,1,2,a/2,a].filter(v=>a%v===0),f:x=>a/x+c,sub:x=>`\\frac{${a}}{${x}}${c?sg(c):''}`}},
  ()=>{const b=pick([2,3,5]);return {tex:`${b}^{x}`,xs:[0,1,2,3,4],f:x=>b**x,sub:x=>`${b}^{${x}}`}}];
  const r=pick(rules)(),x=pick(r.xs),y=r.f(x),at=x<0?`(${x})`:`${x}`;
  if(Math.random()<.5)return {type:'num',val:y,ans:String(y),ansTex:String(y),prompt:`A table of values is being made for $y=${r.tex}$. Find the missing $y$-value when $x=${x}$.`,hint:'Substitute the $x$-value into the rule and work out $y$.',steps:[`Substitute $x=${x}$: $y=${r.sub(at)}$`,`$y=${y}$, so the point is $(${x}\\,;${y})$`]};
  const wrong=shuffle([y+1,y-1,y+2,y-2,-y,2*y].filter((v,i,a)=>v!==y&&a.indexOf(v)===i)).slice(0,3);
  return {type:'mc',prompt:`Which point lies on the graph of $y=${r.tex}$?`,options:shuffle([[y,1]].concat(wrong.map(v=>[v,0])).map(([v,ok])=>({tex:`$(${x}\\,;${v})$`,ok:!!ok}))),ansTex:`(${x}\\,;${y})`,hint:'Substitute the $x$-value and see which $y$-value comes out.',steps:[`Substitute $x=${x}$: $y=${r.sub(at)}=${y}$`,`The point is $(${x}\\,;${y})$`]}}
 const G={x:{tex:'x',xi:1,as:0,tp:0,why:'a straight line crossing the $x$-axis once, with no turning point and no asymptotes'},x2:{tex:'x^2',xi:1,as:0,tp:1,why:'a parabola that touches the $x$-axis once, at its turning point $(0\\,;0)$'},inv:{tex:'\\frac{1}{x}',xi:0,as:2,tp:0,why:'a hyperbola that never meets the axes: they are its two asymptotes'}};
 if(k===1){const f=pick(Object.keys(G)),g=G[f];
  if(Math.random()<.5){const FACTS=[['is a straight line',['x']],['has its turning point at $(0\\,;0)$',['x2']],['is symmetric about the $y$-axis',['x2']],['has the $y$-axis as a vertical asymptote',['inv']],['never cuts or touches either axis',['inv']],['passes through the origin',['x','x2']],['is never below the $x$-axis',['x2']],['has the $x$-axis as a horizontal asymptote',['inv']]];
   const good=pick(FACTS.filter(q=>q[1].includes(f))),bad=shuffle(FACTS.filter(q=>!q[1].includes(f))).slice(0,3);
   return {type:'mc',prompt:`Which statement is true for the graph of $y=${g.tex}$?`,options:shuffle([[good,1]].concat(bad.map(b=>[b,0])).map(([q,ok])=>({tex:`The graph ${q[0]}`,ok:!!ok}))),ansTex:`\\text{The graph ${good[0].replace(/\$/g,'')}}`,hint:'Picture the basic shape and its features: intercepts, turning point, asymptotes.',steps:[`$y=${g.tex}$ is ${g.why}`,`Only one of the statements matches that shape`]}}
  const w=pick([['$x$-intercepts','xi'],['asymptotes','as'],['turning points','tp']]);
  return {type:'num',val:g[w[1]],ans:String(g[w[1]]),ansTex:String(g[w[1]]),prompt:`How many ${w[0]} does the graph of $y=${g.tex}$ have?`,hint:'Picture the basic shape and count.',steps:[`$y=${g.tex}$ is ${g.why}`,`Number of ${w[0]}: $${g[w[1]]}$`]}}
 if(Math.random()<.5){let b,x0;do{b=R(2,5);x0=R(1,3)}while(b**x0>130);const y0=b**x0;
  return {type:'num',val:b,ans:String(b),ansTex:String(b),prompt:`The graph of $y=a^{x}$, with $a>0$, passes through the point $(${x0}\\,;${y0})$. Find $a$.`,hint:'Substitute the point: the $x$-value is the exponent and the $y$-value is the answer.',steps:[`$${y0}=a^{${x0}}$ (substitute the point)`,`$${b}^{${x0}}=${y0}$ and $a>0$, so $a=${b}$`]}}
 const a=pick([2,3,4,[1,2],[1,3],[1,4]]),up=!Array.isArray(a),aTex=up?String(a):`\\frac{${a[0]}}{${a[1]}}`;
 const combos=[[1,1],[0,1],[1,0],[0,0]],txt=([u,p])=>`It is ${u?'increasing':'decreasing'} for all $x$ and passes through ${p?'$(0\\,;1)$':'$(1\\,;0)$'}`;
 return {type:'mc',prompt:`Which statement is true for the graph of $y=\\left(${aTex}\\right)^{x}$?`,options:shuffle(combos.map(c=>({tex:txt(c),ok:c[0]===(up?1:0)&&c[1]===1}))),ansTex:'\\text{'+txt([up?1:0,1]).replace(/\$/g,'')+'}',hint:'$a^0=1$ for every base. Is the base bigger or smaller than 1?',steps:[`$a^0=1$, so the graph passes through $(0\\,;1)$`,up?`The base ${a} is bigger than 1, so the graph is increasing`:`The base is between 0 and 1, so the graph is decreasing`]}}

  const GENERATORS = {
    'exp-solve': genExpSolve,
    'graph-ineq': genGraphIneq,
    'exp-rat-eq': genExpRatEq,
    'seq-linear': genSeqLinear,
    'seq-quadratic': genSeqQuadratic,
    'seq-arithmetic': genSeqArithmetic,
    'seq-geometric': genSeqGeometric,
    'seq-infinite': genSeqInfinite,
    'seq-sum-proof': genSeqSumProof,
    'seq-mixed': genSeqMixed,
    'quad-k': genQuadK,
    'nature-of-roots': genNatureOfRoots,
    'simultaneous-nonlinear': genSimultaneousNonlinear,
    'growth-decay': genGrowthDecay,
    'nominal-effective': genNominalEffective,
    'annuity-fv': genAnnuityFv,
    'annuity-pv': genAnnuityPv,
    'finance-n': genFinanceN,
    'hyperbola': genHyperbola,
    'exp-graph': genExpGraph,
    'basic-graphs': genBasicGraphs,
    'log-graph': genLogGraph,
    'cubic-graph': genCubicGraph,
    'avg-gradient': genAvgGradient,
    'first-principles': genFirstPrinciples,
    'power-rule': genPowerRule,
    'tangent-calc': genTangentCalc,
    'cubic-derivative': genCubicDerivative,
    'derivative-graph': genDerivativeGraph,
    'optimisation': genOptimisation,
    'venn': genVenn,
    'dep-indep': genDepIndep,
    'trees-tables': genTreesTables,
    'counting': genCounting,
    'word-arrangements': genWordArrangements,
    'count-prob': genCountProb,
    'five-number': genFiveNumber,
    'histograms': genHistograms,
    'variance-sd': genVarianceSd,
    'scatter-ls': genScatterLs,
    'correlation': genCorrelation,
    'midpoint-distance': genMidpointDistance,
    'inclination': genInclination,
    'tangents-circle': genTangentsCircle,
    'collinear-proof': genCollinearProof,
    'ageo-riders': genAgeoRiders,
    'area-rule': genAreaRule,
    'trig-graphs-deg': genTrigGraphsDeg,
    'reduction': genReduction,
    'general-solution': genGeneralSolution,
    'graph-intersections': genGraphIntersections,
    'trig-2d': genTrig2d,
    'trig-3d': genTrig3d,
    'euc-revision': genEucRevision,
    'euc-chords': genEucChords,
    'euc-cyclic': genEucCyclic,
    'euc-tan-chord': genEucTanChord,
    'euc-proportion': genEucProportion,
    'euc-similar': genEucSimilar,
    'euc-circle-riders': genEucCircleRiders,
    'euc-similar-riders': genEucSimilarRiders,
    'euc-mixed': genEucMixed,
  };
  // TOG-51: the statement-and-reason ladder (public/proof-chains.js, loaded before this file).
  const PC = root.ProofChains || (typeof require === 'function' ? require('./proof-chains.js') : null);
  const CHAINS = PC ? PC.make({ scene, R, pick, shuffle, wantKp }) : null;
  if (CHAINS) GENERATORS['euc-proof-chains'] = CHAINS.generate;

  const BRANCHED = Object.fromEntries(Object.entries(GENERATORS).map(([id, fn]) => {
    // peek max kp by convention: try wantKp range encoded in first line of each function is not available;
    // use a conservative 4 and let wantKp clamp. For coverage we set explicit counts below.
    return [id, 2];
  }));
  const BRANCHED_COUNTS = {
    'exp-solve': 3, 'exp-rat-eq': 2, 'graph-ineq': 2,
    'seq-linear': 3, 'seq-quadratic': 2, 'seq-arithmetic': 3, 'seq-geometric': 3,
    'seq-infinite': 2, 'seq-sum-proof': 2, 'seq-mixed': 2,
    'quad-k': 2, 'nature-of-roots': 3, 'simultaneous-nonlinear': 2,
    'growth-decay': 3, 'nominal-effective': 2, 'annuity-fv': 2, 'annuity-pv': 2, 'finance-n': 2,
    'basic-graphs': 3, 'hyperbola': 2, 'exp-graph': 3, 'log-graph': 2, 'cubic-graph': 2,
    'avg-gradient': 2, 'first-principles': 3, 'power-rule': 2, 'tangent-calc': 2,
    'cubic-derivative': 2, 'derivative-graph': 2, 'optimisation': 2,
    'venn': 2, 'dep-indep': 2, 'trees-tables': 2, 'counting': 2, 'word-arrangements': 2, 'count-prob': 2,
    'five-number': 2, 'histograms': 2, 'variance-sd': 2, 'scatter-ls': 2, 'correlation': 2,
    'midpoint-distance': 2, 'inclination': 2, 'tangents-circle': 2, 'collinear-proof': 2, 'ageo-riders': 2,
    'area-rule': 2, 'trig-graphs-deg': 2, 'reduction': 2, 'general-solution': 2, 'graph-intersections': 2,
    'trig-2d': 2, 'trig-3d': 2,
    'euc-revision': 3, 'euc-chords': 2, 'euc-cyclic': 2, 'euc-tan-chord': 2, 'euc-proportion': 2,
    'euc-similar': 2, 'euc-circle-riders': 2, 'euc-similar-riders': 2, 'euc-mixed': 2,
    'euc-proof-chains': 5,
  };
  Object.assign(BRANCHED, BRANCHED_COUNTS);

  // TOG-41: new KPs appended to existing topics keep the old branches as they were.
  function extendGen(id, oldN, extras) {
    const base = GENERATORS[id];
    GENERATORS[id] = kp => { const k = wantKp(oldN - 1 + extras.length, kp); return k < oldN ? base(k) : extras[k - oldN](); };
    BRANCHED[id] = oldN + extras.length;
  }
  extendGen('histograms', 2, [genOgive]);
  extendGen('derivative-graph', 2, [genConcavity, genInflection]);
  extendGen('seq-arithmetic', 3, [genSeqSubsequence]);
  extendGen('reduction', 2, [genRatioFromPoint]);
  extendGen('inclination', 2, [genAngleBetweenLines]);
  extendGen('word-arrangements', 2, [genRestricted]);
  extendGen('optimisation', 2, [genOptModel]);
  extendGen('general-solution', 2, [genTrigFactor]);
  extendGen('cubic-derivative', 2, [genCoefficients]);
  extendGen('midpoint-distance', 2, [genCoordArea]);
  extendGen('euc-mixed', 2, [genTheoremProof]);
  extendGen('euc-similar-riders', 2, [genSimIdentity]);
  // END TOG-41 extends


  function attach(skm) {
    if (!skm) return;
    for (const [id, gen] of Object.entries(GENERATORS)) {
      if (skm[id]) skm[id].gen = gen;
      else skm[id] = { id, gen };
    }
  }

  const CapsGen = { GENERATORS, BRANCHED, attach, wantKp, FIG, GF, LAY, scene, plotFig, GQ, CHAINS };
  if (typeof module !== 'undefined' && module.exports) module.exports = CapsGen;
  root.CapsGen = CapsGen;
})(typeof globalThis !== 'undefined' ? globalThis : this);
