#!/usr/bin/env node
/* Answer audit: does every reference answer satisfy the equation its question displays?
   Born from a live bug (11 Dec 2026): "Solve 3x^2 - 17x + 17 = 3" shipped with the reference answer
   x = 5/3 or 4, which solves 3x^2 - 17x + 20 = 0 instead. The generator added the right-hand side where
   it should have subtracted it.

   For every generator (and every key point) this draws many seeded variants, reads the single
   equation out of the prompt, substitutes the reference answers into it and reports any that do not
   satisfy it. Multiple choice items are checked the same way (the keyed option must satisfy it, and no
   other option may). Offline and deterministic: no network, no model.

   Usage: node scripts/audit-answers.js [--draws N] [--seed S] [--json]
                                        [--only id,id] [--db path-to-a-COPY-of-togisumasu.sqlite]
          --db also audits the stored question bank rows and the past-paper memo answers in that file
          (open read-only; never point it at the live file, copy it first).
   Exit code 1 when any reference fails. */
'use strict';
const path = require('node:path');
const core = require(path.join(__dirname, '..', 'public', 'core.js'));
const CapsGen = require(path.join(__dirname, '..', 'public', 'caps-gen.js'));

function arg(name, dflt) { const i = process.argv.indexOf('--' + name); return i < 0 ? dflt : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); }
const DRAWS = Math.max(1, Number(arg('draws', 200)) || 200);
const SEED = Number(arg('seed', 20261211)) >>> 0;
const AS_JSON = !!arg('json', false);
const DB_PATH = arg('db', null);
const ONLY = arg('only', null) && String(arg('only')).split(',');

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// id -> generator, the same union the server uses (catalog.js): built-in topics plus the CAPS generators.
function generators() {
  const map = new Map();
  for (const s of core.SK) if (typeof s.gen === 'function') map.set(s.id, s.gen);
  for (const [id, gen] of Object.entries(CapsGen.GENERATORS || {})) map.set(id, gen);
  return map;
}

const report = { seed: SEED, draws: DRAWS, generators: {}, bank: null, nsc: null };
function tally(bucket, id, r, q, extra) {
  const t = bucket[id] || (bucket[id] = { checked: 0, ok: 0, fail: 0, skip: 0, errors: 0, incomplete: 0, examples: [] });
  if (r.status === 'ok') { t.checked++; t.ok++; if (r.missing && r.missing.length) t.incomplete++; }
  else if (r.status === 'fail') {
    t.checked++; t.fail++;
    if (t.examples.length < 3) t.examples.push({ prompt: String(q.prompt).replace(/\s+/g, ' ').slice(0, 160), kind: r.kind, eq: r.eq, answer: q.ans || q.ansTex || r.vals, bad: r.bad, ...extra });
  } else t.skip++;
}

function auditGenerators() {
  const real = Math.random;
  Math.random = mulberry32(SEED);
  try {
    for (const [id, gen] of generators()) {
      if (ONLY && !ONLY.includes(id)) continue;
      const bucket = report.generators;
      const seen = new Set();
      for (const kp of [undefined, 0, 1, 2, 3, 4, 5]) {
        for (let i = 0; i < DRAWS; i++) {
          let q;
          try { q = kp === undefined ? gen() : gen(kp); } catch (e) { (bucket[id] || tally(bucket, id, { status: 'skip' }, {})); bucket[id].errors++; continue; }
          if (!q || !q.prompt) continue;
          const key = String(q.prompt);
          if (seen.has(key)) continue;
          seen.add(key);
          tally(bucket, id, core.auditEquation(q), q, { kp });
        }
      }
    }
  } finally { Math.random = real; }
}

function auditDb(file) {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true });
  const out = {};
  const has = name => db.prepare("SELECT 1 FROM sqlite_master WHERE name = ?").get(name);
  if (has('questions')) {
    for (const row of db.prepare("SELECT id, skill_id, data, status, source FROM questions").all()) {
      let q; try { q = JSON.parse(row.data); } catch { continue; }
      const r = core.auditEquation(q);
      tally(out, row.skill_id, r, q, { id: row.id, status: row.status, source: row.source });
    }
  }
  const nsc = {};
  if (has('nsc_answer_keys') && has('nsc_nodes')) {
    const rows = db.prepare(`SELECT n.id, n.caps_topic, n.stem_md, n.text_md, k.answer_json FROM nsc_answer_keys k JOIN nsc_nodes n ON n.id = k.node_id WHERE k.provenance = 'memo'`).all();
    for (const row of rows) {
      let key; try { key = JSON.parse(row.answer_json); } catch { continue; }
      const prompt = [row.stem_md, row.text_md].filter(Boolean).join(' ');
      const vals = core.answerValues(String(key.answer_md || '').replace(/\$/g, ''));
      if (!vals) continue;
      const q = { type: 'set', vals, prompt };
      const r = core.auditEquation(q);
      tally(nsc, row.caps_topic || 'unknown', r, { prompt: row.id + ': ' + prompt, ans: key.answer_md }, { node: row.id });
    }
  }
  db.close();
  return { bank: out, nsc };
}

auditGenerators();
if (DB_PATH && DB_PATH !== true) { const r = auditDb(DB_PATH); report.bank = r.bank; report.nsc = r.nsc; }

const sum = bucket => Object.values(bucket || {}).reduce((a, t) => ({ checked: a.checked + t.checked, fail: a.fail + t.fail, skip: a.skip + t.skip, errors: a.errors + t.errors, incomplete: a.incomplete + t.incomplete }), { checked: 0, fail: 0, skip: 0, errors: 0, incomplete: 0 });
report.totals = { generators: sum(report.generators), bank: report.bank && sum(report.bank), nsc: report.nsc && sum(report.nsc) };

if (AS_JSON) console.log(JSON.stringify(report, null, 1));
else {
  const show = (title, bucket, totals) => {
    console.log(`\n${title}: ${totals.checked} equation items checked, ${totals.fail} FAIL, ${totals.skip} not an equation-solving item${totals.errors ? ', ' + totals.errors + ' generator errors' : ''}${totals.incomplete ? ', ' + totals.incomplete + ' with a real root missing from the reference (informational)' : ''}`);
    for (const [id, t] of Object.entries(bucket).filter(([, t]) => t.fail).sort()) {
      console.log(`  ${id}: ${t.fail} of ${t.checked} fail`);
      for (const e of t.examples) console.log(`     ${e.prompt}\n       reference ${JSON.stringify(e.answer)} does not satisfy ${e.eq} (${e.kind})`);
    }
  };
  console.log(`Answer audit (seed ${SEED}, ${DRAWS} draws per generator and key point)`);
  show('Generators', report.generators, report.totals.generators);
  if (report.bank) show('Stored bank rows', report.bank, report.totals.bank);
  if (report.nsc) show('Past-paper memo answers (read-only, official data)', report.nsc, report.totals.nsc);
}
process.exitCode = (report.totals.generators.fail || (report.totals.bank && report.totals.bank.fail)) ? 1 : 0;
