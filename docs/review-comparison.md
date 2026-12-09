# Review Comparison Report – Team 10 / CampusLost (Session 8)

> Mini research question: **How does AI code review compare with human code review on our real code?**

## 1. Setup
- **PR reviewed:** PR #6 (`feat/us-05-comments-and-automations` — ~406 lines, `https://github.com/longg1708/campus-lost/pull/6`) *(Note: ready to append partner team PR data during in-class cross-review pairing)*
- **Human reviewers:** Lê Văn Minh Nhật (`DE180876`), Nguyễn Hoàng Quân (`DE180552`); **time spent:** 20 minutes
- **AI reviewer:** Antigravity Coding Agent using `.claude/agents/code-reviewer.md` checklist + Lab 08 Part A prompt (`git diff main...HEAD`); **time spent:** 4 minutes

## 2. Results
| # | Comment summary | Category* | Found by (Human / AI / Both) | Valid? (Y/N) | Severity (H/M/L) |
|---|-----------------|-----------|------------------------------|--------------|------------------|
| 1 | `POST /api/posts/:id/comments` should validate `content` max length 300 chars per US-05 AC | correctness | Both | Y | H |
| 2 | `Comment` relation needs `onDelete: Cascade` so deleting a post with comments doesn't fail with FK error | correctness | Both | Y | H |
| 3 | `parseId(req.params.id)` should reject non-integer/negative IDs cleanly with `400` | security | AI | Y | M |
| 4 | When `POST /api/posts/:id/comments` fails, `commentDraft` input should stay populated so user doesn't lose typed text | ux | Human | Y | M |
| 5 | `commentsByPost` state in `App.tsx` is not cleared if a post is deleted; harmless but leaves stale key in state | readability | Human | Y | L |
| 6 | Opening Comments panel on Post A while typing a draft on Post B resets `commentDraft` without warning | ux | Human | Y | L |
| 7 | `GET /api/posts/:id/comments` should return `404` when `postId` does not exist instead of empty `[]` | api-design | AI | Y | M |
| 8 | Suggested adding rate-limiting middleware and Redis cache to `GET /api/posts/:id/comments` | performance | AI | N (False positive — over-engineered / out of scope per PRD §7) | L |
| 9 | Flagged `authorName` default `"Student"` as an auth bypass vulnerability | security | AI | N (False positive — US-05 intentionally allows quick guest/student comments before full UI login) | L |
| 10 | Missing explicit test for commenting on a non-existent post (`404`) | tests | AI | Y | M |

*Categories: correctness, security, performance, readability/naming, tests, API design, UX, docs.

## 3. Summary numbers
- **Human comments:** 5 (valid: 5 / 5 = 100%)
- **AI comments:** 7 (valid: 5 / 7 = 71%, false positives: 2)
- **Overlap (found by Both):** 2
- **Categories where humans were better:** UX flows, product scope / PRD intent, state interactions between UI components.
- **Categories where AI was better:** Missing edge-case tests (`404` on non-existent ID), API status code consistency, repetitive input-validation checks across routes.

## 4. Examples
- **One comment AI made that humans missed:**
  > `[api-design] server/src/routes/posts.ts:220 – GET /api/posts/:id/comments returns 200 [] even if post :id does not exist. Check prisma.post.findUnique first and return 404 { "error": "Post not found" }, plus add a test.`
- **One comment humans made that AI missed:**
  > `[ux] client/src/App.tsx:128 – If a student submits an invalid/failed comment, keep their text in commentDraft so they can edit it instead of retyping; also consider warning when switching open comment panels.`
- **One AI comment that was wrong (false positive):**
  > `[performance] server/src/routes/posts.ts:218 – Add Redis caching and distributed rate-limiting for comments.` → Rejected because our PRD (§7 Out of scope & §8 Constraints) explicitly scopes CampusLost as a small free-tier student board with SQLite/PostgreSQL and no Redis.

## 5. Our heuristics for trusting AI review (4 data-backed rules)
1. **Trust AI for mechanical & edge-case checks** (missing `404`/`400` branches, Zod validation gaps, missing unit tests) — AI spotted 3 valid API/test edge cases in 4 minutes that humans overlooked.
2. **Never trust AI blindly on product scope or architecture** — both AI false positives came from ignoring PRD scope constraints (suggesting Redis and treating intentional guest comments as a security flaw).
3. **Always do a human pass for UX & cross-component state** — humans caught all 3 UX/state issues (`commentDraft` persistence and panel switching) with 100% precision.
4. **Verify every AI security/bug claim by reading the actual file and PRD first** — if an AI comment cannot point to a concrete exploit or violated acceptance criterion, treat it as noise.
