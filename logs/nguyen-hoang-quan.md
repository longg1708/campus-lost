# AI Engineering Log – Nguyễn Hoàng Quân (Team 10)

> Individual. File: `logs/nguyen-hoang-quan.md` in the team repo. At least **one entry per week** from Session 3.
> The goal is to show that you **directed, checked and understood** the agent's work. Short and honest beats long and polished.

### 2026-12-03 – Code Review of US-02 and US-04 Pull Requests
- **Goal:** Review the PRs for US-02 (`feat/us-02-search-filter`) and US-04 (`feat/us-04-mark-resolved`) against `docs/PRD.md`, `CLAUDE.md`, and the Lab 03 diff-reading checklist.
- **Key prompt(s):** *"Summarize the changes in feat/us-02-search-filter and feat/us-04-mark-resolved and verify each PRD acceptance criterion."*
- **What the agent did:** Helped map each changed file to US-02 and US-04 acceptance criteria and checked for leftover `console.log` statements or hard-coded values.
- **What I checked:** Read every changed line in `server/src/routes/posts.ts`, `client/src/api.ts`, `client/src/App.tsx`, and `client/src/styles.css`; verified both PRs stay well under 400 changed lines.
- **What was wrong / what I changed:** Flagged that marking a post as `resolved` while *Hide resolved* is checked should immediately remove the card from the visible list without requiring a manual page reload; verified this was handled in `handleToggleStatus`.
- **What I learned:** Reviewing small, single-story PRs makes it much easier to catch UX edge cases before merging into `main`.

### 2026-12-03 – Lab 06: Mini Design System, Responsive UI & Accessibility Audit
- **Goal:** Create a mini design system (`client/src/styles/tokens.css`), refactor the MVP UI to use design tokens only, verify responsiveness at 375 px, audit and fix top 5 accessibility issues, and record role rotation in `README.md`.
- **Key prompt(s):** *"Create `client/src/styles/tokens.css` (primary, accent, neutrals, heading/body sizes, spacing scale), refactor `client/src/styles.css` to use tokens only, and audit `client/src` for accessibility issues (labels, roles, contrast, keyboard) and fix the top 5."*
- **What the agent did:** Added `client/src/styles/tokens.css`, refactored `client/src/styles.css` for 375 px responsiveness and `:focus-visible` outlines, upgraded `client/src/App.tsx` with explicit `htmlFor`/`id` labels, skip link, `<main>` landmark, `aria-labelledby`, `aria-expanded`, and updated `CLAUDE.md` and `README.md`.
- **What I checked:** Ran `npm run build` and `npm test` (21/21 passing), verified Playwright E2E locators remain intact, checked keyboard Tab navigation and 375 px layout.
- **What was wrong / what I changed:** Original muted text (`#9ca3af`) and date text had insufficient contrast (< 4.5:1) against white cards, and resolved cards used `opacity: 0.78` which lowered contrast further. Replaced them with `#475569` (`--color-text-muted`) and subtle surface/border tokens instead of opacity.
- **What I learned:** Using CSS opacity to style muted/resolved states often breaks WCAG AA contrast; semantic color tokens are much cleaner and more accessible.

---

## Final reflection (Session 10)
1. **How my way of working with the agent changed from Session 1 to Session 9:** As Reviewer and later QA/Test lead, I learned to separate what AI reviews well (missing status codes, Zod checks, edge-case tests) from what humans must review (UX flows, WCAG AA contrast, PRD scope, and cross-component state).
2. **Where the agent saved time vs. cost time:** Refactoring the entire UI onto `client/src/styles/tokens.css` with responsive 375 px rules and top 5 accessibility fixes was dramatically faster with the agent. It cost time when AI review suggested out-of-scope additions (like Redis caching) and when initial CSS used `opacity` on resolved cards, hurting text contrast.
3. **Parts I can explain line by line vs. where I need more care:** I can explain `client/src/styles/tokens.css`, `client/src/styles.css`, the accessibility attributes in `client/src/App.tsx`, and our Lab 08 review heuristics in `docs/review-comparison.md` line by line. I rely on our backend teammates' tests for Prisma migration internals.
4. **My personal rules for coding agents from now on:**
   - Keep PRs small (< 400 lines) so every reviewer can genuinely read every line.
   - Always audit UI changes at 375 px width and with keyboard-only `Tab` navigation.
   - Use semantic design tokens instead of ad-hoc colors or opacity hacks.
   - Verify every AI review suggestion against `docs/PRD.md` before accepting it.
