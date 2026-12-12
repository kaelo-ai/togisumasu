# 02 Data model, SQLite and migrations

One file: `$DATA_DIR/togisumasu.sqlite` (locally `./data/togisumasu.sqlite` if `DATA_DIR` is unset; **always set a throwaway `DATA_DIR`** when experimenting; on Fly it is `/data` on the volume). `node:sqlite` (`DatabaseSync`), synchronous. `*.sqlite*` files are git- and docker-ignored.

## Tables (from a freshly seeded database, 11 Dec 2026)

| Area | Tables | Notes |
|---|---|---|
| Accounts | `users`, `sessions`, `email_tokens` | `users.role` is `student` (the default) or `admin`; `status` is `active`, `disabled` or `deleted` (soft delete); `email_verified_at` nullable. `email_tokens.type` verify/reset, tokens stored hashed, single use |
| Progress | `progress` (one row per user: `data` JSON, `updated_at`), `review_log` | The JSON is the whole learner state (see below). `review_log` rows are FSRS revlog-style (`topic, t, kind, rating, state, elapsed, scheduled, ms, weight, mode, applied`), inserted with `INSERT OR IGNORE` from the client's `progress.rlq` queue |
| Course graph | `courses`, `course_units`, `course_topics`, `units`, `topics`, `topic_prereqs`, `topic_links`, `topic_key_prereqs`, `knowledge_points`, `lesson_kps`, `encompassing` | See [03](03-content-pipeline.md). Seeded counts: 2 courses, 141 topics (48 `builtin`, 62 `caps`, 31 `graph` = hidden Key ideas), 184 `topic_prereqs` rows, 155 `topic_links` rows (all `support`; 14 narrowed to one knowledge point), 155 knowledge points, 244 `lesson_kps` |
| Past papers | `nsc_papers`, `nsc_nodes`, `nsc_answer_keys`, `nsc_node_skills`, `nsc_figures` | 28 papers (20 `practice`, 8 `exam`), 1,975 nodes of which 1,436 are leaves, 1,436 `memo` keys |
| Question bank | `questions` (+ FTS5 index), `bank_skill_map` | Generated and imported practice questions; admin-editable |
| Review data | `skill_reviews` | Admin "Skill review" topic overrides and misconception notes |
| AI tutor | `ai_explain_offers`, `ai_explanations`, `ai_usage` | Offer/explain log and daily usage counter |
| Admin | `admin_audit` | Who did what in the admin pages |

Look at the real schema with `sqlite3 "$DATA_DIR/togisumasu.sqlite" .schema` or `node:sqlite`; the `CREATE TABLE IF NOT EXISTS` blocks are in `server.js` (accounts, progress, review_log), `catalog.js`, `questions.js`, `nsc.js`, `keys.js`, `mastery-data.js`, `ai-log.js`, `skills-review.js`.

## Migrations: there is no framework

The rules the code follows, and that you must too:

1. **`CREATE TABLE IF NOT EXISTS`** for new tables (called from `init`/`schema` functions on every boot).
2. **Guarded `ALTER TABLE ... ADD COLUMN`**: check `PRAGMA table_info(table)` first (pattern at `server.js` ~lines 130 to 150 for `users`). SQLite cannot drop or retype columns cheaply, so design columns to stay.
3. **Reseed on every boot.** `catalog.init` rewrites graph nodes, links, mastery data, the NSC import and memo answer keys from the committed code and `data/`. So committed code and `data/` are the source of truth for graph and papers; the DB copy of them is a cache. Changing a link in code changes live behaviour on the next boot.
4. **Admin edits must survive reseeding.** The pattern is `PRE_FIXES` in `catalog.js`: a fix rewrites `topics.pre` only if the stored value still equals the old default, so an admin-edited prerequisite list is left alone. Follow it for any new "correction of a seeded value".
5. **Never rely on a one-off migration step.** There is no migration ledger. If you must transform data, make the transform idempotent and cheap, and run it from the same boot path.
6. **Exam-only papers are enforced in the schema**: `nsc_papers.pool` has a `CHECK` tying it to the year (`EXAM_FROM_YEAR = 2022` in `nsc.js`: earlier years must be `practice`, 2022 onward must be `exam`), and the views `nsc_practice_leaves` and `nsc_exam_papers` split the two pools. Do not add a query path that serves `exam` pool content outside `quiz.js`'s exam routes.

Backups: on Fly the volume is the only copy (see [deploy](07-deploy-runbook.md) and [known issues](09-known-issues.md)). `backup.sh` is for the self-host Docker setup.

## The progress document

`GET/PUT /api/progress` stores one JSON per user (`progress.data`), authored by the client (`public/mastery.js` `Mastery.*` helpers). Fields you will meet (names from the code; the client is the authority):

- `skills`: per-topic state (`lv` level, `fix` repair flag, FSRS fields). "Mastered" in the snapshot tool means `lv > 0 && !fix`.
- `log` (XP per day, e.g. `{"2026-11-28": 27}`), `todayXp`, `xpt`, `xpLow`, `goal` (the daily XP goal: 20, 30, 45 or 60).
- `rlq`: queue of review-log rows waiting to be flushed to `review_log`; `fsrs`: FSRS state.
- `shore`: the shore-up queue; `place`: placement diagnostic results; `qz` / `qzByCourse`: quiz state; `fluencyLast`.
- `jit`: the Key-idea layer (evidence, probe state, FSRS cards in `jit.cards`, a capped event log).
- `comp`: exam-skill evidence (see [04](04-engine.md)); `examEvidence`: mock-exam misses feeding mastery.

Grep `progress\.` in `public/` for the full list; the client is the authority.

Rules: the server treats the document as opaque apart from the review-log queue. A change that renames or reshapes a field needs a **read-time migration in the client** (defaults for missing fields) because live documents are never rewritten in bulk. The deploy runbook's before/after snapshot (sha256 of this document) exists to prove a release did not alter anyone's progress.

## Question bank statuses and the AI log (after PR #69)

- **`questions.status`** is `active`, `hidden` or `deleted`. Only `active` rows are served (`GET /api/questions/next`). `source` is `generated` or `manual` (admin-added or imported). Admins change status in Admin -> Questions: Hide, Show (hidden -> active), Delete, Restore (deleted -> active).
- Rows retired by the boot sweep or by the tutor guard stay in the table with their old `status`; nothing is physically removed. To see them: `SELECT id, skill_id, source, status, datetime(updated_at/1000,'unixepoch') FROM questions WHERE status <> 'active' ORDER BY updated_at DESC;` on a **copy** of the database.
- **`ai_explanations.status`** has `CHECK (status IN ('ok', 'error'))`. SQLite cannot change a CHECK in place, so PR #69 did not add a `flagged` status. A tutor-guard flag is stored as `status = 'error'` with `error = 'flagged-reference-wrong'` and the neutral message in `response_text`. In the admin "AI explanations" tab and exports these rows appear among the errors; filter on the error text to find them: `SELECT * FROM ai_explanations WHERE error = 'flagged-reference-wrong';`
- The sweep and the guard need no schema change.
