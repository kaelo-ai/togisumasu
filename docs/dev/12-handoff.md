# 12 Final handoff (12 December 2026)

This is the last handover update made by Grok Bot. Kaelo's Grok Bot plan ends on 13 December 2026; from then on his own coding harness and agents continue Togi. Everything below was checked against the code at `main` `8a1ac2f` and against live on 12 December 2026. The usual rules still apply: [08](08-working-rules.md). In particular, no merge or deploy without Kaelo's explicit OK, and never touch the main checkout.

## Current state

| | |
|---|---|
| Live | https://togi.kaelom.xyz, Fly app `togisumasu`, release **v48** (PR #69, 11 December 2026 17:05 SAST), health `{"ok":true}` |
| `main` | `8a1ac2f` (PR #69) |
| GitHub branches | `main` and `fly-deploy` only (checked with `git ls-remote --heads origin`) |
| Snapshots | `/Users/kaelo/projects/togi-merge-snap/`: `before-66/67/68/69.json` and `after-66/67/68/69.json`; each pair is identical |
| Tests | `npm test` exit 0 (51 files); `npm run audit:answers` 0 FAIL; `npm run audit:graph -- --check` up to date |
| Live question bank | 1,120 active rows (all generated), 261 deleted generated rows; 137 active equation items checked read-only, 0 failing; 0 `flagged-reference-wrong` rows in `ai_explanations` |

## What changed since the first handover (PR #68)

PR #69 only. Summary in [CHANGELOG.md](CHANGELOG.md); details in [03](03-content-pipeline.md) (generator fix, audit, sweep, marking), [04](04-engine.md) (marking) and [05](05-tutor-auth-admin.md) (tutor guard, prompt version, reviewing hidden rows).

## Loose ends

### Uncommitted work in the main checkout

`/Users/kaelo/projects/togisumasu` is on branch `fix/tog34-diagram-labels` at `2ab0a76` (2 December 2026), which is 116 commits behind `origin/main`. It holds an uncommitted **TOG-45 draft**. Read on 12 December 2026 with `git status` and `git diff --stat` only:

- 7 modified files: `public/index.html` (830 lines changed), `public/courses.css`, `public/courses.js`, `public/exam-style-ui.js`, `public/exam-style.css`, `public/exam.css`, `server.js` (444 insertions, 460 deletions in total).
- Untracked: `DESIGN.md` (a "locked" visual design system), `public/landing-page.js`, `public/landing.css`, and `.hallmark/` (phone and desktop screenshots of home, map, learn, practice, exam-style and courses). That is 11 entries in `git status --short`, or 41 files counting every screenshot.
- What it does, from the diff: a redesigned landing page in its own module, which `server.js` injects into `index.html` in place of the "Loading…" line so the first paint is the page; Courses library header changes (an "Open <course>" button per live course); a simpler exam-style header ("Passed N of M" instead of level ticks); CSS and type-scale tweaks.
- Backups: patch `/Users/kaelo/projects/_togi/archive/main-checkout-tog45-draft-2026-12-11.patch` (1,459 lines) and the untracked files in `/Users/kaelo/projects/_togi/archive/main-checkout-untracked-2026-12-11/`.
- It is based on an old commit and overlaps files that later PRs changed, including PR #69's one-line change to `public/index.html`. Do not apply it blindly. Leave the checkout alone and ask Kaelo whether to continue it, rebase it onto `main` in a new worktree from the patch, or drop it.

### Still unverified

1. **`APP_BASE_URL` precedence.** It is set both as a Fly secret and in `fly.toml [env]`; which one wins was never checked. Check a live verification link before changing either ([07](07-deploy-runbook.md), [09](09-known-issues.md) item 22).
2. **Volume restore steps.** Fly keeps daily snapshots of `togisumasu_data` for 5 days, but restoring (new volume from a snapshot, attach, check) has never been rehearsed. Write and test the steps on a scratch app before relying on them.
3. **DeepSeek thinking mode.** Whether the live tutor runs with thinking on is unconfirmed; if it is on, reasoning tokens count against `LLM_MAX_TOKENS` and replies can be cut short. Check `output_tokens` and truncated replies in the admin AI log ([09](09-known-issues.md) item 13).

### Optional fixes

- Lock `/admin-graph.html` behind the admin check ([09](09-known-issues.md) item 1).
- Add response compression (and better caching) ([09](09-known-issues.md) item 4).
- Refresh stale research and provenance notes: "eight skills" should be nine in `docs/research/skills-layer.md`; the 2012/2013 sentence in `data/nsc/PROVENANCE.md` ([09](09-known-issues.md) items 11 and 12).
- Remove dead helpers `topicMeta` (`public/mastery.js`), `riderPrompt` (`public/caps-gen.js`), `stepList` (`public/index.html`) ([09](09-known-issues.md) item 8).
- Remove or clearly label the legacy self-host files (`DEPLOY.md`, `Caddyfile`, `docker-compose*.yml`, `backup.sh`) ([09](09-known-issues.md) item 10).
- New from PR #69: log what the boot sweep retires; a real `flagged` status for `ai_explanations` ([09](09-known-issues.md) items 23 and 24).

### Open research task

Find **attribution-free maths textbooks** (public domain or openly licensed so they can be reused without attribution) for Dipalo. Not started.

## Dipalo

Dipalo is built separately by AGY. **Togi is the reference implementation**, and [`docs/handover/`](../handover/README.md) is the Dipalo pack (vision, market, algorithms, PhD paper plan, pricing study, rebuild brief). Do not follow the Dipalo rebuild brief when changing Togi.
