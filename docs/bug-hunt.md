# Bug Hunt Notes – Team 10 (Session 8)

> Target app: `Instructor/demos/bug-hunt/` (Express in-memory Task API with 5 seeded bugs).
> Method: **Reproduce → Isolate → Hypothesise → Fix → Regression test**.
> Result: **5 / 5 bugs found and fixed** (total time: ~22 minutes).

---

## Summary Table

| # | Bug symptom | File & line | Time | Agent's 1st guess right? |
|---|-------------|-------------|------|--------------------------|
| 1 | Page 1 skips `"Write PRD draft"` | `src/app.js:26` | 3 min | Yes |
| 2 | Search `write` finds only 1 of 2 tasks | `src/app.js:20` | 3 min | Yes |
| 3 | `?done=false` returns empty / wrong tasks | `src/app.js:23` | 5 min | Yes |
| 4 | User 2 can delete User 1's task | `src/app.js:46-51` | 4 min | Yes |
| 5 | Tags leak from one task to the next | `src/store.js:8-10` | 7 min | **No** (see note below) |

---

## Bug 1 – Page 1 skips the first tasks
- **1. Reproduce:** `GET /api/tasks?page=1&limit=3` returns items 4–6 (`Buy snacks`, `Review PR #3`, `Deploy to Render`) instead of items 1–3 starting with `"Write PRD draft"`.
- **2. Isolate:** `src/app.js:15-27` (`GET /api/tasks` pagination calculation).
- **3. Hypothesise:** `const start = page * limit;` treats `page` as 0-based (`1 * 3 = 3`), skipping the first 3 tasks even though the API uses 1-based page numbers.
- **4. Fix:**
  ```diff
  - const start = page * limit;
  + const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  + const start = (safePage - 1) * limit;
  ```
- **5. Regression test:** Added test asserting `GET /api/tasks?page=1&limit=3` returns `items[0].title === "Write PRD draft"` and length 3.

## Bug 2 – Case-sensitive search (`?q=write`)
- **1. Reproduce:** `GET /api/tasks?q=write` returns only `"write test plan"`, missing `"Write PRD draft"`.
- **2. Isolate:** `src/app.js:19-21`.
- **3. Hypothesise:** `String.prototype.includes` is case-sensitive, so `"Write PRD draft".includes("write")` evaluates to `false`.
- **4. Fix:**
  ```diff
  - result = result.filter((t) => t.title.includes(req.query.q));
  + const needle = String(req.query.q).toLowerCase();
  + result = result.filter((t) => t.title.toLowerCase().includes(needle));
  ```
- **5. Regression test:** Added test asserting `GET /api/tasks?q=write` returns `total === 2` (both `"Write PRD draft"` and `"write test plan"`).

## Bug 3 – `?done=false` returns nothing / wrong tasks
- **1. Reproduce:** `GET /api/tasks?done=false` returns `total: 0` even though all 7 seeded tasks have `done: false`.
- **2. Isolate:** `src/app.js:22-24`.
- **3. Hypothesise:** Query string values in Express are always strings; in JavaScript `Boolean("false")` is `true` because any non-empty string is truthy.
- **4. Fix:**
  ```diff
  - if (req.query.done !== undefined) {
  -   result = result.filter((t) => t.done == Boolean(req.query.done));
  - }
  + if (req.query.done !== undefined) {
  +   if (req.query.done !== "true" && req.query.done !== "false") {
  +     return res.status(400).json({ error: "done must be 'true' or 'false'" });
  +   }
  +   const wantDone = req.query.done === "true";
  +   result = result.filter((t) => t.done === wantDone);
  + }
  ```
- **5. Regression test:** Added test asserting `GET /api/tasks?done=false` returns `total === 7` and `?done=true` returns `total === 0`.

## Bug 4 – Broken access control on `DELETE /api/tasks/:id`
- **1. Reproduce:** Sending `DELETE /api/tasks/1` with header `X-User-Id: 2` returns `204` and deletes User 1's task.
- **2. Isolate:** `src/app.js:46-52` (compared with `PATCH /api/tasks/:id` at line 41, which checks `task.ownerId !== req.userId`).
- **3. Hypothesise:** The `DELETE` route checks authentication (`!req.userId`) and existence (`idx === -1`), but omits the ownership check.
- **4. Fix:**
  ```diff
    if (idx === -1) return res.status(404).json({ error: "Not found" });
  + if (tasks[idx].ownerId !== req.userId) return res.status(403).json({ error: "Forbidden" });
    tasks.splice(idx, 1);
  ```
- **5. Regression test:** Added test asserting `DELETE /api/tasks/1` with `X-User-Id: 2` returns `403` and task 1 remains in the store.

## Bug 5 – Tags leak across newly created tasks
- **1. Reproduce:** User 1 creates a task with `tags: ["urgent"]`. User 2 then creates a task with no `tags` field; User 2's task comes back with `tags: ["urgent"]`.
- **2. Isolate:** `src/store.js:2, 7-12` (`DEFAULT_TASK` and `createTask`).
- **3. Hypothesise:** `Object.assign(DEFAULT_TASK, ...)` mutates the shared `DEFAULT_TASK` object in place, and `task.tags.push(...tags)` pushes directly into `DEFAULT_TASK.tags`. Spreading `{ ...task }` only shallow-copies the reference to that same mutated `tags` array.
- **4. Fix:**
  ```diff
  - const task = Object.assign(DEFAULT_TASK, { id: nextId++, title, ownerId });
  - if (tags) task.tags.push(...tags);
  - tasks.push({ ...task });
  - return tasks[tasks.length - 1];
  + const task = {
  +   id: nextId++,
  +   title,
  +   ownerId,
  +   done: false,
  +   tags: Array.isArray(tags) ? [...tags] : []
  + };
  + tasks.push(task);
  + return task;
  ```
- **5. Regression test:** Added test creating task A with `["urgent"]`, then task B with no tags, asserting `taskB.tags` is `[]` and mutating `taskA.tags` does not affect `taskB.tags`.

---

## Case Where the Agent's First Guess Was Wrong
On **Bug 5**, the agent initially guessed that `reset()` was not clearing tags between requests and suggested resetting `task.tags = []` only when `tags` was falsy — which would still have left all tasks sharing the same `DEFAULT_TASK.tags` array reference (mutating one task's tags later would still mutate every other task). By reading `src/store.js:8-10` ourselves, we identified the shared-object mutation in `Object.assign(DEFAULT_TASK, ...)` and replaced it with a fresh object and cloned array per task.
