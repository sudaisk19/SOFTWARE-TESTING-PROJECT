# OrangeHRM Playwright Automation

End-to-end UI test automation for the public OrangeHRM demo
(`https://opensource-demo.orangehrmlive.com`) built with **Playwright Test**
(JavaScript / Node.js / CommonJS). The suite covers **34 test cases** across
**8 modules** (Login, PIM / Employee, Leave, Admin, Recruitment, My Info,
Directory, Time) — every test is a real user workflow (form submission,
CRUD operation, validation error, status change) and never just a
navigation check.

The project is organised as a two-phase exercise:

- **Main project (root)** — Phase 2: Page Object Model, `globalSetup`
  session persistence (`auth.json`), Allure + HTML reporting, retries,
  multi-browser configuration.
- **`phase-1/` subfolder** — Phase 1: procedural, data-driven scripts
  with the default Playwright HTML reporter on Chromium only.

All locators, validation messages, and success toasts were verified
**live** against the demo site using the **Playwright MCP** browser tool
— see the *Verified Selectors* section below and the *MCP walkthrough
notes* at the end of this README for the surprising behaviours we
observed.

---

## Tech Stack

| Area                 | Choice                                  |
| -------------------- | --------------------------------------- |
| Language             | JavaScript (Node.js, CommonJS)          |
| Test runner          | `@playwright/test` ^1.44                |
| Reporting            | Playwright HTML (both) + Allure (P2)    |
| Browsers             | Chromium (both phases), Firefox (P2)    |
| Session reuse        | `storageState` + `globalSetup` (P2)     |
| Data                 | JSON fixtures (`fixtures/*.json`)       |

---

## Folder Structure

```
SOFTWARE-TESTING-PROJECT/          ← repo root == Phase 2 project
├── fixtures/
│   ├── users.json
│   ├── employees.json
│   ├── leaveData.json
│   ├── recruitment.json
│   └── timeData.json
├── hooks/
│   └── globalSetup.js             ← one-time login → writes auth.json
├── pages/                         ← 8 Page Object classes
│   ├── LoginPage.js
│   ├── EmployeePage.js
│   ├── LeavePage.js
│   ├── AdminPage.js
│   ├── RecruitmentPage.js
│   ├── MyInfoPage.js
│   ├── DirectoryPage.js
│   └── TimePage.js
├── tests/                         ← 8 spec files (34 tests)
│   ├── login.spec.js              (3 TCs)
│   ├── employee.spec.js           (7 TCs)
│   ├── leave.spec.js              (6 TCs)
│   ├── admin.spec.js              (5 TCs)
│   ├── recruitment.spec.js        (4 TCs)
│   ├── myinfo.spec.js             (3 TCs)
│   ├── directory.spec.js          (2 TCs)
│   └── time.spec.js               (4 TCs)
├── utils/helpers.js
├── playwright.config.js
├── package.json
├── architecture.drawio
├── README.md
│
└── phase-1/                       ← Phase 1 project (standalone)
    ├── fixtures/                  (mirror of root fixtures)
    ├── utils/helpers.js
    ├── tests/                     (same 8 specs, procedural)
    ├── playwright.config.js
    └── package.json
```

---

## Test Coverage — 34 tests across 8 modules

| Module       | IDs         | Positive | Negative | Total |
| ------------ | ----------- | -------- | -------- | ----- |
| Login        | TC001-003   | 1        | 2        | 3     |
| Employee     | TC004-010   | 5        | 2        | 7     |
| Leave        | TC011-016   | 4        | 2        | 6     |
| Admin        | TC017-021   | 3        | 2        | 5     |
| Recruitment  | TC022-025   | 3        | 1        | 4     |
| My Info      | TC026-028   | 3        | 0        | 3     |
| Directory    | TC029-030   | 1        | 1        | 2     |
| Time         | TC031-034   | 4        | 0        | 4     |
| **Total**    |             | **24**   | **10**   | **34**|

All Phase 2 specs also add Allure annotations (`test.info().annotations`)
tagging each case as `positive` or `negative` and naming its module
suite.

---

## Prerequisites

- Node.js **18+**
- npm (or pnpm / yarn)
- Network access to `opensource-demo.orangehrmlive.com`

---

## Install

Phase 2 (main project at the repo root):

```bash
npm install
npx playwright install chromium firefox
```

Phase 1:

```bash
cd phase-1
npm install
npx playwright install chromium
```

---

## Running Tests

### Phase 2 (root — POM + Allure + multi-browser)

```bash
npx playwright test                    # all tests, both browsers
npm run test:chromium                  # only chromium
npm run test:firefox                   # only firefox
npx playwright test tests/login.spec.js

npm run report:playwright              # open default HTML report
npm run allure:generate && npm run allure:open   # Allure HTML report
```

The first run triggers `hooks/globalSetup.js`, which logs in once as
Admin and writes `./auth.json`. All subsequent tests reuse that
authenticated state (via `storageState` in `playwright.config.js`) — so
only the Login spec drives the real login form (it forces
`storageState: { cookies: [], origins: [] }` on itself).

### Phase 1 (`phase-1/` — default HTML report, chromium only)

```bash
cd phase-1
npm test                                # all specs
npm run test:login                      # single module
npm run test:employee
npm run test:leave
npm run test:admin
npm run test:recruitment
npm run test:myinfo
npm run test:directory
npm run test:time
npm run report                          # open HTML report
```

Phase 1 is a deliberately simpler reference implementation — every spec
calls `loginAsAdmin(page)` in its `beforeEach`, no POM, single worker,
1 retry, 90 s test timeout.

---

## Credentials

```
URL:       https://opensource-demo.orangehrmlive.com
Username:  Admin
Password:  admin123
```

Everything else (search names, new employee data, leave dates,
candidate/vacancy names, punch notes, etc.) lives in `fixtures/*.json`
and can be tweaked without touching test code.

---

## Verified Selectors & Assertions (Playwright MCP walkthrough)

Before authoring tests, each page was exercised end-to-end in a real
browser via the Playwright MCP server. The table below summarises the
elements and exact strings we captured.

| Page               | Element / Text                                    | Selector used |
| ------------------ | ------------------------------------------------- | ------------- |
| Login              | Username / Password                               | `getByPlaceholder('Username')` / `getByPlaceholder('Password')` |
| Login              | Login button                                      | `getByRole('button', { name: 'Login' })` |
| Login              | Invalid creds error                               | `role="alert"` containing `Invalid credentials` |
| Login              | Required field error                              | `.oxd-input-field-error-message` text `Required` |
| Dashboard          | Heading                                           | `getByRole('heading', { name: 'Dashboard' })` |
| PIM                | Employee Name autocomplete                        | `.oxd-autocomplete-wrapper input` |
| PIM                | Employee Id (filter & form)                       | scoped by `label:has-text("Employee Id")` |
| PIM                | Duplicate Id error                                | `Employee Id already exists` |
| PIM                | No results                                        | `No Records Found` |
| Leave              | Date inputs                                       | `input[placeholder="yyyy-dd-mm"]` |
| Leave              | Leave Type dropdown for Admin                     | first option is **`CAN - Vacation`** (demo-locked) |
| Leave              | Entitlements heading                              | `getByRole('heading', { name: 'Leave Entitlements' })` |
| Admin              | Add User form groups                              | label-scoped (User Role / Status / Username / Password / …) |
| Admin              | Duplicate username error                          | contains `Already exists` |
| Admin              | Delete confirm modal                              | `Yes, Delete` / `No, Cancel` |
| Recruitment        | Vacancy form                                      | Job Title (select), Vacancy Name (input), Hiring Manager (autocomplete), Number of Positions (input) |
| Recruitment        | Candidate form                                    | First / Middle / Last Name, Email, Vacancy (select) |
| Recruitment        | Candidate stage change                            | Shortlist / Reject / Interview action buttons |
| My Info            | Personal Details page                             | two **Save** buttons — section-scoped to the first |
| My Info            | Contact Details — Home telephone                  | label `Home` (not `Home Telephone`) |
| My Info            | Emergency Contacts                                | Add → Name, Relationship, Home Telephone, then Save |
| Directory          | Filter panel                                      | hidden by default — reveal via filter icon |
| Directory          | No results state                                  | `No Records Found` |
| Time               | My Timesheet                                      | current week loads automatically; `Edit` / `Submit` buttons |
| Time               | Edit Timesheet                                    | Project autocomplete, Activity dropdown, 7 daily inputs |
| Time               | Punch In / Out                                    | Date, Time, Note fields + `In` / `Out` confirm button |
| Common             | Success toast                                     | `.oxd-toast` containing `Success` / `Successfully` |

### MCP walkthrough notes (things that would bite you)

- The demo's **admin profile display name** is edited frequently by
  other visitors — tests don't assert the literal string `Admin` from
  the top-right dropdown; they only assert `/dashboard` in the URL and
  a visible Dashboard heading.
- Searching PIM by **Employee Name** requires committing an
  autocomplete suggestion — typing a non-matching string is silently
  ignored and returns all rows. **TC008** (negative search) therefore
  uses the Employee Id field to force a real `No Records Found`.
- The date inputs throughout Leave / Time are **`yyyy-dd-mm`**, not
  the locale-standard `yyyy-mm-dd`. `helpers.getFutureDate` and
  `getWeekStart` already emit this format.
- On the admin login the only entitled **Leave Type** is
  `CAN - Vacation`; `LeavePage.selectLeaveType` falls back to the
  first available option if the requested label isn't present.
- Timesheets: the demo auto-creates the current week's timesheet, so
  **TC031** verifies the current week loads and enters the Edit flow
  (there is no literal "Add Timesheet" button).
- Attendance is **stateful** — re-visiting `/attendance/punchIn`
  after a successful punch-in navigates you to the Punch Out form.
  `time.spec.js` is a `describe.serial` and TC033 → TC034 run in
  order.
- Directory's filter panel is collapsed by default — the page object
  toggles the filter icon before typing.
- The **Recruitment** module is sometimes unreachable via direct
  navigation to `/recruitment/viewJobVacancy` on a cold session;
  we land on `/recruitment/viewCandidates` first and click the
  *Vacancies* tab. The POM and procedural helpers do this transparently.

---

## Helpers — `utils/helpers.js`

```js
loginAsAdmin(page)        // navigate → fill Admin/admin123 → wait for /dashboard
getFutureDate(days)       // yyyy-dd-mm offset by N days (native OrangeHRM format)
getWeekStart()            // yyyy-dd-mm of the Monday of the current week
waitForToast(page)        // waits for .oxd-toast, returns inner text
getTimestamp()            // 'YYYYMMDD_HHMMSS' suffix for unique test data
waitAndClick(page, loc)   // waits for visibility then clicks
```

The same module is mirrored into `phase-1/utils/helpers.js`.

---

## Troubleshooting

- **`auth.json` missing** → first run regenerates it via `globalSetup`.
  Delete the file any time to force a fresh login.
- **Flaky autocomplete picks** → the page objects already wait ~1.5 s
  after typing, poll for the suggestions panel, and fall through if the
  panel doesn't render.
- **`networkidle` timeouts** → both phases now use `domcontentloaded`
  and explicit element waits instead of `networkidle`, because
  OrangeHRM keeps a few long-lived connections open on the dashboard.
- **Firefox timeouts on CI** → ensure `npx playwright install firefox`
  ran and bump `timeout` in `playwright.config.js` if on a slow link.

---

## CI

A minimal GitHub Actions workflow lives at
`.github/workflows/playwright.yml` — it installs dependencies, runs the
Phase 2 suite, and uploads the HTML report as an artifact.
