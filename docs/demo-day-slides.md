# Demo Day Slides & Q&A Prep – CampusLost (Team 10)

> Export these **8 slides** to PDF (`docs/demo-day.pdf`) using Google Slides / PowerPoint / Canva.
> Format: **7-minute Demo + 5-minute Panel Q&A** (every member answers ≥ 1 question).

---

## 8-Slide Deck Content

### Slide 1 – Problem & User (0:00 – 0:45 | Presenter: Tống Viết Huy)
- **Title:** CampusLost – Never Lose Track of Lost Items on Campus
- **Who:** University students (years 1–4) on campus.
- **Pain:** Lost-and-found notices are scattered across Facebook/Zalo groups, buried within hours, unsearchable by category/status, and rarely marked resolved.
- **Evidence:** Team members wasted 15–30 min scrolling group chats and still missed notices.

### Slide 2 – Solution (0:45 – 1:15 | Presenter: Tống Viết Huy)
- **One-sentence value prop:** A fast, structured, mobile-friendly campus board to post, search, smart-match, comment on, and resolve lost-and-found items in seconds.
- **Core features (100% live on the web UI):**
  - Balanced 2-column dashboard with live **Summary Stats Bar** (Total, Lost, Found, Resolved) & **4-per-page pagination**.
  - **Student Register / Sign In / Logout Modal** enforcing **`@fpt.edu.vn`** emails (`bcrypt` + JWT), instant UI + server `403` ownership protection, and floating toast notifications (zero browser `alert/confirm`).
  - Full **CRUD Posts**, English + Vietnamese **Search & Filter**, *Mark as Resolved* + *Hide resolved*.
  - **Smart Match Lost ↔ Found** (`GET /api/posts/:id/matches`) suggesting opposite-type items by category & keywords.
  - Per-post **Comments** (add & delete) to coordinate pickup.
- *(Visual: Screenshot of live `https://campus-lost-five.vercel.app` on desktop + 375 px mobile)*

### Slide 3 – Live Demo (1:15 – 3:30 | Driver: Nguyễn Lê Tiểu Long)
- **URL:** `https://campus-lost-five.vercel.app` *(open 10 minutes before demo so Render wakes up!)*
- **Live flow (every step works directly on the UI):**
  1. Click **Register** → show `@fpt.edu.vn` email validation → sign up as User A → create a *Lost* post (`"Thẻ sinh viên DE191106"`, `ID Card`, `Thư viện tầng 2`) → stats bar updates live; F5 reload confirms Neon PostgreSQL persistence.
  2. Click **Smart Match** on the Lost post → shows matching open *Found* posts with match reasons (`Same category`, `Matching keywords`) without stretching adjacent cards.
  3. Add a **Comment** under the post (shows signed-in author name) and delete a test comment.
  4. Click **Logout** → **Register** as User B (`@fpt.edu.vn`) → try clicking **Edit** or **Delete** on User A's post → blocked immediately with a floating red **`Forbidden`** toast (and verified `403` on the server).
  5. Log back in as User A → click **Mark as Resolved** → toggle **Hide resolved** → show `https://campus-lost-api-wbe3.onrender.com/health` (`{"status":"ok","db":"ok"}`).
- *(Backup: 2-minute screen recording ready in case Wi-Fi fails.)*

### Slide 4 – Architecture (3:30 – 4:15 | Presenter: Trần Hồng Quân)
- **Diagram:** `Browser/Mobile` → **Vercel** (React 19 + Vite + TS) → **Render** (Node + Express + TS + Zod) → **Neon** (PostgreSQL, Singapore) + **Render JSON Logs**.
- **Smart design choice:** Dual Prisma schemas (SQLite for fast zero-config local/CI tests; PostgreSQL for production).

### Slide 5 – How We Worked with Coding Agents (4:15 – 5:15 | Presenter: Nguyễn Lê Tiểu Long)
- **Context:** `docs/PRD.md` (5 Must stories, Given/When/Then) + `CLAUDE.md` (< 60 lines, updated weekly).
- **Workflow:** Plan → Build → Verify, small single-story PRs, TDD (`test` commit before `feat` commit).
- **Automations (Lab 05):** `/test-and-fix` (forbids editing tests, max 3 retries), read-only `code-reviewer` subagent (no `Edit`/`Write`), Playwright `.mcp.json`.
- **What went wrong & how we caught it:** SQLite `LIKE` failed Vietnamese case-insensitive search (`"Thẻ"` vs `"thẻ"`); AI review produced 2 out-of-scope false positives (Redis); agent's 1st guess on Bug 5 missed `Object.assign(DEFAULT_TASK, ...)` mutation.

### Slide 6 – Quality: Tests, Security & Ops (5:15 – 6:15 | Presenters: Lê Văn Minh Nhật & Nguyễn Hoàng Quân)
- **Testing & CI:** **32 unit/API tests + 1 Playwright E2E** (33 total) passing; required `test` CI check on `main`.
- **Security (Lab 07):** 5 root-cause fixes (removed hardcoded JWT fallback, restricted CORS + security headers + 100 KB cap, 401 on tampered token, 400 on bad JSON, pinned GitHub Actions to 40-char SHAs → **Semgrep 0 findings**).
- **Accessibility & Ops:** Design tokens (`tokens.css`), 375 px responsive, WCAG AA contrast, `/health` DB check, JSON logs (`level: 50`), 11-min Incident Drill postmortem.

### Slide 7 – Team & Contributions (6:15 – 6:40 | Presenter: Nguyễn Hoàng Quân)
- Table of all 5 members, rotated roles (Sessions 1–6 → Sessions 7–10), and key PRs authored/reviewed (PR #1–#12).

### Slide 8 – Future Roadmap (Post-Course / EXE101) (6:40 – 7:00 | Presenter: Tống Viết Huy)
- *(Future enhancements NOT in v1.0, planned if continued into EXE101):* photo upload to Cloudflare R2/Supabase Storage, email notification when a Smart Match appears, and 30-day auto-archive of resolved posts.
- Ready to pilot for FPT University Da Nang students as an EXE101 campus utility product.

---

## Individual Q&A Prep Sheet (5 Sample Panel Questions)

1. **"Open the file for the feature you built. Walk us through what happens when the user clicks Save / Create Post."**
   - `client/src/App.tsx` (`handleSubmit`) calls `createPost(form)` in `client/src/api.ts`, which sends `POST ${VITE_API_URL}/api/posts` with JSON body.
   - `server/src/routes/posts.ts` runs `optionalAuth`, validates the body with `createPostSchema` (Zod) — returning `400 { error }` if invalid — then inserts into PostgreSQL via `prisma.post.create(...)` and returns `201`. React prepends the new post to state.
2. **"Why is ownership checked on the server and not only on the client?"**
   - Any attacker can bypass the React UI using `curl` or Postman and send `DELETE /api/posts/1` directly. Checking `existing.ownerId !== req.user?.id` on the server (`server/src/routes/posts.ts`) guarantees `403 Forbidden` regardless of the client.
3. **"Show us a PR you reviewed. What did you ask the author to change?"**
   - On PR #6 (`US-05 Comments`), we checked `onDelete: Cascade` on `Comment` so deleting a post does not throw a foreign-key error, and required `GET /api/posts/:id/comments` to return `404` for non-existent posts instead of `[]`.
4. **"What did the agent get wrong in your feature, and how did you notice?"**
   - Three concrete examples: (a) SQLite `LIKE` was case-sensitive on Vietnamese `"Thẻ"` vs `"thẻ"`; (b) Express v5 typed `req.params.id` as `string | string[]`, caught by `tsc`; (c) Semgrep caught mutable `@v4` tags in `ci.yml`, which we pinned to 40-char commit SHAs.
5. **"If `/api/posts` suddenly returned 500 in production, what would you check first?"**
   - Follow `docs/runbook.md`: (1) hit `GET /health` to see if `db: "unreachable"` (`503`); (2) filter Render stdout logs by `"level":50` and match the `requestId`; (3) check recent deploys/env changes (`DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`); (4) mitigate first (rollback or fix env), then confirm `/health` returns `200`.
