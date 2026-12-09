# AI Engineering Log – Trần Hồng Quân (Team 10)

> Individual. File: `logs/tran-hong-quan.md` in the team repo. At least **one entry per week** from Session 3.
> The goal is to show that you **directed, checked and understood** the agent's work. Short and honest beats long and polished.

### 2026-12-03 – US-02: Backend Query Validation & PR Template Setup
- **Goal:** Add `.github/pull_request_template.md`, validate `GET /api/posts` query parameters (`type`, `status`, `q`), and enforce small PR discipline (< 400 lines).
- **Key prompt(s):** *"Validate query parameters on GET /api/posts using Zod so invalid values return 400 { error } instead of silently returning empty arrays."*
- **What the agent did:** Added `listPostsQuerySchema` in `server/src/routes/posts.ts`, created `.github/pull_request_template.md`, and updated `CLAUDE.md` with query-validation and PR-size rules.
- **What I checked:** Inspected `git diff` on `server/src/routes/posts.ts`, checked HTTP 400 responses for invalid `type`/`status`, and verified `npm run build` passes cleanly.
- **What was wrong / what I changed:** Initially `req.query.type` could be an empty string `""` when sent from the client; we normalized `req.query.type || undefined` before Zod parsing so empty filters mean "all" while invalid strings still return `400`.
- **What I learned:** Treating empty query strings explicitly prevents subtle 400 errors between the React filter bar and Express route validation.

### 2026-12-03 – Lab 05: Custom Automations, Playwright MCP & US-05 (Comments)
- **Goal:** Create 2 reusable automations (`.claude/commands/test-and-fix.md` and read-only `.claude/agents/code-reviewer.md`), connect Playwright MCP (`.mcp.json`), write `docs/automations.md`, and build US-05 (Comments) using them.
- **Key prompt(s):** *"Create `/test-and-fix` command, read-only `code-reviewer` subagent, and `.mcp.json` for Playwright MCP. Then implement US-05 (Comments) and run the automations to verify."*
- **What the agent did:** Created the automation files and `docs/automations.md`, added the `Comment` model and `/api/posts/:id/comments` endpoints with Zod validation (1–300 chars), added the Comments UI panel, and wrote 4 API tests in `server/tests/comments.test.ts`.
- **What I checked:** Verified `code-reviewer` has no `Edit`/`Write` tools, verified `/test-and-fix` forbids editing tests, ran `npm run build` and `npm test` (21/21 passing).
- **What was wrong / what I changed:** Made sure `Comment` uses `onDelete: Cascade` on the `Post` relation so deleting a post does not fail with a foreign-key constraint error when comments exist.
- **What I learned:** Restricting subagent tools (least privilege) and capping retry loops are essential guardrails when automating coding workflows.

### 2026-12-09 – Lab 09: Production Readiness, Logging, Health Check & Runbook
- **Goal:** Prepare CampusLost for free-tier deployment (Vercel + Render + Neon PostgreSQL), add `GET /health` with DB connectivity check, add structured JSON request/error logging (`level: 30/40/50` + `requestId`), fail-fast env validation, and write `docs/runbook.md` and `docs/postmortem-drill.md`.
- **Key prompt(s):** *"Add GET /health checking DB connectivity (200 or 503), structured JSON logging with requestId (stack trace on server only), fail-fast env check, VITE_API_URL support, and PostgreSQL schema for Render deploy without breaking SQLite CI tests."*
- **What the agent did:** Added `server/src/logger.ts`, `server/src/env.ts`, `server/prisma/schema.postgresql.prisma`, updated `server/src/app.ts`, `server/src/index.ts`, `client/src/api.ts`, added `server/tests/health.test.ts`, and wrote `docs/runbook.md` and `docs/postmortem-drill.md`.
- **What I checked:** Ran `npm run build` and `npm test` (27/27 passing), verified `/health` checks `SELECT 1` and returns `X-Request-Id`, and confirmed client receives `{ error, requestId }` without stack traces.
- **What was wrong / what I changed:** Adding `requestId` to the `400` malformed-JSON response broke an existing exact `toEqual` assertion in `server/tests/security.test.ts`; updated it to `toMatchObject` asserting both `error` and `requestId`.
- **What I learned:** Keeping a dedicated PostgreSQL Prisma schema (`schema.postgresql.prisma`) lets production run on Neon/Render while local development and GitHub Actions CI stay fast and zero-config on SQLite.

---

## Final reflection (Session 10)
1. **How my way of working with the agent changed from Session 1 to Session 9:** Early on I treated the agent as a code generator; by Session 5 and Session 9 I treated it as a configurable teammate—encapsulating repeated workflows into `.claude/commands/test-and-fix.md` and read-only `.claude/agents/code-reviewer.md`, and enforcing guardrails through `CLAUDE.md` and CI.
2. **Where the agent saved time vs. cost time:** It saved significant time implementing US-05 Comments, structured JSON logging (`server/src/logger.ts`), and `docs/runbook.md`. It cost time when `npx prisma migrate dev --name init -w server` failed due to flag ordering and when `import.meta.env` initially lacked `client/src/vite-env.d.ts`, reminding me to always run `npm run build` locally before pushing.
3. **Parts I can explain line by line vs. where I need more care:** I can explain `server/src/index.ts`, `server/src/env.ts`, `server/src/logger.ts`, `server/prisma/schema.postgresql.prisma`, `.claude/` automations, and `docs/runbook.md` line by line. I am less familiar with CSS accessibility contrast math, which our Reviewer/QA teammates led in Lab 06.
4. **My personal rules for coding agents from now on:**
   - Enforce least privilege on subagents (no `Edit`/`Write` for reviewers).
   - Cap automated retry loops (max 3 attempts) and forbid editing test files to pass.
   - Always test README and build commands on a clean checkout.
   - Fail fast on missing environment variables; never ship hardcoded fallback secrets.
