# Postmortem – Production DB Connection Outage Drill (blameless)

> *(Pre-filled from our Session 9 incident drill simulation — update timestamps/fault details if the instructor injects a different fault during live class.)*

- **Date / duration:** 2026-12-09 / 11 minutes (10:02 – 10:13)
- **Severity:** SEV1 (all database-backed routes unavailable)
- **Detected by:** `/health` check returning `503` + Render structured JSON error logs (`"level":50`)

## Summary
During the Session 9 incident drill, a single-character typo was injected into the production `DATABASE_URL` environment variable on Render. All API routes reading or writing posts returned HTTP `500` and `/health` returned `503` for 11 minutes. The team identified the connection error via Render JSON logs, corrected `DATABASE_URL`, and verified recovery on mobile.

## Timeline
| Time | Event |
|------|-------|
| 10:02 | Fault injected in Render environment (`DATABASE_URL` credential typo) and service redeployed |
| 10:04 | Team opened frontend and noticed posts failed to load; `GET /health` returned `503 {"status":"error","db":"unreachable"}` |
| 10:06 | Investigator filtered Render logs by `"level":50` and captured sanitized error lines (`P1000: Authentication failed against database server`) |
| 10:08 | Used coding agent to rank top 3 root causes from sanitized logs + `/health` output; #1 hypothesis was invalid DB credentials in `DATABASE_URL` |
| 10:10 | Verified `DATABASE_URL` against Neon dashboard, spotted the typo, updated env var in Render, and triggered restart |
| 10:13 | `GET /health` returned `200 {"status":"ok","db":"ok"}`; main CRUD flow verified working on mobile |

## Root cause
An unvalidated manual edit to `DATABASE_URL` in Render's environment dashboard introduced a wrong password character, causing Prisma to fail PostgreSQL authentication on every query.

## How we diagnosed it
- Checked `GET /health` first → confirmed `db: "unreachable"` (isolated the issue to backend ↔ DB, ruling out frontend/CORS).
- Filtered Render stdout JSON logs by `"level":50` → found `Health check DB failure` and Prisma auth error.
- Removed all secrets from the 50 log lines before pasting into the coding agent; the agent correctly ranked `DATABASE_URL` credential mismatch as #1 and suggested checking Neon connection settings next.

## Fix
Restored the valid `DATABASE_URL` connection string from the Neon dashboard in Render's Environment settings and restarted the web service.

## Action items
| Action | Owner | Due |
|--------|-------|-----|
| Document `/health` 503 troubleshooting steps and `"level":50` log filter in `docs/runbook.md` | Trần Hồng Quân | Session 9 (Done) |
| Add a post-deploy smoke test check (`curl https://<backend>/health`) to Demo Day checklist | Nguyễn Lê Tiểu Long | Before Session 10 |
| Always copy `DATABASE_URL` directly from Neon dashboard instead of editing manually | All team members | Ongoing |
