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

## Final reflection (Session 10)
1. **How my way of working with the agent changed from Session 1 to Session 9:** I started by checking basic Git hygiene (`git status`, `.gitignore`), and by Session 7 I was using systematic security audits (Semgrep, `npm audit`, and targeted CWE prompts) to catch real vulnerabilities in AI-generated code rather than assuming agent output is safe by default.
2. **Where the agent saved time vs. cost time:** It helped implement 5 clean security fixes (removing fallback `JWT_SECRET`, CORS restriction, security headers, 401 token rejection, and pinning GitHub Actions to 40-char SHAs) plus regression tests quickly. It cost time when `npm audit` flagged upstream dev-only Prisma advisories that required manual triage and careful justification rather than blindly running `npm audit fix --force`.
3. **Parts I can explain line by line vs. where I need more care:** I can explain `server/src/middleware/auth.ts`, `server/src/app.ts` (CORS, headers, JSON error handling), `server/tests/security.test.ts`, `.github/workflows/ci.yml` Semgrep pinning, and `docs/security-report.md` line by line. I need to consult `client/src/styles/tokens.css` for detailed CSS layout tweaks.
4. **My personal rules for coding agents from now on:**
   - Never suppress security warnings (`// nosemgrep`)—fix the root cause and add a regression test.
   - Always check server-side ownership, secret handling, and CORS manually on every auth/API PR.
   - Pin third-party CI actions to immutable commit SHAs.
   - Inspect `git status` before every commit so `.env`, `*.db`, and build caches never leak.
