# PRD — OrangeHRM Playwright Test Suite
**Project Type:** Software Testing Academic Project  
**Website Under Test:** https://opensource-demo.orangehrmlive.com  
**Tool:** Playwright (JavaScript)  
**Total Test Cases:** 25 (Positive + Negative)  

---

## 1. Project Overview

This project automates functional testing of OrangeHRM — an open-source HR management system. The goal is to demonstrate progressive testing maturity across two phases: starting with structured data-driven automation and evolving into a maintainable, reportable test suite using industry-standard patterns.

The project is structured to show evaluators a clear progression from foundational skills to professional-grade test engineering.

---

## 2. Website Under Test — OrangeHRM

**URL:** https://opensource-demo.orangehrmlive.com  
**Type:** Open-source HR management web application  
**Login Credentials:**  
- Username: `Admin`  
- Password: `admin123`  

### Key Modules Covered

| Module | Purpose |
|---|---|
| Login | Authentication — valid/invalid scenarios |
| Dashboard | Post-login landing page, navigation |
| PIM (Employee) | Add, search, edit, delete employees |
| Leave | Apply for leave, validations, balance check |
| Admin / User Management | Create, manage, delete system users |

---

## 3. Scope

### In Scope
- Functional UI testing of 5 modules
- Positive test cases (happy path flows)
- Negative test cases (validation, error handling)
- Data-driven test execution using JSON fixtures
- Phase 2: Page Object Model, hooks, Allure HTML reports

### Out of Scope
- Performance / load testing
- Mobile responsiveness testing
- API-only testing (no direct API calls in Phase 1)
- Cross-browser testing (Chrome only in Phase 1)
- Accessibility testing

---

## 4. Test Strategy

### Approach
- **Data-Driven Testing:** All test inputs stored in JSON fixture files. Spec files import and loop over fixture data using `test.each()`. No hardcoded values inside test files.
- **Modular spec files:** One spec file per module (login, dashboard, employee, leave, admin).
- **Assertions:** Every test contains at least one `expect()` assertion. Negative tests assert on error messages.

### Test Types
| Type | Count | Description |
|---|---|---|
| Positive | 14 | Valid inputs, expected success flows |
| Negative | 11 | Invalid inputs, missing fields, duplicates |
| **Total** | **25** | |

### Module Breakdown
| Module | Test Cases |
|---|---|
| Login | 6 |
| Dashboard | 3 |
| Employee (PIM) | 8 |
| Leave | 5 |
| Admin / User Management | 3 |

---

## 5. Project Phases

### Phase 1 — Basic Automation + Data-Driven Approach
**Goal:** Working test suite with all 25 tests passing using simple, readable automation.

**Structure:**
```
orangehrm-playwright/
├── tests/
│   ├── login.spec.js
│   ├── dashboard.spec.js
│   ├── employee.spec.js
│   ├── leave.spec.js
│   └── admin.spec.js
├── fixtures/
│   ├── users.json
│   ├── employees.json
│   └── leaveData.json
├── utils/
│   └── helpers.js
├── playwright.config.js
└── package.json
```

**Key practices:**
- `test.describe()` blocks to group by module
- `beforeEach()` for login setup where needed
- JSON fixtures for all test data
- `getByRole`, `getByLabel`, `getByPlaceholder` locators
- `expect()` with meaningful assertions

**Deliverables:**
- All 25 test cases automated and passing
- Test run screenshots on failure (auto-captured by Playwright)
- `npx playwright test` runs everything cleanly

---

### Phase 2 — POM + Hooks + Allure Reporting
**Goal:** Refactor Phase 1 into a professional, maintainable, reportable test suite.

**New Structure:**
```
orangehrm-playwright/
├── pages/
│   ├── LoginPage.js
│   ├── DashboardPage.js
│   ├── EmployeePage.js
│   ├── LeavePage.js
│   └── AdminPage.js
├── tests/
│   ├── login.spec.js
│   ├── dashboard.spec.js
│   ├── employee.spec.js
│   ├── leave.spec.js
│   └── admin.spec.js
├── fixtures/
│   ├── users.json
│   ├── employees.json
│   └── leaveData.json
├── utils/
│   └── helpers.js
├── playwright.config.js
└── package.json
```

**Key additions:**
- Page Object Model — each page has its own class with locators and action methods
- `beforeEach` / `afterEach` / `beforeAll` / `afterAll` hooks for setup and teardown
- Allure reporting via `allure-playwright` — HTML report with screenshots, steps, and status
- Test retry logic configured in `playwright.config.js`
- Cross-browser config (Chromium + Firefox)

**Deliverables:**
- Full POM refactor of all 5 modules
- Allure HTML report generated with `npx allure generate`
- Report shows: pass/fail per module, screenshot on failure, test duration

---

## 6. Tech Stack

| Component | Choice |
|---|---|
| Automation tool | Playwright |
| Language | JavaScript (Node.js) |
| Test runner | Playwright Test |
| Data format | JSON fixtures |
| Reporting (Phase 2) | Allure Report |
| Version control | Git / GitHub |

---

## 7. Acceptance Criteria

### Phase 1 Complete When:
- [ ] All 25 test cases implemented across 5 spec files
- [ ] All fixture JSON files created and used
- [ ] `npx playwright test` runs with no setup errors
- [ ] At least 22/25 tests passing (3 may be flaky due to demo site instability)

### Phase 2 Complete When:
- [ ] All page objects created with encapsulated locators
- [ ] Hooks implemented for login/logout lifecycle
- [ ] Allure report generates successfully
- [ ] Report accessible via browser showing pass/fail breakdown

---

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Demo site is public and may have unstable data | Medium | Add test data cleanup in afterEach hooks (Phase 2) |
| Dynamic locators / IDs on OrangeHRM | Medium | Use `getByRole` and `getByLabel` instead of XPath |
| Demo site occasionally goes down | Low | Screenshot failures, re-run strategy |
| Duplicate data from previous runs | Medium | Use unique timestamps in test data |

---

## 9. Timeline

| Milestone | Target |
|---|---|
| Phase 1 setup + 25 test cases coded | Week 1–2 |
| Phase 1 all tests passing | Week 2 |
| Phase 2 POM refactor | Week 3 |
| Phase 2 Allure reporting integrated | Week 3–4 |
| Final review and documentation | Week 4 |

---

*Document version 1.0 — OrangeHRM Playwright ST Project*
