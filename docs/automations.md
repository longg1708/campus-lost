# Agent Automations – CampusLost (Team 10)

> Lab 05 write-up documenting our reusable coding-agent automations and MCP setup.

---

## 1. Custom Slash Command: `/test-and-fix`

- **File:** `.claude/commands/test-and-fix.md`
- **Goal:** Replaces the repeated manual loop of running `npm test`, reading Vitest failure stack traces, copying them back to the agent, reminding it not to edit test files, and re-running tests.
- **Design:**
  - **Type:** Custom slash command (Markdown prompt with YAML frontmatter).
  - **Inputs:** Optional `[test file or pattern]` passed via `$ARGUMENTS` (e.g. `/test-and-fix server/tests/comments.test.ts`).
  - **Outputs:** One-line pass summary, or a structured table of failures, root-cause fixes, modified files, and unresolved items.
  - **Tools allowed:** Standard project read/edit/Bash tools, restricted by explicit prompt rules to source directories only.
- **How to run it:**
  - In Claude Code: `/test-and-fix` or `/test-and-fix server/tests/comments.test.ts`
  - In Antigravity: *"Follow `.claude/commands/test-and-fix.md` on `server/tests/comments.test.ts`."*
- **Before vs. after:**
  - *Before:* ~6–10 minutes per failing test cycle (manually running tests, pasting errors, reminding the agent not to weaken assertions).
  - *After:* ~1–2 minutes with consistent summary output and zero accidental edits to test files.
- **Safety:**
  - Strictly forbidden from editing `server/tests/`, `*.test.ts(x)`, or `e2e/` (prevents the agent from "cheating" by weakening assertions).
  - Capped at **3 iterations** to prevent infinite retry loops and runaway token usage.

---

## 2. Read-Only Subagent: `code-reviewer`

- **File:** `.claude/agents/code-reviewer.md`
- **Goal:** Replaces the repeated pre-PR self-review prompt ("read `git diff main...HEAD`, check against `docs/PRD.md` and `CLAUDE.md`, look for missing validation, weak tests, or leaked secrets").
- **Design:**
  - **Type:** Subagent with isolated context and a restricted toolset.
  - **Inputs:** Current Git branch diff (`git diff main...HEAD`), `docs/PRD.md`, and `CLAUDE.md`.
  - **Outputs:** Prioritised list of `[HIGH|MED|LOW] file:line – problem – suggested fix` findings and a final `Ready for PR: yes/no` verdict.
  - **Tools allowed:** `Read, Grep, Glob, Bash` (deliberately excludes `Edit` and `Write`).
- **How to run it:**
  - In Claude Code: *"Use the `code-reviewer` subagent on my branch."*
  - In Antigravity: Delegate to a read-only `research` subagent with `.claude/agents/code-reviewer.md` instructions.
- **Before vs. after:**
  - *Before:* ~10 minutes writing review prompts and manually checking conventions; reviewer agent sometimes started editing files unexpectedly.
  - *After:* ~2 minutes for a structured checklist review with zero unintended file modifications.
- **Safety:**
  - **Least privilege:** `Edit` and `Write` tools are omitted from `tools:` in the subagent frontmatter, and the system prompt explicitly forbids modifying or deleting any files.

---

## 3. MCP Server: Playwright MCP

- **File:** `.mcp.json` (project scope, committed to Git so all 5 team members share the same config)
- **Goal:** Lets the coding agent open `http://localhost:5173` in a real browser, interact with the CampusLost UI (create a post, post a comment, verify updates), and capture screenshots without manual browser clicking.
- **Design:**
  - **Type:** External MCP server (`@playwright/mcp@latest`, official Microsoft Playwright package).
  - **Inputs:** Browser navigation, click/fill actions, accessibility tree snapshots.
  - **Outputs:** DOM/accessibility state and screenshots of the live UI.
- **How to run it:**
  - Configured via `.mcp.json` (equivalent to `claude mcp add --scope project playwright -- npx @playwright/mcp@latest`).
  - Prompt: *"Start the dev server, use Playwright tools to open `http://localhost:5173`, add a comment on a post, and verify it appears under the post."*
- **Before vs. after:**
  - *Before:* Manual browser clicking + copying console errors back to the agent (~5–8 minutes per UI flow).
  - *After:* Automated UI verification in ~1 minute with direct access to console errors and DOM state.
- **Safety:**
  - Only uses the official `@playwright/mcp` package (no third-party unverified MCP servers).
  - Used strictly against `http://localhost:5173` in local dev, never against production credentials or external private sites.
