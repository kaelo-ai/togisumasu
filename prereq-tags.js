// Past-paper parts tagged with the Key ideas below the course they rely on (TOG-53, D3).
// The tags are built offline by scripts/tag-prereqs.js and reviewed by hand; this module
// only reads them. A node with no tag of its own takes the tags of its sub-parts.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, 'data', 'nsc', 'taxonomy', 'prereq-tags.json');
let cache = null;
function tags() {
  if (!cache) {
    try { cache = JSON.parse(fs.readFileSync(FILE, 'utf8')).tags || {}; }
    catch (err) { cache = {}; }
  }
  return cache;
}
function gapsForNode(id) {
  const all = tags();
  if (!id) return [];
  if (all[id]) return all[id].slice();
  const out = new Set();
  const prefix = id + '.';
  for (const [key, list] of Object.entries(all)) if (key.startsWith(prefix)) list.forEach(n => out.add(n));
  return [...out].sort();
}
module.exports = { gapsForNode, tags, FILE };
