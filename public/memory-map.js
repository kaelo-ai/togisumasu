/* ===== memory-map: memory fill, visible implicit-review refills and goal paths (TOG-39) =====
   Shared by the browser and node tests. No DOM.

   - recall(): an estimate of how likely the learner is to recall a mastered topic now, from
     the FSRS power forgetting curve R(t) = (1 + F*t/S)^C with R = 0.9 when t = S (Ye et al.,
     2022; power-law forgetting, Wixted & Ebbesen, 1991). S is the topic's current eased
     interval, and t is read off its due date, so FIRe credit that pushes a due date back
     (Mastery.applyFire) raises recall too. That is the "refill" a learner sees.
   - fill(): recall mapped onto a node's fill level (empty at MEMORY.fillFloor, full at 1).
   - refills(): which topics' fill rose between two progress documents.
   - goalPath(): the minimum prerequisite chain still to do before a target topic.
   Design note: docs/research/knowledge-map-design.md
*/
'use strict';
(function (root) {
const M = root.Mastery || (typeof require === 'function' ? require('./mastery.js') : null);

const MEMORY = {
  F: 19 / 81,
  C: -0.5,
  // Recall at or below this shows an empty node; 1 shows full. At the due date (R = 0.9) a
  // node is half full, so "half empty = time to review" and the drain is easy to see.
  fillFloor: 0.8,
  minFill: 0.04,
  repairFill: 0.1,
  // Smallest fill rise worth showing as a refill.
  minRefill: 0.02,
  // Minutes per remaining topic on a goal path. Same numbers as Pace.XP (1 XP is about one
  // focused minute), so the path estimate and the finish date agree.
  minutes: { new: 11, learning: 11, repair: 6 },
};

function recall(raw, now) {
  const s = M.asSkill(raw);
  if (s.lv <= 0 || s.fix) return null;
  const S = M.intervalMs(s.lv, s.ease);
  const t = Math.max(0, S - ((s.due || 0) - now));
  return Math.pow(1 + MEMORY.F * t / S, MEMORY.C);
}

function fill(raw, now) {
  const s = M.asSkill(raw);
  if (s.fix) return MEMORY.repairFill;
  if (s.lv <= 0) return 0;
  const f = (recall(s, now) - MEMORY.fillFloor) / (1 - MEMORY.fillFloor);
  return Math.max(MEMORY.minFill, Math.min(1, f));
}

// What a learner reads next to the fill: recall as a percentage, and days to the next review.
function memoryOf(raw, now) {
  const s = M.asSkill(raw);
  const r = recall(s, now);
  return { fill: fill(s, now), recall: r, pct: r == null ? null : Math.round(r * 100), due: s.lv > 0 && !s.fix && s.due <= now, days: s.lv > 0 ? Math.max(0, Math.ceil((s.due - now) / M.DAY)) : null };
}

// Topics whose fill rose between `before` and `after` (e.g. a direct review plus the FIRe credit
// it sent down to prerequisites). ids: the topics to compare.
function refills(before, after, ids, now) {
  const out = [];
  const seen = new Set();
  for (const id of ids || []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const a = M.asSkill(before && before.skills && before.skills[id]);
    if (a.lv <= 0 || a.fix) continue;
    const from = fill(a, now), to = fill(after && after.skills && after.skills[id], now);
    if (to - from >= MEMORY.minRefill) out.push({ id, from, to });
  }
  return out;
}

// Keep the earliest "from" and the latest "to" per topic across several answers.
function mergeRefills(acc, list) {
  const next = { ...(acc || {}) };
  for (const r of list || []) next[r.id] = next[r.id] ? { id: r.id, from: next[r.id].from, to: r.to } : { ...r };
  return next;
}

/* ---------- goal paths ---------- */
// Every topic the target builds on (directly or not), plus the target, in an order where each
// topic comes after everything it builds on (depth first, then catalogue order).
function chain(catalog, targetId) {
  const cat = M.indexCatalog(catalog);
  const byId = cat.byId;
  if (!byId[targetId]) return [];
  const need = new Set([targetId]);
  const walk = id => { for (const p of (byId[id] && byId[id].pre) || []) if (byId[p] && !need.has(p)) { need.add(p); walk(p); } };
  walk(targetId);
  const depth = {};
  const d = id => depth[id] != null ? depth[id] : (depth[id] = 0, depth[id] = 1 + Math.max(-1, ...((byId[id].pre || []).filter(p => byId[p]).map(d))));
  const order = new Map(cat.list.map((t, i) => [t.id, i]));
  return [...need].sort((a, b) => d(a) - d(b) || order.get(a) - order.get(b));
}

function goalPath(progress, catalog, targetId, now, courseId) {
  const ids = chain(catalog, targetId);
  if (!ids.length) return null;
  const t = now == null ? Date.now() : now;
  const p = progress || M.emptyProgress();
  const todo = [], done = [], refresh = [];
  for (const id of ids) {
    const s = M.skillOf(p, id);
    if (s.fix) todo.push({ id, kind: 'repair' });
    else if (s.lv > 0) { done.push(id); if (s.due <= t) refresh.push(id); }
    else todo.push({ id, kind: s.a > 0 ? 'learning' : 'new' });
  }
  const minutes = todo.reduce((n, x) => n + MEMORY.minutes[x.kind], 0);
  const open = x => x.kind === 'repair' || M.isOpenForNew(p, x.id, catalog, t, courseId);
  const next = todo.find(open);
  return { target: targetId, ids, todo, done, refresh, total: ids.length, minutes, next: next ? next.id : null, complete: !todo.length };
}

// Topics on the way to the goal (the goal plus everything it builds on), for biasing "Up next".
function goalScope(catalog, targetId) { return new Set(chain(catalog, targetId)); }

function goalOf(progress, courseId) {
  const g = progress && progress.goals;
  return (g && typeof g === 'object' && typeof g[courseId] === 'string') ? g[courseId] : null;
}

function setGoalTopic(progress, courseId, id) {
  const goals = { ...((progress && progress.goals) || {}) };
  if (id) goals[courseId] = String(id); else delete goals[courseId];
  const next = { ...(progress || M.emptyProgress()), goals };
  if (!Object.keys(goals).length) delete next.goals;
  return next;
}

function minutesText(m) {
  const n = Math.max(0, Math.round(m));
  if (n < 60) return `about ${n} min`;
  const h = Math.floor(n / 60), r = Math.round((n % 60) / 5) * 5;
  return r ? `about ${h} h ${r} min` : `about ${h} h`;
}

const MemoryMap = { MEMORY, recall, fill, memoryOf, refills, mergeRefills, chain, goalPath, goalScope, goalOf, setGoalTopic, minutesText };
if (typeof module !== 'undefined' && module.exports) module.exports = MemoryMap;
root.MemoryMap = MemoryMap;
})(typeof window !== 'undefined' ? window : globalThis);
