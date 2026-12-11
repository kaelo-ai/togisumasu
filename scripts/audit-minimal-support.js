// Writes docs/research/minimal-support-report.md (TOG-54). `--check` fails if it is stale or if the
// graph has a hard error (a cycle or a dangling id). Seeds a throwaway database; touches nothing else.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'togi-audit-'));
process.env.QUESTION_SEED_PER_SKILL = '1';
process.env.RESEND_API_KEY = '';
const { db } = require('../server.js');
const MS = require('../minimal-support.js');
const OUT = path.join(__dirname, '..', 'docs', 'research', 'minimal-support-report.md');
const r = MS.audit(MS.inputsFromDb(db));
const text = MS.report(r) + '\n';
let code = 0;
if (r.hard.length) { console.error(`${r.hard.length} hard error(s):`); for (const h of r.hard) console.error(' -', h.kind, h.what); code = 1; }
if (process.argv.includes('--check')) {
  const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (have !== text) { console.error('minimal-support-report.md is out of date: run npm run audit:graph'); code = 1; } else console.log('minimal-support-report.md is up to date');
} else { fs.writeFileSync(OUT, text); console.log('wrote docs/research/minimal-support-report.md'); }
console.log(`cycles ${r.cycles.length}, hard ${r.hard.length}, warnings ${r.warn.length}, redundant ${r.redundant.length}, orphans ${r.orphans.length}`);
try { db.close(); } catch {}
fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
process.exit(code);
