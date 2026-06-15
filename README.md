# OrangeHRM Playwright E2E + Custom MCP

End-to-end UI automation for the public [OrangeHRM OS Demo](https://opensource-demo.orangehrmlive.com), plus a **custom Model Context Protocol (MCP) server** that lets Cursor AI run tests, analyse failures, and file Jira bugs.

| Component | Folder | Purpose |
|-----------|--------|---------|
| **Playwright suite** | [`orangehrm-testing/`](orangehrm-testing/) | 26 tests · 8 modules · POM · Allure · log4js |
| **Custom MCP server** | [`orangehrm-mcp/`](orangehrm-mcp/) | 24 AI tools · test runner · Jira integration |

**Target application:** `https://opensource-demo.orangehrmlive.com`  
**Default credentials:** `Admin` / `admin123`

---

## Table of contents

- [Quick start](#quick-start)
- [Prerequisites](#prerequisites)
- [Project structure](#project-structure)
- [Architecture diagram](#architecture-diagram)
- [Playwright framework](#playwright-framework)
  - [Install](#1-install-the-playwright-suite)
  - [Environment variables](#2-environment-variables)
  - [Every command to run tests](#3-every-command-to-run-tests)
  - [Allure reporting](#4-allure-reporting)
  - [Playwright HTML report](#5-playwright-html-report)
  - [Run a single test](#6-run-a-single-test)
  - [Clean generated artifacts](#7-clean-generated-artifacts)
  - [Framework layout](#8-framework-layout-course-aligned)
  - [Test modules & TC IDs](#9-test-modules--tc-ids)
  - [Hooks & fixtures](#10-hooks--fixtures)
  - [Utilities](#11-utilities)
  - [Data-driven testing rules](#12-data-driven-testing-rules)
- [Custom MCP implementation](#custom-mcp-implementation)
  - [What it does](#what-it-does)
  - [MCP architecture](#mcp-architecture)
  - [Install & configure](#install--configure-mcp)
  - [MCP commands](#mcp-commands)
  - [All 24 MCP tools](#all-24-mcp-tools)
  - [Example Cursor prompts](#example-cursor-prompts)
- [CI/CD](#cicd)
- [Troubleshooting](#troubleshooting)
- [Further reading](#further-reading)

---

## Quick start

```bash
# 1 — Clone and enter the repo
cd SOFTWARE-TESTING-PROJECT

# 2 — Install & run the Playwright suite (recommended submission run)
cd orangehrm-testing
npm install
npx playwright install chromium
cp .env.example .env
npx playwright test --project=chromium --project=login-tests --project=time-serial

# 3 — Generate and open Allure report (requires Java 8+)
npm run allure:generate
npm run allure:open

# 4 — (Optional) Install the custom MCP server for Cursor
cd ../orangehrm-mcp
npm install
cp .env.example .env   # edit paths + Jira credentials
npm run inspect        # open MCP Inspector to verify tools
```

---

## Prerequisites

| Requirement | Used for |
|-------------|----------|
| **Node.js 18+** | Playwright suite + MCP server |
| **npm** | Dependency management |
| **Java 8+** | `allure generate` / `allure open` |
| **Network** | OrangeHRM demo site (public internet) |
| **Cursor** (optional) | MCP integration for AI-assisted testing |
| **Jira Cloud** (optional) | `create_bug`, `auto_file_bugs` MCP tools |

---

## Project structure

```
SOFTWARE-TESTING-PROJECT/
├── README.md                          ← you are here
├── .github/workflows/playwright.yml   ← GitHub Actions CI
├── .cursor/mcp.json                   ← Cursor MCP wiring (local)
├── custom-mcp-arch.png                ← MCP server architecture diagram
│
├── orangehrm-testing/                 ← Playwright E2E framework
│   ├── tests/                         ← 8 spec files (26 tests)
│   ├── pages/                         ← Page Object Model (9 classes)
│   ├── fixtures/                      ← globalSetup, globalTeardown, testSetup
│   ├── testdata/                      ← JSON test data (data-driven)
│   ├── utils/                         ← config, logger, helpers, Allure, screenshots
│   ├── architecture-diagram.drawio    ← editable framework diagram
│   ├── architecture-diagram.svg     ← rendered framework diagram
│   ├── playwright.config.js
│   ├── testcases.md                   ← TC study guide (TC001–TC025+)
│   └── package.json
│
└── orangehrm-mcp/                     ← Custom MCP server (extra credit)
    ├── mcp/
    │   ├── server.js                  ← MCP entry point (stdio JSON-RPC)
    │   ├── config.js                  ← paths, Jira, Playwright project map
    │   └── tools/                     ← testRunner, jira, reports, pipeline…
    └── docs/                          ← SETUP_GUIDE, TOOLS_REFERENCE, ARCHITECTURE
```

---

## Architecture diagram

### Playwright test automation framework

The diagram below shows how utilities, hooks, page objects, Playwright, and Allure connect to the OrangeHRM application under test.

![OrangeHRM Playwright Framework Architecture](orangehrm-testing/architecture-diagram.svg)

> **Editable source:** open [`orangehrm-testing/architecture-diagram.drawio`](orangehrm-testing/architecture-diagram.drawio) in [diagrams.net](https://app.diagrams.net) or the draw.io extension in VS Code/Cursor.

<details>
<summary><strong>Diagram legend (click to expand)</strong></summary>

| Arrow / element | Meaning |
|-----------------|---------|
| Solid blue arrows | Data / control flow between layers |
| Dashed green arrows | Page objects inherit from `BasePage` |
| Dashed purple arrows | Logging to file + Allure |
| Dashed red arrows | Failure screenshots attached to Allure |
| **Utilities Library** | `config.js`, `logger.js`, `dataUtil.js`, `helpers.js`, `screenshotUtil.js` |
| **Test Suite Driver** | `globalSetup` → specs → `globalTeardown` + `testSetup.js` auto-hooks |
| **Page Object Layer** | `LoginPage`, `EmployeePage`, `LeavePage`, … all extend `BasePage` |
| **Playwright Test Runner** | Browser automation engine |
| **Runtime & Tooling** | Node.js, JavaScript ESM, `allureHelper`, Allure engine |
| **AUT** | OrangeHRM demo application |

</details>

---

## Playwright framework

### 1. Install the Playwright suite

```bash
cd orangehrm-testing
npm install
npx playwright install chromium        # required
npx playwright install firefox         # optional — used by test:all
cp .env.example .env
```

First test run triggers `fixtures/globalSetup.js`, which logs in once and writes `auth.json` for session reuse.

---

### 2. Environment variables

Create `orangehrm-testing/.env` from `.env.example`:

```env
BASE_URL=https://opensource-demo.orangehrmlive.com
ADMIN_USER=Admin
ADMIN_PASS=admin123
LOG_LEVEL=info
LOG_DIR=logs
```

Read at runtime by `utils/config.js` via `dotenv`.

---

### 3. Every command to run tests

All commands below are run from **`orangehrm-testing/`**.

#### npm scripts (recommended)

| Command | What it does |
|---------|--------------|
| `npm test` | Chromium authenticated tests + login tests |
| `npm run test:all` | Full suite — all projects (Chromium + Firefox + login + time) |
| `npm run test:ci` | Full suite with `CI=true` (2 retries, 2 workers) |
| `npm run test:login` | Login module only (`login-tests` project) |
| `npm run test:time` | Time module only (`time-serial` project — punch in/out order) |
| `npm run test:firefox` | Firefox project only |
| `npm run test:headed` | Chromium with visible browser |
| `npm run test:debug` | Chromium with Playwright Inspector |
| `npm run clean` | Delete `allure-results/`, `allure-report/`, `test-results/`, `playwright-report/` |

#### Recommended submission / stable run (26 tests)

Avoids Firefox flakiness on the shared demo:

```bash
npx playwright test --project=chromium --project=login-tests --project=time-serial
```

#### Run by module (spec file)

```bash
npx playwright test tests/login.spec.js
npx playwright test tests/employee.spec.js
npx playwright test tests/leave.spec.js
npx playwright test tests/admin.spec.js
npx playwright test tests/recruitment.spec.js
npx playwright test tests/myinfo.spec.js
npx playwright test tests/directory.spec.js
npx playwright test tests/time.spec.js
```

#### Run by Playwright project

```bash
npx playwright test --project=login-tests
npx playwright test --project=chromium
npx playwright test --project=time-serial
npx playwright test --project=firefox
```

#### Run by test case ID (grep on title)

```bash
npx playwright test --grep TC001
npx playwright test --grep TC011 --project=chromium
npx playwright test --grep "TC024" --project=time-serial
```

#### Debug & visual modes

```bash
npx playwright test --project=chromium --headed
npx playwright test --project=chromium --debug
npx playwright test tests/login.spec.js --headed --grep TC001
PWDEBUG=1 npx playwright test --project=chromium --grep TC008
```

#### List tests without running

```bash
npx playwright test --list
npx playwright test --project=chromium --list
```

#### UI mode (interactive test runner)

```bash
npx playwright test --ui
```

---

### 4. Allure reporting

Requires **Java 8+** (`java -version`).

```bash
# Run tests first (generates allure-results/)
npm run test:all
# or the stable submission run:
npx playwright test --project=chromium --project=login-tests --project=time-serial

# Generate static HTML report
npm run allure:generate

# Open report in browser
npm run allure:open

# Or serve live (no generate step)
npm run allure:serve

# One-shot: generate + open
npm run report
```

**Generated folders:**

| Folder | Contents |
|--------|----------|
| `allure-results/` | Raw JSON/XML from `allure-playwright` reporter |
| `allure-report/` | Static HTML report |
| `logs/run.log` | log4js file output |
| `logs/run-summary.txt` | Written by `globalTeardown` |

---

### 5. Playwright HTML report

```bash
npx playwright test --project=chromium
npx playwright show-report
```

Report is written to `playwright-report/` by default.

---

### 6. Run a single test

```bash
# By line number
npx playwright test tests/leave.spec.js:42

# By title grep
npx playwright test --grep "TC008" --project=chromium
```

---

### 7. Clean generated artifacts

```bash
npm run clean
rm -f auth.json                        # force fresh login on next run
```

---

### 8. Framework layout (course-aligned)

```
orangehrm-testing/
├── tests/                 ← test scripts
├── pages/                 ← Page Object Model
├── fixtures/              ← Playwright hooks & test.extend setup
│   ├── testSetup.js       ← auto: TC-ID, screenshot, logs, error attach
│   ├── globalSetup.js     ← one-time login → auth.json
│   └── globalTeardown.js  ← run summary + log4js shutdown
├── testdata/              ← JSON data-driven test data
├── utils/                 ← shared utilities
├── logs/                  ← generated at runtime
├── allure-results/        ← generated at runtime
└── allure-report/         ← generated at runtime
```

**Important:** specs import `{ test, expect }` from `fixtures/testSetup.js`, **not** directly from `@playwright/test`.

---

### 9. Test modules & TC IDs

| Module | Spec | Page object | Tests | Playwright project |
|--------|------|-------------|-------|-------------------|
| Login | `login.spec.js` | `LoginPage` | TC001–TC004 (incl. logout) | `login-tests` |
| PIM / Employee | `employee.spec.js` | `EmployeePage` | TC004–TC007 | `chromium` |
| Leave | `leave.spec.js` | `LeavePage` | TC008–TC011 | `chromium` |
| Admin / Users | `admin.spec.js` | `AdminPage` | TC012–TC014 | `chromium` |
| Recruitment | `recruitment.spec.js` | `RecruitmentPage` | TC015–TC017 | `chromium` |
| My Info | `myinfo.spec.js` | `MyInfoPage` | TC018–TC020 | `chromium` |
| Directory | `directory.spec.js` | `DirectoryPage` | TC021–TC022 | `chromium` |
| Time | `time.spec.js` | `TimePage` | TC023–TC025 | `time-serial` |

**Total: 26 automated tests** across 8 modules.

Full step-by-step definitions: [`orangehrm-testing/testcases.md`](orangehrm-testing/testcases.md)

---

### 10. Hooks & fixtures

| Hook | File | When it runs | What it does |
|------|------|--------------|--------------|
| `globalSetup` | `fixtures/globalSetup.js` | Once before all tests | Admin login → `auth.json` |
| `globalTeardown` | `fixtures/globalTeardown.js` | Once after all tests | Run summary, API cleanup, log4js shutdown |
| `testSetup` (auto fixture) | `fixtures/testSetup.js` | Every test | TC-ID annotation, screenshot, error attach, log attach |

---

### 11. Utilities

| Utility | File | Purpose |
|---------|------|---------|
| Config reader | `utils/config.js` | `BASE_URL`, credentials from `.env` |
| Data util | `utils/dataUtil.js` | `loadTestData()` — JSON from `testdata/` |
| Logger | `utils/logger.js` | log4js → console + `logs/run.log` + Allure attach |
| Form helpers | `utils/helpers.js` | `setInput`, `pickAutocomplete`, `pickSelect`, dates |
| Screenshot util | `utils/screenshotUtil.js` | Pass/fail screenshots in Allure |
| Allure helper | `utils/allureHelper.js` | Suite/feature/story labels, error attachments |

**Key helpers (never hardcode in specs):**

```js
getTimestamp()
getFutureWorkingDate()
discoverEmployee(page)
setInput(page, label, value)
pickAutocomplete(page, label, value)
```

---

### 12. Data-driven testing rules

- All static test data lives in **`testdata/*.json`** — not in spec files.
- Load with `loadTestData('employees')` from `utils/dataUtil.js`.
- Dynamic values use helpers — never hardcode employee names or dates.
- Date format on the demo: `yyyy-dd-mm` via `formatDateForInput` / `getFutureDate`.
- Leave type: prefer `CAN - Vacation` from `testdata/leave.json`.
- Never use `page.waitForTimeout()` — use `expect`, `waitFor`, or `expect.poll`.

---

## Custom MCP implementation

The **`orangehrm-mcp`** package is a standalone Node.js MCP server that exposes 24 tools to Cursor AI over **stdio JSON-RPC 2.0**. It can run Playwright tests, read failure artifacts, summarise Allure results, and create Jira bugs — without duplicating test dependencies inside the MCP process.

### What it does

```
You (Cursor chat)  →  MCP tool call  →  orangehrm-mcp/mcp/server.js
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    ▼                         ▼                         ▼
            spawnSync playwright      read test-results/          fetch Jira API
            in orangehrm-testing/     + allure-results/           (create_bug)
```

- **Separate from the test suite** — Playwright browsers stay in `orangehrm-testing/`
- **PROJECT_ROOT** points MCP tools at the Playwright project
- **Never uses `console.log()`** in the server — stdout is reserved for the MCP protocol

### MCP architecture

![Custom MCP Server Architecture](custom-mcp-arch.png)

<details>
<summary><strong>MCP server file layout (click to expand)</strong></summary>

```
orangehrm-mcp/
├── mcp/
│   ├── server.js          ← registers all 24 tools
│   ├── config.js          ← PROJECT_ROOT, Jira, Playwright paths, TC→project map
│   └── tools/
│       ├── testRunner.js  ← run_test, run_module, run_all
│       ├── failureTools.js← list_failures, get_error_log, get_screenshot
│       ├── reportTools.js ← get_allure_summary, get_pass_rate, flakiness
│       ├── jiraTools.js   ← create_bug, check_duplicate_bug, update_bug_status
│       ├── dataTools.js   ← get_fixture, list_test_cases, discover_employee
│       ├── pipelineTools.js ← run_and_report, auto_file_bugs, run_smoke_suite
│       └── history.js     ← MCP run cache (.mcp-cache/run-history.json)
├── .env                   ← JIRA_API_TOKEN + paths (not committed)
└── package.json
```

</details>

---

### Install & configure MCP

```bash
cd orangehrm-mcp
npm install
```

Create `orangehrm-mcp/.env`:

```env
PROJECT_ROOT=/absolute/path/to/orangehrm-testing
JIRA_URL=https://your-site.atlassian.net
JIRA_API_TOKEN=your_api_token_here
JIRA_EMAIL=you@example.com
JIRA_PROJECT_KEY=SCRUM
```

Generate Playwright auth once (required for authenticated TCs):

```bash
cd ../orangehrm-testing
npx playwright test --project=login-tests
# creates auth.json via globalSetup
```

#### Wire Cursor

Create or edit `.cursor/mcp.json` at the **workspace root**:

```json
{
  "mcpServers": {
    "orangehrm-tests": {
      "command": "node",
      "args": ["/absolute/path/to/orangehrm-mcp/mcp/server.js"],
      "env": {
        "PROJECT_ROOT": "/absolute/path/to/orangehrm-testing",
        "JIRA_URL": "https://your-site.atlassian.net",
        "JIRA_EMAIL": "you@example.com",
        "JIRA_PROJECT_KEY": "SCRUM"
      }
    }
  }
}
```

> Keep `JIRA_API_TOKEN` in `orangehrm-mcp/.env` only — not in committed JSON.

Restart Cursor → **Settings → MCP** → confirm **orangehrm-tests** shows green.

---

### MCP commands

Run from **`orangehrm-mcp/`**:

| Command | Purpose |
|---------|---------|
| `npm start` | Start MCP server on stdio (Cursor launches this automatically) |
| `npm run inspect` | Open **MCP Inspector** UI — test tools interactively |
| `npm run dev` | Start server with `node --watch` for development |

**MCP Inspector workflow:**

```bash
cd orangehrm-mcp
npm run inspect
# Browser opens ~localhost:5173
# Connect → call health_check → call run_test with { "tcId": "TC001" }
```

---

### All 24 MCP tools

<details>
<summary><strong>Test runner tools (click to expand)</strong></summary>

| Tool | Input | Description |
|------|-------|-------------|
| `run_test` | `tcId` e.g. `"TC011"` | Run one test by TC ID (auto-picks correct Playwright project) |
| `run_module` | `module`: login \| employee \| leave \| admin \| recruitment \| myinfo \| directory \| time | Run all tests in one spec |
| `run_all` | — | Full regression across all modules |
| `get_last_results` | — | Read most recent results from `test-results/` + MCP history |

</details>

<details>
<summary><strong>Failure analysis tools</strong></summary>

| Tool | Input | Description |
|------|-------|-------------|
| `list_failures` | — | List failed test artifact folders with error snippets |
| `list_flaky_tests` | — | Tests with both pass and fail in last 5 MCP runs |
| `get_error_log` | `tcId` | Full `error-context.md` / stack trace for a TC |
| `get_screenshot` | `tcId` | Paths to failure PNG, trace.zip, video |

</details>

<details>
<summary><strong>Allure & reporting tools</strong></summary>

| Tool | Input | Description |
|------|-------|-------------|
| `get_allure_summary` | — | Parse `allure-results/` — pass/fail counts |
| `get_pass_rate` | optional `module` | Pass % with trend vs previous MCP run |
| `get_test_history` | `tcId` | Pass/fail log from MCP cache |
| `get_flakiness_score` | — | Instability score (0–1) per TC |

</details>

<details>
<summary><strong>Jira integration tools</strong></summary>

| Tool | Input | Description |
|------|-------|-------------|
| `create_bug` | `tcId`, optional `summary`, `priority`, `assignee` | File Jira bug from failure artifacts |
| `check_duplicate_bug` | `tcId` | JQL search for existing open bug |
| `get_open_bugs` | optional `module` | List open automated-test bugs |
| `update_bug_status` | `issueKey`, `status` | Transition Jira issue |
| `link_tc_to_issue` | `tcId`, `issueKey` | Add comment linking TC to issue |

</details>

<details>
<summary><strong>Data & discovery tools</strong></summary>

| Tool | Input | Description |
|------|-------|-------------|
| `get_fixture` | `users` \| `employees` \| `leave` \| `recruitment` \| `time` | Read JSON from `testdata/` |
| `list_test_cases` | optional `module` | List TCs from `testcases.md` |
| `get_tc_definition` | `tcId` | Full markdown section for one TC |
| `discover_employee` | — | HTTP call to OrangeHRM PIM API |

</details>

<details>
<summary><strong>Pipeline tools</strong></summary>

| Tool | Input | Description |
|------|-------|-------------|
| `run_and_report` | — | Run tests + return Allure summary |
| `auto_file_bugs` | — | Run tests, auto-create Jira bugs for failures |
| `run_smoke_suite` | — | TC001, TC002, TC004, TC008, TC012, TC024, TC025 |
| `health_check` | — | Validate paths, Playwright CLI, Allure CLI, Jira `/myself` |

</details>

Full tool docs: [`orangehrm-mcp/docs/TOOLS_REFERENCE.md`](orangehrm-mcp/docs/TOOLS_REFERENCE.md)

---

### Example Cursor prompts

Once MCP is wired and green in Cursor settings:

```
Run health_check on the orangehrm-tests MCP server
```

```
Run TC001 and tell me if it passed
```

```
Run all leave module tests and summarise failures
```

```
Run TC011. If it fails, check for a duplicate bug and create one in Jira
```

```
What is the current Allure pass rate for the leave module?
```

```
Run the smoke suite and file bugs for anything that fails
```

---

## CI/CD

GitHub Actions workflow at [`.github/workflows/playwright.yml`](.github/workflows/playwright.yml):

```yaml
# Triggers on push/PR to main or master
# Steps: checkout → npm ci → playwright install --with-deps → playwright test
# Uploads playwright-report/ as artifact (30-day retention)
```

Run locally the same way CI does:

```bash
cd orangehrm-testing
npm ci
npx playwright install --with-deps
CI=true npx playwright test
```

---

## Troubleshooting

<details>
<summary><strong>Playwright issues</strong></summary>

| Problem | Fix |
|---------|-----|
| `auth.json` missing | Delete it and re-run any test — `globalSetup` regenerates it |
| Session expired mid-run | `BasePage.navigate()` re-logs in automatically |
| `No Working Days Selected` (leave) | Use `getFutureWorkingDate()` — never hardcode dates |
| Firefox tests flaky | Use `--project=chromium --project=login-tests --project=time-serial` |
| Vue inputs not filling | Use `setInput` / `pickAutocomplete` from `helpers.js` — not raw `fill()` |
| Allure `generate` fails | Install Java 8+: `sudo apt install default-jre` |

</details>

<details>
<summary><strong>MCP issues</strong></summary>

| Problem | Fix |
|---------|-----|
| MCP server not green in Cursor | Check absolute paths in `.cursor/mcp.json`; restart Cursor |
| `No test found matching TC011` | TC must be in test title; check project (login vs chromium vs time-serial) |
| Jira 401 | Verify `JIRA_EMAIL` + `JIRA_API_TOKEN` in `orangehrm-mcp/.env` |
| `auth.json missing` in MCP | Run Playwright once in `orangehrm-testing/` first |
| No `allure-results` | Run tests before calling report tools |
| `console.log` breaks MCP | Server uses `console.error()` only — never `console.log()` |

</details>

<details>
<summary><strong>Architecture diagram logo not showing</strong></summary>

If the Playwright logo is blank in the draw.io editor:

1. Close the diagram tab **without saving**
2. Reopen `architecture-diagram.drawio`
3. When prompted "File changed on disk" → choose **Revert / Reload**

The logo is embedded as a transparent PNG inside the draw.io XML.

</details>

---

## Further reading

| Document | Location |
|----------|----------|
| TC study guide (all steps & expected results) | [`orangehrm-testing/testcases.md`](orangehrm-testing/testcases.md) |
| MCP setup guide | [`orangehrm-mcp/docs/SETUP_GUIDE.md`](orangehrm-mcp/docs/SETUP_GUIDE.md) |
| MCP tools reference | [`orangehrm-mcp/docs/TOOLS_REFERENCE.md`](orangehrm-mcp/docs/TOOLS_REFERENCE.md) |
| MCP architecture deep-dive | [`orangehrm-mcp/docs/ARCHITECTURE.md`](orangehrm-mcp/docs/ARCHITECTURE.md) |
| Editable framework diagram | [`orangehrm-testing/architecture-diagram.drawio`](orangehrm-testing/architecture-diagram.drawio) |

---

**License:** Educational / coursework project.  
**Demo app:** [OrangeHRM Open Source Demo](https://opensource-demo.orangehrmlive.com) — public sandbox, data resets periodically.
