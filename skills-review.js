// NSC skill taxonomy: review overrides, examiner-reported misconceptions, and the
// markdown review export.
//
// data/nsc/taxonomy/skills.json is the proposed taxonomy (all status "proposed") and
// stays read-only at runtime. Kaelo's review decisions live in the skill_reviews table,
// on the persistent volume, so they survive deploys and a redeploy can never silently
// re-propose a skill he has already approved. A topic change made in review is
// re-applied to bank_skill_map after every startup seed. `node skills-review.js export`
// writes docs/skills-review.md; GET /api/admin/skill-review.json exports the decisions
// so they can be folded back into skills.json and caps.js SKILL_TOPIC in a PR.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const BANK_FILE = path.join(__dirname, 'data', 'nsc', 'taxonomy', 'skills.json');
const STATUSES = new Set(['proposed', 'approved', 'rejected']);

let bankCache = null;
function bank() {
  if (!bankCache) bankCache = JSON.parse(fs.readFileSync(BANK_FILE, 'utf8'));
  return bankCache;
}
function bankSkills() { return bank().skills || []; }
function bankSkill(id) { return bankSkills().find(s => s.id === id) || null; }

function schema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS skill_reviews (
      skill_id    TEXT PRIMARY KEY,
      status      TEXT NOT NULL DEFAULT 'proposed',
      name        TEXT,
      topic_id    TEXT,
      note        TEXT NOT NULL DEFAULT '',
      reviewed_by INTEGER,
      reviewed_at INTEGER NOT NULL
    );
  `);
}

function reviewRow(db, id) {
  try { return db.prepare('SELECT * FROM skill_reviews WHERE skill_id = ?').get(id) || null; }
  catch { return null; }
}
function reviewMap(db) {
  try { return new Map(db.prepare('SELECT * FROM skill_reviews').all().map(r => [r.skill_id, r])); }
  catch { return new Map(); }
}

// Re-apply topic changes made in review. Called after caps.seed, which re-upserts the
// built-in SKILL_TOPIC map on every startup.
function applyOverrides(db) {
  schema(db);
  const topicOk = db.prepare("SELECT 1 FROM topics WHERE id = ? AND status = 'active'");
  const setMap = db.prepare('UPDATE bank_skill_map SET topic_id = ? WHERE bank_code = ?');
  const setKp = db.prepare('UPDATE knowledge_points SET topic_id = ? WHERE id = ?');
  for (const r of db.prepare("SELECT skill_id, topic_id FROM skill_reviews WHERE topic_id IS NOT NULL AND topic_id != ''").all()) {
    if (!topicOk.get(r.topic_id)) continue;
    setMap.run(r.topic_id, r.skill_id);
    setKp.run(r.topic_id, 'kp-' + r.skill_id.replace(/\./g, '-'));
  }
}

/* ---------------- misconceptions ---------------- */

const MATCH_RANK = { exact: 0, new: 1, partial: 2 };

// Examiner text comes from PDF extraction: question references are noise for a learner,
// and superscripts are flattened ("x 2 − 4 x"). Strip references, clip on a sentence or
// word boundary, and score how garbled a line looks so cleaner lines win.
function cleanMisconception(text, max = 170) {
  let t = String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/\(?\b(?:in|for|of|to)?\s*Q(?:UESTION)?\s?\d+(?:\.\d+)*(?:\s*(?:and|&|,|–|-)\s*\d+(?:\.\d+)*)*\)?\s*,?/gi, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  t = t.replace(/^[,;:.\s]+/, '');
  if (t) t = t[0].toUpperCase() + t.slice(1);
  if (t.length > max) {
    const cut = t.slice(0, max);
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
    t = stop > max * 0.5 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
  }
  return t;
}
function garbleScore(text) {
  const toks = String(text).split(/\s+/).filter(Boolean);
  if (!toks.length) return 1;
  const lone = toks.filter(w => /^[\dA-Za-z]$|^[=+−\-()]$/.test(w)).length;
  return lone / toks.length;
}

// Up to `limit` short, deduplicated misconception notes for a set of bank codes.
function misconceptionsFor(db, codes, opts = {}) {
  const limit = Math.min(opts.limit || 3, 3);
  const reviews = db ? reviewMap(db) : new Map();
  const pool = [];
  [...new Set(codes || [])].forEach((code, codeIdx) => {
    const r = reviews.get(code);
    if (r && r.status === 'rejected') return;
    const s = bankSkill(code);
    for (const ex of (s && s.evidence && s.evidence.examples) || []) {
      const text = cleanMisconception(ex.misconception);
      // Too short to say what went wrong ("Some candidates still factorised incorrectly.").
      if (text.split(/\s+/).length < 7) continue;
      pool.push({ code, text, year: ex.year || 0, rank: MATCH_RANK[ex.match] ?? 3, garble: garbleScore(text), codeIdx });
    }
  });
  pool.sort((a, b) => (a.garble > 0.25) - (b.garble > 0.25) || a.rank - b.rank || a.codeIdx - b.codeIdx || b.year - a.year);
  const out = [];
  const seen = new Set();
  const perCode = new Map();
  for (const m of pool) {
    if (out.length >= limit) break;
    const key = m.text.toLowerCase().replace(/[^a-z]/g, '').slice(0, 60);
    if (seen.has(key)) continue;
    if ((perCode.get(m.code) || 0) >= 2) continue;
    seen.add(key);
    perCode.set(m.code, (perCode.get(m.code) || 0) + 1);
    out.push({ skill: m.code, year: m.year, text: m.text });
  }
  return out;
}

function codesForTopic(db, topicId) {
  try { return db.prepare('SELECT bank_code FROM bank_skill_map WHERE topic_id = ? ORDER BY bank_code').all(String(topicId)).map(r => r.bank_code); }
  catch { return []; }
}
function codesForNode(db, nodeId) {
  try { return db.prepare('SELECT bank_code FROM nsc_node_skills WHERE node_id = ? ORDER BY position').all(String(nodeId)).map(r => r.bank_code); }
  catch { return []; }
}

/* ---------------- review list ---------------- */

// CAPS taxonomy unit (Mind the Gap M1–M13) to the course units a mapped topic should sit in.
const EXPECTED_UNITS = {
  M1: ['c0', 'c1'], M2: ['c0', 'c1'], M3: ['c0', 'c2'], M4: ['c0', 'c3'], M5: ['c0', 'c9'],
  M6: ['c0', 'c4'], M7: ['c5'], M8: ['c0', 'c6'], M9: ['c0', 'c8'], M10: ['c0', 'c9'],
  M11: ['c0', 'c9'], M12: ['c0', 'c10'], M13: ['c0', 'c7'],
};
// Mappings that look wrong on reading, beyond the unit check. For Kaelo to decide.
const FLAGS = {
  'gen.rounding-precision': 'Cross-cutting exam skill mapped to one topic (Quadratic formula). Misses anywhere in a paper would count against quad-formula. Consider a general "exam technique" node or no topic.',
  'ageo.reflect-in-y-equals-x': 'Analytical geometry (M9.4) mapped to Inverse functions. Reflecting a point or circle in y = x is closer to analytical geometry or transformations.',
  'euc.prove-theorem': 'Proving any prescribed theorem mapped only to chords (euc-chords); the prescribed proofs also cover cyclic quads, tan-chord, proportionality and similarity.',
  'euc.acceptable-reasons': 'Applies to every Grade 12 geometry answer but is mapped to the Grade 10–11 revision topic, so it cannot gate Grade 12 geometry.',
  'fin.outstanding-balance': 'Outstanding balance is a present-value annuity calculation but is mapped to finance-n (solving for n).',
  'seq.solve-for-n': 'Section M3.3 (quadratic patterns) but mapped to arithmetic sequences only; finding n also occurs in quadratic and geometric sequences.',
  'seq.sigma-notation': 'Sigma notation is used for geometric series too, but is mapped only to arithmetic sequences.',
  'trig.undefined-values': 'Undefined values of a trig expression (zero denominators in identities) mapped to trig graphs; basic-identities may fit better.',
  'calc.cubic-equation-from-roots': 'Calculus section M7.5 mapped to the algebra topic zeros (c1); cubic-graph or cubic-derivative may fit better.',
  'fn.vertical-distance-between-graphs': 'Usually a parabola and a line (Paper 1 functions) but mapped to cubic-graph.',
  'fn.intercepts': 'Intercepts of Grade 12 graphs mapped to the Grade 10–11 topic func-eval; high leaf count makes this a big lever on quizzes.',
};

function leafCounts(db) {
  const out = new Map();
  try {
    const rows = db.prepare(`
      SELECT ns.bank_code AS code, p.pool AS pool, COUNT(*) AS n
      FROM nsc_node_skills ns JOIN nsc_nodes n ON n.id = ns.node_id JOIN nsc_papers p ON p.id = n.paper_id
      WHERE n.is_leaf = 1 GROUP BY ns.bank_code, p.pool`).all();
    for (const r of rows) {
      const c = out.get(r.code) || { practice: 0, exam: 0 };
      c[r.pool] = r.n;
      out.set(r.code, c);
    }
  } catch { /* papers not imported */ }
  return out;
}

function list(db) {
  const reviews = reviewMap(db);
  const counts = leafCounts(db);
  const topicQ = db.prepare('SELECT t.id, t.name, ct.unit_id AS unit FROM topics t LEFT JOIN course_topics ct ON ct.topic_id = t.id AND ct.course_id = ? WHERE t.id = ?');
  const mapQ = db.prepare('SELECT topic_id FROM bank_skill_map WHERE bank_code = ?');
  const names = new Map(bankSkills().map(s => [s.id, s.name]));
  return bankSkills().map(s => {
    const r = reviews.get(s.id) || null;
    const mapped = (mapQ.get(s.id) || {}).topic_id || null;
    const topic = mapped ? topicQ.get('gr12-caps', mapped) : null;
    const unitKey = String(s.topic || '').split('.')[0];
    const expected = EXPECTED_UNITS[unitKey];
    const flags = [];
    if (FLAGS[s.id]) flags.push(FLAGS[s.id]);
    if (s.syllabus === false) flags.push('Out of syllabus since 2014 (not mapped to a course topic).');
    else if (!topic) flags.push('Not mapped to a course topic.');
    else if (expected && topic.unit && !expected.includes(topic.unit) && !FLAGS[s.id]) flags.push(`Section ${s.topic} mapped to a topic in course unit ${topic.unit}.`);
    const ev = s.evidence || null;
    const top = misconceptionsFor(null, [s.id], { limit: 1 })[0] || null;
    return {
      id: s.id,
      name: (r && r.name) || s.name,
      bankName: s.name,
      section: s.topic,
      topic: topic ? { id: topic.id, name: topic.name, unit: topic.unit } : (mapped ? { id: mapped, name: mapped, unit: null } : null),
      prerequisites: (s.prerequisites || []).map(id => ({ id, name: names.get(id) || id })),
      leaves: counts.get(s.id) || { practice: 0, exam: 0 },
      evidence: ev ? { count: ev.count || 0, years: ev.years_flagged || [] } : null,
      topMisconception: top ? top.text : null,
      syllabus: s.syllabus !== false,
      status: (r && r.status) || s.status || 'proposed',
      note: (r && r.note) || '',
      reviewedAt: r ? r.reviewed_at : null,
      topicOverride: r && r.topic_id ? r.topic_id : null,
      flags,
    };
  });
}

function fail(message, status = 400) { return Object.assign(new Error(message), { status }); }

function update(db, id, input, adminId) {
  schema(db);
  const s = bankSkill(String(id));
  if (!s) throw fail('Unknown skill.', 404);
  const prev = reviewRow(db, s.id) || {};
  const status = input.status == null ? (prev.status || 'proposed') : String(input.status);
  if (!STATUSES.has(status)) throw fail('Status must be proposed, approved or rejected.');
  let name = input.name == null ? (prev.name || null) : String(input.name).trim().slice(0, 200);
  if (name === s.name || name === '') name = null;
  let topicId = input.topicId == null ? (prev.topic_id || null) : String(input.topicId).trim();
  if (topicId === '' || topicId === require('./caps.js').SKILL_TOPIC[s.id]) topicId = null; // same as built-in: no override
  if (topicId) {
    const ok = db.prepare("SELECT 1 FROM course_topics ct JOIN topics t ON t.id = ct.topic_id WHERE ct.course_id = 'gr12-caps' AND ct.topic_id = ? AND t.status = 'active'").get(topicId);
    if (!ok) throw fail('Choose a topic in the Grade 12 CAPS course.');
    if (s.syllabus === false) throw fail('Out-of-syllabus skills stay unmapped.');
  }
  const note = input.note == null ? (prev.note || '') : String(input.note).slice(0, 1000);
  db.prepare(`
    INSERT INTO skill_reviews (skill_id, status, name, topic_id, note, reviewed_by, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(skill_id) DO UPDATE SET status = excluded.status, name = excluded.name, topic_id = excluded.topic_id,
      note = excluded.note, reviewed_by = excluded.reviewed_by, reviewed_at = excluded.reviewed_at
  `).run(s.id, status, name, topicId, note, adminId == null ? null : Number(adminId), Date.now());
  if (topicId) applyOverrides(db);
  else if (prev.topic_id) {
    // Topic override removed: restore the built-in mapping.
    const builtin = require('./caps.js').SKILL_TOPIC[s.id];
    if (builtin) {
      db.prepare('UPDATE bank_skill_map SET topic_id = ? WHERE bank_code = ?').run(builtin, s.id);
      db.prepare('UPDATE knowledge_points SET topic_id = ? WHERE id = ?').run(builtin, 'kp-' + s.id.replace(/\./g, '-'));
    }
  }
  return list(db).find(x => x.id === s.id);
}

function exportDecisions(db) {
  return [...reviewMap(db).values()].map(r => ({
    id: r.skill_id, status: r.status, name: r.name || undefined, topicId: r.topic_id || undefined, note: r.note || undefined, reviewedAt: r.reviewed_at,
  }));
}

/* ---------------- markdown export ---------------- */

function markdown(db) {
  const rows = list(db);
  const groups = new Map();
  for (const r of rows) {
    const key = r.topic ? `${r.topic.name} (\`${r.topic.id}\`${r.topic.unit ? ', ' + r.topic.unit : ''})` : 'Not mapped to a course topic';
    if (!groups.has(key)) groups.set(key, { unit: r.topic && r.topic.unit, items: [] });
    groups.get(key).items.push(r);
  }
  const unitOrder = u => (u == null ? 999 : Number(String(u).slice(1)));
  const ordered = [...groups.entries()].sort((a, b) => unitOrder(a[1].unit) - unitOrder(b[1].unit) || a[0].localeCompare(b[0]));
  const flagged = rows.filter(r => r.flags.length);
  const counts = rows.reduce((m, r) => (m[r.status] = (m[r.status] || 0) + 1, m), {});
  const esc = s => String(s == null ? '' : s).replace(/\|/g, '\\|');
  const out = [];
  out.push('# NSC skill review');
  out.push('');
  out.push(`Generated by \`node skills-review.js export\` from \`data/nsc/taxonomy/skills.json\`, the course graph and the imported papers. ${rows.length} skills: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}. Approve, edit or reject them in Admin → Skill review; this file is a reading copy.`);
  out.push('');
  out.push('Leaves = paper parts tagged with the skill: practice pool (before 2022, used by quizzes) / exam pool (Nov 2022 and later, mock exams). "Top misconception" is the clearest examiner note from the NSC Diagnostic Reports 2016–2025, cleaned of question numbers; maths in those notes was flattened by PDF extraction.');
  out.push('');
  out.push(`## Mappings to check first (${flagged.length})`);
  out.push('');
  for (const r of flagged) out.push(`- **${r.id}** → ${r.topic ? '`' + r.topic.id + '`' : 'none'}: ${r.flags.join(' ')}`);
  out.push('');
  for (const [title, g] of ordered) {
    out.push(`## ${title}`);
    out.push('');
    out.push('| Skill | Status | Prerequisites | Leaves (practice / exam) | Examiner flags | Top misconception |');
    out.push('|---|---|---|---|---|---|');
    for (const r of g.items) {
      const pre = r.prerequisites.map(p => '`' + p.id + '`').join(', ') || '—';
      const ev = r.evidence ? `${r.evidence.count} (${r.evidence.years.join(', ')})` : '—';
      out.push(`| **${esc(r.name)}**<br>\`${r.id}\` · ${esc(r.section)}${r.flags.length ? ' ⚠︎' : ''} | ${r.status} | ${pre} | ${r.leaves.practice} / ${r.leaves.exam} | ${ev} | ${esc(r.topMisconception || '—')} |`);
    }
    out.push('');
  }
  return out.join('\n');
}

module.exports = {
  schema, applyOverrides, list, update, exportDecisions, markdown,
  misconceptionsFor, codesForTopic, codesForNode, cleanMisconception, garbleScore, FLAGS, bankSkills,
};

if (require.main === module && process.argv[2] === 'export') {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(':memory:');
  require('./mastery-data.js').schema(db);
  require('./catalog.js').init(db);
  schema(db);
  const file = path.join(__dirname, 'docs', 'skills-review.md');
  fs.writeFileSync(file, markdown(db) + '\n');
  console.log('Wrote ' + path.relative(process.cwd(), file));
}
