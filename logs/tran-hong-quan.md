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

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
