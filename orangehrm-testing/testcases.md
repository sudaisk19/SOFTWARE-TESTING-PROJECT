# OrangeHRM — 25 Test Cases (Study Guide)

**Application:** [OrangeHRM OS Demo](https://opensource-demo.orangehrmlive.com)  
**Login:** `Admin` / `admin123`  
**Framework:** Playwright (JavaScript) · Page Object Model · JSON fixtures · Allure reporting  

This document matches the **current automated suite** in `tests/`. Use it to study what each test does, which HR module it covers, and how tests connect to each other.

---

## Quick overview

| # | Module | Spec file | Page object | Tests | Run order |
|---|--------|-----------|-------------|-------|-----------|
| 1 | **Login** | `login.spec.js` | `LoginPage.js` | TC001–TC003 | Independent (no saved session) |
| 2 | **PIM / Employee** | `employee.spec.js` | `EmployeePage.js` | TC004–TC007 | **Serial** — same employee chain + separate delete |
| 3 | **Leave** | `leave.spec.js` | `LeavePage.js` | TC008–TC011 | Mostly independent; shares employee from `beforeAll` |
| 4 | **Admin / Users** | `admin.spec.js` | `AdminPage.js` | TC012–TC014 | **Serial** — create → edit → delete one user |
| 5 | **Recruitment** | `recruitment.spec.js` | `RecruitmentPage.js` | TC015–TC017 | **Serial** — vacancy → candidate → shortlist |
| 6 | **My Info** | `myinfo.spec.js` | `MyInfoPage.js` | TC018–TC020 | Independent (logged-in Admin’s own profile) |
| 7 | **Directory** | `directory.spec.js` | `DirectoryPage.js` | TC021–TC022 | Independent; employee from `beforeAll` |
| 8 | **Time & Attendance** | `time.spec.js` | `TimePage.js` | TC023–TC025 | **Serial** — timesheet → punch in → punch out |

**Total: 25 automated test cases across 8 modules.**

---

## How the suite runs (auth & projects)

| Project | Tests | Auth |
|---------|-------|------|
| `login-tests` | TC001–TC003 | Fresh browser — no `auth.json` |
| `chromium` / `firefox` | TC004–TC022 (except login & time) | `auth.json` from `globalSetup` |
| `time-serial` | TC023–TC025 | `auth.json` + must run in order |

**globalSetup** logs in once as Admin and saves cookies to `auth.json` so most tests skip the login screen.

---

## Module 1 — Login (3 tests)

**OrangeHRM area:** Authentication  
**Spec:** `tests/login.spec.js`  
**Fixture:** `fixtures/users.json` (credentials pattern; TC001–003 use inline values)  
**Pre-condition:** None — each test opens the login page in `beforeEach`.

---

### TC001 — Valid admin login redirects to dashboard

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Critical |
| **What it tests** | Admin can log in with correct credentials |

**Test data**
- Username: `Admin`
- Password: `admin123`

**Steps (what automation does)**
1. Open `/web/index.php/auth/login`
2. Fill Username and Password
3. Click **Login**
4. Wait for redirect to dashboard

**Expected result**
- URL contains `dashboard`
- Dashboard heading / top bar is visible
- User is authenticated

**Study note:** This is the only login test that must succeed; it mirrors what `globalSetup` does for the rest of the suite.

---

### TC002 — Invalid credentials shows error alert

| Field | Detail |
|-------|--------|
| **Type** | Negative |
| **Severity** | Critical |
| **What it tests** | Wrong password is rejected |

**Test data**
- Username: `Admin`
- Password: `WrongPass999`

**Steps**
1. Open login page
2. Enter valid username + invalid password
3. Click **Login**

**Expected result**
- Alert shows **Invalid credentials**
- URL stays on `auth/login` (no dashboard redirect)

**Study note:** One negative case covers bad password; username is still valid.

---

### TC003 — Empty form submission shows two required field errors

| Field | Detail |
|-------|--------|
| **Type** | Negative |
| **Severity** | Normal |
| **What it tests** | Client-side validation when both fields are empty |

**Test data**
- Username: *(empty)*
- Password: *(empty)*

**Steps**
1. Open login page
2. Click **Login** without typing anything

**Expected result**
- Exactly **2** validation messages containing **Required** (username + password)
- Form is not submitted

---

## Module 2 — PIM / Employee (4 tests)

**OrangeHRM area:** PIM → Employee List / Personal Details  
**Spec:** `tests/employee.spec.js` (**serial** — order matters)  
**Fixture:** `fixtures/employees.json` + dynamic `getTimestamp()` for unique names/IDs  
**Pre-condition:** Logged in via `auth.json`

**Serial chain:** TC004 creates an employee → TC005 searches it → TC006 edits it → TC007 adds and deletes a *different* temp employee.

---

### TC004 — Add new employee with firstName, lastName and employeeId

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Critical |
| **What it tests** | Create a new employee record in PIM |

**Test data** (from fixture + timestamp)
- `firstName`: `AutoTest` (from `employees.new`)
- `lastName`: `TCEmployee` + timestamp (max 30 chars)
- `employeeId`: `TC` + last 8 digits of timestamp (max 10 chars for demo)

**Steps**
1. Go to **Add Employee** (`/pim/addEmployee`)
2. Fill first name, last name, employee ID (Vue-safe clear + fill)
3. Click **Save**
4. Wait for success toast

**Expected result**
- Redirect to Personal Details / edit employee URL
- `empNumber` captured from URL or PIM API for later tests
- Data stored in `sharedData.createdEmployee` for TC005–TC006

**Study note:** Employee ID must stay ≤10 characters on the demo or validation fails.

---

### TC005 — Search employee by name returns matching results

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Employee List search finds the employee created in TC004 |
| **Depends on** | TC004 |

**Test data**
- Uses `sharedData.createdEmployee` (name + employee ID from TC004)

**Steps**
1. Open PIM **Employee List**
2. Search by employee ID and/or name hint autocomplete
3. Click **Search**

**Expected result**
- At least one table row shows the employee’s first name  
- If PIM list UI is empty on demo, test falls back to **PIM API** to verify the record exists

**Study note:** Teaches data-driven + API fallback on a shared unstable demo.

---

### TC006 — Edit employee first name saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Update first name on Personal Details |
| **Depends on** | TC004 (`empNumber` + original name) |

**Test data**
- New first name: `EditedFirst` + timestamp (from `employees.edit`)

**Steps**
1. Open employee via **Personal Details** URL (`empNumber` from TC004) *or* PIM list edit icon
2. Change **First Name** field
3. Click **Save** in the personal details section
4. Wait for success toast

**Expected result**
- `input[name="firstName"]` shows the updated value on Personal Details page

---

### TC007 — Delete employee removes record from PIM list

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Remove an employee from PIM |
| **Depends on** | None for the temp employee (separate from TC004 chain) |

**Test data**
- `firstName`: `TempDel`
- `lastName`: `Emp` + timestamp
- `employeeId`: `D` + last 8 digits of timestamp

**Steps**
1. Add temporary employee (same flow as TC004)
2. Delete via list trash icon **or** PIM API `DELETE` if list UI unavailable
3. Search again / query API

**Expected result**
- Employee no longer found in list or API

---

## Module 3 — Leave (4 tests)

**OrangeHRM area:** Leave → Assign Leave, Entitlements, Leave List  
**Spec:** `tests/leave.spec.js`  
**Fixture:** `fixtures/leave.json`  
**Pre-condition:** `beforeAll` discovers a real employee via PIM API (`discoverEmployee`)

**Shared employee:** A human-name employee from the demo (not hardcoded), stored in `sharedData.employee`.

---

### TC008 — Assign leave to employee succeeds with valid working dates

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Critical |
| **What it tests** | Admin can assign leave on working days |

**Test data**
- Leave type: `CAN - Vacation`
- From / to: future **working** dates (`getFutureWorkingDate`, offset +30 / +31 days)
- Comment: from fixture
- Entitlement: 60 days (added first if needed)

**Steps**
1. Try add **Leave Entitlement** for employee (ignored if already exists)
2. Open **Assign Leave**
3. Pick employee (autocomplete), leave type, from date, to date, comment
4. Click **Assign**

**Expected result**
- Success toast for assigned leave (no “No Working Days Selected”)

**Study note:** Demo dates use `yyyy-dd-mm` (year-day-month), not US format.

---

### TC009 — Assign leave on non-working day shows error

| Field | Detail |
|-------|--------|
| **Type** | Negative |
| **Severity** | Normal |
| **What it tests** | Sunday (non-working day) assignment fails or does not succeed silently |

**Test data**
- Same employee and leave type as TC008
- From / to: next **Sunday** (`formatDateForInput`)

**Steps**
1. Assign leave with Sunday as both from and to date

**Expected result**
- Error text (e.g. no working days / overlap / invalid) **or** no success toast **or** validation messages on form  
- Test passes if any failure signal is detected (demo wording varies)

---

### TC010 — Add leave entitlement saves after confirm dialog

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Add leave balance for an employee |

**Test data**
- Leave type: `CAN - Vacation`
- Days: `60`
- Employee: `sharedData.employee.fullName`

**Steps**
1. Open **Add Entitlement**
2. Fill employee, leave type, entitlement days
3. Click **Save**
4. Confirm **Updating Entitlement** dialog if shown

**Expected result**
- Success toast **or** entitlements page loads (if entitlement already existed and save was skipped)

---

### TC011 — Filter leave list by Scheduled shows only scheduled records

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Leave List status filter works |

**Test data**
- Status filter: `Scheduled`

**Steps**
1. Open **Leave List**
2. Set status filter to **Scheduled**
3. Click **Search**

**Expected result**
- If rows exist: every row shows **Scheduled**
- If no rows: **No Records Found** or empty table (0 cards)

---

## Module 4 — Admin / User Management (3 tests)

**OrangeHRM area:** Admin → User Management → System Users  
**Spec:** `tests/admin.spec.js` (**serial**)  
**Fixture:** `fixtures/users.json`  
**Pre-condition:** `beforeAll` finds employee **without** an existing system user (`discoverEmployee({ withoutSystemUser: true })`)

**Serial chain:** TC012 creates user → TC013 changes role → TC014 deletes user.

---

### TC012 — Add system user with ESS role saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Critical |
| **What it tests** | Link an employee to a new system login (ESS role) |

**Test data**
- Username: `tc_ess_user_AUTO` + timestamp
- Password: `Test@9876!`
- Role: `ESS`
- Status: `Enabled`
- Employee: discovered employee full name

**Steps**
1. Open **Add User**
2. Select role, status, employee (autocomplete), username, password, confirm password
3. Click **Save**

**Expected result**
- Success toast
- User appears when searching by username in System Users list

---

### TC013 — Edit system user role to Admin saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Change user role from ESS to Admin |
| **Depends on** | TC012 |

**Test data**
- Username: from TC012
- New role: `Admin`

**Steps**
1. Search user by username
2. Click edit (pencil)
3. Change **User Role** to Admin
4. Save

**Expected result**
- User still in list
- First row contains text **Admin** (role column)

---

### TC014 — Delete system user removes from user list

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Delete system user |
| **Depends on** | TC012–TC013 |

**Test data**
- Username: from TC012

**Steps**
1. Search user by username (reset filters first)
2. Delete via row trash or checkbox + header trash
3. Confirm dialog
4. Search again

**Expected result**
- **No Records Found** or username not in first result row (polled up to 20s)

---

## Module 5 — Recruitment (3 tests)

**OrangeHRM area:** Recruitment → Vacancies, Candidates  
**Spec:** `tests/recruitment.spec.js` (**serial**)  
**Fixture:** `fixtures/recruitment.json`  
**Pre-condition:** `beforeAll` discovers hiring manager employee via API

**Serial chain:** TC015 vacancy → TC016 candidate on that vacancy → TC017 shortlist.

---

### TC015 — Create vacancy with title and hiring manager appears in list

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Create a job vacancy |

**Test data**
- Title: `AutoTC Vacancy` + timestamp
- Hiring manager: discovered employee full name
- Number of positions: `1`
- Job title: first available dropdown option (if field visible)

**Steps**
1. Open **Add Vacancy**
2. Fill vacancy name, hiring manager (autocomplete), positions
3. Save

**Expected result**
- Success toast or redirect to edit vacancy URL
- Vacancy title visible on **Vacancies** list

---

### TC016 — Add candidate to vacancy creates application record

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Add job applicant linked to vacancy |
| **Depends on** | TC015 |

**Test data**
- First name: `AutoRecruit`
- Last name: `TC016` + last 4 digits of timestamp
- Email: `auto.recruit.tc.{timestamp}@example.com`
- Vacancy: title from TC015

**Steps**
1. Create candidate via **Recruitment API** (POST with `vacancyId`) — links application correctly on demo
2. Store `candidateId` for TC017

**Expected result**
- API returns candidate id
- Candidate is tied to vacancy (application initiated / shortlistable)

**Study note:** UI-only add often left candidate without vacancy; API path matches demo behavior.

---

### TC017 — Shortlisting a candidate updates their stage status

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Move candidate to Shortlisted stage |
| **Depends on** | TC016 |

**Test data**
- Candidate id from TC016

**Steps**
1. Call API `PUT .../candidates/{id}/shortlist`
2. GET candidate and read status label

**Expected result**
- Status label matches **Shortlisted** (API `status.label`)

---

## Module 6 — My Info (3 tests)

**OrangeHRM area:** My Info (logged-in user’s own HR record)  
**Spec:** `tests/myinfo.spec.js`  
**Fixture:** Inline + `getTimestamp()`  
**Pre-condition:** Logged in as Admin; `beforeEach` opens `/pim/viewMyDetails`

---

### TC018 — Update personal info nickname field saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Edit nickname on Personal Details tab |

**Test data**
- Nickname: `AutoNick` + timestamp

**Steps**
1. Open **Personal Details** section under My Info
2. Fill **Nickname**
3. Save

**Expected result**
- Success toast (Saved / Updated)

---

### TC019 — Add emergency contact with name, relationship, phone saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Add emergency contact row |

**Test data**
- Name: `AutoContact` + timestamp
- Relationship: `Friend`
- Home telephone: `03001234567`

**Steps**
1. Open **Emergency Contacts** section
2. Click **Add**
3. Fill name, relationship, phone
4. Save

**Expected result**
- Success toast
- Contact name visible on page

---

### TC020 — Update contact details street and city saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Update address fields |

**Test data**
- Street 1: `Auto Street` + timestamp
- City: `Karachi`

**Steps**
1. Open **Contact Details** section
2. Fill Street 1 and City
3. Save

**Expected result**
- Success toast

---

## Module 7 — Directory (2 tests)

**OrangeHRM area:** Directory (employee search cards)  
**Spec:** `tests/directory.spec.js`  
**Fixture:** None (employee from `discoverEmployee` in `beforeAll`)  
**Pre-condition:** Logged in; real employee discovered via API

---

### TC021 — Search employee by name in directory shows matching card

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Directory search by employee name |

**Test data**
- Search query: discovered employee `fullName`

**Steps**
1. Open **Directory**
2. Expand filter if collapsed
3. Enter employee name (autocomplete / hint)
4. Click **Search**

**Expected result**
- At least one card shows employee’s first name
- Result count ≥ 1

---

### TC022 — Filter directory by job title returns results

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Minor |
| **What it tests** | Directory job title filter |

**Test data**
- First job title from dropdown (keyboard ArrowDown + Enter)

**Steps**
1. Open Directory
2. Open filter panel
3. Select first **Job Title** option
4. Search

**Expected result**
- Cards returned (count ≥ 0) **or** **No Records Found** if demo has no match

---

## Module 8 — Time & Attendance (3 tests)

**OrangeHRM area:** Time → Timesheets, Attendance Punch In/Out, My Attendance  
**Spec:** `tests/time.spec.js` (**serial**)  
**Fixture:** None  
**Pre-condition:** Logged in; `time-serial` project

**Serial chain:** TC023 timesheet → TC024 punch in → TC025 punch out + verify record.

**Demo behavior:** If already punched in, `/attendance/punchIn` redirects to `/attendance/punchOut` with **Out** button.

---

### TC023 — Submit current period timesheet saves successfully

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Normal |
| **What it tests** | Open and submit (or reach) a timesheet |

**Steps**
1. Open **My Timesheets**
2. If rows exist: open first submittable row (Not Submitted / Initial)
3. Click **Edit** if shown, then **Submit** + confirm dialog if present

**Expected result**
- Success / Submitted toast **or** remain on valid time URL if nothing to submit (empty list)

---

### TC024 — Punch in records attendance entry

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Critical |
| **What it tests** | Record punch-in for current user |
| **Depends on** | Best after TC023; needs serial order before TC025 |

**Steps**
1. Ensure user is **punched out** (if **Out** visible, click it first)
2. Open punch-in screen
3. Wait up to 20s for **In** or **Out** button
4. Click **In**
5. Wait for success toast / redirect to punch-out screen

**Expected result**
- **Out** button visible or URL contains `punchOut` (user is punched in)

---

### TC025 — Punch out after punch in records duration

| Field | Detail |
|-------|--------|
| **Type** | Positive |
| **Severity** | Critical |
| **What it tests** | Punch out and verify attendance record |
| **Depends on** | TC024 (must be punched in) |

**Steps**
1. Open **Punch Out** screen (or stay on redirect from punch in)
2. Wait for **Out** button (up to 20s)
3. Click **Out**
4. Open **My Attendance Record**

**Expected result**
- Success toast on punch out
- At least one row in attendance table (today’s punch)

---

## Module coverage map (study checklist)

Use this checklist to confirm you know each area:

- [ ] **Login** — auth success, invalid password, empty validation  
- [ ] **PIM** — CRUD employee lifecycle + search  
- [ ] **Leave** — entitlement, assign working/non-working days, list filter  
- [ ] **Admin** — system user create, role change, delete  
- [ ] **Recruitment** — vacancy, candidate, shortlist status  
- [ ] **My Info** — personal, emergency, contact self-service  
- [ ] **Directory** — search and job title filter  
- [ ] **Time** — timesheet, punch in/out, attendance record  

---

## Test ID → file quick reference

| TC ID | Title (short) | Spec |
|-------|----------------|------|
| TC001 | Valid login | `login.spec.js` |
| TC002 | Invalid credentials | `login.spec.js` |
| TC003 | Empty login form | `login.spec.js` |
| TC004 | Add employee | `employee.spec.js` |
| TC005 | Search employee | `employee.spec.js` |
| TC006 | Edit first name | `employee.spec.js` |
| TC007 | Delete employee | `employee.spec.js` |
| TC008 | Assign leave (working days) | `leave.spec.js` |
| TC009 | Assign leave (Sunday) | `leave.spec.js` |
| TC010 | Add entitlement | `leave.spec.js` |
| TC011 | Filter Scheduled | `leave.spec.js` |
| TC012 | Add system user | `admin.spec.js` |
| TC013 | Edit user role | `admin.spec.js` |
| TC014 | Delete user | `admin.spec.js` |
| TC015 | Add vacancy | `recruitment.spec.js` |
| TC016 | Add candidate | `recruitment.spec.js` |
| TC017 | Shortlist candidate | `recruitment.spec.js` |
| TC018 | Update nickname | `myinfo.spec.js` |
| TC019 | Emergency contact | `myinfo.spec.js` |
| TC020 | Contact street/city | `myinfo.spec.js` |
| TC021 | Directory search | `directory.spec.js` |
| TC022 | Directory job filter | `directory.spec.js` |
| TC023 | Submit timesheet | `time.spec.js` |
| TC024 | Punch in | `time.spec.js` |
| TC025 | Punch out + record | `time.spec.js` |

---

## Related files for deeper study

| File | Purpose |
|------|---------|
| `RESUME_PROJECT_CONTEXT.md` | Resume / portfolio summary |
| `PROJECT_CONTEXT.md` | Technical repo context |
| `README.md` | Install and run commands |
| `fixtures/*.json` | Exact test data values |
| `pages/*.js` | How each UI flow is automated |

**Run all 25 tests:**
```bash
npx playwright test --project=chromium --project=login-tests --project=time-serial --workers=1
```
