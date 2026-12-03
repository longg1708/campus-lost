# AI Engineering Log – Lê Văn Minh Nhật (Team 10)

> Individual. File: `logs/le-van-minh-nhat.md` in the team repo. At least **one entry per week** from Session 3.
> The goal is to show that you **directed, checked and understood** the agent's work. Short and honest beats long and polished.

### 2026-12-03 – US-04: Mark Post as Resolved & Hide Resolved Toggle
- **Goal:** Implement US-04 from `docs/PRD.md`: allow marking a post as `resolved` (and reopening it), show a `Resolved` badge, and add a *Hide resolved* toggle in the UI.
- **Key prompt(s):** *"Implement US-04 from docs/PRD.md following CLAUDE.md. Add PATCH /api/posts/:id/status validated with Zod, a Resolved badge, a Mark as Resolved button, and a Hide resolved checkbox. Show plan first."*
- **What the agent did:** Added `PATCH /api/posts/:id/status` in `server/src/routes/posts.ts`, added `updatePostStatus()` in `client/src/api.ts`, and updated `client/src/App.tsx` and `client/src/styles.css` with the status badge, toggle button, and *Hide resolved* checkbox.
- **What I checked:** Ran `npm run build`, reviewed `git diff`, and tested both US-04 acceptance criteria by hand (marking a post resolved → reload confirms persistence; toggling *Hide resolved* hides resolved posts immediately).
- **What was wrong / what I changed:** When *Hide resolved* was checked, the status dropdown could still be set to `Resolved`, creating conflicting filter states. We disabled the status dropdown while *Hide resolved* is active and made *Clear* reset both controls together.
- **What I learned:** Checking interactions between two UI filter controls catches state conflicts that the agent misses on the first pass.

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
