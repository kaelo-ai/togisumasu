// TOG-31: friends could not sign up. Live had registration closed, and its only sender is
// Resend's test address, which never reaches anyone but the account owner, so a required
// verification link could never arrive. Sign-up must work without that email.
'use strict';
const tmpDir = require('./tmpdir.js');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-signup-');
process.env.QUESTION_SEED_PER_SKILL = '1';
process.env.RESEND_API_KEY = 're_test_not_real';
process.env.EMAIL_FROM = 'Togisumasu <onboarding@resend.dev>';
delete process.env.REQUIRE_EMAIL_VERIFICATION;
const email = require('../email.js');
const outgoing = [];
email.setRetryDelays([1]);
email.setFetch(async (url, init) => { outgoing.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({ id: 'stub' }), text: async () => '' }; });
const { server } = require('../server.js');

let base;
function client() {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
    let json = null; try { json = await r.json(); } catch (err) { json = null; }
    return { status: r.status, json };
  };
}
const results = [];
const t = async (name, fn) => { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

server.listen(0, async () => {
  base = `http://127.0.0.1:${server.address().port}`;
  await t('with only the Resend test sender, sign-up signs you in at once', async () => {
    const c = client();
    const cfg = await c('GET', '/api/auth/config');
    assert.equal(cfg.json.registration, true);
    assert.equal(cfg.json.verifyEmail, false);
    const r = await c('POST', '/api/auth/register', { email: 'friend@example.com', name: 'Friend', password: 'long-enough' });
    assert.equal(r.status, 201);
    assert.equal(r.json.needsVerification, false);
    assert.equal(r.json.user.email, 'friend@example.com');
    const me = await c('GET', '/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.json.user.email, 'friend@example.com');
    await sleep(20);
    assert.equal(outgoing.length, 0, 'no email that could never arrive is sent');
  });
  await t('they can sign out and back in without a verification link', async () => {
    const c = client();
    assert.equal((await c('POST', '/api/auth/login', { email: 'friend@example.com', password: 'long-enough' })).status, 200);
  });
  await t('capitals, spaces, dots and plus addresses work and match on sign-in', async () => {
    const c = client();
    const r = await c('POST', '/api/auth/register', { email: '  Thabo.M+togi@Gmail.COM ', name: ' Thabo ', password: 'eightchr' });
    assert.equal(r.status, 201);
    assert.equal(r.json.user.email, 'thabo.m+togi@gmail.com');
    assert.equal((await client()('POST', '/api/auth/login', { email: 'THABO.M+togi@gmail.com ', password: 'eightchr' })).status, 200);
    assert.equal((await client()('POST', '/api/auth/register', { email: 'thabo.m+togi@gmail.com', name: 'T', password: 'eightchr' })).status, 409);
  });
  await t('password limits give the right message', async () => {
    const c = client();
    const short = await c('POST', '/api/auth/register', { email: 'a@example.com', name: 'A', password: 'short' });
    assert.equal(short.status, 400); assert.match(short.json.error, /at least 8/);
    const long = await c('POST', '/api/auth/register', { email: 'b@example.com', name: 'B', password: 'x'.repeat(201) });
    assert.equal(long.status, 400); assert.match(long.json.error, /at most 200/);
    assert.equal((await c('POST', '/api/auth/register', { email: 'c@example.com', name: 'C', password: 'x'.repeat(200) })).status, 201);
  });
  await t('with a real sending domain, verification is still required', async () => {
    process.env.EMAIL_FROM = 'Togisumasu <hello@sumasu.xyz>';
    try {
      const c = client();
      assert.equal((await c('GET', '/api/auth/config')).json.verifyEmail, true);
      const r = await c('POST', '/api/auth/register', { email: 'verify-me@example.com', name: 'V', password: 'long-enough' });
      assert.equal(r.status, 201);
      assert.equal(r.json.needsVerification, true);
      assert.equal(r.json.user, undefined);
      assert.equal((await c('GET', '/api/auth/me')).status, 401);
      await sleep(50);
      assert.ok(outgoing.some(m => m.to && m.to[0] === 'verify-me@example.com'), 'verification email sent');
      const login = await c('POST', '/api/auth/login', { email: 'verify-me@example.com', password: 'long-enough' });
      assert.equal(login.status, 403);
      assert.equal(login.json.needsVerification, true);
    } finally { process.env.EMAIL_FROM = 'Togisumasu <onboarding@resend.dev>'; }
  });
  await t('REQUIRE_EMAIL_VERIFICATION overrides either way', async () => {
    process.env.REQUIRE_EMAIL_VERIFICATION = 'true';
    try {
      const r = await client()('POST', '/api/auth/register', { email: 'forced@example.com', name: 'F', password: 'long-enough' });
      assert.equal(r.json.needsVerification, true);
    } finally { delete process.env.REQUIRE_EMAIL_VERIFICATION; }
  });
  const failed = results.filter(row => row[0] === 'FAIL');
  for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
  console.log(`\nsignup: ${results.length - failed.length} passed, ${failed.length} failed`);
  server.close();
  process.exit(failed.length ? 1 : 0);
});
