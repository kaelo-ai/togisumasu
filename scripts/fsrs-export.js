#!/usr/bin/env node
/* ===== fsrs-export: export Togi's review log for FSRS fitting and benchmarking (TOG-40) =====
   Offline only. Not wired into the app or the server, and not copied into the Docker image.

   Usage (run against a copy of the database, never the live file):
     node scripts/fsrs-export.js --db ./togisumasu.sqlite [--out ./fsrs-out] [--salt <secret>]
                                 [--include-implicit] [--benchmark] [--optimize]

   Writes to --out:
     revlog.csv        FSRS optimizer format: card_id, review_time (ms), review_rating, review_state,
                       review_duration (ms). Direct answers only unless --include-implicit (FIRe rows are
                       inferred, not observed, so they should not be used for fitting).
     fsrs-items.json   fsrs-rs training items ([{rating, deltaT}] per prediction point).
   --benchmark  prints log loss, RMSE and RMSE(bins) for Togi's old rules vs FSRS default weights.
   --optimize   fits FSRS weights with fsrs-rs-nodejs if it is installed (npm i --no-save fsrs-rs-nodejs),
                prints them, and re-runs the benchmark with them. Nothing is changed in the app.

   card_id is a salted hash of (account id, topic), so the export carries no account ids. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const bench = require('./fsrs-bench.js');

function args(argv) {
  const a = { out: 'fsrs-out', salt: '', includeImplicit: false, benchmark: false, optimize: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--db') a.db = argv[++i];
    else if (k === '--out') a.out = argv[++i];
    else if (k === '--salt') a.salt = argv[++i];
    else if (k === '--include-implicit') a.includeImplicit = true;
    else if (k === '--benchmark') a.benchmark = true;
    else if (k === '--optimize') a.optimize = true;
  }
  return a;
}

const cardId = (salt, user, topic) => parseInt(crypto.createHash('sha256').update(`${salt}\0${user}\0${topic}`).digest('hex').slice(0, 12), 16);

function readRows(dbPath, salt) {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = db.prepare('SELECT user_id, topic, t, kind, rating, state, elapsed, scheduled, ms, weight, mode, applied FROM review_log ORDER BY user_id, topic, t').all();
  db.close();
  return rows.map(r => ({ card: cardId(salt, r.user_id, r.topic), t: r.t, kind: r.kind, rating: r.rating, state: r.state, elapsed: r.elapsed, scheduled: r.scheduled, ms: r.ms, weight: r.weight, mode: r.mode, applied: r.applied }));
}

function toCsv(rows, includeImplicit) {
  const lines = ['card_id,review_time,review_rating,review_state,review_duration'];
  for (const r of rows) {
    if (r.kind !== 0 && !includeImplicit) continue;
    lines.push([r.card, r.t, r.rating, r.state, r.ms == null ? 0 : r.ms].join(','));
  }
  return lines.join('\n') + '\n';
}

async function main() {
  const a = args(process.argv.slice(2));
  if (!a.db) { console.error('Pass --db <path to a copy of togisumasu.sqlite>.'); process.exit(2); }
  const rows = readRows(a.db, a.salt);
  fs.mkdirSync(a.out, { recursive: true });
  fs.writeFileSync(path.join(a.out, 'revlog.csv'), toCsv(rows, a.includeImplicit));
  const items = bench.fsrsRsItems(rows);
  fs.writeFileSync(path.join(a.out, 'fsrs-items.json'), JSON.stringify(items));
  const direct = rows.filter(r => r.kind === 0).length;
  console.log(JSON.stringify({ rows: rows.length, direct, implicit: rows.length - direct, trainingItems: items.length, out: a.out }));
  let w = null;
  if (a.optimize) {
    let rs = null;
    try { rs = require('fsrs-rs-nodejs'); } catch (e) { console.log('fsrs-rs-nodejs is not installed. Run: npm i --no-save fsrs-rs-nodejs'); }
    if (rs) {
      const train = items.map(item => new rs.FSRSItem(item.map(r => new rs.FSRSReview(r.rating, r.deltaT))));
      w = await rs.computeParameters(train, { modelVersion: 'FSRS-6', enableShortTerm: false });
      console.log(JSON.stringify({ fittedWeights: w }));
    }
  }
  if (a.benchmark || w) console.log(JSON.stringify(bench.benchmark(rows, { w }), null, 2));
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { args, cardId, readRows, toCsv };
