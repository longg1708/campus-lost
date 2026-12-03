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

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
