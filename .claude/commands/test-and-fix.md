---
description: Run the test suite, fix failures in source code (never in tests), repeat up to 3 times
argument-hint: [optional test file or pattern]
---
Run `npm test $ARGUMENTS`.

If all tests pass, reply with a one-line summary and stop.

If tests fail:
1. Summarise each failure in one line (`test name -> reason`).
2. Fix the **source code** only (`server/src/` or `client/src/`). Do **NOT** edit files under `server/tests/`, `*.test.ts(x)`, or `e2e/`.
   If you believe a test is wrong, stop and explain why instead of editing the test.
3. Run the tests again. Repeat at most **3 times**.

Finish with:
- A table of failures and fixes
- The exact list of source files changed
- Anything that could not be fixed within 3 attempts
