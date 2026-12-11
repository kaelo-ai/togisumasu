// The tutor must not defend a reference answer that contradicts the printed equation: node test/explain-guard.test.js
// The LLM is a local fake; nothing leaves this machine.
'use strict';
const tmpDir = require('./tmpdir.js');
const http = require('node:http'), assert = require('node:assert/strict');
const core = require('../public/core.js');
const ai = require('../ai.js');
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();

const seen = [];
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    seen.push({ url: req.url, body: JSON.parse(b) });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { content: 'Mock explanation.' } }] }));
  });
});
const results = [];
async function t(name, fn) { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }

// The shapes the browser really sends: prompt HTML-ish with $$..$$, answer = ansTex, given = the raw input.
const PROMPT = 'Solve: $$3x^{2} - 17x + 17=3$$';
const WRONG_REF = 'x=\\frac{5}{3},\\;x=4';
const RIGHT_REF = 'x=\\frac{14}{3},\\;x=1';

// Pure guard
for (const [name, p, a, g, verdict, gs] of [
  ['bug: wrong memo, student right', PROMPT, WRONG_REF, '14/3, 1', 'reference-wrong', true],
  ['wrong memo, student also wrong', PROMPT, WRONG_REF, '2, 3', 'reference-wrong', false],
  ['wrong memo, no answer given', PROMPT, WRONG_REF, '', 'reference-wrong', false],
  ['right memo, student wrong', PROMPT, RIGHT_REF, '5/3, 4', 'ok'],
  ['right memo, student right', PROMPT, RIGHT_REF, '14/3, 1', 'ok'],
  ['not an equation: unknown', 'Name the triangle', 'scalene', 'isosceles', 'unknown'],
]) {
  results.push((() => { try {
    const r = core.explainGuard({ prompt: p, answer: a, given: g });
    assert.equal(r.verdict, verdict); if (gs !== undefined) assert.equal(r.givenSatisfies, gs);
    return ['ok', 'guard: ' + name];
  } catch (e) { return ['FAIL', 'guard: ' + name, e.message]; } })());
}

results.push((() => { try {
  assert.match(ai.TUTOR_SYSTEM, /original equation/i); assert.match(ai.TUTOR_SYSTEM, /Never state arithmetic/);
  assert.equal(ai.TUTOR_PROMPT_VERSION, 'tutor-v3-checked');
  const good = ai.tutorMessage({ prompt: PROMPT, answer: RIGHT_REF, given: '5/3, 4' });
  assert.match(good, /Checked by the app: the memo answer satisfies the original equation/);
  assert.match(good, /student's answer does not satisfy/);
  assert.ok(!/Checked by the app/.test(ai.tutorMessage({ prompt: 'Name the triangle', answer: 'scalene', given: 'x' })), 'no claim when nothing was computed');
  assert.ok(!/Checked by the app/.test(ai.tutorMessage({ prompt: PROMPT, answer: WRONG_REF, given: '14/3, 1' })), 'never certifies a wrong memo');
  return ['ok', 'tutor prompt: rules and computed check line'];
} catch (e) { return ['FAIL', 'tutor prompt: rules and computed check line', e.message]; } })());

fake.listen(0, async () => {
  Object.assign(process.env, { DATA_DIR: tmpDir('togisumasu-guard-'), LLM_PROVIDER: 'custom', LLM_BASE_URL: `http://127.0.0.1:${fake.address().port}`, LLM_API_KEY: 'sk-test-guard', LLM_MODEL: 'fake-model', LLM_DAILY_LIMIT: '2' });
  const { server, db } = require('../server.js');
  server.listen(0, async () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    let cookie = '';
    const call = async (m, u, body) => { const r = await fetch(base + u, { method: m, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; return { status: r.status, json: await r.json().catch(() => null) }; };
    const reg = await registerVerified(call, { email: 'g@example.com', name: 'G', password: 'password123' }, sent);
    if (reg.status !== 200) throw new Error('register failed: ' + reg.status);

    // A stored bank row with the bug, so we can see it taken out of rotation.
    const id = Number(db.prepare(`INSERT INTO questions (skill_id, unit, type, prompt, prompt_text, steps, data, fingerprint, created_at, source, status, kp)
      VALUES ('quad-factor', 'c0', 'set', ?, ?, '[]', '{}', 'fp-guard', 1, 'generated', 'active', 1)`).run(PROMPT, PROMPT).lastInsertRowid);

    await t('wrong memo + student right: neutral message, flagged, no LLM call, allowance untouched', async () => {
      const before = seen.length;
      const r = await call('POST', '/api/ai/explain', { topic: 'Quadratics', topicId: 'quad-factor', questionId: id, prompt: PROMPT, answer: WRONG_REF, given: '14/3, 1', steps: ['Rearrange: 3x^2-17x+20=0'] });
      assert.equal(r.status, 200); assert.equal(r.json.flagged, true);
      assert.match(r.json.text, /Your answer checks out in the original equation/);
      assert.match(r.json.text, /flagged/); assert.ok(!/mistake/i.test(r.json.text));
      assert.equal(r.json.remaining, 2, 'daily allowance not spent');
      assert.equal(seen.length, before, 'the provider was never called');
    });
    await t('the flagged question leaves the bank and the event is logged', async () => {
      assert.equal(db.prepare('SELECT status FROM questions WHERE id = ?').get(id).status, 'hidden');
      const row = db.prepare("SELECT status, error, response_text FROM ai_explanations ORDER BY id DESC LIMIT 1").get();
      assert.equal(row.error, 'flagged-reference-wrong'); assert.match(row.response_text, /checks out/);
    });
    await t('wrong memo + student also wrong: still no LLM, different wording', async () => {
      const before = seen.length;
      const r = await call('POST', '/api/ai/explain', { prompt: PROMPT, answer: WRONG_REF, given: '2, 3' });
      assert.equal(r.json.flagged, true); assert.match(r.json.text, /may contain an error/); assert.equal(seen.length, before);
    });
    await t('right memo: the tutor is called, the prompt carries the computed check, and the allowance is spent', async () => {
      const r = await call('POST', '/api/ai/explain', { prompt: PROMPT, answer: RIGHT_REF, given: '5/3, 4' });
      assert.equal(r.status, 200); assert.equal(r.json.text, 'Mock explanation.'); assert.ok(!r.json.flagged); assert.equal(r.json.remaining, 1);
      const sys = seen.at(-1).body.messages[0].content, user = seen.at(-1).body.messages[1].content;
      assert.match(sys, /original equation/i);
      assert.match(user, /Checked by the app: the memo answer satisfies the original equation/);
    });

    for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? '— ' + r[2] : '');
    const failed = results.filter(r => r[0] === 'FAIL').length;
    console.log(`\n${results.length - failed}/${results.length} passed`);
    server.close(); fake.close(); process.exit(failed ? 1 : 0);
  });
});
