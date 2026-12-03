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

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
