/* Daily session limits, kept pure so they can be tested without the page.
   - Hard cap: once sess.n reaches sess.max the session ends, whatever is queued.
     Repairs, shore-ups and a due quiz are already saved in progress, so they
     come back first next session.
   - Per topic: at most PER_TOPIC review-type items (review, repair, shore, mixed,
     fluency) per session. A repair topic that reaches it stops the session with
     the "still needs repair" card. New learning (new, example) keeps its own
     8-in-a-row rule in index.html. */
(function (root) {
  'use strict';
  const PER_TOPIC = 5;
  const REVIEW_KINDS = ['review', 'repair', 'shore', 'mixed', 'fluency'];

  const full = sess => sess.n >= sess.max;
  const used = (sess, id) => (sess.perTopic && sess.perTopic[id]) || 0;
  const roomFor = (sess, id) => used(sess, id) < PER_TOPIC;
  function count(sess, item) {
    if (item && item.id && REVIEW_KINDS.includes(item.kind)) sess.perTopic = { ...(sess.perTopic || {}), [item.id]: used(sess, item.id) + 1 };
    return item;
  }

  // The next session item, in priority order. src:
  //   shore:   [{id, from, reason}]   repairs: [{id}]   quizDue: bool
  //   ok(id):  false for topics with no question this session
  //   rest():  the new / review / mixed pick from index.html (fluency set included)
  function next(sess, src) {
    if (full(sess)) return null;
    const ok = src.ok || (() => true);
    const sh = (src.shore || []).filter(s => ok(s.id) && roomFor(sess, s.id));
    if (sh.length) { const s = sh[0]; return count(sess, { id: s.id, kind: 'shore', from: s.from, first: true, reason: s.reason }); }
    const rep = (src.repairs || []).filter(r => ok(r.id));
    if (rep.length) {
      const id = rep[0].id;
      if (!roomFor(sess, id)) return { stop: id };
      const tries = (sess.repTries[id] = (sess.repTries[id] || 0) + 1);
      return count(sess, { id, kind: 'repair', first: tries === 1 });
    }
    if (src.quizDue && !sess.skipQuiz) return { quiz: true };
    if (sess.fluency) sess.fluency = sess.fluency.filter(id => ok(id) && roomFor(sess, id));
    if (sess.fluency && sess.fluency.length) return count(sess, { id: sess.fluency.shift(), kind: 'fluency' });
    const item = src.rest ? src.rest() : null;
    if (item && item.caughtUp) return item;
    if (item && item.id && REVIEW_KINDS.includes(item.kind) && !roomFor(sess, item.id)) return null;
    return count(sess, item);
  }

  // A review-only run (TOG-38): serve due reviews until none is left, then stop with
  // { caughtUp: true } so the page can ask what next. Repairs and shore-ups still come first in next().
  function reviewItem(sess, due, ok) {
    const ids = (due || []).filter(id => (ok ? ok(id) : true) && roomFor(sess, id));
    return ids.length ? { id: ids[0], kind: 'review' } : { caughtUp: true };
  }
  // A normal session with no new learning open: once the reviews it started with are cleared, stop
  // ('caught') instead of padding the session with mixed review, unless the learner chose to keep practising.
  function afterReviews(sess, reviewsLeft, mixLeft) {
    if (reviewsLeft) return 'review';
    if (sess.reviewsAtStart && !sess.keepGoing) return 'caught';
    return mixLeft ? 'mixed' : null;
  }

  // "3 / 12": never past the cap.
  const counter = sess => `${Math.min(sess.n + 1, sess.max)} / ${sess.max}`;

  // Summary line when the cap ended the session with work left.
  function leftover(sess, left) {
    if (!full(sess)) return '';
    const rep = (left.repairs || []).length, shore = (left.shore || []).length;
    if (rep) return `That's today's session. ${rep} topic${rep === 1 ? '' : 's'} still need${rep === 1 ? 's' : ''} repair; ${rep === 1 ? "it'll" : "they'll"} be first next time.`;
    if (shore) return `That's today's session. ${shore} earlier skill${shore === 1 ? '' : 's'} to shore up will be first next time.`;
    if (left.quizDue) return "That's today's session. Your quiz will be waiting next time.";
    return '';
  }

  const SessionPlan = { PER_TOPIC, REVIEW_KINDS, full, used, roomFor, next, reviewItem, afterReviews, counter, leftover };
  if (typeof module !== 'undefined' && module.exports) module.exports = SessionPlan;
  root.SessionPlan = SessionPlan;
})(typeof globalThis !== 'undefined' ? globalThis : this);
