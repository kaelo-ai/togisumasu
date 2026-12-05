// AI tutor tests against a fake OpenAI-compatible provider: node test/ai.test.js
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const ai = require('../ai.js');
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();

const seen = [];
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    seen.push({ url: req.url, headers: req.headers, body: JSON.parse(b) });
    res.writeHead(200, { 'content-type': 'application/json' });
    if (String(req.url).endsWith('/v1/messages')) res.end(JSON.stringify({ content: [{ type: 'text', text: 'anthropic reply' }] }));
    else res.end(JSON.stringify({ choices: [{ message: { content: 'You flipped the sign.\n\n1. Move $3$ across: $x=5-3$' } }] }));
  });
});
const results = [];
async function t(name, fn) { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

fake.listen(0, async () => {
  const fakeUrl = `http://127.0.0.1:${fake.address().port}`;

  await t('config: off when no provider', async () => assert.equal(ai.loadConfig({}).enabled, false));
  await t('config: deepseek needs a key', async () => assert.match(ai.loadConfig({ LLM_PROVIDER: 'deepseek' }).reason, /LLM_API_KEY/));
  await t('config: deepseek has a default model', async () => {
    const c = ai.loadConfig({ LLM_PROVIDER: 'deepseek', LLM_API_KEY: 'sk-x' });
    assert.equal(c.enabled, true); assert.equal(c.model, 'deepseek-flash'); assert.equal(c.baseUrl, 'https://api.deepseek.com');
  });
  await t('config: openai needs a model', async () => assert.match(ai.loadConfig({ LLM_PROVIDER: 'openai', LLM_API_KEY: 'sk-x' }).reason, /LLM_MODEL/));
  await t('config: unknown provider rejected', async () => assert.match(ai.loadConfig({ LLM_PROVIDER: 'nope' }).reason, /Unknown/));
  await t('anthropic request format', async () => {
    const c = ai.loadConfig({ LLM_PROVIDER: 'anthropic', LLM_API_KEY: 'ak-1', LLM_BASE_URL: fakeUrl });
    assert.equal(await ai.complete(c, 'sys', 'hi'), 'anthropic reply');
    const r = seen.at(-1); assert.equal(r.headers['x-api-key'], 'ak-1'); assert.equal(r.body.system, 'sys');
  });
  await t('config: deepseek default stays OpenAI-format', async () => {
    const c = ai.loadConfig({ LLM_PROVIDER: 'deepseek', LLM_API_KEY: 'sk-x' });
    assert.equal(c.kind, 'openai');
    assert.equal(c.baseUrl, 'https://api.deepseek.com');
  });
  await t('config: deepseek Anthropic base switches request format', async () => {
    const c = ai.loadConfig({
      LLM_PROVIDER: 'deepseek', LLM_API_KEY: 'sk-x',
      LLM_BASE_URL: 'https://api.deepseek.com/anthropic',
    });
    assert.equal(c.enabled, true);
    assert.equal(c.kind, 'anthropic');
    assert.equal(c.baseUrl, 'https://api.deepseek.com/anthropic');
    assert.equal(c.model, 'deepseek-flash');
  });
  await t('config: trailing slash on Anthropic base still switches', async () => {
    const c = ai.loadConfig({
      LLM_PROVIDER: 'deepseek', LLM_API_KEY: 'sk-x',
      LLM_BASE_URL: 'https://api.deepseek.com/anthropic/',
    });
    assert.equal(c.kind, 'anthropic');
    assert.equal(c.baseUrl, 'https://api.deepseek.com/anthropic');
  });
  await t('deepseek Anthropic base posts to /v1/messages, not /chat/completions', async () => {
    const c = ai.loadConfig({
      LLM_PROVIDER: 'deepseek', LLM_API_KEY: 'sk-ds', LLM_BASE_URL: fakeUrl + '/anthropic',
    });
    assert.equal(c.kind, 'anthropic');
    assert.equal(await ai.complete(c, 'sys', 'hi'), 'anthropic reply');
    const r = seen.at(-1);
    assert.equal(r.url, '/anthropic/v1/messages');
    assert.equal(r.headers['x-api-key'], 'sk-ds');
    assert.equal(r.body.system, 'sys');
    assert.deepEqual(r.body.thinking, { type: 'disabled' });
    assert.ok(!seen.some(s => s.url === '/anthropic/chat/completions'));
  });

  // Full server with an OpenAI-compatible provider
  Object.assign(process.env, { DATA_DIR: tmpDir('togisumasu-ai-'), LLM_PROVIDER: 'custom', LLM_BASE_URL: fakeUrl, LLM_API_KEY: 'sk-secret-123', LLM_MODEL: 'fake-model', LLM_DAILY_LIMIT: '2' });
  const { server } = require('../server.js');
  server.listen(0, async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    let cookie = '';
    const call = async (m, u, body) => { const r = await fetch(base + u, { method: m, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; return { status: r.status, json: await r.json().catch(() => null), raw: r }; };
    const Q = { topic: 'Linear equations', prompt: 'Solve $x+3=5$', answer: 'x=2', given: '<code>8</code>', steps: ['Subtract 3'] };

    await t('config reports ai:true', async () => assert.equal((await call('GET', '/api/auth/config')).json.ai, true));
    await t('explain needs sign-in', async () => assert.equal((await call('POST', '/api/ai/explain', Q)).status, 401));
    const reg = await registerVerified(call, { email: 'k@example.com', name: 'K', password: 'password123' }, sent);
    if (reg.status !== 200) throw new Error('register/verify failed: ' + reg.status);
    await t('explain returns text and remaining', async () => {
      const r = await call('POST', '/api/ai/explain', Q);
      assert.equal(r.status, 200); assert.match(r.json.text, /flipped the sign/); assert.equal(r.json.remaining, 1);
    });
    await t('provider got key, model and the student answer', async () => {
      const r = seen.at(-1); assert.equal(r.url, '/chat/completions'); assert.equal(r.headers.authorization, 'Bearer sk-secret-123');
      assert.equal(r.body.model, 'fake-model'); assert.match(r.body.messages[1].content, /Student's answer: 8/);
    });
    await t('key never reaches the browser', async () => {
      const r = await call('GET', '/api/auth/config'); assert.ok(!JSON.stringify(r.json).includes('sk-secret'));
      const html = await (await fetch(base + '/')).text(); assert.ok(!html.includes('sk-secret'));
    });
    await t('bad request rejected', async () => assert.equal((await call('POST', '/api/ai/explain', { prompt: '' })).status, 400));
    await call('POST', '/api/ai/explain', Q);
    await t('daily limit enforced', async () => assert.equal((await call('POST', '/api/ai/explain', Q)).status, 429));

    // A second learner, with saved progress, asks about a CAPS topic: the server adds context.
    cookie = '';
    const reg2 = await registerVerified(call, { email: 'thandi.secret@example.com', name: 'Thandi Zulu', password: 'password123' }, sent);
    if (reg2.status !== 200) throw new Error('register/verify 2 failed: ' + reg2.status);
    await call('PUT', '/api/progress', { data: { skills: { 'quad-factor': { lv: 0, a: 3, rec: [0, 1, 0] }, factoring: { lv: 1, rec: [1, 1, 1] }, 'poly-mult': { lv: 1 }, 'exp-int': { lv: 1 } } } });
    await t('explain adds course, topic, learner and prerequisite context', async () => {
      const r = await call('POST', '/api/ai/explain', { ...Q, topic: '<span class="tag">Practice</span>', topicId: 'quad-factor', courseId: 'gr12-caps', prompt: 'Solve $x^2-5x+6=0$', answer: '$x=2$ or $x=3$', given: 'x=-2' });
      assert.equal(r.status, 200);
      const sent2 = seen.at(-1).body.messages;
      assert.match(sent2[0].content, /memo/);
      const u = sent2[1].content;
      assert.match(u, /CAPS Grade 12, NSC exam style, Paper 1/);
      assert.match(u, /Topic: /); assert.match(u, /Earlier topics this builds on/);
      assert.match(u, /\[mastered\]/);
      assert.match(u, /2 of the last 3 answers wrong/);
      const prereqLines = u.split('\n').filter(l => l.startsWith('- '));
      assert.ok(prereqLines.length >= 1 && prereqLines.length <= 3, 'at most 3 prerequisites');
      assert.ok(!/thandi|zulu|example\.com/i.test(u), 'no personal details reach the provider');
      assert.ok(!/Practice/.test(u));
      assert.match(u, /Common errors examiners report for this skill/);
      assert.ok(u.split('Common errors')[1].split('\n\n')[0].split('\n- ').length - 1 <= 3, 'at most 3 examiner errors');
    });
    await t('explain with a bogus topic id still answers', async () => {
      const r = await call('POST', '/api/ai/explain', { ...Q, topicId: '../../etc', courseId: 'nope' });
      assert.equal(r.status, 200);
      assert.match(seen.at(-1).body.messages[1].content, /^Topic: Linear equations/);
    });

    for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
    const failed = results.filter(r => r[0] === 'FAIL').length;
    console.log(`\n${results.length - failed}/${results.length} passed`);
    server.close(); fake.close(); process.exit(failed ? 1 : 0);
  });
});
