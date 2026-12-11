// The whole engine as one graph, for admins (TOG-53): every topic from Grade 9 to 12, the hidden
// Key-idea nodes, prerequisite ("pre", locks) and support (never locks; gap tracing) links, and
// per node its knowledge points, question banks, past-paper tags and, for one learner, their state.
// Read only. Links are given prerequisite -> dependant, the way the arrows point.
'use strict';
const catalog = require('./catalog.js');
const masteryData = require('./mastery-data.js');
const Mastery = require('./public/mastery.js');
const Foundations = require('./public/foundations.js');
const GraphLinks = require('./public/graph-links.js');
const prereqTags = require('./prereq-tags.js');
const nsc = require('./nsc.js');

const KEY_UNIT = 'kg';
const jsonArray = raw => { try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch (err) { return []; } };
const examYear = id => { const y = Number(String(id).slice(0, 4)); return Number.isInteger(y) ? y : null; };
const poolOf = id => { const y = examYear(id); return y == null ? 'practice' : nsc.poolForYear(y); };

function topicRows(db) {
  return db.prepare(`
    SELECT t.id, t.unit_id, t.name, t.pre, t.grade, t.source, t.position, t.status, u.name AS unit_name, u.position AS unit_pos
    FROM topics t JOIN units u ON u.id = t.unit_id
    WHERE t.status = 'active' ORDER BY u.position, t.position, t.id
  `).all();
}
function memberships(db) {
  const by = new Map();
  for (const r of db.prepare(`SELECT ct.course_id, ct.topic_id FROM course_topics ct JOIN courses c ON c.id = ct.course_id WHERE c.status = 'active'`).all()) {
    (by.get(r.topic_id) || by.set(r.topic_id, []).get(r.topic_id)).push(r.course_id);
  }
  return by;
}
// Past-paper leaves per course topic, split into the practice pool (pre-2022) and the exam pool.
function paperCounts(db) {
  const out = new Map();
  let rows = [];
  try {
    rows = db.prepare(`
      SELECT bsm.topic_id AS id, p.pool AS pool, COUNT(DISTINCT n.id) AS n
      FROM nsc_node_skills ns
      JOIN bank_skill_map bsm ON bsm.bank_code = ns.bank_code
      JOIN nsc_nodes n ON n.id = ns.node_id
      JOIN nsc_papers p ON p.id = n.paper_id
      GROUP BY bsm.topic_id, p.pool
    `).all();
  } catch (err) { rows = []; }
  for (const r of rows) {
    const c = out.get(r.id) || { practice: 0, exam: 0 };
    c[r.pool === 'exam' ? 'exam' : 'practice'] += r.n;
    out.set(r.id, c);
  }
  return out;
}
function bankCounts(db) {
  const out = new Map();
  for (const r of db.prepare(`SELECT skill_id AS id, COUNT(*) AS n FROM questions WHERE status = 'active' GROUP BY skill_id`).all()) out.set(r.id, r.n);
  return out;
}
// Key idea -> tagged past-paper parts.
function tagsByNode() {
  const by = new Map();
  for (const [part, ids] of Object.entries(prereqTags.tags())) for (const id of ids) (by.get(id) || by.set(id, []).get(id)).push(part);
  return by;
}

function graph(db) {
  const rows = topicRows(db);
  const ids = new Set(rows.map(r => r.id));
  const courseOf = memberships(db);
  const papers = paperCounts(db);
  const bank = bankCounts(db);
  const tagged = tagsByNode();
  const kpCount = new Map();
  for (const r of db.prepare('SELECT topic_id, COUNT(*) AS n FROM lesson_kps GROUP BY topic_id').all()) kpCount.set(r.topic_id, r.n);
  const nodes = rows.map(r => {
    const hidden = r.unit_id === KEY_UNIT;
    const F = hidden ? Foundations.BY_ID[r.id] : null;
    const parts = tagged.get(r.id) || [];
    return {
      id: r.id, name: r.name, grade: r.grade || GraphLinks.GRADE[r.id] || null,
      unit: r.unit_id, unitName: r.unit_name, unitPos: r.unit_pos, pos: r.position,
      hidden, courses: courseOf.get(r.id) || [],
      kps: kpCount.get(r.id) || 0,
      bank: hidden
        ? { practice: F ? F.variants.length : 0, generated: true, papers: { practice: parts.filter(p => poolOf(p) === 'practice').length, exam: parts.filter(p => poolOf(p) === 'exam').length } }
        : { practice: bank.get(r.id) || 0, generated: true, papers: papers.get(r.id) || { practice: 0, exam: 0 } },
      card: !!F,
    };
  });
  const links = [];
  for (const r of rows) for (const p of jsonArray(r.pre)) if (ids.has(p)) links.push({ from: p, to: r.id, kind: 'pre' });
  for (const l of db.prepare('SELECT from_id, to_id, kp, weight FROM topic_links ORDER BY from_id, to_id, kp').all()) {
    if (!ids.has(l.from_id) || !ids.has(l.to_id)) continue;
    links.push(l.kp >= 0 ? { from: l.to_id, to: l.from_id, kind: 'support', w: l.weight, kp: l.kp } : { from: l.to_id, to: l.from_id, kind: 'support', w: l.weight });
  }
  const units = db.prepare('SELECT id, name, position FROM units ORDER BY position, id').all().filter(u => rows.some(r => r.unit_id === u.id));
  const courses = catalog.courses(db).map(c => {
    const view = catalog.learner(db, c.id);
    const shown = new Set(view.topics.map(t => t.id));
    const members = nodes.filter(n => n.courses.includes(c.id)).map(n => n.id);
    return { id: c.id, name: c.name, topics: members, shown: [...shown], hiddenInCourse: members.filter(id => !shown.has(id)), below: view.below.map(b => b.id) };
  });
  return {
    nodes, links, units, courses,
    grades: [...new Set(nodes.map(n => n.grade).filter(Boolean))].sort(),
    counts: { nodes: nodes.length, hidden: nodes.filter(n => n.hidden).length, pre: links.filter(l => l.kind === 'pre').length, support: links.filter(l => l.kind === 'support').length },
  };
}

function node(db, id) {
  const row = topicRows(db).find(r => r.id === id);
  if (!row) return null;
  const g = graph(db);
  const n = g.nodes.find(x => x.id === id);
  const name = x => (g.nodes.find(y => y.id === x) || {}).name || x;
  const side = (l, other) => ({ id: l[other], name: name(l[other]), kind: l.kind, w: l.w, kp: l.kp });
  const links = {
    preIn: g.links.filter(l => l.to === id && l.kind === 'pre').map(l => side(l, 'from')),
    preOut: g.links.filter(l => l.from === id && l.kind === 'pre').map(l => side(l, 'to')),
    supportIn: g.links.filter(l => l.to === id && l.kind === 'support').map(l => side(l, 'from')),
    supportOut: g.links.filter(l => l.from === id && l.kind === 'support').map(l => side(l, 'to')),
  };
  const lesson = masteryData.loadForCourse(db, [id]);
  const kps = (lesson.kpsBy.get(id) || []).map((k, i) => ({ position: k.position != null ? k.position : i, name: k.name || k.title || k.id, keyPrereq: k.keyPrereq || null }));
  const keyPrereqs = lesson.keyBy.get(id) || [];
  let parts;
  if (n.hidden) {
    const why = (() => { try { return JSON.parse(require('node:fs').readFileSync(prereqTags.FILE, 'utf8')).why || {}; } catch (err) { return {}; } })();
    parts = Object.entries(prereqTags.tags()).filter(([, list]) => list.includes(id)).map(([part]) => ({ id: part, pool: poolOf(part), why: (why[part] || {})[id] || [] }));
  } else {
    // Parts of this topic's past-paper leaves that lean on a Key idea below the course.
    let leaves = [];
    try {
      leaves = db.prepare(`SELECT DISTINCT ns.node_id AS id FROM nsc_node_skills ns JOIN bank_skill_map bsm ON bsm.bank_code = ns.bank_code WHERE bsm.topic_id = ?`).all(id).map(r => r.id);
    } catch (err) { leaves = []; }
    parts = leaves.map(leaf => ({ id: leaf, pool: poolOf(leaf), gaps: prereqTags.gapsForNode(leaf) })).filter(p => p.gaps.length).sort((a, b) => a.id.localeCompare(b.id));
  }
  return { node: n, links, kps, keyPrereqs, parts, card: n.hidden && Foundations.BY_ID[id] ? { short: Foundations.BY_ID[id].short || '' } : null };
}

// One learner's state on the graph, for the course they are viewed in.
function learnerOverlay(db, progress, courseId, now) {
  const view = catalog.learner(db, courseId);
  const p = progress && typeof progress === 'object' ? progress : Mastery.emptyProgress();
  const t = now || Date.now();
  const states = {};
  const shore = new Set((Mastery.globalShore ? Mastery.globalShore(p) : (p.shore || [])).map(s => s.id));
  for (const topic of view.topics) {
    const s = Mastery.skillOf(p, topic.id);
    const missing = Mastery.missingCoursePrereqs(p, topic.id, view);
    let state;
    if (s.fix) state = 'repair';
    else if (Mastery.isCourseMastered(p, topic.id, view)) state = s.due && s.due <= t ? 'due' : 'mastered';
    else if (Mastery.startedTopic(s)) state = 'progress';
    else if (missing.length) state = 'locked';
    else state = 'open';
    states[topic.id] = { state, lv: s.lv || 0, due: s.due || 0, shore: shore.has(topic.id), missing };
  }
  const j = Foundations.jitOf(p);
  for (const b of view.below) {
    const card = j.cards[b.id];
    states[b.id] = { state: j.on && j.on.fid === b.id ? 'active' : card ? (card.due && card.due <= t ? 'due' : 'passed') : 'below', due: card ? card.due || 0 : 0 };
  }
  const gaps = Foundations.gapState(p, t).map(gp => ({ ...gp, name: (view.below.find(b => b.id === gp.id) || view.topics.find(x => x.id === gp.id) || {}).name || gp.id }));
  return { course: view.course, states, gaps, trace: Foundations.activeTrace(p), threshold: Foundations.JIT.threshold, log: j.log.slice(-20) };
}

module.exports = { graph, node, learnerOverlay };
