# AI Engineering Log – Tống Viết Huy (Team 10)

> Individual. File: `logs/tong-viet-huy.md` in the team repo. At least **one entry per week** from Session 3.
> The goal is to show that you **directed, checked and understood** the agent's work. Short and honest beats long and polished.

### 2026-12-03 – US-04: Endpoint Validation & Git Hygiene Check
- **Goal:** Verify that `PATCH /api/posts/:id/status` rejects invalid IDs and invalid status values with HTTP 400 and keep generated build cache files out of Git.
- **Key prompt(s):** *"Review the diff for US-04 for input validation, error handling, and unwanted tracked files."*
- **What the agent did:** Added `updateStatusSchema` (`z.enum(["open", "resolved"])`) and `parseId` checks in `server/src/routes/posts.ts`, and added `*.tsbuildinfo` to `.gitignore`.
- **What I checked:** Verified `git status` and `git diff` before commit, checked that `.env` and `dev.db` are never tracked, and confirmed `PATCH /api/posts/abc/status` returns `400` while missing IDs return `404`.
- **What was wrong / what I changed:** Running `tsc -b` generated `client/tsconfig.tsbuildinfo`, which got staged in the previous commit. We added `*.tsbuildinfo` to `.gitignore` and removed it from Git tracking.
- **What I learned:** Always inspect `git status` after a build before committing so compiler cache files do not pollute pull requests.

### 2026-12-09 – Lab 07: Security Audit, 4 Root-Cause Fixes & CI Semgrep Scan
- **Goal:** Run security audit on CampusLost, triage findings in `docs/security-report.md`, fix ≥ 3 real security issues at the root cause with regression tests, and add Semgrep + `npm audit` to CI and security rules to `CLAUDE.md`.
- **Key prompt(s):** *"Do a security review of this repository focusing on secrets, CORS, auth, XSS, and error handling. Fix the root causes with minimal changes and add regression tests."*
- **What the agent did:** Removed the hardcoded fallback JWT secret in `auth.ts`, restricted CORS to `CORS_ORIGIN` + added security headers and 100 KB body limit in `app.ts`, rejected tampered Bearer tokens with `401`, handled malformed JSON as `400`, added 4 tests in `server/tests/security.test.ts`, updated `.github/workflows/ci.yml`, `CLAUDE.md`, and wrote `docs/security-report.md`.
- **What I checked:** Verified every fix addresses the root cause (no `// nosemgrep` suppressions), ran `npm run build` and `npm test` (25/25 passing), and verified the 5 manual security checks (ownership 403, bcrypt hashing, no committed `.env`, no `dangerouslySetInnerHTML`, no leaked stack traces).
- **What was wrong / what I changed:** Initial `npm audit --audit-level=high` flagged transitive advisories in dev-only tooling; scoped CI audit to `npm audit --omit=dev --audit-level=high` and documented the triage justification in `docs/security-report.md`.
- **What I learned:** Security fixes must always be paired with regression tests and CI gates so vulnerabilities cannot silently reappear in later PRs.

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
