#!/usr/bin/env node
/* ===== fsrs-migrate-check: dry-run the TOG-40 FSRS migration on a progress document =====
   Offline and read-only. Reads one progress document (the JSON in progress.data) from a file or stdin,
   migrates it in memory, and prints only counts and the largest due-date change. It never prints topic
   ids, names or any account data, and writes nothing.

     node scripts/fsrs-migrate-check.js progress.json
     <read-only export of one progress row> | node scripts/fsrs-migrate-check.js
*/
'use strict';
const fs = require('node:fs');
const M = require('../public/mastery.js');

function check(doc) {
  const before = doc && doc.data && doc.data.skills ? doc.data : doc;
  const after = M.migrateProgress(before);
  const ids = Object.keys(before.skills || {});
  const masteredOf = p => ids.filter(id => (p.skills[id].lv || 0) > 0 && !p.skills[id].fix).sort();
  let maxDueShiftMs = 0, cards = 0, missingCards = 0;
  for (const id of ids) {
    const a = before.skills[id] || {}, b = after.skills[id] || {};
    maxDueShiftMs = Math.max(maxDueShiftMs, Math.abs((b.due || 0) - (a.due || 0)));
    if ((a.lv || 0) > 0) { if (b.fs && b.fs.s > 0) cards++; else missingCards++; }
  }
  const same = JSON.stringify(masteredOf(before)) === JSON.stringify(masteredOf(after));
  const rest = Object.keys(before).filter(k => k !== 'skills' && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  return { skills: ids.length, mastered: masteredOf(before).length, masteredUnchanged: same, cardsCreated: cards, missingCards, maxDueShiftMs, otherFieldsChanged: rest, idempotent: JSON.stringify(M.migrateProgress(after)) === JSON.stringify(after) };
}

if (require.main === module) {
  const src = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : fs.readFileSync(0, 'utf8');
  const out = check(JSON.parse(src));
  console.log(JSON.stringify(out));
  process.exit(out.masteredUnchanged && out.maxDueShiftMs === 0 && !out.missingCards && out.idempotent ? 0 : 1);
}
module.exports = { check };
