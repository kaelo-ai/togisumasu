// Problem of the day (TOG-44): one past-paper question a day for anyone, no account.
// Open to the whole internet, so nothing here may reach a model: the pick, the marking, the
// repair path and the memo are all deterministic and read from the database. The only modules
// this file loads are the question bank readers; test/potd.test.js fails if that ever changes.
'use strict';
const crypto = require('node:crypto');
const core = require('./public/core.js');
const nsc = require('./nsc.js');
const catalog = require('./catalog.js');
const coverage = require('./coverage.js');
const quiz = require('./quiz.js');
const keys = require('./keys.js');
const prereqTags = require('./prereq-tags.js');

// Only Grade 12 mathematics for now. A course here is { name, enabled, learnerCourse }; more
// subjects slot in by adding an entry and a pool for them.
const COURSES = {
  'gr12-caps': { name: 'Grade 12 Mathematics', enabled: true, learnerCourse: 'gr12-caps' },
};
const DEFAULT_COURSE = 'gr12-caps';
const COURSE_RE = /^[a-z0-9-]{1,40}$/;
const MAX_ANSWER = 120;
const MAX_MARKS = 6;
const MAX_PROMPT_TEXT = 700;
const SAST_OFFSET_MS = 2 * 3600 * 1000;   // South Africa has no daylight saving

function fail(status, message) { return Object.assign(new Error(message), { status }); }

// Calendar day in South Africa, as YYYY-MM-DD.
function sastDay(ms = Date.now()) { return new Date(ms + SAST_OFFSET_MS).toISOString().slice(0, 10); }
function dayNumber(day) { return Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000); }

function courseFor(name) {
  const id = name == null || name === '' ? DEFAULT_COURSE : String(name);
  if (!COURSE_RE.test(id)) throw fail(400, 'Choose a course.');
  const course = COURSES[id];
  if (!course || !course.enabled) throw fail(404, 'That course is not available yet.');
  return { id, ...course };
}

/* ---------- the pool ---------- */
// Parts that can be asked in the open and marked by the same marker exam mode uses:
// pre-2022 practice papers (the 2022+ papers are the exam pool and their memos never leave),
// memo-checked, covered by a knowledge point, a single number or an expression in x, with the
// memo's own working so a wrong answer can show it. Figures are drawn by quiz.promptHtml, the
// same renderer the quiz uses.
const plain = html => String(html).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const GIVES_ANSWER = /\b(show that|prove|verify|hence show|sketch|draw)\b/i;

// A part with a figure may only stay in the pool if every point the (full) stem and
// question name is actually labelled on the drawing. The rule is conservative: when
// unsure, the part is dropped. Shared context is included because quiz.promptHtml
// already walks the parent chain (the 6.1 stem is attached to 6.1.3).

const ENGLISH = new Set(`
  AN AND ARE AT AS BE BY FOR FROM IF IN IS IT NO NOT OF ON OR SO THE TO UP
  TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE TEN ONE ELEVEN TWELVE
  DIAGRAM SHEET FIGURE FIGURES CLASS TABLE GIVEN BELOW ANSWER SHOW HENCE
  QUESTION PAPER GRADE MATH MATHEMATICS FREQUENCY CUMULATIVE AMOUNT INCOME
  SPEED RANGE DATA GRAPH GRAPHS POINT POINTS LINE LINES VALUE VALUES
  FIRST SECOND THIRD TRUE FALSE THEN THAN THIS THAT THEY THEM WITH WITHOUT
  AREA BASE APEX FACE SIDE SIDES ANGLE ANGLES DECIMAL LETTER LETTERS WORD
  WORDS CODE CODES DIGIT DIGITS CLIENTS LEARNERS NEWSPAPER WEIGHT MONTHLY
  REPAYMENT PHYSICAL SCIENCES CALCULATE DETERMINE POSSIBLE REPEATED RANDOMLY
  ARRANGEMENTS SURVEY AVERAGE STANDARD DEVIATION HISTOGRAM
`.trim().split(/\s+/));

function decodeHtml(s) {
  return String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}

function svgBlocks(html) { return String(html).match(/<svg[\s\S]*?<\/svg>/gi) || []; }

// A real drawing has ink (lines, curves, points). A fallback "illustrative" figure is
// only a caption in a <text>, and does not count as a figure the student can read.
function figureDrawn(html) {
  return svgBlocks(html).some(s => /<(?:line|circle|path|polygon|polyline|ellipse|rect)\b/i.test(s));
}

function figureTexts(html) {
  const out = [];
  for (const s of svgBlocks(html)) for (const m of s.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) out.push(decodeHtml(m[1]));
  return out;
}

// Flatten TeX in the stem and part so P\hat{O}T, \mathrm{S}(a;b) and TÔS become
// letter sequences a matcher can read. Hats are replaced by spaces so the three
// letters of an angle stay separate.
function flattenPrompt(html) {
  let s = ' ' + decodeHtml(String(html).replace(/<svg[\s\S]*?<\/svg>/gi, ' ').replace(/<[^>]+>/g, ' ')) + ' ';
  s = s.replace(/\$+/g, ' ');
  s = s.replace(/\\mathrm\s*\{([^}]*)\}/g, '$1');
  s = s.replace(/\\mathbf\s*\{([^}]*)\}/g, '$1');
  s = s.replace(/\\text(?:rm|it|bf)?\s*\{([^}]*)\}/g, '$1');
  s = s.replace(/\\operatorname\s*\{([^}]*)\}/g, '$1');
  s = s.replace(/\\widehat\s*\{([^}]*)\}/g, ' $1 ');
  s = s.replace(/\\hat\s*\{([^}]*)\}/g, ' $1 ');
  s = s.replace(/\\hat\s+([A-Za-z])/g, ' $1 ');
  s = s.replace(/\\angle\s*\{?([^}]*)\}?/g, ' $1 ');
  s = s.replace(/\\triangle\s*\{?([^}]*)\}?/g, ' triangle $1 ');
  s = s.replace(/\\Delta\b/g, ' triangle ');
  s = s.replace(/\\(?:overrightarrow|overleftrightarrow|overline|vec)\s*\{([^}]*)\}/g, ' $1 ');
  s = s.replace(/\\circ/g, ' ');
  s = s.replace(/\\,|\\;|\\!|\\quad|\\qquad|~/g, ' ');
  s = s.replace(/\\left\s*|\\right\s*/g, '');
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  s = s.replace(/[{}]/g, ' ');
  s = s.replace(/[ÂÊÎÔÛŶẐĤŜ]/g, c => ({ Â: 'A', Ê: 'E', Î: 'I', Ô: 'O', Û: 'U', Ŷ: 'Y', Ẑ: 'Z', Ĥ: 'H', Ŝ: 'S' }[c]));
  s = s.replace(/\u0302/g, '');
  s = s.replace(/′/g, "'");
  s = s.replace(/[–—]/g, '-');
  s = s.replace(/\s+/g, ' ');
  return s;
}

const PT_ONE = "([A-Z](?:''|'|_\\d|[₀-₉])?)";
function isPointName(p) { return !!p && /^[A-Z](?:''|'|_\d|[₀-₉])?$/.test(p); }
function addPoint(found, p) { if (isPointName(p)) found.add(p.replace(/"/g, "'")); }
function addRun(found, run) {
  const tok = String(run || '').replace(/\s+/g, '');
  if (!tok || ENGLISH.has(tok.toUpperCase()) || /[a-z]/.test(tok)) return;
  if (!/^[A-Z](?:[A-Z]|''|'|_\d|[₀-₉])*$/.test(tok)) return;
  for (const p of tok.match(/[A-Z](?:''|'|_\d|[₀-₉])?/g) || []) addPoint(found, p);
}

function namedPoints(html) {
  const s = flattenPrompt(html);
  const found = new Set();
  // P(2; 9) or S(a; b) — coordinates contain a comma or semicolon, so M(t) and P(A) are not points.
  for (const m of s.matchAll(new RegExp(PT_ONE + '\\s*\\(([^)]{0,80})\\)', 'g'))) {
    if (/[;,]/.test(m[2])) addPoint(found, m[1]);
  }
  // (ABCD) or (E) as a parenthetical label, but not P(A) (a letter sits tight against the '(').
  for (const m of s.matchAll(/([^A-Za-z])\(\s*([A-Z](?:[A-Z]|''|'|_\d|[₀-₉]){0,7})\s*\)/g)) addRun(found, m[2]);
  const shapes = 'triangle|quadrilateral|parallelogram|rhombus|rectangle|square|kite|cyclic(?:\\s+quad(?:rilateral)?)?|polygon|prism|pyramid|tetrahedron|hexagon|pentagon|trapezium|trapezoid';
  for (const m of s.matchAll(new RegExp('(?:' + shapes + ')\\s+([A-Z][A-Z\\s_\\u2080-\\u2089]{0,12})', 'gi'))) addRun(found, m[1]);
  for (const m of s.matchAll(new RegExp('\\b([A-Z][A-Z_\\u2080-\\u2089]{1,8})\\s+is\\s+(?:a|an)\\s+(?:' + shapes + ')', 'gi'))) addRun(found, m[1]);
  for (const m of s.matchAll(/\b(?:[Pp]oints?|[Vv]ertices?|[Cc]ent(?:re|er)|[Oo]rigin)\s+([A-Z](?:''|'|_\d)?(?:\s*,\s*[A-Z](?:''|'|_\d)?)*(?:\s+and\s+[A-Z](?:''|'|_\d)?)?)/g)) {
    addRun(found, m[1].replace(/and/gi, ''));
  }
  for (const m of s.matchAll(new RegExp('\\b' + PT_ONE + '\\s+(?:is\\s+(?:a|an|the)\\s+(?:point|vertex|midpoint|origin|centre|center|intersection|x\\s*-?\\s*intercept|y\\s*-?\\s*intercept)|lies|is\\s+on|is\\s+in\\s+the)', 'g'))) {
    addPoint(found, m[1]);
  }
  for (const m of s.matchAll(/\b(?:x\s*-?\s*intercept|y\s*-?\s*intercept|turning point|intercept)\s+(?:of\s+\S+\s+)?is\s+([A-Z](?:''|'|_\d)?)/gi)) addPoint(found, m[1]);
  for (const m of s.matchAll(/\b(?:line|segment|chord|radius|diameter|arc|side|diagonal|tangent|interval)\s+([A-Z][A-Z_₀-₉]{0,6})\b/g)) addRun(found, m[1]);
  for (const m of s.matchAll(/\b([A-Z][A-Z_₀-₉]{1,6})\s*=/g)) addRun(found, m[1]);
  for (const m of s.matchAll(/\b((?:[A-Z](?:''|'|_\d)?(?:,\s*|\s+and\s+))+[A-Z](?:''|'|_\d)?)\s+(?:are|lie|is)\b/g)) addRun(found, m[1].replace(/and/gi, ''));
  // Flattened angles: "C E B" or "P O T"
  for (const m of s.matchAll(/\b([A-Z](?:''|'|_\d)?)\s+([A-Z](?:''|'|_\d)?)\s+([A-Z](?:''|'|_\d)?)\b/g)) {
    if ([m[1], m[2], m[3]].every(isPointName)) { addPoint(found, m[1]); addPoint(found, m[2]); addPoint(found, m[3]); }
  }
  // A short run of capitals that is not an English word: ABCD, CEB, OS
  for (const m of s.matchAll(/\b([A-Z]{2,6})\b/g)) addRun(found, m[1]);
  for (const m of s.matchAll(/\b(?:of|and|with|from|through|along|join|joins|joined)\s+([A-Z][A-Z_₀-₉]{1,6})\b/g)) addRun(found, m[1]);
  for (const m of s.matchAll(/\b([A-Z][A-Z_₀-₉]{1,3})\s+(?:is|are|such|intersects|meets|cuts|produced|extended|parallel|perpendicular)\b/g)) addRun(found, m[1]);
  for (const m of s.matchAll(/\b(?:at|denoted(?:\s+by)?|labelled|labeled)\s+(?:point\s+)?([A-Z](?:''|'|_\d)?)\b/g)) addPoint(found, m[1]);
  return [...found].sort();
}

function drawnPoints(html) {
  const found = new Set();
  for (let t of figureTexts(html)) {
    t = t.replace(/\$/g, '').replace(/\\mathrm\s*\{([^}]*)\}/g, '$1').replace(/\\text(?:rm)?\s*\{([^}]*)\}/g, '$1').replace(/[{}\\]/g, '').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 24) continue;
    if (/^-?\d+(?:[.,]\d+)?°?$/.test(t)) continue;
    if (/^[xy]$/i.test(t)) continue;
    const m = t.match(/^([A-Z](?:''|'|_\d|[₀-₉])?)(?:\s*[\(:].*)?$/);
    if (m && isPointName(m[1])) found.add(m[1]);
  }
  return [...found].sort();
}

// Tight on purpose: "is shown below" often introduces a list or a table already in the
// prompt (a row of scores, a frequency table), not a missing drawing.
const REFERS_FIGURE = /\b(?:in the (?:accompanying )?(?:diagram|sketch|figure)|(?:diagram|sketch|figure|graphs?|ogive|histogram|box(?:[- ]and[- ]whisker)?(?: diagram)?)(?:.{0,40})(?:below|above)|sketched below|drawn below|graphs? of .{0,80} (?:is|are) (?:sketched|drawn|shown|given)|as shown in the (?:diagram|sketch|figure)|following pattern|pattern of dots|FIGURE\s+\d)\b/i;

function refersToFigure(html) { return REFERS_FIGURE.test(flattenPrompt(html)); }

// A missing point is forgiven only when the text never points at a drawing and every
// mention of the point is a numeric coordinate given as data, not a location on the
// sketch ("P(2; 9) lies on the graph" still needs P to be drawn).
function definedWithoutDrawing(html, point) {
  if (refersToFigure(html) || !isPointName(point)) return false;
  const s = flattenPrompt(html);
  const uses = [];
  const re = new RegExp('\\b' + point.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
  let m;
  while ((m = re.exec(s))) uses.push(m.index);
  if (!uses.length) return false;
  const numeric = '[-+]?\\d+(?:[.,]\\d+)?';
  const def = new RegExp('^' + point + '\\s*\\(\\s*' + numeric + '\\s*[;,]\\s*' + numeric + '\\s*\\)$');
  const defWord = new RegExp('^' + point + '\\s+is\\s+the\\s+point\\s*\\(\\s*' + numeric + '\\s*[;,]\\s*' + numeric + '\\s*\\)$');
  for (const i of uses) {
    const window = s.slice(Math.max(0, i - 8), i + point.length + 80).trim();
    const chunk = (window.match(new RegExp(point + '\\s*(?:\\([^)]{0,40}\\)|\\s+is\\s+the\\s+point\\s*\\([^)]{0,40}\\))')) || ['']).shift();
    if (!def.test((chunk || '').trim()) && !defWord.test((chunk || '').trim())) return false;
    const around = s.slice(Math.max(0, i - 40), i + point.length + 40);
    if (/\b(?:lie[s]? on|in the (?:diagram|sketch|figure)|graph|sketch|diagram)\b/i.test(around)) return false;
  }
  return true;
}

function missingPoints(html) {
  if (!figureDrawn(html)) return refersToFigure(html) ? ['(figure)'] : [];
  return namedPoints(html).filter(p => !drawnPoints(html).includes(p) && !definedWithoutDrawing(html, p));
}

function figureFits(html) { return missingPoints(html).length === 0; }


const poolCache = new WeakMap();
function poolFor(db, courseId) {
  const course = courseFor(courseId);
  const cached = poolCache.get(db);
  if (cached && cached.has(course.id)) return cached.get(course.id);
  const members = new Set(catalog.learner(db, course.learnerCourse).topics.map(t => t.id));
  const rows = db.prepare(`
    SELECT n.id, n.number, n.marks, n.answer_type, p.year, p.session, p.paper AS paper_no, k.answer_json
    FROM nsc_practice_leaves n
    JOIN nsc_papers p ON p.id = n.paper_id
    JOIN nsc_answer_keys k ON k.node_id = n.id
    WHERE k.provenance = 'memo' AND n.answer_type IN ('value', 'expression')
    ORDER BY n.id`).all();
  const pool = [];
  for (const row of rows) {
    if (row.year >= nsc.EXAM_FROM_YEAR || row.on_syllabus === 0) continue;
    if (!(row.marks >= 1 && row.marks <= MAX_MARKS)) continue;
    if (coverage.isHeld(row.id)) continue;
    let spec;
    try { spec = JSON.parse(row.answer_json); } catch { continue; }
    if (!spec || spec.checkable === false || spec.vars || spec.label || core.FORMS[spec.type]) continue;
    if (spec.type !== 'num' && spec.type !== 'expr') continue;
    if (!coverage.coversFor(db, row.id).some(id => members.has(id))) continue;
    if (!quiz.paperSolution(db, row.id)) continue;
    const html = quiz.promptHtml(db, row.id);
    const text = plain(html);
    if (!text || text.length > MAX_PROMPT_TEXT || GIVES_ANSWER.test(text)) continue;
    if (!figureFits(html)) continue;
    pool.push({
      id: row.id, kind: spec.type, marks: row.marks,
      label: `${quiz.paperTitle({ session: row.session, year: row.year, paper: row.paper_no })} · Question ${row.number}`,
    });
  }
  const bySize = cached || new Map();
  bySize.set(course.id, pool);
  poolCache.set(db, bySize);
  return pool;
}

/* ---------- the daily pick ---------- */
function rng(seed) {
  let a = crypto.createHash('sha256').update(seed).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// The whole pool in a seeded order for one cycle: every part appears once per cycle, so there
// are no repeats until the pool has been used up. Each cycle reshuffles; a part that would
// close one cycle and open the next is swapped away from the seam.
function cycleOrder(ids, courseId, cycle) {
  const shuffle = c => {
    const out = ids.slice(), next = rng(`potd:${courseId}:${c}`);
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  const order = shuffle(cycle);
  if (cycle > 0 && ids.length > 1 && order[0] === shuffle(cycle - 1)[ids.length - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order;
}
function pickFor(db, courseId, day) {
  const course = courseFor(courseId);
  const pool = poolFor(db, course.id);
  if (!pool.length) return null;
  const ids = pool.map(p => p.id);
  const n = dayNumber(day), cycle = Math.floor(n / ids.length), at = ((n % ids.length) + ids.length) % ids.length;
  const id = cycleOrder(ids, course.id, cycle)[at];
  return pool.find(p => p.id === id);
}

// What anyone may see before answering: the question, never the answer or the memo.
// The paper text carries a little markdown and runs the instruction into the stem; set both right.
function tidyPrompt(html) {
  return String(html)
    .replace(/\*\*([^*<]{1,80})\*\*/g, '<strong>$1</strong>')
    .replace(/\s+(Answer the following)\b/g, '<br>$1')
    // Keep a trailing punctuation mark with the math it follows, so MathJax cannot
    // leave a lone '.' on the next line (as in "the value of $b$.").
    .replace(/(\$[^$]+\$)(\s*)([.,;:!?])/g, '<span class="mjglue">$1$3</span>')
    .replace(/<table\b/g, '<div class="potd-table"><table').replace(/<\/table>/g, '</table></div>');
}

function today(db, courseId, now = Date.now()) {
  const course = courseFor(courseId);
  const day = sastDay(now);
  const part = pickFor(db, course.id, day);
  if (!part) throw fail(503, 'No problem of the day is ready.');
  return {
    course: course.id, courseName: course.name, date: day, id: part.id, label: part.label, marks: part.marks,
    kind: part.kind, prompt: tidyPrompt(quiz.promptHtml(db, part.id)),
    poolSize: poolFor(db, course.id).length,
  };
}

/* ---------- the repair path ---------- */
// Heuristic, no model. The question's tagged topics come from exam-coverage.json (the skill
// type the part tests), then the memo extras. The map is those topics plus everything they
// build on, from the master topic graph and nothing else, foundations first.
// Repair marks: (1) the question's own topic, the first one tagged, and (2) its nearest
// prerequisite: a direct prerequisite that the question also tags, else the direct prerequisite
// whose name shares a word stem with the memo's step descriptions, else the most advanced direct
// prerequisite (the one closest to the question in the course order).
const STOP = new Set(['and', 'the', 'of', 'with', 'for', 'from', 'basic', 'graphs', 'functions', 'equations']);
const stems = name => String(name).toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 5 && !STOP.has(w)).map(w => w.slice(0, 5));

function memoTerms(db, leafId) {
  const row = db.prepare('SELECT answer_json FROM nsc_answer_keys WHERE node_id = ?').get(leafId);
  let spec; try { spec = JSON.parse(row.answer_json); } catch { return ''; }
  const steps = (Array.isArray(spec.steps) ? spec.steps : []).map(s => (s && s.description) || '');
  return steps.join(' ').toLowerCase();
}

function repairPath(db, leafId, courseId) {
  const course = courseFor(courseId);
  const topics = catalog.learner(db, course.learnerCourse).topics;
  const byId = new Map(topics.map(t => [t.id, t]));
  const order = new Map(topics.map((t, i) => [t.id, i]));
  const preOf = id => ((byId.get(id) || {}).pre || []).filter(p => byId.has(p));
  const need = quiz.requiredTopics(db, leafId, new Set(byId.keys()));
  const tagged = [...new Set([...need.own, ...need.extra])].filter(id => byId.has(id));
  if (!tagged.length) return null;
  const primary = tagged[0];
  const keep = new Set(tagged);
  const stack = [...tagged];
  while (stack.length) for (const p of preOf(stack.pop())) if (!keep.has(p)) { keep.add(p); stack.push(p); }
  const depth = new Map();
  const d = id => depth.has(id) ? depth.get(id) : (depth.set(id, 0), depth.set(id, preOf(id).reduce((m, p) => Math.max(m, d(p) + 1), 0)), depth.get(id));
  const ids = [...keep].sort((a, b) => d(a) - d(b) || order.get(a) - order.get(b));

  const direct = preOf(primary);
  let nearest = null, why = null;
  if (direct.length) {
    const alsoTagged = direct.filter(id => tagged.includes(id));
    const terms = memoTerms(db, leafId);
    const scored = direct.map(id => ({ id, score: stems(byId.get(id).name).filter(s => new RegExp('\\b' + s).test(terms)).length })).filter(x => x.score > 0).sort((a, b) => b.score - a.score || order.get(a.id) - order.get(b.id));
    if (alsoTagged.length) { nearest = alsoTagged[0]; why = 'tagged'; }
    else if (scored.length) { nearest = scored[0].id; why = 'memo'; }
    else { nearest = [...direct].sort((a, b) => d(b) - d(a) || order.get(b) - order.get(a))[0]; why = 'nearest'; }
  }
  const repair = ids.filter(id => id === primary || id === nearest);
  const nodes = ids.map(id => {
    const t = byId.get(id), step = repair.indexOf(id);
    return {
      id, name: t.name, unit: t.unit || null, pre: preOf(id).filter(p => keep.has(p)),
      role: id === primary ? 'question' : id === nearest ? 'repair' : tagged.includes(id) ? 'also' : 'base',
      repair: step >= 0, step: step >= 0 ? step + 1 : 0,
    };
  });
  return { course: course.id, primary, nearest, why, repair, total: nodes.length, courseTopics: byId.size, nodes };
}

/* ---------- marking ---------- */
function checkAnswer(db, body, courseId, now = Date.now()) {
  const course = courseFor(courseId);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'Send an answer.');
  const id = body.id;
  if (typeof id !== 'string' || !/^[0-9a-z.-]{1,40}$/.test(id)) throw fail(400, 'Unknown question.');
  if (typeof body.answer !== 'string') throw fail(400, 'Type an answer.');
  const answer = body.answer.trim();
  if (!answer) throw fail(400, 'Type an answer.');
  if (answer.length > MAX_ANSWER || /[\u0000-\u001f]/.test(answer)) throw fail(400, 'That answer is too long or has odd characters.');
  // Only today's question (or yesterday's, for someone who stayed up past midnight) is markable,
  // so this cannot be used to read the memo of any other part.
  const day = sastDay(now), yesterday = sastDay(now - 86400000);
  const live = [pickFor(db, course.id, day), pickFor(db, course.id, yesterday)].filter(Boolean);
  if (!live.some(p => p.id === id)) throw fail(404, 'That is not today’s question.');
  let marked;
  try { marked = keys.markNode(db, id, answer); } catch (err) { throw fail(err.status || 400, err.message); }
  if (marked.err) throw fail(422, String(marked.err));
  if (marked.ok) return { correct: true, marks: (quiz.paperSolution(db, id) || {}).marks || null };
  return {
    correct: false,
    answer: marked.answer || null,
    solution: quiz.paperSolution(db, id),
    repair: repairPath(db, id, course.id),
    // Key ideas below the course this part relies on (offline tags): the result card offers
    // the tagged one first.
    gaps: prereqTags.gapsForNode(id),
  };
}

module.exports = { COURSES, DEFAULT_COURSE, MAX_ANSWER, sastDay, dayNumber, courseFor, poolFor, cycleOrder, pickFor, today, repairPath, checkAnswer, flattenPrompt, namedPoints, drawnPoints, figureDrawn, refersToFigure, definedWithoutDrawing, missingPoints, figureFits, tidyPrompt };
