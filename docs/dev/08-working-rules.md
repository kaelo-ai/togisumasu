# 08 Working rules for agents

These are Kaelo's standing rules. They exist because the live app holds his real learning progress and because his machine runs other things. Follow them even when a task seems to invite an exception; if one blocks you, stop and report instead of working around it.

## Git and GitHub

- **No force-push, ever.** No `reset --hard` or history rewrites on anything that was pushed. Never rewrite `main`.
- One branch per task, in a **git worktree** off `origin/main` (`git worktree add ../<name> -b <branch> origin/main`). Remove your worktree when the PR is merged or abandoned.
- Remote branches: `main` and `fly-deploy` only. `fly-deploy` is stale on the remote and **must not be pushed to** (the local `fly-deploy` is the deploy checkout, see [07](07-deploy-runbook.md)). Delete your own task branches after merge; do not delete others.
- PR titles use the TOG number if there is one (`TOG-NN: ...`). Describe what changed, what you ran, and anything uncertain. State if it touches schema, engine constants, `fly.toml` or secrets.
- There is no `gh` on the Mac. Use the GitHub connector or the web UI.

## Merge and deploy

- **No merge and no deploy without Kaelo's explicit OK** for that PR in the current conversation. A "yes" to one PR is not approval for another. **"Merge" means merge *and* deploy** (the full [runbook](07-deploy-runbook.md) with before/after snapshots). "Open a PR" means stop at the open PR.
- Deploys come only from the `togisumasu-deploy` checkout fast-forwarded to `origin/main`. Never deploy a branch, a dirty tree or a worktree.
- After any deploy, progress snapshots must be identical. If not, stop and report.

## The Mac and its folders

- **Do not touch the main checkout** `/Users/kaelo/projects/togisumasu`: it sits on branch `fix/tog34-diagram-labels` with an **uncommitted TOG-45 draft** (backed up at `/Users/kaelo/projects/_togi/archive/main-checkout-tog45-draft-2026-12-11.patch`). No checkout, stash, reset, pull, clean or edit there.
- Other folders under `/Users/kaelo/projects/` that stay as they are: `togisumasu-deploy` (deploy checkout), `togi-live-check` (`snap.sh`), `togi-merge-snap` (before/after snapshots). `_togi/ops/deploy-logs` holds deploy logs, `_togi/archive` holds backups and old shots; `research/phd-papers` and `other/` are unrelated to Togi code.
- **Port 3000 is OrbStack's. Leave it alone.** Use another port (3111, 3054...) for local servers.
- **Kill nothing you did not start, and never `pkill`/`killall` broadly.** Start servers with a time limit (`perl -e 'alarm 100; exec @ARGV' ...`) so they exit on their own.
- Coding for Togi happens on Kaelo's Mac, not in cloud agents (standing instruction to save credits).

## Secrets and personal data

- **Never print, log, paste or commit a secret.** Env var *names* only. That includes API keys, session cookies, reset links, `fly secrets` values, and the output of `node ai.js check` against a configured provider (it prints a masked key).
- Never read secret values to "check" them. `fly secrets list` (names) is fine.
- **The repo is public.** No personal data, no real learner data, no live DB contents, no email addresses of real people in docs, tests or fixtures (use `@example.test`).
- **Never show university names** in the product, docs, commit messages or PRs.
- Do not export `ai_explanations`, progress documents or user lists into the repo.

## Accounts and live data

- Use **throwaway test accounts** for any hands-on check, preferably on a local server. If one must be created on live (only when Kaelo asks), delete it afterwards and confirm his snapshot is unchanged.
- Do not edit the live DB, run `reset-progress`, change roles or disable users unless Kaelo asked for exactly that.
- Treat Kaelo's account (user id 1) as the canary: its progress document must never change because of a release.

## Content and engine

- Marking is deterministic from stored keys; memos are the source of truth; 2022+ papers are exam-only; the potd never calls a model; reference material (OpenStax, Siyavula, CK-12, Mind the Gap) is for ideas and structure only. See [03](03-content-pipeline.md).
- Do not change locking links, FSRS/FIRe constants, skill thresholds or the JIT trigger without a dated decision from Kaelo recorded in `docs/research/`. Say what you changed and why in the PR; do not sneak it into a refactor.
- Keep zero npm dependencies and no build step unless Kaelo decides otherwise.
- **Reference answers must satisfy the displayed equation.** Any change to a generator, bank question, answer or worked solution must pass `npm run audit:answers` (exit 0), and the stored bank must pass it too (`--db` on a copy). PR #69 fixed a live case where they did not ([03](03-content-pipeline.md)).

## Ask first (do not just do)

Anything irreversible or externally visible: merging, deploying, rotating or setting secrets, restoring a volume snapshot, emailing or messaging people, deleting branches that are not yours, touching live accounts. Reversible work (branches, drafts, local runs, docs) you can just do.

## How Kaelo likes to work

Short, plain answers; a clear report at the end: what changed, what you ran and the result, what is uncertain. He prefers an interactive question with about three options plus a free-text one before a non-trivial coding task. Dates: South African time (UTC+2), written like `11 December 2026`.
