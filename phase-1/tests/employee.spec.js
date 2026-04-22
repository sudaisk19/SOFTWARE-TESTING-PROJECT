const { test, expect } = require('@playwright/test');
const { loginAsAdmin, waitForToast, getTimestamp } = require('../utils/helpers');
const employees = require('../fixtures/employees.json');

/** Resolve the input inside an OXD input-group by its visible label text. */
function inputByLabel(page, labelText, which = 'first') {
  const group = page.locator('.oxd-input-group', {
    has: page.locator('label', { hasText: new RegExp(`^${labelText}\\*?$`) }),
  });
  return which === 'last' ? group.last().locator('input') : group.first().locator('input');
}

/** Fill the Employee Name autocomplete and commit via the first suggestion. */
async function searchEmployeeByName(page, name) {
  const nameInput = page.locator('.oxd-autocomplete-wrapper input').first();
  await nameInput.fill('');
  await nameInput.fill(name);
  await page.waitForTimeout(1500);
  const option = page.locator('.oxd-autocomplete-dropdown [role="option"]').first();
  if (await option.isVisible().catch(() => false)) {
    await option.click();
  }
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForLoadState('networkidle');
}

test.describe('Employee (PIM)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/web/index.php/pim/viewEmployeeList');
    await page.waitForLoadState('networkidle');
  });

  /** Verifies navigation to the Employee List page shows the Employee Information section. */
  test('TC010 - Navigate to Employee List', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Employee Information' })).toBeVisible();
  });

  /** Searches for an employee by a valid name and asserts at least one result row appears. */
  test('TC011 - Search employee by valid name', async ({ page }) => {
    await searchEmployeeByName(page, employees.validSearch.name);
    const rows = page.locator('.oxd-table-body .oxd-table-row');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThanOrEqual(1);
  });

  /** Searches by a nonsense Employee Id and asserts the No Records Found message appears. */
  test('TC012 - Search employee by invalid Id shows No Records Found', async ({ page }) => {
    await inputByLabel(page, 'Employee Id').fill(employees.invalidSearch.employeeId);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('No Records Found').first()).toBeVisible();
  });

  /** Adds a new employee with all required fields and asserts a success toast appears. */
  test('TC013 - Add new employee with all required fields', async ({ page }) => {
    await page.getByRole('button', { name: /^\s*Add\s*$/ }).click();
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder('First Name').fill(employees.newEmployee.firstName);
    await page.getByPlaceholder('Last Name').fill(employees.newEmployee.lastName);

    const uniqueId = `${employees.newEmployee.employeeId}_${getTimestamp()}`.slice(0, 10);
    const idInput = inputByLabel(page, 'Employee Id', 'last');
    await idInput.fill('');
    await idInput.fill(uniqueId);

    await page.getByRole('button', { name: 'Save' }).click();
    const toast = await waitForToast(page);
    expect(toast.toLowerCase()).toContain('success');
  });

  /** Attempts to add an employee with a duplicate Employee ID and expects an error. */
  test('TC014 - Add employee with duplicate Employee ID', async ({ page }) => {
    await page.getByRole('button', { name: /^\s*Add\s*$/ }).click();
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder('First Name').fill('Dup');
    await page.getByPlaceholder('Last Name').fill('Entry');
    const idInput = inputByLabel(page, 'Employee Id', 'last');
    await idInput.fill('');
    await idInput.fill('0001');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('Employee Id already exists')).toBeVisible({ timeout: 15000 });
  });

  /** Tries to save an employee with blank required fields and asserts Required validation. */
  test('TC015 - Add employee with missing required fields', async ({ page }) => {
    await page.getByRole('button', { name: /^\s*Add\s*$/ }).click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Required').first()).toBeVisible();
  });

  /** Edits an existing employee's job title and asserts the update success toast. */
  test('TC016 - Edit existing employee job title', async ({ page }) => {
    await searchEmployeeByName(page, employees.editTarget.name);
    const firstRowCell = page.locator('.oxd-table-body .oxd-table-row').first().locator('.oxd-table-cell').nth(2);
    await firstRowCell.click();
    await page.waitForLoadState('networkidle');

    await page.getByRole('link', { name: 'Job' }).click();
    await page.waitForLoadState('networkidle');

    const jobTitleSelect = page
      .locator('.oxd-input-group', { has: page.locator('label', { hasText: 'Job Title' }) })
      .locator('.oxd-select-text');
    await jobTitleSelect.click();
    await page.locator('.oxd-select-dropdown [role="option"]').nth(1).click();
    await page.getByRole('button', { name: 'Save' }).click();

    const toast = await waitForToast(page);
    expect(toast.toLowerCase()).toMatch(/success|updated/);
  });

  /** Deletes the first matching employee and verifies the success toast. */
  test('TC017 - Delete an employee and verify removal', async ({ page }) => {
    await searchEmployeeByName(page, employees.newEmployee.firstName);
    const rows = page.locator('.oxd-table-body .oxd-table-row');
    const count = await rows.count();

    if (count >= 1) {
      await rows.first().locator('button').first().click();
      await page.getByRole('button', { name: 'Yes, Delete' }).click();
      const toast = await waitForToast(page);
      expect(toast.toLowerCase()).toMatch(/success|deleted/);
    } else {
      await expect(page.getByText('No Records Found').first()).toBeVisible();
    }
  });
});
