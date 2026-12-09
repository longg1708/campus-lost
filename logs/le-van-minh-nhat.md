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

## Final reflection (Session 10)
1. **How my way of working with the agent changed from Session 1 to Session 9:** Shifting to test-first (TDD) in Session 4 completely changed my workflow. Instead of asking the agent to write both code and tests together (which produced weak assertions like `toBeDefined()`), I learned to commit strict failing acceptance tests first and forbid the agent from modifying them.
2. **Where the agent saved time vs. cost time:** Setting up Vitest + Supertest + React Testing Library + Playwright + GitHub Actions CI took minutes instead of a full afternoon. It cost time when I had to audit and strengthen weak tests and catch conflicting UI filter states (*Hide resolved* vs. status dropdown) in US-04.
3. **Parts I can explain line by line vs. where I need more care:** I can explain all test files (`server/tests/auth.test.ts`, `posts.test.ts`, `comments.test.ts`, `security.test.ts`, `health.test.ts`, `client/src/App.test.tsx`, `e2e/posts.spec.ts`), `.github/workflows/ci.yml`, and US-04 status toggling line by line. I rely on our runbook for Render/Neon dashboard operations.
4. **My personal rules for coding agents from now on:**
   - Commit failing tests before implementation for every core feature.
   - Reject weak assertions (`toBeDefined()`, happy-path-only tests) during PR review.
   - Use role-based locators (`getByRole`, `getByLabel`) in E2E tests so UI styling refactors don't break tests.
   - Keep CI checks required on `main`.
