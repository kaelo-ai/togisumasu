/* Worked solution for a past-paper question in quiz results.
   The server sends the marking guideline's own working for the part (see quiz.paperSolution);
   this file lays it out in the same "Worked solution" style as generated questions:
   numbered steps, then any alternative methods and where the marks go.
   Pure string functions so tests can render it in Node. Everything is HTML-escaped; $...$ is left for MathJax. */
'use strict';
(function (root) {

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// One working line may be a bullet list (memo "any one of the following").
function lineHTML(line) {
  const rows = String(line).split('\n').map(r => r.trim()).filter(Boolean);
  if (rows.length > 1 && rows.slice(1).every(r => /^[-*] /.test(r))) {
    const head = /^[-*] /.test(rows[0]) ? '' : esc(rows[0]);
    return head + '<ul>' + rows.slice(/^[-*] /.test(rows[0]) ? 0 : 1).map(r => '<li>' + esc(r.replace(/^[-*] /, '')) + '</li>').join('') + '</ul>';
  }
  return esc(rows.join(' '));
}

function steps(lines) {
  return '<ol class="steps">' + lines.map(l => '<li>' + lineHTML(l) + '</li>').join('') + '</ol>';
}

function has(sol) {
  return !!(sol && Array.isArray(sol.lines) && sol.lines.length);
}

// open: show the solution expanded (used when the learner got the part wrong).
function html(sol, open) {
  if (!has(sol)) return '';
  const alts = (sol.alternatives || []).filter(has).map((a, i) =>
    '<details class="msalt"><summary>' + esc(a.label && a.label !== 'OR' ? a.label : 'Another method') + (sol.alternatives.length > 1 ? ' ' + (i + 1) : '') + '</summary>' + steps(a.lines) + '</details>').join('');
  const marks = (sol.marking || []).length
    ? '<details class="msmarks"><summary>Where the ' + (sol.marks || '') + (sol.marks ? ' ' : '') + 'marks go</summary><ul>'
      + sol.marking.map(m => '<li><b>' + esc(m.marks) + '</b> ' + esc(m.text) + '</li>').join('') + '</ul></details>'
    : '';
  const notes = (sol.notes || []).length
    ? '<p class="gnote">Memo note: ' + sol.notes.map(n => esc(n.where) + ': ' + esc(n.text)).join(' ') + '</p>' : '';
  const explain = Array.isArray(sol.explain) && sol.explain.length
    ? '<p class="msh">Step by step</p>' + steps(sol.explain) + '<p class="msh">The memo’s working</p>' : '';
  return '<details class="mswork"' + (open ? ' open' : '') + '><summary>Worked solution</summary>' + explain + steps(sol.lines)
    + '<p class="gnote">Worked from the official marking guideline.</p>' + alts + marks + notes + '</details>';
}

const MemoSolution = { html, steps, lineHTML, has, esc };
if (typeof module !== 'undefined' && module.exports) module.exports = MemoSolution;
root.MemoSolution = MemoSolution;
})(typeof globalThis !== 'undefined' ? globalThis : this);
