// Offline tagger for the exam-skills layer (TOG-54). Writes public/competency-map.js:
//   kp:    "topic.kpN" -> competencies that knowledge point exercises
//   topic: topic -> competencies for topics without knowledge points
//   parts: past-paper part -> competencies (from its exam-coverage type and its question text)
// Rules are below and reviewable; docs/research/skills-layer.md explains each. `--check` fails when the
// committed map is stale. No model calls. Paper text is read only to match phrases; none is copied out.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'competency-map.js');

const TYPE_RULES = {
  'proof-reasons': /^euc\.(angle-reason|parallel-reason|circle-rider-proof|converse|similar-(aaa|sss|identity)|prove-theorem|prop-converse|prop-then)/,
  'show-that': /identity-proof|symbolic-proof|prove|proof|first-principles|sum-of-squares|telescoping|in-terms-of-p|express-in-terms/,
  'graph-reading': /^fn\.|graph|ogive|scatter|concavity|increasing-decreasing|turning-points|inequality-from/,
  'diagram-reading': /^ageo\.|^trig\.(3d|ratio-in-geometry|mensuration|sine-cosine|area-rule|right-triangle|ratio-from-point|compound-with-point)|^euc\.(similar-length|prop-length|midpoint-length|chord-pythagoras|mixed|tangent|area-ratio|angle-sum)/,
  'algebra': /^alg\.|^exp\.|simplify|rewrite|algebraic|sum-symbolic|equation|^calc\.(power-rule|coefficients)|^trig\.(reduction|express|double-in|compound-simplify)/,
  'modelling': /^fin\.|context|optimisation|rate-of-change|model|applied|infinite-series|vertical-distance/,
  'data': /^stat\.|^prob\.|^count\./,
  // Decision J6 (11 Dec 2026, delegated by Kaelo): multi-step is a HAND-PICKED list of genres whose memo
  // chains results from different topics (riders, "then"/"hence" items, optimisation, 3D trig, graph +
  // derivative, quadratic-and-arithmetic sequences). It used to be any type covering 2+ topics (87 KPs,
  // 254 parts), which made it close to "every hard question" and so steered nothing.
  'multi-step': /then|rider|mixed|combined|optimisation|^trig\.3d|telescoping|with-point|from-graph|inequality-product|circle-geometry-reasoning|tangent-parallel-inverse|similar-identity-proof|annuity-with-withdrawal|balance-derived/,
};
const TOPIC_RULES = {
  'proof-reasons': /^euc-(?!revision$)|^euc-revision$/,
  'show-that': /^(seq-sum-proof|basic-identities|identities|collinear-proof|first-principles)$/,
  'graph-reading': /graph|^(basic-graphs|transform|hyperbola|vertex|inverse|graph-ineq|graph-intersections|asymptotes|domain)$/,
  'diagram-reading': /^(midpoint-distance|lines|inclination|circles|tangents-circle|ageo-riders|trig-2d|trig-3d|area-rule|oblique|right-tri|special-angles)$|^euc-(chords|cyclic|tan-chord|proportion|similar|circle-riders|similar-riders|mixed|revision)$/,
  'algebra': /^(factoring|poly-mult|rational-expr|linear-eq|literal|linear-ineq|systems|complete-square|simultaneous-nonlinear|radical-eq|remainder|zeros|poly-ineq|log-eval|power-rule|reduction|sum-diff|double-angle|general-solution|radicals|discriminant|abs-eq|abs-ineq|log-props|exp-eq|log-eq|trig-eq|cubic-derivative)$|^(exp-|quad-)/,
  'modelling': /^(annuity-fv|annuity-pv|finance-n|nominal-effective|growth-decay|optimisation|interest|seq-mixed)$/,
  'data': /^(five-number|histograms|variance-sd|scatter-ls|correlation|venn|dep-indep|trees-tables|counting|count-prob|word-arrangements)$/,
  'multi-step': /^(optimisation|ageo-riders|euc-mixed|seq-mixed|trig-3d|euc-similar-riders|euc-circle-riders|graph-intersections|derivative-graph)$/,
  // Decision J4 (11 Dec 2026): notation and precision. Topic-wide only where the memo penalises notation in
  // every answer (first principles: limit notation, 2012 P1 8.1-8.2 "notation error, penalise 1 mark").
  'notation': /^first-principles$/,
};
const KP_RULES = {
  'show-that': /\bprove\b|show that|proof|identity/i,
  'graph-reading': /graph|sketch|asymptote|intercept|read off/i,
  'modelling': /word problem|in context|real[- ]world|maximi[sz]e|minimi[sz]e/i,
  'proof-reasons': /\breason|statement/i,
  'data': /table|ogive|frequency|data/i,
  'notation': /exact|surd|notation|interval|decimal|round/i,
};
const TEXT_RULES = {
  'show-that': /\b(show that|prove that|prove the identity|hence prove|hence show)\b/i,
  'proof-reasons': /\bwith reasons?\b|\bgive (a )?reasons?\b|\bprove that\b.*(\\triangle|\\angle|∠|△|cyclic|tangent|\\parallel|\|\|)/i,
  'graph-reading': /\b(graph|sketch)(es|ed)?\b/i,
  'data': /\btable\b|frequency|ogive|histogram|scatter/i,
  'modelling': /\bR\s?\d|rand|\bmetres?\b|\bkm\b|litres?|population|investment|loan|profit|cost/i,
  'notation': /correct to (one|two|three|\w+) decimal|decimal places?|surd form|simplest surd|interval notation|without (using )?a calculator|exact value/i,
};
// Decision J4: a memo that penalises notation, rounding or units for this part.
const MEMO_NOTATION = /notation|penalis|round(ed|ing)? off|not rounded|decimal place|\bunits\b|accuracy/i;

function build(db) {
  const cov = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'nsc', 'taxonomy', 'exam-coverage.json'), 'utf8'));
  const add = (obj, k, c) => { const l = obj[k] = obj[k] || []; if (!l.includes(c)) l.push(c); };
  const kp = {}, topic = {}, parts = {};
  const topics = db.prepare(`SELECT id FROM topics WHERE status = 'active' AND unit_id != 'kg'`).all().map(r => r.id);
  const kps = db.prepare('SELECT topic_id, position, name FROM lesson_kps ORDER BY topic_id, position').all();
  for (const id of topics) for (const [c, re] of Object.entries(TOPIC_RULES)) if (re.test(id)) add(topic, id, c);
  for (const k of kps) {
    const key = `${k.topic_id}.kp${k.position}`;
    for (const c of topic[k.topic_id] || []) add(kp, key, c);
    for (const [c, re] of Object.entries(KP_RULES)) if (re.test(k.name)) add(kp, key, c === 'proof-reasons' && !/^euc-/.test(k.topic_id) ? 'show-that' : c);
  }
  const typeComps = {};
  for (const [tid, t] of Object.entries(cov.types)) {
    for (const [c, re] of Object.entries(TYPE_RULES)) if (re.test(tid)) add(typeComps, tid, c);
    for (const k of t.kps || []) { const [tp, n] = k.split('.kp'); if (n != null) for (const c of typeComps[tid] || []) add(kp, `${tp}.kp${n}`, c); }
  }
  const text = {};
  const pdir = path.join(ROOT, 'data', 'nsc', 'papers');
  for (const f of fs.readdirSync(pdir).filter(f => f.endsWith('.json'))) {
    const p = JSON.parse(fs.readFileSync(path.join(pdir, f), 'utf8'));
    const byId = new Map((p.questions || []).map(q => [q.id, q]));
    for (const q of p.questions || []) { let s = [q.stem_md, q.text_md].filter(Boolean).join('\n'); let up = byId.get(q.parent); while (up) { s = [up.stem_md, up.text_md].filter(Boolean).join('\n') + '\n' + s; up = byId.get(up.parent); } text[q.id] = s; }
  }
  const memo = {};
  const mdir = path.join(ROOT, 'data', 'nsc', 'memos');
  for (const f of fs.readdirSync(mdir).filter(f => f.endsWith('.json'))) for (const p of JSON.parse(fs.readFileSync(path.join(mdir, f), 'utf8')).parts || []) memo[p.id] = [p.notes, ...(p.steps || []).map(x => [x.description, x.mark_type].filter(Boolean).join(' '))].filter(Boolean).join(' ');
  for (const [leaf, type] of Object.entries(cov.leaves)) {
    if (MEMO_NOTATION.test(memo[leaf] || '')) add(parts, leaf, 'notation');
    for (const t of [].concat(type)) for (const c of typeComps[t] || []) add(parts, leaf, c);
    const own = (text[leaf] || '').split('\n').slice(-2).join('\n');
    for (const [c, re] of Object.entries(TEXT_RULES)) if (re.test(own)) {
      if (c === 'proof-reasons' && !/^euc\./.test([].concat(type)[0])) continue;
      add(parts, leaf, c);
    }
  }
  const sortAll = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k].slice().sort()]));
  return { kp: sortAll(kp), topic: sortAll(topic), parts: sortAll(parts) };
}
function render(map) {
  return `/* GENERATED by scripts/tag-competencies.js (TOG-54). Do not edit: change the rules and re-run
   npm run tag:competencies. Which exam skills each knowledge point, topic and past-paper part exercises. */
(function (root) {
  const M = ${JSON.stringify(map)};
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  root.CompetencyMap = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
}
if (require.main === module) {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'togi-comp-'));
  process.env.QUESTION_SEED_PER_SKILL = '1';
  process.env.RESEND_API_KEY = '';
  const { db } = require('../server.js');
  const out = render(build(db));
  let code = 0;
  if (process.argv.includes('--check')) {
    if ((fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '') !== out) { console.error('competency-map.js is out of date: run npm run tag:competencies'); code = 1; } else console.log('competency-map.js is up to date');
  } else { fs.writeFileSync(OUT, out); console.log('wrote public/competency-map.js'); }
  try { db.close(); } catch {}
  fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
  process.exit(code);
}
module.exports = { build, render, TYPE_RULES, TOPIC_RULES, KP_RULES, TEXT_RULES };
