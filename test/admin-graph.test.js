// TOG-53: the admin engine graph. Admins only; every node (Grade 9-12 and the hidden Key ideas) and
// both link kinds, matching the graph the engine uses; node detail; one learner's overlay.
'use strict';
const tmpDir = require('./tmpdir.js');
const assert = require('node:assert/strict');
process.env.DATA_DIR = tmpDir('togisumasu-admin-graph-');
process.env.ADMIN_EMAIL = 'root@example.com';
process.env.QUESTION_SEED_PER_SKILL = '1';
const { mailbox, registerVerified } = require('./helpers.js');
const sent = mailbox();
const { server, db } = require('../server.js');
const GL = require('../public/graph-links.js');
const F = require('../public/foundations.js');
const Mastery = require('../public/mastery.js');

let base;
function client() {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
    const text = await r.text();
    let json = null; try { json = text ? JSON.parse(text) : null; } catch {}
    return { status: r.status, json, text };
  };
}
const results = [];
async function t(name, fn) { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const jsonArray = raw => { try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

server.listen(0, async () => {
  base = `http://127.0.0.1:${server.address().port}`;
  const anon = client(), root = client(), bob = client();
  let bobId, graph;
  await t('setup: an admin and a learner', async () => {
    assert.equal((await registerVerified(root, { email: 'root@example.com', name: 'Root', password: 'root-pass-123' }, sent)).json.user.role, 'admin');
    const b = await registerVerified(bob, { email: 'bob@example.com', name: 'Bob', password: 'bob-pass-123' }, sent);
    bobId = b.json.user.id;
  });
  await t('signed out gets 401 and a learner gets 403 on every graph route', async () => {
    for (const url of ['/api/admin/graph', '/api/admin/graph/node/g9-pythagoras', `/api/admin/graph/learner?user=${bobId}`]) {
      assert.equal((await anon('GET', url)).status, 401, url);
      const r = await bob('GET', url);
      assert.equal(r.status, 403, url);
      assert.doesNotMatch(r.text, /g9-pythagoras|Pythagoras/, url);
    }
  });
  await t('the page is linked from Admin and draws with local code only', async () => {
    const admin = await anon('GET', '/admin.html');
    assert.match(admin.text, /admin-graph\.html/);
    const page = await anon('GET', '/admin-graph.html');
    assert.equal(page.status, 200);
    const srcs = [...page.text.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(srcs.filter(s => /^https?:/.test(s)), ['https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js'], 'only the app\'s existing MathJax build is remote');
    assert.ok(srcs.includes('/admin-graph.js'));
  });
  await t('the admin graph returns every node, the hidden Key ideas and both link kinds', async () => {
    const r = await root('GET', '/api/admin/graph');
    assert.equal(r.status, 200);
    graph = r.json;
    const rows = db.prepare(`SELECT id, pre FROM topics WHERE status = 'active'`).all();
    assert.deepEqual(graph.nodes.filter(n => !n.skill).map(n => n.id).sort(), rows.map(x => x.id).sort());
    // TOG-54: the exam skills are their own node type.
    assert.equal(graph.nodes.filter(n => n.skill).length, 9);
    assert.deepEqual(graph.nodes.filter(n => n.hidden).map(n => n.id).sort(), [...GL.HIDDEN_IDS].sort());
    const pre = graph.links.filter(l => l.kind === 'pre'), sup = graph.links.filter(l => l.kind === 'support');
    assert.equal(pre.length, rows.reduce((a, x) => a + jsonArray(x.pre).length, 0));
    for (const x of rows) for (const p of jsonArray(x.pre)) assert.ok(pre.some(l => l.from === p && l.to === x.id), `${p} -> ${x.id}`);
    assert.equal(sup.length, GL.SUPPORT.length);
    for (const e of GL.SUPPORT) assert.ok(sup.some(l => l.from === e.to && l.to === e.from && (l.kp == null ? e.kp == null : l.kp === e.kp)), `${e.to} -> ${e.from}`);
    const ids = new Set(graph.nodes.map(n => n.id));
    for (const l of graph.links) assert.ok(ids.has(l.from) && ids.has(l.to));
    assert.ok(graph.nodes.every(n => n.grade), 'a node without a grade');
    assert.deepEqual(graph.counts, { nodes: rows.length, hidden: 31, skills: 9, pre: pre.length, support: sup.length, skill: graph.links.filter(l => l.kind === 'skill').length });
    assert.ok(graph.counts.skill > 100);
    for (const c of graph.courses) assert.deepEqual(c.below.slice().sort(), [...GL.HIDDEN_IDS].sort());
  });
  await t('node detail: links both ways, KPs, banks by pool, and tagged past-paper parts', async () => {
    const md = (await root('GET', '/api/admin/graph/node/midpoint-distance')).json;
    assert.ok(md.kps.length >= 3);
    assert.ok(md.links.preIn.some(l => l.id === 'lines'));
    assert.ok(md.links.supportIn.some(l => l.id === 'g9-pythagoras' && l.kp != null));
    assert.ok(md.node.bank.papers.practice > 0 && md.node.bank.papers.exam > 0);
    assert.ok(md.parts.some(p => p.gaps.includes('g9-pythagoras')));
    const py = (await root('GET', '/api/admin/graph/node/g9-pythagoras')).json;
    assert.equal(py.node.hidden, true);
    assert.deepEqual(py.node.courses, []);
    assert.ok(py.links.supportOut.some(l => l.id === 'euc-chords'));
    assert.ok(py.parts.length > 20 && py.parts.every(p => ['practice', 'exam'].includes(p.pool)));
    assert.equal(py.node.bank.practice, F.BY_ID['g9-pythagoras'].variants.length);
    assert.equal((await root('GET', '/api/admin/graph/node/nope')).status, 404);
  });
  await t('learner overlay: states, gap evidence and the active traced gap', async () => {
    const NOW = Date.now(), DAY = 864e5;
    let p = Mastery.emptyProgress();
    p = Mastery.writeSkill(p, 'euc-revision', { lv: 3, due: NOW + 10 * DAY, last: NOW - 2 * DAY });
    p = Mastery.writeSkill(p, 'euc-chords', { lv: 1, due: NOW + 3 * DAY, last: NOW - DAY });
    const view = { topics: require('../caps.js').TOPICS, courseId: 'gr12-caps' };
    const q = n => ({ key: 'chord-' + n, steps: ['$AM^2=OA^2-OM^2$ (Pythagoras)'] });
    let r = F.noteAnswer(p, { topicId: 'euc-chords', ok: false, q: q(1), mode: 'practice', now: NOW - 2000 }, view);
    r = F.noteAnswer(r.progress, { topicId: 'euc-chords', ok: false, q: q(2), mode: 'practice', now: NOW - 1000 }, view);
    assert.equal(r.fired, 'g9-pythagoras');
    assert.equal((await bob('PUT', '/api/progress', { data: r.progress })).status, 200);
    const o = (await root('GET', `/api/admin/graph/learner?user=${bobId}&course=gr12-caps`)).json;
    assert.equal(o.user.name, 'Bob');
    assert.equal(o.states['euc-revision'].state, 'mastered');
    assert.equal(o.states['g9-pythagoras'].state, 'active');
    assert.ok(['locked', 'open'].includes(o.states['trig-3d'].state));
    assert.deepEqual(o.trace.path, ['euc-chords', 'g9-pythagoras']);
    assert.equal(o.gaps.find(g => g.id === 'g9-pythagoras').score, 4);
    assert.equal((await root('GET', '/api/admin/graph/learner?user=999999')).status, 404);
    const audit = db.prepare(`SELECT action, target_id FROM admin_audit WHERE action = 'graph.learner' ORDER BY id DESC LIMIT 1`).get();
    assert.equal(String(audit.target_id), String(bobId));
  });

  server.close();
  const failed = results.filter(row => row[0] === 'FAIL');
  for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
});
