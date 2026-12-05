// Runs the full test suite and fails if it leaves temporary folders behind in
// os.tmpdir(). Every test file must create its DATA_DIR through test/tmpdir.js.
//   npm run test:tmp-check
'use strict';
const fs = require('node:fs'), os = require('node:os'), { spawnSync } = require('node:child_process');
const PREFIX = /^(togisumasu-|togi-|memos-)/;
const list = () => new Set(fs.readdirSync(os.tmpdir()).filter(n => PREFIX.test(n)));
const before = list();
const r = spawnSync('npm', ['test'], { stdio: 'inherit', cwd: require('node:path').join(__dirname, '..') });
const left = [...list()].filter(n => !before.has(n));
console.log(`\ntest:tmp-check: npm test exited ${r.status}; ${left.length} new temp folder(s) left behind${left.length ? ': ' + left.slice(0, 10).join(', ') : ''}`);
process.exit(r.status || (left.length ? 1 : 0));
