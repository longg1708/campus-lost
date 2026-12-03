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

### 2026-12-03 – Lab 04: TDD for US-03, E2E Test, Weak-Test Hunt & CI
- **Goal:** Set up Vitest + Supertest + Playwright + GitHub Actions CI, build US-03 (Auth & Ownership) test-first, grow the suite to ≥ 10 tests + 1 E2E, and fix at least one weak test.
- **Key prompt(s):** *"Implement US-03 so that the tests in server/tests/auth.test.ts pass. You must NOT modify the test files."*
- **What the agent did:** Committed failing tests in `server/tests/auth.test.ts` first, then implemented `User` model + `/api/auth/register`, `/api/auth/login`, and `403` ownership checks in `posts.ts`, added `server/tests/posts.test.ts`, `client/src/App.test.tsx`, `e2e/posts.spec.ts`, and `.github/workflows/ci.yml`.
- **What I checked:** Verified the TDD commit order (`test: US-03 acceptance tests (failing)` before implementation), confirmed 17 unit/API tests + 1 E2E test pass, and checked CI green on GitHub Actions.
- **What was wrong / what I changed (Weak-test hunt):** An initial draft test for invalid query params only asserted `expect(res.status).toBeDefined()` (which would pass even for a 500 crash) and another test checked only `res.status === 201` on register without verifying `passwordHash` was excluded and bcrypt-hashed in the database. We strengthened both assertions to check exact HTTP status (`400`/`201`), verify `passwordHash` is undefined in the JSON response, and confirm the DB hash starts with `$2`.
- **What I learned:** Weak assertions like `toBeDefined()` give a false sense of security; tests must assert exact status codes and real database side effects.

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
