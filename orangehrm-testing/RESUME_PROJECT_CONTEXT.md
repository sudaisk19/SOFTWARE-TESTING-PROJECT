# OrangeHRM E2E Automation — Resume Project Context

> **One-liner for resume:** End-to-end test automation for OrangeHRM OS (public demo) using **Playwright (JavaScript)**, **Page Object Model**, **JSON data-driven fixtures**, **global auth hooks**, and **Allure reporting** — **25 automated scenarios** across **8 HR modules**.

**Live application:** [opensource-demo.orangehrmlive.com](https://opensource-demo.orangehrmlive.com)  
**Stack:** Playwright Test · Node.js (ESM) · Allure · Chromium / Firefox

---

## Modules automated (25 test cases)

| Module | Page object | Spec file | Tests | What was automated |
|--------|-------------|-----------|-------|-------------------|
| **Login** | `LoginPage.js` | `login.spec.js` | TC001–TC003 | Valid login → dashboard, invalid credentials alert, empty-field validation |
| **PIM / Employee** | `EmployeePage.js` | `employee.spec.js` | TC004–TC007 | Add employee, search by name/ID, edit first name, delete from list (serial) |
| **Leave** | `LeavePage.js` | `leave.spec.js` | TC008–TC011 | Assign leave (working days), non-working-day error, entitlement + confirm dialog, filter by Scheduled status |
| **Admin / User Management** | `AdminPage.js` | `admin.spec.js` | TC012–TC014 | Add ESS user, edit role to Admin, delete user from list (serial) |
| **Recruitment** | `RecruitmentPage.js` | `recruitment.spec.js` | TC015–TC017 | Create vacancy, add candidate (API + UI), shortlist candidate (serial) |
| **My Info** | `MyInfoPage.js` | `myinfo.spec.js` | TC018–TC020 | Personal nickname, emergency contact, contact street/city |
| **Directory** | `DirectoryPage.js` | `directory.spec.js` | TC021–TC022 | Search by employee name, filter by job title |
| **Time & Attendance** | `TimePage.js` | `time.spec.js` | TC023–TC025 | Submit timesheet, punch in, punch out + attendance record (serial) |

**Coverage types:** positive CRUD flows, negative validation, toast assertions, list/search filters, shared-demo stability (dynamic data, API fallbacks where UI is flaky).

---

## Framework & engineering practices

### Page Object Model (POM)

- **`pages/`** — one class per module extending `BasePage.js` (navigation, spinners, toasts, dialogs, resilient clicks).
- **`tests/`** — thin specs: labels, fixtures, assertions; **no raw locators in specs**.
- **Locator priority:** `getByRole` → `getByLabel` / `getByPlaceholder` → scoped `.oxd-input-group` helpers.

### Data-driven testing

- **`fixtures/`** — JSON for users, employees, leave, recruitment, time (`employees.json`, `users.json`, `leave.json`, etc.).
- **Dynamic data** — `getTimestamp()`, `getFutureWorkingDate()`, `discoverEmployee()` (PIM API) to avoid hardcoded names on a shared demo.
- **Fixture attachments** — test data attached to Allure reports via `attachFixtureData()`.

### Hooks & test orchestration

| Hook / config | File | Purpose |
|---------------|------|---------|
| **globalSetup** | `hooks/globalSetup.js` | One-time Admin login → `auth.json` (`storageState`) for all authenticated tests |
| **globalTeardown** | `hooks/globalTeardown.js` | Suite cleanup |
| **beforeEach / afterEach** | Per spec | Allure labels; failure screenshots + error attachments |
| **Playwright projects** | `playwright.config.js` | `login-tests` (no auth), `chromium` / `firefox` (auth), `time-serial` (ordered punch in/out) |
| **Serial suites** | `*.spec.js` | Employee, Admin, Recruitment, Time — dependent CRUD / attendance state |

### Allure reporting

- **Reporter:** `allure-playwright` in `playwright.config.js`.
- **Labels per test:** suite, feature, story, severity, module, test ID (`utils/allureHelper.js`).
- **On failure:** screenshot (`utils/screenshotHelper.js`), error message, stack trace.
- **Commands:** `npm run allure:generate` · `npm run allure:open` · `npm run report`.

### Shared utilities (`utils/helpers.js`)

- Vue-safe inputs: `setInput`, `pickAutocomplete`, `pickSelect`, `clearAndFill`
- Demo date format: `yyyy-dd-mm` via `formatDateForInput` / `getFutureWorkingDate`
- `waitForToast`, `discoverEmployee()` (API), `groupByLabel()`

### CI-friendly execution

- Retries on CI, single worker for stability, 60s test timeout
- Artifacts: screenshot, video, trace on retry
- Playwright HTML report + Allure dashboard

---

## Repository structure (for interviews)

```
SOFTWARE-TESTING-PROJECT/
├── tests/              # 8 spec files, 25 tests
├── pages/              # 9 page objects (incl. BasePage)
├── fixtures/           # JSON test data
├── hooks/              # globalSetup / globalTeardown
├── utils/              # helpers, allureHelper, screenshotHelper
├── playwright.config.js
└── package.json
```

---

## Resume bullet points (copy-paste)

Pick 2–4 bullets and adjust tense (past/present) to match your role:

1. **Automated 25 end-to-end scenarios** across 8 OrangeHRM modules (Login, PIM, Leave, Admin, Recruitment, My Info, Directory, Time) using **Playwright** and **JavaScript** against a live SaaS demo.

2. Designed a **Page Object Model** framework with reusable base page, module-specific page classes, and shared UI helpers for Vue autocomplete, selects, and date fields.

3. Implemented **data-driven testing** with JSON fixtures and dynamic test data (timestamps, API-based employee discovery) to stabilize runs on a shared public environment.

4. Built **global setup hooks** for session reuse (`storageState` / `auth.json`), **serial test projects** for stateful flows (attendance punch in/out), and **multi-browser** execution (Chromium, Firefox).

5. Integrated **Allure Reports** with suite/feature/severity labels, failure screenshots, and fixture attachments for stakeholder-ready test evidence.

6. Applied **Playwright best practices**: role-based locators, explicit waits (no hard sleeps), `expect.poll` for flaky tables, and API fallbacks where UI lists were unreliable.

---

## Short project block (resume “Projects” section)

**OrangeHRM E2E Test Automation** | Playwright, JavaScript, Allure, POM  
Automated 25 functional UI tests for OrangeHRM OS demo covering login, employee lifecycle (PIM), leave, admin users, recruitment, personal info, directory, and time/attendance. Built a maintainable framework with Page Object Model, JSON-driven fixtures, global auth hooks, Allure reporting with labels and failure artifacts, and serial execution for attendance workflows. Handled shared-demo flakiness via dynamic data, API helpers, and resilient Vue form interactions.

---

## Commands (if asked in interview)

```bash
npm install && npx playwright install chromium
npx playwright test --project=chromium --project=login-tests --project=time-serial
npm run report   # Allure HTML report
```

---

## Related docs in repo

| File | Use |
|------|-----|
| `README.md` | Setup, run commands, troubleshooting |
| `PROJECT_CONTEXT.md` | Full technical context for contributors |
| `testcases.md` | Step-level test case definitions |
