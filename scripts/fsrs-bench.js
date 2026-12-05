/* ===== fsrs-bench: compare Togi's old spacing rules with FSRS on the review log (TOG-40) =====
   Offline only. Not loaded by the app or the server. Used by scripts/fsrs-export.js and test/fsrs.test.js.

   Input rows are review_log rows as objects: { card, t, rating, state, kind, applied, ms }, where `card`
   is any per-(learner, topic) key. Only direct answers count (kind 0). Like srs-benchmark, each card is
   scored on its first answer of each day, from the day the topic was first mastered (its first answer
   that created an FSRS card: state 0, applied 1). Every later day is a prediction point: the model says
   how likely recall is, the outcome is pass (rating > 1) or fail.

   - fsrs:   ts-fsrs retrievability, replaying the card with the given weights (default: FSRS-6 defaults).
   - legacy: Togi's pre-TOG-40 rules (level ladder 1, 3, 7, 16, 35, 70 days times ease), turned into a
             probability with the same power curve shape, R = 0.9 at the end of the interval. The old rules
             never produced probabilities, so this is the fairest reading of them, not a fitted model.
   Metrics: log loss, RMSE, and RMSE(bins) (srs-benchmark style: 20 equal-width bins of predicted recall,
   weighted by count). Lower is better for all three. */
'use strict';
const F = require('../public/vendor/ts-fsrs.umd.js');
const DAY = 864e5;
const INT = [0, 1, 3, 7, 16, 35, 70];
const EASE = { min: 0.5, max: 1.6, fail: 0.15, step: 0.08 };
const dayOf = t => Math.floor(t / DAY);

// Per card: the first direct answer of each day, from the first mastery on.
function sequences(rows) {
  const by = new Map();
  for (const r of rows || []) {
    if (!r || r.kind !== 0 || ![1, 2, 3, 4].includes(r.rating)) continue;
    if (!by.has(r.card)) by.set(r.card, []);
    by.get(r.card).push(r);
  }
  const out = [];
  for (const [card, list] of by) {
    list.sort((a, b) => a.t - b.t);
    const start = list.findIndex(r => r.state === 0 && r.applied === 1);
    if (start < 0) continue;
    const seq = [];
    let lastDay = null;
    for (const r of list.slice(start)) {
      const d = dayOf(r.t);
      if (d === lastDay) continue;
      lastDay = d;
      seq.push(r);
    }
    if (seq.length >= 2) out.push({ card, seq });
  }
  return out;
}

function fsrsPredictions(seqs, w) {
  const params = F.generatorParameters({ w: w || undefined, enable_fuzz: false, enable_short_term: false, maximum_interval: 36500 });
  const f = F.fsrs(params);
  const preds = [];
  for (const { seq } of seqs) {
    let card = f.next(F.createEmptyCard(new Date(seq[0].t)), new Date(seq[0].t), seq[0].rating).card;
    for (const r of seq.slice(1)) {
      preds.push({ p: f.retrievability(card, new Date(r.t), false), y: r.rating > 1 ? 1 : 0 });
      card = f.next(card, new Date(r.t), r.rating).card;
    }
  }
  return preds;
}

const powerRecall = (t, S) => Math.pow(1 + (19 / 81) * Math.max(0, t) / S, -0.5);

function legacyPredictions(seqs) {
  const preds = [];
  for (const { seq } of seqs) {
    let lv = 1, ease = 1, lr = seq[0].t;
    for (const r of seq.slice(1)) {
      const S = INT[lv] * ease;
      preds.push({ p: powerRecall((r.t - lr) / DAY, S), y: r.rating > 1 ? 1 : 0 });
      if (r.rating === 1) { lv = Math.max(1, lv - 1); ease = Math.max(EASE.min, ease - EASE.fail); }
      else {
        if (r.rating === 2) ease = Math.max(EASE.min, ease - EASE.step);
        if (r.rating === 4) ease = Math.min(EASE.max, ease + EASE.step);
        lv = Math.min(6, lv + 1);
      }
      lr = r.t;
    }
  }
  return preds;
}

function metrics(preds) {
  const n = preds.length;
  if (!n) return { n: 0, logLoss: null, rmse: null, rmseBins: null };
  let ll = 0, se = 0;
  const bins = Array.from({ length: 20 }, () => ({ n: 0, p: 0, y: 0 }));
  for (const { p, y } of preds) {
    const q = Math.min(1 - 1e-4, Math.max(1e-4, p));
    ll -= y * Math.log(q) + (1 - y) * Math.log(1 - q);
    se += (p - y) ** 2;
    const b = bins[Math.min(19, Math.floor(p * 20))];
    b.n++; b.p += p; b.y += y;
  }
  const binSe = bins.reduce((acc, b) => acc + (b.n ? b.n * (b.p / b.n - b.y / b.n) ** 2 : 0), 0);
  const r = x => Math.round(x * 1e4) / 1e4;
  return { n, logLoss: r(ll / n), rmse: r(Math.sqrt(se / n)), rmseBins: r(Math.sqrt(binSe / n)) };
}

function benchmark(rows, opts) {
  const seqs = sequences(rows);
  const out = { cards: seqs.length, fsrs: metrics(fsrsPredictions(seqs)), legacy: metrics(legacyPredictions(seqs)) };
  if (opts && Array.isArray(opts.w)) out.fsrsFitted = metrics(fsrsPredictions(seqs, opts.w));
  return out;
}

// fsrs-rs training items: for each prediction point, the card's reviews up to and including it,
// with whole-day gaps (deltaT 0 for the first).
function fsrsRsItems(rows) {
  const items = [];
  for (const { seq } of sequences(rows)) {
    const reviews = seq.map((r, i) => ({ rating: r.rating, deltaT: i ? dayOf(r.t) - dayOf(seq[i - 1].t) : 0 }));
    for (let k = 2; k <= reviews.length; k++) items.push(reviews.slice(0, k));
  }
  return items;
}

module.exports = { sequences, fsrsPredictions, legacyPredictions, metrics, benchmark, fsrsRsItems, powerRecall };
