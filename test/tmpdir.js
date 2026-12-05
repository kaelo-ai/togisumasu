// A temporary directory for one test file, removed when the process exits
// (normal end, process.exit, or a failed assertion that exits non-zero).
// Without this every npm test run left ~25 folders (several MB each) behind.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const made = [];
process.on('exit', () => { for (const d of made) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} } });
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => process.exit(130));
module.exports = function tmpDir(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(d);
  return d;
};
