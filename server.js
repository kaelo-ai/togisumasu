// Togisumasu — self-hosted practice server.
// Zero npm dependencies: Node's built-in http, crypto and sqlite modules.
// Serves the single-page app from ./public and a small JSON API for accounts, progress and questions.
'use strict';
require('./env.js');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ai = require('./ai.js');
const core = require('./public/core.js');
const bank = require('./questions.js');
const tutorContext = require('./tutor-context.js');
const skillsReview = require('./skills-review.js');
const aiLog = require('./ai-log.js');
const catalog = require('./catalog.js');
const quizEngine = require('./quiz.js');
const examStyle = require('./exam-style.js');
const keys = require('./keys.js');
const email = require('./email.js');
const potd = require('./potd.js');
const adminGraph = require('./admin-graph.js');

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 30);
// 'auto' sets Secure on the cookie when the request arrived over HTTPS (directly or via a proxy header).
const COOKIE_SECURE = (process.env.COOKIE_SECURE || 'auto').toLowerCase();
const TRUST_PROXY = /^(1|true|yes)$/i.test(process.env.TRUST_PROXY || '');
const ALLOW_REGISTRATION = !/^(0|false|no)$/i.test(process.env.ALLOW_REGISTRATION || 'true');
// Email verification is required only when a verification email can actually reach people.
// REQUIRE_EMAIL_VERIFICATION=true|false overrides; unset means: required unless the sender
// is Resend's test address, which only delivers to the account owner (see email.canReachAnyone).
function verificationRequired() {
  const v = String(process.env.REQUIRE_EMAIL_VERIFICATION || '').trim().toLowerCase();
  if (/^(1|true|yes)$/.test(v)) return true;
  if (/^(0|false|no)$/.test(v)) return false;
  return email.canReachAnyone();
}
const ADMIN_EMAILS = String(process.env.ADMIN_EMAIL || '')
  .split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
const BASE_PATH = normalizeBasePath(process.env.BASE_PATH || '');
const APP_BASE_URL = String(process.env.APP_BASE_URL || '').replace(/\/$/, '');
const VERIFY_MS = 24 * 60 * 60 * 1000;
const RESET_MS = 60 * 60 * 1000;

function normalizeBasePath(p) {
  p = String(p || '').trim();
  if (!p || p === '/') return '';
  if (!p.startsWith('/')) p = '/' + p;
  return p.replace(/\/$/, '');
}

// Public links in emails. APP_BASE_URL is the origin (and may already include BASE_PATH).
function publicUrl(pathname) {
  const origin = APP_BASE_URL || `http://localhost:${PORT}`;
  const prefix = BASE_PATH;
  const root = prefix && (origin === prefix || origin.endsWith(prefix)) ? origin : origin + prefix;
  if (!pathname.startsWith('/')) pathname = '/' + pathname;
  return root + pathname;
}
const MAX_BODY = 1024 * 1024; // 1 MB is far more than a progress document needs
const AI = ai.loadConfig(); // operator-supplied LLM key and provider; learners never see it

/* ---------------- database ---------------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'togisumasu.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    email      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name       TEXT NOT NULL,
    pass_hash  TEXT NOT NULL,
    role       TEXT NOT NULL DEFAULT 'student',
    status     TEXT NOT NULL DEFAULT 'active',
    email_verified_at INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS progress (
    user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data       TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS review_log (
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic     TEXT NOT NULL,
    t         INTEGER NOT NULL,
    kind      INTEGER NOT NULL,
    rating    INTEGER NOT NULL,
    state     INTEGER NOT NULL,
    elapsed   REAL,
    scheduled REAL,
    ms        INTEGER,
    weight    REAL,
    mode      TEXT,
    applied   INTEGER,
    PRIMARY KEY (user_id, topic, t, kind)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS ai_usage (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day     TEXT NOT NULL,
    count   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
  );
  CREATE TABLE IF NOT EXISTS admin_audit (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id    INTEGER NOT NULL,
    admin_email TEXT NOT NULL,
    action      TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id   TEXT,
    detail      TEXT,
    created_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS admin_audit_created ON admin_audit(created_at DESC);
  CREATE TABLE IF NOT EXISTS email_tokens (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    used_at    INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS email_tokens_user ON email_tokens(user_id, type);
`);
for (const [name, declaration] of [
  ['role', "role TEXT NOT NULL DEFAULT 'student'"],
  ['status', "status TEXT NOT NULL DEFAULT 'active'"],
  ['email_verified_at', 'email_verified_at INTEGER'],
]) {
  const cols = db.prepare('PRAGMA table_info(users)').all();
  if (!cols.some(c => c.name === name)) {
    db.exec(`ALTER TABLE users ADD COLUMN ${declaration}`);
    if (name === 'email_verified_at') {
      // Accounts that existed before verification was added keep working.
      db.prepare('UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL').run();
    }
  }
}
bank.init(db);
aiLog.schema(db);
bank.seed(db, Number(process.env.QUESTION_SEED_PER_SKILL || 8));
const q = {
  userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  userById: db.prepare('SELECT id, email, name, role, status, created_at, email_verified_at FROM users WHERE id = ?'),
  insertUser: db.prepare('INSERT INTO users (email, name, pass_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'),
  markVerified: db.prepare('UPDATE users SET email_verified_at = ? WHERE id = ?'),
  insertToken: db.prepare('INSERT INTO email_tokens (user_id, type, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)'),
  tokenByHash: db.prepare('SELECT * FROM email_tokens WHERE token_hash = ?'),
  consumeToken: db.prepare('UPDATE email_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL'),
  invalidateTokens: db.prepare('UPDATE email_tokens SET used_at = ? WHERE user_id = ? AND type = ? AND used_at IS NULL'),
  insertSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
  sessionByHash: db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?'),
  deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
  deleteSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
  deleteExpired: db.prepare('DELETE FROM sessions WHERE expires_at < ?'),
  setRole: db.prepare('UPDATE users SET role = ? WHERE id = ?'),
  setStatus: db.prepare('UPDATE users SET status = ? WHERE id = ?'),
  setName: db.prepare('UPDATE users SET name = ? WHERE id = ?'),
  setPassword: db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?'),
  promoteByEmail: db.prepare("UPDATE users SET role = 'admin' WHERE email = ?"),
  getProgress: db.prepare('SELECT data, updated_at FROM progress WHERE user_id = ?'),
  aiUsage: db.prepare('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?'),
  aiBump: db.prepare(`INSERT INTO ai_usage (user_id, day, count) VALUES (?, ?, 1)
    ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1`),
  putProgress: db.prepare(`INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`),
  auditWrite: db.prepare(`INSERT INTO admin_audit
    (admin_id, admin_email, action, target_type, target_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`),
};
for (const email of ADMIN_EMAILS) q.promoteByEmail.run(email);
setInterval(() => q.deleteExpired.run(Date.now()), 60 * 60 * 1000).unref();

/* ---------------- passwords and sessions ---------------- */
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}
function verifyPassword(password, stored) {
  const [alg, N, r, p, saltB64, keyB64] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64');
  const key = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, { N: +N, r: +r, p: +p });
  return crypto.timingSafeEqual(key, expected);
}
// Spend the same time on unknown emails so response times don't reveal which accounts exist.
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  q.insertSession.run(sha256(token), userId, Date.now() + SESSION_DAYS * 86400e3);
  return token; // only the hash is stored, so a leaked database cannot be used to log in
}
function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function isHttps(req) {
  if (req.socket.encrypted) return true;
  return TRUST_PROXY && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}
function sessionCookie(req, token, maxAgeSec) {
  const secure = COOKIE_SECURE === 'true' || (COOKIE_SECURE === 'auto' && isHttps(req));
  const cookiePath = BASE_PATH || '/';
  return `sid=${token}; Path=${cookiePath}; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}
function currentUser(req) {
  const token = parseCookies(req).sid;
  if (!token) return null;
  const row = q.sessionByHash.get(sha256(token));
  if (!row) return null;
  if (row.expires_at < Date.now()) { q.deleteSession.run(sha256(token)); return null; }
  const user = q.userById.get(row.user_id);
  if (!user || user.status !== 'active') { q.deleteSession.run(sha256(token)); return null; }
  return user;
}

/* ---------------- tiny rate limiter for login and registration ---------------- */
const attempts = new Map(); // key -> [timestamps]
function rateLimited(key, limit = 10, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const list = (attempts.get(key) || []).filter(t => now - t < windowMs);
  list.push(now);
  attempts.set(key, list);
  return list.length > limit;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of attempts) if (v.every(t => now - t > 600000)) attempts.delete(k); }, 600000).unref();
function clientIp(req) {
  if (TRUST_PROXY && req.headers['x-forwarded-for']) return String(req.headers['x-forwarded-for']).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

/* ---------------- http helpers ---------------- */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com data:",
    "img-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
};
function send(res, status, body, headers = {}) {
  const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(isJson ? JSON.stringify(body) : body);
}
function readJson(req, maxBody = MAX_BODY) {
  return new Promise((resolve, reject) => {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return reject(Object.assign(new Error('Send JSON'), { status: 415 }));
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > maxBody) { reject(Object.assign(new Error('Too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = u => ({
  id: u.id, email: u.email, name: u.name, role: u.role,
  emailVerified: u.email_verified_at != null,
});

function issueToken(userId, type, ttlMs) {
  q.invalidateTokens.run(Date.now(), userId, type);
  const raw = crypto.randomBytes(32).toString('base64url');
  q.insertToken.run(userId, type, sha256(raw), Date.now() + ttlMs, Date.now());
  return raw;
}

function readToken(raw, type) {
  const token = String(raw || '').trim();
  if (!token) return null;
  const row = q.tokenByHash.get(sha256(token));
  if (!row || row.type !== type || row.used_at != null || row.expires_at < Date.now()) return null;
  return row;
}

function consumeToken(row) {
  const info = q.consumeToken.run(Date.now(), row.id);
  return info.changes > 0;
}

function fireAndForget(label, promise) {
  Promise.resolve(promise).catch(err => console.error(label + ':', err.message || err));
}

async function deliverVerification(user) {
  const raw = issueToken(user.id, 'verify', VERIFY_MS);
  await email.sendVerification({
    to: user.email,
    name: user.name,
    url: publicUrl('/verify?token=' + raw),
    expiresIn: '24 hours',
    idempotencyKey: `verify-email/${user.id}/${sha256(raw).slice(0, 16)}`,
  });
}

async function deliverReset(user) {
  const raw = issueToken(user.id, 'reset', RESET_MS);
  await email.sendPasswordReset({
    to: user.email,
    name: user.name,
    url: publicUrl('/reset-password?token=' + raw),
    expiresIn: '1 hour',
    idempotencyKey: `password-reset/${user.id}/${sha256(raw).slice(0, 16)}`,
  });
}

async function deliverWelcome(user) {
  await email.sendWelcome({
    to: user.email,
    name: user.name,
    url: publicUrl('/'),
    idempotencyKey: `welcome-email/${user.id}`,
  });
}

/* ---------------- admin ---------------- */
function audit(admin, action, targetType, targetId, detail) {
  q.auditWrite.run(
    admin.id, admin.email, action, targetType,
    targetId == null ? null : String(targetId),
    detail == null ? null : JSON.stringify(detail),
    Date.now(),
  );
}
function activeAdminCount() {
  return db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'").get().n;
}
function isLastActiveAdmin(user) {
  return user.role === 'admin' && user.status === 'active' && activeAdminCount() <= 1;
}
function adminUser(u) {
  return {
    id: u.id, email: u.email, name: u.name, role: u.role, status: u.status,
    createdAt: u.created_at, sessions: u.sessions == null ? undefined : u.sessions,
    progressAt: u.progress_at == null ? undefined : u.progress_at,
  };
}
function clampInt(value, min, max, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback;
}
function emptyProgress() {
  const now = Date.now();
  return { skills: {}, log: {}, t: now, qz: { recent: [], last: 0, hist: [] }, qzByCourse: {}, seen: {}, resetAt: now };
}
function readProgress(userId) {
  const row = q.getProgress.get(userId);
  if (!row) return emptyProgress();
  try {
    const data = JSON.parse(row.data);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : emptyProgress();
  } catch (err) {
    return emptyProgress();
  }
}
function resetProgress(userId, scope, value) {
  const now = Date.now();
  let data = readProgress(userId);
  let ids = null;
  let removed = 0;
  if (scope === 'skill') {
    ids = new Set([value]);
  } else if (scope === 'unit') {
    ids = new Set(bank.skills().filter(s => s.unit === value).map(s => s.id));
  }
  if (scope === 'all') {
    removed = Object.keys(data.skills || {}).length;
    data = emptyProgress();
  } else {
    if (!data.skills || typeof data.skills !== 'object' || Array.isArray(data.skills)) data.skills = {};
    if (!data.seen || typeof data.seen !== 'object' || Array.isArray(data.seen)) data.seen = {};
    for (const id of ids) {
      if (Object.prototype.hasOwnProperty.call(data.skills, id)) removed++;
      delete data.skills[id];
      delete data.seen[id];
    }
    if (data.qz && Array.isArray(data.qz.recent)) data.qz.recent = data.qz.recent.filter(id => !ids.has(id));
    if (data.qzByCourse && typeof data.qzByCourse === 'object') {
      for (const courseId of Object.keys(data.qzByCourse)) {
        const q = data.qzByCourse[courseId];
        if (q && Array.isArray(q.recent)) q.recent = q.recent.filter(id => !ids.has(id));
      }
    }
    data.t = now;
    data.resetAt = now;
  }
  q.putProgress.run(userId, JSON.stringify(data), now);
  q.deleteSessions.run(userId);
  return { ok: true, scope, target: scope === 'all' ? null : value, removed, resetAt: data.resetAt };
}

async function adminApi(req, res, url, admin) {
  const route = `${req.method} ${url.pathname}`;

  if (route === 'GET /api/admin/skills') return send(res, 200, { items: bank.skills(), units: bank.units() });

  if (route === 'GET /api/admin/catalog') return send(res, 200, catalog.admin(db));

  // The engine as one graph (TOG-53): nodes Grade 9-12 with the hidden Key ideas, both link kinds,
  // a node's detail, and one learner's state on it. Read only.
  if (route === 'GET /api/admin/graph') return send(res, 200, adminGraph.graph(db));
  const graphNodeMatch = url.pathname.match(/^\/api\/admin\/graph\/node\/([a-z0-9-]{1,80})$/);
  if (graphNodeMatch && req.method === 'GET') {
    const detail = adminGraph.node(db, graphNodeMatch[1]);
    return detail ? send(res, 200, detail) : send(res, 404, { error: 'Unknown node.' });
  }
  if (route === 'GET /api/admin/graph/learner') {
    const userId = Number(url.searchParams.get('user'));
    const target = Number.isInteger(userId) ? q.userById.get(userId) : null;
    if (!target) return send(res, 404, { error: 'Unknown user.' });
    const row = q.getProgress.get(target.id);
    const courseId = String(url.searchParams.get('course') || 'gr12-caps');
    const overlay = adminGraph.learnerOverlay(db, readProgress(target.id), courseId, Date.now());
    audit(admin, 'graph.learner', 'user', target.id, { course: courseId });
    return send(res, 200, { user: { id: target.id, name: target.name }, updatedAt: row ? row.updated_at : null, ...overlay });
  }

  // Skill review: Kaelo approves, edits or rejects the proposed NSC skill taxonomy.
  if (route === 'GET /api/admin/skill-review') {
    const topics = db.prepare(`SELECT t.id, t.name, ct.unit_id AS unit FROM course_topics ct JOIN topics t ON t.id = ct.topic_id
      JOIN course_units cu ON cu.course_id = ct.course_id AND cu.unit_id = ct.unit_id
      WHERE ct.course_id = 'gr12-caps' AND t.status = 'active' ORDER BY cu.position, ct.position`).all();
    return send(res, 200, { items: skillsReview.list(db), topics });
  }
  if (route === 'GET /api/admin/skill-review.md') {
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': 'attachment; filename="skills-review.md"', 'Cache-Control': 'no-store' });
    return res.end(skillsReview.markdown(db) + '\n');
  }
  if (route === 'GET /api/admin/skill-review.json') return send(res, 200, { decisions: skillsReview.exportDecisions(db) });
  const skillReviewMatch = url.pathname.match(/^\/api\/admin\/skill-review\/([a-z0-9.-]{1,80})$/);
  if (skillReviewMatch && req.method === 'PATCH') {
    const body = await readJson(req);
    const item = skillsReview.update(db, skillReviewMatch[1], body || {}, admin.id);
    audit(admin, 'skill.review', 'skill', item.id, { status: item.status, topicId: item.topicOverride || undefined, name: item.name !== item.bankName ? item.name : undefined });
    return send(res, 200, { item });
  }

  // AI explanations log ("Explain my mistake"): review, rate and export.
  if (route === 'GET /api/admin/ai-explanations') {
    return send(res, 200, aiLog.list(db, Object.fromEntries(url.searchParams)));
  }
  if (route === 'GET /api/admin/ai-explanations/summary') {
    return send(res, 200, aiLog.aggregate(db, Object.fromEntries(url.searchParams)));
  }
  if (route === 'GET /api/admin/ai-explanations/export') {
    const params = Object.fromEntries(url.searchParams);
    const rows = aiLog.exportRows(db, params);
    const identities = aiLog.wantsIdentities(params);
    audit(admin, 'ai.export', 'ai_explanations', null, { rows: rows.length, format: params.format === 'csv' ? 'csv' : 'json', identities });
    const stamp = new Date().toISOString().slice(0, 10);
    if (params.format === 'csv') {
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="ai-explanations-${stamp}.csv"`, 'Cache-Control': 'no-store' });
      return res.end(aiLog.csv(rows, { identities }));
    }
    return send(res, 200, { exportedAt: Date.now(), count: rows.length, identities, items: rows }, { 'Content-Disposition': `attachment; filename="ai-explanations-${stamp}.json"` });
  }
  const aiExplMatch = url.pathname.match(/^\/api\/admin\/ai-explanations\/(\d{1,12})$/);
  if (aiExplMatch && req.method === 'GET') {
    const item = aiLog.get(db, aiExplMatch[1]);
    return item ? send(res, 200, { item }) : send(res, 404, { error: 'Explanation not found.' });
  }
  if (aiExplMatch && req.method === 'PATCH') {
    const body = await readJson(req);
    const item = aiLog.rate(db, aiExplMatch[1], body || {}, admin.id);
    if (!item) return send(res, 404, { error: 'Explanation not found.' });
    audit(admin, 'ai.rate', 'ai_explanation', item.id, { rating: item.rating });
    return send(res, 200, { item });
  }

  if (route === 'POST /api/admin/units') {
    const body = await readJson(req);
    const unit = catalog.createUnit(db, body || {});
    audit(admin, 'unit.create', 'unit', unit.id, { name: unit.name });
    return send(res, 201, { unit });
  }

  const unitMatch = url.pathname.match(/^\/api\/admin\/units\/([A-Za-z0-9_-]+)$/);
  if (unitMatch) {
    const id = unitMatch[1];
    if (req.method === 'PATCH') {
      const body = await readJson(req);
      const unit = catalog.updateUnit(db, id, body || {});
      if (!unit) return send(res, 404, { error: 'Unit not found.' });
      audit(admin, 'unit.update', 'unit', id, { name: unit.name });
      return send(res, 200, { unit });
    }
    if (req.method === 'DELETE') {
      if (!catalog.deleteUnit(db, id)) return send(res, 404, { error: 'Unit not found.' });
      audit(admin, 'unit.delete', 'unit', id);
      return send(res, 200, { ok: true });
    }
  }

  if (route === 'POST /api/admin/topics') {
    const body = await readJson(req);
    const topic = catalog.createTopic(db, body || {});
    audit(admin, 'topic.create', 'topic', topic.id, { unitId: topic.unit_id, name: topic.name });
    return send(res, 201, { ok: true });
  }

  const topicMatch = url.pathname.match(/^\/api\/admin\/topics\/([a-z0-9-]+)$/);
  if (topicMatch) {
    const id = topicMatch[1];
    if (req.method === 'PATCH') {
      const body = await readJson(req);
      const topic = catalog.updateTopic(db, id, body || {});
      if (!topic) return send(res, 404, { error: 'Topic not found.' });
      audit(admin, 'topic.update', 'topic', id, { unitId: topic.unit_id, name: topic.name, status: topic.status });
      return send(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      if (!catalog.deleteTopic(db, id)) return send(res, 404, { error: 'Topic not found.' });
      audit(admin, 'topic.delete', 'topic', id);
      return send(res, 200, { ok: true });
    }
  }

  if (route === 'GET /api/admin/users') {
    const status = String(url.searchParams.get('status') || 'all');
    if (!['all', 'active', 'disabled', 'deleted'].includes(status)) return send(res, 400, { error: 'Unknown user status.' });
    const text = String(url.searchParams.get('q') || '').trim().slice(0, 200);
    const where = [], params = [];
    if (status !== 'all') { where.push('status = ?'); params.push(status); }
    if (text) { where.push('(email LIKE ? OR name LIKE ?)'); params.push(`%${text}%`, `%${text}%`); }
    const clause = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const limit = clampInt(url.searchParams.get('limit'), 1, 100, 50);
    const offset = clampInt(url.searchParams.get('offset'), 0, 1000000, 0);
    const total = db.prepare(`SELECT COUNT(*) AS n FROM users ${clause}`).get(...params).n;
    const rows = db.prepare(`
      SELECT id, email, name, role, status, created_at,
        (SELECT COUNT(*) FROM sessions WHERE user_id = users.id) AS sessions,
        (SELECT updated_at FROM progress WHERE user_id = users.id) AS progress_at
      FROM users ${clause} ORDER BY id DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset);
    return send(res, 200, { items: rows.map(adminUser), total, limit, offset });
  }

  const userMatch = url.pathname.match(/^\/api\/admin\/users\/(\d+)$/);
  if (userMatch) {
    const id = Number(userMatch[1]);
    const target = q.userById.get(id);
    if (!target) return send(res, 404, { error: 'User not found.' });

    if (req.method === 'PATCH') {
      const body = await readJson(req);
      const role = body && body.role;
      const status = body && body.status;
      if (role === undefined && status === undefined) return send(res, 400, { error: 'Nothing to change.' });
      if (role !== undefined && !['student', 'admin'].includes(role)) return send(res, 400, { error: 'Role must be student or admin.' });
      if (status !== undefined && !['active', 'disabled'].includes(status)) return send(res, 400, { error: 'Status must be active or disabled.' });
      if (id === admin.id && (role === 'student' || status === 'disabled')) return send(res, 400, { error: 'You cannot disable or demote your own admin account.' });
      if (isLastActiveAdmin(target) && (role === 'student' || status === 'disabled')) return send(res, 400, { error: 'Keep at least one active admin.' });
      if (target.status === 'deleted' && status !== undefined && status !== 'active') return send(res, 400, { error: 'Restore the deleted account first.' });
      if (role !== undefined && role !== target.role) {
        q.setRole.run(role, id);
        audit(admin, 'user.role', 'user', id, { from: target.role, to: role });
      }
      if (status !== undefined && status !== target.status) {
        q.setStatus.run(status, id);
        if (status === 'disabled') q.deleteSessions.run(id);
        audit(admin, status === 'active' && target.status === 'deleted' ? 'user.restore' : 'user.status', 'user', id, { from: target.status, to: status });
      }
      return send(res, 200, { user: adminUser(q.userById.get(id)) });
    }

    if (req.method === 'DELETE') {
      if (id === admin.id) return send(res, 400, { error: 'You cannot delete your own admin account.' });
      if (isLastActiveAdmin(target)) return send(res, 400, { error: 'Keep at least one active admin.' });
      q.setStatus.run('deleted', id);
      q.deleteSessions.run(id);
      audit(admin, 'user.delete', 'user', id, { email: target.email });
      return send(res, 200, { ok: true });
    }
  }

  const userAction = url.pathname.match(/^\/api\/admin\/users\/(\d+)\/(reset-password|restore|reset-progress)$/);
  if (req.method === 'POST' && userAction) {
    const id = Number(userAction[1]), action = userAction[2];
    const target = q.userById.get(id);
    if (!target) return send(res, 404, { error: 'User not found.' });
    if (action === 'reset-password') {
      const password = crypto.randomBytes(9).toString('base64url');
      q.setPassword.run(hashPassword(password), id);
      q.deleteSessions.run(id);
      audit(admin, 'user.reset_password', 'user', id, { email: target.email });
      return send(res, 200, { ok: true, password });
    }
    if (action === 'reset-progress') {
      const body = await readJson(req);
      const scope = String(body && body.scope || '');
      const value = String(body && body.value || '');
      if (!['all', 'unit', 'skill'].includes(scope)) return send(res, 400, { error: 'Scope must be all, unit or skill.' });
      if (scope === 'unit' && !bank.units().some(u => u.id === value)) return send(res, 400, { error: 'Unknown unit.' });
      if (scope === 'skill' && !bank.hasSkill(value)) return send(res, 400, { error: 'Unknown topic.' });
      const result = resetProgress(id, scope, value);
      audit(admin, 'user.reset_progress', 'user', id, { scope, target: result.target, removed: result.removed });
      return send(res, 200, result);
    }
    q.setStatus.run('active', id);
    audit(admin, 'user.restore', 'user', id, { email: target.email });
    return send(res, 200, { user: adminUser(q.userById.get(id)) });
  }

  if (route === 'GET /api/admin/questions') {
    const filters = {
      skillId: url.searchParams.get('skill') || '',
      status: url.searchParams.get('status') || 'all',
      source: url.searchParams.get('source') || 'all',
      q: url.searchParams.get('q') || '',
      limit: url.searchParams.get('limit'),
      offset: url.searchParams.get('offset'),
    };
    return send(res, 200, bank.adminList(db, filters));
  }

  if (route === 'POST /api/admin/questions') {
    const body = await readJson(req);
    const skillId = String(body && body.skillId || '');
    const question = body && body.question;
    if (!skillId || !question) return send(res, 400, { error: 'Choose a topic and provide the question.' });
    const added = bank.addManual(db, skillId, question);
    audit(admin, 'question.add', 'question', added.id, { skillId, type: added.type });
    return send(res, 201, { question: added });
  }

  if (route === 'POST /api/admin/questions/test') {
    const body = await readJson(req);
    if (!body || !body.question) return send(res, 400, { error: 'Provide a question to test.' });
    return send(res, 200, bank.testAnswer(body.question, body.answer));
  }

  if (route === 'POST /api/admin/questions/duplicate') {
    const body = await readJson(req);
    const skillId = String(body && body.skillId || '');
    const prompt = String(body && body.prompt || '');
    if (!skillId || !prompt) return send(res, 400, { error: 'Choose a topic and provide a prompt.' });
    const row = bank.duplicateQuestion(db, skillId, prompt, body.excludeId);
    return send(res, 200, {
      duplicate: !!row,
      question: row ? { id: row.id, prompt: row.prompt, status: row.status } : null,
    });
  }

  if (route === 'GET /api/admin/questions/export') {
    const format = String(url.searchParams.get('format') || 'json');
    if (!['json', 'csv'].includes(format)) return send(res, 400, { error: 'Format must be json or csv.' });
    const items = bank.adminExport(db, {
      skillId: url.searchParams.get('skill') || '',
      status: url.searchParams.get('status') || 'all',
      source: url.searchParams.get('source') || 'all',
      q: url.searchParams.get('q') || '',
    });
    if (format === 'csv') return send(res, 200, bank.exportCsv(items), {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="togisumasu-questions.csv"',
    });
    return send(res, 200, { items });
  }

  if (route === 'POST /api/admin/questions/import') {
    const body = await readJson(req);
    const format = String(body && body.format || 'json');
    let items;
    if (format === 'csv') items = bank.parseCsvQuestions(String(body && body.text || ''));
    else if (format === 'json') items = Array.isArray(body && body.items) ? body.items : bank.parseJsonImport(String(body && body.text || ''));
    else return send(res, 400, { error: 'Format must be json or csv.' });
    const result = bank.importQuestions(db, items);
    audit(admin, 'question.import', 'question', null, { format, added: result.added, skipped: result.skipped, errorCount: result.errorCount });
    return send(res, 200, result);
  }

  const questionMatch = url.pathname.match(/^\/api\/admin\/questions\/(\d+)$/);
  if (questionMatch) {
    const id = Number(questionMatch[1]);
    const existing = bank.adminGet(db, id);
    if (!existing) return send(res, 404, { error: 'Question not found.' });
    if (req.method === 'GET') return send(res, 200, { question: existing });
    if (req.method === 'PATCH') {
      const body = await readJson(req);
      const status = body && body.status;
      const question = body && body.question;
      if (!question && status === undefined) return send(res, 400, { error: 'Nothing to change.' });
      if (status !== undefined && !['active', 'hidden', 'deleted'].includes(status)) return send(res, 400, { error: 'Question status must be active, hidden or deleted.' });
      let updated = existing;
      if (question) {
        updated = bank.updateQuestion(db, id, body.skillId, question);
        audit(admin, 'question.update', 'question', id, { skillId: updated.skillId, type: updated.type });
      }
      if (status !== undefined && status !== updated.status) {
        bank.setStatus(db, id, status);
        const action = status === 'active' ? 'question.restore' : status === 'hidden' ? 'question.hide' : 'question.delete';
        audit(admin, action, 'question', id, { from: updated.status, to: status });
        updated = bank.adminGet(db, id);
      }
      return send(res, 200, { question: updated });
    }
    if (req.method === 'DELETE') {
      bank.setStatus(db, id, 'deleted');
      audit(admin, 'question.delete', 'question', id, { skillId: existing.skillId });
      return send(res, 200, { ok: true });
    }
  }

  const questionAction = url.pathname.match(/^\/api\/admin\/questions\/(\d+)\/restore$/);
  if (req.method === 'POST' && questionAction) {
    const id = Number(questionAction[1]);
    const existing = bank.adminGet(db, id);
    if (!existing) return send(res, 404, { error: 'Question not found.' });
    bank.setStatus(db, id, 'active');
    audit(admin, 'question.restore', 'question', id, { from: existing.status, to: 'active' });
    return send(res, 200, { question: bank.adminGet(db, id) });
  }

  if (route === 'GET /api/admin/audit') {
    const limit = clampInt(url.searchParams.get('limit'), 1, 500, 100);
    const rows = db.prepare('SELECT * FROM admin_audit ORDER BY id DESC LIMIT ?').all(limit);
    return send(res, 200, {
      items: rows.map(r => ({
        id: r.id, adminEmail: r.admin_email, action: r.action, targetType: r.target_type,
        targetId: r.target_id, detail: r.detail ? JSON.parse(r.detail) : null, createdAt: r.created_at,
      })),
    });
  }

  return send(res, 404, { error: 'Not found' });
}

/* ---------------- API ---------------- */
async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;

  if (route === 'GET /api/health') return send(res, 200, { ok: true });

  // Problem of the day: open to everyone, so no account, no stored data and never a model.
  // Marking, the memo and the repair path are all read from the database (potd.js).
  if (route === 'GET /api/potd') {
    if (rateLimited('potd:' + clientIp(req), 300)) return send(res, 429, { error: 'Too many requests. Try again in a few minutes.' });
    try { return send(res, 200, { potd: potd.today(db, url.searchParams.get('course')) }); }
    catch (err) { return send(res, err.status || 500, { error: err.status ? err.message : 'Could not load the problem of the day.' }); }
  }
  if (route === 'POST /api/potd/check') {
    if (rateLimited('potdcheck:' + clientIp(req), 60)) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    try {
      const body = await readJson(req, 2048);
      return send(res, 200, potd.checkAnswer(db, body, body && body.course));
    } catch (err) { return send(res, err.status || 500, { error: err.status ? err.message : 'Could not check that answer.' }); }
  }

  if (route === 'GET /api/auth/config') return send(res, 200, { registration: ALLOW_REGISTRATION, ai: AI.enabled, verifyEmail: verificationRequired() });

  if (route === 'POST /api/auth/register') {
    if (!ALLOW_REGISTRATION) return send(res, 403, { error: 'Registration is closed on this server.' });
    if (rateLimited('reg:' + clientIp(req), 20)) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    const { email, password, name } = await readJson(req);
    const e = String(email || '').trim().toLowerCase(), n = String(name || '').trim(), p = String(password || '');
    if (!EMAIL_RE.test(e) || e.length > 254) return send(res, 400, { error: 'Enter a valid email address.' });
    if (!n || n.length > 60) return send(res, 400, { error: 'Enter your name (up to 60 characters).' });
    if (p.length < 8) return send(res, 400, { error: 'Use a password of at least 8 characters.' });
    if (p.length > 200) return send(res, 400, { error: 'Use a password of at most 200 characters.' });
    if (q.userByEmail.get(e)) return send(res, 409, { error: 'An account with that email already exists. Sign in instead.' });
    const role = ADMIN_EMAILS.includes(e) ? 'admin' : 'student';
    const info = q.insertUser.run(e, n, hashPassword(p), role, Date.now());
    const created = q.userById.get(Number(info.lastInsertRowid));
    if (!verificationRequired()) {
      // No email that can reach them: sign them in now instead of waiting on a link that never arrives.
      const token = createSession(created.id);
      return send(res, 201, { ok: true, needsVerification: false, user: publicUser(created) }, { 'Set-Cookie': sessionCookie(req, token, SESSION_DAYS * 86400) });
    }
    fireAndForget('verification email', deliverVerification(created));
    return send(res, 201, { ok: true, needsVerification: true, email: created.email });
  }

  if (route === 'POST /api/auth/login') {
    const ip = clientIp(req);
    const { email, password } = await readJson(req);
    const e = String(email || '').trim().toLowerCase(), p = String(password || '');
    if (rateLimited('login:' + ip) || rateLimited('login:' + e, 10)) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    const row = q.userByEmail.get(e);
    const ok = verifyPassword(p, row ? row.pass_hash : DUMMY_HASH) && !!row;
    if (!ok) return send(res, 401, { error: 'Email or password is incorrect.' });
    if (row.status !== 'active') return send(res, 403, { error: 'This account is disabled. Ask an administrator to restore it.' });
    if (row.email_verified_at == null && verificationRequired()) return send(res, 403, { error: 'Check your email for a verification link before signing in.', needsVerification: true });
    const token = createSession(row.id);
    return send(res, 200, { user: publicUser(row) }, { 'Set-Cookie': sessionCookie(req, token, SESSION_DAYS * 86400) });
  }

  if (route === 'POST /api/auth/logout') {
    const token = parseCookies(req).sid;
    if (token) q.deleteSession.run(sha256(token));
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
  }

  if (route === 'POST /api/auth/verify') {
    const { token } = await readJson(req);
    const row = readToken(token, 'verify');
    if (!row || !consumeToken(row)) return send(res, 400, { error: 'This verification link is invalid or has expired.' });
    const account = q.userById.get(row.user_id);
    if (!account || account.status === 'deleted') return send(res, 400, { error: 'This verification link is invalid or has expired.' });
    if (account.email_verified_at == null) q.markVerified.run(Date.now(), account.id);
    const user = q.userById.get(account.id);
    fireAndForget('welcome email', deliverWelcome(user));
    const session = createSession(user.id);
    return send(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(req, session, SESSION_DAYS * 86400) });
  }

  if (route === 'POST /api/auth/resend-verification') {
    const ip = clientIp(req);
    const { email: rawEmail } = await readJson(req);
    const e = String(rawEmail || '').trim().toLowerCase();
    if (rateLimited('reverify:' + ip, 8) || rateLimited('reverify:' + e, 5)) {
      return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    }
    const row = q.userByEmail.get(e);
    // Same response whether or not the account exists or is already verified.
    if (row && row.status === 'active' && row.email_verified_at == null) {
      fireAndForget('verification email', deliverVerification(row));
    } else {
      verifyPassword('timing-pad', DUMMY_HASH);
    }
    return send(res, 200, { ok: true, message: 'If that email needs verification, we sent a new link.' });
  }

  if (route === 'POST /api/auth/forgot-password') {
    const ip = clientIp(req);
    const { email: rawEmail } = await readJson(req);
    const e = String(rawEmail || '').trim().toLowerCase();
    if (rateLimited('forgot:' + ip, 8) || rateLimited('forgot:' + e, 5)) {
      return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    }
    const row = q.userByEmail.get(e);
    if (row && row.status === 'active') {
      fireAndForget('password reset email', deliverReset(row));
    } else {
      verifyPassword('timing-pad', DUMMY_HASH);
    }
    return send(res, 200, { ok: true, message: 'If that email is registered, we sent a reset link.' });
  }

  if (route === 'POST /api/auth/reset-password') {
    const body = await readJson(req);
    const password = String((body && body.password) || '');
    if (password.length < 8 || password.length > 200) return send(res, 400, { error: 'Use a password of at least 8 characters.' });
    const row = readToken(body && body.token, 'reset');
    if (!row || !consumeToken(row)) return send(res, 400, { error: 'This reset link is invalid or has expired.' });
    const account = q.userById.get(row.user_id);
    if (!account || account.status !== 'active') return send(res, 400, { error: 'This reset link is invalid or has expired.' });
    q.setPassword.run(hashPassword(password), account.id);
    q.deleteSessions.run(account.id);
    if (account.email_verified_at == null) q.markVerified.run(Date.now(), account.id);
    const user = q.userById.get(account.id);
    const session = createSession(user.id);
    return send(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(req, session, SESSION_DAYS * 86400) });
  }

  // Everything below needs a signed-in user, and only ever touches that user's row.
  const user = currentUser(req);
  if (!user) return send(res, 401, { error: 'Sign in first.' });

  if (route === 'GET /api/auth/me') return send(res, 200, { user: publicUser(user) });

  if (route === 'POST /api/quiz') {
    const body = await readJson(req);
    return send(res, 200, quizEngine.assembleQuiz(db, body || {}));
  }
  if (route === 'POST /api/quiz/mark') {
    const body = await readJson(req);
    const nodeId = String((body && body.nodeId) || '');
    const marked = keys.markNode(db, nodeId, body && body.answer);
    return send(res, 200, { ...marked, solution: quizEngine.paperSolution(db, nodeId) });
  }
  // Exam-style step: optional scaffolded practice per topic. Never serves Nov 2022+ papers.
  if (route === 'GET /api/exam-style') {
    const topic = String(url.searchParams.get('topic') || '');
    if (!/^[\w.-]{1,80}$/.test(topic)) return send(res, 400, { error: 'Choose a topic.' });
    return send(res, 200, { topic, items: examStyle.list(db, topic) });
  }
  if (route === 'GET /api/exam-style/item') {
    const topic = String(url.searchParams.get('topic') || '');
    const item = examStyle.serve(db, String(url.searchParams.get('id') || ''), quizEngine.promptHtml, topic);
    if (!item) return send(res, 404, { error: 'That exam-style question was not found.' });
    return send(res, 200, { item });
  }
  if (route === 'POST /api/exam-style/check') {
    const body = await readJson(req);
    let result;
    try { result = examStyle.check(db, String((body && body.id) || ''), body && body.answer, keys.markNode); }
    catch (err) { return send(res, err.status || 400, { error: err.message }); }
    if (!result) return send(res, 404, { error: 'That exam-style question was not found.' });
    return send(res, 200, result);
  }
  if (route === 'GET /api/exams') return send(res, 200, { exams: quizEngine.listExams(db) });
  const examRoute = url.pathname.match(/^\/api\/exams\/(\d{4}-nov-p[12])(\/mark)?$/);
  if (req.method === 'POST' && examRoute && examRoute[2]) {
    const body = await readJson(req);
    const results = quizEngine.markExam(db, examRoute[1], body && body.answers);
    if (!results) return send(res, 404, { error: 'Exam paper not found.' });
    return send(res, 200, { results });
  }
  if (req.method === 'GET' && examRoute && !examRoute[2]) {
    const exam = quizEngine.examPaper(db, examRoute[1]);
    if (!exam) return send(res, 404, { error: 'Exam paper not found.' });
    return send(res, 200, { exam });
  }

  if (route === 'GET /api/courses') {
    const toc = url.searchParams.get('toc') === '1';
    return send(res, 200, { courses: toc ? catalog.tocs(db) : catalog.courses(db) });
  }
  if (route === 'GET /api/catalog') return send(res, 200, catalog.learner(db, url.searchParams.get('course') || 'algebra'));

  if (route === 'PATCH /api/account') {
    const body = await readJson(req);
    const name = body.name === undefined ? null : String(body.name || '').trim();
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (name === null && !newPassword) return send(res, 400, { error: 'Change a name or password.' });
    if (name !== null && (!name || name.length > 60)) return send(res, 400, { error: 'Enter your name (up to 60 characters).' });
    if (newPassword) {
      if (newPassword.length < 8 || newPassword.length > 200) return send(res, 400, { error: 'Use a password of at least 8 characters.' });
      if (rateLimited('account:' + user.id, 8)) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
      const full = q.userByEmail.get(user.email);
      if (!full || !verifyPassword(currentPassword, full.pass_hash)) return send(res, 400, { error: 'Current password is incorrect.' });
    }
    if (name !== null) q.setName.run(name, user.id);
    if (newPassword) {
      q.setPassword.run(hashPassword(newPassword), user.id);
      q.deleteSessions.run(user.id);
      const token = createSession(user.id);
      return send(res, 200, { user: publicUser(q.userById.get(user.id)) }, { 'Set-Cookie': sessionCookie(req, token, SESSION_DAYS * 86400) });
    }
    return send(res, 200, { user: publicUser(q.userById.get(user.id)) });
  }

  if (url.pathname.startsWith('/api/admin/')) {
    if (user.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
    return adminApi(req, res, url, user);
  }

  if (route === 'GET /api/questions/next') {
    const skill = String(url.searchParams.get('skill') || '');
    if (!bank.hasSkill(skill)) return send(res, 404, { error: 'Unknown topic.' });
    const exclude = String(url.searchParams.get('exclude') || '').split(',').filter(Boolean).slice(-250);
    const kpRaw = url.searchParams.get('kp');
    const kp = kpRaw == null || kpRaw === '' ? undefined : Number(kpRaw);
    const question = bank.next(db, skill, exclude, { kp });
    if (!question) return send(res, 404, { error: 'No questions are available for that topic yet.' });
    return send(res, 200, { question });
  }

  if (route === 'GET /api/questions/search') {
    const text = String(url.searchParams.get('q') || '').trim();
    if (!text) return send(res, 400, { error: 'Add a search query.' });
    const items = bank.search(db, text, Number(url.searchParams.get('limit') || 10));
    return send(res, 200, { items });
  }

  const questionRoute = url.pathname.match(/^\/api\/questions\/(\d+)$/);
  if (req.method === 'GET' && questionRoute) {
    const question = bank.getActive(db, Number(questionRoute[1]));
    if (!question) return send(res, 404, { error: 'Question not found.' });
    return send(res, 200, { question });
  }

  const similarRoute = url.pathname.match(/^\/api\/questions\/(\d+)\/similar$/);
  if (req.method === 'GET' && similarRoute) {
    const items = bank.similar(db, Number(similarRoute[1]), Number(url.searchParams.get('limit') || 5));
    if (!items) return send(res, 404, { error: 'Question not found.' });
    return send(res, 200, { items });
  }

  if (route === 'POST /api/ai/explain') {
    if (!AI.enabled) return send(res, 404, { error: 'The AI tutor is not set up on this server.' });
    const body = await readJson(req);
    if (!body || typeof body.prompt !== 'string' || !body.prompt.trim() || typeof body.answer !== 'string')
      return send(res, 400, { error: 'Missing question details.' });
    const day = new Date().toISOString().slice(0, 10);
    const used = (q.aiUsage.get(user.id, day) || { count: 0 }).count;
    if (used >= AI.dailyLimit) return send(res, 429, { error: `You've used today's ${AI.dailyLimit} AI explanations. They reset at midnight UTC.` });
    if (rateLimited('ai:' + user.id, 6, 60 * 1000)) return send(res, 429, { error: 'Slow down a little: try again in a minute.' });
    const userText = ai.tutorMessage(body, tutorContextFor(user.id, body));
    const usage = {}, t0 = Date.now();
    // Admin log (ai_explanations). A logging failure must never change the learner's response.
    const logExplain = (status, response, error) => {
      try {
        aiLog.record(db, {
          userId: user.id, createdAt: t0, courseId: body.courseId, topicId: body.topicId, questionId: body.questionId, nodeId: body.nodeId,
          question: body.prompt, correctAnswer: body.answer, studentAnswer: body.given, gaveUp: !String(body.given || '').trim(),
          promptVersion: ai.TUTOR_PROMPT_VERSION, promptHash: ai.TUTOR_PROMPT_HASH, provider: AI.provider, model: AI.model,
          latencyMs: Date.now() - t0, inputTokens: usage.input, outputTokens: usage.output,
          status, response, error, context: userText, secrets: [AI.apiKey],
        });
      } catch (err) { console.error('[ai-log]', err.message); }
    };
    // Deterministic check before any LLM call: a memo answer that contradicts the equation printed in the question
    // must never be defended. No tokens are spent and the daily allowance is not used.
    const guard = core.explainGuard({ prompt: body.prompt, answer: body.answer, given: body.given });
    if (guard.verdict === 'reference-wrong') {
      let hidden = false;
      try { if (Number.isInteger(Number(body.questionId)) && Number(body.questionId) > 0) hidden = bank.flagWrongAnswer(db, body.questionId); } catch (err) { console.error('[ai-flag]', err.message); }
      console.warn('[ai-flag] reference answer fails its own equation: question', body.questionId || '(unsaved)', 'topic', body.topicId || '-', 'hidden', hidden);
      const text = guard.givenSatisfies
        ? 'Your answer checks out in the original equation, so the reference answer for this question looks wrong. The question has been flagged for review. Your answer is not counted against you.'
        : 'The reference answer for this question does not satisfy the equation as printed, so it may contain an error. The question has been flagged for review. Try substituting your answer back into the original equation to check it.';
      // ai_explanations.status only allows ok/error (SQLite cannot alter a CHECK in place), so a flag is an error row with a fixed marker.
      logExplain('error', text, 'flagged-reference-wrong');
      return send(res, 200, { flagged: true, text, remaining: Math.max(0, AI.dailyLimit - used) });
    }
    try {
      const text = await ai.complete(AI, ai.TUTOR_SYSTEM, userText, { usage });
      q.aiBump.run(user.id, day);
      logExplain('ok', text, null);
      return send(res, 200, { text, remaining: Math.max(0, AI.dailyLimit - used - 1) });
    } catch (e) {
      console.error('[ai]', aiLog.redact(e.message, [AI.apiKey]));
      logExplain('error', '', e.message);
      return send(res, 502, { error: 'The AI tutor could not answer right now. The worked solution above still applies.' });
    }
  }
  // The learner was shown "Explain my mistake" (a wrong answer while the tutor is on).
  // Counted per day and topic so admin can see how often the button is used.
  if (route === 'POST /api/ai/offer') {
    if (!AI.enabled) return send(res, 404, { error: 'The AI tutor is not set up on this server.' });
    const body = await readJson(req);
    if (!rateLimited('aioffer:' + user.id, 120, 60 * 1000)) {
      try { aiLog.recordOffer(db, user.id, body || {}); } catch (err) { console.error('[ai-log]', err.message); }
    }
    return send(res, 200, { ok: true });
  }

  if (route === 'GET /api/progress') {
    const row = q.getProgress.get(user.id);
    return send(res, 200, { data: row ? JSON.parse(row.data) : null, updatedAt: row ? row.updated_at : 0 });
  }

  if (route === 'PUT /api/progress') {
    const body = await readJson(req);
    const data = body && body.data;
    if (!data || typeof data !== 'object' || typeof data.skills !== 'object' || Array.isArray(data.skills))
      return send(res, 400, { error: 'Progress must be an object with a skills map.' });
    const now = Date.now();
    q.putProgress.run(user.id, JSON.stringify(data), now);
    saveReviewLog(user.id, data.rlq, now);
    return send(res, 200, { ok: true, updatedAt: now });
  }

  return send(res, 404, { error: 'Not found' });
}

/* ---------------- review log (TOG-40) ----------------
   The client queues FSRS revlog-style rows on progress.rlq (Mastery.REVLOG_FIELDS). Each save copies them
   here; the primary key makes repeats a no-op, so the client never has to clear its queue. Account id only. */
const insertReview = db.prepare(`INSERT OR IGNORE INTO review_log (user_id, topic, t, kind, rating, state, elapsed, scheduled, ms, weight, mode, applied)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
function validReviewRow(r, now) {
  if (!Array.isArray(r) || r.length < 11) return false;
  const [topic, t, rating, state, elapsed, scheduled, ms, kind, weight, mode, applied] = r;
  const num = x => typeof x === 'number' && Number.isFinite(x);
  return typeof topic === 'string' && topic.length > 0 && topic.length <= 80 && /^[\w.:-]+$/.test(topic)
    && num(t) && t > now - 3 * 365 * 864e5 && t < now + 864e5
    && [1, 2, 3, 4].includes(rating) && [0, 1, 2, 3].includes(state) && [0, 1, 2].includes(kind)
    && num(elapsed) && elapsed >= 0 && num(scheduled) && scheduled >= 0
    && (ms === null || (num(ms) && ms >= 0 && ms < 864e5)) && num(weight) && weight >= 0 && weight <= 1
    && typeof mode === 'string' && mode.length <= 16 && (applied === 0 || applied === 1);
}
function saveReviewLog(userId, rows, now) {
  if (!Array.isArray(rows) || !rows.length) return 0;
  let n = 0;
  try {
    db.exec('BEGIN');
    for (const r of rows.slice(-500)) {
      if (!validReviewRow(r, now)) continue;
      n += Number(insertReview.run(userId, r[0], Math.round(r[1]), r[7], r[2], r[3], r[4], r[5], r[6] == null ? null : Math.round(r[6]), r[8], r[9], r[10]).changes || 0);
    }
    db.exec('COMMIT');
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch (_) {}
    console.warn('[review_log] not saved:', e.message);
  }
  return n;
}

/* ---------------- AI tutor context ---------------- */
// Course, topic, the learner's standing and up to 3 prerequisite topics, read from the
// server's own catalogue and progress row. Bounded, and never includes the learner's
// name or email. Any failure falls back to the bare question (the old behaviour).
function tutorContextFor(userId, body) {
  try {
    const idOk = v => typeof v === 'string' && /^[\w.-]{1,80}$/.test(v) ? v : '';
    let topicId = idOk(body.topicId);
    const qid = Number(body.questionId);
    if (Number.isInteger(qid) && qid > 0) {
      const bq = bank.getActive(db, qid);
      if (bq && bq.skillId) topicId = bq.skillId;
    }
    const graph = tutorContext.dbGraph(db, idOk(body.courseId));
    const row = q.getProgress.get(userId);
    let skills = {};
    if (row) { try { skills = (JSON.parse(row.data) || {}).skills || {}; } catch { skills = {}; } }
    // Examiner-reported errors: an NSC paper part's own skills, else the topic's skills.
    const nodeId = idOk(body.nodeId);
    let codes = nodeId ? skillsReview.codesForNode(db, nodeId) : [];
    if (!codes.length && topicId) codes = skillsReview.codesForTopic(db, topicId);
    const misconceptions = codes.length ? skillsReview.misconceptionsFor(db, codes, { limit: 3 }) : [];
    return tutorContext.buildTutorContext({ graph, course: graph.course, topicId, skills, misconceptions });
  } catch (e) {
    console.error('[ai] context', e.message);
    return null;
  }
}

/* ---------------- static files ---------------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
const LandingPage = require('./public/landing-page.js');
// The landing is built on the server too, so the first paint is the page itself and not a
// loading line: same module the browser uses, so the two can never drift.
function injectLanding(html, signedIn) {
  const boot = '<div class="boot">Loading…</div>';
  // A signed-in reader is taken to their home by the app, so they keep the loading line
  // instead of a flash of the landing page.
  if (signedIn || !html.includes(boot)) return html;
  const markup = LandingPage.html({ registrationOpen: ALLOW_REGISTRATION });
  // A function replacement: the markup contains $…$ maths, which a string replacement would mangle.
  return html
    .replace(boot, () => markup)
    .replace('<body>', '<body data-view="landing">');
}

function injectBasePath(buf, rel) {
  if (rel !== '/index.html' && rel !== '/admin.html') return buf;
  const snippet = `<script>window.BASE_PATH=${JSON.stringify(BASE_PATH)};</script>`;
  const html = buf.toString('utf8');
  return Buffer.from(html.includes('</head>') ? html.replace('</head>', snippet + '</head>') : snippet + html);
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/admin' || rel === '/admin/') rel = '/admin.html';
  if (rel === '/' || !path.extname(rel)) rel = '/index.html'; // single-page app
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Not found');
    const body = rel === '/index.html' ? Buffer.from(injectLanding(injectBasePath(buf, rel).toString('utf8'), !!currentUser(req))) : injectBasePath(buf, rel);
    const ext = path.extname(file);
    // HTML is no-cache already; JS/CSS must be too, otherwise a refresh after
    // deploy can keep serving the previous bundle for up to an hour.
    const noCache = ext === '.html' || ext === '.js' || ext === '.css' || rel === '/index.html' || rel === '/admin.html';
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': noCache ? 'no-cache' : 'public, max-age=3600' });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

function stripBasePath(pathname) {
  if (!BASE_PATH) return pathname || '/';
  if (pathname === BASE_PATH || pathname === BASE_PATH + '/') return '/';
  if (pathname.startsWith(BASE_PATH + '/')) return pathname.slice(BASE_PATH.length) || '/';
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const stripped = stripBasePath(url.pathname);
  if (stripped == null) return send(res, 404, { error: 'Not found' });
  url.pathname = stripped;
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return serveStatic(req, res, url);
  } catch (err) {
    if (!res.headersSent) send(res, err.status || 500, { error: err.status ? err.message : 'Server error' });
    if (!err.status) console.error(err);
  }
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Togisumasu listening on http://0.0.0.0:${PORT} (data in ${DATA_DIR})`);
    console.log(`Question bank: ${bank.count(db)} questions in SQLite (FTS5 similarity search).`);
    console.log(AI.enabled ? `AI tutor: ${AI.provider} / ${AI.model} (limit ${AI.dailyLimit} per user per day)` : `AI tutor: off. ${AI.reason}`);
  });
  const stop = () => { server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); };
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
}
module.exports = { server, db };
