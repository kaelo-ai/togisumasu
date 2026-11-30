// Admin-only log of "Explain my mistake": one row per /api/ai/explain call (ok or error),
// plus a per-day count of how often the button was offered, so admin can see the
// used-vs-offered rate per topic. Rows hold the learner's answer and the AI's reply
// for review and the PhD explanation-quality rubric; they never hold keys or tokens.
'use strict';

const RATINGS = new Set(['helpful', 'wrong', 'unsure']);
const STATUSES = new Set(['ok', 'error']);
const LIMITS = { question: 1500, answer: 400, given: 300, response: 8000, context: 8000, error: 300 };
const SAST_MS = 2 * 3600e3; // date filters are calendar days in South Africa (UTC+2, no DST)

function schema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_explanations (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at     INTEGER NOT NULL,
      course_id      TEXT,
      unit_id        TEXT,
      topic_id       TEXT,
      question_id    INTEGER,
      node_id        TEXT,
      question_text  TEXT NOT NULL DEFAULT '',
      correct_answer TEXT NOT NULL DEFAULT '',
      student_answer TEXT NOT NULL DEFAULT '',
      gave_up        INTEGER NOT NULL DEFAULT 0,
      explain_used   INTEGER NOT NULL DEFAULT 1,
      prompt_version TEXT NOT NULL,
      prompt_hash    TEXT,
      provider       TEXT,
      model          TEXT,
      latency_ms     INTEGER,
      input_tokens   INTEGER,
      output_tokens  INTEGER,
      status         TEXT NOT NULL CHECK (status IN ('ok', 'error')),
      error          TEXT,
      response_text  TEXT NOT NULL DEFAULT '',
      context_text   TEXT NOT NULL DEFAULT '',
      rating         TEXT CHECK (rating IN ('helpful', 'wrong', 'unsure')),
      rating_note    TEXT,
      rated_by       INTEGER,
      rated_at       INTEGER
    );
    CREATE INDEX IF NOT EXISTS ai_explanations_created ON ai_explanations(created_at DESC);
    CREATE INDEX IF NOT EXISTS ai_explanations_topic ON ai_explanations(course_id, topic_id);
    CREATE INDEX IF NOT EXISTS ai_explanations_user ON ai_explanations(user_id);
    CREATE TABLE IF NOT EXISTS ai_explain_offers (
      user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day       TEXT NOT NULL,
      course_id TEXT NOT NULL DEFAULT '',
      unit_id   TEXT,
      topic_id  TEXT NOT NULL DEFAULT '',
      offers    INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day, course_id, topic_id)
    );
  `);
}

const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const strip = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const idOk = v => typeof v === 'string' && /^[\w.-]{1,80}$/.test(v) ? v : null;
const intOk = v => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const sastDay = ms => new Date(ms + SAST_MS).toISOString().slice(0, 10);

function unitFor(db, courseId, topicId) {
  if (!topicId) return null;
  try {
    const row = courseId
      ? db.prepare('SELECT unit_id FROM course_topics WHERE course_id = ? AND topic_id = ?').get(courseId, topicId)
      : null;
    return row ? row.unit_id : (db.prepare('SELECT unit_id FROM topics WHERE id = ?').get(topicId) || {}).unit_id || null;
  } catch { return null; }
}

// Remove anything that looks like a credential before an error message is stored.
function redact(text, secrets = []) {
  let t = String(text || '');
  for (const s of secrets) if (s && s.length >= 6) t = t.split(s).join('[redacted]');
  return t.replace(/\b(sk|ak|pk|rk)-[A-Za-z0-9_-]{6,}/g, '[redacted]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]');
}

function record(db, e) {
  const courseId = idOk(e.courseId), topicId = idOk(e.topicId);
  const info = db.prepare(`INSERT INTO ai_explanations
    (user_id, created_at, course_id, unit_id, topic_id, question_id, node_id, question_text, correct_answer, student_answer,
     gave_up, explain_used, prompt_version, prompt_hash, provider, model, latency_ms, input_tokens, output_tokens,
     status, error, response_text, context_text)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    Number(e.userId), Number(e.createdAt) || Date.now(), courseId, unitFor(db, courseId, topicId), topicId,
    intOk(e.questionId), idOk(e.nodeId),
    clip(strip(e.question), LIMITS.question), clip(strip(e.correctAnswer), LIMITS.answer), clip(strip(e.studentAnswer), LIMITS.given),
    e.gaveUp ? 1 : 0, String(e.promptVersion || 'unknown'), e.promptHash || null, e.provider || null, e.model || null,
    e.latencyMs == null ? null : Math.round(e.latencyMs),
    Number.isFinite(e.inputTokens) ? e.inputTokens : null, Number.isFinite(e.outputTokens) ? e.outputTokens : null,
    e.status === 'ok' ? 'ok' : 'error', e.error ? clip(redact(e.error, e.secrets), LIMITS.error) : null,
    clip(e.response, LIMITS.response), clip(e.context, LIMITS.context),
  );
  return Number(info.lastInsertRowid);
}

function recordOffer(db, userId, { courseId, topicId }, now = Date.now()) {
  const c = idOk(courseId) || '', t = idOk(topicId) || '';
  db.prepare(`INSERT INTO ai_explain_offers (user_id, day, course_id, unit_id, topic_id, offers) VALUES (?, ?, ?, ?, ?, 1)
    ON CONFLICT(user_id, day, course_id, topic_id) DO UPDATE SET offers = offers + 1`)
    .run(Number(userId), sastDay(now), c, unitFor(db, c || null, t || null), t);
}

/* ---------------- admin queries ---------------- */

function parseDay(s, end) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return null;
  const ms = Date.parse(s + 'T00:00:00Z');
  if (!Number.isFinite(ms)) return null;
  return ms - SAST_MS + (end ? 86400e3 : 0);
}

// Shared WHERE for list, aggregate and export. `alias` is the explanations table alias.
function filters(input = {}, alias = 'e') {
  const where = [], params = [], f = {};
  const col = c => `${alias}.${c}`;
  for (const [key, c] of [['course', 'course_id'], ['unit', 'unit_id'], ['topic', 'topic_id']]) {
    const v = idOk(input[key]); if (v) { where.push(`${col(c)} = ?`); params.push(v); f[key] = v; }
  }
  const user = String(input.user || '').trim().slice(0, 200);
  if (user) {
    if (/^\d+$/.test(user)) { where.push(`${col('user_id')} = ?`); params.push(Number(user)); }
    else { where.push(`${col('user_id')} IN (SELECT id FROM users WHERE email LIKE ? OR name LIKE ?)`); params.push(`%${user}%`, `%${user}%`); }
    f.user = user;
  }
  const from = parseDay(input.from, false), to = parseDay(input.to, true);
  if (from != null) { where.push(`${col('created_at')} >= ?`); params.push(from); f.from = input.from; }
  if (to != null) { where.push(`${col('created_at')} < ?`); params.push(to); f.to = input.to; }
  if (STATUSES.has(input.status)) { where.push(`${col('status')} = ?`); params.push(input.status); f.status = input.status; }
  const version = String(input.version || '').trim().slice(0, 80);
  if (version) { where.push(`${col('prompt_version')} = ?`); params.push(version); f.version = version; }
  if (input.rating === 'none') { where.push(`${col('rating')} IS NULL`); f.rating = 'none'; }
  else if (RATINGS.has(input.rating)) { where.push(`${col('rating')} = ?`); params.push(input.rating); f.rating = input.rating; }
  return { clause: where.length ? 'WHERE ' + where.join(' AND ') : '', params, applied: f, from, to };
}

const LIST_COLS = `e.id, e.user_id, e.created_at, e.course_id, e.unit_id, e.topic_id, e.question_id, e.node_id, e.question_text,
  e.correct_answer, e.student_answer, e.gave_up, e.explain_used, e.prompt_version, e.prompt_hash, e.provider, e.model, e.latency_ms,
  e.input_tokens, e.output_tokens, e.status, e.error, e.rating, e.rating_note, e.rated_at,
  u.name AS user_name, u.email AS user_email, t.name AS topic_name, c.name AS course_name`;
const JOINS = `LEFT JOIN users u ON u.id = e.user_id LEFT JOIN topics t ON t.id = e.topic_id LEFT JOIN courses c ON c.id = e.course_id`;

function shape(r, full) {
  const o = {
    id: r.id, createdAt: r.created_at, user: { id: r.user_id, name: r.user_name, email: r.user_email },
    courseId: r.course_id, courseName: r.course_name || null, unitId: r.unit_id, topicId: r.topic_id, topicName: r.topic_name || null,
    questionId: r.question_id, nodeId: r.node_id, question: r.question_text, correctAnswer: r.correct_answer, studentAnswer: r.student_answer,
    gaveUp: !!r.gave_up, explainUsed: !!r.explain_used, promptVersion: r.prompt_version, promptHash: r.prompt_hash,
    provider: r.provider, model: r.model, latencyMs: r.latency_ms, inputTokens: r.input_tokens, outputTokens: r.output_tokens,
    status: r.status, error: r.error, rating: r.rating, ratingNote: r.rating_note, ratedAt: r.rated_at,
  };
  if (full) { o.response = r.response_text; o.context = r.context_text; }
  else o.responsePreview = clip(r.response_text, 220);
  return o;
}

function joinsOk(db) {
  try { db.prepare('SELECT 1 FROM courses LIMIT 1').get(); return JOINS; }
  catch { return 'LEFT JOIN users u ON u.id = e.user_id LEFT JOIN topics t ON t.id = e.topic_id LEFT JOIN (SELECT NULL AS id, NULL AS name) c ON 0'; }
}

function list(db, input = {}) {
  const f = filters(input);
  const limit = Math.min(100, Math.max(1, Number(input.limit) || 25));
  const offset = Math.min(1e6, Math.max(0, Number(input.offset) || 0));
  const total = db.prepare(`SELECT COUNT(*) AS n FROM ai_explanations e ${f.clause}`).get(...f.params).n;
  const rows = db.prepare(`SELECT ${LIST_COLS}, e.response_text FROM ai_explanations e ${joinsOk(db)} ${f.clause}
    ORDER BY e.created_at DESC, e.id DESC LIMIT ? OFFSET ?`).all(...f.params, limit, offset);
  return { items: rows.map(r => shape(r, false)), total, limit, offset, filters: f.applied, facets: facets(db) };
}

// Filter choices: only values that occur in the log (plus offers), with names.
function facets(db) {
  const all = sql => { try { return db.prepare(sql).all(); } catch { return []; } };
  return {
    courses: all(`SELECT x.id, c.name FROM (SELECT course_id AS id FROM ai_explanations UNION SELECT course_id FROM ai_explain_offers) x
      LEFT JOIN courses c ON c.id = x.id WHERE x.id IS NOT NULL AND x.id != '' ORDER BY x.id`),
    units: all(`SELECT x.id, u.name FROM (SELECT unit_id AS id FROM ai_explanations UNION SELECT unit_id FROM ai_explain_offers) x
      LEFT JOIN units u ON u.id = x.id WHERE x.id IS NOT NULL AND x.id != '' ORDER BY x.id`),
    topics: all(`SELECT x.id, t.name FROM (SELECT topic_id AS id FROM ai_explanations UNION SELECT topic_id FROM ai_explain_offers) x
      LEFT JOIN topics t ON t.id = x.id WHERE x.id IS NOT NULL AND x.id != '' ORDER BY t.name, x.id`),
    versions: all('SELECT DISTINCT prompt_version AS id FROM ai_explanations ORDER BY prompt_version').map(r => r.id),
  };
}

function get(db, id) {
  const r = db.prepare(`SELECT ${LIST_COLS}, e.response_text, e.context_text FROM ai_explanations e ${joinsOk(db)} WHERE e.id = ?`).get(Number(id));
  return r ? shape(r, true) : null;
}

// Exports leave out learners' names and emails by default and carry only the learner ID
// (the account's numeric id). An admin can ask for identities with ?identities=1.
const wantsIdentities = input => ['1', 'true', 'yes'].includes(String(input.identities || '').toLowerCase());

function exportRows(db, input = {}, max = 5000) {
  const f = filters(input);
  const withIds = wantsIdentities(input);
  return db.prepare(`SELECT ${LIST_COLS}, e.response_text, e.context_text FROM ai_explanations e ${joinsOk(db)} ${f.clause}
    ORDER BY e.created_at DESC, e.id DESC LIMIT ?`).all(...f.params, max).map(r => {
    const { user, ...rest } = shape(r, true);
    return withIds ? { learnerId: user.id, learnerName: user.name, learnerEmail: user.email, ...rest } : { learnerId: user.id, ...rest };
  });
}

const CSV_COLS = ['id', 'createdAt', 'learnerId', 'courseId', 'unitId', 'topicId', 'topicName', 'questionId', 'nodeId',
  'question', 'correctAnswer', 'studentAnswer', 'gaveUp', 'explainUsed', 'promptVersion', 'promptHash', 'provider', 'model', 'latencyMs',
  'inputTokens', 'outputTokens', 'status', 'error', 'rating', 'ratingNote', 'response', 'context'];
function csv(rows, { identities = false } = {}) {
  const cols = identities ? [...CSV_COLS.slice(0, 3), 'learnerName', 'learnerEmail', ...CSV_COLS.slice(3)] : CSV_COLS;
  const cell = v => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheet formulas inert
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const flat = r => ({ ...r, createdAt: new Date(r.createdAt).toISOString() });
  return [cols.join(','), ...rows.map(r => { const x = flat(r); return cols.map(c => cell(x[c])).join(','); })].join('\r\n') + '\r\n';
}

// Per-topic counts: explains, errors, error rate, ratings, and the used rate
// (successful explains / times the button was offered) when offers were recorded.
function aggregate(db, input = {}) {
  const f = filters(input);
  const rows = db.prepare(`SELECT e.course_id, e.unit_id, e.topic_id, t.name AS topic_name, COUNT(*) AS explains,
      SUM(e.status = 'error') AS errors, SUM(e.status = 'ok') AS ok, COUNT(DISTINCT e.user_id) AS learners,
      SUM(e.rating = 'helpful') AS helpful, SUM(e.rating = 'wrong') AS wrong, SUM(e.rating = 'unsure') AS unsure,
      ROUND(AVG(CASE WHEN e.status = 'ok' THEN e.latency_ms END)) AS avg_latency_ms
    FROM ai_explanations e LEFT JOIN topics t ON t.id = e.topic_id ${f.clause}
    GROUP BY e.course_id, e.topic_id ORDER BY explains DESC, e.topic_id`).all(...f.params);
  // Offers use the same filters where they apply (no status, version or rating on offers).
  const ow = [], op = [];
  for (const [key, c] of [['course', 'course_id'], ['unit', 'unit_id'], ['topic', 'topic_id']]) {
    const v = idOk(input[key]); if (v) { ow.push(`o.${c} = ?`); op.push(v); }
  }
  const user = String(input.user || '').trim().slice(0, 200);
  if (user) {
    if (/^\d+$/.test(user)) { ow.push('o.user_id = ?'); op.push(Number(user)); }
    else { ow.push('o.user_id IN (SELECT id FROM users WHERE email LIKE ? OR name LIKE ?)'); op.push(`%${user}%`, `%${user}%`); }
  }
  if (f.from != null) { ow.push('o.day >= ?'); op.push(sastDay(f.from)); }
  if (f.to != null) { ow.push('o.day < ?'); op.push(sastDay(f.to)); }
  const offers = new Map(db.prepare(`SELECT o.course_id, o.topic_id, SUM(o.offers) AS n FROM ai_explain_offers o
    ${ow.length ? 'WHERE ' + ow.join(' AND ') : ''} GROUP BY o.course_id, o.topic_id`).all(...op)
    .map(r => [`${r.course_id}|${r.topic_id}`, r.n]));
  const rate = (a, b) => b ? Math.round((a / b) * 1000) / 1000 : null;
  const items = rows.map(r => {
    const offered = offers.get(`${r.course_id || ''}|${r.topic_id || ''}`) || 0;
    offers.delete(`${r.course_id || ''}|${r.topic_id || ''}`);
    return {
      courseId: r.course_id, unitId: r.unit_id, topicId: r.topic_id, topicName: r.topic_name, explains: r.explains, ok: r.ok, errors: r.errors,
      errorRate: rate(r.errors, r.explains), learners: r.learners, offered, usedRate: offered ? rate(Math.min(r.ok, offered), offered) : null,
      ratings: { helpful: r.helpful || 0, wrong: r.wrong || 0, unsure: r.unsure || 0 }, avgLatencyMs: r.avg_latency_ms,
    };
  });
  // Topics where the button was offered but never used.
  for (const [k, n] of offers) {
    const [courseId, topicId] = k.split('|');
    let topicName = null;
    try { topicName = topicId ? (db.prepare('SELECT name FROM topics WHERE id = ?').get(topicId) || {}).name || null : null; } catch { /* name is optional */ }
    items.push({ courseId: courseId || null, unitId: null, topicId: topicId || null, topicName, explains: 0, ok: 0, errors: 0,
      errorRate: null, learners: 0, offered: n, usedRate: 0, ratings: { helpful: 0, wrong: 0, unsure: 0 }, avgLatencyMs: null });
  }
  const tot = items.reduce((m, x) => (m.explains += x.explains, m.ok += x.ok, m.errors += x.errors, m.offered += x.offered, m), { explains: 0, ok: 0, errors: 0, offered: 0 });
  tot.errorRate = rate(tot.errors, tot.explains);
  tot.usedRate = tot.offered ? rate(Math.min(tot.ok, tot.offered), tot.offered) : null;
  return { items, totals: tot, filters: f.applied };
}

function rate(db, id, { rating, note }, adminId) {
  const r = rating == null || rating === '' ? null : String(rating);
  if (r !== null && !RATINGS.has(r)) throw Object.assign(new Error('Rating must be helpful, wrong or unsure.'), { status: 400 });
  const info = db.prepare('UPDATE ai_explanations SET rating = ?, rating_note = ?, rated_by = ?, rated_at = ? WHERE id = ?')
    .run(r, note == null ? null : clip(String(note).trim(), 1000) || null, r || note ? Number(adminId) : null, r || note ? Date.now() : null, Number(id));
  return info.changes ? get(db, id) : null;
}

module.exports = { wantsIdentities, schema, record, recordOffer, list, facets, get, exportRows, csv, aggregate, rate, redact, filters, RATINGS, LIMITS, sastDay };
