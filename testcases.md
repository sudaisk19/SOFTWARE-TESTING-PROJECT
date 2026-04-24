# OrangeHRM — 25 Test Cases (Cursor Reference)

**Website:** https://opensource-demo.orangehrmlive.com  
**Login:** Username: `Admin` | Password: `admin123`  
**Framework:** Playwright (JavaScript) | Data-driven from JSON fixtures  

> This file is the Cursor AI reference document. When generating test code, follow each TC exactly — use the test data specified, assert the expected result stated, and group tests inside the `test.describe()` block matching the module name.

---

## Module 1 — Login (`tests/login.spec.js`)

**Fixture file:** `fixtures/users.json`

---

### TC001 — Valid admin login
- **Type:** Positive
- **Test Data:** `username: "Admin"`, `password: "admin123"`
- **Steps:** Go to base URL → fill username → fill password → click Login
- **Expected Result:** Redirected to `/dashboard`. Page contains text "Dashboard". Header shows "Admin".

---

### TC002 — Login with invalid username
- **Type:** Negative
- **Test Data:** `username: "wronguser"`, `password: "admin123"`
- **Steps:** Go to base URL → fill invalid username → fill password → click Login
- **Expected Result:** Error message visible: `"Invalid credentials"`. URL stays on login page.

---

### TC003 — Login with invalid password
- **Type:** Negative
- **Test Data:** `username: "Admin"`, `password: "wrongpass123"`
- **Steps:** Go to base URL → fill username → fill wrong password → click Login
- **Expected Result:** Error message visible: `"Invalid credentials"`. URL stays on login page.

---

### TC004 — Login with empty username
- **Type:** Negative
- **Test Data:** `username: ""`, `password: "admin123"`
- **Steps:** Go to base URL → leave username blank → fill password → click Login
- **Expected Result:** Validation text `"Required"` appears below username field.

---

### TC005 — Login with empty password
- **Type:** Negative
- **Test Data:** `username: "Admin"`, `password: ""`
- **Steps:** Go to base URL → fill username → leave password blank → click Login
- **Expected Result:** Validation text `"Required"` appears below password field.

---

### TC006 — Login with both fields empty
- **Type:** Negative
- **Test Data:** `username: ""`, `password: ""`
- **Steps:** Go to base URL → click Login without filling anything
- **Expected Result:** Both fields show `"Required"` validation errors. Form not submitted.

---

## Module 2 — Dashboard (`tests/dashboard.spec.js`)

**Pre-condition for all:** Login as Admin first using `beforeEach`.

---

### TC007 — Dashboard loads after login
- **Type:** Positive
- **Test Data:** Valid admin credentials
- **Steps:** Login → wait for redirect
- **Expected Result:** URL contains `/dashboard`. Page heading or widget area is visible.

---

### TC008 — Navigation menu items are visible
- **Type:** Positive
- **Test Data:** N/A
- **Steps:** Login → inspect sidebar menu
- **Expected Result:** Sidebar contains: `Admin`, `PIM`, `Leave`, `Time`, `Recruitment`, `My Info`, `Performance`, `Dashboard`, `Directory`.

---

### TC009 — Admin username shown in header
- **Type:** Positive
- **Test Data:** N/A
- **Steps:** Login → check top-right of page
- **Expected Result:** Text `"Admin"` visible in the top-right user profile area.

---

## Module 3 — Employee / PIM (`tests/employee.spec.js`)

**Fixture file:** `fixtures/employees.json`  
**Pre-condition for all:** Login as Admin, navigate to PIM → Employee List.

---

### TC010 — Navigate to Employee List
- **Type:** Positive
- **Test Data:** N/A
- **Steps:** Login → click `PIM` in sidebar → click `Employee List`
- **Expected Result:** Page heading `"Employee Information"` visible. Employee table is displayed.

---

### TC011 — Search employee by valid name
- **Type:** Positive
- **Test Data:** `searchName: "Paul"`
- **Steps:** Go to Employee List → type "Paul" in Employee Name field → click Search
- **Expected Result:** Results table shows at least 1 row. Row contains name matching "Paul".

---

### TC012 — Search employee by invalid name
- **Type:** Negative
- **Test Data:** `searchName: "ZZZZNOTEXIST"`
- **Steps:** Go to Employee List → type invalid name → click Search
- **Expected Result:** Table shows `"No Records Found"`. Zero data rows rendered.

---

### TC013 — Add new employee with valid data
- **Type:** Positive
- **Test Data:** `firstName: "AutoTest"`, `lastName: "User"`, `employeeId: "EMP9901"`
- **Steps:** PIM → Add Employee → fill First Name, Last Name, Employee ID → Save
- **Expected Result:** Success toast `"Successfully Saved"` appears. Employee visible in list on search.

---

### TC014 — Add employee with duplicate Employee ID
- **Type:** Negative
- **Test Data:** `employeeId: "0001"` (existing ID)
- **Steps:** PIM → Add Employee → enter duplicate Employee ID → Save
- **Expected Result:** Error message `"Employee Id already exists"` shown. Employee not saved.

---

### TC015 — Add employee with missing required fields
- **Type:** Negative
- **Test Data:** `firstName: ""`, `lastName: ""`
- **Steps:** PIM → Add Employee → leave First Name and Last Name blank → Save
- **Expected Result:** `"Required"` validation shown on empty fields. Form not submitted.

---

### TC016 — Edit employee job title
- **Type:** Positive
- **Test Data:** Employee: `"Paul Collings"`, Job Title: select any available option
- **Steps:** Search for employee → click employee name → go to Job tab → change Job Title → Save
- **Expected Result:** Success toast `"Successfully Updated"`. Job title change persists on refresh.

---

### TC017 — Delete employee and verify removal
- **Type:** Positive
- **Test Data:** Employee created in TC013: `"AutoTest User"`
- **Steps:** Search "AutoTest" → select checkbox → click Delete → confirm dialog
- **Expected Result:** Success toast shown. Re-searching "AutoTest User" returns `"No Records Found"`.

---

## Module 4 — Leave (`tests/leave.spec.js`)

**Fixture file:** `fixtures/leaveData.json`  
**Pre-condition for all:** Login as Admin.

---

### TC018 — Navigate to Leave module
- **Type:** Positive
- **Test Data:** N/A
- **Steps:** Login → click `Leave` in sidebar
- **Expected Result:** Leave sub-menu visible with items: Apply, My Leave, Entitlements, Leave List.

---

### TC019 — Apply for leave with valid data
- **Type:** Positive
- **Test Data:** `leaveType: "Annual Leave"`, `fromDate: (today + 7 days)`, `toDate: (today + 8 days)`, `comment: "Automation Test Leave"`
- **Steps:** Leave → Apply → fill all fields → Apply button
- **Expected Result:** Success message shown. Request visible in My Leave list with status `"Pending Approval"`.

---

### TC020 — Apply for leave with past date
- **Type:** Negative
- **Test Data:** `fromDate: "2023-01-01"`, `toDate: "2023-01-02"`
- **Steps:** Leave → Apply → enter past dates → Apply
- **Expected Result:** Validation error shown or request rejected by system. Leave not submitted successfully.

---

### TC021 — Apply leave with end date before start date
- **Type:** Negative
- **Test Data:** `fromDate: "2025-08-10"`, `toDate: "2025-08-05"`
- **Steps:** Leave → Apply → set toDate earlier than fromDate → Apply
- **Expected Result:** Error: `"To date should be after from date"`. Form not submitted.

---

### TC022 — Check leave balance on entitlements page
- **Type:** Positive
- **Test Data:** N/A
- **Steps:** Leave → Entitlements → Employee Leave Entitlements → Search
- **Expected Result:** Table renders with columns: Leave Type, Leave Entitlement, Days Used, Balance. At least 1 row shown.

---

## Module 5 — Admin / User Management (`tests/admin.spec.js`)

**Fixture file:** `fixtures/users.json`  
**Pre-condition for all:** Login as Admin → navigate to Admin → User Management → Users.

---

### TC023 — Add new system user with ESS role
- **Type:** Positive
- **Test Data:** `role: "ESS"`, `employeeName: "Paul Collings"`, `status: "Enabled"`, `username: "autotest_user_01"`, `password: "Test@12345"`, `confirmPassword: "Test@12345"`
- **Steps:** Admin → User Management → Add → fill all fields → Save
- **Expected Result:** Success toast `"Successfully Saved"`. User `autotest_user_01` visible in user list.

---

### TC024 — Add user with duplicate username
- **Type:** Negative
- **Test Data:** `username: "Admin"` (already exists)
- **Steps:** Admin → User Management → Add → enter `Admin` as username → Save
- **Expected Result:** Error `"Already exists"` shown next to username field. User not created.

---

### TC025 — Delete system user and confirm removal
- **Type:** Positive
- **Test Data:** User: `autotest_user_01` (created in TC023)
- **Steps:** Admin → User Management → search `autotest_user_01` → select checkbox → Delete → confirm
- **Expected Result:** Success toast shown. Searching `autotest_user_01` returns `"No Records Found"`.

---

## Fixture File Reference

### `fixtures/users.json`
```json
{
  "validAdmin": { "username": "Admin", "password": "admin123" },
  "invalidUsername": { "username": "wronguser", "password": "admin123" },
  "invalidPassword": { "username": "Admin", "password": "wrongpass123" },
  "emptyUsername": { "username": "", "password": "admin123" },
  "emptyPassword": { "username": "Admin", "password": "" },
  "emptyBoth": { "username": "", "password": "" },
  "newSystemUser": {
    "role": "ESS",
    "employeeName": "Paul Collings",
    "status": "Enabled",
    "username": "autotest_user_01",
    "password": "Test@12345",
    "confirmPassword": "Test@12345"
  },
  "duplicateUsername": { "username": "Admin" }
}
```

### `fixtures/employees.json`
```json
{
  "validSearch": { "name": "Paul" },
  "invalidSearch": { "name": "ZZZZNOTEXIST" },
  "newEmployee": {
    "firstName": "AutoTest",
    "lastName": "User",
    "employeeId": "EMP9901"
  },
  "duplicateId": { "employeeId": "0001" },
  "editEmployee": { "name": "Paul Collings" }
}
```

### `fixtures/leaveData.json`
```json
{
  "validLeave": {
    "leaveType": "Annual Leave",
    "comment": "Automation Test Leave"
  },
  "pastDateLeave": {
    "fromDate": "2023-01-01",
    "toDate": "2023-01-02"
  },
  "invalidDateRange": {
    "fromDate": "2025-08-10",
    "toDate": "2025-08-05"
  }
}
```

---

## Cursor Instructions

When generating test code from this file:
1. Use `test.describe('Module Name', () => { ... })` to group each module
2. Name each test exactly as the TC title
3. Import fixture data from the `fixtures/` folder — never hardcode values in spec files
4. Use `beforeEach` to handle login for Dashboard, Employee, Leave, and Admin modules
5. Use Playwright locators in this priority order: `getByRole` → `getByLabel` → `getByPlaceholder` → `locator(css)` — avoid XPath
6. Every test must have at least one `expect()` assertion
7. Negative tests must assert on the specific error message text
8. Add `await page.waitForLoadState('networkidle')` after navigation steps
