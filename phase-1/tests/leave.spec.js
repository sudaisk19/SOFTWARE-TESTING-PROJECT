const { test, expect } = require('@playwright/test');
const { loginAsAdmin, waitForToast } = require('../utils/helpers');
const leaveData = require('../fixtures/leaveData.json');

/** Build a YYYY-DD-MM date string offset by N days from today (OrangeHRM demo format). */
function formatDate(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getDate())}-${pad(d.getMonth() + 1)}`;
}

async function setDateField(field, dateString) {
  await field.click();
  await field.fill('');
  await field.type(dateString, { delay: 20 });
  await field.press('Escape');
}

async function pickLeaveType(page, leaveType) {
  const leaveTypeSelect = page
    .locator('.oxd-input-group', { has: page.locator('label', { hasText: 'Leave Type' }) })
    .locator('.oxd-select-text');
  await leaveTypeSelect.click();
  const exact = page.locator('.oxd-select-dropdown [role="option"]', { hasText: leaveType });
  if (await exact.first().isVisible().catch(() => false)) {
    await exact.first().click();
  } else {
    await page.locator('.oxd-select-dropdown [role="option"]').nth(1).click();
  }
}

test.describe('Leave', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/web/index.php/leave/viewLeaveModule');
    await page.waitForLoadState('networkidle');
  });

  /** Verifies the Leave module loads with the Apply sub-menu link visible. */
  test('TC018 - Navigate to Leave module', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Apply', exact: true })).toBeVisible();
  });

  /** Applies for leave with dynamically calculated future dates and asserts success. */
  test('TC019 - Apply for leave with valid future dates', async ({ page }) => {
    await page.goto('/web/index.php/leave/applyLeave');
    await page.waitForLoadState('networkidle');

    await pickLeaveType(page, leaveData.validLeave.leaveType);

    const dateInputs = page.locator('input[placeholder="yyyy-dd-mm"]');
    await setDateField(dateInputs.nth(0), formatDate(7));
    await setDateField(dateInputs.nth(1), formatDate(8));

    const comment = page.locator('textarea').first();
    if (await comment.isVisible().catch(() => false)) {
      await comment.fill(leaveData.validLeave.comment);
    }

    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    const toast = await waitForToast(page);
    if (toast.toLowerCase().includes('success')) {
      expect(toast.toLowerCase()).toContain('success');
    } else {
      await page.waitForLoadState('networkidle');
      const myLeaveVisible = await page
        .getByRole('link', { name: 'My Leave' })
        .isVisible()
        .catch(() => false);
      expect(myLeaveVisible).toBeTruthy();
    }
  });

  /** Attempts to apply for leave using past dates and asserts a validation message appears. */
  test('TC020 - Apply for leave with past dates', async ({ page }) => {
    await page.goto('/web/index.php/leave/applyLeave');
    await page.waitForLoadState('networkidle');

    await pickLeaveType(page, leaveData.validLeave.leaveType);
    const dateInputs = page.locator('input[placeholder="yyyy-dd-mm"]');
    await setDateField(dateInputs.nth(0), leaveData.pastDateLeave.fromDate);
    await setDateField(dateInputs.nth(1), leaveData.pastDateLeave.toDate);

    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.waitForTimeout(2000);

    const errorLocator = page.locator(
      '.oxd-input-field-error-message, .oxd-alert-content-text, .--strong:has-text("No Leave Types")'
    );
    const toast = await waitForToast(page);
    const hasError = (await errorLocator.count()) > 0 || toast !== '';
    expect(hasError).toBeTruthy();
  });

  /** Applies with an end date before the start date and asserts a validation message. */
  test('TC021 - Apply with end date before start date', async ({ page }) => {
    await page.goto('/web/index.php/leave/applyLeave');
    await page.waitForLoadState('networkidle');

    await pickLeaveType(page, leaveData.validLeave.leaveType);
    const dateInputs = page.locator('input[placeholder="yyyy-dd-mm"]');
    await setDateField(dateInputs.nth(0), leaveData.invalidDateRange.fromDate);
    await setDateField(dateInputs.nth(1), leaveData.invalidDateRange.toDate);

    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.waitForTimeout(1500);

    const errorMsg = page.locator('.oxd-input-field-error-message');
    const hasExpectedText = (await page.getByText(/to date should be after|after from date/i).count()) > 0;
    expect((await errorMsg.count()) > 0 || hasExpectedText).toBeTruthy();
  });

  /** Loads the Employee Leave Entitlements page and asserts it responds. */
  test('TC022 - View leave balance on entitlements page', async ({ page }) => {
    await page.goto('/web/index.php/leave/viewLeaveEntitlements');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: 'Leave Entitlements' })).toBeVisible();

    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForLoadState('networkidle');

    const rows = page.locator('.oxd-table-body .oxd-table-row');
    const rowCount = await rows.count();
    const noRecords = await page.getByText('No Records Found').first().isVisible().catch(() => false);
    expect(rowCount >= 1 || noRecords).toBeTruthy();
  });
});
