// Worked examples (TOG-33): one layout everywhere (recap, warm-up, problem,
// diagram, steps, why), no "Answer:" block repeating the steps, proofs as
// Statement | Reason, and no geometry proof that only restates its goal.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const CapsGen = require('../public/caps-gen.js');
const KpLessons = require('../public/kp-lessons.js');
const W = require('../public/worked-example.js');

const results = [];
function t(name, fn) { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } }
const ANSWER_BLOCK = /<b>Answer:<\/b>/;
const hasSteps = html => /<table class="srt"|<ol class="steps"/.test(html);
const ans = q => q.type === 'mc' ? q.options.find(o => o.ok).tex : q.type === 'fields' ? q.fields.map(f => `$${f.label}=${f.ansTex != null ? f.ansTex : f.ans}$`).join(', ') : `$${q.ansTex}$`;
const EUC = Object.keys(CapsGen.GENERATORS).filter(id => /^euc-/.test(id));
const sample = (id, kp, n, fn) => { for (let i = 0; i < n; i++) fn(CapsGen.GENERATORS[id](kp)); };
const kps = id => CapsGen.BRANCHED[id] || 1;
const lessonExamples = () => Object.entries(KpLessons.LESSONS).flatMap(([id, list]) => list.flatMap((L, kp) => L.steps.flatMap(S => S.examples.map(e => ({ id, kp, e })))));

t('a worked example never shows an Answer block next to its steps (every generator, every lesson)', () => {
  let n = 0;
  for (const id of Object.keys(CapsGen.GENERATORS)) for (let kp = 0; kp < kps(id); kp++) sample(id, kp, 3, q => {
    const html = W.card(q, { proof: /^euc-/.test(id) && W.proofShaped(q.steps), ansDisplay: ans });
    if (!hasSteps(html)) return;
    n++;
    assert.ok(!ANSWER_BLOCK.test(html), `${id} kp${kp} shows an Answer block and steps`);
  });
  for (const { id, e } of lessonExamples()) {
    const html = W.lessonBlock(e, 0, 1, {});
    assert.ok(hasSteps(html) && !ANSWER_BLOCK.test(html), `${id}: ${e.q}`);
    n++;
  }
  assert.ok(n > 300, `rendered ${n}`);
});

t('the page uses the shared renderer, so the old Answer block cannot come back in index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const fn = name => { const i = html.indexOf(`function ${name}(`); return html.slice(i, html.indexOf('\n', i)); };
  for (const name of ['exampleCard', 'wexHTML']) {
    assert.match(fn(name), /WorkedExample\./, name);
    assert.ok(!/Answer:/.test(fn(name)), name + ' has its own Answer block');
  }
  assert.match(html, /<script src="\/worked-example.js"><\/script>/);
  assert.match(html, /@media \(max-width:560px\)\{\.srt thead\{display:none\}/, 'Statement | Reason stacks on a phone');
});

t('a card shows the value asked for once: in the steps, or in one closing "So" line', () => {
  assert.ok(W.showsAnswer('$\\hat C=180^\\circ-48^\\circ-77^\\circ=55^\\circ$', '$\\hat C=55^\\circ$'));
  assert.ok(!W.showsAnswer('$\\dfrac{AE}{EC}=\\dfrac{3}{6}$', '$EC=4$'));
  const q = { type: 'num', prompt: 'Find $x$.', steps: ['$2x=8$.'], ansTex: 'x=4' };
  assert.match(W.card(q, {}), /<p class="wexso"><b>So<\/b> \$x=4\$<\/p>/);
  assert.ok(!/wexso/.test(W.card({ ...q, steps: ['$2x=8$, so $x=4$.'] }, {})));
});

t('steps split into statement and reason; brackets inside maths stay in the statement', () => {
  assert.deepEqual(W.splitStep('$DE\\parallel BC$ (converse prop theorem).'), ['$DE\\parallel BC$', 'converse prop theorem']);
  assert.deepEqual(W.splitStep('$x=2(3)$.'), ['$x=2(3)$', '']);
  assert.deepEqual(W.splitStep('$\\hat C=(180-110)\\div 2$ (sum of ∠s in △).'), ['$\\hat C=(180-110)\\div 2$', 'sum of ∠s in △']);
});

function converseCard() {
  let q; do q = CapsGen.GENERATORS['euc-proportion'](1); while (q.type !== 'geom');
  return { q, html: W.card(q, { part: 'Part 2 of 2: The converse of the proportional-intercepts theorem' }) };
}

t('the converse card: recap, warm-up, problem with its goal, diagram, Statement | Reason steps, why it works, in that order', () => {
  const { html } = converseCard();
  const at = re => { const m = html.search(re); assert.ok(m >= 0, String(re)); return m; };
  const order = [/class="wexrecap"/, /class="wexwarm"/, /class="prompt wexq">[^<]*Prove that/, /<figure class="qfig">/, /<table class="srt"/, /class="wexwhy"/].map(at);
  assert.deepEqual(order, order.slice().sort((a, b) => a - b), 'order');
  assert.match(html, /The theorem[\s\S]*Its converse/);
  assert.match(html, /\$AD=3\$, \$DB=6\$, \$AE=2\$ and \$EC=4\$[\s\S]*\\dfrac12/);
  assert.ok(!/Add each statement/.test(html), 'practice instruction dropped');
});

t('the converse diagram does not draw the conclusion: DE is dashed, unmarked, with the four lengths labelled', () => {
  for (let i = 0; i < 40; i++) {
    const { q } = converseCard();
    const fig = q.prompt.match(/<figure[\s\S]*?<\/figure>/)[0];
    assert.ok(!/figcaption/.test(fig), 'no caption');
    assert.match(fig, /stroke-dasharray/, 'DE dashed');
    assert.ok(!/<polyline/.test(fig), 'no parallel arrows');
    for (const k of ['AD', 'DB', 'AE', 'EC']) assert.match(q.prompt, new RegExp(`\\$${k}=(\\d+)\\$`), k);
  }
});

// A proof is circular when every line before the last is "given" and the last
// line just names a theorem for a bare claim, with no working shown.
function circular(rows) {
  if (rows.length < 2) return false;
  const [last] = rows.slice(-1), before = rows.slice(0, -1);
  return before.every(([, r]) => /^given/.test(r)) && !/\d/.test(last[0]);
}

t('no geometry proof only restates its goal (generated proofs and lesson proofs)', () => {
  const bad = [];
  for (const id of EUC) for (let kp = 0; kp < kps(id); kp++) sample(id, kp, 200, q => {
    if (q.type !== 'geom') return;
    if (circular(q.steps.map(W.splitStep))) bad.push(`${id} kp${kp}: ${q.prompt.replace(/<figure[\s\S]*?<\/figure>/, '').slice(0, 80)}`);
  });
  for (const { id, e } of lessonExamples()) if (circular(e.rows)) bad.push(`${id}: ${e.q}`);
  assert.deepEqual([...new Set(bad)], []);
  assert.ok(circular([['$D$ on $AB$', 'given'], ['$AD/DB=AE/EC$', 'given'], ['$DE\\parallel BC$', 'converse of proportional intercepts']]), 'the old card is caught');
});

t('geometry figures never carry a caption that states a relation', () => {
  for (const id of EUC) for (let kp = 0; kp < kps(id); kp++) sample(id, kp, 60, q => {
    assert.ok(!/<figcaption>[^<]*(\\parallel|∥|\\equiv|=)/.test(q.prompt), id);
  });
  assert.equal(W.dropClaimCaption('<figure class="qfig"><svg></svg><figcaption>$DE\\parallel BC$</figcaption></figure>'), '<figure class="qfig"><svg></svg></figure>');
});

t('the similar-triangle proof asks for the length the ratio really gives', () => {
  sample('euc-similar-riders', 1, 200, q => {
    const m = +q.prompt.match(/\\dfrac\{1\}\{(\d)\}/)[1], bc = +q.prompt.match(/\$BC=(\d+)\$/)[1], de = +q.prompt.match(/Prove that \$DE=(\d+)\$/)[1];
    assert.equal(de * m, bc, q.prompt);
  });
});

t('the proportion topics retire their old cached items', () => {
  const questions = require('../questions.js');
  assert.equal(questions.GEN_REVISIONS['euc-proportion'], 'prop-v3');
  assert.equal(questions.GEN_REVISIONS['euc-similar-riders'], 'simrid-v3');
  sample('euc-proportion', 1, 20, q => assert.equal(q.genRev, 'prop-v3'));
  sample('euc-similar-riders', 0, 20, q => assert.equal(q.genRev, 'simrid-v3'));
});

for (const r of results) console.log(r[0] === 'ok' ? '  ok  ' + r[1] : '  FAIL  ' + r[1] + ' — ' + r[2]);
const failed = results.filter(r => r[0] === 'FAIL');
console.log(`\n${results.length - failed.length}/${results.length} worked-example checks passed`);
if (failed.length) process.exit(1);
