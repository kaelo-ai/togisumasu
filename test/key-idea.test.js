// The key-idea intro is its own session page, before Part 1 or the first
// practice question, for every new topic that has one.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const results = [];
function t(name, fn) {
  try { fn(); results.push(['ok', name]); }
  catch (err) { results.push(['FAIL', name, err.message]); }
}

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const step = html.slice(html.indexOf('async function sessionStep'), html.indexOf('finally{sessBusy=false}'));
const pick = html.slice(html.indexOf('function nextItem'), html.indexOf('const KIND='));
const css = html.slice(html.indexOf('.keyidea{'), html.indexOf('.sbar{'));

t('a new topic opens on a key-idea page of its own, with a Continue button', () => {
  assert.match(step, /id="keyIdeaPage"/);
  assert.match(step, /id="keyIdeaContinue"/);
  assert.match(step, /<h1>The key idea<\/h1>/);
  assert.match(step, /class="eyebrow">New topic/);
  assert.match(step, /const needsKeyIdea=it\.first&&\(it\.kind==='example'\|\|it\.kind==='new'\)/);
  assert.match(step, /if\(needsKeyIdea\)\{qPromise\.catch\(\(\)=>\{\}\);renderKeyIdea\(qPromise\);return\}/);
  assert.match(step, /keyIdeaHTML\(\)/);
  assert.match(step, /window\.GeoAnim\?GeoAnim\.keyIdeaFigure\(s\):''/);
  assert.doesNotMatch(step, /noteBox\('New topic: the key idea'\)/);
});

t('Continue shows Part 1 or the first question without consuming another session item', () => {
  const go = step.slice(step.indexOf('const goContent='), step.indexOf('const renderKeyIdea='));
  assert.match(go, /if\(it\.kind==='example'\)renderExample\(q\);else renderQuestion\(q\)/);
  assert.doesNotMatch(go, /sessionStep\(/);
  assert.doesNotMatch(go, /nextItem\(/);
  assert.doesNotMatch(go, /sess\.n\+\+/);
  assert.match(step, /#keyIdeaContinue'\);if\(btn\)btn\.onclick=\(\)=>\{goContent\(qPromise\)\}/);
  // The example and the first question no longer share a page with the intro.
  assert.match(step, /\$\('#sq'\)\.innerHTML=L\?kpLessonHTML/);
  assert.doesNotMatch(step, /noteBox\([^)]*\)\}\$\{L\?kpLessonHTML/);
  const question = step.slice(step.indexOf('const renderQuestion='), step.indexOf('const goContent='));
  assert.doesNotMatch(question, /it\.kind==='new'&&it\.first\?noteBox/);
});

t('Previous on Part 1 returns to the intro, and the session counter stays honest', () => {
  assert.match(html, /function canGoKeyIdea\(\)\{return !!\(sess&&sess\.keyIdeaReturn&&!sess\.onKeyIdea&&qReviewI<0\)\}/);
  assert.match(html, /function goPrevQuestion\(\)\{if\(canGoKeyIdea\(\)\)\{sess\.keyIdeaReturn\(\);window\.scrollTo\(0,0\);return\}/);
  assert.match(html, /canGoPrev\(qHist,qReviewI,liveQuestionAnswered\(\)\)\|\|canGoKeyIdea\(\)/);
  assert.match(step, /sess\.keyIdeaReturn=\(\)=>renderKeyIdea\(qPromise\)/);
  assert.match(step, /SessionPlan\.counter\(sess\)/);
  assert.doesNotMatch(step.slice(step.indexOf('const goContent='), step.indexOf('const needsKeyIdea=')), /sess\.n\+\+/);
  // The counter still uses answered items, not the extra intro page.
  const plan = fs.readFileSync(path.join(__dirname, '..', 'public', 'session-plan.js'), 'utf8');
  assert.match(plan, /const counter = sess => `\$\{Math\.min\(sess\.n \+ 1, sess\.max\)\} \/ \$\{sess\.max\}`/);
});

t('the intro is only for the first encounter; later parts and repairs stay as they were', () => {
  assert.match(pick, /kind:'example',first:sess\.curN===1&&st\(sess\.cur\)\.a===0/);
  assert.match(pick, /kind:'new',first:sess\.curN===1&&st\(sess\.cur\)\.a===0/);
  assert.match(step, /it\.kind==='repair'&&it\.first\?noteBox\('Repair: a quick refresher'/);
});

t('the intro page has a comfortable mobile layout', () => {
  assert.match(css, /\.keyidea\{/);
  assert.match(css, /@media \(max-width:640px\)\{/);
  assert.match(css, /\.keyidea-act \.btn\{[^}]*width:100%[^}]*min-height:46px/);
});

const failed = results.filter(row => row[0] === 'FAIL');
for (const row of results) console.log(row[0] === 'ok' ? '  ok  ' + row[1] : '  FAIL  ' + row[1] + ' — ' + row[2]);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) process.exit(1);
