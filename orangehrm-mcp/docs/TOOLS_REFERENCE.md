# Tools Reference

All tools return MCP text content. Use **health_check** first if setup is uncertain.

---

## Test runner

### `run_test`

| | |
|---|---|
| **Purpose** | Run one test by TC ID (grep on title) |
| **Input** | `tcId` (string) — e.g. `"TC011"` |
| **Example output** | `TC TC011: 0 passed, 1 failed...` with per-test lines |
| **When to use** | Single test debug |
| **Not** | Full module → use `run_module` |

**Errors:** `No test found matching` — grep/title mismatch or wrong `--project`.

---

### `run_module`

| | |
|---|---|
| **Input** | `module`: `login` \| `employee` \| `leave` \| `admin` \| `recruitment` \| `myinfo` \| `directory` \| `time` |
| **When to use** | Run all tests in one spec file |

---

### `run_all`

| | |
|---|---|
| **Input** | none |
| **When to use** | Full regression (long) |

---

### `get_last_results`

| | |
|---|---|
| **Input** | none |
| **Output** | MCP history summary + `test-results/` folder list |

---

## Failure analysis

### `list_failures`

Lists artifact folders under `test-results/` with TC id, error snippet, screenshot path.

### `list_flaky_tests`

Uses `.mcp-cache/run-history.json` — tests with both pass and fail in last 5 runs.

### `get_error_log`

| **Input** | `tcId` |
| **Output** | Full `error-context.md` / `error.txt` content |

### `get_screenshot`

| **Input** | `tcId` |
| **Output** | Paths to PNG, trace.zip, video.webm |

---

## Allure / reporting

### `get_allure_summary`

Parses `allure-results/*-result.json` — counts and pass rate.

### `get_pass_rate`

| **Input** | `module` (optional) |
| **Output** | Percentage + trend vs previous MCP run |

### `get_test_history`

| **Input** | `tcId` |
| **Output** | Pass/fail log from MCP cache |

### `get_flakiness_score`

Sorted instability scores (0–1) per TC.

---

## Jira

### `create_bug`

| **Input** | `tcId`, optional `summary`, `priority`, `assignee` |
| **Output** | `Created bug SCRUM-42` + URL |
| **When to use** | After a confirmed failure |

### `check_duplicate_bug`

JQL search for open bugs with same TC in summary.

### `get_open_bugs`

Optional `module` label filter.

### `update_bug_status`

| **Input** | `issueKey`, `status` (exact Jira transition target name) |

### `link_tc_to_issue`

Adds comment linking TC to existing issue.

---

## Data

### `get_fixture`

| **Input** | `users` \| `employees` \| `leave` \| `recruitment` \| `time` |

### `list_test_cases`

Optional `module` filter — from `testcases.md`.

### `get_tc_definition`

Full markdown section for one TC.

### `discover_employee`

HTTP call to OrangeHRM PIM API — returns JSON employee object.

---

## Pipeline

### `run_and_report`

Runs tests + `get_allure_summary`.

### `auto_file_bugs`

Runs tests, then `create_bug` for each failed TC (skips duplicates).

### `run_smoke_suite`

TC001, TC002, TC004, TC008, TC012, TC024, TC025 across correct projects.

### `health_check`

Validates paths, Playwright CLI, Allure CLI, Jira `/myself`.

---

## Common errors

| Message | Fix |
|---------|-----|
| No test found matching TC011 | Title must contain `TC011`; check project (login vs chromium) |
| No allure-results | Run tests first |
| Jira 401 | Fix email + API token in `.env` |
| auth.json missing | Run Playwright once in orangehrm-testing for globalSetup |
