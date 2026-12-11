#!/usr/bin/env node
/* Offline tagging of past-paper parts with the prerequisite Key ideas they rely on (TOG-53, D3).
   Rules only: an exam-coverage type that always uses the idea, or a phrase in the Dipalo memo's
   answer, working or mark steps that names it (a reason such as "co-int ∠s", "Pythag", "|||").
   The result is reviewed by hand; corrections go in OVERRIDES below and win over the rules.
   Output: data/nsc/taxonomy/prereq-tags.json. Nothing here runs in the app; the server reads
   the JSON. No model calls.
   Usage: node scripts/tag-prereqs.js [--check]   (--check: fail if the JSON is out of date) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'nsc', 'taxonomy', 'prereq-tags.json');

// Exam-coverage types (data/nsc/taxonomy/exam-coverage.json) whose every instance uses the idea.
const TYPE_RULES = {
  'g9-pythagoras': ['euc.chord-pythagoras', 'euc.tangent-radius-pythagoras', 'euc.tangent-pythagoras-quadratic', 'euc.mixed-midpoint-pythagoras', 'trig.ratio-from-point', 'trig.compound-with-point', 'ageo.distance', 'ageo.distance-unknown', 'ageo.reflect-distance'],
  'g9-similarity': ['euc.similar-aaa-circle', 'euc.similar-sss', 'euc.similar-length', 'euc.similar-identity-proof', 'euc.prop-then-similar', 'calc.optimisation-similar-triangles'],
  'g9-ratio-rate': ['euc.prop-length', 'euc.prop-converse', 'euc.area-ratio-heights'],
  'g9-area-perimeter': ['euc.area-ratio-heights', 'ageo.area-polygon', 'fn.area-from-intercepts'],
  'g10-measurement': ['trig.mensuration'],
  'g9-angles-lines': ['euc.parallel-reason'],
  'g9-triangles': ['euc.angle-sum-simple'],
  'g9-quadrilaterals': ['ageo.parallelogram-vertex', 'ageo.translation-rectangle'],
  'g9-finance': ['fin.percentage'],
  'g9-prime-factors': ['exp.prime-factor-count'],
  'g9-exponents': ['exp.compare-powers'],
  'g9-linear-graphs': ['ageo.gradient', 'fn.x-intercept-linear', 'fn.inverse-linear'],
  'g9-zero-product': ['alg.quadratic-factor', 'alg.cubic-common-factor-formula', 'trig.equation-factor', 'trig.equation-factor-single'],
  'g9-transformations': ['fn.transform-point', 'fn.reflect-equation', 'ageo.translation-rectangle'],
  'g9-data-summary': ['stat.range', 'stat.outlier-identify'],
  'g10-central-tendency': ['stat.grouped-mean', 'stat.modal-class', 'stat.iqr', 'stat.median-frequency-table'],
  'g9-data-graphs': ['stat.scatter-read'],
  'g9-probability': ['prob.sample-space', 'count.prob-simple', 'prob.contingency'],
  'g9-functions-tables': ['fn.read-value-context'],
};
// Memos write ∠ and △ as LaTeX ($\angle$, $\Delta$, $\triangle$) as often as Unicode.
const A = String.raw`(?:∠|\$?\\angle\$?)`;
const TRI = String.raw`(?:△|Δ|\$?\\(?:Delta|triangle)(?:\s*[A-Z]+)?\$?)`;
// Phrases in the memo (answer, working, mark steps, alternatives) that name the idea.
const TEXT_RULES = {
  'g9-pythagoras': /pythag/i,
  'g9-similarity': /\|\|\||similar\s*(△|triangles|Δ)|equiangular/i,
  'g9-congruence': /≡|congruent|\b(SAS|SSS|AAS|S∠S|∠∠S)\b|\((RHS|90°HS)\)/,  // not a bare RHS: that is the right-hand side of an identity
  'g9-angles-lines': new RegExp(String.raw`co-?int(erior)?\b|alt(ernate)?\.?\s*${A}s|corr(esp)?\.?\s*${A}s|vert(ically)?\.?\s*opp|${A}s on (a )?str`, 'i'),
  'g9-triangles': new RegExp(String.raw`sum of ${A}s (of|in) (a )?${TRI}|ext\.?\s*${A} of (a )?${TRI}|${A}s opp\.? (equal|=|\$=\$) sides|sides opp\.? (equal|=|\$=\$) ${A}s`, 'i'),
  'g9-quadrilaterals': /opp\.?\s*(∠s|sides) of (a )?\|\|m|diag(onal)?s? (of (a )?\|\|m )?bisect/i,
  'g9-prime-factors': /prime factor/i,
  'g9-ratio-rate': /prop(ortion(al)?)?\s*(theorem|intercept)|line \|\| one side/i,  // not "ratio": trig ratio, co-ratio
};
// Manual review (see docs/research/graph-audit-gr10-12.md, "Past-paper tags"). id -> exact list.
const OVERRIDES = {
  // TOG-54 decision J3 (11 Dec 2026). The memo uses no Grade 9 idea here: same-segment angles and earlier parts
  // (no similar triangles); the phrase rule over-matched.
  '2016-nov-p2-9.4': [],
  // The reason is "midpoint theorem" (Grade 10, the part's own topic), not ratio work; the "proportional
  // intercept" phrase in the alternative answer over-matched g9-ratio-rate.
  '2022-nov-p2-8.2.1': [],
};

function load(dir) {
  const d = path.join(ROOT, dir);
  return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))) : [];
}
function build() {
  const cov = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'nsc', 'taxonomy', 'exam-coverage.json'), 'utf8'));
  const byType = {};
  for (const [node, types] of Object.entries(TYPE_RULES)) for (const t of types) (byType[t] = byType[t] || []).push(node);
  const parts = {};
  const add = (id, node, why) => { const p = parts[id] = parts[id] || {}; (p[node] = p[node] || []).includes(why) || p[node].push(why); };
  for (const [leaf, type] of Object.entries(cov.leaves || {})) for (const t of [].concat(type)) for (const node of byType[t] || []) add(leaf, node, 'type:' + t);
  for (const memo of load('data/nsc/memos')) {
    for (const part of memo.parts || []) {
      const text = [part.answer_md, part.working_md, ...(part.steps || []).map(s => s.description), ...(part.alternatives || []).map(a => JSON.stringify(a))].filter(Boolean).join('\n');
      for (const [node, re] of Object.entries(TEXT_RULES)) if (re.test(text)) add(part.id, node, 'memo');
    }
  }
  const tags = {};
  for (const id of Object.keys(parts).sort()) tags[id] = Object.keys(parts[id]).sort();
  for (const [id, list] of Object.entries(OVERRIDES)) { if (list.length) tags[id] = list.slice().sort(); else delete tags[id]; }
  const why = {};
  for (const id of Object.keys(tags)) why[id] = Object.fromEntries(tags[id].map(n => [n, (parts[id] && parts[id][n]) || ['override']]));
  return { version: 1, about: 'Past-paper parts tagged with the Key ideas below the course they rely on (TOG-53, decision D3). Built by scripts/tag-prereqs.js from exam-coverage types and Dipalo memo phrases, then reviewed by hand. A miss on a tagged part counts as gap evidence for those Key ideas only.', count: Object.keys(tags).length, tags, why };
}
if (require.main === module) {
  const out = JSON.stringify(build(), null, 1) + '\n';
  if (process.argv.includes('--check')) {
    const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (have !== out) { console.error('prereq-tags.json is out of date: run node scripts/tag-prereqs.js'); process.exit(1); }
    console.log('prereq-tags.json is up to date');
  } else { fs.writeFileSync(OUT, out); console.log('wrote', path.relative(ROOT, OUT)); }
}
module.exports = { build, TYPE_RULES, TEXT_RULES, OVERRIDES };
