/* ===== mastery: knowledge points, key-prerequisite remediation, FIRe =====
   Shared by the browser and the server. No DOM.

   Parameters live in Mastery.FIRE and Mastery.LESSON. They are the single
   config for hierarchical spaced repetition and staged lessons.

   FIRe follows The Math Academy Way, Ch. 29:
   - Encompassing edges point from an advanced topic to a simpler subskill,
     with weight w in [0, 1] (the fraction of the simpler topic practised
     by a random problem on the advanced one).
   - A success on topic T sends credit *down* the graph: it pushes back the
     due dates of simpler topics that T encompasses, in proportion to the
     strongest path weight (product of edge weights).
   - A failure on topic T sends a penalty *up* the graph: it pulls in the due
     dates of more advanced topics that encompass T. (A miss on a component
     skill is evidence that the advanced skill has slipped too.)
   - Implicit credit is discounted when the answered item was early (the
     topic was not yet due), because memory is still high.
   - Implicit penalties never put a topic into repair or change its level;
     they only move due dates. Direct failures still use the existing
     repair / level-down rules.
*/
'use strict';
(function (root) {

// FSRS-6 via the official ts-fsrs library, vendored unchanged (public/vendor/ts-fsrs.umd.js, MIT; see public/vendor/README.md).
const TSFSRS = (root && root.FSRS && root.FSRS.fsrs) ? root.FSRS : (typeof require === 'function' ? require('./vendor/ts-fsrs.umd.js') : null);

const DAY = 864e5;
const INT = [0, 1, 3, 7, 16, 35, 70];
const DAILY = {
  // XP is roughly one point per minute of focused work. The default daily goal is half an hour;
  // a learner can pick another preset in Settings (stored on the progress document as `goal`).
  goalXp: 30,
  goalPresets: [20, 30, 45, 60],
  // XP is earned per TASK, when the task is completed, not per correct answer (TOG-38).
  // Design and sources: docs/research/xp-design.md. One config; nothing else hard-codes XP.
  xp: {
    // Expected focused minutes for a serious (but imperfect) learner: 1 XP is about 1 minute.
    base: {
      kp: 6,          // one knowledge point: its worked example, then practice until 2 in a row
      topic: 7,       // a topic without knowledge points: notes, then 3 in a row
      repair: 5,      // a refresher, then 2 in a row
      review: 2,      // one due review question (with its worked solution)
      shore: 2,       // one key-prerequisite review question
      mixed: 1,       // per question in a mixed-review set
      fluency: 0.4,   // per question in a timed fluency set (20 s target plus checking)
      quiz: 2,        // per generated quiz question (no hints, method not given)
      paperMark: 1.2, // per mark on a pre-2022 NSC question (150 marks in 3 hours)
    },
    // Mixed review and fluency are sets; a set completes after this many questions,
    // or when the session ends (then it is paid pro rata).
    setSize: { mixed: 4, fluency: 5 },
    // Accuracy over the task's attempts -> share of the base. Honest struggle still earns a little,
    // because a Togi task always runs until it is passed.
    bands: [[0.8, 1], [0.6, 0.75], [0.4, 0.5], [0, 0.25]],
    // Perfect, hint-free run of at least minPerfect questions: +20% of the base, at least 1 XP.
    perfectBonus: 0.2,
    minPerfect: 2,
    // A wrong answer faster than this looks like a rapid guess (normative threshold, NT10 style:
    // about 10% of a typical item time, capped at 10 s). "Show solution" / "I don't know" is
    // honest and never counts as a guess.
    guessMs: 5000,
    fluencyGuessMs: 2000,
    guessCost: 1,     // each guess takes 1 XP off the task
    blownOff: 0.5,    // guesses on at least half the attempts: the task earns 0 XP
    maxPenalty: 3,    // repeated blown-off tasks in a row: -1, -2, then at most -3 XP
    maxOpen: 40,      // open task records kept on the progress document
    staleSetMs: 6 * 3600 * 1000, // an open set left this long is closed before a new one starts
  },
  quiz: {
    maxDefers: 2,
    deferDays: 2,
    minMastered: 3,
    recentWaitDays: 4,
  },
};
const GOAL = DAILY.goalXp;

// The learner's daily XP goal: one of the presets, else the default.
function goalOf(progress) {
  const g = progress && Number(progress.goal);
  return DAILY.goalPresets.includes(g) ? g : DAILY.goalXp;
}
function setGoal(progress, goal) {
  const g = Number(goal);
  if (!DAILY.goalPresets.includes(g)) throw new Error('Pick a daily goal of ' + DAILY.goalPresets.join(', ') + ' XP.');
  return { ...(progress || emptyProgress()), goal: g };
}

const FIRE = {
  // Weight used for a direct prerequisite when no manual encompassing exists.
  directWeight: 0.75,
  // Extra decay applied per hop after the first on a default (non-manual) path.
  // Manual edges are left as written; the path product still compounds them.
  hopDecay: 0.7,
  // Paths weaker than this are ignored.
  minWeight: 0.08,
  // A successful item of weight 1 pushes an ancestor's due date by this
  // fraction of that ancestor's current interval.
  creditScale: 0.85,
  // A failed item of weight 1 pulls a descendant's due date earlier by this
  // fraction of that descendant's current interval.
  penaltyScale: 0.5,
  // Multiplier for implicit credit when the answered topic was not yet due.
  earlyCredit: 0.4,
  // Do not push a due date more than this many intervals past now.
  maxHorizonIntervals: 1,
};

const LESSON = {
  // Correct close-variants required to pass a knowledge point (after the
  // worked example). A topic with one knowledge point therefore needs this
  // many correct items, not three mixed-difficulty items.
  passCount: 2,
  // Failed repair attempts (or failed answers on the same knowledge point)
  // before a key-prerequisite review is queued.
  failsBeforeShore: 2,
  // Max repair tries in a session before the session stops, same as before.
  maxRepairTries: 6,
};

// Per-learner, per-topic review spacing. The next interval is
// INT[level] * ease * 1 day. Ease starts at 1 (same as the fixed
// schedule) and is stored on the skill; missing ease reads as 1, so
// older progress is unchanged. FIRe credit and penalties use the same
// eased interval, so implicit reviews stay in proportion.
const SPACING = {
  defaultEase: 1,
  minEase: 0.5,
  maxEase: 1.6,
  failStep: 0.15,
  slowStep: 0.08,
  cleanStep: 0.08,
  cleanNeeded: 2,
  quickMs: 45000,
  slowMs: 90000,
};

// Backup to the two-misses rule: if recent accuracy on a topic falls
// below the threshold over this many tries, queue a key-prerequisite
// review. One config, used everywhere.
const RATE = {
  window: 6,
  minAccuracy: 0.5,
};

// Optional Unit 0 placement. Unit 0 stays the default taught path.
// A strong pass can mark that topic mastered; ancestors are inferred
// only when they are necessary for a strong pass and nothing in their
// subtree was missed, slow, or skipped.
const PLACEMENT = {
  unit: 'c0',
  maxItems: 14,
  passMs: 90000,
  firstIntervalDays: 1,
};

// Short, lightly timed fluency sets, only inside mixed review of
// already-mastered automatic skills. Never in new lessons.
const FLUENCY = {
  topics: ['exp-int', 'exp-rat', 'radicals', 'factoring', 'special-angles', 'basic-identities', 'power-rule'],
  setSize: 5,
  targetMs: 20000,
  cooldownDays: 1,
};

function clampEase(value) {
  const n = Number(value);
  const e = Number.isFinite(n) ? n : SPACING.defaultEase;
  return Math.max(SPACING.minEase, Math.min(SPACING.maxEase, e));
}

function easeOf(skill) {
  if (!skill || skill.ease == null) return SPACING.defaultEase;
  return clampEase(skill.ease);
}

function intervalMs(lv, ease) {
  const i = Math.max(1, Math.min(INT.length - 1, lv | 0));
  return Math.round(INT[i] * clampEase(ease == null ? SPACING.defaultEase : ease) * DAY);
}

/* ---------- FSRS memory model (TOG-40) ----------
   Scheduling uses FSRS-6 (ts-fsrs, default weights). Each mastered topic carries a compact card on skill.fs:
     { s: stability in days, d: difficulty 1-10, lr: last review (ms), n: reviews, l: lapses, st: FSRS state }
   skill.due stays Togi's scheduling truth: a direct review sets it from FSRS, FIRe moves it, and repairs,
   shore-ups and exam evidence can pull it in. Retrievability always comes from the card.
   A topic mastered before TOG-40 has no card; fsOf() derives one from its old interval (stability = that
   interval / intervalPerStability, last review = due - interval), so its due date is unchanged and recall at the due date equals the target retention (FSRS_CFG.retention).
   The old level ladder (INT) and ease survive only for that conversion and the level shown in the UI.
   Design note: docs/research/fsrs-design.md */
const FSRS_CFG = {
  // Target recall at the moment a review comes due (the "desired retention" dial). 0.85 means about 15% of
  // reviews are expected to be forgotten, for fewer reviews than 0.9. Change only this number to move the dial.
  retention: 0.85,
  // A school-year ceiling. FSRS's own default is 100 years.
  maxIntervalDays: 365,
  // A correct answer faster than this may be a lucky guess, so it is never rated Easy.
  guessMs: 5000,
  fluencyGuessMs: 2000,
  // Review-log entries kept on the progress document until the server has them (a ring buffer).
  logMax: 300,
  minStability: 0.01,
};
const RATING = { again: 1, hard: 2, good: 3, easy: 4 };
const FSTATE = { new: 0, learning: 1, review: 2, relearning: 3 };
const FSRS_PARAMS = TSFSRS ? TSFSRS.generatorParameters({ request_retention: FSRS_CFG.retention, maximum_interval: FSRS_CFG.maxIntervalDays, enable_fuzz: false, enable_short_term: false }) : null;
const FS = TSFSRS ? TSFSRS.fsrs(FSRS_PARAMS) : null;
// FSRS stability S is the time for recall to fall to 90%. A review is due when recall falls to FSRS_CFG.retention,
// which is intervalPerStability x S days later (1 at 0.9, about 1.9 at 0.85). Used to keep legacy due dates and FIRe
// shifts in the same units as the library's own intervals.
const intervalPerStability = (() => {
  if (!FSRS_PARAMS) return 1;
  const decay = -FSRS_PARAMS.w[20];
  const factor = Math.pow(0.9, 1 / decay) - 1;
  return (Math.pow(FSRS_CFG.retention, 1 / decay) - 1) / factor;
})();
const r4 = x => Math.round(x * 1e4) / 1e4;
const r2 = x => Math.round(x * 100) / 100;

function legacyDifficulty(ease) {
  return r4(Math.max(1, Math.min(10, 5 + (1 - clampEase(ease)) * 6)));
}

// The topic's FSRS card in compact form, or null if it is not mastered.
function fsOf(raw) {
  const s = asSkill(raw);
  if (s.lv <= 0) return null;
  if (s.fs && s.fs.s > 0 && Number.isFinite(s.fs.lr)) return s.fs;
  const S = intervalMs(s.lv, s.ease) / DAY / intervalPerStability;
  const lr = s.due ? s.due - S * intervalPerStability * DAY : (s.last || 0);
  return { s: r4(S), d: legacyDifficulty(s.ease), lr, n: s.lv, l: 0, st: FSTATE.review };
}

// `now` clamps the last review so a card can never be reviewed "before" it was last seen (ts-fsrs rejects that).
function toCard(fsc, due, now) {
  const lr = now == null ? fsc.lr : Math.min(fsc.lr, now);
  return {
    due: new Date(due), stability: fsc.s, difficulty: fsc.d,
    scheduled_days: Math.max(0, Math.round((due - lr) / DAY)),
    reps: fsc.n || 0, lapses: fsc.l || 0, learning_steps: 0,
    state: fsc.st == null ? FSTATE.review : fsc.st, last_review: new Date(lr),
  };
}

function fromCard(card) {
  return { s: r4(card.stability), d: r4(card.difficulty), lr: +card.last_review, n: card.reps, l: card.lapses, st: card.state };
}

// FSRS retrievability now (0-1), or null for a topic that is not mastered.
function retrievability(raw, now) {
  const s = asSkill(raw);
  const fsc = fsOf(s);
  if (!fsc || !FS) return null;
  return FS.retrievability(toCard(fsc, s.due || now, now), new Date(now), false);
}

function stabilityOf(raw) {
  const fsc = fsOf(raw);
  return fsc ? fsc.s : 0;
}

// One full FSRS review of a topic at `now`. A topic with no card starts a new one.
function fsrsReview(raw, rating, now) {
  const s = asSkill(raw);
  const fsc = fsOf(s);
  const card = fsc ? toCard(fsc, s.due || now, now) : TSFSRS.createEmptyCard(new Date(now));
  const out = FS.next(card, new Date(now), rating).card;
  return {
    fs: fromCard(out), due: +out.due, state: fsc ? fsc.st : FSTATE.new,
    elapsed: fsc ? Math.max(0, (now - Math.min(fsc.lr, now)) / DAY) : 0,
    scheduled: fsc ? Math.max(0, ((s.due || now) - Math.min(fsc.lr, now)) / DAY) : 0,
  };
}

// Togi outcome -> FSRS rating. A miss is Again. A hint or a slow pass is Hard. A quiz or exam answer,
// or one with no timing, is Good. A very fast pass might be a guess, so it is Good, never Easy.
// Easy needs a quick, unhinted pass that follows another one (the same "clean" streak ease used).
function ratingFor(input, skill) {
  const i = input || {};
  if (!i.ok) return RATING.again;
  if (i.hint) return RATING.hard;
  const ms = i.ms;
  if (i.mode === 'quiz' || i.mode === 'nsc' || ms == null || !Number.isFinite(ms)) return RATING.good;
  if (ms >= SPACING.slowMs) return RATING.hard;
  if (ms < (i.mode === 'fluency' ? FSRS_CFG.fluencyGuessMs : FSRS_CFG.guessMs)) return RATING.good;
  if (ms <= SPACING.quickMs && (asSkill(skill).clean || 0) + 1 >= SPACING.cleanNeeded) return RATING.easy;
  return RATING.good;
}

// FIRe as partial FSRS reviews. `w` is the graph weight (already scaled). Credit moves the topic's memory
// a fraction w of the way towards where a full Good review now would put it (stability rises, the last
// review date stays). A penalty moves it a fraction w towards a lapse (Again now). Togi's due date moves
// by the same amount of time, as FIRe always did.
function partialReview(raw, w, now, dir) {
  const s = asSkill(raw);
  const fsc = fsOf(s);
  if (!fsc || !FS || !(w > 0)) return null;
  const lr = Math.min(fsc.lr, now);
  const memDue = lr + fsc.s * intervalPerStability * DAY;
  const card = toCard(fsc, s.due || now, now);
  if (dir === 'credit') {
    const good = FS.next(card, new Date(now), RATING.good).card;
    const goodDue = now + good.stability * intervalPerStability * DAY;
    if (goodDue <= memDue) return null;
    const shift = Math.min(1, w) * (goodDue - memDue);
    const base = Math.max(s.due || 0, now);
    const due = Math.min(base + shift, Math.max(base, goodDue));
    return { fs: { ...fsc, lr, s: r4((memDue + shift - lr) / DAY / intervalPerStability) }, due };
  }
  const again = FS.next(card, new Date(now), RATING.again).card;
  const againDue = now + again.stability * intervalPerStability * DAY;
  if (againDue >= memDue) return null;
  const shift = Math.min(1, w) * (memDue - againDue);
  const S = Math.max(FSRS_CFG.minStability, (memDue - shift - lr) / DAY / intervalPerStability);
  return { fs: { ...fsc, lr, s: r4(S) }, due: Math.max(now, (s.due || 0) - shift) };
}

/* ---------- review log (FSRS revlog-compatible) ----------
   One compact row per direct answer and per implicit (FIRe) review, queued on progress.rlq until the
   server copies it into SQLite (review_log). The queue is a ring buffer of FSRS_CFG.logMax rows.
   Row: [topic, t (ms), rating 1-4, state before (0 new, 1 learning, 2 review, 3 relearning),
         elapsed days, scheduled days, answer ms | null, kind (0 direct, 1 implicit credit, 2 implicit penalty),
         weight (1 for direct), mode, applied to the card (1) or logged only (0)] */
const REVLOG_FIELDS = ['topic', 't', 'rating', 'state', 'elapsed', 'scheduled', 'ms', 'kind', 'weight', 'mode', 'applied'];
const REVLOG_KIND = { direct: 0, credit: 1, penalty: 2 };

function logReview(progress, row) {
  const q = Array.isArray(progress.rlq) ? progress.rlq.slice() : [];
  q.push(row);
  if (q.length > FSRS_CFG.logMax) q.splice(0, q.length - FSRS_CFG.logMax);
  return { ...progress, rlq: q };
}

function revlogRow(id, now, rating, state, elapsed, scheduled, ms, kind, weight, mode, applied) {
  return [String(id), now, rating, state, r2(elapsed || 0), r2(scheduled || 0), Number.isFinite(ms) ? Math.round(ms) : null, kind, r2(weight == null ? 1 : weight), String(mode || ''), applied ? 1 : 0];
}

function revlogObject(row) {
  const o = {};
  REVLOG_FIELDS.forEach((k, i) => { o[k] = row[i]; });
  return o;
}

// Give every mastered topic an explicit FSRS card derived from its current schedule. Due dates, levels and
// everything else are left alone, and running it twice changes nothing.
function migrateProgress(progress) {
  if (!progress || typeof progress !== 'object' || !progress.skills) return progress;
  const skills = {};
  let changed = false;
  for (const [id, raw] of Object.entries(progress.skills)) {
    const s = raw && typeof raw === 'object' ? raw : {};
    if ((s.lv || 0) > 0 && !(s.fs && s.fs.s > 0)) {
      skills[id] = { ...s, fs: fsOf(s) };
      changed = true;
    } else skills[id] = s;
  }
  if (!changed && progress.fsrs === 1) return progress;
  return { ...progress, skills, fsrs: 1 };
}

function adjustEase(skill, input) {
  const sp = SPACING;
  let ease = easeOf(skill);
  let clean = skill.clean || 0;
  const ms = input && input.ms;
  const hint = !!(input && input.hint);
  const ok = !!(input && input.ok);
  const hasTime = ms != null && Number.isFinite(ms);
  const quick = hasTime && ms <= sp.quickMs;
  const slow = hasTime && ms >= sp.slowMs;
  if (!ok) {
    ease = Math.max(sp.minEase, +(ease - sp.failStep).toFixed(4));
    clean = 0;
  } else if (hint || slow) {
    ease = Math.max(sp.minEase, +(ease - sp.slowStep).toFixed(4));
    clean = 0;
  } else if (quick && !hint) {
    clean += 1;
    if (clean >= sp.cleanNeeded) {
      ease = Math.min(sp.maxEase, +(ease + sp.cleanStep).toFixed(4));
      clean = 0;
    }
  }
  return { ease, clean };
}

function pushRecent(skill, ok) {
  const rec = Array.isArray(skill.rec) ? skill.rec.slice() : [];
  rec.push(ok ? 1 : 0);
  const max = Math.max(RATE.window * 2, 12);
  if (rec.length > max) rec.splice(0, rec.length - max);
  return rec;
}

function recentRate(skill) {
  const rec = (Array.isArray(skill.rec) ? skill.rec : []).slice(-RATE.window);
  const hits = rec.reduce((n, x) => n + (x ? 1 : 0), 0);
  return { n: rec.length, ok: hits, accuracy: rec.length ? hits / rec.length : 1 };
}

function rateBelow(skill) {
  const r = recentRate(skill);
  return r.n >= RATE.window && r.accuracy < RATE.minAccuracy;
}

function asSkill(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    a: s.a || 0,
    c: s.c || 0,
    s: s.s || 0,
    lv: s.lv || 0,
    due: s.due || 0,
    last: s.last || 0,
    lq: s.lq || 0,
    fix: s.fix || 0,
    kp: s.kp || 0,
    kpS: s.kpS || 0,
    kpFails: s.kpFails || 0,
    repairFails: s.repairFails || 0,
    ex: s.ex == null ? -1 : s.ex,
    shore: Array.isArray(s.shore) ? s.shore.slice() : (s.shore ? [s.shore] : []),
    ease: s.ease == null ? SPACING.defaultEase : clampEase(s.ease),
    clean: s.clean || 0,
    rec: Array.isArray(s.rec) ? s.rec.slice() : [],
    placed: s.placed || 0,
    inferred: s.inferred || 0,
    fluencyAt: s.fluencyAt || 0,
    fs: s.fs && typeof s.fs === 'object' ? { ...s.fs } : null,
  };
}

function emptyProgress() {
  return { skills: {}, log: {}, t: 0, qz: { recent: [], last: 0, hist: [] }, qzByCourse: {}, seen: {}, resetAt: 0, shore: [] };
}

function skillOf(progress, id) {
  return asSkill(progress.skills && progress.skills[id]);
}

function writeSkill(progress, id, skill) {
  const next = { ...progress, skills: { ...(progress.skills || {}) } };
  const clean = { ...skill };
  if (!clean.fix) delete clean.fix;
  if (clean.ex == null || clean.ex < 0) delete clean.ex;
  if (!clean.shore || !clean.shore.length) delete clean.shore;
  if (!clean.kp) delete clean.kp;
  if (!clean.kpS) delete clean.kpS;
  if (!clean.kpFails) delete clean.kpFails;
  if (!clean.repairFails) delete clean.repairFails;
  if (!clean.lq) delete clean.lq;
  if (clean.ease == null || clean.ease === SPACING.defaultEase) delete clean.ease;
  if (!clean.clean) delete clean.clean;
  if (!clean.rec || !clean.rec.length) delete clean.rec;
  if (!clean.placed) delete clean.placed;
  if (!clean.inferred) delete clean.inferred;
  if (!clean.fluencyAt) delete clean.fluencyAt;
  if (!clean.fs) delete clean.fs;
  next.skills[id] = clean;
  return next;
}

function topicMeta(catalog, id) {
  const t = catalog && catalog.topics && (catalog.topics[id] || catalog.topics.find && catalog.topics.find(x => x.id === id));
  if (t) return t;
  const map = catalog && catalog.byId;
  return (map && map[id]) || null;
}

function indexCatalog(catalog) {
  if (!catalog) return { byId: {}, list: [] };
  if (catalog.byId && catalog.list) return catalog;
  const list = Array.isArray(catalog.topics) ? catalog.topics : [];
  const byId = {};
  for (const t of list) byId[t.id] = t;
  return { ...catalog, byId, list };
}

function stagedKps(topic) {
  const kps = topic && Array.isArray(topic.kps) ? topic.kps.filter(k => k && k.staged !== false) : [];
  return kps;
}

function isStaged(topic) {
  return !!(topic && topic.fallback !== true && stagedKps(topic).length);
}

function prereqsOf(topic) {
  return (topic && Array.isArray(topic.pre) ? topic.pre : []).map(String);
}

function keyPrereqsOf(topic, kpIndex) {
  const kps = stagedKps(topic);
  const kp = kps[kpIndex];
  // The knowledge point's key prerequisite sits below the course (a Grade 9 Key idea): there is no
  // course topic to shore up; gap tracing (foundations.js) handles it instead.
  if (kp && kp.keyBelow) return [];
  if (kp && kp.keyPrereq) return [String(kp.keyPrereq)];
  if (topic && Array.isArray(topic.keyPrereqs) && topic.keyPrereqs.length) {
    return topic.keyPrereqs.map(String);
  }
  return prereqsOf(topic);
}

/* ---------- encompassing graph ---------- */

function defaultEdges(catalog) {
  const { list } = indexCatalog(catalog);
  const edges = [];
  for (const topic of list) {
    for (const pre of prereqsOf(topic)) {
      edges.push({ from: topic.id, to: pre, weight: FIRE.directWeight, source: 'prereq-default', hops: 1 });
    }
  }
  return edges;
}

function edgeMap(catalog) {
  const map = new Map();
  const add = (from, to, weight, source) => {
    const key = from + '\0' + to;
    const prev = map.get(key);
    // Manual edges win; otherwise keep the larger weight.
    if (!prev || source === 'manual' || (prev.source !== 'manual' && weight > prev.weight)) {
      map.set(key, { from, to, weight, source: source || 'prereq-default' });
    }
  };
  for (const e of defaultEdges(catalog)) add(e.from, e.to, e.weight, e.source);
  const extra = (catalog && catalog.encompassing) || [];
  for (const e of extra) {
    if (!e || !e.from || !e.to) continue;
    const w = Number(e.weight);
    if (!(w >= 0 && w <= 1)) continue;
    add(String(e.from), String(e.to), w, e.source || 'manual');
  }
  return map;
}

function outgoing(edges, from) {
  const out = [];
  for (const e of edges.values()) if (e.from === from) out.push(e);
  return out;
}

function incoming(edges, to) {
  const out = [];
  for (const e of edges.values()) if (e.to === to) out.push(e);
  return out;
}

// Strongest path weight from `start` walking encompassing edges (advanced → simpler).
// Hop decay applies only to default (inferred) edges after the first hop.
function weightsDown(edges, start) {
  const best = new Map();
  const stack = [{ id: start, weight: 1, hops: 0, defaultHops: 0 }];
  while (stack.length) {
    const cur = stack.pop();
    for (const e of outgoing(edges, cur.id)) {
      let w = cur.weight * e.weight;
      const defaultHops = cur.defaultHops + (e.source === 'manual' ? 0 : 1);
      if (e.source !== 'manual' && defaultHops > 1) w *= FIRE.hopDecay;
      if (w < FIRE.minWeight) continue;
      const prev = best.get(e.to) || 0;
      if (w <= prev) continue;
      best.set(e.to, w);
      stack.push({ id: e.to, weight: w, hops: cur.hops + 1, defaultHops });
    }
  }
  return best;
}

// Strongest path weight from a simpler topic *up* to the advanced topics that encompass it.
function weightsUp(edges, start) {
  const best = new Map();
  const stack = [{ id: start, weight: 1, defaultHops: 0 }];
  while (stack.length) {
    const cur = stack.pop();
    for (const e of incoming(edges, cur.id)) {
      let w = cur.weight * e.weight;
      const defaultHops = cur.defaultHops + (e.source === 'manual' ? 0 : 1);
      if (e.source !== 'manual' && defaultHops > 1) w *= FIRE.hopDecay;
      if (w < FIRE.minWeight) continue;
      const prev = best.get(e.from) || 0;
      if (w <= prev) continue;
      best.set(e.from, w);
      stack.push({ id: e.from, weight: w, defaultHops });
    }
  }
  return best;
}

function applyFire(progress, topicId, ok, now, catalog, opts) {
  const options = opts || {};
  const early = !!options.early;
  const edges = edgeMap(catalog);
  const updates = [];
  if (ok) {
    const down = weightsDown(edges, topicId);
    for (const [id, weight] of down) {
      const skill = skillOf(progress, id);
      if (skill.lv <= 0 || skill.fix) continue;
      let w = weight * FIRE.creditScale;
      if (early) w *= FIRE.earlyCredit;
      const part = partialReview(skill, w, now, 'credit');
      if (part && part.due > (skill.due || 0)) {
        const before = fsOf(skill);
        progress = writeSkill(progress, id, { ...skill, fs: part.fs, due: part.due });
        progress = logReview(progress, revlogRow(id, now, RATING.good, before.st, (now - before.lr) / DAY, ((skill.due || now) - before.lr) / DAY, null, REVLOG_KIND.credit, w, options.mode, 1));
        updates.push({ id, dir: 'credit', weight, due: part.due, prev: skill.due || 0 });
      }
    }
  } else {
    const up = weightsUp(edges, topicId);
    for (const [id, weight] of up) {
      const skill = skillOf(progress, id);
      if (skill.lv <= 0 || skill.fix) continue;
      const w = weight * FIRE.penaltyScale;
      const part = partialReview(skill, w, now, 'penalty');
      if (part && part.due < (skill.due || 0)) {
        const before = fsOf(skill);
        progress = writeSkill(progress, id, { ...skill, fs: part.fs, due: part.due });
        progress = logReview(progress, revlogRow(id, now, RATING.again, before.st, (now - before.lr) / DAY, ((skill.due || now) - before.lr) / DAY, null, REVLOG_KIND.penalty, w, options.mode, 1));
        updates.push({ id, dir: 'penalty', weight, due: part.due, prev: skill.due || 0 });
      }
    }
  }
  return { progress, updates };
}

/* ---------- remediation ---------- */

function globalShore(progress) {
  return Array.isArray(progress.shore) ? progress.shore.slice() : [];
}

function queueShore(progress, items) {
  const have = new Map(globalShore(progress).map(s => [s.id, s]));
  for (const item of items) {
    if (!item || !item.id) continue;
    have.set(item.id, {
      id: String(item.id),
      from: item.from || null,
      kp: item.kp == null ? null : item.kp,
      name: item.name || item.id,
      reason: item.reason || null,
    });
  }
  return { ...progress, shore: [...have.values()] };
}

function clearShore(progress, id) {
  const shore = globalShore(progress).filter(s => s.id !== id);
  const skill = skillOf(progress, id);
  let next = { ...progress, shore };
  if (skill.shore && skill.shore.length) {
    next = writeSkill(next, id, { ...skill, shore: [] });
  }
  return next;
}

function shoreTargets(progress, catalog, fromId, kpIndex) {
  const { byId } = indexCatalog(catalog);
  const topic = byId[fromId];
  const ids = keyPrereqsOf(topic, kpIndex);
  const out = [];
  for (const id of ids) {
    const pre = byId[id];
    if (!pre) continue;
    out.push({ id, from: fromId, kp: kpIndex, name: pre.name || id });
  }
  return out;
}

function makeDueForReview(progress, id, now) {
  const skill = skillOf(progress, id);
  if (skill.lv <= 0) return progress;
  if (skill.fix) return progress;
  const due = Math.min(skill.due || now, now);
  return writeSkill(progress, id, { ...skill, due, shore: [id] });
}

/* ---------- answer application ---------- */

function dayKey(t) {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}


// CAPS Examination Guidelines (2021) paper marks. Unit 0 has no direct allocation;
// foundations become core when they are ancestors of a core Grade 12 topic.
const CORE = {
  unitMarks: {
    c0: 0, c1: 25, c2: 25, c3: 35, c4: 15, c5: 35,
    c6: 15, c7: 20, c8: 40, c9: 40, c10: 50,
  },
  laterTopicWeight: 2,
  nscLeafWeight: 1,
  // A topic is seed-core if its score meets this. Finance (15) still qualifies
  // once its later topics or NSC leaves are counted; seq-sum-proof and some
  // interpretive side-topics may stay supplemental. Ancestors of seed-core
  // topics are then marked core.
  threshold: 28,
  // Extra score for a topic that every later topic's exam answers depend on without being a hard
  // prerequisite (TOG-51: the statement-and-reason format is how every geometry rider is answered,
  // so it is offered before the circle topics, but mastered circle topics are never locked behind it).
  bonus: { 'euc-proof-chains': 20 },
};

function descendantsCount(topics, id) {
  const children = new Map();
  for (const t of topics) {
    for (const p of t.pre || []) {
      if (!children.has(p)) children.set(p, []);
      children.get(p).push(t.id);
    }
  }
  const seen = new Set();
  const stack = [...(children.get(id) || [])];
  while (stack.length) {
    const x = stack.pop();
    if (seen.has(x)) continue;
    seen.add(x);
    for (const c of children.get(x) || []) stack.push(c);
  }
  return seen.size;
}

function tagCore(topics, nscLeaves) {
  const leaves = nscLeaves || {};
  const scores = new Map();
  for (const t of topics) {
    const unitMarks = CORE.unitMarks[t.unit] != null ? CORE.unitMarks[t.unit] : 0;
    const later = descendantsCount(topics, t.id);
    const nsc = Number(leaves[t.id] || 0);
    const score = unitMarks + CORE.laterTopicWeight * later + CORE.nscLeafWeight * nsc + (CORE.bonus[t.id] || 0);
    scores.set(t.id, { score, later, nsc, unitMarks, core: score >= CORE.threshold });
  }
  const preOf = new Map(topics.map(t => [t.id, t.pre || []]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const t of topics) {
      const tag = scores.get(t.id);
      if (!tag || !tag.core) continue;
      for (const p of preOf.get(t.id) || []) {
        const pt = scores.get(p);
        if (pt && !pt.core) { pt.core = true; pt.via = t.id; changed = true; }
      }
    }
  }
  return scores;
}

/* ---------- XP: per task, at completion (TOG-38) ----------
   A task is a knowledge point, a topic, a repair, one review or shore-up question, a mixed or
   fluency set, or a whole quiz. Its answers are tallied on progress.xpt[key] until it completes;
   then taskXp() turns the tally into XP and addXp() adds it to today's log only. */
const XP = DAILY.xp;
const SINGLE_TASKS = ['review', 'shore'];
const SET_TASKS = ['mixed', 'fluency'];

function band(acc) {
  for (const [min, scale] of XP.bands) if (acc >= min) return scale;
  return 0;
}

// Which task an answer belongs to, from the skill as it was before the answer.
function xpKind(mode, s, staged, now) {
  if (mode === 'place' || mode === 'example') return null;
  if (mode === 'quiz' || mode === 'nsc') return 'quiz';
  if (mode === 'fluency' || mode === 'mixed') return mode;
  if (mode === 'shore') return 'shore';
  if (s.fix || mode === 'repair') return 'repair';
  if (mode === 'review') return 'review';
  if (s.lv === 0) return staged ? 'kp' : 'topic';
  return s.due <= now ? 'review' : 'mixed';
}
function taskKey(kind, id, kp) {
  if (kind === 'kp') return 'kp:' + id + ':' + (kp || 0);
  if (kind === 'topic' || kind === 'repair') return kind + ':' + id;
  if (SET_TASKS.includes(kind)) return 'set:' + kind;
  return kind;
}
function isGuess(ok, input, kind) {
  if (ok || !input || input.hint || input.idk) return false;
  const ms = Number(input.ms);
  if (!Number.isFinite(ms)) return false;
  return ms < (kind === 'fluency' ? XP.fluencyGuessMs : XP.guessMs);
}
function itemBase(kind, input) {
  if (kind === 'quiz') {
    const marks = Number(input && input.marks);
    return input && input.mode === 'nsc' && marks > 0 ? marks * XP.base.paperMark : XP.base.quiz;
  }
  return SET_TASKS.includes(kind) ? XP.base[kind] : 0;
}

// Pure: the XP for one finished task tally. lowStreak is how many tasks in a row before this one
// were blown off. Returns the award and how it was worked out, for the feedback line.
function taskXp(task, lowStreak) {
  const n = task.n || 0, ok = task.ok || 0, guesses = task.guess || 0;
  const base = SET_TASKS.includes(task.kind) || task.kind === 'quiz' ? (task.base || 0) : (XP.base[task.kind] || 0);
  const acc = n ? ok / n : 0;
  const scale = band(acc);
  const perfect = n >= XP.minPerfect && ok === n && !task.hint && !guesses;
  const bonus = perfect ? Math.max(1, Math.round(base * XP.perfectBonus)) : 0;
  const low = n > 0 && guesses > 0 && guesses / n >= XP.blownOff;
  const streak = low ? (lowStreak || 0) + 1 : 0;
  let xp;
  if (low) xp = streak >= 2 ? -Math.min(XP.maxPenalty, streak - 1) : 0;
  else xp = Math.max(0, Math.round(base * scale) + bonus - guesses * XP.guessCost);
  return { kind: task.kind, id: task.id || null, xp, base: Math.round(base * 10) / 10, n, ok, acc, scale, bonus, perfect, guesses, low, streak };
}

function tally(task, kind, id, ok, input, now) {
  const t = task ? { ...task } : { kind, id, n: 0, ok: 0, hint: 0, guess: 0, base: 0, t0: now };
  t.n += 1;
  if (ok) t.ok += 1;
  if (input && (input.hint || input.idk)) t.hint += 1;
  if (isGuess(ok, input, kind)) t.guess += 1;
  t.base = Math.round(((t.base || 0) + itemBase(kind, input)) * 100) / 100;
  t.last = now;
  return t;
}
function openTasks(progress) {
  const x = progress && progress.xpt;
  return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
}
function withTasks(progress, tasks) {
  const keys = Object.keys(tasks);
  if (keys.length > XP.maxOpen) {
    keys.sort((a, b) => (tasks[a].last || 0) - (tasks[b].last || 0));
    for (const k of keys.slice(0, keys.length - XP.maxOpen)) delete tasks[k];
  }
  return { ...progress, xpt: tasks };
}
// Close one open task now: award it (today only) and forget the tally.
function completeTask(progress, key, now) {
  const tasks = { ...openTasks(progress) };
  const task = tasks[key];
  if (!task || !task.n) {
    if (task) { delete tasks[key]; progress = withTasks(progress, tasks); }
    return { progress, xp: null };
  }
  delete tasks[key];
  const award = taskXp(task, progress.xpLow || 0);
  let next = withTasks(progress, tasks);
  next = { ...next, xpLow: award.streak };
  next = addXp(next, award.xp, now);
  return { progress: next, xp: award };
}
// Close any open mixed / fluency set (end of a session, or a stale set), paid for what was done.
function flushSets(progress, now) {
  const awards = [];
  for (const kind of SET_TASKS) {
    const out = completeTask(progress, taskKey(kind), now);
    progress = out.progress;
    if (out.xp) awards.push(out.xp);
  }
  return { progress, awards, xp: awards.reduce((n, a) => n + a.xp, 0) };
}
// Quiz XP is paid once, from the results page.
function completeQuiz(progress, now) { return completeTask(progress, 'quiz', now); }
function resetTask(progress, key) {
  const tasks = { ...openTasks(progress) };
  if (!(key in tasks)) return progress;
  delete tasks[key];
  return withTasks(progress, tasks);
}

// Today's log only; never below zero. Past days are never touched.
function addXp(progress, amount, now) {
  if (!amount) return progress;
  const log = { ...(progress.log || {}) };
  const k = dayKey(now);
  log[k] = Math.max(0, (log[k] || 0) + amount);
  return { ...progress, log };
}

const QUIZ_COURSE_DEFAULT = 'algebra';

function emptyQuiz() {
  return { recent: [], last: 0, hist: [] };
}

/* The prerequisites that lock a topic for this learner (TOG-53, decision D5).
   A graph fix can add a prerequisite to a topic (`topic.preNew` lists the edges added since the
   learner's graph). A new edge applies to topics the learner has not started yet. A topic the
   learner has already started, placed out of or mastered keeps its old prerequisites, so no
   mastered topic is ever relocked and no work in progress disappears. Support links never lock. */
function startedTopic(skill) {
  return !!(skill.lv > 0 || skill.a > 0 || skill.fix || skill.placed || skill.kp > 0 || skill.last > 0);
}
function lockingPre(progress, topic) {
  const pre = (topic && Array.isArray(topic.pre)) ? topic.pre : [];
  const fresh = topic && Array.isArray(topic.preNew) ? topic.preNew : [];
  if (!fresh.length || !startedTopic(skillOf(progress || {}, topic.id))) return pre;
  return pre.filter(p => !fresh.includes(p));
}

function missingCoursePrereqs(progress, topicId, catalog) {
  const byId = indexCatalog(catalog).byId;
  const topic = byId[topicId];
  if (!topic) return [];
  const mastered = (id, seen) => {
    if (seen.has(id)) return true;
    seen.add(id);
    const node = byId[id];
    const skill = skillOf(progress, id);
    if (skill.lv <= 0 || skill.fix) return false;
    if (!node) return true;
    return lockingPre(progress, node).every(p => mastered(p, seen));
  };
  return lockingPre(progress, topic).filter(p => !mastered(p, new Set()));
}

function isCourseMastered(progress, topicId, catalog) {
  const skill = skillOf(progress, topicId);
  if (skill.lv <= 0 || skill.fix) return false;
  return missingCoursePrereqs(progress, topicId, catalog).length === 0;
}

function courseMasteredIds(progress, catalog) {
  return ((catalog && catalog.topics) || []).filter(t => isCourseMastered(progress, t.id, catalog)).map(t => t.id);
}

function courseAnswerStats(progress, catalog) {
  let correct = 0, answered = 0;
  for (const topic of (catalog && catalog.topics) || []) {
    const skill = skillOf(progress, topic.id);
    correct += skill.c || 0;
    answered += skill.a || 0;
  }
  return { correct, answered };
}

function holdingPrereqIds(progress, catalog) {
  const held = new Set();
  for (const topic of (catalog && catalog.topics) || []) {
    const skill = skillOf(progress, topic.id);
    if (skill.lv <= 0 || skill.fix) continue;
    for (const id of missingCoursePrereqs(progress, topic.id, catalog)) held.add(id);
  }
  return [...held];
}

function quizState(progress, courseId) {
  const id = courseId || QUIZ_COURSE_DEFAULT;
  const by = progress && progress.qzByCourse;
  if (by && by[id]) {
    return { ...emptyQuiz(), ...by[id], recent: [...(by[id].recent || [])], hist: [...(by[id].hist || [])] };
  }
  // A pre-existing global qz is treated as the algebra course only, so a
  // due quiz there cannot block a different course.
  if (id === QUIZ_COURSE_DEFAULT && progress && progress.qz && Array.isArray(progress.qz.recent)) {
    return { ...emptyQuiz(), ...progress.qz, recent: [...(progress.qz.recent || [])], hist: [...(progress.qz.hist || [])] };
  }
  return emptyQuiz();
}

function writeQuizState(progress, courseId, quiz) {
  const id = courseId || QUIZ_COURSE_DEFAULT;
  const q = {
    recent: [...(quiz.recent || [])],
    last: quiz.last || 0,
    hist: [...(quiz.hist || [])],
    defers: quiz.defers || 0,
    firstDueAt: quiz.firstDueAt || 0,
    lastDeferAt: quiz.lastDeferAt || 0,
  };
  const qzByCourse = { ...((progress && progress.qzByCourse) || {}) };
  qzByCourse[id] = q;
  const next = { ...progress, qzByCourse };
  if (id === QUIZ_COURSE_DEFAULT) next.qz = q;
  else if (progress && progress.qz) next.qz = progress.qz;
  return next;
}

function markQuizRecent(progress, topicId, courseId) {
  const q = quizState(progress, courseId);
  if (q.recent.includes(topicId)) return progress;
  q.recent = q.recent.concat([topicId]);
  return writeQuizState(progress, courseId, q);
}

function quizIsDue(progress, courseId, now, catalog) {
  const q = quizState(progress, courseId);
  const mastered = courseMasteredIds(progress, catalog);
  if (mastered.length < (DAILY.quiz.minMastered || 3)) return false;
  const wait = (DAILY.quiz.recentWaitDays || 4) * DAY;
  return q.recent.length >= 2 || (q.recent.length >= 1 && (now - (q.last || 0)) > wait);
}

function canDeferQuiz(progress, now, courseId) {
  const q = quizState(progress, courseId);
  const defers = q.defers || 0;
  const first = q.firstDueAt || now;
  return defers < DAILY.quiz.maxDefers && (now - first) < DAILY.quiz.deferDays * DAY;
}

function noteQuizDue(progress, now, due, courseId) {
  if (!due) return progress;
  const q = quizState(progress, courseId);
  if (!q.firstDueAt) q.firstDueAt = now;
  return writeQuizState(progress, courseId, q);
}

function deferQuiz(progress, now, courseId) {
  if (!canDeferQuiz(progress, now, courseId)) return { progress, ok: false, remaining: 0 };
  const q = quizState(progress, courseId);
  if (!q.firstDueAt) q.firstDueAt = now;
  q.defers = (q.defers || 0) + 1;
  q.lastDeferAt = now;
  return {
    progress: writeQuizState(progress, courseId, q),
    ok: true,
    remaining: DAILY.quiz.maxDefers - q.defers,
  };
}

function clearQuizDefer(progress, courseId) {
  const q = quizState(progress, courseId);
  q.defers = 0;
  q.firstDueAt = 0;
  q.lastDeferAt = 0;
  return writeQuizState(progress, courseId, q);
}

function mustTakeQuiz(progress, now, due, courseId) {
  return !!due && !canDeferQuiz(progress, now, courseId);
}

// How far past its due date a topic is, as a fraction of its own interval. Reviews are served
// most-overdue-first by this ratio, which is the same as lowest estimated recall first under a
// forgetting curve scaled to the interval (TOG-39). Ties fall back to the earliest due date.
function overdueRatio(skill, now) {
  const s = asSkill(skill);
  if (s.lv <= 0) return 0;
  return (now - (s.due || 0)) / (Math.max(FSRS_CFG.minStability, stabilityOf(s)) * intervalPerStability * DAY);
}

function byRisk(progress, now) {
  return (a, b) => {
    const sa = skillOf(progress, a.id), sb = skillOf(progress, b.id);
    return overdueRatio(sb, now) - overdueRatio(sa, now) || sa.due - sb.due;
  };
}

// The goal topic plus everything it builds on, or null with no goal.
function goalScopeIds(catalog, goalId) {
  if (!goalId) return null;
  const byId = indexCatalog(catalog).byId;
  if (!byId[goalId]) return null;
  const out = ancestorIds(catalog, goalId);
  out.add(goalId);
  return out;
}

// With a goal set, new work comes from the goal's prerequisite chain while any of it is open;
// otherwise the usual order. Never changes repairs, shore-ups, quizzes or reviews.
function pickRecommendedFor(candidates, catalog, goalId) {
  const scope = goalScopeIds(catalog, goalId);
  if (scope) {
    const onPath = (candidates || []).filter(c => c && scope.has(c.id));
    if (onPath.length) return pickRecommended(onPath);
  }
  return pickRecommended(candidates);
}

function pickRecommended(candidates) {
  const list = (candidates || []).filter(Boolean);
  if (!list.length) return null;
  const inProgress = list.filter(s => s.inProgress);
  const holds = list.filter(s => s.holds);
  const pool = inProgress.length ? inProgress : (holds.length ? holds : list);
  const core = pool.filter(s => s.core);
  const ranked = (core.length ? core : pool).slice().sort((a, b) => (b.coreScore || 0) - (a.coreScore || 0));
  return ranked[0] || null;
}

// Topics this one builds on, directly or indirectly, inside the current catalog.
function ancestorIds(catalog, topicId) {
  const byId = indexCatalog(catalog).byId;
  const out = new Set();
  const walk = (id) => {
    const topic = byId[id];
    if (!topic) return;
    for (const pre of topic.pre || []) {
      if (!out.has(pre)) {
        out.add(pre);
        walk(pre);
      }
    }
  };
  walk(topicId);
  return out;
}

// Same gates as the course-map "can I practise this now?" check: missing
// prerequisites, a repair or shore-up underneath, or a due quiz that this
// topic builds on.
function isOpenForNew(progress, topicId, catalog, now, courseId) {
  const s = skillOf(progress, topicId);
  if (s.lv > 0 || s.fix) return false;
  if (missingCoursePrereqs(progress, topicId, catalog).length) return false;
  const ancestors = ancestorIds(catalog, topicId);
  const topics = (catalog && catalog.topics) || [];
  if (topics.some(topic => ancestors.has(topic.id) && skillOf(progress, topic.id).fix)) return false;
  const shore = (progress.shore || []).filter(item => item && item.id);
  if (shore.some(item => ancestors.has(item.id)) && !shore.some(item => item.id === topicId)) return false;
  const cid = courseId || (catalog && catalog.courseId);
  if (quizIsDue(progress, cid, now, catalog)) {
    const recent = quizState(progress, cid).recent || [];
    if (recent.some(id => ancestors.has(id))) return false;
  }
  return true;
}

// What to offer after a lesson ends (mastery, or a "what's next?" prompt).
// Same order as the home "Today" list: repairs, shore-ups, a due quiz, due
// reviews, then the next open frontier topic. `opts.skip` drops topics the
// learner just finished so we do not send them straight back into one.
function pickNextTask(progress, catalog, now, opts) {
  const t = now != null ? now : Date.now();
  const skip = new Set(((opts && opts.skip) || []).map(String));
  const courseId = (opts && opts.courseId) || (catalog && catalog.courseId);
  const topics = ((catalog && catalog.topics) || []).filter(topic => topic && topic.id);
  const asTask = (topic, kind, extra) => Object.assign({ kind, id: topic.id, name: topic.name || topic.id }, extra || {});

  const repair = topics.find(topic => !skip.has(String(topic.id)) && skillOf(progress, topic.id).fix);
  if (repair) return asTask(repair, 'repair');

  const shore = (progress.shore || []).find(item => item && item.id && !skip.has(String(item.id)) && topics.some(topic => topic.id === item.id));
  if (shore) {
    const topic = topics.find(item => item.id === shore.id);
    return asTask(topic, 'shore', { from: shore.from, reason: shore.reason });
  }

  if (quizIsDue(progress, courseId, t, catalog)) return { kind: 'quiz' };

  const due = topics.filter(topic => {
    if (skip.has(String(topic.id))) return false;
    const s = skillOf(progress, topic.id);
    return s.lv > 0 && !s.fix && !missingCoursePrereqs(progress, topic.id, catalog).length && s.due <= t;
  }).sort(byRisk(progress, t));
  if (due[0]) return asTask(due[0], 'review');

  const holds = new Set(holdingPrereqIds(progress, catalog));
  const candidates = topics.filter(topic => !skip.has(String(topic.id)) && isOpenForNew(progress, topic.id, catalog, t, courseId)).map(topic => {
    const s = skillOf(progress, topic.id);
    return Object.assign({}, topic, {
      inProgress: s.a > 0,
      holds: holds.has(topic.id),
      core: !!topic.core,
      coreScore: topic.coreScore || 0,
    });
  });
  const rec = pickRecommendedFor(candidates, catalog, opts && opts.goal);
  if (rec) return asTask(rec, 'new', { core: !!rec.core });

  return { kind: 'mixed' };
}

function applyAnswer(progress, input, catalog) {
  const id = String(input.id);
  const ok = !!input.ok;
  const mode = input.mode || 'practice';
  const now = input.now != null ? input.now : Date.now();
  const cat = indexCatalog(catalog);
  const topic = cat.byId[id] || { id, pre: [], kps: [], fallback: true };
  let s = skillOf(progress, id);
  let ev = null;
  const staged = isStaged(topic);
  const kps = stagedKps(topic);
  const priorDue = s.lv > 0 && s.due <= now;
  const earlyCredit = s.lv > 0 && !priorDue && mode !== 'quiz';

  const xk = xpKind(mode, s, staged, now);
  const xkey = xk ? taskKey(xk, id, s.kp || 0) : null;
  if (xk && SET_TASKS.includes(xk)) {
    const open = openTasks(progress)[xkey];
    if (open && now - (open.last || 0) > XP.staleSetMs) progress = completeTask(progress, xkey, now).progress;
  }
  if (xkey) progress = withTasks(progress, { ...openTasks(progress), [xkey]: tally(openTasks(progress)[xkey], xk, id, ok, { ...input, mode }, now) });

  const pre = s;
  const rating = ratingFor({ ...input, ok, mode }, pre);
  let applied = null; // set when this answer updates the FSRS card
  s = { ...s, a: s.a + 1, last: now };
  s.rec = pushRecent(s, ok);
  const rateWasBelow = rateBelow({ rec: s.rec.slice(0, -1) });
  if (ok) {
    s.c = (s.c || 0) + 1;
  }
  if (mode === 'quiz') s.lq = now;
  if (mode === 'fluency') s.fluencyAt = now;

  if (s.fix && mode === 'quiz') {
    // A quiz miss already flagged the topic; a later quiz hit does not repair it.
  } else if (s.fix) {
    if (ok) {
      s.s = (s.s || 0) + 1;
      if (s.s >= 2) {
        delete s.fix;
        s.s = 0;
        s.repairFails = 0;
        s.lv = Math.max(1, s.lv);
        s.due = now + DAY;
        ev = { k: 'repaired' };
      } else ev = { k: 'repairing', n: s.s };
    } else {
      s.s = 0;
      s.repairFails = (s.repairFails || 0) + 1;
      ev = { k: 'repairing', n: 0, repairFails: s.repairFails };
      if (s.repairFails >= LESSON.failsBeforeShore) {
        const targets = shoreTargets(progress, cat, id, s.kp || 0);
        progress = queueShore(progress, targets);
        for (const t of targets) progress = makeDueForReview(progress, t.id, now);
        ev = { k: 'shore', n: 0, repairFails: s.repairFails, shore: targets };
        s.repairFails = 0;
      }
    }
  } else if (s.lv === 0) {
    if (staged && mode !== 'quiz') {
      const kpIndex = s.kp || 0;
      const total = kps.length;
      if (ok) {
        s.kpFails = 0;
        s.kpS = (s.kpS || 0) + 1;
        s.s = s.kpS;
        if (s.kpS >= LESSON.passCount) {
          if (kpIndex + 1 >= total) {
            applied = fsrsReview({ ...s, lv: 0 }, RATING.good, now);
            s.lv = 1;
            s.s = 0;
            s.kp = 0;
            s.kpS = 0;
            s.fs = applied.fs;
            s.due = applied.due;
            ev = { k: 'mastered', kp: kpIndex, d: Math.round((s.due - now) / DAY) };
            progress = markQuizRecent(progress, id, (input && input.courseId) || (catalog && catalog.courseId));
          } else {
            s.kp = kpIndex + 1;
            s.kpS = 0;
            ev = { k: 'kp-passed', kp: kpIndex, next: s.kp };
          }
        } else ev = { k: 'kp-progress', kp: kpIndex, n: s.kpS, need: LESSON.passCount };
      } else {
        s.kpS = 0;
        s.s = 0;
        s.kpFails = (s.kpFails || 0) + 1;
        ev = { k: 'kp-progress', kp: kpIndex, n: 0, need: LESSON.passCount, kpFails: s.kpFails };
        if (s.kpFails >= LESSON.failsBeforeShore) {
          const targets = shoreTargets(progress, cat, id, kpIndex);
          progress = queueShore(progress, targets);
          for (const t of targets) progress = makeDueForReview(progress, t.id, now);
          ev = { k: 'shore', kp: kpIndex, n: 0, shore: targets };
          s.kpFails = 0;
        }
      }
    } else if (ok) {
      s.s = (s.s || 0) + 1;
      if (s.s >= 3) {
        applied = fsrsReview({ ...s, lv: 0 }, RATING.good, now);
        s.lv = 1;
        s.s = 0;
        s.fs = applied.fs;
        s.due = applied.due;
        ev = { k: 'mastered', d: Math.round((s.due - now) / DAY) };
        progress = markQuizRecent(progress, id, (input && input.courseId) || (catalog && catalog.courseId));
      }
    } else s.s = 0;
  } else if (mode === 'quiz') {
    if (ok) {
      if (s.due <= now) {
        applied = fsrsReview(pre, rating, now);
        s.lv = Math.min(6, s.lv + 1);
        s.fs = applied.fs;
        s.due = applied.due;
      }
    } else {
      applied = fsrsReview(pre, RATING.again, now);
      s.fs = applied.fs;
      s.fix = 1;
      s.s = 0;
      s.lv = 1;
      s.due = now;
      s.repairFails = 0;
    }
  } else if (s.due <= now) {
    if (mode === 'review' || mode === 'practice' || mode === 'mixed') {
      const nextEase = adjustEase(s, { ok, ms: input.ms, hint: input.hint });
      s.ease = nextEase.ease;
      s.clean = nextEase.clean;
    }
    applied = fsrsReview(pre, rating, now);
    s.fs = applied.fs;
    if (ok) {
      s.lv = Math.min(6, s.lv + 1);
      s.due = applied.due;
      ev = { k: 'reviewed', d: Math.round((s.due - now) / DAY), rating };
      progress = clearShore(progress, id);
    } else {
      s.fix = 1;
      s.s = 0;
      s.lv = Math.max(1, s.lv - 1);
      s.due = now;
      s.repairFails = 0;
      ev = { k: 'failedReview' };
    }
  } else if (!ok) {
    // A miss before the topic was due is still evidence of forgetting: a lapse in FSRS. The topic comes
    // back within a day, as before, without going into repair.
    applied = fsrsReview(pre, RATING.again, now);
    s.fs = applied.fs;
    s.due = Math.min(s.due, now + DAY);
    ev = { k: 'pulled' };
  }

  if ((!ev || ev.k !== 'shore') && rateBelow(s) && !rateWasBelow) {
    const kpIndex = s.kp || 0;
    const targets = shoreTargets(progress, cat, id, kpIndex);
    if (targets.length) {
      const rated = targets.map(x => ({ ...x, reason: 'rate' }));
      progress = queueShore(progress, rated);
      for (const t of rated) progress = makeDueForReview(progress, t.id, now);
      ev = { k: 'shore', reason: 'rate', n: 0, shore: rated, rate: recentRate(s) };
      s.rec = [];
    }
  }

  progress = writeSkill(progress, id, s);
  progress = { ...progress, t: now };
  {
    const card = applied || null;
    const pfs = fsOf(pre);
    const state = card ? card.state : (pre.fix ? FSTATE.relearning : pfs ? FSTATE.review : (pre.a > 0 ? FSTATE.learning : FSTATE.new));
    const elapsed = card ? card.elapsed : (pfs ? Math.max(0, (now - pfs.lr) / DAY) : 0);
    const scheduled = card ? card.scheduled : (pfs ? Math.max(0, ((pre.due || now) - pfs.lr) / DAY) : 0);
    progress = logReview(progress, revlogRow(id, now, rating, state, elapsed, scheduled, input.ms, REVLOG_KIND.direct, 1, mode, !!card));
  }

  const fire = applyFire(progress, id, ok, now, cat, { early: earlyCredit, mode });
  progress = fire.progress;
  if (ev && fire.updates.length) ev = { ...ev, fire: fire.updates };
  else if (!ev && fire.updates.length) ev = { k: 'fire', fire: fire.updates };

  // XP: close the task if this answer finished it.
  let xp = null;
  if (xkey) {
    const done = SINGLE_TASKS.includes(xk)
      || (xk === 'kp' && ev && (ev.k === 'kp-passed' || ev.k === 'mastered'))
      || (xk === 'topic' && ev && ev.k === 'mastered')
      || (xk === 'repair' && ev && ev.k === 'repaired')
      || (SET_TASKS.includes(xk) && (openTasks(progress)[xkey] || {}).n >= XP.setSize[xk]);
    if (done) {
      const out = completeTask(progress, xkey, now);
      progress = out.progress;
      xp = out.xp;
      if (xp) ev = ev ? { ...ev, xp } : { k: 'task', xp };
    }
  }

  return { progress, event: ev, fire: fire.updates, xp };
}

function markExampleSeen(progress, id, now) {
  const s = skillOf(progress, id);
  // Reading the worked example is part of the knowledge-point task; its XP comes when the part is passed.
  return writeSkill(progress, id, { ...s, ex: s.kp || 0 });
}

function exampleDue(progress, id, catalog) {
  const topic = indexCatalog(catalog).byId[id];
  if (!isStaged(topic)) return false;
  const s = skillOf(progress, id);
  if (s.lv > 0 || s.fix) return false;
  return s.ex !== (s.kp || 0);
}

function currentKp(progress, id, catalog) {
  const topic = indexCatalog(catalog).byId[id];
  const kps = stagedKps(topic);
  if (!kps.length) return null;
  const s = skillOf(progress, id);
  return kps[Math.min(s.kp || 0, kps.length - 1)] || null;
}

// The knowledge point a question should come from. While a topic is being learnt (or repaired),
// the current part. Once it is mastered, reviews cycle through every part by answer count, so
// spaced reviews practise the whole topic. TOG-51: before this, s.kp was reset to 0 on mastery
// and every review of every staged topic served part 1 only (for geometry: never the chains).
function questionKp(progress, id, catalog) {
  const topic = indexCatalog(catalog).byId[id];
  const kps = stagedKps(topic);
  if (!kps.length) return null;
  const s = skillOf(progress, id);
  if (s.lv > 0 && !s.fix) {
    // TOG-54: a weak exam skill steers every other review of a mastered topic to a part that
    // exercises it. Same progress document in, same part out (the part asked = the part recorded).
    const C = root.Competencies || (typeof require === 'function' ? (() => { try { return require('./competencies.js'); } catch (e) { return null; } })() : null);
    const steered = C ? C.steerKp(progress, id, kps, s.a || 0, progress && progress.t) : null;
    if (steered) return steered;
    return kps[(s.a || 0) % kps.length];
  }
  return currentKp(progress, id, catalog);
}


function practisedByWork(progress, id) {
  const s = skillOf(progress, id);
  return s.lv > 0 && !s.placed;
}

function unit0Graph(catalog) {
  const cat = indexCatalog(catalog);
  const topics = (catalog && catalog.topics || []).filter(t => t && t.unit === PLACEMENT.unit);
  const ids = new Set(topics.map(t => t.id));
  const pre = new Map(topics.map(t => [t.id, (t.pre || []).filter(p => ids.has(p))]));
  const children = new Map();
  for (const [id, ps] of pre) {
    for (const p of ps) {
      if (!children.has(p)) children.set(p, []);
      children.get(p).push(id);
    }
  }
  const depth = new Map();
  const dep = id => {
    if (depth.has(id)) return depth.get(id);
    const ps = pre.get(id) || [];
    const d = ps.length ? Math.max(...ps.map(p => dep(p) + 1)) : 0;
    depth.set(id, d);
    return d;
  };
  for (const topic of topics) dep(topic.id);
  const isAncestor = (a, b, seen) => {
    if (a === b) return false;
    const walk = (x, visiting) => {
      if (x === a) return true;
      if (visiting.has(x)) return false;
      visiting.add(x);
      return (pre.get(x) || []).some(p => walk(p, visiting));
    };
    return walk(b, new Set());
  };
  return { topics, ids, pre, children, depth, isAncestor, byId: cat.byId };
}

function placementState(progress) {
  const place = progress && progress.place && typeof progress.place === 'object' ? progress.place : {};
  return {
    status: place.status || '',
    at: place.at || 0,
    items: Array.isArray(place.items) ? place.items.slice() : [],
    credited: Array.isArray(place.credited) ? place.credited.slice() : [],
    inferred: Array.isArray(place.inferred) ? place.inferred.slice() : [],
    remains: Array.isArray(place.remains) ? place.remains.slice() : [],
  };
}

function classifyPlacement(input) {
  if (input && input.idk) return 'idk';
  if (!input || !input.ok) return 'wrong';
  const ms = input.ms;
  if (ms != null && Number.isFinite(ms) && ms > PLACEMENT.passMs) return 'slow';
  return 'strong';
}

function startPlacement(progress, catalog, now) {
  const t = now != null ? now : Date.now();
  return {
    ...progress,
    place: { status: 'active', at: t, items: [], credited: [], inferred: [], remains: [] },
  };
}

function nextPlacementTopic(progress, catalog) {
  const g = unit0Graph(catalog);
  if (!g.topics.length) return null;
  const place = placementState(progress);
  if (place.status !== 'active') return null;
  if (place.items.length >= PLACEMENT.maxItems) return null;
  const asked = new Set(place.items.map(x => x.id));
  const last = place.items[place.items.length - 1];
  if (last && (last.kind === 'wrong' || last.kind === 'idk')) {
    const pres = (g.pre.get(last.id) || [])
      .filter(id => !asked.has(id) && !practisedByWork(progress, id));
    if (pres.length) {
      pres.sort((a, b) => (g.depth.get(b) || 0) - (g.depth.get(a) || 0));
      return pres[0];
    }
  }
  const inferable = new Set();
  for (const item of place.items) {
    if (item.kind !== 'strong') continue;
    const stack = [...(g.pre.get(item.id) || [])];
    while (stack.length) {
      const id = stack.pop();
      if (inferable.has(id) || asked.has(id)) continue;
      inferable.add(id);
      for (const p of g.pre.get(id) || []) stack.push(p);
    }
  }
  const candidates = g.topics.map(topic => topic.id).filter(id => (
    !asked.has(id) && !inferable.has(id) && !practisedByWork(progress, id)
  ));
  if (!candidates.length) return null;
  candidates.sort((a, b) => (g.depth.get(b) || 0) - (g.depth.get(a) || 0) || a.localeCompare(b));
  return candidates[0];
}

function applyPlacementAnswer(progress, input, catalog) {
  const now = input && input.now != null ? input.now : Date.now();
  const id = String(input.id);
  const kind = classifyPlacement(input);
  const place = placementState(progress);
  const items = place.items.concat([{
    id,
    kind,
    ok: kind === 'strong',
    ms: input && input.ms != null ? Number(input.ms) : null,
    at: now,
  }]);
  const next = { ...progress, place: { ...place, status: 'active', items, at: place.at || now } };
  const more = nextPlacementTopic(next, catalog);
  return { progress: next, kind, nextId: more, done: !more };
}

function finalizePlacement(progress, catalog, now) {
  const t = now != null ? now : Date.now();
  const g = unit0Graph(catalog);
  const place = placementState(progress);
  const items = place.items;
  const strong = new Set(items.filter(x => x.kind === 'strong').map(x => x.id));
  const blocked = new Set(items.filter(x => x.kind !== 'strong').map(x => x.id));

  // Retake: clear earlier placement marks, never demote topics mastered by practice.
  let next = progress;
  for (const topic of g.topics) {
    const s = skillOf(next, topic.id);
    if (s.placed && !practisedByWork(progress, topic.id)) {
      next = writeSkill(next, topic.id, {
        ...s, lv: 0, due: 0, s: 0, placed: 0, inferred: 0, kp: 0, kpS: 0,
      });
    }
  }

  const inferred = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    const sources = new Set([...strong, ...inferred]);
    for (const id of sources) {
      for (const p of g.pre.get(id) || []) {
        if (blocked.has(p) || strong.has(p) || inferred.has(p)) continue;
        if (practisedByWork(progress, p)) continue;
        const descBlocked = [...blocked].some(b => b === p || g.isAncestor(p, b));
        if (descBlocked) continue;
        inferred.add(p);
        changed = true;
      }
    }
  }

  const due = t + PLACEMENT.firstIntervalDays * DAY;
  const credited = [];
  for (const id of strong) {
    if (practisedByWork(progress, id)) continue;
    const s = skillOf(next, id);
    next = writeSkill(next, id, {
      ...s, lv: 1, s: 0, due, last: t, placed: 1, inferred: 0, fix: 0,
    });
    credited.push(id);
  }
  const inferredIds = [];
  for (const id of inferred) {
    if (practisedByWork(progress, id) || strong.has(id)) continue;
    const s = skillOf(next, id);
    next = writeSkill(next, id, {
      ...s, lv: 1, s: 0, due, last: t, placed: 1, inferred: 1, fix: 0,
    });
    inferredIds.push(id);
  }

  const touched = new Set([...credited, ...inferredIds, ...items.map(x => x.id)]);
  const remains = g.topics.map(topic => topic.id).filter(id => !credited.includes(id) && !inferredIds.includes(id) && !practisedByWork(progress, id));

  next = {
    ...next,
    place: {
      status: 'done',
      at: t,
      items,
      credited: credited.slice(),
      inferred: inferredIds.slice(),
      remains,
    },
    t,
  };
  return { progress: next, credited, inferred: inferredIds, remains };
}

function isFluencyTopic(id, catalog) {
  const allow = new Set(FLUENCY.topics);
  if (!allow.has(id)) return false;
  if (!catalog || !catalog.topics) return true;
  const topic = indexCatalog(catalog).byId[id];
  return !!topic;
}

function fluencyDueTopics(progress, catalog, now) {
  const t = now != null ? now : Date.now();
  const cool = FLUENCY.cooldownDays * DAY;
  const ids = FLUENCY.topics.filter(id => {
    if (!isFluencyTopic(id, catalog)) return false;
    const s = skillOf(progress, id);
    if (s.lv <= 0 || s.fix) return false;
    if (s.due && s.due <= t) return false; // a scheduled review takes priority
    if (s.fluencyAt && t - s.fluencyAt < cool) return false;
    return true;
  });
  return ids;
}

function pickFluencySet(progress, catalog, now) {
  const due = fluencyDueTopics(progress, catalog, now);
  if (!due.length) return [];
  const last = progress && progress.fluencyLast;
  const ordered = last && due.includes(last)
    ? due.filter(id => id !== last).concat([last])
    : due;
  const id = ordered[0];
  return Array.from({ length: FLUENCY.setSize }, () => id);
}

/* ---------- mock-exam evidence ---------- */

// A marked mock exam is evidence about course topics, applied once per attempt.
// Conservative on purpose: exam marks are all-or-nothing per part and only
// auto-marked parts the learner actually answered count, so blanks (often just
// time) and memo-judged parts (sketches, proofs) are ignored. Correct answers
// give no credit; the exam pool is for checking, not for earning mastery.
const EXAM_EVIDENCE = {
  // Marks lost on one topic, across at least `strongParts` parts, that count as
  // strong evidence the topic has slipped (repair, like a failed review).
  strongMarks: 4,
  strongParts: 2,
  // A miss on the same topic in an earlier attempt within this window is also strong.
  repeatDays: 60,
  // Remembered attempts (for idempotency and repeats).
  keep: 20,
};

function examEvidenceState(progress) {
  const ev = progress && progress.examEvidence;
  return ev && typeof ev === 'object' && ev.applied && typeof ev.applied === 'object' ? ev : { applied: {} };
}

function examEvidenceFor(progress, key) {
  return examEvidenceState(progress).applied[String(key)] || null;
}

// input: { key, paperId, now, rows: [{ id, marks, ok, checkable, answered, topics: [topicId] }] }
// Returns { progress, summary, applied } where applied is false when this attempt
// was already applied (re-marking the same attempt changes nothing).
function applyExamEvidence(progress, input, catalog) {
  const key = String(input && input.key || '');
  const now = input && input.now != null ? input.now : Date.now();
  const state = examEvidenceState(progress);
  if (!key) return { progress, summary: null, applied: false };
  if (state.applied[key]) return { progress, summary: state.applied[key], applied: false };
  const cat = indexCatalog(catalog);
  const byTopic = new Map();
  for (const row of (input && input.rows) || []) {
    if (!row || !row.checkable || !row.answered || row.ok !== false) continue;
    const topics = [...new Set((row.topics || []).map(String))].filter(id => cat.byId[id]);
    if (!topics.length) continue;
    const share = (Number(row.marks) || 0) / topics.length;
    for (const id of topics) {
      const t = byTopic.get(id) || { id, lost: 0, parts: 0 };
      t.lost += share; t.parts += 1;
      byTopic.set(id, t);
    }
  }
  const since = now - EXAM_EVIDENCE.repeatDays * DAY;
  const earlierMiss = id => Object.values(state.applied).some(sum => sum && sum.at >= since &&
    (sum.topics || []).some(x => x.id === id));
  const topics = [];
  for (const t of byTopic.values()) {
    const name = (cat.byId[t.id] && cat.byId[t.id].name) || t.id;
    const lost = Math.round(t.lost * 10) / 10;
    const s = skillOf(progress, t.id);
    const repeated = earlierMiss(t.id);
    const strong = (lost >= EXAM_EVIDENCE.strongMarks && t.parts >= EXAM_EVIDENCE.strongParts) || repeated;
    let action;
    if (s.lv <= 0) action = 'not-learned';          // nothing to schedule; lessons will teach it
    else if (s.fix) action = 'already-repair';
    else if (strong) {
      progress = writeSkill(progress, t.id, { ...s, fix: 1, s: 0, lv: Math.max(1, s.lv - 1), due: now, repairFails: 0 });
      // Same as a failed review: FIRe pulls the topics that build on this one earlier.
      progress = applyFire(progress, t.id, false, now, cat).progress;
      action = 'repair';
    } else if ((s.due || 0) > now) {
      progress = writeSkill(progress, t.id, { ...s, due: now });
      action = 'review';
    } else action = 'already-due';
    topics.push({ id: t.id, name, lost, parts: t.parts, repeated, action });
  }
  const order = { repair: 0, review: 1, 'already-due': 2, 'already-repair': 3, 'not-learned': 4 };
  topics.sort((a, b) => order[a.action] - order[b.action] || b.lost - a.lost);
  const summary = { at: now, paperId: String(input.paperId || ''), topics };
  const kept = Object.entries(state.applied).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, EXAM_EVIDENCE.keep - 1);
  const applied = Object.fromEntries([...kept, [key, summary]]);
  return { progress: { ...progress, examEvidence: { applied }, t: now }, summary, applied: true };
}

const Mastery = {
  DAY, INT, GOAL, DAILY, goalOf, setGoal, dayKey, FIRE, LESSON, CORE, SPACING, RATE, PLACEMENT, FLUENCY,
  asSkill, emptyProgress, skillOf, writeSkill,
  indexCatalog, stagedKps, isStaged, keyPrereqsOf, prereqsOf,
  defaultEdges, edgeMap, weightsDown, weightsUp, applyFire,
  queueShore, clearShore, shoreTargets, makeDueForReview, globalShore,
  applyAnswer, markExampleSeen, exampleDue, currentKp, questionKp,
  tagCore, xpKind, taskKey, taskXp, completeTask, completeQuiz, flushSets, resetTask, addXp, canDeferQuiz, noteQuizDue, deferQuiz, clearQuizDefer, mustTakeQuiz, pickRecommended, pickRecommendedFor, goalScopeIds, overdueRatio, isOpenForNew, pickNextTask, intervalMs,
  QUIZ_COURSE_DEFAULT, emptyQuiz, quizState, writeQuizState, markQuizRecent, quizIsDue,
  lockingPre, startedTopic, missingCoursePrereqs, isCourseMastered, courseMasteredIds, courseAnswerStats, holdingPrereqIds,
  easeOf, clampEase, adjustEase, recentRate, rateBelow, pushRecent,
  FSRS_CFG, FSRS_PARAMS, intervalPerStability, RATING, FSTATE, REVLOG_FIELDS, REVLOG_KIND, fsOf, toCard, fromCard, retrievability, stabilityOf, fsrsReview, ratingFor, partialReview, logReview, revlogRow, revlogObject, migrateProgress, legacyDifficulty,
  startPlacement, nextPlacementTopic, applyPlacementAnswer, finalizePlacement, classifyPlacement, placementState, unit0Graph,
  isFluencyTopic, fluencyDueTopics, pickFluencySet,
  EXAM_EVIDENCE, applyExamEvidence, examEvidenceFor,
};

  if (typeof module !== 'undefined' && module.exports) module.exports = Mastery;
  root.Mastery = Mastery;
})(typeof globalThis !== 'undefined' ? globalThis : this);
