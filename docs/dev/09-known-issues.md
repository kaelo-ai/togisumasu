# 09 Known issues and tech debt

Found while writing this handover (11 Dec 2026, `main` at `f5a59bb`). Each has evidence; none is urgent unless stated.

## Security and exposure

1. **`/admin-graph.html` is public.** The static shell returns 200 to anyone; its data (`/api/admin/graph*`) returns 401 without an admin session (verified locally). Low risk (the shell has no data), but the page reveals the admin graph's structure and URLs. Fix: serve it behind the same admin check, or accept it.
2. Rate limits (`rateLimited`) are in memory, per process, and reset on restart.
3. Learner AI explanations (`ai_explanations`) store question, student answer and model response; there is no retention policy, and admin "delete" is a soft delete (`status = 'deleted'`) that keeps the rows. Decide a policy before wider use.

## Performance and cost

4. **No response compression.** `GET /` with `Accept-Encoding: gzip` returns no `Content-Encoding` (verified). `public/index.html` is ~218 KB and the script files are sent raw. This is a cost and a speed item from the Dipalo pricing study (`docs/handover/10-pricing-and-cost-per-user.md`): `Content-Encoding: gzip`/brotli (via `node:zlib`, no dependency) plus longer `Cache-Control` with hashed file names would cut transfer sharply. Static files use `Cache-Control: no-cache`.
5. **MathJax is loaded from a CDN** (`cdnjs.cloudflare.com`, `public/index.html` ~line 784). The app does not work offline and depends on a third party; self-hosting the needed MathJax subset would also help low-data users. There is no service worker.
6. One 256 MB machine that sleeps when idle: the first request after idle waits for the machine to start, and every boot reseeds the graph, papers and memos (cold-start time not measured).
7. XP is computed in the browser and saved inside the progress document; the server cannot verify it ([04](04-engine.md), `docs/research/xp-design.md` item 5).

## Dead or stale code and docs

8. **Unused functions** (scanner run on `main`): `topicMeta()` in `public/mastery.js` (~line 465, only its definition), `riderPrompt` in `public/caps-gen.js`, `stepList` in `public/index.html`. Safe to delete after one grep each and `npm test`.
9. **`package.json` description is stale:** "mastery-based practice for college-level and postgraduate mathematics and statistics." Togi now teaches CAPS Grade 12 Mathematics (plus the algebra course). Fix the string.
10. **Self-host files are the pre-Fly path and are not what runs in production:** `DEPLOY.md`, `Caddyfile`, `docker-compose.yml`, `docker-compose.prod.yml`, `docker-compose.tunnel.yml`, `backup.sh`, plus `DOMAIN` and `TUNNEL_TOKEN` in `.env.example`. `DEPLOY.md` never mentions Fly. They may still work (Docker + Caddy, or a Cloudflare tunnel) but nobody has run them recently. `docker-compose.yml` binds port 3000 (do not run it on the Mac). Either mark them clearly as "legacy self-host" or delete them in a dedicated PR.
11. `docs/research/skills-layer.md` section 3.5 and 3.6 still say "eight skills"; the code has **nine** since decision J4 (`notation`). The "3.2 The eight skills" heading is the same stale text. Section 7 records the ninth.
12. `data/nsc/PROVENANCE.md` says the 2012 and 2013 papers "are not imported yet, because their memos have not been transcribed". That is out of date: all 28 papers (2012 to 2025) and all 28 memos are committed and imported. The same file lists the 2012/2013 "flagged `on_syllabus = 0`" rule, which is still true.
13. `docs/handover/10-pricing-and-cost-per-user.md` previously said the live `LLM_BASE_URL` and `LLM_MODEL` secrets did not exist. They do (names verified with `fly secrets list`); the line was corrected in this PR. The live base URL value is still unread, so the DeepSeek thinking-mode risk in that study is still unconfirmed (check `output_tokens` in the admin AI log).
14. The local `fly-deploy` branch is "ahead 206" of a stale `origin/fly-deploy` (`5ce9ba1`). Expected; do not push it.
15. Test output has no unified total (three formats). A tiny runner that sums them would make "how many passed" answerable.

## Behaviour and design debt

16. **L6 (open since the graph audit):** coarse bank-skill to topic mappings in `caps.js` `SKILL_TOPIC`, for example `euc.prove-theorem` -> `euc-chords` (the proofs span Grade 11 and 12). Needs a pass over the question banks. See `docs/research/graph-audit-gr10-12.md` (L6).
17. 8 redundant `pre` links are accepted on purpose (decision J2) and the audit fails on any new one; 93 redundant links in total are reported, 85 of them intended `support` redundancy. Do not "clean them up".
18. The exam-coverage audit holds back 214 of 824 past-paper parts (204 partial, 10 missing) from quizzes until a matching lesson exists (`docs/content/exam-coverage.md`).
19. The Key-idea evidence path does not yet read exam-coverage types (past-paper parts give evidence only through `prereq-tags.json`); distractor tags are supported but **no multiple-choice options are tagged yet** (`docs/research/just-in-time-prerequisites.md`).
20. The Key-idea telemetry table (`jit_events`) does not exist; experiment arms A to D and unexplained-failure clustering are deferred.
21. The progress document is one opaque JSON, last-write-wins (`PUT /api/progress` replaces it whole). Two devices signed in at once can overwrite each other.
22. Password reset and verification use the `APP_BASE_URL` value to build links; a wrong value breaks those emails (see the runbook note about the secret and the `fly.toml` value).
23. **The boot sweep is silent.** `retireWrongAnswers` retires rows without a log line, so `fly logs` cannot show whether it ran or what it retired. Check read-only in the DB (see [07](07-deploy-runbook.md)). A log line with the count would be a small, safe addition.
24. **`ai_explanations.status` allows only `ok` and `error`.** Tutor-guard flags are stored as `error` with `error = 'flagged-reference-wrong'`, so they inflate the error count in the admin AI log. A real `flagged` status would need a table rebuild (SQLite cannot alter a CHECK).
25. **The audit only sees equation-solving items it can parse.** Items it cannot parse are counted as "not an equation-solving item" (`skip`), so a pass does not prove every question type is right. Past-paper memo answers are mostly multi-part and largely skipped (1 checked in a fresh database).
26. **Rows hidden by the tutor guard stay hidden** until an admin shows them again; nothing reminds anyone. Generated rows hidden this way are not replaced unless the skill drops below its seed count.

