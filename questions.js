'use strict';
const core = require('./public/core.js');
const catalog = require('./catalog.js');

const REJECT_TAGS = new Map([
  [core.noParenReject, 'expand'],
  [core.factoredReject, 'factored'],
  [core.radReject, 'radical'],
  [core.singleFractionReject, 'singleFraction'],
]);

let ftsEnabled = false;
const TYPES = new Set(['mc', 'num', 'set', 'expr', 'fields', 'geom', 'trig', 'tuple', 'eqn', 'points', 'region']);
const STATUSES = new Set(['active', 'hidden', 'deleted']);

function qerr(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function cleanText(value, max) {
  return String(value == null ? '' : value).replace(/\0/g, '').trim().slice(0, max);
}

// Admin-authored prompts may use light HTML ($...$ and <p class="sub">), but never scripts or handlers.
function safeHtml(value, max) {
  return String(value == null ? '' : value)
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|base)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .trim()
    .slice(0, max);
}

function fingerprint(prompt) {
  let h = 5381;
  const s = String(prompt || '');
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// A graph drawn as an answer choice: an inline svg only, kept whole (never cut part-way).
function safeFig(value) {
  const s = safeHtml(value, 20000);
  return /^<svg[\s\S]*<\/svg>$/.test(s) && s.length < 20000 ? s : '';
}

function searchText(question) {
  return String(question.prompt || '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/?[a-zA-Z][^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\\/g, ' ')
    .replace(/[{}$^_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 4000);
}

function serialize(skillId, question) {
  const data = { skillId, ...question };
  if (typeof question.reject === 'function') {
    const tag = REJECT_TAGS.get(question.reject);
    if (tag) data.reject = tag;
    else delete data.reject;
  }
  return data;
}

function normalizeQuestion(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw qerr('Question must be an object.');
  const type = String(input.type || '');
  if (!TYPES.has(type)) throw qerr('Type must be one of: mc, num, set, expr, fields, geom, trig, tuple, eqn, points, region.');

  const q = { type };
  q.prompt = safeHtml(input.prompt, 16000);
  if (!q.prompt) throw qerr('Prompt is required.');
  const hint = safeHtml(input.hint, 2000);
  if (hint) q.hint = hint;
  if (!Array.isArray(input.steps) || !input.steps.length) throw qerr('Add at least one worked step.');
  if (input.steps.length > 20) throw qerr('Use at most 20 worked steps.');
  q.steps = input.steps.map(step => safeHtml(step, 2000)).filter(Boolean);
  if (!q.steps.length) throw qerr('Worked steps cannot be empty.');
  const ansTex = safeHtml(input.ansTex, 1000);
  if (ansTex) q.ansTex = ansTex;

  if (type === 'mc') {
    if (!Array.isArray(input.options) || input.options.length < 2 || input.options.length > 8)
      throw qerr('Multiple-choice questions need 2 to 8 options.');
    q.options = input.options.map(o => {
      const opt = { tex: safeHtml(o && o.tex, 500), ok: !!(o && o.ok) };
      if (o && o.fig) opt.fig = safeFig(o.fig);
      return opt;
    });
    if (q.options.some(o => !o.tex)) throw qerr('Every choice needs some text.');
    if (q.options.filter(o => o.ok).length !== 1) throw qerr('Mark exactly one choice as correct.');
  } else if (type === 'num') {
    q.undef = !!input.undef;
    let val = Number(input.val);
    if (!Number.isFinite(val) && input.ans != null) {
      try { val = core.ev(core.parse(String(input.ans)), {}); } catch (err) { val = NaN; }
    }
    if (!Number.isFinite(val) && q.undef) val = 0;
    if (!Number.isFinite(val)) throw qerr('A numeric answer needs a finite value.');
    q.val = val;
    q.ans = input.ans == null ? (q.undef ? 'undefined' : String(val)) : cleanText(input.ans, 500);
    q.exact = !!input.exact;
    if (input.tol != null) {
      const tol = Number(input.tol);
      if (!Number.isFinite(tol) || tol < 0) throw qerr('Tolerance must be zero or more.');
      q.tol = tol;
    }
  } else if (type === 'set') {
    const raw = Array.isArray(input.vals) ? input.vals : String(input.vals == null ? '' : input.vals).split(/[,;]/);
    const vals = raw.map(Number);
    if (vals.some(v => !Number.isFinite(v))) throw qerr('Every value in a set answer must be a finite number.');
    if (!vals.length && !input.undef && !/^\s*(none|no solutions?|dne|∅|empty)\s*$/i.test(String(input.ans || '')))
      throw qerr('Add at least one value, or use undef: true for a no-solution question.');
    q.vals = vals;
    q.ans = input.ans == null ? (vals.length ? vals.join(', ') : 'none') : cleanText(input.ans, 500);
    q.undef = !!input.undef || !vals.length;
    if (input.tol != null) {
      const tol = Number(input.tol);
      if (!Number.isFinite(tol) || tol < 0) throw qerr('Tolerance must be zero or more.');
      q.tol = tol;
    }
  } else if (type === 'expr') {
    q.ans = cleanText(input.ans, 1000);
    if (!q.ans) throw qerr('An expression answer is required.');
    const v = input.var == null ? 'x' : String(input.var);
    if (!['x', 'y', 't', 'h', 'i', 'n', 'k'].includes(v)) throw qerr('Variable must be x, y, t, h, i, n or k.');
    q.var = v;
    if (Array.isArray(input.sample) && input.sample.length === 2) {
      const lo = Number(input.sample[0]), hi = Number(input.sample[1]);
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo >= hi) throw qerr('Sample range must have two numbers with min < max.');
      q.sample = [lo, hi];
    }
    if (input.reject != null && String(input.reject).trim()) {
      const tag = String(input.reject).trim();
      if (!core.REJECTS[tag]) throw qerr('Unknown answer-format rule.');
      q.reject = tag;
    }
  } else if (type === 'geom') {
    if (!Array.isArray(input.statements) || input.statements.length < 2 || input.statements.length > 12)
      throw qerr('A geometry proof needs 2 to 12 statements.');
    if (!Array.isArray(input.reasons) || input.reasons.length < 2 || input.reasons.length > 12)
      throw qerr('A geometry proof needs 2 to 12 reasons.');
    const seenS = new Set();
    q.statements = input.statements.map((s, i) => {
      const id = cleanText(s && s.id, 40);
      const text = safeHtml(s && (s.text || s.tex), 500);
      if (!id || !/^[a-z0-9_-]+$/i.test(id)) throw qerr(`Statement ${i + 1} needs an id.`);
      if (!text) throw qerr(`Statement ${i + 1} needs text.`);
      if (seenS.has(id)) throw qerr('Statement ids must be unique.');
      seenS.add(id);
      return { id, text };
    });
    const seenR = new Set();
    q.reasons = input.reasons.map((s, i) => {
      const id = cleanText(s && s.id, 40);
      const text = safeHtml(s && (s.text || s.tex), 500);
      if (!id || !/^[a-z0-9_-]+$/i.test(id)) throw qerr(`Reason ${i + 1} needs an id.`);
      if (!text) throw qerr(`Reason ${i + 1} needs text.`);
      if (seenR.has(id)) throw qerr('Reason ids must be unique.');
      seenR.add(id);
      return { id, text };
    });
    if (!Array.isArray(input.chain) || !input.chain.length || input.chain.length > 12)
      throw qerr('Add the correct statement-and-reason chain.');
    q.chain = input.chain.map((step, i) => {
      const statement = cleanText(step && step.statement, 40);
      const reason = cleanText(step && step.reason, 40);
      if (!seenS.has(statement) || !seenR.has(reason)) throw qerr(`Step ${i + 1} must pick a listed statement and reason.`);
      return { statement, reason };
    });
    if (!core.check(q, q.chain).ok) throw qerr('The chain does not pass the answer checker.');
  } else if (type === 'trig') {
    if (!Array.isArray(input.fams) || !input.fams.length) throw qerr('A general solution needs at least one family.');
    q.fams = input.fams.map(f => ({ base: Number(f.base), period: Number(f.period) }));
    if (q.fams.some(f => !Number.isFinite(f.base) || !Number.isFinite(f.period) || f.period <= 0))
      throw qerr('Each family needs a finite base and a positive period.');
    q.deg = input.deg !== false;
    q.ans = cleanText(input.ans, 1000) || '';
    if (input.tol != null) q.tol = Number(input.tol);
    if (!core.check(q, q.ans).ok) throw qerr('The canonical general solution does not pass the answer checker.');
  } else if (type === 'tuple') {
    if (!Array.isArray(input.vals) || !input.vals.length) throw qerr('An ordered list needs values.');
    q.vals = input.vals.map(Number);
    if (q.vals.some(v => !Number.isFinite(v))) throw qerr('Every entry in the list must be a finite number.');
    q.ans = input.ans == null ? q.vals.join('; ') : cleanText(input.ans, 500);
    if (input.tol != null) q.tol = Number(input.tol);
    if (!core.check(q, q.ans).ok) throw qerr('The canonical list does not pass the answer checker.');
  } else if (type === 'points') {
    if (!Array.isArray(input.pts) || !input.pts.length) throw qerr('A points question needs at least one point.');
    q.pts = input.pts.map(pt => (Array.isArray(pt) ? pt.map(String) : pt));
    if (input.names) q.names = input.names.map(String);
    if (input.vars) q.vars = input.vars.map(String);
    q.ans = input.ans == null ? '' : cleanText(input.ans, 1000);
    if (input.tol != null) q.tol = Number(input.tol);
    if (!q.ans) throw qerr('A points question needs a canonical answer.');
    if (!core.check(q, q.ans).ok) throw qerr('The canonical points do not pass the answer checker.');
  } else if (type === 'region') {
    if (!Array.isArray(input.alts) || !input.alts.length) throw qerr('A region question needs the accepted set.');
    q.alts = input.alts;
    q.var = input.var ? String(input.var) : undefined;
    q.ans = cleanText(input.ans, 500);
    if (!q.ans) throw qerr('A region question needs a canonical answer.');
    if (input.tol != null) q.tol = Number(input.tol);
    if (!core.check(q, q.ans).ok) throw qerr('The canonical region does not pass the answer checker.');
  } else if (type === 'eqn') {
    q.lhs = String(input.lhs || '');
    q.rhs = String(input.rhs || '');
    if (!q.lhs || !q.rhs) throw qerr('An equation needs both sides.');
    q.vars = Array.isArray(input.vars) && input.vars.length ? input.vars.map(String) : ['x', 'y'];
    q.ans = cleanText(input.ans, 1000);
    if (!q.ans) throw qerr('An equation needs a canonical answer.');
    if (Array.isArray(input.sample) && input.sample.length === 2) q.sample = input.sample.map(Number);
    if (!core.check(q, q.ans).ok) throw qerr('The canonical equation does not pass the answer checker.');
  } else {
    if (!Array.isArray(input.fields) || !input.fields.length || input.fields.length > 8)
      throw qerr('Fill-in questions need 1 to 8 fields.');
    q.fields = input.fields.map((f, i) => {
      const label = safeHtml(f && f.label, 80);
      if (!label) throw qerr(`Field ${i + 1} needs a label.`);
      const name = cleanText(f && f.name, 80) || `answer ${i + 1}`;
      const undef = !!(f && f.undef);
      let ans = Number(f && f.ans);
      if (!undef && !Number.isFinite(ans)) throw qerr(`Field ${i + 1} needs a finite answer.`);
      if (!Number.isFinite(ans)) ans = 0;
      const out = { label, name, ans };
      if (undef) out.undef = true;
      if (f && f.ansTex != null && String(f.ansTex).trim()) out.ansTex = safeHtml(f.ansTex, 200);
      if (f && f.tol != null) {
        const tol = Number(f.tol);
        if (!Number.isFinite(tol) || tol < 0) throw qerr(`Field ${i + 1} tolerance must be zero or more.`);
        out.tol = tol;
      }
      return out;
    });
    q.exact = !!input.exact;
  }

  if (type === 'mc') {
    const right = core.check(q, q.options.findIndex(o => o.ok));
    if (!right.ok) throw qerr('The marked correct choice does not pass the answer checker.');
  } else if (type === 'fields') {
    const right = core.check(q, q.fields.map(f => f.undef ? 'none' : String(f.ans)));
    if (!right.ok) throw qerr('The field answers do not pass the answer checker.');
  } else if (type !== 'geom' && type !== 'trig' && type !== 'tuple' && type !== 'points' && type !== 'region' && type !== 'eqn') {
    if (!q.ansTex) throw qerr('Answer display (ansTex) is required.');
    const answer = q.undef ? 'none' : String(q.ans);
    const right = core.check(q, answer);
    if (!right.ok) throw qerr('The canonical answer does not pass the answer checker' + (right.err ? ': ' + right.err : '.'));
  }
  return q;
}

function addColumn(db, table, name, declaration) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some(c => c.name === name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${declaration}`);
}

// Generators whose items changed shape (new knowledge points, new figures).
// Cached generated items from an older revision are retired, not deleted, so
// attempts that point at them keep their history. Manual items are untouched.
const GEN_REVISIONS = {
  'euc-revision': 'euc0-v3',
  'euc-chords': 'gr12geo-v3', 'euc-cyclic': 'gr12geo-v3', 'euc-tan-chord': 'gr12geo-v3',
  'euc-similar': 'gr12geo-v3', 'euc-circle-riders': 'gr12geo-v3', 'euc-mixed': 'gr12geo-v3',
  // TOG-48: radii ticks, the asked angle in red and every halving step written out.
  // TOG-33: the converse item restated its goal; the similar-triangle proof asked for the wrong length.
  // TOG-34: every figure had its labels re-placed, so cached items drawn the old way are retired.
  'euc-proportion': 'prop-v3', 'euc-similar-riders': 'simrid-v3',
  // TOG-41: power-rule part 2 also rewrites roots and squared binomials (exam forms).
  'power-rule': 'pr-v2',
  // TOG-51: the statement-and-reason ladder.
  'euc-proof-chains': 'chains-v1',
};

function retireStaleGenerated(db) {
  const now = Date.now();
  const stmt = db.prepare(`
    UPDATE questions SET status = 'deleted', updated_at = ?
    WHERE skill_id = ? AND source = 'generated' AND status = 'active'
      AND COALESCE(json_extract(data, '$.genRev'), '') <> ?
  `);
  let n = 0;
  for (const [skillId, rev] of Object.entries(GEN_REVISIONS)) n += Number(stmt.run(now, skillId, rev).changes || 0);
  return n;
}

// Retire stored items whose reference answer fails the equation printed in their own prompt.
// Generated rows are replaced by the next seed; hand-added rows are hidden so an admin can correct them.
// Idempotent: only active rows are looked at, and a retired row is never revisited.
function retireWrongAnswers(db) {
  const now = Date.now();
  const rows = db.prepare("SELECT id, source, data FROM questions WHERE status = 'active'").all();
  const retire = db.prepare('UPDATE questions SET status = ?, updated_at = ? WHERE id = ?');
  const retired = [];
  for (const row of rows) {
    let q;
    try { q = JSON.parse(row.data); } catch { continue; }
    if (!q || core.auditEquation(q).status !== 'fail') continue;
    retire.run(row.source === 'generated' ? 'deleted' : 'hidden', now, row.id);
    retired.push(row.id);
  }
  return retired;
}

// Used by the tutor guard: take one served question out of rotation without deleting it.
function flagWrongAnswer(db, id) {
  const info = db.prepare("UPDATE questions SET status = 'hidden', updated_at = ? WHERE id = ? AND status = 'active'").run(Date.now(), Number(id));
  return Number(info.changes || 0) > 0;
}

function init(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      skill_id    TEXT NOT NULL,
      unit        TEXT NOT NULL,
      type        TEXT NOT NULL,
      prompt      TEXT NOT NULL,
      prompt_text TEXT NOT NULL,
      hint        TEXT,
      steps       TEXT NOT NULL,
      answer      TEXT,
      answer_tex  TEXT,
      options     TEXT,
      fields      TEXT,
      data        TEXT NOT NULL,
      fingerprint TEXT NOT NULL,
      created_at  INTEGER NOT NULL,
      updated_at  INTEGER,
      source      TEXT NOT NULL DEFAULT 'generated',
      status      TEXT NOT NULL DEFAULT 'active',
      UNIQUE(skill_id, fingerprint)
    );
    CREATE INDEX IF NOT EXISTS questions_skill ON questions(skill_id);
  `);
  addColumn(db, 'questions', 'updated_at', 'updated_at INTEGER');
  addColumn(db, 'questions', 'source', "source TEXT NOT NULL DEFAULT 'generated'");
  addColumn(db, 'questions', 'status', "status TEXT NOT NULL DEFAULT 'active'");
  addColumn(db, 'questions', 'kp', 'kp INTEGER');
  db.exec('CREATE INDEX IF NOT EXISTS questions_skill_kp ON questions(skill_id, status, kp)');
  db.exec(`
    CREATE INDEX IF NOT EXISTS questions_status ON questions(skill_id, status);
    UPDATE questions SET updated_at = created_at WHERE updated_at IS NULL;
  `);
  catalog.init(db);
  retireStaleGenerated(db);
  retireWrongAnswers(db);

  try {
    db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS questions_fts
        USING fts5(prompt_text, content='questions', content_rowid='id', tokenize='unicode61');
      CREATE TRIGGER IF NOT EXISTS questions_ai AFTER INSERT ON questions BEGIN
        INSERT INTO questions_fts(rowid, prompt_text) VALUES (new.id, new.prompt_text);
      END;
      CREATE TRIGGER IF NOT EXISTS questions_ad AFTER DELETE ON questions BEGIN
        INSERT INTO questions_fts(questions_fts, rowid, prompt_text) VALUES('delete', old.id, old.prompt_text);
      END;
      CREATE TRIGGER IF NOT EXISTS questions_au AFTER UPDATE ON questions BEGIN
        INSERT INTO questions_fts(questions_fts, rowid, prompt_text) VALUES('delete', old.id, old.prompt_text);
        INSERT INTO questions_fts(rowid, prompt_text) VALUES (new.id, new.prompt_text);
      END;
    `);
    ftsEnabled = true;
    const docs = db.prepare('SELECT COUNT(*) AS n FROM questions').get().n;
    const indexed = db.prepare('SELECT COUNT(*) AS n FROM questions_fts').get().n;
    if (docs !== indexed) db.exec("INSERT INTO questions_fts(questions_fts) VALUES('rebuild')");
  } catch (err) {
    ftsEnabled = false;
    console.warn('[questions] FTS5 unavailable; similar-question search will use LIKE:', err.message);
  }
}

function insert(db, skillId, question, options = {}) {
  const skill = core.SKM[skillId];
  if (!skill) return null;
  const data = serialize(skillId, question);
  const fp = fingerprint(question.prompt);
  const now = Date.now();
  const info = db.prepare(`
    INSERT OR IGNORE INTO questions
      (skill_id, unit, type, prompt, prompt_text, hint, steps, answer, answer_tex, options, fields, data, fingerprint, created_at, updated_at, source, status, kp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    skillId,
    skill.unit,
    String(question.type || ''),
    String(question.prompt || ''),
    searchText(question),
    question.hint == null ? null : String(question.hint),
    JSON.stringify(question.steps || []),
    question.ans == null ? null : String(question.ans),
    question.ansTex == null ? null : String(question.ansTex),
    question.options ? JSON.stringify(question.options) : null,
    question.fields ? JSON.stringify(question.fields) : null,
    JSON.stringify(data),
    fp,
    now,
    now,
    options.source === 'manual' ? 'manual' : 'generated',
    STATUSES.has(options.status) ? options.status : 'active',
    question.kp == null || question.kp === '' ? null : Number(question.kp),
  );
  if (!info.changes) return null;
  return { id: Number(info.lastInsertRowid), fingerprint: fp, ...data };
}

function generate(db, skillId, exclude = new Set(), kp) {
  const skill = core.SKM[skillId];
  if (!skill || typeof skill.gen !== 'function') return null;
  const wantKp = kp == null || kp === '' ? null : Number(kp);
  for (let attempt = 0; attempt < 80; attempt++) {
    let question;
    try { question = wantKp == null ? skill.gen() : skill.gen(wantKp); } catch (err) { continue; }
    if (!question || !question.prompt || !question.type) continue;
    if (wantKp != null) question.kp = wantKp;
    const fp = fingerprint(question.prompt);
    if (exclude.has(fp)) continue;
    exclude.add(fp);
    const row = insert(db, skillId, question);
    if (row) return row;
    // The prompt is already in the bank. Seeded rows were stored before key points
    // existed (kp is NULL), so a key point whose generator has only a few prompts can
    // collide with every one of them. Reuse the stored row and tag its key point, so
    // the kp-filtered pool is never left empty by a fingerprint clash.
    if (wantKp != null) {
      const existing = db.prepare("SELECT * FROM questions WHERE skill_id = ? AND fingerprint = ? AND status = 'active'").get(skillId, fp);
      if (existing && (existing.kp == null || Number(existing.kp) === wantKp)) {
        if (existing.kp == null) {
          db.prepare('UPDATE questions SET kp = ? WHERE id = ? AND kp IS NULL').run(wantKp, existing.id);
          existing.kp = wantKp;
        }
        return rowToQuestion(existing);
      }
    }
  }
  return null;
}

function rowToQuestion(row) {
  return {
    id: row.id,
    skillId: row.skill_id,
    fingerprint: row.fingerprint,
    source: row.source,
    status: row.status,
    ...JSON.parse(row.data),
  };
}

function next(db, skillId, exclude = [], opts = {}) {
  const skill = core.SKM[skillId];
  if (!skill || skill.status !== 'active') return null;
  const seen = [...new Set(exclude.map(String).filter(Boolean))].slice(-250);
  const wantKp = opts && opts.kp != null && opts.kp !== '' ? Number(opts.kp) : null;
  const kpClause = wantKp == null ? '' : ' AND kp = ?';
  const kpArgs = wantKp == null ? [] : [wantKp];
  let row;
  if (seen.length) {
    const marks = seen.map(() => '?').join(',');
    row = db.prepare(`SELECT * FROM questions WHERE skill_id = ? AND status = 'active'${kpClause} AND fingerprint NOT IN (${marks}) ORDER BY RANDOM() LIMIT 1`).get(skillId, ...kpArgs, ...seen);
  } else {
    row = db.prepare(`SELECT * FROM questions WHERE skill_id = ? AND status = 'active'${kpClause} ORDER BY RANDOM() LIMIT 1`).get(skillId, ...kpArgs);
  }
  if (!row) {
    const generated = generate(db, skillId, new Set(seen), wantKp);
    if (generated) return generated;
    // Out of unseen questions: repeating one beats a dead end mid-session.
    row = db.prepare(`SELECT * FROM questions WHERE skill_id = ? AND status = 'active'${kpClause} ORDER BY RANDOM() LIMIT 1`).get(skillId, ...kpArgs);
    if (!row && wantKp != null) {
      // Nothing at all for this key point: fall back to the topic's other questions.
      console.warn(`[questions] no questions for ${skillId} kp ${wantKp}; serving another question from the topic`);
      row = db.prepare(`SELECT * FROM questions WHERE skill_id = ? AND status = 'active'${seen.length ? ` AND fingerprint NOT IN (${seen.map(() => '?').join(',')})` : ''} ORDER BY RANDOM() LIMIT 1`).get(skillId, ...seen)
        || db.prepare("SELECT * FROM questions WHERE skill_id = ? AND status = 'active' ORDER BY RANDOM() LIMIT 1").get(skillId);
    }
    if (!row) console.warn(`[questions] empty pool for ${skillId}${wantKp == null ? '' : ' kp ' + wantKp}`);
  }
  return row ? rowToQuestion(row) : null;
}

const STOP = new Set([
  'the', 'and', 'for', 'with', 'from', 'what', 'find', 'solve', 'value', 'exact', 'your', 'answer',
  'question', 'using', 'given', 'round', 'decimals', 'decimal', 'simplify', 'evaluate', 'following',
  'single', 'write', 'form', 'into', 'than', 'that', 'this', 'are', 'not', 'use', 'all', 'has', 'one',
  'two', 'which', 'how', 'many', 'much', 'does', 'when', 'where', 'why', 'each', 'there', 'then',
]);

function queryTerms(text, limit = 16) {
  const words = String(text || '').toLowerCase().match(/[a-z0-9]+/g) || [];
  return [...new Set(words.filter(w => w.length > 1 && !STOP.has(w)))].slice(0, limit);
}

function ftsQuery(text) {
  return queryTerms(text).map(term => `"${term}"`).join(' OR ');
}

const activeTopic = id => {
  const skill = core.SKM[id];
  return !!skill && skill.status === 'active';
};

function similar(db, id, limit = 5) {
  const row = db.prepare("SELECT * FROM questions WHERE id = ? AND status = 'active'").get(id);
  if (!row || !activeTopic(row.skill_id)) return null;
  const n = Math.max(1, Math.min(20, Number(limit) || 5));
  let rows = [];
  if (ftsEnabled) {
    const match = ftsQuery(row.prompt_text);
    if (match) {
      try {
        rows = db.prepare(`
          SELECT q.id, q.skill_id, q.prompt, bm25(questions_fts) AS rank
          FROM questions_fts JOIN questions q ON q.id = questions_fts.rowid
          WHERE questions_fts MATCH ? AND q.id <> ? AND q.status = 'active'
          ORDER BY (q.skill_id = ?) DESC, rank ASC
          LIMIT ?
        `).all(match, id, row.skill_id, n);
      } catch (err) {
        rows = [];
      }
    }
  }
  rows = rows.filter(r => activeTopic(r.skill_id));
  if (!rows.length) {
    rows = db.prepare(`
      SELECT id, skill_id, prompt, 0 AS rank FROM questions
      WHERE skill_id = ? AND id <> ? AND status = 'active'
      ORDER BY RANDOM() LIMIT ?
    `).all(row.skill_id, id, n);
  }
  return rows.map(r => ({ id: r.id, skillId: r.skill_id, prompt: r.prompt, score: r.rank }));
}

function search(db, text, limit = 10) {
  const n = Math.max(1, Math.min(50, Number(limit) || 10));
  const match = ftsQuery(text);
  if (ftsEnabled && match) {
    try {
      const rows = db.prepare(`
        SELECT q.id, q.skill_id, q.prompt, bm25(questions_fts) AS rank
        FROM questions_fts JOIN questions q ON q.id = questions_fts.rowid
        WHERE questions_fts MATCH ? AND q.status = 'active'
        ORDER BY rank ASC LIMIT ?
      `).all(match, n);
      if (rows.length) {
        const active = rows.filter(r => activeTopic(r.skill_id));
        if (active.length) return active.map(r => ({ id: r.id, skillId: r.skill_id, prompt: r.prompt, score: r.rank }));
      }
    } catch (err) {}
  }
  const terms = queryTerms(text);
  if (!terms.length) return [];
  const like = `%${terms[0]}%`;
  return db.prepare(`
    SELECT id, skill_id, prompt, 0 AS rank FROM questions
    WHERE prompt_text LIKE ? AND status = 'active' ORDER BY RANDOM() LIMIT ?
  `).all(like, n).filter(r => activeTopic(r.skill_id)).map(r => ({ id: r.id, skillId: r.skill_id, prompt: r.prompt, score: r.rank }));
}

function seed(db, perSkill = 8) {
  let added = 0;
  // Only live items count, so retired ones are replaced at start-up.
  const countFor = db.prepare("SELECT COUNT(*) AS n FROM questions WHERE skill_id = ? AND status = 'active'");
  const fingerprintsFor = db.prepare('SELECT fingerprint FROM questions WHERE skill_id = ?');
  db.exec('BEGIN');
  try {
    for (const skill of core.SK) {
      if (skill.status !== 'active' || typeof skill.gen !== 'function') continue;
      const have = countFor.get(skill.id).n;
      if (have >= perSkill) continue;
      const seen = new Set(fingerprintsFor.all(skill.id).map(r => r.fingerprint));
      for (let i = have; i < perSkill; i++) {
        if (!generate(db, skill.id, seen)) break;
        added++;
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return added;
}

function count(db) {
  return db.prepare('SELECT COUNT(*) AS n FROM questions').get().n;
}

function getActive(db, id) {
  const row = db.prepare("SELECT * FROM questions WHERE id = ? AND status = 'active'").get(id);
  return row && activeTopic(row.skill_id) ? rowToQuestion(row) : null;
}

function adminGet(db, id) {
  const row = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
  if (!row) return null;
  return {
    ...rowToQuestion(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    topic: core.SKM[row.skill_id] ? core.SKM[row.skill_id].name : row.skill_id,
  };
}

function filterClause(filters = {}) {
  const where = [];
  const params = [];
  if (filters.skillId) { where.push('skill_id = ?'); params.push(String(filters.skillId)); }
  if (filters.status && filters.status !== 'all') {
    if (!STATUSES.has(filters.status)) throw qerr('Status must be active, hidden, deleted or all.');
    where.push('status = ?'); params.push(filters.status);
  }
  if (filters.source && filters.source !== 'all') {
    if (!['generated', 'manual'].includes(filters.source)) throw qerr('Source must be generated, manual or all.');
    where.push('source = ?'); params.push(filters.source);
  }
  const text = cleanText(filters.q, 200);
  if (text) {
    where.push('(prompt_text LIKE ? OR skill_id LIKE ?)');
    params.push(`%${text}%`, `%${text}%`);
  }
  return { clause: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

function adminList(db, filters = {}) {
  const { clause, params } = filterClause(filters);
  const total = db.prepare(`SELECT COUNT(*) AS n FROM questions ${clause}`).get(...params).n;
  const limit = Math.max(1, Math.min(100, Number(filters.limit) || 50));
  const offset = Math.max(0, Number(filters.offset) || 0);
  const rows = db.prepare(`
    SELECT id, skill_id, type, prompt_text, status, source, created_at, updated_at
    FROM questions ${clause} ORDER BY id DESC LIMIT ? OFFSET ?
  `).all(...params, limit, offset);
  return {
    total, limit, offset,
    items: rows.map(r => ({
      id: r.id, skillId: r.skill_id, topic: core.SKM[r.skill_id] ? core.SKM[r.skill_id].name : r.skill_id,
      type: r.type, promptText: r.prompt_text, status: r.status, source: r.source,
      createdAt: r.created_at, updatedAt: r.updated_at,
    })),
  };
}

function adminExport(db, filters = {}) {
  const { clause, params } = filterClause(filters);
  const rows = db.prepare(`SELECT * FROM questions ${clause} ORDER BY id`).all(...params);
  return rows.map(r => ({
    id: r.id, skillId: r.skill_id, status: r.status, source: r.source,
    question: JSON.parse(r.data),
  }));
}

function duplicateQuestion(db, skillId, prompt, excludeId) {
  if (!core.SKM[skillId]) throw qerr('Unknown topic.');
  const text = safeHtml(prompt, 4000);
  if (!text) throw qerr('Prompt is required.');
  const fp = fingerprint(text);
  return db.prepare(`
    SELECT id, prompt, status FROM questions
    WHERE skill_id = ? AND fingerprint = ? AND id <> ?
  `).get(skillId, fp, Number(excludeId) || 0) || null;
}

const CSV_COLUMNS = [
  'id', 'skillId', 'status', 'source', 'type', 'prompt', 'hint', 'steps', 'ans', 'ansTex',
  'val', 'vals', 'undef', 'exact', 'var', 'sample', 'tol', 'options', 'fields', 'reject',
];

function csvCell(value) {
  if (value == null) return '';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function exportCsv(items) {
  const lines = [CSV_COLUMNS.join(',')];
  for (const item of items) {
    const q = item.question || {};
    const row = {
      id: item.id, skillId: item.skillId, status: item.status, source: item.source,
      type: q.type, prompt: q.prompt, hint: q.hint, steps: q.steps, ans: q.ans, ansTex: q.ansTex,
      val: q.val, vals: q.vals, undef: q.undef, exact: q.exact, var: q.var, sample: q.sample,
      tol: q.tol, options: q.options, fields: q.fields, reject: q.reject,
    };
    lines.push(CSV_COLUMNS.map(name => csvCell(row[name])).join(','));
  }
  return lines.join('\n') + '\n';
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (quoted) throw qerr('CSV has an unterminated quoted field.');
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(cell => String(cell).trim() !== ''));
}

function parseCsvQuestions(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw qerr('CSV needs a header and at least one question.');
  const headers = rows[0].map(h => h.trim());
  for (const name of ['skillId', 'type', 'prompt'])
    if (!headers.includes(name)) throw qerr(`CSV is missing the ${name} column.`);
  const value = (row, name) => {
    const i = headers.indexOf(name);
    return i < 0 || row[i] == null ? '' : String(row[i]);
  };
  const items = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const skillId = value(row, 'skillId').trim();
    if (!skillId) throw qerr(`CSV row ${r + 1}: skillId is required.`);
    const q = { type: value(row, 'type').trim(), prompt: value(row, 'prompt') };
    const hint = value(row, 'hint'); if (hint) q.hint = hint;
    const json = name => {
      const raw = value(row, name).trim();
      if (!raw) return undefined;
      try { return JSON.parse(raw); }
      catch (err) { throw qerr(`CSV row ${r + 1}: ${name} is not valid JSON.`); }
    };
    const number = name => {
      const raw = value(row, name).trim();
      if (!raw) return undefined;
      const n = Number(raw);
      if (!Number.isFinite(n)) throw qerr(`CSV row ${r + 1}: ${name} must be a number.`);
      return n;
    };
    const boolean = name => {
      const raw = value(row, name).trim().toLowerCase();
      if (!raw) return undefined;
      return raw === 'true' || raw === '1' || raw === 'yes';
    };
    q.steps = json('steps') || [];
    const ans = value(row, 'ans'); if (ans !== '') q.ans = ans;
    const ansTex = value(row, 'ansTex'); if (ansTex !== '') q.ansTex = ansTex;
    const val = number('val'); if (val !== undefined) q.val = val;
    const vals = json('vals'); if (vals !== undefined) q.vals = vals;
    const undef = boolean('undef'); if (undef !== undefined) q.undef = undef;
    const exact = boolean('exact'); if (exact !== undefined) q.exact = exact;
    const variable = value(row, 'var'); if (variable) q.var = variable;
    const sample = json('sample'); if (sample !== undefined) q.sample = sample;
    const tol = number('tol'); if (tol !== undefined) q.tol = tol;
    const options = json('options'); if (options !== undefined) q.options = options;
    const fields = json('fields'); if (fields !== undefined) q.fields = fields;
    const reject = value(row, 'reject'); if (reject) q.reject = reject;
    items.push({ skillId, question: q });
  }
  return items;
}

function parseJsonImport(text) {
  let data;
  try { data = JSON.parse(String(text || '')); }
  catch (err) { throw qerr('Import JSON is not valid JSON.'); }
  if (data && Array.isArray(data.items)) data = data.items;
  if (!Array.isArray(data)) throw qerr('Import JSON must be an array or {items:[...]}.');
  return data;
}

function importQuestions(db, items) {
  if (!Array.isArray(items) || !items.length) throw qerr('No questions to import.');
  const result = { added: 0, skipped: 0, errors: [], errorCount: 0 };
  db.exec('BEGIN');
  try {
    items.forEach((item, i) => {
      try {
        const skillId = String(item && item.skillId || '');
        const question = item && item.question ? item.question : item;
        if (!skillId) throw qerr('Missing skillId.');
        addManual(db, skillId, question);
        result.added++;
      } catch (err) {
        if (/already exists/i.test(err.message)) result.skipped++;
        else {
          result.errorCount++;
          if (result.errors.length < 20) result.errors.push({ row: i + 1, error: err.message });
        }
      }
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return result;
}

function addManual(db, skillId, input) {
  if (!core.SKM[skillId]) throw qerr('Unknown topic.');
  const question = normalizeQuestion(input);
  const row = insert(db, skillId, question, { source: 'manual', status: 'active' });
  if (!row) throw qerr('A question with this prompt already exists in that topic.');
  return adminGet(db, row.id);
}

function updateQuestion(db, id, skillId, input) {
  const row = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
  if (!row) return null;
  const nextSkillId = skillId || row.skill_id;
  const skill = core.SKM[nextSkillId];
  if (!skill) throw qerr('Unknown topic.');
  const question = normalizeQuestion(input);
  const data = serialize(nextSkillId, question);
  const fp = fingerprint(question.prompt);
  try {
    db.prepare(`
      UPDATE questions SET skill_id = ?, unit = ?, type = ?, prompt = ?, prompt_text = ?, hint = ?, steps = ?,
        answer = ?, answer_tex = ?, options = ?, fields = ?, data = ?, fingerprint = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextSkillId,
      skill.unit,
      String(question.type || ''),
      String(question.prompt || ''),
      searchText(question),
      question.hint == null ? null : String(question.hint),
      JSON.stringify(question.steps || []),
      question.ans == null ? null : String(question.ans),
      question.ansTex == null ? null : String(question.ansTex),
      question.options ? JSON.stringify(question.options) : null,
      question.fields ? JSON.stringify(question.fields) : null,
      JSON.stringify(data),
      fp,
      Date.now(),
      id,
    );
  } catch (err) {
    if (/UNIQUE constraint failed/i.test(err.message)) throw qerr('A question with this prompt already exists in that topic.');
    throw err;
  }
  return adminGet(db, id);
}

function setStatus(db, id, status) {
  if (!STATUSES.has(status)) throw qerr('Status must be active, hidden or deleted.');
  const info = db.prepare('UPDATE questions SET status = ?, updated_at = ? WHERE id = ?').run(status, Date.now(), id);
  return !!info.changes;
}

function testAnswer(input, answer) {
  const q = normalizeQuestion(input);
  if (q.type === 'fields') {
    const parts = Array.isArray(answer) ? answer : String(answer == null ? '' : answer).split(/\s*[,|]\s*/);
    return core.check(q, parts);
  }
  if (q.type === 'mc') {
    const raw = String(answer == null ? '' : answer).trim();
    let index = -1;
    if (/^[A-Ha-h]$/.test(raw)) index = raw.toUpperCase().charCodeAt(0) - 65;
    else if (/^\d+$/.test(raw)) index = Number(raw) - 1;
    else index = q.options.findIndex(o => o.tex === raw);
    if (index < 0 || index >= q.options.length) throw qerr('For multiple choice, test with A, B, C… or the exact option text.');
    return core.check(q, index);
  }
  return core.check(q, answer);
}

function skills() {
  return core.SK.map(s => ({ id: s.id, name: s.name, unit: s.unit, source: s.source || 'builtin', status: s.status || 'active' }));
}

function units() {
  return core.UNITS.map(([id, name]) => ({ id, name }));
}

module.exports = {
  GEN_REVISIONS, retireStaleGenerated, retireWrongAnswers, flagWrongAnswer,
  init, seed, next, similar, search, count, fingerprint, searchText, serialize, hasSkill: id => !!core.SKM[id],
  getActive, adminGet, adminList, adminExport, duplicateQuestion, exportCsv, parseCsvQuestions, parseJsonImport, importQuestions,
  addManual, updateQuestion, setStatus, testAnswer, skills, units, normalizeQuestion,
};

if (require.main === module) {
  const fs = require('node:fs');
  const path = require('node:path');
  const { DatabaseSync } = require('node:sqlite');
  const dir = process.env.DATA_DIR || path.join(__dirname, 'data');
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'togisumasu.sqlite'));
  init(db);
  const command = process.argv[2] || 'stats';
  if (command === 'seed') {
    const per = Number(process.argv[3] || process.env.QUESTION_SEED_PER_SKILL || 8);
    const added = seed(db, per);
    console.log(`Added ${added} questions; ${count(db)} total.`);
  } else {
    console.log(`${count(db)} questions in ${path.join(dir, 'togisumasu.sqlite')} (FTS5 ${ftsEnabled ? 'on' : 'off'}).`);
  }
  db.close();
}
