// Exam-style step: scaffolded, multi-step versions of exam questions, one set per topic.
// Optional practice between a topic's generated questions and raw past-paper parts. It
// never gates quizzes. Sources, each recorded per item:
//  - pre-2022 NSC parts (practice pool only, never Nov 2022+), scaffolded from their
//    Dipalo memo working (the memo is authoritative);
//  - original Togisumasu items in data/exam-style/*.json, with our own diagrams.
// Each step asks for a statement and a reason (3 choices each) with a hint. Help fades
// over passes: guided (hints open) -> prompted (hints on request) -> bare (final answer
// only, then the full working).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const core = require('./public/core.js');
const nsc = require('./nsc.js');
const figures = require('./exam-style-figures.js');
const examCoverage = require('./coverage.js');

const DIR = path.join(__dirname, 'data', 'exam-style');
const MIN_PER_TOPIC = 3;
const MAX_PAPER_PER_TOPIC = 12;
const MAX_LINES = 7;

const NSC_LICENCE = 'DBE NSC examination paper (government material), scaffolded with the source recorded';
const MEMO_LICENCE = 'Dipalo memo (authoritative answer); working reproduced as steps';

// CAPS acceptable-reason wording, used as reason distractors for geometry.
const GEOMETRY_REASONS = [
  'corresp ∠s; lines ∥', 'alt ∠s; lines ∥', 'co-int ∠s; lines ∥', 'vert opp ∠s', '∠s on a str line',
  'sum of ∠s in Δ', 'ext ∠ of Δ', '∠s opp equal sides', 'midpt theorem', 'line ∥ one side of Δ',
  'prop theorem; name ∥ lines', '|||Δs', 'equiangular Δs', 'sides of Δ in prop', 'opp sides of ∥m',
  '∠ at centre = 2 × ∠ at circumference', 'opp ∠s of cyclic quad', 'ext ∠ of cyclic quad',
  'tan-chord theorem', '∠s in the same seg', 'tan ⊥ radius', 'Pythagoras', 'common ∠', 'given',
];
const METHOD_REASONS = [
  'take out a common factor', 'apply an exponent law', 'substitute the given values', 'simplify',
  'solve the equation', 'write both sides with the same base', 'use the formula', 'factorise',
  'expand the brackets', 'collect like terms', 'divide both sides', 'final answer',
];

let ORIGINALS = null;
function originals() {
  if (ORIGINALS) return ORIGINALS;
  ORIGINALS = [];
  let files = [];
  try { files = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort(); } catch (err) { files = []; }
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'));
    for (const item of data.items || []) ORIGINALS.push({ ...item, source: { ...(data.source || {}), ...(item.source || {}) } });
  }
  return ORIGINALS;
}

function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; }
function pick(pool, avoid, n, seed) {
  const seen = new Set(avoid.map(norm));
  const out = [];
  const list = pool.filter(Boolean).map(String);
  for (let i = 0; i < list.length && out.length < n; i++) {
    const item = list[(seed + i * 7) % list.length];
    if (seen.has(norm(item))) continue;
    seen.add(norm(item));
    out.push(item);
  }
  return out;
}
function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
// Correct choice plus two distractors, in a stable shuffled order.
function choices(correct, pool, seed, authored) {
  const wrong = (authored && authored.length ? authored.slice(0, 2) : []);
  if (wrong.length < 2) wrong.push(...pick(pool, [correct, ...wrong], 2 - wrong.length, seed));
  const all = [String(correct), ...wrong];
  const order = [0, 1, 2].slice(0, all.length).sort((a, b) => ((hashStr(seed + ':' + a) % 97) - (hashStr(seed + ':' + b) % 97)));
  return { options: order.map(i => all[i]), answer: order.indexOf(0) };
}

const TICK = /^(S|R|S\/R|S-R|A|CA|M|A\/S|answer|ans|simplification|S\s*R)$/i;
const BRACKET = /^(.*?)\s*\[([^\]]{2,80})\]\s*\.?$/;

// Turn a memo's working into statement/reason steps. Returns null when the working is
// too short or too long to scaffold well.
function memoSteps(spec) {
  const lines = String(spec.working_md || '').split(/\n+/).map(s => s.trim())
    .filter(s => s && !/^(OR|OF)$/i.test(s));
  if (lines.length < 2 || lines.length > MAX_LINES) return null;
  const marks = (spec.steps || []).map(st => String(st.description || '').trim());
  return lines.map((line, i) => {
    const m = line.match(BRACKET);
    const statement = m ? m[1].trim() : line;
    const desc = marks[i] && !TICK.test(marks[i]) ? marks[i] : '';
    const wordy = desc && /[a-z]{3,}/i.test(desc.replace(/\$[^$]*\$/g, '')) && !/^\$.*\$$/.test(desc);
    let reason = m ? m[2].trim() : (wordy ? desc : (i === lines.length - 1 ? 'final answer' : 'simplify'));
    if (!statement) return null;
    const hint = m
      ? 'Name the theorem or fact that makes this line true, in exam wording.'
      : desc ? `The memo gives a mark here for: ${desc}` : 'Compare with the line above: what was done to get here?';
    return { s: statement, r: reason, h: hint };
  }).filter(Boolean);
}

function topicOfCourse(db, courseId) {
  try {
    return db.prepare(`SELECT ct.topic_id AS id, t.name FROM course_topics ct JOIN topics t ON t.id = ct.topic_id WHERE ct.course_id = ? ORDER BY ct.rowid`).all(courseId || 'gr12-caps');
  } catch (err) { return []; }
}

// The topic's prerequisites, all the way down, in the Grade 12 course.
function prereqClosure(db, topicId) {
  let topics = [];
  try { topics = require('./catalog.js').learner(db, 'gr12-caps').topics; } catch (err) { topics = []; }
  const preOf = new Map(topics.map(t => [t.id, t.pre || []]));
  const out = new Set();
  const stack = [...(preOf.get(topicId) || [])];
  while (stack.length) {
    const id = stack.pop();
    if (out.has(id)) continue;
    out.add(id);
    stack.push(...(preOf.get(id) || []));
  }
  return out;
}

// A part belongs to a topic when that topic teaches it first (its primary cover), or
// when everything else it needs sits below the topic in the graph.
function belongsTo(cov, topicId, below) {
  if (cov.primary === topicId) return true;
  return cov.covers.includes(topicId) && cov.covers.every(id => id === topicId || below.has(id));
}

// Pre-2022 memo-keyed practice parts that this topic teaches, scaffolded. A part belongs
// to the topic whose knowledge points teach it (its primary cover in exam-coverage.json,
// else its first skill tag), never to a topic it only touches: a derivative question
// that rewrites a root is not an integer-exponents question. Held-back parts never show.
function paperItems(db, topicId) {
  const index = examCoverage.primaryIndex(db);
  const below = prereqClosure(db, topicId);
  const rows = db.prepare(`
    SELECT n.id, n.number, n.marks, n.paper_id, p.year, p.paper, p.pool, k.answer_json
    FROM nsc_practice_leaves n
    JOIN nsc_papers p ON p.id = n.paper_id
    JOIN nsc_answer_keys k ON k.node_id = n.id
    WHERE k.provenance = 'memo' AND p.pool = 'practice' AND p.year < ?
      AND COALESCE(n.on_syllabus, 1) != 0 AND COALESCE(n.marks, 0) >= 2
    ORDER BY n.marks DESC, n.id
  `).all(nsc.EXAM_FROM_YEAR);
  const strict = [], topUp = [];
  for (const row of rows) {
    if (row.year >= nsc.EXAM_FROM_YEAR || row.pool !== 'practice') continue;
    const cov = index.get(row.id);
    if (!cov || cov.held || !cov.covers.includes(topicId)) continue;
    // A part this topic only touches may top up a short set, but only while it is
    // unaudited: an audited part belongs to the topics that teach it.
    const own = belongsTo(cov, topicId, below);
    if (!own && examCoverage.typeOf(row.id)) continue;
    let spec;
    try { spec = JSON.parse(row.answer_json); } catch (err) { continue; }
    if (!spec || spec.type === 'memo' || spec.checkable === false) continue;
    const steps = memoSteps(spec);
    if (!steps) continue;
    (own ? strict : topUp).push({
      id: 'nsc:' + row.id,
      topic: topicId,
      kind: 'paper',
      nodeId: row.id,
      title: `Nov ${row.year} Paper ${row.paper} · Q${row.number}`,
      marks: row.marks,
      steps,
      final: spec.type === 'geom' ? null : { form: spec.type, hint: core.HINTS[spec.type] || null },
      answerTex: spec.answer_md || spec.ansTex || null,
      source: {
        kind: 'nsc-memo',
        ref: `NSC Mathematics Nov ${row.year} P${row.paper} Q${row.number}`,
        licence: NSC_LICENCE,
        memo: MEMO_LICENCE,
      },
    });
  }
  const room = Math.max(0, MIN_PER_TOPIC - originals().filter(item => item.topic === topicId).length - strict.length);
  const out = [...strict, ...topUp.slice(0, room)].slice(0, MAX_PAPER_PER_TOPIC);
  return out;
}

function originalItems(topicId) {
  return originals().filter(item => item.topic === topicId).map(item => ({
    id: 'og:' + item.id,
    topic: topicId,
    kind: 'original',
    title: item.title,
    marks: item.marks || item.steps.length,
    prompt: item.prompt,
    figure: item.figure || null,
    steps: item.steps.map(st => ({ s: st.s, r: st.r, h: st.h, ds: st.ds, dr: st.dr })),
    final: item.answer ? { form: item.answer.type, hint: item.answer.hint || core.HINTS[item.answer.type] || null } : null,
    answer: item.answer || null,
    answerTex: item.answer ? (item.answer.tex || item.answer.ans || null) : null,
    source: item.source,
  }));
}

// Originals first for geometry-rich topics, then scaffolded paper parts.
function itemsFor(db, topicId) {
  return [...originalItems(topicId), ...paperItems(db, topicId)];
}

function summary(item) {
  return { id: item.id, title: item.title, marks: item.marks, kind: item.kind, steps: item.steps.length, source: item.source };
}

function list(db, topicId) {
  return itemsFor(db, topicId).map(summary);
}

function findItem(db, id, topicHint) {
  const value = String(id || '');
  if (value.startsWith('og:')) {
    const item = originals().find(x => 'og:' + x.id === value);
    return item ? originalItems(item.topic).find(x => x.id === value) : null;
  }
  if (value.startsWith('nsc:')) {
    const nodeId = value.slice(4);
    const row = db.prepare('SELECT p.year, p.pool FROM nsc_nodes n JOIN nsc_papers p ON p.id = n.paper_id WHERE n.id = ?').get(nodeId);
    if (!row || row.year >= nsc.EXAM_FROM_YEAR || row.pool !== 'practice') return null;
    const topics = examCoverage.coversFor(db, nodeId);
    if (topicHint && topics.includes(topicHint)) topics.unshift(topicHint);
    for (const topic of topics) {
      const found = paperItems(db, topic).find(x => x.id === value);
      if (found) return found;
    }
  }
  return null;
}

// The item as served: prompt html, figure svg, and 3-way choices per step. Answers to
// the step choices travel with it (this is guided practice); the final answer does not.
function serve(db, id, promptHtml, topicHint) {
  const item = findItem(db, id, topicHint);
  if (!item) return null;
  const pool = itemsFor(db, item.topic);
  const geometric = /^euc|ageo|trig-2d/.test(item.topic) || item.steps.some(st => /∠|∥|Δ|\\angle|\\parallel|theorem/i.test(st.r));
  const statements = pool.flatMap(x => x.steps.map(st => st.s));
  const reasons = [...new Set([...pool.flatMap(x => x.steps.map(st => st.r)), ...(geometric ? GEOMETRY_REASONS : METHOD_REASONS)])];
  const seed = hashStr(item.id);
  const steps = item.steps.map((st, i) => ({
    statement: choices(st.s, statements, seed + i * 13, st.ds),
    reason: choices(st.r, reasons, seed + i * 29 + 5, st.dr),
    hint: st.h || null,
  }));
  const prompt = item.kind === 'paper' ? promptHtml(db, item.nodeId) : null;
  const figure = item.figure ? figures.render(item.figure) : null;
  return {
    id: item.id, topic: item.topic, kind: item.kind, title: item.title, marks: item.marks,
    prompt, promptText: item.prompt || null, figure, steps, final: item.final, source: item.source,
  };
}

// Accept the ways learners write answers on paper: "x = 7 or x = -1", "12,68", "45°".
function tidyAnswer(answer, type) {
  let text = String(answer == null ? '' : answer).trim();
  if (type === 'expr') return text.replace(/^[a-z]\s*\(\s*x\s*\)\s*=|^y\s*=/i, '').trim();
  text = text.replace(/°|degrees?/gi, '').replace(/(\d),(\d)/g, '$1.$2');
  text = text.replace(/\b(or|and)\b/gi, ';').replace(/\b[a-zA-Z]\w*\s*=\s*/g, '');
  if (type === 'num') text = text.replace(/\s*%$/, '').replace(/\s*(m|cm|units?)$/i, '');
  return text.replace(/;\s*;/g, ';').replace(/^\s*;|;\s*$/g, '').replace(/\s*;\s*/g, '; ').trim();
}

function check(db, id, answer, markNode) {
  const item = findItem(db, id);
  if (!item) return null;
  if (item.kind === 'paper') {
    const r = markNode(db, item.nodeId, answer);
    return { ok: r.ok, answer: r.answer || item.answerTex, working: item.steps };
  }
  if (!item.answer) return { ok: null, answer: null, working: item.steps };
  const r = core.check(item.answer, tidyAnswer(answer, item.answer.type));
  return { ok: !!r.ok, answer: item.answerTex, working: item.steps };
}

// Per-topic counts by source, for the report and the coverage test.
function coverage(db, courseId) {
  return topicOfCourse(db, courseId).map(topic => {
    const items = itemsFor(db, topic.id);
    return { id: topic.id, name: topic.name, total: items.length, paper: items.filter(x => x.kind === 'paper').length, original: items.filter(x => x.kind === 'original').length };
  });
}

module.exports = { tidyAnswer, list, serve, check, coverage, itemsFor, memoSteps, originals, MIN_PER_TOPIC, GEOMETRY_REASONS };
