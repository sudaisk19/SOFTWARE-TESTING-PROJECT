const { test, expect } = require('@playwright/test');
const { loginAsAdmin, waitForToast, getTimestamp } = require('../utils/helpers');
const users = require('../fixtures/users.json');

/** Resolve an OXD input-group by its visible label. */
function groupByLabel(page, labelText) {
  return page.locator('.oxd-input-group', {
    has: page.locator('label', { hasText: new RegExp(`^${labelText}\\*?$`) }),
  });
}

/** Click an OXD select and pick the option matching optionText. */
async function selectFromDropdown(page, labelText, optionText) {
  const dropdown = groupByLabel(page, labelText).locator('.oxd-select-text');
  await dropdown.click();
  await page.locator('.oxd-select-dropdown [role="option"]', { hasText: optionText }).first().click();
}

/** Fill an autocomplete input and commit via the first suggested option. */
async function fillAutocomplete(page, labelText, value) {
  const input = groupByLabel(page, labelText).locator('input');
  await input.fill(value);
  await page.waitForTimeout(1500);
  const option = page.locator('.oxd-autocomplete-dropdown [role="option"]').first();
  if (await option.isVisible().catch(() => false)) {
    await option.click();
  }
}

async function fillAddUserForm(page, { role, employeeName, status, username, password }) {
  await selectFromDropdown(page, 'User Role', role);
  await selectFromDropdown(page, 'Status', status);
  await fillAutocomplete(page, 'Employee Name', employeeName);
  await groupByLabel(page, 'Username').locator('input').fill(username);
  await groupByLabel(page, 'Password').locator('input[type="password"]').fill(password);
  await groupByLabel(page, 'Confirm Password').locator('input[type="password"]').fill(password);
}

test.describe('Admin / User Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/web/index.php/admin/viewSystemUsers');
    await page.waitForLoadState('networkidle');
  });

  /** Adds a new system user with ESS role and asserts a success toast appears. */
  test('TC023 - Add a new system user with ESS role', async ({ page }) => {
    await page.getByRole('button', { name: /^\s*Add\s*$/ }).click();
    await page.waitForLoadState('networkidle');

    const uniqueUsername = `${users.newSystemUser.username}_${getTimestamp()}`;
    await fillAddUserForm(page, { ...users.newSystemUser, username: uniqueUsername, password: users.newSystemUser.password });
    await page.getByRole('button', { name: 'Save' }).click();

    const toast = await waitForToast(page);
    expect(toast.toLowerCase()).toMatch(/success/);
  });

  /** Attempts to add a user with a username that already exists and asserts the duplicate error. */
  test('TC024 - Add user with a duplicate username', async ({ page }) => {
    await page.getByRole('button', { name: /^\s*Add\s*$/ }).click();
    await page.waitForLoadState('networkidle');

    await fillAddUserForm(page, {
      role: 'Admin',
      employeeName: users.newSystemUser.employeeName,
      status: 'Enabled',
      username: users.duplicateUsername.username,
      password: 'Test@12345',
    });
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(2000);

    await expect(page.getByText('Already exists').first()).toBeVisible();
  });

  /** Creates then deletes a system user and asserts both the success toast and the empty search result. */
  test('TC025 - Delete a system user and confirm removal', async ({ page }) => {
    const uniqueUsername = `${users.newSystemUser.username}_del_${getTimestamp()}`;

    await page.getByRole('button', { name: /^\s*Add\s*$/ }).click();
    await page.waitForLoadState('networkidle');
    await fillAddUserForm(page, { ...users.newSystemUser, username: uniqueUsername, password: users.newSystemUser.password });
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForLoadState('networkidle');
    await waitForToast(page);

    await page.goto('/web/index.php/admin/viewSystemUsers');
    await page.waitForLoadState('networkidle');

    const searchInput = groupByLabel(page, 'Username').locator('input');
    await searchInput.fill(uniqueUsername);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForLoadState('networkidle');

    const firstRow = page.locator('.oxd-table-body .oxd-table-row').first();
    await firstRow.locator('button').first().click();
    await page.getByRole('button', { name: 'Yes, Delete' }).click();
    const toast = await waitForToast(page);
    expect(toast.toLowerCase()).toMatch(/success|deleted/);

    await searchInput.fill('');
    await searchInput.fill(uniqueUsername);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('No Records Found').first()).toBeVisible({ timeout: 10000 });
  });
});
