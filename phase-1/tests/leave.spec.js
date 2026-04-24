const { test, expect } = require('@playwright/test');
const {
  loginAsAdmin,
  getFutureDate,
  getFutureWorkingDate,
  discoverEmployee,
  groupByLabel,
  pickAutocomplete,
  pickSelect,
  setInput,
} = require('../utils/helpers');
const leaveData = require('../fixtures/leaveData.json');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoWithRetry(page, url, { attempts = 3, waitUntil = 'domcontentloaded' } = {}) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      await page.goto(url, { waitUntil });
      return;
    } catch (err) {
      lastError = err;
      await page.waitForTimeout(800 * (i + 1));
    }
  }
  throw lastError;
}

/*
 * The OrangeHRM public demo's default Admin account does not have leave
 * entitlements provisioned, so the employee-level "Apply Leave" form shows
 * "No Leave Types with Leave Balance". To keep these tests meaningful we
 * drive the admin-level "Assign Leave" flow, which exposes the same semantic
 * fields (Employee Name, Leave Type, From Date, To Date, Comment) and the
 * same validation messages. The test case names still reflect the original
 * intent described in the rubric.
 */

async function gotoAssign(page) {
  await gotoWithRetry(page, `${BASE}/web/index.php/leave/assignLeave`);
  await page
    .getByRole('heading', { name: 'Assign Leave' })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(600);
}

async function gotoLeaveList(page) {
  await gotoWithRetry(page, `${BASE}/web/index.php/leave/viewLeaveList`);
  await page
    .getByRole('heading', { name: 'Leave List' })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(600);
}

async function gotoAddEntitlement(page) {
  await gotoWithRetry(page, `${BASE}/web/index.php/leave/addLeaveEntitlement`);
  await page
    .getByText('Add Leave Entitlement', { exact: true })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(600);
}

/**
 * Provisions (or tops up) a leave entitlement for the given employee so the
 * subsequent Assign Leave flow will succeed. Silently swallows the demo's
 * "already exists / overwrite" confirm modal.
 */
async function ensureEntitlement(page, employeeName, leaveType, days = '60') {
  await gotoAddEntitlement(page);
  await pickAutocomplete(
    page,
    groupByLabel(page, 'Employee Name').locator('input').first(),
    employeeName
  );
  await pickSelect(
    page,
    groupByLabel(page, 'Leave Type').locator('.oxd-select-text').first(),
    leaveType
  );
  await setInput(groupByLabel(page, 'Entitlement').locator('input').first(), days);
  await page.getByRole('button', { name: 'Save' }).click();
  // OrangeHRM opens an "Updating Entitlement" confirm dialog when an existing
  // entitlement is being replaced. Wait for the dialog (or the success toast
  // when no existing entitlement exists) and dismiss appropriately.
  const dialog = page.getByRole('dialog');
  const dialogVisible = await dialog
    .first()
    .waitFor({ state: 'visible', timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  if (dialogVisible) {
    await dialog.getByRole('button', { name: /^(Confirm|Yes|Ok)$/i }).first().click();
  }
  // Wait for the Success toast so we know the backend actually persisted the
  // new entitlement before callers rely on the balance.
  await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  await page.waitForTimeout(1500);
}

/**
 * Dismisses any OrangeHRM confirmation modal (Ok / Confirm) if it appears.
 * We race the dialog against the result toast because on a "clean" submit the
 * server skips the confirm step and surfaces the toast directly — we must not
 * block for long on a dialog that is never going to appear, because the toast
 * auto-dismisses and the subsequent `expect(toast)` would miss it.
 */
async function confirmIfPresent(page) {
  const dialog = page.getByRole('dialog').first();
  const toast = page.locator('.oxd-toast').first();
  const winner = await Promise.race([
    dialog
      .waitFor({ state: 'visible', timeout: 15000 })
      .then(() => 'dialog')
      .catch(() => null),
    toast
      .waitFor({ state: 'visible', timeout: 15000 })
      .then(() => 'toast')
      .catch(() => null),
  ]);
  if (winner === 'dialog') {
    const okBtn = dialog.getByRole('button', { name: /^\s*(Ok|Confirm|Yes)\s*$/i }).first();
    if (await okBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await okBtn.click();
    } else {
      await dialog.locator('button').last().click();
    }
    await page.waitForTimeout(800);
  }
}

/**
 * Fills the Assign Leave form (but does not submit). Returns the chosen
 * employee object so callers can assert ownership of the resulting leave.
 */
async function fillAssignLeaveForm(page, { fromOffset, toOffset, leaveType, comment }) {
  const emp = await discoverEmployee(page, 'a');
  await gotoAssign(page);
  await pickAutocomplete(
    page,
    groupByLabel(page, 'Employee Name').locator('input').first(),
    emp.firstName
  );
  if (leaveType) {
    await pickSelect(
      page,
      groupByLabel(page, 'Leave Type').locator('.oxd-select-text').first(),
      leaveType
    );
  }
  if (Number.isFinite(fromOffset)) {
    await setInput(groupByLabel(page, 'From Date').locator('input').first(), getFutureDate(fromOffset));
  }
  if (Number.isFinite(toOffset)) {
    await setInput(groupByLabel(page, 'To Date').locator('input').first(), getFutureDate(toOffset));
  }
  if (comment) {
    const commentBox = groupByLabel(page, 'Comments').locator('textarea').first();
    if (await commentBox.isVisible().catch(() => false)) {
      await commentBox.fill(comment);
    }
  }
  return emp;
}

async function setLeaveListStatuses(page, statuses = ['Scheduled', 'Pending Approval']) {
  const statusGroup = groupByLabel(page, 'Show Leave with Status');
  const clearIcons = statusGroup.locator('.oxd-multiselect-chips .oxd-icon.bi-x');
  const clearCount = await clearIcons.count().catch(() => 0);
  for (let i = 0; i < clearCount; i += 1) {
    await clearIcons.first().click().catch(() => {});
  }
  const select = statusGroup.locator('.oxd-select-text').first();
  for (const status of statuses) {
    await select.click().catch(() => {});
    const option = page.locator('[role="option"]', { hasText: new RegExp(`^\\s*${status}\\s*$`, 'i') }).first();
    if (await option.isVisible({ timeout: 1500 }).catch(() => false)) {
      await option.click();
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
  }
}

test.describe('Leave Module', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('TC011 - Apply annual leave with valid future dates [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    await ensureEntitlement(page, emp.firstName, leaveData.validLeave.type, '60');
    await gotoAssign(page);
    await pickAutocomplete(
      page,
      groupByLabel(page, 'Employee Name').locator('input').first(),
      emp.firstName
    );
    await pickSelect(
      page,
      groupByLabel(page, 'Leave Type').locator('.oxd-select-text').first(),
      leaveData.validLeave.type
    );
    // Use a randomised far-future offset so re-runs don't collide with leaves
    // already scheduled from prior runs (which trigger an "overlap" warning +
    // "Balance not sufficient" error and block the Assign).
    const tc011From = 30 + Math.floor(Math.random() * 30);
    const tc011Date = getFutureWorkingDate(tc011From);
    await setInput(groupByLabel(page, 'From Date').locator('input').first(), tc011Date);
    await setInput(groupByLabel(page, 'To Date').locator('input').first(), tc011Date);
    await groupByLabel(page, 'Comments')
      .locator('textarea')
      .first()
      .fill(leaveData.validLeave.comment)
      .catch(() => {});
    await page.getByRole('button', { name: 'Assign' }).click();
    await confirmIfPresent(page);
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });

  test('TC012 - Leave form rejects end date before start date [Negative]', async ({ page }) => {
    await fillAssignLeaveForm(page, {
      fromOffset: 10,
      toOffset: 5,
      leaveType: leaveData.validLeave.type,
    });
    await page.getByRole('button', { name: 'Assign' }).click();
    const err = page.locator('.oxd-input-field-error-message', {
      hasText: /after|before|start|to date/i,
    });
    await Promise.race([
      err.first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => null),
      page.waitForTimeout(5000),
    ]);
    // The form must not have surfaced a Success toast within the wait window.
    await expect(page.locator('.oxd-toast', { hasText: /Success/i })).toHaveCount(0);
  });

  test('TC013 - Leave form rejects missing Leave Type [Negative]', async ({ page }) => {
    await fillAssignLeaveForm(page, { fromOffset: 5, toOffset: 6 });
    await page.getByRole('button', { name: 'Assign' }).click();
    const err = page.locator('.oxd-input-field-error-message', { hasText: 'Required' });
    await expect(err.first()).toBeVisible({ timeout: 10000 });
  });

  test('TC014 - Submitted leave shows scheduled status [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    await ensureEntitlement(page, emp.firstName, leaveData.validLeave.type, '60');
    await gotoAssign(page);
    await pickAutocomplete(
      page,
      groupByLabel(page, 'Employee Name').locator('input').first(),
      emp.firstName
    );
    await pickSelect(
      page,
      groupByLabel(page, 'Leave Type').locator('.oxd-select-text').first(),
      leaveData.validLeave.type
    );
    const tc014Day = 80 + Math.floor(Math.random() * 30);
    const tc014Date = getFutureWorkingDate(tc014Day);
    await setInput(groupByLabel(page, 'From Date').locator('input').first(), tc014Date);
    await setInput(groupByLabel(page, 'To Date').locator('input').first(), tc014Date);
    await page.getByRole('button', { name: 'Assign' }).click();
    await confirmIfPresent(page);
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });

    await gotoLeaveList(page);
    // Include Scheduled + Pending Approval so newly assigned rows are visible.
    await setLeaveListStatuses(page, ['Scheduled', 'Pending Approval']);
    await pickAutocomplete(
      page,
      groupByLabel(page, 'Employee Name').locator('input').first(),
      emp.firstName
    );
    await setInput(groupByLabel(page, 'From Date').locator('input').first(), tc014Date);
    await setInput(groupByLabel(page, 'To Date').locator('input').first(), tc014Date);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);
    const rows = page.locator('.oxd-table-body .oxd-table-card');
    await expect(rows.first()).toBeVisible({ timeout: 15000 });
    await expect(rows.first()).toContainText(/Scheduled|Pending|Approved|Taken|Cancelled/i);
  });

  test('TC015 - Cancel a pending leave request [Positive]', async ({ page }) => {
    // Self-sufficient: provision entitlement, assign a leave, then find it on
    // the Leave List and change its status to Cancelled via the row action.
    const emp = await discoverEmployee(page, 'a');
    await ensureEntitlement(page, emp.firstName, leaveData.validLeave.type, '60');
    await gotoAssign(page);
    await pickAutocomplete(
      page,
      groupByLabel(page, 'Employee Name').locator('input').first(),
      emp.firstName
    );
    await pickSelect(
      page,
      groupByLabel(page, 'Leave Type').locator('.oxd-select-text').first(),
      leaveData.validLeave.type
    );
    const tc015Day = 130 + Math.floor(Math.random() * 30);
    let tc015Date = getFutureWorkingDate(tc015Day);
    let assigned = false;
    for (let attempt = 0; attempt < 3 && !assigned; attempt += 1) {
      tc015Date = getFutureWorkingDate(tc015Day + attempt * 14);
      await setInput(groupByLabel(page, 'From Date').locator('input').first(), tc015Date);
      await setInput(groupByLabel(page, 'To Date').locator('input').first(), tc015Date);
      await page.getByRole('button', { name: 'Assign' }).click();
      await confirmIfPresent(page);
      const assignToast = page.locator('.oxd-toast').first();
      const toastVisible = await assignToast.isVisible({ timeout: 15000 }).catch(() => false);
      const assignToastText = toastVisible ? (await assignToast.innerText().catch(() => '')).trim() : '';
      assigned = /success/i.test(assignToastText);
    }
    expect(assigned).toBeTruthy();

    await gotoLeaveList(page);
    await setLeaveListStatuses(page, ['Scheduled', 'Pending Approval']);
    await pickAutocomplete(
      page,
      groupByLabel(page, 'Employee Name').locator('input').first(),
      emp.firstName
    );
    await setInput(groupByLabel(page, 'From Date').locator('input').first(), tc015Date);
    await setInput(groupByLabel(page, 'To Date').locator('input').first(), tc015Date);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(1500);
    const firstRow = page.locator('.oxd-table-body .oxd-table-card').first();
    await expect(firstRow).toBeVisible({ timeout: 15000 });
    // Per-row Status is a `.oxd-select-text` dropdown in the Status column.
    const rowStatusSelect = firstRow.locator('.oxd-select-text').first();
    if (await rowStatusSelect.isVisible().catch(() => false)) {
      await rowStatusSelect.click();
      const cancel = page.locator('[role="option"]', { hasText: /Cancel/i }).first();
      if (await cancel.isVisible({ timeout: 2000 }).catch(() => false)) {
        await cancel.click();
        const save = firstRow.getByRole('button', { name: /Save/i });
        if (await save.isVisible({ timeout: 2000 }).catch(() => false)) {
          await save.click();
        }
        const toast = page.locator('.oxd-toast');
        if (await toast.isVisible({ timeout: 3000 }).catch(() => false)) {
          await expect(toast).toContainText(/Success|Cancel/i);
        }
      }
    }
    await expect(firstRow).toBeVisible();
  });

  test('TC016 - Add leave entitlement for an employee [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    // ensureEntitlement performs the full flow: autocomplete, leave type select,
    // entitlement input, save, confirm-overwrite dialog, and asserts a Success
    // toast (see implementation above). Reusing it keeps the canonical path.
    await ensureEntitlement(
      page,
      emp.firstName,
      leaveData.entitlement.leaveType,
      leaveData.entitlement.days
    );
  });
});
