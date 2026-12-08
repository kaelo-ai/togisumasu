/* Exam-style step: optional scaffolded exam questions per topic.
   Each step: pick the next statement, then its reason (3 choices each), with a hint.
   Help fades with passes on the topic: Guided (hints open) -> Prompted (hints on request)
   -> On your own (final answer first, working after). Results go in progress.xs[topic]. */
(function (root) {
  'use strict';
  const LEVELS = [
    { key: 'guided', name: 'Guided', note: 'Every step is laid out with a hint.' },
    { key: 'prompted', name: 'Prompted', note: 'Steps are laid out. Hints only if you ask.' },
    { key: 'own', name: 'On your own', note: 'Answer it like the exam, then check every step.' },
  ];
  const PASS_RATE = 2 / 3;
  const HIST_MAX = 40;

  function topicState(progress, topic) {
    const xs = (progress && progress.xs) || {};
    const s = xs[topic] || {};
    return { a: s.a || 0, p: s.p || 0, last: s.last || 0, h: Array.isArray(s.h) ? s.h : [] };
  }
  function levelOf(progress, topic) { return Math.min(LEVELS.length - 1, topicState(progress, topic).p); }
  function withResult(progress, topic, entry) {
    const s = topicState(progress, topic);
    const h = [...s.h, entry].slice(-HIST_MAX);
    const next = { a: s.a + 1, p: s.p + (entry.ok ? 1 : 0), last: entry.t, h };
    return { ...progress, xs: { ...((progress && progress.xs) || {}), [topic]: next } };
  }
  function passedIds(progress, topic) { return new Set(topicState(progress, topic).h.filter(e => e.ok).map(e => e.id)); }
  function scoreOf(picks) {
    const made = (picks || []).filter(p => p != null);
    const n = made.length, r = made.filter(p => p === true || (p && p.ok === true)).length;
    return { r, n, rate: n ? r / n : 1 };
  }
  function passed(score, finalOk) {
    return (finalOk === null || finalOk === undefined ? true : !!finalOk) && score.rate >= PASS_RATE;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LEVELS, PASS_RATE, topicState, levelOf, withResult, passedIds, scoreOf, passed };
    return;
  }

  let C = null; // ctx from index.html
  let S = null; // current screen state
  const $ = (sel, el) => (el || document).querySelector(sel);
  const h = s => C.esc(s == null ? '' : s);
  const md = s => h(s); // $...$ stays for MathJax

  function sourceLine(src, item) {
    if (!src) return '';
    if (src.kind === 'nsc-memo') return `<span class="xs-src">Real exam question: ${h(src.ref)}. Steps follow the memo.</span>`;
    return `<span class="xs-src">Togisumasu original${src.modelledOn ? ` <span class="xs-src-m" title="${h(src.modelledOn)}">ⓘ</span>` : ''}</span>`;
  }
  function levelPill(lvl) { return `<span class="xs-lvl xs-lvl-${LEVELS[lvl].key}">${LEVELS[lvl].name}</span>`; }

  async function mount(host, topic, ctx) {
    C = ctx;
    S = { host, topic, items: [] };
    host.innerHTML = '<p class="gnote">Loading exam-style questions…</p>';
    try {
      const r = await C.api('GET', '/api/exam-style?topic=' + encodeURIComponent(topic));
      S.items = r.items || [];
    } catch (e) { host.innerHTML = `<p class="err">${h(e.message)}</p>`; return; }
    drawList();
  }

  function drawList() {
    const { host, topic, items } = S;
    const prog = C.progress(), st = topicState(prog, topic), lvl = levelOf(prog, topic), done = passedIds(prog, topic);
    const next = items.find(i => !done.has(i.id)) || items[0];
    const rows = items.map(i => `<li class="xs-row${done.has(i.id) ? ' is-done' : ''}">
        <button class="xs-open" type="button" data-xs-open="${h(i.id)}">
          <span class="xs-row-t">${h(i.title)}</span>
          <span class="xs-row-m">${i.steps} steps, ${i.marks} mark${i.marks === 1 ? '' : 's'}, ${i.kind === 'paper' ? 'past paper' : 'original'}</span>
          <span class="xs-row-s" aria-label="${done.has(i.id) ? 'Passed' : 'Not passed yet'}">${done.has(i.id) ? '✓' : ''}</span>
        </button></li>`).join('');
    host.innerHTML = `<section class="xst panel">
      <div class="xs-head"><div>
        <h2>Bridge to real exam questions</h2>
        <p class="gnote">Exam questions mix ideas on one diagram and want a reason for every line. These questions build that up step by step. They don't affect your quizzes.</p></div>
        <div class="xs-meter" aria-label="Level on this topic: ${h(LEVELS[lvl].name)}. Passed ${st.p} of ${items.length}.">${LEVELS.map((L, i) => `<span class="xs-tick${i <= lvl ? ' on' : ''}" title="${h(L.name)}">${h(L.name)}</span>`).join('')}<span class="xs-meter-k tnum">Passed ${st.p} of ${items.length}</span></div></div>
      <p class="xs-now">Now: ${levelPill(lvl)} <span class="gnote">${h(LEVELS[lvl].note)}${lvl < 2 ? ` Pass ${lvl === 0 ? 'one question' : 'one more'} to move on.` : ''}</span></p>
      ${items.length ? `<div class="row"><button class="btn primary" type="button" data-xs-open="${h(next.id)}">${st.a ? 'Next question' : 'Start'}</button><span class="gnote">${st.p} passed · ${st.a} tried</span></div>
      <ol class="xs-list">${rows}</ol>` : '<p class="gnote">No exam-style questions for this topic yet.</p>'}
    </section>`;
    host.querySelectorAll('[data-xs-open]').forEach(b => b.onclick = () => openItem(b.dataset.xsOpen));
  }

  async function openItem(id) {
    const { host, topic } = S;
    host.innerHTML = '<p class="gnote">Loading…</p>';
    let item;
    try { item = (await C.api('GET', `/api/exam-style/item?id=${encodeURIComponent(id)}&topic=${encodeURIComponent(topic)}`)).item; }
    catch (e) { host.innerHTML = `<p class="err">${h(e.message)}</p>`; return; }
    const lvl = levelOf(C.progress(), topic);
    S.cur = { item, lvl, step: 0, phase: 'statement', picks: [], finalOk: null, given: '', checked: false, startedAt: Date.now() };
    drawItem();
  }

  function stepHTML(step, i, cur) {
    const lvl = cur.lvl, active = i === cur.step, past = i < cur.step;
    const sPick = cur.picks[i * 2], rPick = cur.picks[i * 2 + 1];
    const choiceRow = (kind, block, picked, open) => block.options.map((o, k) => {
      const chosen = picked && picked.k === k, right = k === block.answer;
      const cls = picked ? (right ? ' ok' : chosen ? ' no' : '') : '';
      return `<button class="opt xs-opt${cls}" type="button" ${picked || !open ? 'disabled' : ''} data-xs-pick="${kind}:${i}:${k}"><span class="k">${'ABC'[k]}</span><span>${md(o)}</span></button>`;
    }).join('');
    if (past) {
      const st = step.statement.options[step.statement.answer], rs = step.reason.options[step.reason.answer];
      return `<li class="xs-step is-past"><span class="xs-sn">${i + 1}</span><div><div class="xs-line">${md(st)}</div><div class="xs-why">${md(rs)}</div></div></li>`;
    }
    if (!active) return `<li class="xs-step is-later"><span class="xs-sn">${i + 1}</span><div class="gnote">…</div></li>`;
    const hint = step.hint ? (lvl === 0
      ? `<p class="xs-hint"><b>Hint</b> ${md(step.hint)}</p>`
      : `<details class="xs-hint"><summary>Hint</summary>${md(step.hint)}</details>`) : '';
    const showReason = cur.phase === 'reason' || rPick;
    return `<li class="xs-step is-active"><span class="xs-sn">${i + 1}</span><div>
      <p class="xs-q">${i === 0 ? 'What is the first line?' : 'What comes next?'}</p>
      <div class="opts xs-opts">${choiceRow('s', step.statement, sPick, cur.phase === 'statement')}</div>
      ${showReason ? `<p class="xs-q">Why? Give the reason you would write.</p><div class="opts xs-opts">${choiceRow('r', step.reason, rPick, cur.phase === 'reason')}</div>` : ''}
      ${hint}</div></li>`;
  }

  function finalHTML(cur) {
    const f = cur.item.final;
    if (!f) return '';
    const ready = cur.lvl === 2 || cur.step >= cur.item.steps.length;
    if (!ready) return '';
    const res = cur.checked ? `<p class="xs-res ${cur.finalOk ? 'ok' : 'no'}">${cur.finalOk ? 'Correct.' : 'Not quite.'}${cur.answer ? ` Answer: ${/\\/.test(cur.answer) ? '\\(' + h(cur.answer) + '\\)' : h(cur.answer)}` : ''}</p>` : '';
    return `<div class="xs-final"><label class="l" for="xsIn">${cur.lvl === 2 ? 'Your answer' : 'Now write the final answer'}</label>
      <div class="row"><input class="mathin" id="xsIn" autocomplete="off" spellcheck="false" placeholder="${h(f.hint || '')}" value="${h(cur.given)}" ${cur.checked ? 'disabled' : ''}>
      <button class="btn primary" type="button" id="xsCheck" ${cur.checked ? 'disabled' : ''}>Check</button></div>${res}</div>`;
  }

  function workingHTML(item) {
    return `<details class="xs-working" open><summary>Full working</summary><table class="srt"><thead><tr><th scope="col">Statement</th><th scope="col">Reason</th></tr></thead><tbody>${item.steps.map(st => `<tr><td>${md(st.statement.options[st.statement.answer])}</td><td>${md(st.reason.options[st.reason.answer])}</td></tr>`).join('')}</tbody></table></details>`;
  }

  function drawItem() {
    const { host } = S, cur = S.cur, item = cur.item;
    const bare = cur.lvl === 2;
    const stepsDone = cur.step >= item.steps.length;
    // In "on your own", an item with no typed answer (a proof) is done as reasons only.
    const stepsShown = !bare || !item.final;
    const finished = (stepsShown ? stepsDone : true) && (item.final ? cur.checked : true);
    const prompt = item.prompt || `<p>${md(item.promptText)}</p>`;
    host.innerHTML = `<section class="xst panel xs-item">
      <div class="xs-bar"><button class="btn ghost sm" type="button" data-xs-back>← All exam-style questions</button>${levelPill(cur.lvl)}</div>
      <h2>${h(item.title)}</h2><p class="gnote">${sourceLine(item.source, item)} · ${item.marks} mark${item.marks === 1 ? '' : 's'}</p>
      <div class="xs-body"><div class="xs-prompt washi-paper">${item.figure ? `<div class="xs-fig">${item.figure}</div>` : ''}<div class="prompt">${prompt}</div></div>
      <div class="xs-work">${bare && item.final && !cur.checked ? `<p class="gnote">${h(LEVELS[2].note)}</p>` : ''}
        ${stepsShown && !(bare && item.final) ? `<ol class="xs-steps">${item.steps.map((st, i) => stepHTML(st, i, cur)).join('')}</ol>` : ''}
        ${finalHTML(cur)}
        ${bare && item.final && cur.checked ? workingHTML(item) : ''}
        ${finished ? summaryHTML() : ''}</div></div></section>`;
    bindItem();
    C.typeset(host);
  }

  function summaryHTML() {
    const cur = S.cur, sc = scoreOf(cur.picks);
    const ok = passed(sc, cur.item.final ? cur.finalOk : null);
    if (!cur.saved) {
      cur.saved = true;
      cur.ok = ok;
      const entry = { t: Date.now(), id: cur.item.id, lvl: cur.lvl, ok, r: sc.r, n: sc.n, f: cur.item.final ? !!cur.finalOk : null, ms: Date.now() - cur.startedAt };
      C.save(withResult(C.progress(), S.topic, entry));
    }
    const lvlNow = levelOf(C.progress(), S.topic);
    const moved = lvlNow > cur.lvl ? `<p class="xs-up">Next time: ${levelPill(lvlNow)} ${h(LEVELS[lvlNow].note)}</p>` : '';
    return `<div class="xs-sum ${ok ? 'ok' : 'no'}"><b>${ok ? 'Passed' : 'Not passed yet'}</b>
      <span class="gnote">${sc.n ? `${sc.r} of ${sc.n} picks right first time` : ''}${cur.item.final ? `${sc.n ? ' · ' : ''}final answer ${cur.finalOk ? 'right' : 'wrong'}` : ''}. Passing needs ${Math.round(PASS_RATE * 100)}% of picks right${cur.item.final ? ' and the final answer' : ''}.</span>
      ${moved}<div class="row"><button class="btn primary" type="button" data-xs-next>Next question</button><button class="btn" type="button" data-xs-back>All questions</button></div></div>`;
  }

  function bindItem() {
    const { host } = S, cur = S.cur;
    host.querySelectorAll('[data-xs-back]').forEach(b => b.onclick = () => drawList());
    host.querySelectorAll('[data-xs-next]').forEach(b => b.onclick = () => {
      const done = passedIds(C.progress(), S.topic);
      const idx = S.items.findIndex(i => i.id === cur.item.id);
      const after = [...S.items.slice(idx + 1), ...S.items.slice(0, idx + 1)];
      const next = after.find(i => !done.has(i.id) && i.id !== cur.item.id) || after[0];
      openItem(next.id);
    });
    host.querySelectorAll('[data-xs-pick]').forEach(b => b.onclick = () => {
      const [kind, i, k] = b.dataset.xsPick.split(':');
      const step = cur.item.steps[+i], block = kind === 's' ? step.statement : step.reason;
      const slot = +i * 2 + (kind === 's' ? 0 : 1);
      if (cur.picks[slot]) return;
      cur.picks[slot] = { k: +k, ok: +k === block.answer };
      cur.picks.length = Math.max(cur.picks.length, slot + 1);
      if (kind === 's') cur.phase = 'reason';
      else { cur.step++; cur.phase = 'statement'; }
      drawItem();
    });
    const check = $('#xsCheck', host);
    if (check) {
      const input = $('#xsIn', host);
      const go = async () => {
        const given = input.value.trim();
        if (!given) { input.focus(); return; }
        check.disabled = true;
        try {
          const r = await C.api('POST', '/api/exam-style/check', { id: cur.item.id, answer: given });
          cur.given = given; cur.checked = true; cur.finalOk = !!r.ok; cur.answer = r.answer || null;
        } catch (e) { check.disabled = false; return; }
        drawItem();
      };
      check.onclick = go;
      input.onkeydown = e => { if (e.key === 'Enter') go(); };
    }
  }

  root.ExamStyle = { mount, LEVELS, topicState, levelOf, passedIds };
})(typeof window !== 'undefined' ? window : globalThis);
