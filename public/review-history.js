/* ===== review history: last answered questions in this session or practice
   Shared by the browser and tests. No DOM required except armNext's button.
   Opening a review is read-only: it never records an answer or awards XP. */
'use strict';
(function (root) {

const LIMIT = 10;
const NEXT_DELAY = 600;
const STORE_KEY = 'togisumasu-qhist';

function storageKey(scope) {
  return STORE_KEY + ':' + String(scope || '');
}

function create(scope) {
  return { scope: String(scope || ''), items: [] };
}

function snapshot(item) {
  const src = item || {};
  return {
    prompt: src.prompt || '',
    ok: !!src.ok,
    gaveUp: !!src.gaveUp,
    given: src.given || '',
    answer: src.answer || '',
    steps: Array.isArray(src.steps) ? src.steps.slice() : [],
    topicName: src.topicName || '',
    topicId: src.topicId || '',
    mode: src.mode || '',
    xp: Number(src.xp) || 0,
  };
}

function push(hist, item) {
  const base = hist || create('');
  const items = (base.items || []).concat(snapshot(item)).slice(-LIMIT);
  return { scope: base.scope, items };
}

function load(scope, storage) {
  const empty = create(scope);
  if (!storage || typeof storage.getItem !== 'function') return empty;
  try {
    const raw = storage.getItem(storageKey(scope));
    if (!raw) return empty;
    const data = JSON.parse(raw);
    const items = Array.isArray(data && data.items) ? data.items.map(snapshot).slice(-LIMIT) : [];
    return { scope: String(scope || ''), items };
  } catch (e) {
    return empty;
  }
}

function save(hist, storage) {
  if (!storage || typeof storage.setItem !== 'function' || !hist) return false;
  try {
    storage.setItem(storageKey(hist.scope), JSON.stringify({ scope: hist.scope, items: hist.items || [] }));
    return true;
  } catch (e) {
    return false;
  }
}

/* If the current question is already in history (feedback still on screen),
   Previous should skip it and open the one before. */
function startIndex(hist, currentIsInHistory) {
  const n = hist && hist.items ? hist.items.length : 0;
  if (currentIsInHistory) return n >= 2 ? n - 2 : -1;
  return n ? n - 1 : -1;
}

function canGoPrev(hist, reviewIndex, currentIsInHistory) {
  if (reviewIndex >= 0) return reviewIndex > 0;
  return startIndex(hist, currentIsInHistory) >= 0;
}

function card(item, opts) {
  const it = item || {};
  const o = opts || {};
  const i = o.index | 0;
  const total = Math.max(1, o.total | 0);
  const hasOlder = i > 0;
  const hasNewer = i < total - 1;
  const verdict = it.ok ? 'Correct' : it.gaveUp ? 'Solution shown' : 'Not quite';
  const cls = it.ok ? 'ok' : 'no';
  const given = it.given || '<em>Skipped</em>';
  const steps = (it.steps && it.steps.length)
    ? it.steps.map(s => '<li>' + s + '</li>').join('')
    : '<li>No worked solution was stored for this question.</li>';
  const topic = it.topicName ? '<span class="review-topic">' + esc(it.topicName) + '</span>' : '';
  const pager = '<span class="review-pager">'
    + (hasOlder ? '<button class="btn ghost sm" type="button" id="qReviewOlder" aria-label="Older question">‹</button>' : '')
    + '<span>' + (i + 1) + ' of ' + total + '</span>'
    + (hasNewer ? '<button class="btn ghost sm" type="button" id="qReviewNewer" aria-label="Newer question">›</button>' : '')
    + '</span>';
  return '<article class="qcard washi-paper review-card" data-review="true">'
    + '<div class="qmeta"><span class="tag">Earlier question</span>' + pager + topic + '</div>'
    + '<div class="prompt">' + (it.prompt || '') + '</div>'
    + '<div class="feedback">'
    + '<div class="verdict ' + cls + '">' + verdict + '</div>'
    + '<div class="ansline"><b>Your answer:</b> ' + given + '</div>'
    + '<div class="ansline"><b>Answer:</b> ' + (it.answer || '') + '</div>'
    + '<details open><summary>Worked solution</summary><ol class="steps">' + steps + '</ol></details>'
    + '</div>'
    + '<div class="actions row" id="qReviewAct">'
    + '<button class="btn primary" type="button" id="qReviewBack">Back to current question</button>'
    + '</div>'
    + '<div class="sr-only" id="qReviewLive" role="status" aria-live="polite">Showing earlier question ' + (i + 1) + ' of ' + total + '. This is a review only; your answer is not scored again.</div>'
    + '</article>';
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function shouldIgnoreKey(e) {
  if (!e) return true;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return true;
  const t = e.target;
  const tag = (t && t.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'option') return true;
  if (t && (t.isContentEditable || (t.closest && t.closest('[contenteditable="true"]')))) return true;
  return false;
}

/* After a correct answer, ignore Next for delay ms so a double-tap does not skip the solution. */
function armNext(btn, fn, opts) {
  const o = opts || {};
  const ok = !!o.ok;
  const delay = o.delay != null ? o.delay : NEXT_DELAY;
  const later = o.setTimeout || (typeof setTimeout === 'function' ? setTimeout : null);
  const clear = o.clearTimeout || (typeof clearTimeout === 'function' ? clearTimeout : null);
  const go = typeof fn === 'function' ? fn : function () {};
  if (!btn) return { cancel: function () {}, ready: !ok };
  btn.onclick = function (e) {
    if (btn.disabled) { if (e && e.preventDefault) e.preventDefault(); return; }
    go();
  };
  if (!ok) {
    btn.disabled = false;
    if (btn.removeAttribute) btn.removeAttribute('aria-disabled');
    return { cancel: function () {}, ready: true };
  }
  btn.disabled = true;
  if (btn.setAttribute) btn.setAttribute('aria-disabled', 'true');
  let id = 0;
  if (later) {
    id = later(function () {
      if (btn.isConnected === false) return;
      btn.disabled = false;
      if (btn.removeAttribute) btn.removeAttribute('aria-disabled');
    }, delay);
  }
  return {
    cancel: function () { if (clear && id) clear(id); },
    ready: false,
  };
}

function canAdvance(now, answeredAt, ok, delay) {
  if (!ok) return true;
  const wait = delay != null ? delay : NEXT_DELAY;
  return now >= answeredAt + wait;
}

const ReviewHistory = {
  LIMIT, NEXT_DELAY, STORE_KEY,
  create, snapshot, push, load, save, storageKey,
  startIndex, canGoPrev, card, esc, shouldIgnoreKey, armNext, canAdvance,
};

if (typeof module !== 'undefined' && module.exports) module.exports = ReviewHistory;
root.ReviewHistory = ReviewHistory;
})(typeof globalThis !== 'undefined' ? globalThis : this);
