/* Exam skills: a competency layer beside the topics (TOG-54).
   Design: docs/research/skills-layer.md. After Xu & Che (2025), knowledge-competency graphs: a topic
   says WHAT a learner knows, a competency says what they can DO with it across topics (write a
   statement-reason proof, read a graph, model a word problem). Each knowledge point and each
   past-paper part is tagged with the competencies it exercises (offline, scripts/tag-competencies.js,
   reviewable; the tags live in competency-map.js). No model calls.

   Rules (Kaelo's decision of 11 Dec 2026: full scope, weak skills drive reviews and practice):
   - Evidence only. An answer adds evidence to the competencies its knowledge point exercises, in
     progress.comp. It never touches progress.skills (topic state), FSRS cards, FIRe, XP or locks, so a
     miss is never counted twice against a topic and nothing can relock.
   - Strength = (hits + 1) / (hits + misses + 2) over evidence that halves every HALF_LIFE days
     (forgetting, in the same spirit as FSRS retrievability). Weak = enough evidence and strength
     below WEAK.
   - Weak skills steer WHICH question a mastered topic serves (its knowledge point), which mastered
     topic mixed review picks, and offer a skill-targeted practice set. They never pick a topic that
     is not already mastered and unlocked. */
(function (root) {
  'use strict';
  const MAP = root.CompetencyMap || (typeof require === 'function' ? (() => { try { return require('./competency-map.js'); } catch (e) { return null; } })() : null) || { kp: {}, topic: {}, parts: {} };
  const DAY = 864e5;
  const CFG = { halfLifeDays: 30, weak: 0.6, minEvidence: 3, seedWeight: 0.5, seedCap: 6, examWeight: 1, steerEvery: 2, setSize: 6 };

  const DEFS = [
    { id: 'proof-reasons', name: 'Geometry proofs with reasons', short: 'Write a chain of statements, each with its reason.' },
    { id: 'show-that', name: 'Algebraic proof and "show that"', short: 'Prove an identity or reach a given result step by step.' },
    { id: 'graph-reading', name: 'Reading and using graphs', short: 'Read values, intercepts, asymptotes and inequalities off a graph or sketch.' },
    { id: 'diagram-reading', name: 'Working from a diagram', short: 'Pull lengths, angles and points out of a 2D or 3D figure.' },
    { id: 'algebra', name: 'Algebraic manipulation', short: 'Factorise, simplify, rearrange and solve without slips.' },
    { id: 'modelling', name: 'Word problems and modelling', short: 'Turn a context into maths, solve it, and answer in context.' },
    { id: 'data', name: 'Reading data and tables', short: 'Interpret tables, frequency data, ogives and probability information.' },
    { id: 'multi-step', name: 'Multi-step reasoning', short: 'Chain results from more than one topic to reach the answer.' },
    // Decision J4 (11 Dec 2026). Tagged narrowly (memos that penalise notation, rounding or units; exact-value,
    // surd, interval and rounding parts) so that it steers only toward parts where precision is marked.
    { id: 'notation', name: 'Notation and precision', short: 'Exact values, rounding, units and correct notation, as the memo marks them.' },
  ];
  const BY_ID = Object.fromEntries(DEFS.map(d => [d.id, d]));
  const IDS = DEFS.map(d => d.id);

  const kpKey = (topicId, kp) => `${topicId}.kp${kp}`;
  function forKp(topicId, kp) {
    const k = MAP.kp[kpKey(topicId, kp == null ? 0 : kp)];
    return (k && k.length ? k : (MAP.topic[topicId] || [])).slice();
  }
  function forTopic(topicId) {
    const out = new Set(MAP.topic[topicId] || []);
    for (const [k, list] of Object.entries(MAP.kp)) if (k.startsWith(topicId + '.kp')) for (const c of list) out.add(c);
    return [...out];
  }
  const forPart = partId => (MAP.parts[partId] || []).slice();

  function decayed(rec, now) {
    if (!rec) return { h: 0, m: 0 };
    const f = Math.pow(0.5, Math.max(0, (now - (rec.t || now)) / (CFG.halfLifeDays * DAY)));
    return { h: (rec.h || 0) * f, m: (rec.m || 0) * f };
  }
  // Existing learners: start from the answers already logged on each topic (a, c), at half weight,
  // capped, spread over the topic's skills. Nothing is written until the next answer.
  function seedFrom(progress, now) {
    const comp = {};
    for (const [id, s] of Object.entries((progress && progress.skills) || {})) {
      const a = Number(s && s.a) || 0; if (!a) continue;
      const cs = forTopic(id); if (!cs.length) continue;
      const scale = Math.min(1, CFG.seedCap / a) * CFG.seedWeight;
      const hits = (Number(s.c) || 0) * scale, misses = Math.max(0, a - (Number(s.c) || 0)) * scale;
      const t = Number(s.last) || now;
      for (const c of cs) { const r = comp[c] || (comp[c] = { h: 0, m: 0, n: 0, t }); r.h += hits / cs.length; r.m += misses / cs.length; r.n += 0; r.t = Math.max(r.t, t); }
    }
    for (const r of Object.values(comp)) { r.h = Math.round(r.h * 1000) / 1000; r.m = Math.round(r.m * 1000) / 1000; r.seed = 1; }
    return comp;
  }
  function stateOf(progress, now) {
    const t = now != null ? now : Date.now();
    const c = progress && progress.comp;
    return c && typeof c === 'object' && c.v === 1 ? c.by || {} : seedFrom(progress, t);
  }
  // { id, name, strength (0-1), evidence, weak, n }
  function strengths(progress, now) {
    const t = now != null ? now : Date.now();
    const st = stateOf(progress, t);
    return DEFS.map(d => {
      const { h, m } = decayed(st[d.id], t);
      const evidence = h + m;
      const strength = (h + 1) / (evidence + 2);
      return { id: d.id, name: d.name, short: d.short, strength, evidence: Math.round(evidence * 10) / 10, n: (st[d.id] && st[d.id].n) || 0, weak: evidence >= CFG.minEvidence && strength < CFG.weak };
    });
  }
  const weakIds = (progress, now) => strengths(progress, now).filter(s => s.weak).sort((a, b) => a.strength - b.strength).map(s => s.id);

  // One answer. input: { topicId, kp, ok, now, weight?, part? }. Returns a new progress object;
  // only progress.comp changes.
  function noteAnswer(progress, input) {
    const now = input.now != null ? input.now : Date.now();
    const list = input.part ? forPart(input.part) : forKp(input.topicId, input.kp);
    if (!list.length) return progress;
    const w = input.weight != null ? input.weight : 1;
    const st = { ...stateOf(progress, now) };
    for (const c of list) {
      const d = decayed(st[c], now);
      st[c] = { h: Math.round((d.h + (input.ok ? w : 0)) * 1000) / 1000, m: Math.round((d.m + (input.ok ? 0 : w)) * 1000) / 1000, n: ((st[c] && st[c].n) || 0) + 1, t: now };
    }
    return { ...progress, comp: { v: 1, by: st } };
  }
  // Marked mock-exam rows (same rows as Mastery.applyExamEvidence): auto-marked, answered parts only.
  function noteExam(progress, rows, now) {
    let p = progress;
    for (const r of rows || []) if (r && r.checkable && r.answered && typeof r.ok === 'boolean') p = noteAnswer(p, { part: r.id, ok: r.ok, now, weight: CFG.examWeight });
    return p;
  }

  // Which knowledge point a MASTERED topic's question should come from. Every CFG.steerEvery-th
  // answer, if a weak skill is exercised by one of the topic's parts, serve that part; otherwise
  // null (the caller keeps its own rotation). Deterministic in the progress document, so the part
  // asked and the part recorded always agree.
  function steerKp(progress, topicId, kps, attempts, now) {
    if (!kps || kps.length < 2) return null;
    if ((attempts || 0) % CFG.steerEvery !== 0) return null;
    const weak = weakIds(progress, now);
    for (const c of weak) {
      const hit = kps.filter(k => forKp(topicId, k.position != null ? k.position : kps.indexOf(k)).includes(c));
      if (hit.length && hit.length < kps.length) return hit[Math.floor((attempts || 0) / CFG.steerEvery) % hit.length];
    }
    return null;
  }
  // Mastered topics that exercise a weak skill (for mixed review), best first.
  function weakTopics(progress, ids, now) {
    const weak = weakIds(progress, now); if (!weak.length) return [];
    const rank = id => { const cs = forTopic(id); const i = weak.findIndex(c => cs.includes(c)); return i < 0 ? Infinity : i; };
    return (ids || []).filter(id => rank(id) < Infinity).sort((a, b) => rank(a) - rank(b));
  }
  // A skill-targeted set: [{ id, kp }] from the given (mastered, unlocked) topics.
  function targetSet(progress, compId, ids, size) {
    const out = [];
    const pairs = [];
    for (const id of ids || []) for (const [k, list] of Object.entries(MAP.kp)) {
      if (!k.startsWith(id + '.kp') || !list.includes(compId)) continue;
      pairs.push({ id, kp: Number(k.slice(id.length + 3)) });
    }
    for (const id of ids || []) if (!pairs.some(p => p.id === id) && (MAP.topic[id] || []).includes(compId)) pairs.push({ id, kp: null });
    const n = size || CFG.setSize;
    for (let i = 0; i < pairs.length && out.length < n; i++) out.push(pairs[(i * 7) % pairs.length]);
    const seen = new Set(); return out.filter(p => { const k = p.id + ':' + p.kp; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  const Competencies = { CFG, DEFS, BY_ID, IDS, MAP, forKp, forTopic, forPart, strengths, weakIds, noteAnswer, noteExam, steerKp, weakTopics, targetSet, stateOf, seedFrom };
  if (typeof module !== 'undefined' && module.exports) module.exports = Competencies;
  root.Competencies = Competencies;
})(typeof globalThis !== 'undefined' ? globalThis : this);
