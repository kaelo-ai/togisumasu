/* Worked-example cards. One layout for every worked example, whether it comes
   from a staged lesson or from a generated question:

     recap (the theorem or definition used) → warm-up with numbers →
     the problem, goal included → the diagram → the steps → why it works.

   The steps are the answer. There is no separate “Answer:” block, because it
   only repeated the steps. If the last step does not already show the value
   asked for, one short “So …” line closes the steps instead.
   Proof steps are laid out as Statement | Reason. Loaded before index.html's
   own script; pure string functions so tests can render cards in Node. */
(function (root) {
  'use strict';
  const FIG_RE = /<figure class="qfig">[\s\S]*?<\/figure>/g;
  // A caption that is itself a geometric claim (“DE ∥ BC”) is dropped: in a
  // proof it can state the very thing to be proved.
  const CLAIM_CAPTION = /<figcaption>([^<]*(?:\\parallel|∥|\\equiv|≡|\\perp|⊥|\|\|\||=)[^<]*)<\/figcaption>/g;

  function splitFigure(html) {
    const s = String(html || '');
    const figs = s.match(FIG_RE) || [];
    return { fig: figs.map(dropClaimCaption).join(''), text: s.replace(FIG_RE, '').trim() };
  }
  function dropClaimCaption(fig) { return String(fig).replace(CLAIM_CAPTION, ''); }

  // "statement (reason)." → [statement, reason]. Brackets inside $…$ are maths.
  function splitStep(step) {
    const s = String(step).trim().replace(/\.$/, '').trim();
    if (!s.endsWith(')')) return [s, ''];
    let depth = 0;
    for (let i = s.length - 1; i >= 0; i--) {
      if (s[i] === ')') depth++;
      else if (s[i] === '(' && --depth === 0) {
        const before = s.slice(0, i).trim();
        const dollars = (s.slice(0, i).match(/(^|[^\\])\$/g) || []).length;
        if (!before || dollars % 2) return [s, ''];
        return [before, s.slice(i + 1, -1).trim()];
      }
    }
    return [s, ''];
  }

  const norm = x => String(x || '').replace(/<[^>]+>/g, '').replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\[,;:! ]|\\quad|\\left|\\right/g, '').replace(/\\[dt]frac/g, '\\frac').replace(/\^\\circ|\^\{\\circ\}/g, '°')
    .replace(/[\s${}]/g, '').toLowerCase();
  // Does the worked text already show each value the answer gives?
  function showsAnswer(stepsText, answer) {
    const body = norm(stepsText);
    const parts = String(answer || '').replace(/\\[,;:! ]/g, '').replace(/\([^()]*\)/g, '').split(/,|;|\band\b|\bso\b/).map(norm).filter(Boolean);
    if (!parts.length) return true;
    return parts.every(p => { const v = p.split('=').pop(); return !v || body.includes(v); });
  }

  function recapHTML(recap) {
    if (!recap || !recap.length) return '';
    return `<div class="wexrecap"><div class="wexk2">Recap</div><div class="wexrg">${recap.map(([t, m]) =>
      `<div class="wexri"><b>${t}</b><p>${m}</p></div>`).join('')}</div></div>`;
  }
  const warmHTML = w => w ? `<div class="wexwarm"><div class="wexk2">Warm-up with numbers</div><div>${w}</div></div>` : '';
  const whyHTML = w => w ? `<aside class="wexwhy"><b>Why it works</b> ${w}</aside>` : '';
  const conclHTML = c => `<p class="wexso"><b>So</b> ${c}</p>`;

  // rows: [[statementHTML, reason], …]; rtip renders a reason (with its gloss).
  // reveal (TOG-51): rows after the first wait behind the lesson's Next button, one row per press.
  function srTable(rows, rtip, reveal) {
    const r = rtip || (x => x);
    return `<div class="srwrap"><table class="srt"><thead><tr><th scope="col">Statement</th><th scope="col">Reason</th></tr></thead><tbody>${rows.map(([a, b], i) =>
      `<tr${reveal && i ? ` class="kblk is-hidden srrow" hidden data-next="row ${i + 1} of ${rows.length}"` : ''}><td data-h="Statement">${a}</td><td data-h="Reason">${b ? r(b) : '<span class="srnone">algebra, no reason needed</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  }

  // The shared body: everything below the card's heading.
  // ex: { recap, warmup, text, fig, rows, proof, steps, answer, why, note }
  function body(ex, o = {}) {
    let steps;
    const plain = (ex.steps || []).join(' ');
    if (ex.proof) steps = srTable(ex.rows, o.rtip, !!(ex.build && o.reveal));
    else steps = `<ol class="steps">${(ex.steps || []).map((x, i) => `<li><span class="subgoal">Step ${i + 1}</span> ${o.tipStep ? o.tipStep(x) : x}</li>`).join('')}</ol>`;
    const shown = ex.proof ? ex.rows.map(r => r[0]).join(' ') : plain;
    const so = ex.answer && !ex.noConclusion && !showsAnswer(shown, ex.answer) ? conclHTML(ex.answer) : '';
    const anim = ex.anim && o.animSlot ? o.animSlot(ex.anim) : '';
    return recapHTML(ex.recap) + warmHTML(ex.warmup) +
      `<div class="prompt wexq">${ex.text}</div>` + (ex.fig || '') + (anim ? `<div class="ganims wexanim">${anim}</div>` : '') + steps + so + whyHTML(ex.why) +
      (ex.note ? `<p class="wexnote">${ex.note}</p>` : '');
  }

  // A generated question shown as a worked example.
  // o: { title, part, actionId, actionLabel, proof, rtip, tipStep, ansDisplay, recapFor }
  function card(q, o = {}) {
    const { fig, text: raw } = splitFigure(q.prompt);
    // The practice instruction is not part of the problem when the steps are shown.
    const text = raw.replace(/\s*Add each statement with its reason, in order\.?/, '');
    const rows = (q.steps || []).map(splitStep);
    const proof = q.type === 'geom' || !!o.proof;
    const recap = q.recap || (o.recapFor ? o.recapFor(rows.map(r => r[1]).filter(Boolean)) : null);
    // A proof ends on its goal, and a multiple-choice example explains its choice in the steps.
    const answer = q.type === 'geom' || q.type === 'mc' ? '' : (o.ansDisplay ? o.ansDisplay(q) : (q.ansTex ? `$${q.ansTex}$` : ''));
    const inner = body({ recap, warmup: q.warmup, text, fig, rows, proof, steps: q.steps, answer, why: q.why }, o);
    return `<article class="qcard washi-paper example-card"><div class="eyebrow">${o.part || 'Worked example'}</div><h3>${o.title || 'Worked example'}</h3>${inner}${o.actionId ? `<div class="row" style="margin-top:12px"><button class="btn primary" type="button" id="${o.actionId}">${o.actionLabel || 'Try one like this'}</button></div>` : ''}</article>`;
  }

  // A staged-lesson example: { level, fig(), q, rows, answer, note, recap, warmup, why }.
  function lessonBlock(e, i, n, o = {}) {
    const esc = o.esc || (x => String(x));
    const rows = e.rows.map(([a, b]) => [`$${a}$`, b]);
    const inner = body({ recap: e.recap, warmup: e.warmup, text: e.q, fig: dropClaimCaption(e.fig()), anim: e.anim, rows, proof: true, build: e.build, answer: e.answer, why: e.why, note: e.note }, o);
    return `<section class="wex kblk${o.hide ? ' is-hidden' : ''}"${o.hide ? ' hidden' : ''} data-next="${esc(o.label || '')}" aria-label="Worked example ${i + 1} of ${n}"><div class="wexhead"><span class="wexk">Worked example ${i + 1} of ${n}</span><span class="wexlv">${esc(e.level)}</span></div>${inner}</section>`;
  }

  // A lesson step's key idea, stated before anything else: the fact in words,
  // when to reach for it, and what to look for in a diagram.
  // k: { rule, use, look } (HTML strings; look may be a list).
  function keyIdea(k) {
    if (!k || !k.rule) return '';
    const look = Array.isArray(k.look) ? `<ul>${k.look.map(x => `<li>${x}</li>`).join('')}</ul>` : (k.look ? `<p>${k.look}</p>` : '');
    return `<div class="kidea"><div class="kidea-k">Key idea</div><p class="kidea-rule">${k.rule}</p>` +
      (k.use ? `<p><b>Use it when</b> ${k.use}</p>` : '') + (look ? `<div class="kidea-look"><b>Look for</b>${look}</div>` : '') + '</div>';
  }

  // Steps read as a proof when each one gives a reason or is plain working
  // (maths and units only). Mixed prose stays a numbered list.
  function proofShaped(steps) {
    const rows = (steps || []).map(splitStep);
    return rows.length > 0 && rows.some(r => r[1]) && rows.every(([a, b]) => b ||
      /^[\s.,]*(cm|mm|m|units?|°)?[\s.,]*$/i.test(a.replace(/\$[^$]*\$/g, '')));
  }

  const WorkedExample = { keyIdea, splitFigure, splitStep, showsAnswer, srTable, card, lessonBlock, dropClaimCaption, proofShaped };
  if (typeof module !== 'undefined' && module.exports) module.exports = WorkedExample;
  root.WorkedExample = WorkedExample;
})(typeof globalThis !== 'undefined' ? globalThis : this);
