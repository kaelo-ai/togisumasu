// Minimal-support audit of the one knowledge graph (TOG-54).
// Idea: "minimisation of hypotheses" (Lobo-Santos & Borrego-Díaz 2025, Modelling 6(3) 53): for each
// Grade 12 result, find the smallest set of earlier results it rests on. Here a result is a Grade 12
// topic (or one of its knowledge points) and the earlier results are Grade 9-11 nodes, including the
// hidden g9-* Key ideas. We walk down both link kinds (pre locks, support never locks), collect every
// lower-grade node reached, then keep only the FRONTIER: the lower-grade nodes that no other
// reached lower-grade node already depends on. Everything else in the closure is implied by them.
// Read only, offline. No model calls. Docs: docs/research/minimal-support-report.md.
'use strict';
const GraphLinks = require('./public/graph-links.js');

// '12', '11–12', '9→10', '8–10', 'beyond' -> {min, max} or null.
function gradeSpan(g) {
  const nums = String(g || '').match(/\d+/g);
  if (!nums) return null;
  const n = nums.map(Number);
  return { min: Math.min(...n), max: Math.max(...n) };
}
// Decision J2 (Kaelo, 11 Dec 2026): these 8 prerequisite links are implied through another prerequisite but
// are KEPT. In a course view that drops the middle topic, the direct link is the one that locks, so removing
// them could open topics early. The audit reports them as accepted; any other redundant pre link is a warning.
const ACCEPTED_REDUNDANT_PRE = [
  ['transform', 'func-eval'], ['transform', 'lines'], ['sum-diff', 'special-angles'], ['double-angle', 'right-tri'],
  ['finance-n', 'annuity-fv'], ['tangent-calc', 'lines'], ['tangents-circle', 'lines'], ['trig-2d', 'right-tri'],
];
const isGrade12 = g => { const s = gradeSpan(g); return !!s && s.max === 12; };
const isLower = g => { const s = gradeSpan(g); return !!s && s.max < 12; };

// input: { nodes: [{id, grade, hidden, name}], rawPre: {id: [ids]}, support: [{from,to,w,kp}],
//          kps: {topicId: [{position, name, keyPrereq}]}, tags: {part: [nodeIds]}, partTopics: {part: [topicIds]} }
function audit(input) {
  const nodes = input.nodes;
  const byId = new Map(nodes.map(n => [n.id, n]));
  const hard = [], warn = [], info = [];
  // Dependency lists: node -> nodes it leans on (pre + support), with the kind.
  const deps = new Map(nodes.map(n => [n.id, []]));
  for (const [id, pres] of Object.entries(input.rawPre || {})) {
    for (const p of pres) {
      if (!byId.has(p)) { hard.push({ kind: 'dangling', what: `pre of ${id} names unknown node ${p}` }); continue; }
      if (!byId.has(id)) continue;
      deps.get(id).push({ id: p, kind: 'pre' });
    }
  }
  for (const s of input.support || []) {
    if (!byId.has(s.from) || !byId.has(s.to)) { hard.push({ kind: 'dangling', what: `support ${s.from} -> ${s.to} names an unknown node` }); continue; }
    if (s.kp == null && !deps.get(s.from).some(d => d.id === s.to)) deps.get(s.from).push({ id: s.to, kind: 'support', w: s.w });
  }
  for (const [tid, list] of Object.entries(input.kps || {})) {
    if (!byId.has(tid)) { hard.push({ kind: 'dangling', what: `knowledge points listed for unknown topic ${tid}` }); continue; }
    for (const k of list) if (k.keyPrereq && !byId.has(k.keyPrereq)) hard.push({ kind: 'dangling', what: `${tid} KP ${k.position + 1} key prerequisite ${k.keyPrereq} is unknown` });
  }
  for (const [part, ids] of Object.entries(input.tags || {})) for (const id of ids) if (!byId.has(id)) hard.push({ kind: 'dangling', what: `past-paper tag ${part} names unknown node ${id}` });

  // Cycles (pre + support together): iterative DFS with colours.
  const colour = new Map();
  const cycles = [];
  const visit = (start) => {
    const stack = [[start, 0]]; const path = [];
    while (stack.length) {
      const top = stack[stack.length - 1]; const [id, i] = top;
      if (i === 0) { colour.set(id, 1); path.push(id); }
      const ds = deps.get(id) || [];
      if (i < ds.length) {
        top[1]++;
        const nx = ds[i].id; const c = colour.get(nx) || 0;
        if (c === 1) cycles.push(path.slice(path.indexOf(nx)).concat(nx));
        else if (c === 0) stack.push([nx, 0]);
      } else { colour.set(id, 2); path.pop(); stack.pop(); }
    }
  };
  for (const n of nodes) if (!colour.get(n.id)) visit(n.id);
  for (const c of cycles) hard.push({ kind: 'cycle', what: c.join(' -> ') });

  const closureMemo = new Map();
  const closure = (id) => {
    if (closureMemo.has(id)) return closureMemo.get(id);
    const out = new Set(); const todo = [id];
    while (todo.length) { const x = todo.pop(); for (const d of deps.get(x) || []) if (!out.has(d.id)) { out.add(d.id); todo.push(d.id); } }
    out.delete(id); closureMemo.set(id, out); return out;
  };
  const lowerOf = (set) => [...set].filter(x => byId.has(x) && isLower(byId.get(x).grade));
  const frontier = (lower) => { const L = new Set(lower); return lower.filter(x => ![...L].some(y => y !== x && closure(y).has(x))).sort(); };
  const fromStarts = (starts) => { const all = new Set(); for (const s of starts) { if (byId.has(s)) { all.add(s); for (const x of closure(s)) all.add(x); } } return all; };

  // Grade-order: a node leaning on something first taught in a later grade.
  for (const n of nodes) {
    const a = gradeSpan(n.grade); if (!a) continue;
    for (const d of deps.get(n.id)) { const b = gradeSpan((byId.get(d.id) || {}).grade); if (b && b.min > a.max) warn.push({ kind: 'grade-order', what: `${n.id} (${n.grade}) leans on ${d.id} (${byId.get(d.id).grade}) via ${d.kind}` }); }
  }
  // Redundant edges: X -> Y where Y is also reachable from another direct dependency of X. A prerequisite
  // link is judged on prerequisite links only (that is what locks); a support link on both kinds.
  const preMemo = new Map();
  const closurePre = (id) => {
    if (preMemo.has(id)) return preMemo.get(id);
    const out = new Set(); const todo = [id];
    while (todo.length) { const x = todo.pop(); for (const d of deps.get(x) || []) if (d.kind === 'pre' && !out.has(d.id)) { out.add(d.id); todo.push(d.id); } }
    preMemo.set(id, out); return out;
  };
  const accepted = new Set(ACCEPTED_REDUNDANT_PRE.map(([a, b]) => a + '>' + b));
  const redundant = [];
  for (const n of nodes) for (const d of deps.get(n.id)) {
    const via = d.kind === 'pre'
      ? deps.get(n.id).find(o => o.kind === 'pre' && o.id !== d.id && closurePre(o.id).has(d.id))
      : deps.get(n.id).find(o => o.id !== d.id && closure(o.id).has(d.id));
    if (via) redundant.push({ from: n.id, to: d.id, kind: d.kind, via: via.id, accepted: d.kind === 'pre' && accepted.has(n.id + '>' + d.id) });
  }
  for (const r of redundant) if (r.kind === 'pre' && !r.accepted) warn.push({ kind: 'redundant-pre', what: `${r.from} -> ${r.to} is implied via ${r.via} and is not on the accepted list` });
  // Per Grade 12 topic.
  const g12 = nodes.filter(n => isGrade12(n.grade) && !n.hidden).sort((a, b) => a.id.localeCompare(b.id));
  const topics = g12.map(n => {
    const cl = closure(n.id); const lower = lowerOf(cl);
    return { id: n.id, name: n.name, grade: n.grade, closure: cl.size, lower: lower.length, minimal: frontier(lower) };
  });
  for (const t of topics) if (!t.lower) warn.push({ kind: 'no-lower-support', what: `${t.id} reaches no Grade 9-11 node` });
  // Per knowledge point of a Grade 12 topic: the KP's own edges (key prerequisite + KP-level support tags).
  const kpRows = [];
  for (const n of g12) {
    for (const k of (input.kps || {})[n.id] || []) {
      const starts = [];
      if (k.keyPrereq) starts.push(k.keyPrereq);
      for (const s of input.support || []) if (s.from === n.id && s.kp === k.position) starts.push(s.to);
      if (!starts.length) continue;
      const lower = lowerOf(fromStarts(starts));
      kpRows.push({ topic: n.id, kp: k.position, name: k.name, starts: [...new Set(starts)].sort(), minimal: frontier(lower) });
    }
  }
  // Orphans: lower-grade nodes no Grade 12 topic reaches.
  const reached = new Set(); for (const n of g12) for (const x of closure(n.id)) reached.add(x);
  const orphans = nodes.filter(n => isLower(n.grade) && !reached.has(n.id)).map(n => n.id).sort();
  for (const id of orphans) warn.push({ kind: 'orphan', what: `${id} (${byId.get(id).grade}) is reached by no Grade 12 topic` });
  // Past-paper tags: is each tagged Key idea below the part's topics at all, and is it on their frontier?
  const tagRows = { parts: 0, tags: 0, onFrontier: 0, deeper: 0, outside: [], noTopics: 0 };
  for (const [part, ids] of Object.entries(input.tags || {})) {
    tagRows.parts++;
    const tops = ((input.partTopics || {})[part] || []).filter(x => byId.has(x));
    if (!tops.length) { tagRows.noTopics++; tagRows.tags += ids.length; continue; }
    const all = fromStarts(tops); const front = new Set(frontier(lowerOf(all)));
    for (const id of ids) {
      tagRows.tags++;
      if (front.has(id)) tagRows.onFrontier++;
      else if (all.has(id)) tagRows.deeper++;
      else tagRows.outside.push({ part, node: id, topics: tops });
    }
  }
  for (const o of tagRows.outside) warn.push({ kind: 'tag-outside', what: `${o.part} is tagged ${o.node}, which none of its topics (${o.topics.join(', ')}) reaches` });
  info.push({ kind: 'redundant', count: redundant.length });
  return { hard, warn, info, cycles, redundant, topics, kpRows, orphans, tags: tagRows, counts: { nodes: nodes.length, g12: g12.length, lower: nodes.filter(n => isLower(n.grade)).length, edges: [...deps.values()].reduce((a, l) => a + l.length, 0) } };
}

// Gather the inputs from a seeded database (catalog + mastery-data) and the committed data files.
function inputsFromDb(db) {
  const fs = require('node:fs'); const path = require('node:path');
  const rows = db.prepare(`SELECT t.id, t.name, t.pre, t.grade, t.unit_id FROM topics t WHERE t.status = 'active'`).all();
  const rawPre = {}; for (const r of rows) { try { rawPre[r.id] = JSON.parse(r.pre || '[]'); } catch { rawPre[r.id] = []; } }
  const nodes = rows.map(r => ({ id: r.id, name: r.name, grade: r.grade || GraphLinks.GRADE[r.id] || null, hidden: r.unit_id === 'kg' }));
  const kps = {};
  for (const k of db.prepare('SELECT topic_id, position, name, key_prereq FROM lesson_kps ORDER BY topic_id, position').all()) (kps[k.topic_id] = kps[k.topic_id] || []).push({ position: k.position, name: k.name, keyPrereq: k.key_prereq || null });
  for (const h of GraphLinks.HIDDEN) rawPre[h.id] = h.pre.slice();
  const tags = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'nsc', 'taxonomy', 'prereq-tags.json'), 'utf8')).tags;
  const cov = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'nsc', 'taxonomy', 'exam-coverage.json'), 'utf8'));
  const partTopics = {};
  for (const [leaf, type] of Object.entries(cov.leaves || {})) partTopics[leaf] = [...new Set([].concat(type).flatMap(t => (cov.types[t] || {}).covers || []))];
  // Parts with no audited type fall back to their skill-tag topics.
  try {
    for (const r of db.prepare(`SELECT ns.node_id AS id, bsm.topic_id AS topic FROM nsc_node_skills ns JOIN bank_skill_map bsm ON bsm.bank_code = ns.bank_code`).all()) {
      if (cov.leaves[r.id]) continue; (partTopics[r.id] = partTopics[r.id] || []).includes(r.topic) || partTopics[r.id].push(r.topic);
    }
  } catch { /* no papers seeded */ }
  return { nodes, rawPre, support: GraphLinks.SUPPORT, kps, tags, partTopics };
}

function report(r) {
  const L = [];
  const list = a => a.length ? a.join(', ') : '—';
  L.push('# Minimal-support audit of the knowledge graph');
  L.push('');
  L.push('*Generated by `npm run audit:graph` (scripts/audit-minimal-support.js, TOG-54). Do not edit by hand: re-run the script. Method: [graph-audit-gr10-12.md](graph-audit-gr10-12.md) section 5g and [skills-layer.md](skills-layer.md) section 2. Idea from Lobo-Santos & Borrego-Díaz (2025), "minimisation of hypotheses".*');
  L.push('');
  L.push('For every Grade 12 topic the script walks down both kinds of link (prerequisite and support), collects every Grade 9-11 node it reaches, and keeps the **minimal support**: the reached lower-grade nodes that no other reached lower-grade node already depends on.');
  L.push('');
  L.push('## Summary');
  L.push('');
  L.push(`| Check | Result |`);
  L.push(`| --- | --- |`);
  L.push(`| Nodes / links walked | ${r.counts.nodes} nodes, ${r.counts.edges} topic-level links |`);
  L.push(`| Grade 12 topics / lower-grade nodes | ${r.counts.g12} / ${r.counts.lower} |`);
  L.push(`| Cycles (hard error) | ${r.cycles.length} |`);
  L.push(`| Dangling ids (hard error) | ${r.hard.filter(h => h.kind === 'dangling').length} |`);
  L.push(`| Grade 12 topics with no lower-grade support | ${r.warn.filter(w => w.kind === 'no-lower-support').length} |`);
  L.push(`| Lower-grade nodes no Grade 12 topic reaches | ${r.orphans.length} |`);
  L.push(`| Grade-order violations | ${r.warn.filter(w => w.kind === 'grade-order').length} |`);
  L.push(`| Redundant (transitively implied) links | ${r.redundant.length}: ${r.redundant.filter(x => x.kind === 'pre').length} pre (${r.redundant.filter(x => x.accepted).length} accepted under decision J2, ${r.redundant.filter(x => x.kind === 'pre' && !x.accepted).length} new), ${r.redundant.filter(x => x.kind === 'support').length} support (intended: weights carry gap evidence) |`);
  L.push(`| Past-paper tags | ${r.tags.tags} on ${r.tags.parts} parts: ${r.tags.onFrontier} on the minimal support, ${r.tags.deeper} deeper in the closure, ${r.tags.outside.length} outside it, ${r.tags.noTopics} parts with no topic |`);
  L.push('');
  const sect = (title, items) => { L.push(`## ${title}`); L.push(''); if (!items.length) L.push('None.'); else for (const i of items) L.push(`- ${i}`); L.push(''); };
  sect('Hard errors', r.hard.map(h => `**${h.kind}**: ${h.what}`));
  sect('Grade 12 topics with no lower-grade support', r.warn.filter(w => w.kind === 'no-lower-support').map(w => w.what));
  sect('Lower-grade nodes no Grade 12 topic reaches', r.warn.filter(w => w.kind === 'orphan').map(w => w.what));
  sect('Grade-order violations', r.warn.filter(w => w.kind === 'grade-order').map(w => w.what));
  sect('Past-paper tags outside their topics\' closure', r.tags.outside.map(o => `${o.part}: ${o.node} (topics ${o.topics.join(', ')})`));
  sect('Redundant prerequisite links (judged on prerequisite links only)', r.redundant.filter(x => x.kind === 'pre').map(x => `${x.from} -> ${x.to} (also via ${x.via})${x.accepted ? ' · accepted, decision J2 (11 Dec 2026)' : ' · NEW, not accepted'}`));
  sect('Redundant support links (intended)', r.redundant.filter(x => x.kind === 'support').map(x => `${x.from} -> ${x.to} (also via ${x.via})`));
  L.push('## Minimal support per Grade 12 topic');
  L.push('');
  L.push('| Topic | Grade | Closure | Lower-grade reached | Minimal support |');
  L.push('| --- | --- | --- | --- | --- |');
  for (const t of r.topics) L.push(`| ${t.id} | ${t.grade} | ${t.closure} | ${t.lower} | ${list(t.minimal)} |`);
  L.push('');
  L.push('## Minimal support per knowledge point (where the KP has its own edges)');
  L.push('');
  L.push('A KP\'s own edges are its key prerequisite and any KP-level support tag. KPs without either inherit their topic\'s row.');
  L.push('');
  L.push('| Topic | KP | Own edges | Minimal support |');
  L.push('| --- | --- | --- | --- |');
  for (const k of r.kpRows) L.push(`| ${k.topic} | ${k.kp + 1} | ${list(k.starts)} | ${list(k.minimal)} |`);
  L.push('');
  return L.join('\n');
}

module.exports = { ACCEPTED_REDUNDANT_PRE, audit, inputsFromDb, report, gradeSpan, isGrade12, isLower };
