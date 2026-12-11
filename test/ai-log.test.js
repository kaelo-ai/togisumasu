// "Explain my mistake" admin log: node test/ai-log.test.js (fake provider, throwaway data directory)
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();
const aiLog = require('../ai-log.js');

const KEY = 'sk-log-secret-987654';
let mode = 'ok';
const seen = [];
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    seen.push(JSON.parse(b));
    if (mode === 'fail') {
      res.writeHead(500, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: { message: `upstream exploded for key ${KEY} (Bearer ${KEY})` } }));
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { content: 'You dropped the $x$.\n\n1. Take out $x$: $x(x-4)=0$' } }], usage: { prompt_tokens: 321, completion_tokens: 45 } }));
  });
});
const results = [];
async function t(name, fn) { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

fake.listen(0, async () => {
  Object.assign(process.env, {
    DATA_DIR: tmpDir('togisumasu-ailog-'), ADMIN_EMAIL: 'root@example.com',
    LLM_PROVIDER: 'custom', LLM_BASE_URL: `http://127.0.0.1:${fake.address().port}`, LLM_API_KEY: KEY, LLM_MODEL: 'fake-model', LLM_DAILY_LIMIT: '100',
  });
  const { server, db } = require('../server.js');
  server.listen(0, async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    const client = () => {
      let cookie = '';
      return async (m, u, body) => {
        const r = await fetch(base + u, { method: m, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
        const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
        const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch {}
        return { status: r.status, json, text, headers: r.headers };
      };
    };
    const anon = client(), root = client(), ana = client(), ben = client();
    await registerVerified(root, { email: 'root@example.com', name: 'Root', password: 'root-pass-123' }, sent);
    const anaId = (await registerVerified(ana, { email: 'ana@example.com', name: 'Ana Dlamini', password: 'ana-pass-123' }, sent)).json.user.id;
    await registerVerified(ben, { email: 'ben@example.com', name: 'Ben', password: 'ben-pass-123' }, sent);

    const Q = { topic: 'Practice', topicId: 'quad-factor', courseId: 'gr12-caps', questionId: 7, prompt: 'Solve for $x$: <b>$x^2-4x=0$</b>', answer: '$x=0$ or $x=4$', given: '<code>x=2 or x=-2</code>', steps: ['Factorise: $x(x-4)=0$'] };

    await t('a successful explain is logged with the question, answers, reply, context, model, tokens and latency', async () => {
      const r = await ana('POST', '/api/ai/explain', Q);
      assert.equal(r.status, 200);
      const row = db.prepare('SELECT * FROM ai_explanations ORDER BY id DESC LIMIT 1').get();
      assert.equal(row.user_id, anaId); assert.equal(row.status, 'ok'); assert.equal(row.explain_used, 1);
      assert.equal(row.course_id, 'gr12-caps'); assert.equal(row.topic_id, 'quad-factor'); assert.ok(row.unit_id, 'unit derived from the course');
      assert.equal(row.question_id, 7);
      assert.equal(row.question_text, 'Solve for $x$: $x^2-4x=0$', 'HTML stripped');
      assert.equal(row.student_answer, 'x=2 or x=-2'); assert.equal(row.correct_answer, '$x=0$ or $x=4$'); assert.equal(row.gave_up, 0);
      assert.equal(row.response_text, r.json.text);
      assert.equal(row.context_text, seen.at(-1).messages[1].content, 'context is exactly the user message sent');
      assert.equal(row.prompt_version, 'tutor-v3-checked'); assert.match(row.prompt_hash, /^[0-9a-f]{12}$/);
      assert.equal(row.model, 'fake-model'); assert.equal(row.provider, 'custom');
      assert.equal(row.input_tokens, 321); assert.equal(row.output_tokens, 45);
      assert.ok(row.latency_ms >= 0);
    });
    await t('a gave-up explain records gave_up', async () => {
      await ana('POST', '/api/ai/explain', { ...Q, given: '' });
      assert.equal(db.prepare('SELECT gave_up FROM ai_explanations ORDER BY id DESC LIMIT 1').get().gave_up, 1);
    });
    await t('a provider error is logged as status error, with the key redacted', async () => {
      mode = 'fail';
      const r = await ana('POST', '/api/ai/explain', { ...Q, topicId: 'quad-formula' });
      mode = 'ok';
      assert.equal(r.status, 502);
      const row = db.prepare('SELECT * FROM ai_explanations ORDER BY id DESC LIMIT 1').get();
      assert.equal(row.status, 'error'); assert.equal(row.response_text, ''); assert.match(row.error, /500/);
      assert.ok(!row.error.includes(KEY), 'key redacted');
    });
    await t('no column of the log ever holds the provider key', async () => {
      const all = JSON.stringify(db.prepare('SELECT * FROM ai_explanations').all());
      assert.ok(!all.includes(KEY) && !all.includes('log-secret'));
    });
    await t('a logging failure does not break explain', async () => {
      const orig = aiLog.record;
      aiLog.record = () => { throw new Error('disk full'); };
      const before = db.prepare('SELECT COUNT(*) AS n FROM ai_explanations').get().n;
      const r = await ana('POST', '/api/ai/explain', Q);
      aiLog.record = orig;
      assert.equal(r.status, 200); assert.match(r.json.text, /dropped/);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_explanations').get().n, before);
    });
    await ben('POST', '/api/ai/explain', { ...Q, topicId: 'factoring', given: 'x-4' });
    for (let i = 0; i < 4; i++) await ana('POST', '/api/ai/offer', { courseId: 'gr12-caps', topicId: 'quad-factor' });
    await ben('POST', '/api/ai/offer', { courseId: 'gr12-caps', topicId: 'radicals' });

    await t('offers need sign-in and are counted per day and topic', async () => {
      assert.equal((await anon('POST', '/api/ai/offer', { topicId: 'quad-factor' })).status, 401);
      const n = db.prepare("SELECT SUM(offers) AS n FROM ai_explain_offers WHERE topic_id = 'quad-factor'").get().n;
      assert.equal(n, 4);
    });

    const adminUrls = ['/api/admin/ai-explanations', '/api/admin/ai-explanations/summary', '/api/admin/ai-explanations/export?format=csv', '/api/admin/ai-explanations/1'];
    await t('admin guard: anonymous gets 401, a learner gets 403 on every log route', async () => {
      for (const u of adminUrls) {
        assert.equal((await anon('GET', u)).status, 401, u);
        assert.equal((await ana('GET', u)).status, 403, u);
      }
      assert.equal((await ana('PATCH', '/api/admin/ai-explanations/1', { rating: 'helpful' })).status, 403);
    });
    await t('list: newest first, learner and topic names, response preview, no full context', async () => {
      const r = await root('GET', '/api/admin/ai-explanations');
      assert.equal(r.status, 200); assert.equal(r.json.total, 4);
      const x = r.json.items[0];
      assert.equal(x.user.name, 'Ben'); assert.ok(x.topicName); assert.ok('responsePreview' in x); assert.ok(!('context' in x));
      assert.ok(r.json.facets.topics.some(t => t.id === 'quad-factor')); assert.deepEqual(r.json.facets.versions, ['tutor-v3-checked']);
    });
    await t('filters: topic, status, learner, prompt version, unit, dates; pagination', async () => {
      const q = async s => (await root('GET', '/api/admin/ai-explanations?' + s)).json;
      assert.equal((await q('topic=quad-factor')).total, 2);
      assert.equal((await q('status=error')).total, 1);
      assert.equal((await q('user=ana')).total, 3);
      assert.equal((await q('user=' + anaId)).total, 3);
      assert.equal((await q('version=tutor-v3-checked')).total, 4);
      assert.equal((await q('version=nope')).total, 0);
      const unit = db.prepare("SELECT unit_id FROM ai_explanations WHERE topic_id = 'quad-factor' LIMIT 1").get().unit_id;
      assert.ok((await q('unit=' + unit)).total >= 2);
      const today = aiLog.sastDay(Date.now());
      assert.equal((await q(`from=${today}&to=${today}`)).total, 4);
      assert.equal((await q('to=2020-01-01')).total, 0);
      const p1 = await q('limit=3&offset=0'), p2 = await q('limit=3&offset=3');
      assert.equal(p1.items.length, 3); assert.equal(p2.items.length, 1);
      assert.ok(!p1.items.some(a => p2.items.some(b => a.id === b.id)));
    });
    await t('detail has the full response and the context sent', async () => {
      const id = db.prepare("SELECT id FROM ai_explanations WHERE status = 'ok' AND user_id = ? ORDER BY id LIMIT 1").get(anaId).id;
      const r = await root('GET', '/api/admin/ai-explanations/' + id);
      assert.equal(r.status, 200); assert.match(r.json.item.response, /x\(x-4\)=0/); assert.match(r.json.item.context, /Student's answer: x=2 or x=-2/);
      assert.equal((await root('GET', '/api/admin/ai-explanations/99999')).status, 404);
    });
    await t('rating: helpful/wrong/unsure with a note is stored and audited; bad rating refused; clearing works', async () => {
      const id = db.prepare("SELECT id FROM ai_explanations WHERE status = 'ok' ORDER BY id LIMIT 1").get().id;
      const r = await root('PATCH', '/api/admin/ai-explanations/' + id, { rating: 'helpful', note: 'diagnosis matches' });
      assert.equal(r.status, 200); assert.equal(r.json.item.rating, 'helpful'); assert.equal(r.json.item.ratingNote, 'diagnosis matches');
      assert.equal((await root('GET', '/api/admin/ai-explanations?rating=helpful')).json.total, 1);
      assert.equal((await root('GET', '/api/admin/ai-explanations?rating=none')).json.total, 3);
      assert.equal((await root('PATCH', '/api/admin/ai-explanations/' + id, { rating: 'great' })).status, 400);
      assert.ok(db.prepare("SELECT 1 FROM admin_audit WHERE action = 'ai.rate' AND target_id = ?").get(String(id)));
      const c = await root('PATCH', '/api/admin/ai-explanations/' + id, { rating: null });
      assert.equal(c.json.item.rating, null);
      await root('PATCH', '/api/admin/ai-explanations/' + id, { rating: 'helpful' });
    });
    await t('summary per topic: explains, error rate, offers and used rate', async () => {
      const r = await root('GET', '/api/admin/ai-explanations/summary');
      assert.equal(r.status, 200);
      const qf = r.json.items.find(x => x.topicId === 'quad-factor');
      assert.equal(qf.explains, 2); assert.equal(qf.errors, 0); assert.equal(qf.offered, 4); assert.equal(qf.usedRate, 0.5); assert.equal(qf.ratings.helpful, 1);
      const qfm = r.json.items.find(x => x.topicId === 'quad-formula');
      assert.equal(qfm.errorRate, 1); assert.equal(qfm.offered, 0); assert.equal(qfm.usedRate, null);
      const rad = r.json.items.find(x => x.topicId === 'radicals');
      assert.equal(rad.explains, 0); assert.equal(rad.offered, 1); assert.equal(rad.usedRate, 0);
      assert.equal(r.json.totals.explains, 4); assert.equal(r.json.totals.offered, 5);
      assert.equal((await root('GET', '/api/admin/ai-explanations/summary?user=ben')).json.totals.offered, 1);
    });
    await t('export: CSV with a header and one row per explanation, JSON with full rows; filters apply', async () => {
      const c = await root('GET', '/api/admin/ai-explanations/export?format=csv');
      assert.equal(c.status, 200); assert.match(c.headers.get('content-type'), /text\/csv/); assert.match(c.headers.get('content-disposition'), /ai-explanations-.*\.csv/);
      const lines = c.text.trim().split('\r\n');
      assert.match(lines[0], /^id,createdAt,learnerId,courseId/);
      assert.ok(c.text.includes('"You dropped the $x$.'), 'multi-line reply is quoted');
      const j = await root('GET', '/api/admin/ai-explanations/export?format=json&status=error');
      assert.equal(j.json.count, 1); assert.equal(j.json.items[0].status, 'error'); assert.ok('context' in j.json.items[0]);
      assert.ok(!c.text.includes(KEY) && !j.text.includes(KEY));
    });
    await t('exports leave out names and emails by default (learner ID only), and include them on request', async () => {
      const c = await root('GET', '/api/admin/ai-explanations/export?format=csv');
      assert.ok(!/Ana Dlamini|ana@example\.com|Ben|ben@example\.com/.test(c.text), 'no names or emails in the default CSV');
      assert.ok(!/learnerName|learnerEmail/.test(c.text.split('\r\n')[0]));
      assert.ok(c.text.split('\r\n').slice(1).some(l => l.split(',')[2] === String(anaId)), 'learner ID present');
      const j = await root('GET', '/api/admin/ai-explanations/export?format=json');
      assert.equal(j.json.identities, false);
      assert.ok(!/Ana Dlamini|ana@example\.com|ben@example\.com/.test(j.text));
      assert.ok(j.json.items.every(x => Number.isInteger(x.learnerId) && !('user' in x) && !('learnerName' in x) && !('learnerEmail' in x)));
      const ci = await root('GET', '/api/admin/ai-explanations/export?format=csv&identities=1');
      assert.match(ci.text.split('\r\n')[0], /^id,createdAt,learnerId,learnerName,learnerEmail,courseId/);
      assert.ok(ci.text.includes('Ana Dlamini') && ci.text.includes('ana@example.com'));
      const ji = await root('GET', '/api/admin/ai-explanations/export?format=json&identities=1');
      assert.equal(ji.json.identities, true); assert.ok(ji.json.items.some(x => x.learnerEmail === 'ana@example.com'));
      const a = db.prepare("SELECT detail FROM admin_audit WHERE action = 'ai.export' ORDER BY id DESC LIMIT 2").all().map(r => JSON.parse(r.detail).identities);
      assert.deepEqual(a, [true, true]);
      assert.equal(JSON.parse(db.prepare("SELECT detail FROM admin_audit WHERE action = 'ai.export' ORDER BY id DESC LIMIT 1 OFFSET 2").get().detail).identities, false);
    });
    await t('csv keeps spreadsheet formulas inert and escapes quotes', async () => {
      const out = aiLog.csv([{ id: 1, createdAt: 0, learnerId: 2, learnerName: '=HYPERLINK("x")', question: 'a "b", c' }], { identities: true });
      assert.ok(out.includes(`"'=HYPERLINK(""x"")"`)); assert.ok(out.includes('"a ""b"", c"'));
    });
    await t('redact removes the configured key and key-like tokens', async () => {
      assert.equal(aiLog.redact(`bad ${KEY} and sk-abcdef123456`, [KEY]), 'bad [redacted] and [redacted]');
    });
    await t('deleting a learner deletes their log rows and offers', async () => {
      const tmp = client();
      const id = (await registerVerified(tmp, { email: 'tmp@example.com', name: 'Tmp', password: 'tmp-pass-123' }, sent)).json.user.id;
      await tmp('POST', '/api/ai/explain', Q); await tmp('POST', '/api/ai/offer', { topicId: 'quad-factor' });
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_explanations WHERE user_id = ?').get(id).n, 0);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_explain_offers WHERE user_id = ?').get(id).n, 0);
    });

    for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
    const failed = results.filter(r => r[0] === 'FAIL').length;
    console.log(`\n${failed ? results.length - failed : results.length}/${results.length} passed`);
    server.close(); fake.close(); process.exit(failed ? 1 : 0);
  });
});
