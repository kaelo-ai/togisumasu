// Context for the AI tutor ("Explain my mistake"): which course and topic the question
// belongs to, what the topic teaches, how this learner is doing on it, and up to three
// earlier topics in the prerequisite graph that this one builds on.
//
// The graph walk is a breadth-first search back through prerequisites, nearest first.
// It stops after MAX_VISIT nodes or MAX_DEPTH hops, so a large graph costs the same as
// a small one. Progress comes from the server's own progress row, never from the
// browser, and nothing personal (name, email, id) goes into the context.
'use strict';

const MAX_PREREQS = 3;
const MAX_DEPTH = 4;
const MAX_VISIT = 60;
const RECENT_WINDOW = 6; // matches Mastery.RATE.window
const WEAK_ACCURACY = 0.5; // matches Mastery.RATE.minAccuracy

// NSC: statistics, analytical geometry, trigonometry and Euclidean geometry are Paper 2.
const CAPS_PAPER = { c1: 1, c2: 1, c3: 1, c4: 1, c5: 1, c6: 1, c7: 2, c8: 2, c9: 2, c10: 2 };

const clip = (s, n) => {
  const t = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

function jsonArray(v) {
  if (Array.isArray(v)) return v;
  try { const out = JSON.parse(v); return Array.isArray(out) ? out : []; } catch { return []; }
}

// A learner's standing on one topic, from the stored skill record.
function standing(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const rec = (Array.isArray(s.rec) ? s.rec : []).slice(-RECENT_WINDOW);
  const right = rec.filter(Boolean).length;
  const lv = Number(s.lv) || 0;
  let state;
  if (s.fix) state = 'needs repair';
  else if (lv > 0 && rec.length >= RECENT_WINDOW && right / rec.length < WEAK_ACCURACY) state = 'shaky';
  else if (lv > 0) state = 'mastered';
  else if ((Number(s.a) || 0) > 0 || rec.length) state = 'learning';
  else state = 'not started';
  return {
    state,
    level: lv,
    weak: state !== 'mastered',
    recentAnswered: rec.length,
    recentWrong: rec.length - right,
    streak: Number(s.s) || 0,
    kp: Number(s.kp) || 0,
  };
}

/*
 * graph: { topic(id) -> { id, name, unit, unitName, pre: [ids], kps: [names], keyPrereqs: [ids] } | null }
 *   pre must already be projected onto the course (edges leaving the course dropped).
 * Returns the nearest prerequisites (at most `limit`), preferring mastered ones but
 * keeping the nearest weak one, because a weak prerequisite is the likeliest cause
 * of the error.
 */
function walkPrereqs(graph, topicId, skills, opts = {}) {
  const limit = Math.max(0, Math.min(opts.limit == null ? MAX_PREREQS : opts.limit, MAX_PREREQS));
  const maxVisit = opts.maxVisit || MAX_VISIT;
  const maxDepth = opts.maxDepth || MAX_DEPTH;
  const start = graph.topic(topicId);
  if (!start || !limit) return { prereqs: [], visited: start ? 1 : 0 };
  const key = new Set(start.keyPrereqs || []);
  const seen = new Set([topicId]);
  const found = [];
  const nodes = new Map([[topicId, start]]); // each node is read from the graph once
  let frontier = [topicId];
  for (let depth = 1; depth <= maxDepth && frontier.length && seen.size < maxVisit; depth++) {
    const next = [];
    for (const id of frontier) {
      const node = nodes.get(id);
      for (const p of (node && node.pre) || []) {
        if (seen.has(p) || seen.size >= maxVisit) continue;
        seen.add(p);
        const t = graph.topic(p);
        if (!t) continue;
        nodes.set(p, t);
        found.push({ id: p, name: t.name, kps: t.kps || [], hops: depth, key: key.has(p), ...standing(skills[p]) });
        next.push(p);
      }
    }
    frontier = next;
  }
  // Nearest first; at the same distance, the lesson's key prerequisite first.
  const order = (a, b) => a.hops - b.hops || (b.key - a.key);
  const weak = found.filter(n => n.weak && n.state !== 'not started').sort(order);
  const unstarted = found.filter(n => n.state === 'not started').sort(order);
  const strong = found.filter(n => !n.weak).sort(order);
  const pick = [];
  const firstWeak = weak[0] || unstarted[0];
  if (firstWeak && firstWeak.hops <= 2) pick.push(firstWeak);
  for (const n of strong) { if (pick.length >= limit) break; pick.push(n); }
  for (const n of [...weak, ...unstarted]) { if (pick.length >= limit) break; if (!pick.includes(n)) pick.push(n); }
  pick.sort(order);
  return { prereqs: pick.slice(0, limit), visited: seen.size };
}

const MAX_MISCONCEPTIONS = 3;
const MISCONCEPTION_CHARS = 170;

function buildTutorContext({ graph, course, topicId, skills, limit, misconceptions }) {
  const sk = skills && typeof skills === 'object' ? skills : {};
  const topic = topicId && graph ? graph.topic(topicId) : null;
  const ctx = { course: null, topic: null, learner: null, prereqs: [], visited: 0, misconceptions: [] };
  // Examiner-reported errors for the question's skills: bounded and deduplicated here
  // whatever the caller passes, so the prompt stays a fixed size.
  const seenErr = new Set();
  for (const m of Array.isArray(misconceptions) ? misconceptions : []) {
    if (ctx.misconceptions.length >= MAX_MISCONCEPTIONS) break;
    const text = clip(m && m.text, MISCONCEPTION_CHARS);
    const key = text.toLowerCase().replace(/[^a-z]/g, '').slice(0, 60);
    if (!text || seenErr.has(key)) continue;
    seenErr.add(key);
    ctx.misconceptions.push({ text, year: Number(m.year) || null });
  }
  if (course) {
    const caps = /caps/i.test(course.id || '');
    ctx.course = {
      id: course.id,
      name: clip(course.name, 80),
      caps,
      paper: caps && topic ? (CAPS_PAPER[topic.unit] || null) : null,
    };
  }
  if (!topic) return ctx;
  const me = standing(sk[topicId]);
  const kps = (topic.kps || []).map(k => clip(k, 90)).filter(Boolean).slice(0, 5);
  ctx.topic = {
    id: topic.id,
    name: clip(topic.name, 100),
    unit: clip(topic.unitName || '', 80),
    kps,
    step: !me.weak || !kps.length ? '' : (kps[Math.min(me.kp, kps.length - 1)] || ''),
  };
  ctx.learner = me;
  const walked = walkPrereqs(graph, topicId, sk, { limit });
  ctx.prereqs = walked.prereqs.map(n => ({
    name: clip(n.name, 90), hops: n.hops, key: n.key, state: n.state,
    kps: n.kps.map(k => clip(k, 70)).slice(0, 2),
  }));
  ctx.visited = walked.visited;
  return ctx;
}

// The graph as the CAPS or algebra course sees it, read lazily one node at a time so the
// walk's MAX_VISIT cap also caps the database work.
function dbGraph(db, courseId) {
  const course = courseId ? db.prepare("SELECT id, name FROM courses WHERE id = ? AND status = 'active'").get(String(courseId)) : null;
  const projectAll = !course || course.id === 'algebra';
  const topicQ = db.prepare("SELECT id, name, pre, unit_id FROM topics WHERE id = ? AND status = 'active'");
  const memberQ = db.prepare(`SELECT ct.unit_id AS unit, cu.name AS unit_name FROM course_topics ct
    LEFT JOIN course_units cu ON cu.course_id = ct.course_id AND cu.unit_id = ct.unit_id
    WHERE ct.course_id = ? AND ct.topic_id = ?`);
  const unitQ = db.prepare('SELECT name FROM units WHERE id = ?');
  const tableExists = name => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
  const kpQ = tableExists('lesson_kps') ? db.prepare('SELECT name FROM lesson_kps WHERE topic_id = ? ORDER BY position, id') : null;
  const kp2Q = tableExists('knowledge_points') ? db.prepare('SELECT name FROM knowledge_points WHERE topic_id = ? ORDER BY position, id') : null;
  const keyQ = tableExists('topic_key_prereqs') ? db.prepare("SELECT prereq_id FROM topic_key_prereqs WHERE topic_id = ? AND kp_id = ''") : null;
  const kpKeyQ = kpQ ? db.prepare('SELECT DISTINCT key_prereq FROM lesson_kps WHERE topic_id = ? AND key_prereq IS NOT NULL') : null;
  const cache = new Map();
  const member = id => (course ? memberQ.get(course.id, id) : null);
  function topic(id) {
    id = String(id || '');
    if (cache.has(id)) return cache.get(id);
    let out = null;
    const row = topicQ.get(id);
    const m = row && member(id);
    if (row && (projectAll || m)) {
      const pre = jsonArray(row.pre).map(String).filter(p => projectAll || member(p));
      let kps = kpQ ? kpQ.all(id).map(r => r.name) : [];
      if (!kps.length && kp2Q) kps = kp2Q.all(id).map(r => r.name);
      const keys = new Set([...(keyQ ? keyQ.all(id).map(r => r.prereq_id) : []), ...(kpKeyQ ? kpKeyQ.all(id).map(r => r.key_prereq) : [])]);
      out = {
        id: row.id, name: row.name, pre,
        unit: (m && m.unit) || row.unit_id,
        unitName: (m && m.unit_name) || (unitQ.get(row.unit_id) || {}).name || '',
        kps: kps.slice(0, 6), keyPrereqs: [...keys].filter(Boolean),
      };
    }
    cache.set(id, out);
    return out;
  }
  return { course, topic };
}

module.exports = { buildTutorContext, walkPrereqs, standing, dbGraph, MAX_PREREQS, MAX_DEPTH, MAX_VISIT, MAX_MISCONCEPTIONS, MISCONCEPTION_CHARS };
