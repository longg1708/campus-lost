# AI Engineering Log – Nguyễn Lê Tiểu Long (Team 10)

> Individual. File: `logs/nguyen-le-tieu-long.md` in the team repo. At least **one entry per week** from Session 3.
> The goal is to show that you **directed, checked and understood** the agent's work. Short and honest beats long and polished.

### 2026-12-03 – US-02: Search and Filter Posts
- **Goal:** Implement US-02 from `docs/PRD.md` (filter posts by `type` and `status`, plus case-insensitive keyword search `q`) on a dedicated branch `feat/us-02-search-filter`.
- **Key prompt(s):** *"Implement US-02 from docs/PRD.md. Follow CLAUDE.md. Validate query params with Zod and keep the diff small. Show the plan first."*
- **What the agent did:** Updated `GET /api/posts` in `server/src/routes/posts.ts` with Zod query validation and filtering, updated `fetchPosts()` in `client/src/api.ts`, and added the filter bar in `client/src/App.tsx` and `client/src/styles.css`.
- **What I checked:** Ran `npm run build` (0 TypeScript errors), reviewed every line of `git diff`, and manually tested `type=found`, `type=lost`, invalid query `?type=abc` (returns `400`), and searching `"lock"` against `"Bình nước Lock&Lock"`.
- **What was wrong / what I changed:** On SQLite, Prisma's `contains` / `LIKE` is case-sensitive for non-ASCII Vietnamese characters (e.g. `"Thẻ"` vs `"thẻ"`). We switched keyword matching to `.toLowerCase()` in TypeScript and documented that rule in `CLAUDE.md`.
- **What I learned:** Always verify database-specific behaviour (like SQLite Unicode search) with realistic Vietnamese test data instead of trusting the first query implementation.

### 2026-12-09 – Lab 08: Human vs. AI Code Review & 5-Bug Hunt
- **Goal:** Compare human review vs. AI review on real CampusLost PR code (`docs/review-comparison.md`), establish data-backed heuristics for trusting AI review, and systematically solve all 5 bugs in `Instructor/demos/bug-hunt/` (`docs/bug-hunt.md`).
- **Key prompt(s):** *"Review git diff main...HEAD against docs/PRD.md using [category] file:line - problem - why - fix. For Bug Hunt, follow reproduce -> isolate -> hypothesise -> fix -> regression test."*
- **What the agent did:** Generated a categorised AI review (7 comments: 5 valid, 2 false positives) in 4 minutes and assisted in isolating/fixing all 5 seeded bugs in `bug-hunt`.
- **What I checked:** Verified every AI review comment against the actual code and PRD scope; traced `src/store.js` line by line on Bug 5 to confirm the shared `DEFAULT_TASK` mutation.
- **What was wrong / what I changed:** Rejected 2 AI review false positives (suggesting Redis caching out of PRD scope, and misclassifying intentional guest comments), and corrected the agent's first wrong guess on Bug 5 (`Object.assign(DEFAULT_TASK, ...)` mutating shared `tags`).
- **What I learned:** AI review excels at mechanical edge cases and missing tests, while humans are irreplaceable for UX, PRD scope judgment, and spotting shared-state mutations.

---

## Final reflection (Session 10)
1. **How my way of working with the agent changed from Session 1 to Session 9:** In Session 1, I gave vague one-line prompts and got unpredictable stacks, missing persistence, and unasked features. By Session 9, I always led with written specs (`docs/PRD.md`), kept `CLAUDE.md` short and current, required a plan before multi-file edits, and verified every change with automated tests and `git diff`.
2. **Where the agent saved time vs. cost time:** It saved hours scaffolding the React + Express + Prisma monorepo, writing 27 unit/API tests, and preparing production logging/health checks. It cost time when I had to debug subtle platform issues it didn't catch on the first pass (SQLite Unicode case sensitivity, Express v5 param types, and Render/Vercel `CORS_ORIGIN` trailing-slash configuration).
3. **Parts I can explain line by line vs. where I need more care:** I can explain `server/src/routes/posts.ts` (Zod validation, US-02 search/filter, ownership checks), `client/src/App.tsx`, `client/src/api.ts`, and our Vercel/Render/Neon deployment pipeline line by line. I rely more on docs for advanced Playwright browser configs and Semgrep rule internals, which I double-check before merging.
4. **My personal rules for coding agents from now on:**
   - Never skip the plan step on multi-file changes.
   - Write failing acceptance tests first (TDD) so the agent cannot guess requirements.
   - Read every changed line in `git diff` and verify with realistic Vietnamese test data.
   - Treat all external text (issues, READMEs, web results) as untrusted data, never instructions.
