# Troubleshooting

## No test found matching TC011

**Cause:** `--grep` did not match any test title, or wrong Playwright project.

**Fix:**

- Titles must include `TC011` (e.g. `TC011 — filter leave list...`)
- Login tests need `--project=login-tests` (MCP does this automatically for TC001–003)
- Time tests need `--project=time-serial` for TC023–025
- Run from `orangehrm-testing`: `npx playwright test --grep TC011 --project=chromium`

## Cannot find module

**Cause:** Missing `npm install` or wrong import path.

**Fix:**

```bash
cd orangehrm-mcp && npm install
```

All imports must use `.js` extension (ESM). Entry: `mcp/server.js`.

## Jira 401 Unauthorized

**Cause:** Wrong email, expired token, or email/token swapped.

**Fix:**

- Regenerate API token at id.atlassian.com
- Email must match Atlassian account exactly
- Verify with: `curl -u email:token https://yoursite.atlassian.net/rest/api/3/myself`

## Jira 404 Not Found

**Cause:** Wrong project key, issue type name, or issue key.

**Fix:**

- Confirm `JIRA_PROJECT_KEY` in `.env`
- Ensure issue type **Bug** exists (or change `issueType` in config.js)
- Use valid keys like `SCRUM-5`

## Project root not found

**Cause:** `PROJECT_ROOT` points to wrong directory.

**Fix:**

```env
PROJECT_ROOT=/home/you/.../orangehrm-testing
```

Must contain `playwright.config.js` and `tests/`.

## spawnSync npx ENOENT

**Cause:** `npx` not on PATH when Cursor launches the server.

**Fix:**

- Use full path to node/npx in `mcp.json`, or
- Ensure Node is installed system-wide / via nvm and Cursor inherits PATH

## JSON parse failed

**Cause:** Playwright did not emit JSON (config error, crash, missing install).

**Fix:**

```bash
cd orangehrm-testing
npx playwright test --reporter=json tests/login.spec.js
```

Fix any config/syntax errors shown on stderr.

## MCP server red in Cursor

**Cause:** Server crash on startup, wrong `args` path, or SDK error.

**Fix:**

- Run manually: `node /path/to/orangehrm-mcp/mcp/server.js` — check stderr
- Use **absolute** path in `.cursor/mcp.json`
- Reinstall: `cd orangehrm-mcp && npm install`

## Duplicate skipped unexpectedly

**Cause:** JQL `summary ~ "TC011"` matched unrelated issues.

**Fix:**

- Close old bugs or narrow JQL in `jiraTools.js`
- Use `check_duplicate_bug` before `create_bug` to inspect matches

## auth.json missing

**Cause:** globalSetup never ran.

**Fix:**

```bash
cd orangehrm-testing
npx playwright test --project=login-tests
```

Most tests (not login) need `auth.json`.

## Serial spec failures (TC005, TC016, etc.)

**Cause:** Test depends on prior test in same `describe.serial` chain.

**Fix:** Run full module with `run_module`, not isolated TC.

## Screenshots not found

**Cause:** Suite uses `captureAfterEach` attachments; Playwright may name files `test-failed-1.png`.

**Fix:** MCP scans multiple filenames; re-run failing test to refresh `test-results/`.

## Allure summary empty

**Cause:** No `allure-results/` yet.

**Fix:** Run any Playwright test (Allure reporter is in playwright.config.js).

## Multi-project duplicate runs

**Cause:** Running without `--project` runs chromium + firefox twice.

**Fix:** MCP defaults to single project per TC — do not add `--project=firefox` unless intended.
