/* ===== potd: client helpers for the landing page's problem of the day (TOG-44) =====
   No DOM and no network, so Node tests can run them. The page's one attempt a day lives in
   localStorage; "Start on this path" leaves a hand-off note that the next sign-in or sign-up
   turns into a goal and the first topic to open. Nothing about an anonymous attempt earns XP
   or mastery, and nothing here is sent to the server. */
'use strict';
(function (root) {

const ATTEMPT_KEY = 'togisumasu-potd';
const HANDOFF_KEY = 'togisumasu-potd-handoff';
const HANDOFF_DAYS = 7;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- one attempt per day per browser ---------- */
function readAttempt(storage, day, course) {
  try {
    const rec = JSON.parse(storage.getItem(ATTEMPT_KEY) || 'null');
    if (rec && rec.v === 1 && rec.date === day && rec.course === course && typeof rec.id === 'string' && typeof rec.correct === 'boolean') return rec;
  } catch (e) { /* unreadable: treated as no attempt */ }
  return null;
}
// Keeps today's answer and what the server sent back for it, so the result can be shown again.
function saveAttempt(storage, day, course, part, answer, result) {
  const rec = {
    v: 1, date: day, course, id: part.id, label: part.label, answer: String(answer).slice(0, 120), correct: !!result.correct,
    solution: result.correct ? null : result.solution || null, memoAnswer: result.correct ? null : result.answer || null,
    repair: result.correct ? null : result.repair || null,
  };
  try { storage.setItem(ATTEMPT_KEY, JSON.stringify(rec)); } catch (e) { return null; }
  return rec;
}

/* ---------- hand-off to the account ---------- */
function makeHandoff(course, repair, now = Date.now()) {
  if (!repair || !repair.primary) return null;
  return { v: 1, course, topic: repair.primary, repair: repair.repair.slice(), at: now };
}
function saveHandoff(storage, note) { try { storage.setItem(HANDOFF_KEY, JSON.stringify(note)); return true; } catch (e) { return false; } }
// Read and clear: it is used once, by whichever account signs in or up next.
function takeHandoff(storage, now = Date.now()) {
  let note = null;
  try { note = JSON.parse(storage.getItem(HANDOFF_KEY) || 'null'); storage.removeItem(HANDOFF_KEY); } catch (e) { return null; }
  if (!note || note.v !== 1 || typeof note.topic !== 'string' || typeof note.course !== 'string') return null;
  if (!/^[\w-]{1,60}$/.test(note.topic) || !/^[\w-]{1,40}$/.test(note.course)) return null;
  if (!(now - note.at < HANDOFF_DAYS * 86400000)) return null;
  return note;
}

/* ---------- the small map ---------- */
// A topic name as plain words: LaTeX in a few names is flattened so it fits a label.
function plainName(name) {
  return String(name).replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2').replace(/[$\\{}]/g, '').replace(/\s+/g, ' ').trim();
}
function wrap(text, max = 18) {
  const lines = [];
  let line = '';
  for (const w of String(text).split(' ')) {
    if (line && (line + ' ' + w).length > max) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  return lines;
}

const MAP = { NW: 150, NH: 52, GAPX: 10, GAPY: 48, PAD: 8, TOP: 16, LANE: 12 };

// Layers run foundations first, top to bottom. Only direct prerequisites are drawn: an arrow
// that a longer chain already implies is left out. A layer wider than the space wraps onto more
// rows. An arrow that has to pass a row it does not touch runs down a lane of its own in that
// row, so no arrow ever crosses a topic box. Every topic sits at (x, y) with size NW by NH;
// arrows leave a box's bottom and enter the next one's top. avail is the width in px to use.
function layout(nodes, avail) {
  const { NW, NH, GAPX, GAPY, PAD, TOP } = MAP;
  let LANE = MAP.LANE;                                   // narrowed below when a one-topic row has many lanes
  const maxW = Math.max(avail, NW + 2 * PAD);
  const rowW = (real, lanes) => 2 * PAD + real * NW + lanes * LANE + (real + lanes - 1) * GAPX;
  const perRow = Math.max(1, Math.floor((Math.max(avail, NW) - 2 * PAD + GAPX) / (NW + GAPX)));
  const ids = nodes.map(n => n.id), byId = new Map(nodes.map(n => [n.id, n]));
  const pre = new Map(nodes.map(n => [n.id, n.pre.filter(p => byId.has(p))]));
  const succ = new Map(ids.map(i => [i, []]));
  for (const [v, ps] of pre) for (const p of ps) succ.get(p).push(v);
  const reach = new Map();
  const R = id => { if (reach.has(id)) return reach.get(id); const set = new Set(); reach.set(id, set); for (const v of succ.get(id)) { set.add(v); for (const x of R(v)) set.add(x); } return set; };
  const red = new Map(ids.map(i => [i, pre.get(i).filter(p => !succ.get(p).some(m => m !== i && R(m).has(i)))]));
  const rsucc = new Map(ids.map(i => [i, []]));
  for (const [v, ps] of red) for (const p of ps) rsucc.get(p).push(v);
  // Two layerings: as early as possible, and as late as possible. Keep the one with fewer skipped layers.
  const early = new Map();
  const dE = id => early.has(id) ? early.get(id) : (early.set(id, 0), early.set(id, red.get(id).reduce((m, p) => Math.max(m, dE(p) + 1), 0)), early.get(id));
  ids.forEach(dE);
  const top = Math.max(...early.values()), late = new Map();
  const dL = id => late.has(id) ? late.get(id) : (late.set(id, top), late.set(id, rsucc.get(id).length ? Math.min(...rsucc.get(id).map(dL)) - 1 : top), late.get(id));
  ids.forEach(dL);
  const skips = m => { let c = 0; for (const [v, ps] of red) for (const p of ps) c += m.get(v) - m.get(p) - 1; return c; };
  const layerOf = skips(late) < skips(early) ? late : early;
  const layers = [];
  ids.forEach(id => { (layers[layerOf.get(id)] = layers[layerOf.get(id)] || []).push(id); });
  const L = layers.filter(Boolean);

  // Rows: each layer in chunks of cap; lanes for arrows that pass a row.
  const cap = L.map(() => perRow);
  let rows, rowOf, lanes;
  for (let guard = 0; guard < 500; guard++) {
    rows = []; rowOf = new Map();
    L.forEach((layer, li) => { for (let i = 0; i < layer.length; i += cap[li]) { const r = { layer: li, real: layer.slice(i, i + cap[li]), lanes: [] }; r.real.forEach(id => rowOf.set(id, rows.length)); rows.push(r); } });
    lanes = new Map();                                    // source id -> rows it passes
    for (const [v, ps] of red) for (const p of ps) for (let r = rowOf.get(p) + 1; r < rowOf.get(v); r++) { if (!lanes.has(p)) lanes.set(p, new Set()); lanes.get(p).add(r); }
    for (const [p, set] of lanes) for (const r of set) rows[r].lanes.push(p);
    const over = rows.findIndex(r => r.real.length > 1 && rowW(r.real.length, r.lanes.length) > maxW);
    if (over < 0) break;
    cap[rows[over].layer] = rows[over].real.length - 1;
  }
  // A row that cannot wrap (one topic) but still overflows gets narrower lanes (min 2 px).
  for (const r of rows) {
    if (!r.lanes.length || rowW(r.real.length, r.lanes.length) <= maxW) continue;
    const room = maxW - 2 * PAD - r.real.length * NW - (r.real.length + r.lanes.length - 1) * GAPX;
    LANE = Math.max(2, Math.min(LANE, Math.floor(room / r.lanes.length)));
  }
  // Order each row by where its arrows come from, then pack it centred.
  const items = rows.map(r => [...r.real.map(id => ({ id, w: NW })), ...r.lanes.map(src => ({ lane: src, w: LANE }))]);
  const W = Math.max(...rows.map(r => rowW(r.real.length, r.lanes.length)));
  const cx = new Map();                                    // 'id' or 'lane:src:row' -> centre x
  const laneKey = (src, r) => `lane:${src}:${r}`;
  items.forEach((row, ri) => {
    const want = it => {
      const ups = [];
      if (it.lane !== undefined) ups.push(rowOf.get(it.lane) === ri - 1 ? it.lane : laneKey(it.lane, ri - 1));
      else for (const p of red.get(it.id)) ups.push(rowOf.get(p) === ri - 1 ? p : (rowOf.get(p) < ri - 1 ? laneKey(p, ri - 1) : null));
      const xs = ups.filter(u => u != null && cx.has(u)).map(u => cx.get(u));
      return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
    };
    const keyed = row.map((it, i) => ({ it, wx: want(it), i }));
    keyed.sort((a, b) => (a.wx == null || b.wx == null ? a.i - b.i : a.wx - b.wx || a.i - b.i));
    const width = row.reduce((t, it) => t + it.w, 0) + (row.length - 1) * GAPX;
    let x = Math.round((W - width) / 2);
    keyed.forEach(k => { k.it.x = x; k.it.y = TOP + ri * (NH + GAPY); x += k.it.w + GAPX; cx.set(k.it.lane !== undefined ? laneKey(k.it.lane, ri) : k.it.id, k.it.x + k.it.w / 2); });
  });
  const pos = new Map();
  items.forEach(row => row.forEach(it => { if (it.id) pos.set(it.id, it); }));
  const placed = ids.map(id => ({ ...byId.get(id), x: pos.get(id).x, y: pos.get(id).y, lines: wrap(plainName(byId.get(id).name)).slice(0, 3) }));
  placed.sort((a, b) => a.y - b.y || a.x - b.x);

  // Arrows: straight down in lanes and at both ends, one short S-bend in the gap between rows.
  const edges = [];
  for (const [v, ps] of red) for (const p of ps) {
    const a = pos.get(p), b = pos.get(v), r0 = rowOf.get(p), r1 = rowOf.get(v);
    const stops = [{ x: a.x + NW / 2, from: a.y + NH }];
    for (let r = r0 + 1; r < r1; r++) { const l = items[r].find(it => it.lane === p); stops.push({ x: l.x + LANE / 2, to: l.y, from: l.y + NH }); }
    stops.push({ x: b.x + NW / 2, to: b.y - 3 });
    let d = `M${stops[0].x},${stops[0].from}`; const pts = [[stops[0].x, stops[0].from]];
    for (let i = 1; i < stops.length; i++) {
      const s0 = stops[i - 1], s1 = stops[i], y0 = s0.from + 6, y1 = s1.to - 20, my = (y0 + y1) / 2;
      d += ` L${s0.x},${y0}`; pts.push([s0.x, y0]);
      if (s0.x === s1.x) d += ` L${s1.x},${y1}`; else d += ` C${s0.x},${my} ${s1.x},${my} ${s1.x},${y1}`;
      for (let k = 1; k <= 12; k++) { const u = k / 12, w = 1 - u; pts.push([w ** 3 * s0.x + 3 * w * w * u * s0.x + 3 * w * u * u * s1.x + u ** 3 * s1.x, w ** 3 * y0 + 3 * w * w * u * my + 3 * w * u * u * my + u ** 3 * y1]); }
      d += ` L${s1.x},${s1.to}`; pts.push([s1.x, s1.to]);
      if (s1.from != null) { d += ` L${s1.x},${s1.from}`; pts.push([s1.x, s1.from]); }
    }
    edges.push({ from: p, to: v, d, pts });
  }
  return { W, H: TOP + rows.length * (NH + GAPY) - GAPY + PAD, nodes: placed, edges, perRow, rows: rows.length };
}

// Node tags sit above the box at its top corners: REPAIR n on the left, QUESTION on the right.
function tagsOf(n) {
  const out = [];
  if (n.repair) out.push({ text: 'REPAIR ' + n.step, side: 'left' });
  if (n.role === 'question') out.push({ text: 'QUESTION', side: 'right' });
  return out;
}

function mapSVG(repair, avail) {
  const L = layout(repair.nodes, avail), { NW, NH } = MAP;
  const edges = L.edges.map(e => `<path class="edge${isRepairEdge(repair, e) ? ' up' : ''}" d="${e.d}" marker-end="url(#${isRepairEdge(repair, e) ? 'potdaru' : 'potdar'})"/>`).join('');
  const nodes = L.nodes.map(n => {
    const cls = ['node', n.repair ? 'repair' : n.role === 'also' ? 'open' : 'base'].join(' ');
    const ty = n.lines.length === 1 ? [n.y + NH / 2 + 4] : n.lines.length === 2 ? [n.y + NH / 2 - 3, n.y + NH / 2 + 11] : [n.y + NH / 2 - 10, n.y + NH / 2 + 3, n.y + NH / 2 + 16];
    const tags = tagsOf(n).map(t => `<text class="goaltag potdtag${n.repair ? ' rp' : ''}" x="${t.side === 'left' ? n.x + 2 : n.x + NW - 2}" y="${n.y - 5}"${t.side === 'right' ? ' text-anchor="end"' : ''}>${esc(t.text)}</text>`).join('');
    return `<g class="${cls}" data-node="${esc(n.id)}"><title>${esc(plainName(n.name))}</title><rect class="box" x="${n.x}" y="${n.y}" width="${NW}" height="${NH}" rx="8"/>`
      + `<line class="sep" x1="${n.x + 28}" y1="${n.y + 8}" x2="${n.x + 28}" y2="${n.y + NH - 8}"/>`
      + `<text class="ul" x="${n.x + 14}" y="${n.y + NH / 2 + 4}" text-anchor="middle">${esc(unitLabel(n.unit))}</text>`
      + n.lines.map((t, i) => `<text class="lbl potdlbl" x="${n.x + 35}" y="${ty[i]}">${esc(t)}</text>`).join('') + tags + '</g>';
  }).join('');
  const mk = (id, c) => `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="${c}"/></marker>`;
  const label = 'Path to this question: ' + repair.nodes.map(n => plainName(n.name) + (n.repair ? ' (repair)' : '')).join(', then ');
  return `<svg class="potdmap" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" role="img" aria-label="${esc(label)}"><defs>${mk('potdar', 'var(--edge)')}${mk('potdaru', 'var(--bad)')}</defs><g>${edges}</g><g>${nodes}</g></svg>`;
}
function isRepairEdge(repair, e) {
  const r = new Set(repair.repair);
  return r.has(e.from) && r.has(e.to);
}
function unitLabel(u) { return /^c\d+$/.test(String(u)) ? String(u).slice(1) : String(u || ''); }

// One sentence for under the map.
function explain(repair) {
  const names = repair.repair.map(id => plainName(repair.nodes.find(n => n.id === id).name));
  const base = repair.nodes.filter(n => !n.repair).length;
  if (names.length === 2) return `Start with ${names[0]}, then ${names[1]}, which is what this question tests.${base ? ` ${base} more topic${base === 1 ? '' : 's'} sit${base === 1 ? 's' : ''} underneath.` : ''}`;
  return `This question tests ${names[0]}.${base ? ` ${base} more topic${base === 1 ? '' : 's'} sit${base === 1 ? 's' : ''} underneath.` : ''}`;
}

const Potd = { ATTEMPT_KEY, HANDOFF_KEY, HANDOFF_DAYS, readAttempt, saveAttempt, makeHandoff, saveHandoff, takeHandoff, plainName, wrap, MAP, layout, tagsOf, mapSVG, explain };
if (typeof module !== 'undefined' && module.exports) module.exports = Potd;
root.Potd = Potd;
})(typeof globalThis !== 'undefined' ? globalThis : this);
