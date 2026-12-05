// Exam coverage (TOG-41): which knowledge points teach each past-paper part.
// A learner should never meet an exam question unlike anything they practised, so
// quizzes and the exam-style step ask this module what a part covers and whether it
// is held back. Checked parts carry a skill type from data/nsc/taxonomy/exam-coverage.json.
// Only checked AND covered parts are served; unchecked, partial and missing parts are held.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const nsc = require('./nsc.js');

const FILE = path.join(__dirname, 'data', 'nsc', 'taxonomy', 'exam-coverage.json');
const SERVED = new Set(['covered']);

let DATA = null;
function data() {
  if (!DATA) DATA = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  return DATA;
}

// The audited skill type of a part, or null when it is not audited yet.
function typeOf(leafId) {
  const d = data();
  const typeId = d.leaves[String(leafId)];
  if (!typeId) return null;
  const type = d.types[typeId];
  if (!type) throw new Error(`exam-coverage: ${leafId} points at unknown type ${typeId}`);
  return { id: typeId, ...type };
}

// Topics whose knowledge points teach this part, most important first.
function coversFor(db, leafId) {
  const type = typeOf(leafId);
  if (type) return type.covers.slice();
  return nsc.topicsForNode(db, leafId);
}

function statusOf(leafId) {
  const type = typeOf(leafId);
  return type ? type.status : 'unchecked';
}

// Held back: not checked against the memo yet, or no knowledge point teaches its type fully.
function isHeld(leafId) {
  return !SERVED.has(statusOf(leafId));
}

// Every practice leaf's primary covering topic, in one query: exam-style picks a part
// for a topic only when that topic is the one that teaches it.
function primaryIndex(db) {
  const rows = db.prepare(`
    SELECT n.id, s.bank_code FROM nsc_practice_leaves n
    LEFT JOIN nsc_node_skills s ON s.node_id = n.id
    ORDER BY n.id, s.position`).all();
  const codes = new Map();
  for (const row of rows) {
    if (!codes.has(row.id)) codes.set(row.id, []);
    if (row.bank_code) codes.get(row.id).push(row.bank_code);
  }
  const out = new Map();
  for (const [id, list] of codes) {
    const type = typeOf(id);
    const covers = type ? type.covers : nsc.topicsForCodes(db, list);
    out.set(id, { primary: covers[0] || null, covers, held: isHeld(id) });
  }
  return out;
}

module.exports = { FILE, data, typeOf, coversFor, statusOf, isHeld, primaryIndex, SERVED };
