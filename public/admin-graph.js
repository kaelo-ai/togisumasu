/* Admin: the whole engine as one graph (TOG-53). Plain SVG, no library.
   Columns are grades (9, 10, 11, 12, beyond CAPS); inside a grade, units stack top to bottom and a
   node's column is its depth along prerequisites within that grade. Arrows run prerequisite ->
   dependant: solid = "pre" (locks), dashed = support (never locks; gap tracing), dotted = support
   narrowed to one knowledge point. Read only; the learner overlay reads one learner's progress. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const bp = p => (window.BASE_PATH || '') + p;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NS = 'http://www.w3.org/2000/svg';
  async function api(url) {
    const r = await fetch(bp(url), { credentials: 'same-origin' });
    let json = null; try { json = await r.json(); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error((json && json.error) || `Request failed (${r.status})`), { status: r.status });
    return json;
  }

  const W = 172, H = 30, COL = 196, ROW = 38, UNIT_HEAD = 24, UNIT_GAP = 16, LANE_GAP = 70, TOP = 74;
  const LANES = [['9', 'Grade 9'], ['10', 'Grade 10'], ['11', 'Grade 11'], ['12', 'Grade 12'], ['beyond', 'Beyond CAPS'], ['skills', 'Exam skills']];
  const laneOf = g => {
    if (g === 'skills') return 'skills';
    if (!g) return 'beyond';
    if (/beyond/i.test(g)) return 'beyond';
    const n = Number((String(g).match(/\d+/) || [])[0]);
    return n <= 9 ? '9' : n >= 12 ? '12' : String(n);
  };
  const S = {
    data: null, byId: new Map(), pos: new Map(), sel: null, view: { x: 0, y: 0, k: 1 }, size: { w: 1000, h: 800 },
    grades: new Set(LANES.map(l => l[0])), unit: '', course: '', kinds: { pre: true, sup: true, kp: true, sk: true }, find: '',
    overlay: null, users: [],
  };

  /* ---------- layout ---------- */
  function layout() {
    const nodes = S.data.nodes.filter(n => S.grades.has(laneOf(n.grade)) && (!S.unit || n.unit === S.unit));
    const keep = new Set(nodes.map(n => n.id));
    const pre = new Map(nodes.map(n => [n.id, []]));
    for (const l of S.data.links) if (l.kind === 'pre' && keep.has(l.from) && keep.has(l.to)) pre.get(l.to).push(l.from);
    // Hidden Key ideas also have an internal order (graph-links.js HIDDEN[].pre).
    for (const h of (window.GraphLinks ? GraphLinks.HIDDEN : [])) if (keep.has(h.id)) for (const p of h.pre) if (keep.has(p) && !pre.get(h.id).includes(p)) pre.get(h.id).push(p);
    const depth = new Map();
    const lane = id => laneOf(S.byId.get(id).grade);
    const d = (id, seen) => {
      if (depth.has(id)) return depth.get(id);
      if (seen.has(id)) return 0;
      seen.add(id);
      let v = 0;
      for (const p of pre.get(id) || []) if (lane(p) === lane(id)) v = Math.max(v, d(p, seen) + 1);
      depth.set(id, v);
      return v;
    };
    nodes.forEach(n => d(n.id, new Set()));
    S.pos = new Map();
    const lanes = [];
    let x = 40;
    for (const [key, label] of LANES) {
      const inLane = nodes.filter(n => laneOf(n.grade) === key);
      if (!inLane.length || !S.grades.has(key)) continue;
      const cols = Math.max(...inLane.map(n => depth.get(n.id))) + 1;
      // Key ideas first in a lane (they sit underneath), then the course units in order.
      const units = [...new Set(inLane.map(n => n.unit))].sort((a, b) => {
        const A = inLane.find(n => n.unit === a), B = inLane.find(n => n.unit === b);
        return (A.hidden ? -1 : 0) - (B.hidden ? -1 : 0) || A.unitPos - B.unitPos;
      });
      let y = TOP;
      const unitRows = [];
      for (const u of units) {
        const list = inLane.filter(n => n.unit === u).sort((a, b) => depth.get(a.id) - depth.get(b.id) || a.pos - b.pos || a.name.localeCompare(b.name));
        const per = new Map();
        unitRows.push({ y, name: list[0].hidden ? 'Key ideas (hidden)' : list[0].unitName });
        y += UNIT_HEAD;
        for (const n of list) {
          const c = depth.get(n.id), r = per.get(c) || 0;
          per.set(c, r + 1);
          S.pos.set(n.id, { x: x + c * COL, y: y + r * ROW });
        }
        y += Math.max(...per.values()) * ROW + UNIT_GAP;
      }
      lanes.push({ key, label, x: x - 16, w: cols * COL + 12, h: y - TOP + 40, units: unitRows, n: inLane.length });
      x += cols * COL + LANE_GAP;
    }
    return { nodes, lanes, width: x, height: Math.max(...lanes.map(l => l.h + TOP), 400) };
  }

  /* ---------- drawing ---------- */
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  function edgePath(a, b) {
    const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2;
    if (x2 > x1 + 8) { const dx = Math.max(40, (x2 - x1) / 2); return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`; }
    // Same column or backwards: loop out to the left of both.
    const lx = Math.min(a.x, b.x) - 46;
    return `M${a.x},${y1} C${lx},${y1} ${lx},${y2} ${x2},${y2}`;
  }
  const kindOf = l => (l.kind === 'pre' ? 'pre' : l.kind === 'skill' ? 'sk' : l.kp != null ? 'kp' : 'sup');
  function draw() {
    const L = layout();
    S.L = L;
    const svg = $('#graph');
    svg.innerHTML = '';
    const defs = el('defs', {}, svg);
    for (const [id, color] of [['ah-pre', 'var(--pre)'], ['ah-sup', 'var(--sup)'], ['ah-trace', 'var(--trace)']]) {
      const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }, m);
    }
    const world = el('g', { id: 'world' }, svg);
    for (const lane of L.lanes) {
      el('rect', { class: 'lane-bg', x: lane.x, y: TOP - 56, width: lane.w, height: lane.h + 20, rx: 14 }, world);
      const t = el('text', { class: 'lane-t', x: lane.x + 14, y: TOP - 14 }, world); t.textContent = `${lane.label} · ${lane.n}`;
      for (const u of lane.units) { const ut = el('text', { class: 'unit-t', x: lane.x + 16, y: u.y + 14 }, world); ut.textContent = u.name; }
    }
    const ge = el('g', { id: 'edges' }, world), gn = el('g', { id: 'nodes' }, world);
    S.edgeEls = [];
    for (const l of S.data.links) {
      const a = S.pos.get(l.from), b = S.pos.get(l.to);
      if (!a || !b) continue;
      const k = kindOf(l);
      if (!S.kinds[k]) continue;
      const cls = `edge ${k === 'pre' ? 'pre' : k === 'sk' ? 'sk' : 'sup'}${k === 'kp' ? ' kp' : ''}`;
      const p = el('path', { class: cls, d: edgePath(a, b), 'marker-end': `url(#ah-${k === 'pre' ? 'pre' : 'sup'})` }, ge);
      if (k !== 'pre' && k !== 'sk') p.style.strokeOpacity = String(Math.min(0.85, 0.22 + 0.4 * Math.min(1, l.w || 0)));
      p.dataset.from = l.from; p.dataset.to = l.to;
      S.edgeEls.push(p);
    }
    S.nodeEls = new Map();
    for (const n of L.nodes) {
      const p = S.pos.get(n.id);
      const g = el('g', { class: 'node' + (n.hidden ? ' hiddenk' : '') + (n.skill ? ' skilln' : ''), transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button', 'aria-label': `${n.name} (${n.id})` }, gn);
      g.dataset.id = n.id;
      el('rect', { width: W, height: H }, g);
      const t = el('text', { x: 9, y: 19 }, g);
      t.textContent = (n.hidden ? '◆ ' : n.skill ? '★ ' : '') + (n.name.length > 24 ? n.name.slice(0, 23) + '…' : n.name);
      const gr = el('text', { class: 'gr', x: W - 6, y: 11, 'text-anchor': 'end' }, g); gr.textContent = n.grade || '';
      const title = el('title', {}, g); title.textContent = `${n.name}\n${n.id} · Grade ${n.grade || '?'} · ${n.hidden ? 'Key idea (hidden)' : n.unitName}`;
      S.nodeEls.set(n.id, g);
    }
    paint();
    if (!S.fitted) { fit(); S.fitted = true; } else apply();
  }

  // Classes only: filters by course and search, the selection, the learner overlay.
  function paint() {
    const course = S.course ? S.data.courses.find(c => c.id === S.course) : null;
    const inCourse = course ? new Set([...course.shown, ...course.below]) : null;
    const offCourse = course ? new Set(course.hiddenInCourse) : new Set();
    const q = S.find.trim().toLowerCase();
    const ov = S.overlay;
    const trace = ov && ov.trace ? ov.trace.path || [] : [];
    const tracePairs = new Set(trace.slice(1).map((id, i) => trace[i] + '>' + id).concat(trace.slice(1).map((id, i) => id + '>' + trace[i])));
    const gapScore = new Map(ov ? ov.gaps.map(g => [g.id, g.score]) : []);
    for (const [id, g] of S.nodeEls) {
      const n = S.byId.get(id);
      const cls = ['node'];
      if (n.hidden) cls.push('hiddenk'); if (n.skill) cls.push('skilln');
      if (inCourse && !inCourse.has(id)) cls.push(offCourse.has(id) ? 'off' : 'dim');
      if (q && (id.toLowerCase().includes(q) || n.name.toLowerCase().includes(q))) cls.push('match');
      if (S.sel === id) cls.push('sel');
      if (ov && ov.states[id]) cls.push('st-' + ov.states[id].state);
      if (trace.includes(id)) cls.push('traced');
      g.setAttribute('class', cls.join(' '));
      const old = g.querySelector('.badge'); if (old) old.remove();
      if (gapScore.has(id) && gapScore.get(id) > 0) {
        const s = gapScore.get(id), b = el('g', { class: 'badge' + (s < ov.threshold ? ' low' : ''), transform: `translate(${W - 44},${H - 4})` }, g);
        el('rect', { width: 46, height: 15 }, b);
        const t = el('text', { x: 23, y: 11, 'text-anchor': 'middle' }, b); t.textContent = `${s}/${ov.threshold}`;
      }
    }
    for (const p of S.edgeEls) {
      const { from, to } = p.dataset;
      const touch = S.sel && (from === S.sel || to === S.sel);
      const traced = tracePairs.has(from + '>' + to);
      const base = p.getAttribute('class').replace(/ (dim|hot|trace)\b/g, '');
      let cls = base;
      if (traced) cls += ' trace';
      else if (S.sel) cls += touch ? ' hot' : ' dim';
      else if (inCourse && (!inCourse.has(from) || !inCourse.has(to))) cls += ' dim';
      p.setAttribute('class', cls);
      p.setAttribute('marker-end', traced ? 'url(#ah-trace)' : `url(#ah-${/\bpre\b/.test(base) ? 'pre' : 'sup'})`);
    }
    // Traced pairs that are not a drawn link (e.g. the Key idea and the topic in different lanes
    // with only a KP link filtered out) still show as a trace line.
    const world = $('#world');
    world.querySelectorAll('.edge.trace-extra').forEach(e => e.remove());
    for (let i = 1; i < trace.length; i++) {
      const a = S.pos.get(trace[i]), b = S.pos.get(trace[i - 1]);
      if (!a || !b) continue;
      const drawn = S.edgeEls.some(p => p.getAttribute('class').includes('trace') && ((p.dataset.from === trace[i] && p.dataset.to === trace[i - 1]) || (p.dataset.to === trace[i] && p.dataset.from === trace[i - 1])));
      if (!drawn) el('path', { class: 'edge trace trace-extra', d: edgePath(a, b), 'marker-end': 'url(#ah-trace)' }, $('#edges'));
    }
    const shown = S.L.nodes.length, all = S.data.nodes.length;
    $('#counts').textContent = `${S.data.counts.nodes} nodes (${S.data.counts.hidden} hidden Key ideas) · ${S.data.counts.pre} pre · ${S.data.counts.support} support links · ${S.data.counts.skills || 0} exam skills (${S.data.counts.skill || 0} skill links)` + (shown < all ? ` · showing ${shown}` : '');
    $('#courseNote').textContent = course ? `${course.name}: ${course.shown.length} topics shown${course.hiddenInCourse.length ? `, ${course.hiddenInCourse.length} hidden by an unmet off-course prerequisite (red outline)` : ''}, ${course.below.length} Key ideas below; ${all - course.topics.length - course.below.length} other nodes are outside it (faded).` : '';
  }

  /* ---------- pan and zoom ---------- */
  function apply() { $('#world').setAttribute('transform', `translate(${S.view.x},${S.view.y}) scale(${S.view.k})`); }
  function fit() {
    const r = $('#stage').getBoundingClientRect();
    const k = Math.min(r.width / (S.L.width + 20), r.height / (S.L.height + 20), 1.2);
    S.view = { k: Math.max(0.08, k), x: 10, y: 6 };
    apply();
  }
  function zoomAt(f, cx, cy) {
    const k = Math.min(3, Math.max(0.06, S.view.k * f));
    S.view.x = cx - (cx - S.view.x) * (k / S.view.k);
    S.view.y = cy - (cy - S.view.y) * (k / S.view.k);
    S.view.k = k; apply();
  }
  // Fit a set of nodes (e.g. both ends of a traced gap) into the part of the stage left of the panel.
  function fitIds(ids) {
    const pts = ids.map(id => S.pos.get(id)).filter(Boolean);
    if (!pts.length) return;
    const st = $('#stage').getBoundingClientRect(), pn = $('#panel'), pr = pn && !pn.hidden && pn.offsetWidth ? pn.getBoundingClientRect() : null;
    // The node panel sits over the right of the stage: fit the path into the part still visible.
    const r = { width: pr && pr.left > st.left ? pr.left - st.left : st.width, height: st.height };
    const x0 = Math.min(...pts.map(p => p.x)) - 60, x1 = Math.max(...pts.map(p => p.x + W)) + 60;
    const y0 = Math.min(...pts.map(p => p.y)) - 80, y1 = Math.max(...pts.map(p => p.y + H)) + 80;
    const k = Math.min(1, r.width / (x1 - x0), r.height / (y1 - y0));
    S.view = { k, x: (r.width - (x1 - x0) * k) / 2 - x0 * k, y: (r.height - (y1 - y0) * k) / 2 - y0 * k };
    apply();
  }
  function centerOn(id, k) {
    const p = S.pos.get(id); if (!p) return;
    const r = $('#stage').getBoundingClientRect();
    if (k) S.view.k = k;
    S.view.x = r.width / 2 - (p.x + W / 2) * S.view.k;
    S.view.y = r.height / 2 - (p.y + H / 2) * S.view.k;
    apply();
  }
  function wirePanZoom() {
    const svg = $('#graph');
    let drag = null, moved = false;
    svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    svg.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, vx: S.view.x, vy: S.view.y }; moved = false; });
    window.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) { moved = true; svg.classList.add('drag'); }
      S.view.x = drag.vx + dx; S.view.y = drag.vy + dy; apply();
    });
    window.addEventListener('pointerup', e => {
      if (!drag) return;
      svg.classList.remove('drag');
      const was = moved; drag = null;
      if (was) return;
      const node = e.target.closest && e.target.closest('.node');
      if (node) select(node.dataset.id); else if (e.target === svg || e.target.classList.contains('lane-bg')) select(null);
    });
    svg.addEventListener('keydown', e => { const node = e.target.closest('.node'); if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(node.dataset.id); } });
    const mid = () => { const r = svg.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };
    $('#zIn').onclick = () => zoomAt(1.25, ...mid());
    $('#zOut').onclick = () => zoomAt(0.8, ...mid());
    $('#zFit').onclick = fit;
    window.addEventListener('resize', () => apply());
  }

  /* ---------- node panel ---------- */
  const nl = id => { const n = S.byId.get(id); return `<a class="nl" data-go="${esc(id)}">${esc(n ? n.name : id)}</a>`; };
  const linkList = (list, cls) => list.length ? `<ul>${list.map(l => `<li><span class="chip ${cls}">${l.kind === 'pre' ? 'pre' : l.kind === 'skill' ? (l.kps && l.kps.length ? 'KP ' + l.kps.map(k => k + 1).join(', ') : 'topic') : l.kp != null ? 'KP ' + (l.kp + 1) : 'support'}${l.w != null ? ' · ' + l.w : ''}</span>${nl(l.id)}</li>`).join('')}</ul>` : '<p class="muted">None</p>';
  function cardHTML(id) {
    const F = window.Foundations && Foundations.BY_ID[id];
    if (!F) return '';
    const fig = F.fig ? F.fig : (window.GeoAnim && F.anims && F.anims.length ? GeoAnim.lessonFigure({ anims: F.anims }) : '');
    return `<div class="card">${fig}<p class="short">${F.short || ''}</p>${F.rule || ''}
      <h4>Worked example</h4><p>${F.example.prompt}</p><ol>${F.example.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      <h4>The classic mistake</h4><p>${F.mistake.wrong}</p><p>${F.mistake.why}</p>
      <p class="muted">Bank: ${F.variants.length} generated question types (${F.variants.map(esc).join(', ')})${F.cue ? ` · step cue <code>${esc(String(F.cue))}</code>` : ''}</p></div>`;
  }
  function learnerHTML(id) {
    const ov = S.overlay; if (!ov) return '';
    const st = ov.states[id], gap = ov.gaps.find(g => g.id === id);
    const bits = [];
    if (st) bits.push(`<dt>State</dt><dd>${esc(st.state)}${st.lv ? ` · level ${st.lv}` : ''}${st.due ? ` · due ${new Date(st.due).toLocaleDateString()}` : ''}${st.shore ? ' · queued to shore up' : ''}</dd>`);
    if (st && st.missing && st.missing.length) bits.push(`<dt>Missing</dt><dd>${st.missing.map(nl).join(', ')}</dd>`);
    if (st && st.strength != null) bits.push(`<dt>Skill strength</dt><dd>${Math.round(st.strength * 100)}% from ${st.evidence} answers (decayed)${st.weak ? ' · <b>weak: steering reviews</b>' : ''}</dd>`);
    if (gap) bits.push(`<dt>Gap evidence</dt><dd>${gap.score} of ${ov.threshold} from ${gap.questions} question${gap.questions === 1 ? '' : 's'} (${gap.kinds.join(', ')})${gap.topics.length ? ` via ${gap.topics.map(nl).join(', ')}` : ''}</dd>`);
    if (ov.trace && ov.trace.path.includes(id)) bits.push(`<dt>Traced</dt><dd>${ov.trace.path.map(nl).join(' → ')} · stage ${esc(ov.trace.stage)}</dd>`);
    return bits.length ? `<h3>${esc(ov.user.name)}</h3><dl>${bits.join('')}</dl>` : '';
  }
  async function select(id) {
    S.sel = id; paint();
    const panel = $('#panel');
    if (!id) { panel.hidden = true; return; }
    panel.hidden = false;
    const n = S.byId.get(id);
    panel.innerHTML = `<button class="btn sm close" type="button" data-close>Close</button><h2>${esc(n.name)}</h2><p class="muted">Loading…</p>`;
    let d;
    try { d = await api('/api/admin/graph/node/' + encodeURIComponent(id)); }
    catch (e) { panel.innerHTML = `<button class="btn sm close" type="button" data-close>Close</button><h2>${esc(n.name)}</h2><p>${esc(e.message)}</p>`; return; }
    if (S.sel !== id) return;
    const b = d.node.bank;
    const courses = d.node.courses.map(c => (S.data.courses.find(x => x.id === c) || { name: c }).name);
    const parts = d.parts.length ? `<div class="parts"><ul>${d.parts.map(p => `<li>${esc(p.id)} <span class="chip">${p.pool}</span>${p.gaps ? p.gaps.map(g => nl(g)).join(', ') : `<span class="why">${esc((p.why || []).join(', '))}</span>`}</li>`).join('')}</ul></div>` : '<p class="muted">None</p>';
    panel.innerHTML = `<button class="btn sm close" type="button" data-close>Close</button>
      <div class="muted" style="font-size:.78rem;letter-spacing:.06em;text-transform:uppercase;font-weight:600">${d.skill ? 'Exam skill · never locks' : d.node.hidden ? 'Key idea · hidden from course lists' : 'Course topic'}</div>
      <h2>${esc(d.node.name)}</h2>
      <dl><dt>Id</dt><dd><code>${esc(d.node.id)}</code></dd><dt>Grade</dt><dd>${esc(d.node.grade || '?')}</dd><dt>Unit</dt><dd>${esc(d.node.hidden ? 'Key ideas (kg)' : d.node.unitName + ' (' + d.node.unit + ')')}</dd>
      <dt>Courses</dt><dd>${courses.length ? courses.map(esc).join(', ') : '<span class="muted">none: reached only by tracing</span>'}</dd>
      <dt>Practice</dt><dd>${d.node.hidden ? `${b.practice} generated types` : `${b.practice} stored questions + generator`}</dd>
      <dt>Past papers</dt><dd>${b.papers.practice} practice (to 2021) · ${b.papers.exam} exam-only (2022+)${d.node.hidden ? ' tagged parts' : ' parts'}</dd></dl>
      ${learnerHTML(id)}
      ${d.skill ? `<p>${esc(d.skill.short)}</p><h3>Exercised by (topic, knowledge points)</h3>${linkList(d.links.supportIn, 'sk')}<h3>Tagged past-paper parts</h3>${parts}` : ''}
      ${d.minimal ? `<h3>Minimal support (Grade 9-11)</h3><p>${d.minimal.minimal.map(nl).join(', ') || '<span class="muted">none</span>'} <span class="muted">· ${d.minimal.lower} lower-grade nodes reached</span></p>` : ''}
      ${d.skills && d.skills.length ? `<h3>Exam skills</h3><p>${d.skills.map(x => nl(x.id)).join(', ')}</p>` : ''}
      <h3>Prerequisites (in)</h3>${linkList(d.links.preIn, 'pre')}
      <h3>Unlocks (out)</h3>${linkList(d.links.preOut, 'pre')}
      <h3>Support from below</h3>${linkList(d.links.supportIn, 'sup')}
      <h3>Supports</h3>${linkList(d.links.supportOut, 'sup')}
      ${d.kps.length ? `<h3>Knowledge points</h3><ol>${d.kps.map(k => `<li>${esc(k.name)}${k.keyPrereq ? ` <span class="muted">key prerequisite</span> ${nl(k.keyPrereq)}` : ''}</li>`).join('')}</ol>` : ''}
      ${d.keyPrereqs.length ? `<h3>Key prerequisites</h3><p>${d.keyPrereqs.map(nl).join(', ')}</p>` : ''}
      ${d.node.hidden ? `<h3>Key idea card</h3>${cardHTML(id)}` : ''}
      <h3>${d.node.hidden ? 'Tagged past-paper parts' : 'Its past-paper parts that lean on a Key idea'}</h3>${parts}`;
    if (window.GeoAnim && GeoAnim.mountAll) GeoAnim.mountAll(panel);
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([panel]).catch(() => {});
  }
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); const id = go.dataset.go; if (!S.pos.has(id)) { S.grades = new Set(LANES.map(l => l[0])); S.unit = ''; syncFilters(); draw(); } select(id); centerOn(id); return; }
    if (e.target.closest('[data-close]')) select(null);
  });

  /* ---------- filters and the learner overlay ---------- */
  function syncFilters() {
    $('#grades').querySelectorAll('input').forEach(i => { i.checked = S.grades.has(i.value); });
    $('#unitSel').value = S.unit;
  }
  function wireFilters() {
    $('#grades').insertAdjacentHTML('beforeend', LANES.map(([k, l]) => `<label><input type="checkbox" value="${k}" checked> ${k === 'beyond' ? 'Beyond' : k}</label>`).join(''));
    $('#grades').addEventListener('change', () => { S.grades = new Set([...$('#grades').querySelectorAll('input:checked')].map(i => i.value)); draw(); });
    $('#unitSel').insertAdjacentHTML('beforeend', S.data.units.map(u => `<option value="${esc(u.id)}">${esc(u.id === 'kg' ? 'Key ideas (hidden)' : u.name)}</option>`).join(''));
    $('#unitSel').onchange = e => { S.unit = e.target.value; S.fitted = false; draw(); };
    const opts = S.data.courses.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    $('#courseSel').insertAdjacentHTML('beforeend', opts);
    $('#overlayCourse').innerHTML = opts;
    $('#overlayCourse').value = S.data.courses.some(c => c.id === 'gr12-caps') ? 'gr12-caps' : (S.data.courses[0] || {}).id;
    $('#courseSel').onchange = e => { S.course = e.target.value; paint(); };
    for (const [id, k] of [['#kPre', 'pre'], ['#kSup', 'sup'], ['#kKp', 'kp'], ['#kSk', 'sk']]) $(id).onchange = e => { S.kinds[k] = e.target.checked; draw(); };
    let ft = 0;
    $('#find').oninput = e => {
      S.find = e.target.value; paint();
      clearTimeout(ft);
      ft = setTimeout(() => { const q = S.find.trim().toLowerCase(); if (!q) return; const hit = S.L.nodes.find(n => n.id.toLowerCase() === q) || S.L.nodes.find(n => n.id.toLowerCase().includes(q) || n.name.toLowerCase().includes(q)); if (hit) centerOn(hit.id, Math.max(S.view.k, 0.8)); }, 250);
    };
    let ut = 0;
    $('#userQ').oninput = e => { clearTimeout(ut); ut = setTimeout(() => findUsers(e.target.value), 250); };
    $('#who').onsubmit = e => e.preventDefault();
    $('#userSel').onchange = loadOverlay;
    $('#overlayCourse').onchange = loadOverlay;
    findUsers('');
  }
  async function findUsers(q) {
    try {
      const r = await api('/api/admin/users?status=active&limit=50&q=' + encodeURIComponent(q || ''));
      const cur = $('#userSel').value;
      $('#userSel').innerHTML = '<option value="">No overlay</option>' + r.items.map(u => `<option value="${u.id}">${esc(u.name || u.email)}</option>`).join('');
      if (r.items.some(u => String(u.id) === cur)) $('#userSel').value = cur;
    } catch (e) { /* the overlay is optional */ }
  }
  async function loadOverlay() {
    const user = $('#userSel').value;
    if (!user) { S.overlay = null; legend(); paint(); if (S.sel) select(S.sel); return; }
    $('#status').textContent = 'Loading the learner…'; $('#status').hidden = false;
    try {
      S.overlay = await api(`/api/admin/graph/learner?user=${encodeURIComponent(user)}&course=${encodeURIComponent($('#overlayCourse').value)}`);
      $('#status').textContent = overlayNote(); 
    } catch (e) { S.overlay = null; $('#status').textContent = e.message; }
    legend(); paint();
    if (S.overlay && S.overlay.trace) { const path = S.overlay.trace.path; await select(path[path.length - 1]); fitIds(path); }
    else if (S.sel) select(S.sel);
  }
  function overlayNote() {
    const ov = S.overlay; if (!ov) return '';
    const c = {}; for (const s of Object.values(ov.states)) c[s.state] = (c[s.state] || 0) + 1;
    const t = ov.trace ? ` · tracing ${ov.trace.path.map(id => (S.byId.get(id) || { name: id }).name).join(' → ')} (${ov.trace.stage})` : '';
    return `${ov.user.name} in ${ov.course.name}: ${c.mastered || 0} mastered, ${c.due || 0} due, ${c.repair || 0} in repair, ${c.progress || 0} in progress, ${c.locked || 0} locked · ${ov.gaps.length} with gap evidence${t}`;
  }
  function legend() {
    const line = (cls, label, marker) => `<svg viewBox="0 0 34 12"><path class="edge ${cls}" d="M1,6 L30,6" marker-end="url(#${marker})"/></svg><span>${label}</span>`;
    const sw = (style, label) => `<span class="sw" style="${style}"></span><span>${label}</span>`;
    let h = line('pre', 'pre: locks the topic', 'ah-pre') + line('sup', 'support: gap tracing only', 'ah-sup') + line('sup kp', 'support for one knowledge point', 'ah-sup')
      + sw('border:1.5px dashed var(--kidea)', '◆ Key idea, hidden from course lists');
    if (S.overlay) h += sw('background:var(--good-soft);border-color:var(--good)', 'mastered') + sw('background:var(--mark-soft);border-color:var(--mark)', 'due')
      + sw('background:var(--bad-soft);border-color:var(--bad)', 'in repair') + sw('background:var(--grid)', 'locked')
      + line('trace', 'active traced gap', 'ah-trace') + `<span class="sw" style="background:var(--trace)"></span><span>gap evidence / threshold</span>`;
    $('#legend').innerHTML = h;
  }

  async function start() {
    const stage = $('#stage');
    const svg = document.createElementNS(NS, 'svg'); svg.id = 'graph'; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Engine graph');
    stage.prepend(svg);
    try { S.data = await api('/api/admin/graph'); }
    catch (e) {
      $('#status').innerHTML = e.status === 401 || e.status === 403 ? `Admin access required. <a href="${bp('/admin.html')}">Sign in on the admin page</a>.` : esc(e.message);
      return;
    }
    S.byId = new Map(S.data.nodes.map(n => [n.id, n]));
    $('#status').hidden = true;
    wireFilters(); wirePanZoom(); draw(); legend();
    const want = new URLSearchParams(location.search).get('node');
    if (want && S.byId.has(want)) { select(want); centerOn(want, 0.9); }
  }
  start();
})();
