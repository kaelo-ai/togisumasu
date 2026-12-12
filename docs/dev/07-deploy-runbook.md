# 07 Deploy runbook (Fly.io)

**Never merge or deploy without Kaelo's explicit OK in the current conversation.** In his workflow the word "merge" means **merge and deploy**: do the whole sequence below. "Open a PR" means open it and stop.

## Facts

| | |
|---|---|
| Live URL | https://togi.kaelom.xyz (also https://togisumasu.fly.dev) |
| Fly app / region | `togisumasu` / `jnb` (Johannesburg) |
| Machine | one `shared-cpu-1x`, 256 MB RAM + 512 MB swap, `--ha=false` (no spare machine). `auto_stop_machines = "stop"`, `min_machines_running = 0`: **it sleeps when idle** and the first request wakes it |
| Data | volume `togisumasu_data`, 1 GB, encrypted, at `/data`; SQLite at `/data/togisumasu.sqlite`. Fly takes daily volume snapshots with 5-day retention (`fly volumes snapshots list <volume-id>`); there is no other backup. Restoring means creating a new volume from a snapshot, so ask Kaelo first |
| Build | remote build from the `Dockerfile` (`node:22-alpine`); the image contains `package.json`, root `*.js`, `public/`, `data/` only. **`scripts/`, `docs/` and `test/` are not in the image** |
| Health check | `GET /api/health` every 15 s (grace 1 m) from `fly.toml`; also the wake-up URL |
| Config source of truth | `fly.toml` (`[env]` holds non-secret settings). Secrets are set in Fly and are names-only to you: `fly secrets list --app togisumasu` shows names, never values. Do not set, unset or print secrets without Kaelo's say-so. Names present on 11 Dec 2026: `ADMIN_EMAIL`, `APP_BASE_URL`, `EMAIL_FROM`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_PROVIDER`, `RESEND_API_KEY`, `RESEND_TEMPLATE_RESET`, `RESEND_TEMPLATE_VERIFY`, `RESEND_TEMPLATE_WELCOME` (so `LLM_MAX_TOKENS`, `LLM_DAILY_LIMIT`, `LLM_TIMEOUT_MS` use the code defaults). `APP_BASE_URL` exists both here and in `fly.toml [env]`; the effective value is whichever Fly applies, so check the live verification link before changing either |
| Fly CLI | `~/.fly/bin/fly` on the Mac (not on `PATH` in every shell: `export PATH="$HOME/.fly/bin:$PATH"`). **No `gh` on the Mac**: use the GitHub connector (or the web UI) for PRs and merges |

## Current live state (checked 12 December 2026)

| | |
|---|---|
| Fly release | **v48** (complete), deployed 11 December 2026 at 17:05 SAST for PR #69. Earlier on 11 December: v47 = PR #68, v46 = PR #66, v45 = PR #67 |
| `main` | `8a1ac2f` "Fix quadratic-by-factoring sign error; audit and guard reference answers (#69)" |
| GitHub branches | `main` (`8a1ac2f`) and `fly-deploy` (`5ce9ba1`, stale) only |
| Deploy checkout | `/Users/kaelo/projects/togisumasu-deploy`, local `fly-deploy`, at `8a1ac2f` |
| Health | `GET /api/health` returned `{"ok":true}` (HTTP 200) |
| Snapshots | `/Users/kaelo/projects/togi-merge-snap/` holds `before-NN.json` / `after-NN.json` for 62 and 64 to 69; the pairs for 66, 67, 68 and 69 are identical |
| Deploy logs | `/Users/kaelo/projects/_togi/ops/deploy-logs/fly-deploy-pr66.log` to `fly-deploy-pr69.log` |

## The deploy checkout (`togisumasu-deploy`)

`/Users/kaelo/projects/togisumasu-deploy` is a clean checkout of the **local** branch `fly-deploy`. Its only job is to be fast-forwarded to `origin/main` and deployed. **Never push `fly-deploy`** (the remote branch of that name is stale at `5ce9ba1`; the local one shows "ahead 206" and that is expected). Never commit in it. If it is dirty or cannot fast-forward, stop and tell Kaelo.

## Standard release (after Kaelo says "merge")

Use the PR number as `NN` (for example `67`). Directories on the Mac: snapshots in `/Users/kaelo/projects/togi-merge-snap/`, logs in `/Users/kaelo/projects/_togi/ops/deploy-logs/`, the snapshot script in `/Users/kaelo/projects/togi-live-check/snap.sh` (source in the appendix below).

```bash
export PATH="$HOME/.fly/bin:$PATH"

# 1. Wake the app and confirm it is healthy before touching anything
curl -s -w '\n%{http_code}\n' https://togi.kaelom.xyz/api/health          # expect {"ok":true} and 200

# 2. Save the "before" snapshot of Kaelo's real progress
/Users/kaelo/projects/togi-live-check/snap.sh /Users/kaelo/projects/togi-merge-snap/before-NN.json

# 3. Merge the PR into main (GitHub connector merge, or the web UI). Only with Kaelo's OK.

# 4. Fast-forward the deploy checkout to origin/main
cd /Users/kaelo/projects/togisumasu-deploy
git status --short                      # must print nothing
git fetch origin
git merge --ff-only origin/main
git log --oneline -1                    # should be the merge commit you just made

# 5. Deploy (remote build, single machine). Keep the log.
fly deploy --app togisumasu --remote-only --ha=false 2>&1 | tee /Users/kaelo/projects/_togi/ops/deploy-logs/fly-deploy-prNN.log

# 6. Check health and save the "after" snapshot
curl -s -w '\n%{http_code}\n' https://togi.kaelom.xyz/api/health
fly releases --app togisumasu | head -3                                    # new version should be "complete"
/Users/kaelo/projects/togi-live-check/snap.sh /Users/kaelo/projects/togi-merge-snap/after-NN.json

# 7. Progress must be identical
diff /Users/kaelo/projects/togi-merge-snap/before-NN.json /Users/kaelo/projects/togi-merge-snap/after-NN.json && echo IDENTICAL
```

### What "identical" means

`before-NN.json` and `after-NN.json` carry the sha256 of Kaelo's progress document, its `updated_at`, the skill count, the mastered list and XP log. A release must not change any of them. **If they differ, stop, do not deploy again, and report** (compare `updated_at` first: if Kaelo studied between the two snapshots, the difference is legitimate; ask him). Content-only releases are the common case; the check is cheap insurance for engine changes (see [04](04-engine.md)). A boot reseeds the graph and content but never rewrites `progress`.

### Also check after a deploy

- `fly status --app togisumasu` shows the machine `started`, checks passing.
- `fly logs --app togisumasu --no-tail` has no crash loop; the boot log shows the question-bank line and "AI tutor: ...".
- The boot sweep (PR #69) **does not log**. To confirm it ran, query the live DB read-only over `fly ssh console` with `node:sqlite` in `readOnly` mode (as `snap.sh` does) and use `core.auditEquation` from `/app/public/core.js`: count rows by `status`, and check that no `active` row fails. After v48 this showed 8 `quad-factor` rows deleted at boot and 0 failing active rows.
- Open the changed screen on the live site if the change was visible. Do not create test accounts on live unless Kaelo asks, and delete any you create.

## Rollback

Code rolls back; **the database does not** (there is no down-migration; schema changes are additive and idempotent, so an older image still runs on a newer DB, but verify that for any change that added columns or tables).

```bash
export PATH="$HOME/.fly/bin:$PATH"
fly releases --app togisumasu                  # find the last good version, e.g. v45
fly releases --app togisumasu --image          # shows the image reference per release
fly deploy --app togisumasu --image <image-ref-of-the-good-release> --ha=false
curl -s https://togi.kaelom.xyz/api/health     # then snap.sh again and compare with before-NN.json
```

Then tell Kaelo, and fix forward on a branch. Rolling the git history back (`git reset`, force-push) is **not** part of rollback: never rewrite `main`.

## Useful read-only commands

(`node ai.js check` is *not* in this list: on live it prints a masked key and makes a billed LLM call.)

```bash
fly status --app togisumasu
fly releases --app togisumasu
fly logs --app togisumasu --no-tail
fly secrets list --app togisumasu              # names only
fly ssh console --app togisumasu -C "node admin.js list"   # the image has root *.js, so admin.js runs there (read-only, but it prints account emails: do not paste the output anywhere)
```

`fly ssh console` runs inside the live machine: use read-only commands there, never edit the DB by hand, and never print `process.env`.

## Before a release, from the PR side

1. `npm test` green in a clean environment ([06](06-testing-and-local-dev.md)); audit and tag checks if the graph or tags moved; `npm run audit:answers` exits 0 if any generator, bank item or worked solution changed (reference answers must satisfy the displayed equation).
2. The PR description says whether it touches schema, the engine, `fly.toml` or secrets.
3. Kaelo has said "merge".

## Appendix: `snap.sh` (the progress snapshot)

Read-only: opens the live DB in `readOnly` mode over `fly ssh console`, hashes the progress document of user id 1 (Kaelo's account) and prints a summary. Recreate it if it is missing.

```bash
#!/bin/bash
# usage: snap.sh out.json  - read-only snapshot of Kaelo's (user 1) progress on Fly
export PATH="$HOME/.fly/bin:$PATH"
JS='const {DatabaseSync}=require("node:sqlite");const crypto=require("crypto");const db=new DatabaseSync("/data/togisumasu.sqlite",{readOnly:true});const u=db.prepare("SELECT name FROM users WHERE id=1").get();const r=db.prepare("SELECT data,updated_at FROM progress WHERE user_id=1").get();const d=JSON.parse(r.data);const sk=d.skills||{};console.log(JSON.stringify({name:u&&u.name,sha256:crypto.createHash("sha256").update(r.data).digest("hex"),updated_at:r.updated_at,skills:Object.keys(sk).length,mastered:Object.keys(sk).filter(k=>sk[k].lv>0&&!sk[k].fix),log:d.log,todayXp:d.todayXp}))'
fly ssh console --app togisumasu -C "node -e '$JS'" 2>/dev/null | grep '^{' > "$1"
cat "$1"
```
