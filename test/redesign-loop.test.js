// TOG-45: the UI redesign ported onto main. Guards the practice loop and the landing.
// Source-level checks (no browser needed): the Continue button is not hidden after answering,
// Check is only disabled for empty text inputs, and the server-rendered landing keeps the
// problem of the day and works without JavaScript for sign-in.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const tmpDir = require('./tmpdir.js');
process.env.DATA_DIR = tmpDir('togisumasu-redesign-');
process.env.RESEND_API_KEY = '';
process.env.REQUIRE_EMAIL_VERIFICATION = 'false';
delete process.env.TRUST_PROXY;

const ROOT = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
const landing = fs.readFileSync(path.join(ROOT, 'public/landing-page.js'), 'utf8');
const results = [];
const t = (name, fn) => { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };

t('the answered card does not hide its actions row, so Continue (#qNext) stays visible', () => {
  const rules = index.match(/\.qcard\.done[^{]*\{[^}]*display:\s*none[^}]*\}/g) || [];
  assert.ok(rules.length >= 1, 'expected the .qcard.done hiding rule');
  for (const r of rules) assert.ok(!/\.qcard\.done \.actions\b/.test(r), 'rule hides .actions: ' + r);
});

t('Check is only disabled while a text input is empty (MC and geometry keep their own messages)', () => {
  const m = /const syncCheck=\(\)=>\{([^}]*)\}/.exec(index);
  assert.ok(m, 'syncCheck not found');
  assert.ok(/!inputs\(\)\.length\)return/.test(m[1]), 'syncCheck must return early when there are no .mathin inputs');
  assert.ok(index.includes("showErr('Pick one of the choices first.')"));
  assert.ok(index.includes("showErr('Add at least one statement and reason.')"));
  assert.ok(index.includes('Type an answer to check it.'), 'a disabled Check explains why');
});

t('the landing keeps the problem of the day and its "Try today’s problem" link', () => {
  assert.ok(landing.includes('id="potd"') && landing.includes('id="potdHost"'));
  assert.ok(landing.includes('href="#potd"'));
  assert.ok(index.includes('<script src="/potd.js"></script>'));
  assert.ok(/mountPotd\(\)/.test(index));
});

t('sign-in and create-account controls on the landing are links, so they work without JavaScript', () => {
  assert.ok(/<a class="lbtn" href="#register" data-auth="register">/.test(landing));
  assert.ok(/<a class="lbtn-text" href="#login" data-auth="login">/.test(landing));
  assert.ok(/#\(login\|register\)/.test(index), 'the app opens the form for #login and #register');
});

t('punctuation after inline maths is glued to it', () => {
  assert.ok(index.includes('function gluePunctuation('));
  assert.ok(/\.mjglue\{white-space:nowrap\}/.test(index));
});

t('the map view toggle is available on phones and the map opens fitted', () => {
  assert.ok(!/homeMode==='graph'&&window\.innerWidth>620/.test(index));
  assert.ok(!/wide\?`<div class="seg" role="tablist" aria-label="Course map view"/.test(index));
  assert.ok(/if\(G\.zoom==null\)G\.zoom=fitZoom\(\)/.test(index));
});

const { server } = require('../server.js');
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const get = async (p, cookie) => { const r = await fetch(base + p, { headers: cookie ? { cookie } : {} }); return { status: r.status, text: await r.text(), headers: r.headers }; };
  await t('the server renders the landing, with the problem-of-the-day slot, for a signed-out visitor', async () => {
    const r = await get('/');
    assert.equal(r.status, 200);
    assert.ok(r.text.includes('<body data-view="landing">'));
    assert.ok(r.text.includes('id="potdHost"'));
    assert.ok(!r.text.includes('<div class="boot">Loading…</div>'));
    assert.ok(r.text.includes('$(x+2)(x-3)$'), 'maths with $ survives the injection');
  });
  await t('a signed-in visitor does not get the landing on the first paint', async () => {
    const email = 'redesign-' + Date.now() + '@example.test';
    const reg = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, name: 'Redesign', password: 'review-pass-123456' }) });
    const cookie = (reg.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(cookie.startsWith('sid='), 'registered and signed in (verification off)');
    const r = await get('/', cookie);
    assert.ok(r.text.includes('<div class="boot">Loading…</div>'));
    assert.ok(!r.text.includes('<body data-view="landing">'));
  });
  await t('path traversal is still refused', async () => {
    const r = await get('/%2e%2e%2fserver.js');
    assert.equal(r.status, 403);
  });
  server.close();
  for (const [s, name, msg] of results) console.log('  ' + s + '  ' + name + (msg ? ' — ' + msg : ''));
  const failed = results.filter(r => r[0] === 'FAIL').length;
  console.log(`redesign-loop: ${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
