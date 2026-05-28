# Project Context — OrangeHRM Playwright Test Suite

This document explains what this repository is for, how it is organized, and what you need to know when working on or reviewing it.

---

## What is this project?

This is a **software testing academic project** that automates **end-to-end (E2E) functional UI tests** for the public OrangeHRM demo:

**https://opensource-demo.orangehrmlive.com**

| Item | Value |
|------|--------|
| Application | OrangeHRM OS (open-source HR management) |
| Default login | Username: `Admin` · Password: `admin123` |
| Automation tool | [Playwright Test](https://playwright.dev/) (JavaScript / Node.js) |
| Test style | Real user workflows — form fill, submit, CRUD, validation errors, toasts |
| Total coverage | **34 test cases** across **8 modules** (positive + negative) |

The goal is to show **progressive test engineering maturity**:

1. **Phase 1** — straightforward, data-driven scripts (readable, fixture-based).
2. **Phase 2** — professional structure: Page Object Model (POM), shared auth, Allure reporting, retries, multi-browser.

Locators and expected messages were validated against the live demo (including via **Playwright MCP** browser inspection).

---

## What is being tested?

Each test case maps to a functional requirement on OrangeHRM (see `testcases.md` and `OrangeHRM_TC_v3.xlsx` for the full rubric). Modules and test IDs:

| Module | Spec file | Test IDs | Focus |
|--------|-----------|----------|--------|
| Login | `login.spec.js` | TC001–TC003 | Valid login, invalid credentials, empty fields |
| PIM / Employee | `employee.spec.js` | TC004–TC010 | Add, search, edit, delete employees |
| Leave | `leave.spec.js` | TC011–TC016 | Assign leave, validations, list/status, entitlement |
| Admin / Users | `admin.spec.js` | TC017–TC021 | Add, edit, delete system users |
| Recruitment | `recruitment.spec.js` | TC022–TC025 | Vacancies, candidates, stage updates |
| My Info | `myinfo.spec.js` | TC026–TC028 | Personal, contact, emergency contacts |
| Directory | `directory.spec.js` | TC029–TC030 | Employee directory search |
| Time | `time.spec.js` | TC031–TC034 | Timesheet, attendance punch in/out |

**In scope:** functional UI flows, JSON-driven test data, assertions on URLs, field errors, and success toasts.

**Out of scope:** performance/load testing, mobile layout, dedicated API-only suites, accessibility audits (per `PRD.md`).

---

## Repository layout (two parallel projects)

The repo contains **two Playwright projects** that implement the **same 34 scenarios** with different architecture:

```
SOFTWARE-TESTING-PROJECT/
├── PROJECT_CONTEXT.md      ← this file
├── PRD.md                  ← product / requirements document
├── testcases.md            ← human-readable TC definitions (Cursor reference)
├── README.md               ← install, run, selectors, troubleshooting
│
├── fixtures/               ← JSON test data (users, employees, leave, …)
├── tests/                  ← Phase 2 spec files
├── pages/                  ← Phase 2 Page Object classes
├── hooks/globalSetup.js    ← one-time login → auth.json
├── utils/helpers.js
├── playwright.config.js    ← Phase 2 config (POM suite)
└── package.json
│
└── phase-1/                ← Phase 1 standalone project
    ├── fixtures/
    ├── tests/              ← same modules, procedural style
    ├── utils/helpers.js    ← shared UI helpers (autocomplete, dates, …)
    ├── playwright.config.js
    └── package.json
```

| | **Phase 1** (`phase-1/`) | **Phase 2** (repo root) |
|---|---------------------------|-------------------------|
| Style | Procedural specs + `helpers.js` | Page Object Model per module |
| Login | `loginAsAdmin()` in each spec `beforeEach` | `globalSetup` + `storageState` (`auth.json`) |
| Browsers | Chromium only | Chromium + Firefox (configurable) |
| Reporting | Playwright HTML | Playwright HTML + Allure |
| Run from | `cd phase-1 && npx playwright test` | `npx playwright test` (repo root) |

**Important:** `playwright.config.js` at the **root** only runs `./tests`. Running from `phase-1/` uses that folder’s config. Pick the directory that matches the phase you are grading or debugging.

---

## How tests are written (conventions)

- **Data-driven:** inputs live in `fixtures/*.json`, not hardcoded in specs (except dynamic values like timestamps).
- **Grouping:** `test.describe('Module Name')` per file.
- **Setup:** Phase 1 uses `beforeEach` login; Phase 2 reuses saved session except Login tests.
- **Locators (priority):** `getByRole` → `getByLabel` / `getByPlaceholder` → scoped CSS (e.g. `.oxd-input-group` via `groupByLabel()`).
- **Assertions:** `expect()` on visibility, text, URL, toast messages; negative tests assert **no** success toast or specific validation text.
- **Navigation:** `page.goto(..., { waitUntil: 'domcontentloaded' })` plus explicit waits — not `networkidle` (demo keeps long-lived connections).

Shared helpers (`utils/helpers.js`) include:

- `loginAsAdmin`, `getTimestamp`, `getFutureDate`, `getFutureWorkingDate`
- `pickAutocomplete`, `pickSelect`, `setInput`, `groupByLabel`
- `discoverEmployee` — finds a real employee via PIM API (demo data changes constantly)

---

## OrangeHRM demo quirks (why tests can be flaky)

The public demo is **shared with the world**. Other users add/delete data, so tests must be defensive:

| Quirk | Impact on tests |
|-------|------------------|
| Volatile employee/user data | Use `discoverEmployee()` or unique timestamp suffixes |
| Date format `yyyy-dd-mm` | Not ISO `yyyy-mm-dd` — helpers format dates accordingly |
| Leave “Assign” vs “Apply” | Admin often uses **Assign Leave**; entitlements must exist first |
| Entitlement overwrite | Saving entitlement **replaces** balance; confirm dialog: “Updating Entitlement” |
| Weekend / non-working days | Assign leave can fail with “No Working Days Selected” — use `getFutureWorkingDate()` |
| Overlapping leave | Same employee + date range → overlap warning / failed submit |
| Autocomplete | Must **select** a suggestion; typing alone leaves “Invalid” |
| Vue inputs | Plain `fill('')` may not clear — helpers use Ctrl+A + Delete |
| Directory filter | Filter panel collapsed until icon is clicked |
| Recruitment routing | Sometimes land on Candidates first; open Vacancies tab |
| Time / attendance | Stateful punch-in → punch-out flow; some tests run serially |

Recent stabilization work focused on **Leave** (`leave.spec.js`): entitlement provisioning, working-day dates, Leave List status filters (`Scheduled`, `Pending Approval`), and racing confirm dialogs vs success toasts.

---

## Key documents in this repo

| File | Purpose |
|------|---------|
| `PRD.md` | Original requirements, phases, acceptance criteria, risks |
| `testcases.md` | Step-by-step TC definitions for implementation |
| `README.md` | Setup, commands, verified selectors, troubleshooting |
| `PROJECT_CONTEXT.md` | High-level context (this file) |
| `OrangeHRM_TC_v3.xlsx` | Spreadsheet test-case matrix (if present) |

---

## Quick start

**Phase 2 (root):**

```bash
npm install
npx playwright install chromium firefox
npx playwright test --project=chromium
```

**Phase 1:**

```bash
cd phase-1
npm install
npx playwright install chromium
npx playwright test --project=chromium
```

Open HTML report after a run:

```bash
npx playwright show-report
```

Phase 2 Allure (if configured):

```bash
npm run allure:generate && npm run allure:open
```

---

## Summary

This repository is an **academic E2E automation suite** for **OrangeHRM’s public demo**, built with **Playwright** in **JavaScript**. It demonstrates **34 functional test cases** across **8 HR modules**, organized as **Phase 1** (simple, data-driven) and **Phase 2** (POM, hooks, reporting). Success depends on handling a **shared, unstable demo environment** with robust helpers, dynamic data, and UI-aware interactions—not on assuming fixed seed data.

For implementation details and commands, use `README.md`. For exact test steps and expected results, use `testcases.md` and `PRD.md`.
