# Final Report – CampusLost (Team 10)

- **Repository:** https://github.com/longg1708/campus-lost
- **Live Frontend (Vercel):** https://campus-lost-five.vercel.app
- **Live Backend (Render):** https://campus-lost-api-wbe3.onrender.com
- **Health Check:** https://campus-lost-api-wbe3.onrender.com/health
- **Release Tag:** `v1.0`

---

## 1. Problem & Users
- **Target users:** University students (years 1–4) studying and living on campus who frequently lose or find personal items (student ID cards, keys, water bottles, chargers, earphones).
- **Pain point & evidence:** Students currently post lost-and-found notices across dozens of unofficial Facebook and Zalo groups. Posts get buried within hours, cannot be filtered by item type (`Lost`/`Found`), category, or status (`Open`/`Resolved`), and are rarely updated once items are returned. Team members personally experienced spending 15–30 minutes scrolling through unrelated messages and still missing notices.

## 2. Solution
**CampusLost** is a structured, mobile-friendly campus lost-and-found web application implementing all 5 Must user stories from [docs/PRD.md](PRD.md):
- **US-01 (CRUD Posts):** Create, view, edit, and delete lost/found posts with Zod validation (`400 { "error": "..." }`).
- **US-02 (Search & Filter):** Filter by type (`Lost`/`Found`), status (`Open`/`Resolved`), and case-insensitive English + Vietnamese keyword search.
- **US-03 (Student Auth & Ownership):** Centered Register/Sign In/Logout modal enforcing `@fpt.edu.vn` student emails with bcrypt-hashed passwords and JWT tokens; both the UI (instant block + floating toast) and server (`403 Forbidden`) prevent non-owners from editing, resolving, or deleting someone else's post.
- **US-04 (Mark as Resolved):** One-click status toggle (`Open` ↔ `Resolved`), *Hide resolved* filter, live **Summary Stats Bar** (Total, Lost, Found, Resolved), custom Delete Confirmation modal (zero native browser `alert/confirm`), and 4-per-page pagination.
- **US-05 (Comments & Smart Match):** Expandable per-post comment thread (create & delete, 1–300 chars) and **Smart Match Lost ↔ Found** (`GET /api/posts/:id/matches`) automatically suggesting opposite-type items by category and keyword overlap.

*(Screenshots of the live production UI on desktop and 375 px mobile are included in our Demo Day deck and `Lab_06`/`Lab_09` submission folders.)*

## 3. Architecture
```mermaid
flowchart LR
  U["Student Browser / Mobile"] --> FE["Frontend: React 19 + Vite + TypeScript (Vercel)"]
  FE -- "HTTPS REST API (VITE_API_URL)" --> BE["Backend: Node.js + Express + TS + Zod (Render)"]
  BE -- "Prisma ORM (PostgreSQL)" --> DB["Managed PostgreSQL (Neon, Singapore)"]
  BE -- "JSON stdout logs (level 30/40/50)" --> LOG["Render Log Viewer"]
```

**Key design decisions:**
- **npm workspaces monorepo (`client/`, `server/`):** Keeps frontend, backend, tests, docs, and CI in one cohesive repository.
- **Dual Prisma schemas (`schema.prisma` SQLite for local/CI + `schema.postgresql.prisma` for Render/Neon):** Gives zero-config, fast local & GitHub Actions testing while running on managed PostgreSQL in production.
- **Design tokens (`client/src/styles/tokens.css`):** Plain CSS with WCAG AA contrast (≥ 4.5:1) and 375 px mobile responsiveness without heavy UI framework bloat.

## 4. AI-Native Workflow
- **Context Engineering (`CLAUDE.md` + `docs/PRD.md`):** Maintained `CLAUDE.md` under 60 lines with exact commands, folder conventions, Zod/error standards, design-token rules, and security rules; updated it every week whenever the agent made a wrong assumption.
- **Plan → Build → Verify:** Every multi-file feature started with an explicit plan before editing code, followed by small single-story PRs (< 400 lines where practical) and manual `git diff` review.
- **Automations (Lab 05 – [docs/automations.md](automations.md)):**
  - `.claude/commands/test-and-fix.md`: Automated test-fix loop strictly forbidden from editing test files, capped at 3 retries.
  - `.claude/agents/code-reviewer.md`: Read-only subagent (`Read, Grep, Glob, Bash` — no `Edit`/`Write`) reviewing branch diffs against `docs/PRD.md` and `CLAUDE.md`.
  - `.mcp.json`: Project-scoped Playwright MCP server (`@playwright/mcp@latest`).
- **What worked well:** TDD with the agent (writing failing tests first in Lab 04 prevented the agent from guessing requirements), small PRs, and automated CI gates.
- **What did not work automatically:** SQLite `LIKE` was case-sensitive on Vietnamese Unicode (`"Thẻ"` vs `"thẻ"`), AI code review produced 2 out-of-scope false positives (e.g. suggesting Redis), and the agent's first hypothesis on Bug 5 in Lab 08 missed the shared `DEFAULT_TASK` mutation. Human verification caught all of these.

## 5. Quality
- **Testing & CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)):**
  - **32 unit & API tests** passing (`server`: 7 auth incl. `@fpt.edu.vn` + 8 posts + 4 comments + 4 security + 2 health + 4 smart-match/delete-comment; `client`: 3 React Testing Library tests) + **1 Playwright E2E test** (`e2e/posts.spec.ts`) using role-based locators (33 automated tests total; 47 test cases documented in [docs/test-cases.md](test-cases.md)).
  - Required `test` status check enforced on `main` branch protection.
  - US-03 built strictly **test-first (TDD)** with `test: US-03 acceptance tests (failing)` committed before implementation.
- **Security ([docs/security-report.md](security-report.md)):**
  - Fixed **5 real security issues** at the root cause: removed hardcoded fallback `JWT_SECRET`, restricted CORS to `CORS_ORIGIN` + security headers + 100 KB body cap, rejected tampered Bearer tokens with `401`, handled malformed JSON as `400` without stack traces, and pinned GitHub Actions to immutable 40-char commit SHAs (**Semgrep: 3 blocking → 0 findings**).
  - Automated Semgrep (`security` job) and `npm audit --omit=dev --audit-level=high` in CI.
- **Code Review ([docs/review-comparison.md](review-comparison.md) & [docs/bug-hunt.md](bug-hunt.md)):**
  - Empirical Human vs. AI review comparison (Human: 5/5 valid; AI: 5/7 valid, 2 false positives) yielding 4 data-backed heuristics, plus 5/5 seeded bugs solved systematically in Bug Hunt.

## 6. Deployment & Operations
- **Live URLs:** Frontend on Vercel (`https://campus-lost-five.vercel.app`), Backend on Render (`https://campus-lost-api-wbe3.onrender.com`), PostgreSQL on Neon (Singapore).
- **Observability & Runbook ([docs/runbook.md](runbook.md)):** `GET /health` verifies DB connectivity (`SELECT 1`, returning `200` or `503`), structured JSON request/error logs with `requestId` (`level: 30/40/50`), fail-fast env validation on startup, and documented rollback procedures.
- **Incident Drill ([docs/postmortem-drill.md](postmortem-drill.md)):** Practiced diagnosing a production DB credential outage using `/health` (`503`) and sanitized `"level":50` logs, restoring service in 11 minutes and adding smoke-test action items.

## 7. Team Contribution
| Member | Student ID | Roles (S1–S6 → S7–S10) | Main Features & Docs Owned | PRs Authored / Reviewed |
|--------|-----------|------------------------|----------------------------|-------------------------|
| Nguyễn Lê Tiểu Long | DE191106 | Product/Spec owner → Tech lead | Problem Statement, PRD, US-02 Search/Filter, Lab 08 Review & Bug Hunt, Production Deploy | PR #1, #2, #3, #9, #10, #11 |
| Trần Hồng Quân | DE180166 | Tech lead → Security & DevOps lead | Scaffold & US-01 CRUD, PR template, Lab 05 Automations & US-05 Comments, Lab 09 Runbook/Ops | PR #1, #6, #10 / Reviewed #3, #5 |
| Lê Văn Minh Nhật | DE180876 | QA/Test lead → Reviewer | US-04 Mark Resolved, Lab 04 TDD US-03 Auth + 17 Tests + Playwright E2E + CI, Weak-test hunt | PR #4, #5 / Reviewed #6, #7, #8 |
| Tống Viết Huy | DE180940 | Security & DevOps lead → Product/Spec owner | Git hygiene, Lab 07 Security Audit & 5 Root-Cause Fixes, Semgrep CI, Security Report | PR #8 / Reviewed #4, #9, #10 |
| Nguyễn Hoàng Quân | DE180552 | Reviewer → QA/Test lead | Cross-PR diff reviews, Lab 06 Design Tokens (`tokens.css`), Responsive 375 px & Top 5 a11y fixes | PR #7 / Reviewed #3, #4, #5, #6 |

## 8. Lessons Learned & Next Steps
- **What we would do differently:** Set up Vitest + Supertest and strict `CORS_ORIGIN` / env validation from Session 2 instead of retrofitting them in Sessions 4 and 7; pin GitHub Actions to commit SHAs from day one.
- **Next steps & EXE101 potential (future roadmap beyond v1.0):** Add photo upload via Cloudflare R2/Supabase Storage, email notifications when a Smart Match appears, and auto-archiving of resolved posts after 30 days — making CampusLost ready to pilot for FPT University Da Nang students in EXE101.
